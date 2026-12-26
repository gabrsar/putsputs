(() => {
 'use strict';
 const action=document.getElementById('faq-install-action');
 const button=document.getElementById('faq-install');
 const standalone=matchMedia('(display-mode: standalone)');
 let request=null,installed=false;
 function refresh(){
  action.hidden=!request||installed||standalone.matches||!!navigator.standalone;
 }
 window.addEventListener('beforeinstallprompt',event=>{
  if(typeof event.prompt!=='function')return;
  event.preventDefault();
  request=event;
  refresh();
 });
 window.addEventListener('appinstalled',()=>{
  installed=true;
  request=null;
  refresh();
 });
 standalone.addEventListener?.('change',refresh);
 button.addEventListener('click',async()=>{
  if(!request||action.hidden)return;
  const pending=request;
  request=null;
  refresh();
  // A dismissed or expired prompt cannot be reused. Manual steps remain visible.
  try{await pending.prompt();}
  catch{ /* The browser withdrew its install offer. */ }
  if(document.activeElement===document.body&&action.closest('dialog').open){
   action.closest('details').querySelector('summary').focus({preventScroll:true});
  }
 });
})();
