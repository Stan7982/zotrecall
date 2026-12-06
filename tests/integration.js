// Test-only runner: copied solely into an isolated profile, never shipped in the XPI.
(async function() {
  const p=this, checks=[];
  const assert=(ok,name)=>{if(!ok) throw new Error(name);checks.push(name);};
  try {
    await Zotero.uiReadyPromise;
    const libraryID=Zotero.Libraries.userLibraryID;
    if(!Zotero.DataDirectory.dir.includes('test-runtime')) throw new Error('Refusing fixtures outside isolated test-runtime');
    const previous=await Zotero.Items.getAll(libraryID,false,false);
    if(previous.length) await Zotero.Items.erase(previous.filter(i=>!i.parentID).map(i=>i.id));
    const oldGroup=Zotero.Groups.get(900000001);
    if(oldGroup){const previousGroupItems=await Zotero.Items.getAll(oldGroup.libraryID,false,false);await Zotero.Items.erase(previousGroupItems.filter(i=>!i.parentID).map(i=>i.id));}
    await p.transaction(s=>{Object.assign(s,p.FlashcardCore.empty());});
    const col=new Zotero.Collection();col.libraryID=libraryID;col.name='Test parent';await col.saveTx();
    const sub=new Zotero.Collection();sub.libraryID=libraryID;sub.name='Test child';sub.parentID=col.id;await sub.saveTx();
    const book=new Zotero.Item('book');book.libraryID=libraryID;book.setField('title','Flashcards isolated integration fixture');book.setCollections([sub.id]);await book.saveTx();
    const pdf=new Zotero.Item('attachment');pdf.libraryID=libraryID;pdf.parentID=book.id;pdf.attachmentLinkMode=Zotero.Attachments.LINK_MODE_IMPORTED_FILE;pdf.attachmentContentType='application/pdf';pdf.attachmentPath='storage:fixture.pdf';pdf.setField('title','fixture.pdf');await pdf.saveTx();
    const annotation=new Zotero.Item('annotation');annotation.libraryID=libraryID;annotation.parentID=pdf.id;annotation.annotationType='highlight';annotation.annotationText='thereof — of the thing just mentioned';annotation.annotationComment='第一段：它的、其中的。\n\n第二段：完整保留多段评论。';annotation.annotationColor='#2ea8e5';annotation.annotationPageLabel='1';annotation.annotationSortIndex='00000|000000|00000';annotation.annotationPosition=JSON.stringify({pageIndex:0,rects:[[20,20,220,45]]});await annotation.saveTx();
    const note=new Zotero.Item('note');note.libraryID=libraryID;note.setNote('<p>Q: Explicit question</p><p>A: First answer paragraph</p><p>Second answer paragraph</p>');await note.saveTx();
    const plain=new Zotero.Item('note');plain.libraryID=libraryID;plain.setNote('<p>Do not invent a question from this prose.</p>');await plain.saveTx();
    await p.sync();const id=libraryID+':'+annotation.key;
    assert(!!p.state.cards[id],'annotation discovered');
    assert(p.state.cards[id].back.includes('\n\n'),'paragraphs retained');
    assert(p.state.cards[id].collections.includes(col.id),'ancestor collection inherited');
    assert(Object.keys(p.state.cards).length===2,'only explicit QA note converted');
    const originalJSON=JSON.stringify(annotation.toJSON());
    const w=Zotero.getMainWindow();await p.open(w);
    for(let i=0;i<100&&!p.views.has(w);i++)await new Promise(r=>setTimeout(r,100));
    const v=p.views.get(w);
    await p.sync();
    assert(!!v?.shell.querySelector('[data-af-filter]'),'native popup renders filters');
    const click=text=>{const b=[...v.shell.querySelectorAll('button')].find(b=>b.textContent.startsWith(text));assert(!!b,'button exists: '+text);b.click();};
    click('显示答案');assert(v.shown,'answer shown');
    await p.grade(id,3);assert(p.state.cards[id].history.length===1,'FSRS grade persisted');
    assert(JSON.stringify(annotation.toJSON())===originalJSON,'review did not alter original annotation');
    const due=p.state.cards[id].fsrs.due;
    annotation.annotationComment+='\n第三段：修改测试';await annotation.saveTx();
    for(let attempt=0;attempt<40 && !p.state.cards[id].needsConfirmation;attempt++) await new Promise(r=>setTimeout(r,100));
    assert(p.state.cards[id].needsConfirmation,'edit suspended pending decision');
    assert(p.state.cards[id].back.includes('第三段'),'notifier automatically synchronized edit');
    assert(p.state.cards[id].fsrs.due===due,'edit retained schedule');
    await p.confirm(id,false);
    annotation.deleted=true;await annotation.saveTx();await p.sync();assert(p.state.cards[id].deleted,'trash archived');
    annotation.deleted=false;await annotation.saveTx();await p.sync();assert(!p.state.cards[id].deleted && p.state.cards[id].history.length===1,'restore retained history');
    const onDisk=p.FlashcardCore.validate(await IOUtils.readJSON(p.path));assert(onDisk.cards[id].history.length===1,'disk state readable');
    assert((await IOUtils.readJSON(p.path+'.bak')).format==='annotation-flashcards','automatic backup exists');
    annotation.annotationType='underline';annotation.annotationColor='#a28ae5';await annotation.saveTx();await p.sync();
    assert(p.state.cards[id].type==='underline' && p.state.cards[id].color==='#a28ae5','underline and purple metadata synchronized');
    assert(p.state.cards[id].history.length===1 && !p.state.cards[id].needsConfirmation,'metadata-only edit retained schedule without text confirmation');
    const group=oldGroup || new Zotero.Group({groupID:900000001,name:'Isolated group fixture',description:'Local integration test only',version:0,editable:true,filesEditable:true});
    await group.save();
    const groupBook=new Zotero.Item('book');groupBook.libraryID=group.libraryID;groupBook.setField('title','Group fixture');await groupBook.saveTx();
    const groupPDF=new Zotero.Item('attachment');groupPDF.libraryID=group.libraryID;groupPDF.parentID=groupBook.id;groupPDF.attachmentLinkMode=Zotero.Attachments.LINK_MODE_IMPORTED_FILE;groupPDF.attachmentContentType='application/pdf';groupPDF.attachmentPath='storage:group.pdf';groupPDF.setField('title','group.pdf');await groupPDF.saveTx();
    const groupA=new Zotero.Item('annotation');groupA.libraryID=group.libraryID;groupA.key=annotation.key;await groupA.loadPrimaryData();groupA.parentID=groupPDF.id;
    for(const field of ['annotationType','annotationText','annotationComment','annotationColor','annotationPageLabel','annotationSortIndex','annotationPosition']) groupA[field]=annotation[field];
    await groupA.saveTx();await p.sync();
    assert(!!p.state.cards[group.libraryID+':'+annotation.key] && !!p.state.cards[id],'same annotation key in personal and group libraries stays distinct');
    assert(p.catalog.libraries.some(l=>l.id===group.libraryID),'group library selectable');
    // Leave a new card on screen for visual inspection.
    await p.confirm(id,true);p.render();
    await IOUtils.writeJSON(PathUtils.join(p.dir,'integration-result.json'),{ok:true,version:Zotero.version,checks});
  }catch(e){await IOUtils.writeJSON(PathUtils.join(p.dir,'integration-result.json'),{ok:false,checks,error:e.message,stack:e.stack});}
}).call(this);
