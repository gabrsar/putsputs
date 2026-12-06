// Small canvas host for GLSL and explicitly opted-in WebGL presets.
function createShaderHost(stage) {
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  let density=1,target=1000,last=performance.now(),request=0;
  const start=last;
  const host={
    canvas,drawingContext:ctx,width:1,height:1,frameCount:0,deltaTime:16.67,
    millis:()=>performance.now()-start,
    frameRate(value){if(value)target=value;return 1000/host.deltaTime;},
    createCanvas(w,h){stage.append(canvas);host.resizeCanvas(w,h);},
    resizeCanvas(w,h){host.width=w;host.height=h;canvas.width=Math.round(w*density);canvas.height=Math.round(h*density);canvas.style.width=w+'px';canvas.style.height=h+'px';ctx.setTransform(density,0,0,density,0,0);},
    pixelDensity(value){if(value && value!==density){density=value;host.resizeCanvas(host.width,host.height);}return density;},
    smooth(){ctx.imageSmoothingEnabled=true;},background(){ctx.fillStyle='#000';ctx.fillRect(0,0,host.width,host.height);},
    push:()=>ctx.save(),pop:()=>ctx.restore(),
    noLoop(){cancelAnimationFrame(request);request=0;},
    loop(){if(!request){last=performance.now();request=requestAnimationFrame(tick);}}
  };
  function tick(now){
    request=requestAnimationFrame(tick);
    if(now-last<1000/target)return;
    host.deltaTime=now-last;last=now;host.frameCount++;host.draw();
  }
  return host;
}
