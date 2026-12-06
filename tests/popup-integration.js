// Execute from Zotero's Run JavaScript in the isolated test-runtime profile only.
var run=async function(){
  if(!Zotero.DataDirectory.dir.includes('test-runtime'))throw Error('Only run in isolated test-runtime');
  const checks=[],assert=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
  const delay=ms=>new Promise(r=>Zotero.getMainWindow().setTimeout(r,ms));
  const until=async fn=>{for(let i=0;i<100;i++){const value=fn();if(value)return value;await delay(100);}throw Error('Timed out waiting for popup');};
  const report=PathUtils.join(Zotero.DataDirectory.dir,'popup-integration-result.json');
  try{
    const {AddonManager}=ChromeUtils.importESModule('resource://gre/modules/AddonManager.sys.mjs');
    const path=PathUtils.join(PathUtils.parent(PathUtils.parent(Zotero.DataDirectory.dir)),'dist','annotation-flashcards-0.2.1.xpi');
    const install=await AddonManager.getInstallForFile(Zotero.File.pathToFile(path));if(install.error)throw Error('Install '+install.error);await install.install();
    const addon=await AddonManager.getAddonByID('annotation-flashcards@local.zotero');assert(addon.isActive&&addon.version==='0.2.1','release XPI active');
    const owner=Zotero.getMainWindow();owner.document.getElementById('annotation-flashcards-menu').dispatchEvent(new owner.Event('command'));
    const popup=await until(()=>[...Services.wm.getEnumerator(null)].find(w=>!w.closed&&w.document.getElementById('flashcards-root')));
    const p=popup.arguments[0].plugin;const v=await until(()=>p.views.get(owner));await p.sync();
    assert(v.window!==owner&&v.window===popup,'separate native popup');assert(v.shell.querySelectorAll('[data-af-filter]').length===6,'all six filters retained');
    await delay(250);assert(popup.getComputedStyle(v.shell).display==='flex','stylesheet loaded');
    assert(!v.shell.classList.contains('af-filters-open'),'filters collapsed by default');
    assert(v.shell.querySelectorAll('select').length===0,'no native select popup dependency');
    const color=v.shell.querySelector('[data-af-filter="color"]');
    assert(color.querySelectorAll('[role=option]').length===9,'all eight official colors plus All');
    const option=color.querySelector('[data-value="#2ea8e5"]');option.click();
    assert(color.querySelector('summary').textContent.includes('蓝色'),'color selection updates label');
    assert(v.shell.querySelector('.af-status').textContent.includes('0 张'),'absent color correctly yields empty filter');
    color.querySelector('[data-value=""]').click();
    for(const key of ['library','collection','parent','source','type']){
      const field=v.shell.querySelector('[data-af-filter="'+key+'"]'),choice=field.querySelectorAll('[role=option]')[1];
      if(choice){const label=choice.textContent;choice.click();assert(field.querySelector('summary').textContent===label,key+' selection retained');}
      [...v.shell.querySelectorAll('button')].find(b=>b.textContent==='清除筛选').click();
    }
    const selected=Object.values(p.state.cards).find(c=>!c.deleted&&!c.suspended&&!c.needsConfirmation&&p.FlashcardCore.due(c));assert(!!selected,'due fixture exists');
    const send=(key,options={},target=popup)=>target.dispatchEvent(new popup.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,...options}));
    let id=v.current,before=p.state.cards[id].history.length;
    send('3');await delay(50);assert(p.state.cards[id].history.length===before,'hidden answer cannot be rated');
    send(' ');assert(v.shown,'space reveals answer');
    send('3',{repeat:true});await delay(50);assert(p.state.cards[id].history.length===before,'held rating ignored');
    send('3');await until(()=>p.state.cards[id].history.length===before+1);await p.queue;await delay(30);
    assert(p.state.cards[id].history.at(-1).rating===3,'keyboard 3 persists Good rating');assert(!v.shown,'next card starts face down');
    const input=v.shell.querySelector('[data-af-filter]');send(' ',{},input);assert(!v.shown,'space in filter input ignored');
    send(' ');id=v.current;before=p.state.cards[id].history.length;send('2',{},input);await delay(50);assert(p.state.cards[id].history.length===before,'rating in filter input ignored');
    const footer=v.shell.querySelector('.af-actionbar').getBoundingClientRect();assert(footer.height>40&&footer.bottom<=popup.innerHeight,'rating controls stay inside window');
    await p.open(owner);assert(p.popups.size===1,'reopen focuses existing popup');
    popup.close();await until(()=>!p.views.has(owner));assert(!p.popups.has(owner),'closing removes popup view');
    await p.open(owner);await until(()=>p.views.has(owner));assert(p.state.cards[id].history.length===before,'reopen preserves history');
    const result={ok:true,zotero:Zotero.version,plugin:addon.version,checks};await IOUtils.writeJSON(report,result);return JSON.stringify(result);
  }catch(e){const result={ok:false,checks,error:e.message,stack:e.stack};await IOUtils.writeJSON(report,result);return JSON.stringify(result);}
};
