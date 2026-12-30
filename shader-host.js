// Small canvas host for GLSL and explicitly opted-in WebGL presets.
function createShaderHost(stage) {
  const canvas=globalThis.StageColor?.canvas2D()??document.createElement('canvas'),ctx=canvas.getContext('2d');
  let density=1,target=1000,last=performance.now(),request=0;
  let staticMode=false;
  const start=last;
  let due=last;
  const host={
    canvas,drawingContext:ctx,width:1,height:1,frameCount:0,deltaTime:16.67,
    millis:()=>performance.now()-start,
    frameRate(value){if(value&&target!==value){target=value;due=last+1000/target;}return 1000/host.deltaTime;},
    createCanvas(w,h){stage.append(canvas);host.resizeCanvas(w,h);},
    resizeCanvas(w,h){
      host.width=w;host.height=h;
      if(staticMode){
        // Keep the dimensions used by offscreen scene preparation.
        if(canvas.width!==1)canvas.width=1;
        if(canvas.height!==1)canvas.height=1;
        return;
      }
      canvas.width=Math.round(w*density);canvas.height=Math.round(h*density);
      canvas.style.width=w+'px';canvas.style.height=h+'px';
      ctx.setTransform(density,0,0,density,0,0);
    },
    setStaticMode(value){
      if(staticMode===value)return;
      staticMode=value;
      host.resizeCanvas(host.width,host.height);
    },
    pixelDensity(value){if(value && value!==density){density=value;host.resizeCanvas(host.width,host.height);}return density;},
    smooth(){ctx.imageSmoothingEnabled=true;},background(){ctx.fillStyle='#000';ctx.fillRect(0,0,host.width,host.height);},
    push:()=>ctx.save(),pop:()=>ctx.restore(),
    noLoop(){cancelAnimationFrame(request);request=0;},
    loop(){if(!request){due=last=performance.now();request=requestAnimationFrame(tick);}}
  };
  function tick(now){
    request=requestAnimationFrame(tick);
    // Keep the deadline independent of display refresh (e.g. 144 Hz).
    // Skip missed deadlines instead of queuing catch-up frames.
    if(now+.5<due)return;
    const period=1000/target;
    due+=Math.max(1,Math.floor((now+.5-due)/period)+1)*period;
    host.deltaTime=now-last;last=now;host.frameCount++;host.draw();
  }
  return host;
}
