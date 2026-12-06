(async function(){
  const p=this,checks=[],assert=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
  const delay=ms=>new Promise(r=>Zotero.getMainWindow().setTimeout(r,ms));
  const until=async fn=>{for(let i=0;i<150;i++){if(fn())return;await delay(50);}throw Error('Timed out waiting for workflow');};
  try{
    if(!Zotero.DataDirectory.dir.includes('test-runtime'))throw Error('Isolated profile required');await Zotero.uiReadyPromise;
    const libraryID=Zotero.Libraries.userLibraryID;
    const folder=new Zotero.Collection();folder.libraryID=libraryID;folder.name='Research';await folder.saveTx();
    const child=new Zotero.Collection();child.libraryID=libraryID;child.name='English';child.parentID=folder.id;await child.saveTx();
    const book=new Zotero.Item('book');book.libraryID=libraryID;book.setField('title','Synthetic workflow fixture');book.setCollections([child.id]);await book.saveTx();
    const pdf=new Zotero.Item('attachment');pdf.libraryID=libraryID;pdf.parentID=book.id;pdf.attachmentLinkMode=Zotero.Attachments.LINK_MODE_IMPORTED_FILE;pdf.attachmentContentType='application/pdf';pdf.attachmentPath='storage:workflow.pdf';pdf.setField('title','workflow.pdf');await pdf.saveTx();
    const annotations=[];
    for(const [text,color] of [['Alpha source question','#2ea8e5'],['Beta source question','#a28ae5']]){const a=new Zotero.Item('annotation');a.libraryID=libraryID;a.parentID=pdf.id;a.annotationType='highlight';a.annotationText=text;a.annotationComment='Original <b>answer</b>\n\nSecond paragraph.';a.annotationColor=color;a.annotationPageLabel='1';a.annotationSortIndex='00000|000000|00000';a.annotationPosition=JSON.stringify({pageIndex:0,rects:[[10,10,200,30]]});await a.saveTx();annotations.push(a);}
    await p.sync();const owner=Zotero.getMainWindow();await p.open(owner);await until(()=>p.views.has(owner));await p.sync();
    let v=p.views.get(owner),w=v.window;
    const click=async text=>{const b=[...v.shell.querySelectorAll('button')].find(b=>b.textContent===text);if(!b)throw Error('Missing button '+text);b.click();await delay(80);await p.queue;};
    const tile=name=>[...v.shell.querySelectorAll('.zr-deck')].find(b=>b.querySelector('h3')?.textContent===name);
    assert(v.shell.dataset.mode==='home','opens at deck home');assert(!!tile('Research')&&!tile('Research / English'),'only top-level collection auto deck');
    tile('Research').click();assert(v.shell.dataset.mode==='browse','deck opens browser before review');assert(v.shell.querySelectorAll('.zr-list-card').length===2,'ancestor deck includes child annotations');assert(!v.shell.querySelector('.af-grade'),'browser has no review ratings');assert(!!v.shell.querySelector('.zr-list-card .af-muted').textContent.match(/\d{4}-\d{2}-\d{2}/),'source annotation date displayed');
    [...v.shell.querySelectorAll('.zr-card-title')].find(b=>b.textContent.startsWith('Alpha')).click();
    const inputs=v.shell.querySelectorAll('.zr-editor textarea');inputs[0].value='Edited Alpha question';inputs[0].dispatchEvent(new w.Event('input'));inputs[1].value='Local **formatted** answer';inputs[1].dispatchEvent(new w.Event('input'));
    await click('保存本地修改');const id=libraryID+':'+annotations[0].key;assert(p.state.cards[id].localEdit.front==='Edited Alpha question','editor saves local override');assert(annotations[0].annotationText==='Alpha source question','Zotero original unchanged');await p.sync();assert(p.state.cards[id].localEdit.back==='Local **formatted** answer','local override survives sync');
    await click('卡组首页');await click('＋ 新建卡组');let name=v.shell.querySelector('.zr-builder input');name.value='Blue review';name.dispatchEvent(new w.Event('input'));
    v.shell.querySelector('[data-af-filter="color"] [data-value="#2ea8e5"]').click();await click('保存卡组');assert(v.shell.dataset.mode==='browse','custom deck save opens browser');assert(v.shell.querySelectorAll('.zr-list-card').length===1,'saved custom color filter applies');
    await click('卡组首页');assert(!!tile('Blue review'),'custom deck appears on home');tile('Research').click();await click('▶ 开始复习');
    const first=v.current,historyCount=p.state.cards[first].history.length;await click('下一张 →');assert(v.current!==first,'ungraded next defers card to queue end');assert(p.state.cards[first].history.length===historyCount,'skip creates no review log');
    const ratedID=v.current;const send=key=>w.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));send(' ');assert(v.shown,'space reveals answer');assert(v.shell.querySelectorAll('.zr-interval').length===4,'four FSRS interval predictions displayed');assert(v.shell.querySelectorAll('.af-grade kbd').length===0,'rating buttons have no number badges');assert(!v.shell.textContent.includes('张已评分')&&!v.shell.textContent.includes('空格显示答案'),'review explanations removed');assert(!v.shell.querySelector('.zr-status').textContent,'no persistent status explanation');send('3');await until(()=>p.state.cards[ratedID].fsrs);await delay(100);
    assert(v.current===first&&!v.shown,'rating advances to deferred card face down');send('ArrowLeft');assert(v.current===ratedID&&!v.shown,'previous revisits rated card face down');send(' ');send('2');await until(()=>p.state.cards[ratedID].history.some(h=>h.event==='replace-rating'));await delay(100);
    assert(p.state.cards[ratedID].fsrs.reps===1,'replacement does not count as second learning repetition');assert(p.state.cards[ratedID].history.find(h=>h.rating===3).voidedAt,'prior rating voided but retained');assert(p.state.cards[ratedID].history.at(-1).rating===2,'new rating replaces old scheduling choice');
    await click('结束复习');assert(v.shell.dataset.mode==='browse','finish returns to card browser');w.close();await until(()=>!p.views.has(owner));await p.open(owner);await until(()=>p.views.has(owner));await p.sync();v=p.views.get(owner);w=v.window;
    assert(v.shell.dataset.mode==='home','reopen starts at deck home');const disk=await IOUtils.readJSON(p.path);assert(disk.decks.some(g=>g.name==='Blue review'),'custom deck persisted');assert(disk.cards[id].localEdit.front==='Edited Alpha question','local edit persisted');
    tile('Research').click();await IOUtils.writeJSON(PathUtils.join(p.dir,'workflow-result.json'),{ok:true,zotero:Zotero.version,checks});
    // Verify the actual distributable, not just the test copy of the source.
    const {AddonManager}=ChromeUtils.importESModule('resource://gre/modules/AddonManager.sys.mjs');
    const xpi=PathUtils.join(PathUtils.parent(PathUtils.parent(Zotero.DataDirectory.dir)),'dist','annotation-flashcards-0.4.1.xpi');
    const install=await AddonManager.getInstallForFile(Zotero.File.pathToFile(xpi));if(install.error)throw Error('Release install failed '+install.error);await install.install();
    const addon=await AddonManager.getAddonByID('annotation-flashcards@local.zotero');
    owner.document.getElementById('annotation-flashcards-menu').dispatchEvent(new owner.Event('command'));
    let released;
    await until(()=>{released=[...Services.wm.getEnumerator(null)].find(win=>!win.closed&&win.document.getElementById('flashcards-root')?.querySelector('[data-mode="home"]'));return !!released;});
    await IOUtils.writeJSON(PathUtils.join(Zotero.DataDirectory.dir,'release-install-result-0.4.1.json'),{ok:addon.isActive&&addon.version==='0.4.1',version:addon.version,active:addon.isActive,compatible:addon.isCompatible,home:!!released,localStateRetained:released.arguments[0].plugin.state.cards[id].localEdit.front==='Edited Alpha question'});
  }catch(e){await IOUtils.writeJSON(PathUtils.join(p.dir,'workflow-result.json'),{ok:false,checks,error:e.message,stack:e.stack});}
}).call(this);
