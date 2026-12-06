window.addEventListener('load',async()=>{
  const {plugin,owner}=window.arguments[0];
  try {await plugin.mountPopup(window,owner);} catch(e){plugin.error(e);}
},{once:true});
