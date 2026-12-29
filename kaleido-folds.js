// Draw smaller reflections at points on the parent curve, in its local frame.
(() => {
 const TAU=Math.PI*2;
 const wrap=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 window.avsFoldPulse=(a,s,level)=>{
  const dt=Math.min(.1,Math.max(0,a.analysisDt??a.dt??0));
  const hit=Math.min(1,Math.max(a.rhythm?.onset??0,2*(level-(s.foldLevel??level))));
  s.foldLevel=level;
  s.front=(s.front??2)+dt*1.75;
  if(a.reducedMotion)s.pressure=0;
  else if(hit>.23&&s.front>.97){s.front=0;s.pressure=hit;}
  return {front:s.front,pressure:s.pressure??0};
 };
 window.avsNestedKaleido=(g,p,{count,radius,time,value,mids,highs,wave,silk,petals,elementHue,frameAlpha,front=2,pressure=0,silkMode=0,aperture=0})=>{
  const ctx=g.drawingContext,wedge=TAU/count;
  const ribbons=silk?8:10,noise=p.noise(time*.09,17);
  const bend=silk?[8.1,5.3,14.5,18.2,11.2][silkMode]:9.8+2.8*Number(petals);
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  for(let stripe=0;stripe<ribbons;stripe++){
   const strength=value(stripe*(silk?4:3));
   const hue=elementHue?.(stripe)??(silk?[196+stripe*26+time*5,145+stripe*12+22*Math.sin(time*.12),
    356+stripe*9+12*Math.sin(time*.19),254+stripe*13+time*2,193+stripe*21+17*Math.sin(time*.19)][silkMode]:147+stripe*25+time*3.5);
   const main=new Path2D(),children=new Path2D(),tips=new Path2D();
   const drift=time*.107;
   const radial=.48+.24*Math.sin(time*.22+stripe*1.89+noise*.82);
   const curlWidth=.23+p.noise(drift+.6,stripe*.69+3)*.19;
   const cluster=p.noise(drift*.79,stripe*.81+48);
   const modulation=wrap((cluster-.34)*2.9,0,1);
   // Keep liquid reflections legible through quiet passages and noise troughs.
   const activity=silk?modulation:.45+.55*modulation;
   // Neighbouring folds pick up the same displacement progressively.
   const center=front-stripe*(silk?.047:.018);
   const curve=(u,level)=>{
    const fan=Math.sin(u*Math.PI),phase=u*bend-time*(level%2?.62:.46)+stripe*.38;
    const curlCenter=level? .37+.24*Math.sin(time*.19+stripe*1.29+level*1.16):radial;
    const distance=(u-curlCenter)/curlWidth;
    const curl=Math.sin(distance*3.95+level*.71)*Math.exp(-distance*distance*.87);
    const ribbonWave=Math.sin(phase)*(.56+.44*Math.exp(-distance*distance));
    const r=Math.pow(u,level?1.28:1.10)*(1+.105*fan*curl*(.30+strength));
    const angle=(.02+stripe/ribbons*.29)*fan+ribbonWave*fan*(.28+strength*.29)+curl*fan*(.15+mids*.28);
    const d=u-center+level*.08;
    const envelope=pressure*fan*Math.max(0,1-d*d*(silk?10:16))**2;
    const ripple=silk?envelope*.22:envelope*Math.sin(d*22)*.24;
    return [r*(1+(silk?0:ripple*.36)),angle+ripple+fan*wave(u)*highs*.19];
   };
   const build=(level,span,spread)=>{
    const coords=[],samples=level===0?54:level===1?21:13;
    for(let j=0;j<=samples;j++){
     const u=j/samples,[r,curveAngle]=curve(u,level);
     let angle=curveAngle*spread,distance=span*r;
     if(silk&&level===0){
      // Fan out the roots on a scalloped ring, leaving a quiet central eye.
      const start=aperture*(1+.27*Math.sin(stripe*1.6+time*.27));
      distance=start+(span-start)*r;
      angle+=wedge*((stripe+.5)/(2*ribbons))*(1-u)*(1-u);
      if(silkMode===1)angle+=.48*wedge*Math.sin(u*3.14);
      if(silkMode===2)angle+=wedge*.36*Math.sin(u*12.+time*.3+stripe*.8);
      if(silkMode===3)angle+=wedge*.26*Math.sin(26.*u+stripe*1.7);
      if(silkMode===4)angle+=wedge*.33*Math.sin(7.*u-time*.48)*Math.sin(Math.PI*u);
     }
     coords.push(distance*Math.cos(angle),distance*Math.sin(angle));
    }
    return coords;
   };
   const trunk=build(0,radius,wedge*.91);
   const branch=build(1,radius*(.221+noise*.070),wedge*1.32);
   const twig=build(2,radius*(.084+noise*.037),wedge*1.70);
   const draw=(path,points,x,y,angle,mirror)=>{
    const cos=Math.cos(angle),sin=Math.sin(angle);
    path.moveTo(x+points[0]*cos-points[1]*mirror*sin,y+points[0]*sin+points[1]*mirror*cos);
    for(let i=2;i<points.length;i+=2){
     const u=points[i],v=points[i+1]*mirror;
     path.lineTo(x+u*cos-v*sin,y+u*sin+v*cos);
    }
   };
   const at=(points,u)=>{
    const index=u*(points.length/2-1),i=Math.min(points.length/2-2,Math.floor(index))*2,f=index-i/2;
    return [points[i]+(points[i+2]-points[i])*f,points[i+1]+(points[i+3]-points[i+1])*f];
   };
   const anchor=(points,u)=>{
    const [x,y]=at(points,u),[x0,y0]=at(points,u-.023),[x1,y1]=at(points,u+.023);
    return [x,y,Math.atan2(y1-y0,x1-x0)];
   };
   // The attachment slides along the line, between vertices, so a fold never jumps a step.
   const [tx,ty,tangent]=anchor(trunk,radial);
   const [tipX,tipY,tipAngle]=anchor(branch,.46+.24*Math.sin(time*.27+stripe*1.83));
   const twist=(.20+.21*noise)*wedge;
   for(let sector=0;sector<count;sector++){
    const base=sector*wedge,cos=Math.cos(base),sin=Math.sin(base);
    for(const flip of [-1,1]){
     draw(main,trunk,0,0,base,flip);
     if(stripe%2||activity<.015)continue;
     const x=tx*cos-ty*flip*sin,y=tx*sin+ty*flip*cos;
     for(const arm of [-1,1]){
      const angle=base+flip*tangent+arm*(wedge*.61+twist);
      draw(children,branch,x,y,angle,arm);
      if(stripe%3!==0)continue;
      const bx=tipX,by=tipY*arm,bc=Math.cos(angle),bs=Math.sin(angle);
      const px=x+bx*bc-by*bs,py=y+bx*bs+by*bc;
      const aim=angle+arm*tipAngle;
      for(const prong of [-1,1])draw(tips,twig,px,py,aim+prong*wedge*.70,prong);
     }
    }
   }
   const ink=(path,h,b,opacity,width)=>{
    ctx.strokeStyle='hsla('+(h%360)+',75%,'+b+'%,'+wrap(opacity*frameAlpha,0,1)+')';
    ctx.lineWidth=width;ctx.stroke(path);
   };
   const tension=pressure*Math.max(0,1-Math.abs(center-radial)*5);
   const visibility=silk?.019+strength*.145:.085+strength*.42;
   ink(main,hue,45+strength*24+tension*12,visibility,silk?(1.05+strength*1.35)*(1-.36*tension):.57+strength*1.03);
   const detail=(silk?visibility:.16+strength*.345)*activity;
   ink(children,hue+14,52+strength*19,detail*(silk?.58:.52),silk?.54+strength*.76:.78+strength*.52);
   ink(tips,hue+31,61+strength*22,detail*(silk?.49:.45),silk?.55+strength*.72:.75+strength*.52);
  }
  ctx.restore();
 };
})();
