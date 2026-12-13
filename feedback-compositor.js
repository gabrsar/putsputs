// Shared rendering infrastructure, not shared visual content. Keep old ink in
// a bounded texture and blur that small texture once, never the full viewport.
(() => {
 const surface=(width,height)=>{
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  return {canvas,drawingContext:canvas.getContext('2d')};
 };
 // Atenua a tinta antiga em intervalos, deixando a tinta nova intacta.
 window.avsAgeInk=(surface,state,dt,{interval,halfLife,blur=0,saturation=1,stretchX=0,stretchY=0})=>{
  state.elapsed=(state.elapsed??0)+Math.max(0,Math.min(.2,dt));
  if(state.elapsed<interval)return;
  const seconds=state.elapsed;
  state.elapsed=0;
  const {canvas,drawingContext:c}=surface,{width:w,height:h}=canvas;
  c.save();
  try{
   c.setTransform(1,0,0,1,0,0);
   if(blur||saturation!==1||stretchX||stretchY){
    c.save();
    c.translate(w*.5,h*.5);
    c.scale(Math.exp(stretchX*seconds),Math.exp(stretchY*seconds));
    c.globalCompositeOperation='copy';
    c.filter='blur('+blur+'px) saturate('+Math.pow(saturation,seconds)+')';
    c.drawImage(canvas,-w*.5,-h*.5);
    c.restore();
   }
   c.globalCompositeOperation='source-over';
   c.filter='none';
   c.globalAlpha=1-Math.pow(.5,seconds/halfLife);
   c.fillStyle='#000';
   c.fillRect(0,0,w,h);
   // A redução discreta dissolve a tinta residual abaixo da precisão do alfa.
   state.shadowAge=(state.shadowAge??0)+seconds;
   if(state.shadowAge>=8){
    state.shadowAge%=8;
    c.globalAlpha=1;
    c.globalCompositeOperation='color-burn';
    c.fillStyle='#fefefe';
    c.fillRect(0,0,w,h);
   }
  }finally{c.restore();}
 };
 window.avsCompositeFeedback=(p,a,state,ink,ttl=.7,bloom=4,dt=a.dt||1/60,decayRate=1,warp=null,fullResolution=false)=>{
  const width=p.canvas.width,height=p.canvas.height;
  const scale=Math.min(.70,Math.sqrt(240000/Math.max(1,width*height)));
  const w=fullResolution?width:Math.max(1,Math.round(width*scale));
  const h=fullResolution?height:Math.max(1,Math.round(height*scale));
  const glowWidth=Math.max(1,Math.round(width*scale*.55)),glowHeight=Math.max(1,Math.round(height*scale*.55));
  let history=state.feedbackComposite;
  if(!history){
   history=state.feedbackComposite={trail:surface(w,h),glow:surface(glowWidth,glowHeight)};
   const previous=state.dispose;
   state.dispose=()=>{
    for(const layer of [history.trail,history.glow])layer.canvas.width=layer.canvas.height=0;
    state.feedbackComposite=null;previous?.();
   };
  }
  if(history.trail.canvas.width!==w||history.trail.canvas.height!==h){
   const next=surface(w,h);next.drawingContext.drawImage(history.trail.canvas,0,0,w,h);
   history.trail.canvas.width=history.trail.canvas.height=0;history.trail=next;
   history.glow.canvas.width=glowWidth;history.glow.canvas.height=glowHeight;
  }
  const trail=history.trail,c=trail.drawingContext;
  if(warp&&dt>0){
   c.save();c.translate(w*.5,h*.5);c.rotate(warp.rotation*dt);
   c.scale(Math.exp(warp.x*dt),Math.exp(warp.y*dt));
   c.globalCompositeOperation='copy';c.drawImage(trail.canvas,-w*.5,-h*.5);c.restore();
  }
  c.globalCompositeOperation='source-over';c.globalAlpha=1-Math.exp(-Math.max(0,Math.min(.1,dt))/Math.max(.02,ttl));
  c.fillStyle='#000';c.fillRect(0,0,w,h);c.globalAlpha=1;
  window.avsDecayHistory(trail,dt*decayRate);
  c.drawImage(ink.canvas,0,0,w,h);
  const glow=history.glow,g=glow.drawingContext,gw=glow.canvas.width,gh=glow.canvas.height;
  g.clearRect(0,0,gw,gh);g.filter=`blur(${Math.max(.35,bloom*scale*.55).toFixed(2)}px)`;
  g.drawImage(trail.canvas,0,0,gw,gh);g.filter='none';
  const out=p.drawingContext;out.save();
  try{
   out.setTransform(1,0,0,1,0,0);out.filter='none';out.globalAlpha=1;out.globalCompositeOperation='source-over';
   out.drawImage(trail.canvas,0,0,width,height);
   // Screen light must come after the opaque history or it is simply painted over.
   out.globalCompositeOperation='screen';out.globalAlpha=.24;out.drawImage(glow.canvas,0,0,width,height);
   // Current linework remains crisp at native resolution while the tail is soft.
   out.globalCompositeOperation='source-over';out.globalAlpha=.65;out.drawImage(ink.canvas,0,0,width,height);
  }finally{out.restore();}
 };
})();
