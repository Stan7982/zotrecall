(function(root){
  'use strict';
  function action(event,state){
    if(event.repeat||event.isComposing||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||state.editable||state.pending)return null;
    if(event.key==='Escape')return 'close';if(!state.hasCard)return null;
    if((event.key===' '||event.code==='Space')&&!state.shown)return 'reveal';
    if(/^[1-4]$/.test(event.key)&&state.shown&&state.canRate)return Number(event.key);return null;
  }
  root.FlashcardShortcuts={action};if(typeof module!=='undefined')module.exports={action};
})(this);
