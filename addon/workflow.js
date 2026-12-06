(function(root){
  'use strict';
  function display(card){return {...card,front:card.localEdit?.front??card.front,back:card.localEdit?.back??card.back};}
  function initialize(state,Core){if(state.decks!==undefined)return;state.decks=[];const previous=Core.filters(state.filters);if(Object.values(previous).some(Boolean))saveDeck(state,'custom:previous-filters','上次筛选',previous,Core);}
  function decks(state,catalog){
    const result=[{id:'all',name:'全部卡片',kind:'all',filters:{}}];
    for(const c of catalog.collections.filter(c=>!c.parentID)){const library=catalog.libraries.find(l=>l.id===c.libraryID);result.push({id:'collection:'+c.libraryID+':'+c.id,name:c.name,subtitle:library?.name||'',kind:'collection',filters:{library:String(c.libraryID),collection:String(c.id)}});}
    for(const d of state.decks||[])result.push({...d,kind:'custom'});return result;
  }
  function cards(state,deck,Core){return Object.values(state.cards).filter(c=>Core.matches(c,deck.filters||{}));}
  function saveDeck(state,id,name,filters,Core){
    name=String(name||'').trim();if(!name||name.length>100||!/^custom:[a-z0-9-]+$/i.test(id))throw Error('卡组名称应为 1–100 字');
    state.decks ||= [];const d={id,name,filters:Core.filters(filters)};const i=state.decks.findIndex(d=>d.id===id);if(i<0)state.decks.push(d);else state.decks[i]=d;return d;
  }
  function edit(state,id,front,back,reset,now=new Date()){
    const c=state.cards[id];if(!c||c.deleted)throw Error('来源已不可用');front=String(front).trim();back=String(back).trim();if(!front)throw Error('正面不能为空');
    c.history.push({event:'local-edit',at:now.toISOString(),beforeEdit:c.localEdit||null,before:c.fsrs,reset:!!reset});
    c.localEdit={front,back,updatedAt:now.toISOString()};if(reset)c.fsrs=null;
  }
  function clearEdit(state,id,now=new Date()){const c=state.cards[id];if(!c)throw Error('卡片不存在');c.history.push({event:'clear-local-edit',at:now.toISOString(),beforeEdit:c.localEdit||null});delete c.localEdit;}
  function session(ids){return {entries:[...new Set(ids)].map(id=>({id,token:null})),cursor:0};}
  function current(s){return s.entries[s.cursor];}
  function previous(s){if(s.cursor>0)s.cursor--;}
  function next(s){const e=current(s);if(!e)return;if(e.token){s.cursor++;return;}s.entries.splice(s.cursor,1);s.entries.push(e);}
  function rated(s,token){const e=current(s);if(!e||e.id!==token.id)throw Error('复习会话已变化');e.token=token;s.cursor++;}
  function previews(c,token,FSRS,now=new Date()){
    const existing=token?c.history[token.index]?.before:c.fsrs;
    const card=existing?{...existing,due:new Date(existing.due),...(existing.last_review?{last_review:new Date(existing.last_review)}:{})}:FSRS.createEmptyCard(now);
    const scheduler=FSRS.fsrs({enable_fuzz:false});return [1,2,3,4].map(r=>scheduler.next({...card},now,r).card.due);
  }
  function interval(due,now){const minutes=Math.max(1,Math.round((new Date(due)-new Date(now))/60000));return minutes<60?minutes+' 分钟':minutes<1440?Math.round(minutes/60)+' 小时':Math.round(minutes/1440)+' 天';}
  const api={display,initialize,decks,cards,saveDeck,edit,clearEdit,session,current,previous,next,rated,previews,interval};root.FlashcardWorkflow=api;if(typeof module!=='undefined')module.exports=api;
})(this);
