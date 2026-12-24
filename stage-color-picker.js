const createStageHover=()=>{
 let current,needsMovement=false;
 const clear=()=>current?.();
 // Revealing a control under a stationary mouse also fires pointerenter.
 const resumeOnMove=()=>{clear();needsMovement=true;};
 window.addEventListener('blur',clear);
 return {clear,resumeOnMove,bind(button,preview,restore,{immediate=false}={}){
  let anchorX,anchorY,timer,previewing=false;
  function stop(){
   if(current!==stop)return;
   current=undefined;
   clearTimeout(timer);
   if(previewing){
    previewing=false;
    restore?.();
   }
  }
  function wait(event){
   anchorX=event.clientX;
   anchorY=event.clientY;
   clearTimeout(timer);
   timer=setTimeout(()=>{
    if(!button.isConnected||!button.matches(':hover')){stop();return;}
    previewing=true;
    preview();
   },160);
  }
  button.addEventListener('pointerenter',event=>{
   if(event.pointerType!=='mouse'||event.buttons)return;
   clear();
   current=stop;
   if(immediate){previewing=true;preview();}
   else if(!needsMovement)wait(event);
  });
  button.addEventListener('pointermove',event=>{
   if(current!==stop||previewing||event.pointerType!=='mouse'||event.buttons)return;
   if(needsMovement||Math.hypot(event.clientX-anchorX,event.clientY-anchorY)>5){
    needsMovement=false;
    wait(event);
   }
  });
  button.addEventListener('pointerdown',()=>{if(!previewing)stop();});
  button.addEventListener('pointerleave',stop);
  button.addEventListener('pointercancel',stop);
 }};
};

const StageColorPicker=(preview,commit,swatches)=>{
 const dialog=document.getElementById('stage-color-picker');
 const plane=document.getElementById('stage-color-plane');
 const hex=document.getElementById('stage-color-hex');
 const error=document.getElementById('stage-color-error');
 const [hue,saturation,value]=dialog.querySelectorAll('input[type=range]');
 let opener, h=0, s=0, v=0, current, pointer, dirty=false;

 function toHex(h,s,v){
  const channel=offset=>{
   const sector=(offset+h/60)%6;
   return Math.round(255*v*(1-s*Math.max(0,Math.min(sector,4-sector,1))))
    .toString(16).padStart(2,'0');
  };
  return '#'+channel(5)+channel(3)+channel(1);
 }

 function setHex(color){
  const [red,green,blue]=color.slice(1).match(/../g).map(pair=>parseInt(pair,16)/255);
  const high=Math.max(red,green,blue),low=Math.min(red,green,blue),delta=high-low;
  if(delta){
   const sector=high===red?(green-blue)/delta:high===green?2+(blue-red)/delta:4+(red-green)/delta;
   h=(sector*60+360)%360;
  }
  s=high?delta/high:0;
  v=high;
 }

 function render(color,writeHex=true){
  current=color;
  dialog.style.setProperty('--picker-hue',h);
  dialog.style.setProperty('--picker-saturation',(100*s)+'%');
  dialog.style.setProperty('--picker-value',(100*v)+'%');
  dialog.style.setProperty('--picker-color',color);
  dialog.style.setProperty('--picker-neutral',toHex(h,0,v));
  dialog.style.setProperty('--picker-saturated',toHex(h,1,v));
  dialog.style.setProperty('--picker-bright',toHex(h,s,1));
  hue.value=h;
  saturation.value=s*100;
  value.value=v*100;
  if(writeHex)hex.value=color.toUpperCase();
  showHexError(false);
 }

 function select(color,writeHex){
  if(color!==current){
   dirty=true;
   preview(color);
  }
  render(color,writeHex);
 }

 function persist(){
  if(!dirty)return;
  dirty=false;
  commit();
 }

 function place(){
  if(!dialog.open)return;
  const viewport=window.visualViewport;
  const x=viewport?.offsetLeft??0,y=viewport?.offsetTop??0;
  const viewportWidth=viewport?.width??innerWidth,viewportHeight=viewport?.height??innerHeight;
  const right=x+viewportWidth,bottom=y+viewportHeight;
  dialog.style.maxWidth=Math.max(0,viewportWidth-16)+'px';
  dialog.style.maxHeight=Math.max(0,viewportHeight-16)+'px';
  const anchor=opener.getBoundingClientRect();
  const {width,height}=dialog.getBoundingClientRect();
  const left=getComputedStyle(opener).direction==='rtl'?anchor.right-width:anchor.left;
  const below=anchor.bottom+8,above=anchor.top-height-8;
  const top=below+height<=bottom-8?below:above;
  dialog.style.left=Math.max(x+8,Math.min(left,right-width-8))+'px';
  dialog.style.top=Math.max(y+8,Math.min(top,bottom-height-8))+'px';
 }

 function pickPoint(event){
  const bounds=plane.getBoundingClientRect();
  const fraction=(offset,length)=>Math.max(0,Math.min(1,offset/length));
  s=fraction(event.clientX-bounds.left,bounds.width);
  v=1-fraction(event.clientY-bounds.top,bounds.height);
  select(toHex(h,s,v));
 }
 plane.addEventListener('pointerdown',event=>{
  if(pointer!=null||event.button!==0)return;
  pointer=event.pointerId;
  plane.setPointerCapture(pointer);
  pickPoint(event);
 });
 plane.addEventListener('pointermove',event=>{
  if(event.pointerId===pointer)pickPoint(event);
 });
 plane.addEventListener('lostpointercapture',event=>{
  if(event.pointerId!==pointer)return;
  pointer=null;
  persist();
 });

 for(const slider of [hue,saturation,value]){
  slider.addEventListener('input',()=>{
   // Keep the other channels exact when starting from a typed hex value.
   if(slider===hue)h=Number(hue.value);
   if(slider===saturation)s=Number(saturation.value)/100;
   if(slider===value)v=Number(value.value)/100;
   select(toHex(h,s,v));
  });
  slider.addEventListener('change',persist);
 }

 function showHexError(visible){
  if(visible){
   hex.setAttribute('aria-invalid','true');
   hex.setAttribute('aria-describedby',error.id);
  }else{
   hex.removeAttribute('aria-invalid');
   hex.removeAttribute('aria-describedby');
  }
  error.hidden=!visible;
 }

 function readHex(complete){
  const text=hex.value.trim().replace(/^#/,'').toLowerCase();
  if(!/^[0-9a-f]{6}$/.test(text)&&!(complete&&/^[0-9a-f]{3}$/.test(text))){
   showHexError(complete);
   return;
  }
  const color='#'+(text.length===3?[...text].map(digit=>digit.repeat(2)).join(''):text);
  setHex(color);
  select(color,complete);
  if(complete)persist();
 }
 hex.addEventListener('input',()=>readHex(false));
 hex.addEventListener('change',()=>readHex(true));
 hex.addEventListener('keydown',event=>{
  if(event.key!=='Enter')return;
  event.preventDefault();
  readHex(true);
 });

 const choices=document.getElementById('stage-color-swatches'),swatchHover=createStageHover();
 for(const color of swatches){
  const button=document.createElement('button');
  button.type='button';
  button.title=color.toUpperCase();
  button.setAttribute('aria-label',button.title);
  button.style.setProperty('--swatch',color);
  const apply=()=>{
   setHex(color);
   select(color);
   persist();
  };
  button.onclick=()=>{swatchHover.clear();apply();};
  swatchHover.bind(button,apply);
  choices.append(button);
 }

 document.getElementById('stage-color-close').onclick=()=>dialog.close();
 let outside=false;
 const backdrop=event=>{
  if(event.target!==dialog)return false;
  const box=dialog.getBoundingClientRect();
  return event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom;
 };
 dialog.addEventListener('pointerdown',event=>{outside=backdrop(event);});
 dialog.addEventListener('click',event=>{
  if(outside&&backdrop(event))dialog.close();
  outside=false;
 });
 dialog.addEventListener('close',()=>{
  swatchHover.clear();
  persist();
  opener.focus({preventScroll:true});
 });
 window.addEventListener('resize',place);
 window.visualViewport?.addEventListener('resize',place);
 window.visualViewport?.addEventListener('scroll',place);
 document.addEventListener('fullscreenchange',()=>{
  if(dialog.open)dialog.close();
 });
 document.addEventListener('puts-language-change',place);

 return {
  open(trigger,color){
   if(dialog.open)return;
   opener=trigger;
   setHex(color);
   render(color);
   (document.fullscreenElement||document.body).append(dialog);
   dialog.showModal();
   place();
  }
 };
};
