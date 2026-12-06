(function(root){
  'use strict';
  root.FlashcardView=function(p,w,container,owner=w){
    const d=w.document,ns='http://www.w3.org/1999/xhtml',C=p.FlashcardCore,W=p.FlashcardWorkflow;
    const el=(tag,text,parent,cls)=>{const n=d.createElementNS(ns,tag);if(text)n.textContent=text;if(cls)n.className=cls;if(parent)parent.appendChild(n);return n;};
    const shell=el('main','',container,'af-app zr-app'),css=el('link','',shell);css.rel='stylesheet';css.href=p.root+'style.css';
    const header=el('header','',shell,'af-header'),brand=el('div','',header);el('span','◈',brand,'af-logo');el('h1','ZotRecall',brand);
    const toolbar=el('div','',header,'af-header-tools'),body=el('div','',shell,'zr-body'),status=el('p','',shell,'zr-status');status.setAttribute('role','status');
    let mode='home',deckID='all',selectedID=null,shown=false,pending=false,destroyed=false,review=null,revealTime=null,query='',builder=null,touch=null;
    const drafts=new Map();
    const safe=fn=>async()=>{try{await fn();}catch(e){status.textContent='操作失败：'+e.message;p.error(e);}};
    const button=(text,parent,fn,cls='af-button')=>{const b=el('button',text,parent,cls);b.type='button';b.disabled=pending;b.addEventListener('click',safe(fn));return b;};
    const rich=(text,parent,cls)=>{const box=el('div','',parent,cls);p.FlashcardRichText.render(box,text||'（没有评论）');return box;};
    const deckList=()=>p.catalog?W.decks(p.state,p.catalog):[];
    const deck=()=>deckList().find(g=>g.id===deckID);
    const members=()=>{const g=deck();return g?W.cards(p.state,g,C):[];};
    const date=c=>c.sourceCreatedAt?String(c.sourceCreatedAt).slice(0,10):'批注日期未知';
    const dueCount=items=>items.filter(c=>C.due(c)).length;
    function openDeck(g){deckID=g.id;mode='browse';query='';selectedID=null;shown=false;render();}
    function start(){review=W.session(members().filter(c=>C.due(c)).sort((a,b)=>(a.fsrs?0:1)-(b.fsrs?0:1)||new Date(a.fsrs?.due||0)-new Date(b.fsrs?.due||0)).map(c=>c.id));mode='review';shown=false;revealTime=null;render();}
    function navigate(back){if(pending||mode!=='review')return;if(back)W.previous(review);else W.next(review);shown=false;revealTime=null;render();}
    function reveal(){if(mode!=='review'||!W.current(review)||pending||shown)return;shown=true;revealTime=new Date();render();}
    async function grade(rating){
      const entry=W.current(review);if(pending||!shown||!entry)return;
      pending=true;render();
      try{const token=entry.token?await p.replaceRating(entry.token,rating,revealTime.toISOString()):await p.grade(entry.id,rating,revealTime.toISOString());W.rated(review,token);shown=false;revealTime=null;}finally{pending=false;render();}
    }
    function headerButtons(){
      toolbar.replaceChildren();
      if(mode!=='home')button(mode==='review'?'结束复习':'卡组首页',toolbar,()=>{mode=mode==='review'?'browse':'home';query='';shown=false;render();});
      if(mode==='home')button('＋ 新建卡组',toolbar,()=>{builder={id:'custom:'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),name:'',filters:C.filters(p.state.filters)};mode='builder';render();});
      if(mode==='browse'&&deck()){
        if(deck().kind==='custom')button('编辑卡组',toolbar,()=>{builder={id:deck().id,name:deck().name,filters:C.filters(deck().filters)};mode='builder';render();});
        button('▶ 开始复习',toolbar,start,'af-button af-reveal');
      }
      if(mode!=='review')button('刷新',toolbar,()=>p.sync(),'af-button af-quiet');
      const more=el('details','',toolbar,'af-more');el('summary','更多',more);const menu=el('div','',more,'af-more-menu');
      button('导出备份',menu,()=>{more.open=false;return p.backup(w);});button('恢复备份',menu,()=>{more.open=false;return p.restore(w);});
    }
    function home(){
      const top=el('div','',body,'zr-page-head');el('h2','复习卡组',top);const all=Object.values(p.state.cards).filter(c=>!c.deleted);
      el('p','现在可复习 '+dueCount(all)+' 张 · 共 '+all.length+' 张卡片',top,'af-muted');
      const search=el('input','',top,'zr-search');search.placeholder='搜索卡组';search.value=query;search.addEventListener('input',()=>{query=search.value;drawGrid();});
      const grid=el('div','',body,'zr-deck-grid');
      function drawGrid(){grid.replaceChildren();for(const g of deckList().filter(g=>(g.name+' '+(g.subtitle||'')).toLowerCase().includes(query.toLowerCase()))){
        const items=W.cards(p.state,g,C),tile=button('',grid,()=>openDeck(g),'zr-deck');
        const cover=el('div','',tile,'zr-deck-cover');for(const c of items.slice(0,3)){const piece=el('div',W.display(c).front.slice(0,110),cover,'zr-mini');piece.style.borderTopColor=/^#[\da-f]{6}$/i.test(c.color)?c.color:'#9ba7db';}
        if(!items.length)el('span','还没有可用卡片',cover,'af-muted');
        el('h3',g.name,tile);el('p',(g.subtitle?g.subtitle+' · ':'')+({all:'汇总',library:'文献库',collection:'Zotero 分类',custom:'自定义'})[g.kind],tile,'af-muted');
        el('p',new Set(items.map(c=>c.parentID)).size+' 篇文献 · '+items.length+' 张卡片',tile);el('strong',dueCount(items)+' 张可复习',tile,'zr-due');
      }}drawGrid();
    }
    function browse(){
      const g=deck();if(!g){mode='home';home();return;}
      const items=members(),head=el('div','',body,'zr-page-head');el('h2',g.name,head);el('p',items.length+' 张卡片 · '+dueCount(items)+' 张现在可复习',head,'af-muted');
      const search=el('input','',head,'zr-search');search.placeholder='搜索卡片原文或评论';search.value=query;search.addEventListener('input',()=>{query=search.value;drawList();});
      const split=el('div','',body,'zr-browser'),list=el('div','',split,'zr-card-list'),editor=el('aside','',split,'zr-editor');
      function drawList(){list.replaceChildren();const visible=items.filter(c=>(W.display(c).front+' '+W.display(c).back).toLowerCase().includes(query.toLowerCase()));
        for(const c of visible.slice(0,500)){
          const item=el('article','',list,'zr-list-card'+(c.id===selectedID?' zr-selected':''));item.style.borderLeftColor=/^#[\da-f]{6}$/i.test(c.color)?c.color:'#9ba7db';
          button(W.display(c).front,item,()=>{selectedID=c.id;drawList();drawEditor();},'zr-card-title');rich(W.display(c).back,item,'af-answer-text zr-excerpt');
          el('p',date(c)+' · '+c.title+(c.localEdit?' · 本地改写':'')+(c.needsConfirmation?' · 来源待确认':''),item,'af-muted');
        }
        if(!visible.length)el('p','该范围没有卡片。可先在 Zotero 添加高亮或下划线及评论。',list,'af-muted');
        if(visible.length>500)el('p','仅显示前 500 张，请使用搜索缩小范围。',list,'af-muted');
      }
      function drawEditor(){
        editor.replaceChildren();const c=items.find(c=>c.id===selectedID);if(!c){el('h3','卡片编辑',editor);el('p','在左侧点击原文选择卡片。修改只保存在 ZotRecall，不改写 Zotero 原始批注。',editor,'af-muted');return;}
        el('h3','卡片编辑',editor);el('p',date(c)+' · '+c.sourceTitle,editor,'af-muted');
        const oldDraft=drafts.get(c.id),draft=oldDraft?.dirty?oldDraft:{...W.display(c),reset:false};drafts.set(c.id,draft);
        for(const [key,label] of [['front','正面（问题）'],['back','背面（答案）']]){const l=el('label',label,editor,'zr-field'),input=el('textarea','',l);input.value=draft[key];input.rows=key==='front'?5:9;input.addEventListener('input',()=>{draft[key]=input.value;draft.dirty=true;});}
        const resetLabel=el('label','',editor,'zr-check'),reset=el('input','',resetLabel);reset.type='checkbox';reset.checked=draft.reset;reset.addEventListener('change',()=>{draft.reset=reset.checked;draft.dirty=true;});el('span','同时重置为新卡（默认保留进度）',resetLabel);
        button('保存本地修改',editor,async()=>{await p.editCard(c.id,draft.front,draft.back,draft.reset);drafts.delete(c.id);render();});
        button('放弃草稿，重新载入',editor,()=>{drafts.delete(c.id);render();},'af-button af-quiet');
        if(c.localEdit)button('恢复来源内容',editor,async()=>{await p.clearCardEdit(c.id);drafts.delete(c.id);render();},'af-button af-quiet');
        button('定位原始批注 ↗',editor,()=>p.locate(owner,c),'af-button af-quiet');
        button(c.suspended?'恢复复习':'暂停卡片',editor,()=>p.suspend(c.id),'af-button af-quiet');
        if(c.needsConfirmation){el('p','来源内容有变化；本地修改仍保留。请确认后继续复习。',editor,'zr-change');button('确认来源，保留进度',editor,()=>p.confirm(c.id,false));button('确认来源，重置进度',editor,()=>p.confirm(c.id,true));}
        const source=el('details','',editor);el('summary','查看 Zotero 原始内容',source);el('p',c.front,source);rich(c.back,source,'af-answer-text');
        el('p','支持基础 Markdown / HTML；离开页面时草稿保留，关闭弹窗前请保存。',editor,'af-muted');
      }
      drawList();drawEditor();
    }
    function buildDeck(){
      const form=el('section','',body,'zr-builder');el('h2','自定义卡组',form);el('p','保存一组筛选规则，新增的匹配批注会自动加入；同一张卡在多个卡组共享复习进度。',form,'af-muted');
      const title=el('label','卡组名称',form,'zr-field'),name=el('input','',title);name.maxLength=100;name.value=builder.name;name.addEventListener('input',()=>builder.name=name.value);
      const fields=el('div','',form,'af-filters');
      const pool=Object.values(p.state.cards).filter(c=>!c.deleted&&(!builder.filters.library||c.libraryID===+builder.filters.library));
      const unique=(key,label,items)=>[...new Map(items.map(c=>[String(c[key]),c[label]])).entries()];
      const options={library:p.catalog.libraries.map(l=>[String(l.id),l.name]),collection:p.catalog.collections.filter(c=>!builder.filters.library||c.libraryID===+builder.filters.library).map(c=>[String(c.id),c.name]),parent:unique('parentID','title',pool),source:unique('sourceID','sourceTitle',pool.filter(c=>!builder.filters.parent||c.parentID===+builder.filters.parent)),color:[['#ffd400','黄色'],['#ff6666','红色'],['#5fb236','绿色'],['#2ea8e5','蓝色'],['#a28ae5','紫色'],['#e56eee','洋红色'],['#f19837','橙色'],['#aaaaaa','灰色']],type:[['highlight','高亮'],['underline','下划线'],['note','问答笔记']]};
      for(const [key,label] of [['library','文献库'],['collection','分类（含子分类）'],['parent','文献'],['source','PDF / 笔记'],['color','颜色'],['type','类型']]){
        const field=el('div','',fields,'af-filter-field');el('span',label,field);const details=el('details','',field,'af-dropdown');details.dataset.afFilter=key;el('summary',options[key].find(([v])=>v===builder.filters[key])?.[1]||'全部',details);
        const list=el('div','',details,'af-options');list.setAttribute('role','listbox');list.setAttribute('aria-label',label);
        for(const [value,text] of [['','全部'],...options[key]]){const b=button(text,list,()=>{builder.filters[key]=value;if(key==='library'){builder.filters.collection='';builder.filters.parent='';builder.filters.source='';}if(key==='parent')builder.filters.source='';render();},'af-option');b.dataset.value=value;b.setAttribute('role','option');b.setAttribute('aria-selected',String(value===builder.filters[key]));if(key==='color'&&value){const dot=el('span','',null,'af-color-dot');dot.style.backgroundColor=value;b.prepend(dot);}}
        details.addEventListener('keydown',e=>{const opts=[...list.querySelectorAll('button')],index=opts.indexOf(d.activeElement);if(e.key==='Escape'){details.open=false;details.querySelector('summary').focus();e.preventDefault();}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();details.open=true;const next=e.key==='Home'?0:e.key==='End'?opts.length-1:index<0?(e.key==='ArrowUp'?opts.length-1:0):(index+(e.key==='ArrowUp'?-1:1)+opts.length)%opts.length;opts[next]?.focus();}});
      }
      const count=Object.values(p.state.cards).filter(c=>C.matches(c,builder.filters)).length;el('p','当前匹配 '+count+' 张卡片',form);
      button('保存卡组',form,async()=>{await p.saveDeck(builder.id,builder.name,builder.filters);await p.saveFilters(builder.filters);deckID=builder.id;mode='browse';query='';selectedID=null;render();},'af-button af-reveal');
      if((p.state.decks||[]).some(g=>g.id===builder.id))button('删除此自定义卡组（保留卡片）',form,async()=>{await p.deleteDeck(builder.id);mode='home';render();},'af-button af-quiet');
    }
    function reviewCard(){
      const g=deck(),head=el('div','',body,'zr-review-head');el('h2',g?.name||'复习',head);el('p',review.entries.filter(e=>e.token).length+' / '+review.entries.length,head,'af-muted');
      const entry=W.current(review),area=el('div','',body,'zr-review-area'),card=el('article','',area,'af-card zr-review-card'),footer=el('div','',body,'zr-review-footer');
      const nav=el('div','',footer,'zr-nav');const prev=button('← 上一张',nav,()=>navigate(true));prev.disabled=pending||review.cursor===0;
      if(entry)button('下一张 →',nav,()=>navigate(false));
      if(!entry){el('h2','本轮复习完成',card);el('p','可返回上一张重新评分，或稍后继续复习到期卡片。',card);button('重新检查到期卡片',footer,start);return;}
      const source=p.state.cards[entry.id];if(!source||source.deleted){el('p','来源已不可用，请结束复习并刷新卡组。',card);return;}
      const c=W.display(source);el('p',date(source)+' · '+source.title,card,'af-muted');el('div',c.front,card,'af-front');
      if(shown){el('div','答案',card,'af-answer-label');rich(c.back,card,'af-answer-text');}
      const actions=el('div','',footer,'af-actionbar');
      if(source.needsConfirmation||source.suspended){el('p','该卡来源有变化或已暂停，请返回卡片编辑处理。',card);return;}
      if(!shown)button('显示答案',actions,reveal,'af-button af-reveal');
      else {
        const times=W.previews(source,entry.token,p.FSRS,revealTime);
        for(const [index,label] of ['重来','困难','良好','容易'].entries()){
          const b=button('',actions,()=>grade(index+1),'af-grade af-grade-'+(index+1));const group=el('span','',b);el('span',label,group);el('small',W.interval(times[index],revealTime),group,'zr-interval');
        }
      }
    }
    function render(){if(destroyed||!p.catalog)return;headerButtons();body.replaceChildren();shell.dataset.mode=mode;shell.setAttribute('aria-busy',String(pending));if(mode==='home')home();else if(mode==='browse')browse();else if(mode==='builder')buildDeck();else reviewCard();status.textContent='';}
    const keydown=e=>{
      if(mode!=='review'||pending||e.repeat||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
      if(e.composedPath().some(n=>n?.matches?.('input,textarea,select,[contenteditable="true"],[data-af-filter]')))return;
      if(e.key===' '){e.preventDefault();e.stopPropagation();reveal();}
      else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();navigate(e.key==='ArrowLeft');}
      else if(/^[1-4]$/.test(e.key)&&shown){e.preventDefault();safe(()=>grade(+e.key))();}
    };
    const down=e=>{if(mode==='review'&&e.pointerType!=='mouse'&&!e.target.closest?.('button,input,textarea'))touch={x:e.clientX,y:e.clientY};};
    const up=e=>{if(!touch)return;const dx=e.clientX-touch.x,dy=e.clientY-touch.y;touch=null;if(Math.abs(dx)>70&&Math.abs(dy)<80)navigate(dx>0);};
    w.addEventListener('keydown',keydown,true);body.addEventListener('pointerdown',down);body.addEventListener('pointerup',up);
    return {render,status,shell,get current(){return mode==='review'?W.current(review)?.id:selectedID;},get shown(){return shown;},destroy(){destroyed=true;w.removeEventListener('keydown',keydown,true);body.removeEventListener('pointerdown',down);body.removeEventListener('pointerup',up);}};
  };
})(this);
