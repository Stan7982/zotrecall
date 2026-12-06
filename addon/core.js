(function(root) {
  'use strict';
  const empty = () => ({format:'annotation-flashcards', version:1, cards:{}, updatedAt:null});
  const normalize = s => String(s || '').replace(/\r\n/g,'\n').trim();
  function validate(s) {
    if (!s || s.format !== 'annotation-flashcards' || s.version !== 1 || !s.cards || Array.isArray(s.cards)) throw new Error('不支持或损坏的状态文件');
    if(s.decks!==undefined&&(!Array.isArray(s.decks)||s.decks.some(d=>!d||typeof d.name!=='string'||!/^custom:[a-z0-9-]+$/i.test(d.id)||!d.filters||typeof d.filters!=='object')))throw new Error('无效卡组定义');
    for (const [id,c] of Object.entries(s.cards)) {
      if (!c || c.id !== id || !/^\d+:[A-Z0-9]+(?::qa)?$/.test(id) || !Array.isArray(c.history) || !Array.isArray(c.revisions)) throw new Error('无效卡片记录');
      if (!Number.isInteger(c.libraryID) || c.libraryID<1 || typeof c.front!=='string' || typeof c.back!=='string' || !Array.isArray(c.collections) || !c.collections.every(Number.isInteger) || typeof c.color!=='string' || !['highlight','underline','note'].includes(c.type)) throw new Error('无效来源字段');
      if(c.localEdit&&(typeof c.localEdit.front!=='string'||typeof c.localEdit.back!=='string'))throw new Error('无效本地编辑');
      if (c.fsrs && (!Number.isFinite(new Date(c.fsrs.due).getTime()) || !Number.isFinite(c.fsrs.stability) || !Number.isFinite(c.fsrs.difficulty))) throw new Error('无效 FSRS 状态');
    }
    return s;
  }
  function reconcile(state, sources, now = new Date()) {
    const stamp = now.toISOString(), seen = new Set();
    for (const source of sources) {
      const id = source.id; if (seen.has(id)) throw new Error('重复来源 ' + id); seen.add(id);
      const old = state.cards[id];
      const front = normalize(source.front), back = normalize(source.back);
      if (!old) state.cards[id] = {...source, front, back, history:[], revisions:[], fsrs:null, suspended:false, deleted:false, needsConfirmation:false, createdAt:stamp};
      else {
        const changed = old.front !== front || old.back !== back;
        if (changed) old.revisions.push({at:stamp, front:old.front, back:old.back, fsrs:old.fsrs});
        Object.assign(old, source, {front, back, deleted:false});
        if (changed) old.needsConfirmation = true;
      }
    }
    for (const c of Object.values(state.cards)) if (!seen.has(c.id)) c.deleted = true;
    state.updatedAt = stamp; return state;
  }
  function matches(c, f) {
    return !c.deleted && (!f.library || c.libraryID === +f.library) && (!f.collection || c.collections.includes(+f.collection)) &&
      (!f.parent || c.parentID === +f.parent) && (!f.source || c.sourceID === +f.source) &&
      (!f.color || c.color === f.color.toLowerCase()) && (!f.type || c.type === f.type);
  }
  function due(c, now = new Date()) { return !c.deleted && !c.suspended && !c.needsConfirmation && (!c.fsrs || new Date(c.fsrs.due) <= now); }
  function rate(c, rating, FSRS, now = new Date()) {
    if (![1,2,3,4].includes(rating) || !due(c, now)) throw new Error('卡片未到期、已暂停或需要确认内容');
    const card = c.fsrs ? {...c.fsrs, due:new Date(c.fsrs.due), ...(c.fsrs.last_review ? {last_review:new Date(c.fsrs.last_review)} : {})} : FSRS.createEmptyCard(now);
    const result = FSRS.fsrs({enable_fuzz:false}).next(card, now, rating);
    c.history.push({at:now.toISOString(), rating, scheduler:'ts-fsrs@5.4.2', before:c.fsrs, log:JSON.parse(JSON.stringify(result.log))});
    c.fsrs = JSON.parse(JSON.stringify(result.card)); return c;
  }
  function parseQA(text) {
    const m = normalize(text).match(/^Q:\s*([\s\S]+?)\nA:\s*([\s\S]+)$/);
    return m && !/\nQ:/.test(m[2]) ? {front:m[1].trim(), back:m[2].trim()} : null;
  }
  function filters(value={}) {
    const result={};
    for(const key of ['library','collection','parent','source']) {const v=String(value?.[key]??'');result[key]=/^[1-9]\d*$/.test(v)?v:'';}
    result.color=['#ffd400','#ff6666','#5fb236','#2ea8e5','#a28ae5','#e56eee','#f19837','#aaaaaa'].includes(value?.color)?value.color:'';
    result.type=['highlight','underline','note'].includes(value?.type)?value.type:'';return result;
  }
  function grade(state,id,rating,FSRS,now=new Date()) {
    const c=state.cards[id];if(!c)throw new Error('卡片不存在');rate(c,rating,FSRS,now);
    const token={id,index:c.history.length-1,after:JSON.parse(JSON.stringify(c.fsrs)),revisionCount:c.revisions.length,front:c.front,back:c.back};
    state.lastRating=token;return JSON.parse(JSON.stringify(token));
  }
  function undo(state,token,now=new Date()) {
    if(!token||JSON.stringify(state.lastRating)!==JSON.stringify(token))throw new Error('只能撤销最近一次评分');
    const c=state.cards[token.id],log=c?.history[token.index];
    if(!c||c.deleted||c.needsConfirmation||c.revisions.length!==token.revisionCount||c.front!==token.front||c.back!==token.back||c.history.length!==token.index+1||!log?.rating||log.voidedAt||JSON.stringify(c.fsrs)!==JSON.stringify(token.after))throw new Error('卡片内容或进度已变化，不能撤销这次评分');
    const at=now.toISOString();log.voidedAt=at;
    c.history.push({at,event:'undo-rating',undoOf:token.index,before:c.fsrs,restored:log.before});
    c.fsrs=log.before?JSON.parse(JSON.stringify(log.before)):null;state.lastRating=null;return c.id;
  }
  function replaceGrade(state,token,rating,FSRS,now=new Date()) {
    const c=state.cards[token?.id],log=c?.history[token?.index];
    if(![1,2,3,4].includes(rating)||!c||c.deleted||c.suspended||c.needsConfirmation||c.revisions.length!==token.revisionCount||c.front!==token.front||c.back!==token.back||c.history.length!==token.index+1||!log?.rating||log.voidedAt||JSON.stringify(c.fsrs)!==JSON.stringify(token.after))throw new Error('该卡来源或进度已变化，请结束本次复习后重新开始');
    const original=log.before?JSON.parse(JSON.stringify(log.before)):null;
    const probe={...c,fsrs:original,history:[]};rate(probe,rating,FSRS,now);
    log.voidedAt=now.toISOString();c.history.push({at:now.toISOString(),event:'replace-rating',replaces:token.index,before:c.fsrs,restored:original});c.fsrs=original;
    return grade(state,c.id,rating,FSRS,now);
  }
  const api = {empty, validate, reconcile, matches, due, rate, parseQA,filters,grade,undo,replaceGrade};
  if (typeof module !== 'undefined') module.exports = api;
  root.FlashcardCore = api;
})(this);
