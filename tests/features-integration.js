// Test-only runner. Load with the plugin as scope after integration.js has made fixtures.
(async function(){
  const p=this,checks=[],assert=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
  const delay=ms=>new Promise(r=>Zotero.getMainWindow().setTimeout(r,ms));
  const until=async fn=>{for(let i=0;i<100;i++){if(fn())return;await delay(50);}throw Error('UI operation timed out');};
  try{
    if(!Zotero.DataDirectory.dir.includes('test-runtime'))throw Error('Isolated profile required');
    const owner=Zotero.getMainWindow();p.popups.get(owner)?.close();await until(()=>!p.views.has(owner));
    await p.saveFilters({});await p.open(owner);await until(()=>p.views.has(owner));await p.sync();
    let v=p.views.get(owner),w=v.window;
    const option=(key,value)=>v.shell.querySelector('[data-af-filter="'+key+'"] [data-value="'+value+'"]');
    option('color','#a28ae5').click();await p.queue;
    assert(p.state.filters.color==='#a28ae5','color selection saved');
    w.close();await until(()=>!p.views.has(owner));await p.open(owner);await until(()=>p.views.has(owner));await p.sync();
    v=p.views.get(owner);w=v.window;assert(v.shell.querySelector('[data-af-filter="color"] summary').textContent==='紫色','reopened popup restores selected color');
    const id=v.current;assert(!!id,'filtered due card available');const before=JSON.stringify(p.state.cards[id].fsrs),count=p.state.cards[id].history.length;
    const send=key=>w.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
    send(' ');assert(v.shown,'space reveals filtered card');send('3');await until(()=>p.state.cards[id].history.length===count+1);await delay(80);
    const undo=[...v.shell.querySelectorAll('button')].find(b=>b.textContent==='撤销上一张');assert(!undo.disabled,'undo enabled after successful rating');undo.click();
    await until(()=>p.state.cards[id].history.length===count+2);await p.queue;await delay(80);
    assert(JSON.stringify(p.state.cards[id].fsrs)===before,'undo restores exact prior scheduling');assert(v.current===id&&v.shown,'undo brings prior card back with answer');
    assert(p.state.cards[id].history.at(-1).event==='undo-rating','undo audit event retained');assert(undo.disabled,'undo can only be used once');
    const disk=await IOUtils.readJSON(p.path);assert(disk.filters.color==='#a28ae5','filters persisted on disk');assert(disk.cards[id].history.at(-1).event==='undo-rating','undo persisted on disk');
    w.close();await until(()=>!p.views.has(owner));await p.open(owner);await until(()=>p.views.has(owner));await p.sync();v=p.views.get(owner);
    assert([...v.shell.querySelectorAll('button')].find(b=>b.textContent==='撤销上一张').disabled,'undo is limited to current popup session');
    [...v.shell.querySelectorAll('button')].find(b=>b.textContent==='清除筛选').click();await p.queue;
    assert(Object.values(p.state.filters).every(v=>v===''),'clear filters also persists');
    await IOUtils.writeJSON(PathUtils.join(p.dir,'features-result.json'),{ok:true,zotero:Zotero.version,checks});
  }catch(e){await IOUtils.writeJSON(PathUtils.join(p.dir,'features-result.json'),{ok:false,checks,error:e.message,stack:e.stack});}
}).call(this);
