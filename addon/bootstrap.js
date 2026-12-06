/* global Zotero, Services, IOUtils, PathUtils */
'use strict';
var Flashcards = {
  views:new Map(), popups:new Map(), queue:Promise.resolve(), stopped:false,
  async init(data) {
    this.root = data.rootURI || data.resourceURI.spec;
    this.chromeHandle=Components.classes['@mozilla.org/addons/addon-manager-startup;1'].getService(Components.interfaces.amIAddonManagerStartup).registerChrome(Services.io.newURI(this.root+'manifest.json'),[['content','annotationflashcards',this.root]]);
    Services.scriptloader.loadSubScript(this.root+'core.js', this);
    Services.scriptloader.loadSubScript(this.root+'vendor/ts-fsrs-5.4.2.umd.js', this);
    this.FSRS = this.FSRS || globalThis.FSRS;
    if(!this.FSRS?.createEmptyCard) throw new Error('FSRS 运行库加载失败');
    Services.scriptloader.loadSubScript(this.root+'view.js', this);
    Services.scriptloader.loadSubScript(this.root+'shortcuts.js', this);
    Services.scriptloader.loadSubScript(this.root+'rich-text.js', this);
    Services.scriptloader.loadSubScript(this.root+'workflow.js', this);
    await Zotero.initializationPromise;
    this.dir = PathUtils.join(Zotero.DataDirectory.dir, 'annotation-flashcards');
    this.path = PathUtils.join(this.dir,'state.json');
    await IOUtils.makeDirectory(this.dir, {ignoreExisting:true});
    this.state = this.FlashcardCore.empty();
    if (await IOUtils.exists(this.path)) this.state = this.FlashcardCore.validate(await IOUtils.readJSON(this.path));
    if(this.state.decks===undefined)await this.transaction(s=>this.FlashcardWorkflow.initialize(s,this.FlashcardCore));
    this.ready=true;
    this.notifier = Zotero.Notifier.registerObserver({notify:() => {
      if (this.views.size) { clearTimeout(this.timer); this.timer=setTimeout(()=>this.sync().catch(e=>this.error(e)),700); }
    }}, ['item','collection','collection-item','group'], 'AnnotationFlashcards');
    for (const w of Zotero.getMainWindows()) this.add(w);
    Zotero.debug('Annotation Flashcards READY');
  },
  error(e) { Zotero.logError(e); for(const view of this.views.values()) view.status.textContent='操作失败：'+e.message; },
  transaction(fn) {
    if(this.stopped)return Promise.reject(new Error('插件已关闭'));
    const work = this.queue.then(async()=> {
      const next = JSON.parse(JSON.stringify(this.state));
      const result = await fn(next);
      this.FlashcardCore.validate(next);
      await IOUtils.writeJSON(this.path, next, {tmpPath:this.path+'.tmp', backupFile:this.path+'.bak'});
      this.state = next; return result;
    });
    this.queue=work.catch(()=>{}); return work;
  },
  add(w) {
    if(!this.ready) return;
    if (!w.ZoteroPane || w.document.getElementById('annotation-flashcards-menu')) return;
    const popup=w.document.getElementById('menu_ToolsPopup'); if(!popup) return;
    const item=w.document.createXULElement('menuitem'); item.id='annotation-flashcards-menu'; item.setAttribute('label','ZotRecall');
    item.addEventListener('command',()=>this.open(w).catch(e=>this.error(e))); popup.appendChild(item);
  },
  async open(w) {
    if(!this.ready) throw new Error('状态未成功加载，请检查本地状态文件');
    const old=this.popups.get(w); if(old && !old.closed) {old.focus();return;}
    const popup=w.openDialog('chrome://annotationflashcards/content/popup.xhtml','annotation-flashcards','chrome,dialog=no,resizable,centerscreen,width=1080,height=790', {plugin:this,owner:w});
    this.popups.set(w,popup);
  },
  async mountPopup(popup,owner) {
    await this.queue;
    if(popup.closed){if(this.popups.get(owner)===popup)this.popups.delete(owner);return;}
    const view=this.FlashcardView(this,popup,popup.document.getElementById('flashcards-root'),owner);
    view.window=popup;this.views.set(owner,view);
    popup.addEventListener('unload',()=>{view.destroy();if(this.views.get(owner)===view)this.views.delete(owner);if(this.popups.get(owner)===popup)this.popups.delete(owner);},{once:true});
    popup.focus();
    await this.sync();
  },
  async collect() {
    const sources=[], libraries=[], collections=[];
    for (const library of Zotero.Libraries.getAll()) {
      if (!['user','group'].includes(library.libraryType)) continue;
      libraries.push({id:library.libraryID,name:library.name});
      const cols=Zotero.Collections.getByLibrary(library.libraryID, true);
      for(const c of cols) collections.push({id:c.id,libraryID:library.libraryID,name:c.name,parentID:c.parentID});
      const all=await Zotero.Items.getAll(library.libraryID,false,false);
      await Zotero.Items.loadDataTypes(all);
      const membership = item => {
        const ids=new Set(item?.getCollections?.() || []);
        for(const id of [...ids]) { let c=Zotero.Collections.get(id); while(c?.parentID) { ids.add(c.parentID); c=Zotero.Collections.get(c.parentID); } }
        return [...ids];
      };
      for(const item of all) {
        if(item.deleted || item.parentItem?.deleted) continue;
        if(item.isAttachment?.() && item.isPDFAttachment?.()) {
          const parent=item.parentItem || item; if(parent.deleted) continue;
          const annotations=await Zotero.Items.getAsync(item.getAnnotations(false,true));
          for(const a of annotations) {
            if(a.deleted || !['highlight','underline'].includes(a.annotationType) || !a.annotationText?.trim()) continue;
            sources.push({id:library.libraryID+':'+a.key,libraryID:library.libraryID,key:a.key,sourceID:item.id,parentID:parent.id,
              title:parent.getField('title') || item.getField('title'),sourceTitle:item.getField('title'),collections:membership(parent),
              front:a.annotationText,back:a.annotationComment || '',color:String(a.annotationColor || '').toLowerCase(),type:a.annotationType,page:a.annotationPageLabel || '',sourceCreatedAt:a.dateAdded || null});
          }
        } else if(item.isNote?.()) {
          const doc=Zotero.getMainWindow().document;
          const parsed=new doc.defaultView.DOMParser().parseFromString(item.getNote(),'text/html');
          for(const el of parsed.querySelectorAll('p,div,br,li')) el.appendChild(parsed.createTextNode('\n'));
          const qa=this.FlashcardCore.parseQA(parsed.body.textContent);
          if(!qa) continue;
          const parent=item.parentItem || item;
          sources.push({id:library.libraryID+':'+item.key+':qa',libraryID:library.libraryID,key:item.key,sourceID:item.id,parentID:parent.id,
            title:parent.getField('title') || '独立笔记',sourceTitle:item.getField('title'),collections:membership(parent),...qa,color:'',type:'note',page:'',sourceCreatedAt:item.dateAdded || null});
        }
      }
    }
    return {sources,libraries,collections};
  },
  async sync() {
    if(this.syncing) return this.syncing;
    this.syncing=this.transaction(async state=> {
      // Collect every accessible library before reconciliation: failed scans never archive cards.
      const data=await this.collect(); this.FlashcardCore.reconcile(state,data.sources); this.catalog=data;
    }).then(()=>this.render()).finally(()=>{this.syncing=null;}); return this.syncing;
  },
  render() { for(const view of this.views.values()) view.render(); },
  async grade(id,rating,at) { const token=await this.transaction(s=>this.FlashcardCore.grade(s,id,rating,this.FSRS,at?new Date(at):new Date()));this.render();return token; },
  async replaceRating(token,rating,at) {const result=await this.transaction(s=>this.FlashcardCore.replaceGrade(s,token,rating,this.FSRS,at?new Date(at):new Date()));this.render();return result;},
  async saveDeck(id,name,filters) {await this.transaction(s=>this.FlashcardWorkflow.saveDeck(s,id,name,filters,this.FlashcardCore));this.render();},
  async deleteDeck(id) {await this.transaction(s=>{s.decks=(s.decks||[]).filter(d=>d.id!==id);});this.render();},
  async editCard(id,front,back,reset) {await this.transaction(s=>this.FlashcardWorkflow.edit(s,id,front,back,reset));this.render();},
  async clearCardEdit(id) {await this.transaction(s=>this.FlashcardWorkflow.clearEdit(s,id));this.render();},
  async undoRating(token) { const id=await this.transaction(s=>this.FlashcardCore.undo(s,token));this.render();return id; },
  async saveFilters(filters) {const clean=this.FlashcardCore.filters(filters);await this.transaction(s=>{s.filters=clean;});},
  async confirm(id,reset) { await this.transaction(s=>{const c=s.cards[id]; if(reset) {c.history.push({at:new Date().toISOString(),event:'content-reset',before:c.fsrs}); c.fsrs=null;} c.needsConfirmation=false;}); this.render(); },
  async suspend(id) { await this.transaction(s=>{s.cards[id].suspended=!s.cards[id].suspended;}); this.render(); },
  async backup(w) {
    const {FilePicker}=ChromeUtils.importESModule('chrome://zotero/content/modules/filePicker.mjs');
    const fp=new FilePicker(); fp.init(w,'导出复习备份',fp.modeSave); fp.defaultString='annotation-flashcards-backup.json'; fp.appendFilter('JSON','*.json');
    if(await fp.show() === fp.returnCancel) return;
    await this.queue; await IOUtils.writeJSON(fp.file, this.state, {tmpPath:fp.file+'.tmp'});
  },
  async restore(w) {
    const {FilePicker}=ChromeUtils.importESModule('chrome://zotero/content/modules/filePicker.mjs');
    const fp=new FilePicker(); fp.init(w,'恢复复习备份',fp.modeOpen); fp.appendFilter('JSON','*.json');
    if(await fp.show() === fp.returnCancel) return;
    const restored=this.FlashcardCore.validate(await IOUtils.readJSON(fp.file));
    if(!Services.prompt.confirm(w,'恢复复习状态','将覆盖当前复习状态（原文件保存为 state.json.bak）。只恢复本机同一 Zotero 资料库的备份。继续？')) return;
    await this.transaction(s=>{for(const key of Object.keys(s)) delete s[key]; Object.assign(s,restored);}); await this.sync();
  },
  async locate(w,c) {
    w.focus();
    const item=Zotero.Items.getByLibraryAndKey(c.libraryID,c.key); if(!item) throw new Error('来源已不可用');
    if(c.type==='note') {await w.ZoteroPane.selectItem(item.id); return;}
    await Zotero.Reader.open(c.sourceID,{annotationID:c.key});
  },
  async stop() {
    clearTimeout(this.timer); this.stopped=true; this.ready=false;
    if(this.notifier) Zotero.Notifier.unregisterObserver(this.notifier);
    for(const w of Zotero.getMainWindows()) this.remove(w);
    await this.queue;
    this.chromeHandle?.destruct();this.chromeHandle=null;
  },
  remove(w) { w.document.getElementById('annotation-flashcards-menu')?.remove();this.views.get(w)?.destroy();this.popups.get(w)?.close();this.popups.delete(w);this.views.delete(w); }
};
function install() {}
async function startup(data) { try { await Flashcards.init(data); } catch(e) {Flashcards.ready=false;Flashcards.state=null;Zotero.logError(e); Services.prompt.alert(null,'ZotRecall 启动失败',e.message+'\n状态文件不会被覆盖。');} }
async function shutdown() {await Flashcards.stop();}
function uninstall() {}
function onMainWindowLoad({window}) { if(Flashcards.ready) Flashcards.add(window); }
function onMainWindowUnload({window}) {Flashcards.remove(window);}
