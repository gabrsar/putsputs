// Input state belongs to the page, never to a preset; no per-preset listener leaks.
(() => {
  let canvas,started=performance.now(),seed=1337,rng=1337,previousX=0,previousY=0;
  let orbit,dx=0,dy=0,zoom=1,gestureScale=0;
  const pointers=new Map();
  let vx=0,vy=0,lastMove=0,zoomTarget=1,lastFrame=0;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  function zoomBy(factor){zoomTarget=Math.max(.35,Math.min(4,zoomTarget*factor));}
  function advanceOrbit(){
    // Real time keeps the glide independent of the music and visual speed.
    const now=performance.now(),dt=Math.min(.1,(now-lastFrame)/1000);
    lastFrame=now;
    if(reducedMotion.matches){
      vx=vy=0;
      zoom=zoomTarget;
      return;
    }
    const gap=Math.log(zoomTarget/zoom);
    zoom=Math.abs(gap)<.0005?zoomTarget:zoom*Math.exp(gap*-Math.expm1(-dt/.085));
    if(pointers.size||(!vx&&!vy))return;
    // Integrate exponentially decaying velocity over the whole frame.
    const decay=Math.exp(-dt/.24);
    dx+=vx*.24*(1-decay);
    dy+=vy*.24*(1-decay);
    vx*=decay;vy*=decay;
    if(Math.hypot(vx,vy)<.001)vx=vy=0;
  }
  function distance(){
    const [a,b]=pointers.values();
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
  }
  let click=false,release=false,wheel=0,hover=false,motion=false;
  const held=new Set(),pressed=new Set(),released=new Set();
  const mouse={x:0,y:0,nx:0,ny:0,dx:0,dy:0,vx:0,vy:0,ax:0,ay:0,speed:0,pressed:false,clicked:false,released:false,wheel:0,inside:false};
  const normalize=key=>String(key).toLowerCase();
  const typing=e=>!!e.target?.closest?.('textarea,input,select,[contenteditable="true"],.ace_editor');
  function clearKeys(){for(const key of held)released.add(key);held.clear();mouse.pressed=false;}
  window.addEventListener('keydown',e=>{
    if(!canvas||canvas.closest('[inert]')||e.defaultPrevented||typing(e))return;
    // Febre can be cued with the mouse parked on the deck. Keep modified shortcuts for the browser.
    const cue=normalize(e.key)==='d'&&document.getElementById('preset')?.value==='file:presets/pista-febre.js';
    if(cue?(e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]')):(!hover&&document.activeElement!==canvas))return;
    if(document.activeElement===canvas&&['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
    for(const key of [normalize(e.key),normalize(e.code)]){if(!held.has(key))pressed.add(key);held.add(key);}
  });
  window.addEventListener('keyup',e=>{for(const key of [normalize(e.key),normalize(e.code)]){held.delete(key);released.add(key);}});
  window.addEventListener('blur',()=>{hover=false;motion=true;clearKeys();stopDrag();});
  window.addEventListener('pointerup',()=>{if(mouse.pressed)release=true;mouse.pressed=false;});
  function stopDrag(coast=false){
    if(!coast){
      vx=vy=0;
      zoomTarget=zoom;
    }
    gestureScale=0;
    for(const id of pointers.keys())if(orbit?.hasPointerCapture(id))orbit.releasePointerCapture(id);
    pointers.clear();
    orbit?.removeAttribute('data-orbit-dragging');
  }
  function bind(target){
    if(canvas===target)return;canvas=target;if(target.dataset.avsBound)return;target.dataset.avsBound="1";canvas.tabIndex=0;
    const position=e=>{motion=true;mouse.pointerType=e.pointerType;const r=canvas.getBoundingClientRect();mouse.x=(e.clientX-r.left)*canvas.clientWidth/Math.max(1,r.width);mouse.y=(e.clientY-r.top)*canvas.clientHeight/Math.max(1,r.height);};
    canvas.addEventListener('pointerenter',e=>{position(e);hover=true;});
    canvas.addEventListener('pointerleave',()=>{motion=true;hover=false;});
    canvas.addEventListener('pointermove',e=>{
      position(e);
      // A touch ending or a window blur clears hover even if the mouse
      // never left the canvas. Its next move may have no pointerenter.
      if(e.pointerType==='mouse'||e.pointerType==='pen'){
        hover=mouse.x>=0&&mouse.y>=0&&mouse.x<canvas.clientWidth&&mouse.y<canvas.clientHeight;
      }
      const drag=pointers.get(e.pointerId);
      if(target!==orbit||!drag)return;
      if(pointers.size===2){
        const before=distance();
        drag.x=e.clientX;drag.y=e.clientY;
        zoomBy(distance()/before);
        return;
      }
      const size=Math.max(1,Math.min(target.clientWidth,target.clientHeight));
      const x=(e.clientX-drag.x)/size,y=(e.clientY-drag.y)/size;
      dx+=x;dy+=y;
      const dt=Math.max(.001,(e.timeStamp-lastMove)/1000);
      lastMove=e.timeStamp;
      const blend=-Math.expm1(-dt/.055);
      vx+=(x/dt-vx)*blend;
      vy+=(y/dt-vy)*blend;
      const limit=Math.max(1,Math.hypot(vx,vy)/1.5);
      vx/=limit;vy/=limit;
      drag.x=e.clientX;drag.y=e.clientY;
    });
    canvas.addEventListener('pointerdown',e=>{
      if(target!==orbit||e.button!==0||pointers.size>=2||(!e.isPrimary&&!pointers.size))return;
      vx=vy=0;
      lastMove=e.timeStamp;
      target.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      target.setAttribute('data-orbit-dragging','');
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture']){
      target.addEventListener(type,e=>{
        if(target!==orbit||!pointers.delete(e.pointerId))return;
        if(pointers.size){lastMove=e.timeStamp;return;}
        const pause=e.timeStamp-lastMove;
        const carry=pause>120?0:Math.exp(-pause/65);
        vx*=carry;vy*=carry;
        stopDrag(type==='pointerup');
      });
    }
    // A later pointermove may already be in the queue at the next draw.
    // Keep both endpoints of a quick drag independent of the hover position.
    canvas.addEventListener('pointerup',e=>{
      if(!mouse.pressed)return;
      position(e);
      mouse.releaseNX=mouse.x/Math.max(1,canvas.clientWidth);
      mouse.releaseNY=mouse.y/Math.max(1,canvas.clientHeight);
    });
    canvas.addEventListener('pointercancel',()=>{mouse.pressed=false;click=false;motion=true;hover=false;});
    canvas.addEventListener('pointerdown',e=>{position(e);
      mouse.releaseNX=mouse.releaseNY=undefined;
      mouse.pressNX=mouse.x/Math.max(1,canvas.clientWidth);mouse.pressNY=mouse.y/Math.max(1,canvas.clientHeight);
      if(e.isPrimary&&e.button===0&&e.isTrusted&&
         (document.getElementById('preset')?.value==='file:presets/antese.js'||target.parentElement?.querySelector?.('.fenolite-board')))
        target.setPointerCapture(e.pointerId);
      mouse.pressed=true;click=true;if(!typing(e))canvas.focus({preventScroll:true});});

    canvas.addEventListener('wheel',e=>{
      wheel+=e.deltaY;
      if(target!==orbit)return;
      e.preventDefault();
      if(gestureScale||pointers.size===2)return;
      const unit=e.deltaMode===1?16:e.deltaMode===2?target.clientHeight:1;
      zoomBy(Math.exp(-e.deltaY*unit*(e.ctrlKey ? .01 : .0015)));
    },{passive:false});
    // Safari trackpads send gesture events instead of Ctrl+wheel.
    for(const type of ['gesturestart','gesturechange','gestureend']){
      target.addEventListener(type,e=>{
        if(target!==orbit)return;
        e.preventDefault();
        if(type==='gesturechange'&&gestureScale&&pointers.size<2)zoomBy(e.scale/gestureScale);
        gestureScale=type==='gestureend'?0:e.scale;
      },{passive:false});
    }
  }
  function hash(value){let h=2166136261;for(const c of String(value)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
  function random(lo,hi){
    rng=(rng+0x6D2B79F5)>>>0;let x=rng;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);
    const unit=((x^(x>>>14))>>>0)/4294967296;
    return lo===undefined?unit:hi===undefined?unit*lo:lo+unit*(hi-lo);
  }
  window.avsInputs={
    // Opt-in paused inspectors consume only pending edges. They must not
    // advance the orbit, timing or pointer velocity, or replay a click later.
    takePausedInput(){
      if(!canvas||!click&&!pressed.size&&!motion&&!release)return null;
      const keys=new Set(pressed);
      const point={...mouse,inside:hover,moved:motion,clicked:click,released:release,nx:mouse.x/Math.max(1,canvas.clientWidth),ny:mouse.y/Math.max(1,canvas.clientHeight)};
      click=motion=release=false;pressed.clear();
      return {mouse:point,keyboard:{pressed:key=>keys.has(normalize(key))}};
    },
    setOrbit(target){
      stopDrag();
      orbit?.removeAttribute('data-orbit');
      if(orbit!==target)zoom=zoomTarget=1;
      orbit=target;
      orbit?.setAttribute('data-orbit','');
      dx=dy=0;
    },
    selectedSeed:()=>hash(document.getElementById('preset-seed').value||'1337'),
    reset(p){seed=this.selectedSeed();rng=seed;started=performance.now();if(p){p.randomSeed?.(seed);p.noiseSeed?.(seed);}},
    update(p,a){
      bind(p.canvas);const dt=Math.max(.004,Math.min(.1,a.dt||1/60));
      mouse.dx=mouse.x-previousX;mouse.dy=mouse.y-previousY;previousX=mouse.x;previousY=mouse.y;
      const oldVX=mouse.vx,oldVY=mouse.vy,ease=1-Math.exp(-dt/.08);
      mouse.vx+=(mouse.dx/dt-mouse.vx)*ease;mouse.vy+=(mouse.dy/dt-mouse.vy)*ease;
      mouse.ax=(mouse.vx-oldVX)/dt;mouse.ay=(mouse.vy-oldVY)/dt;mouse.speed=Math.hypot(mouse.vx,mouse.vy);
      mouse.nx=mouse.x/Math.max(1,p.width);mouse.ny=mouse.y/Math.max(1,p.height);mouse.inside=hover;
      mouse.moved=motion;motion=false;mouse.clicked=click;mouse.released=release;mouse.wheel=wheel;click=false;release=false;wheel=0;
      const justPressed=pressed.size?new Set(pressed):null,justReleased=released.size?new Set(released):null;pressed.clear();released.clear();
      if(p.canvas===orbit)advanceOrbit();
      a.orbitDrag=p.canvas===orbit?{x:dx,y:dy,zoom}:null;
      dx=dy=0;
      a.mouse=mouse;a.keyboard={down:key=>held.has(normalize(key)),pressed:key=>!!justPressed?.has(normalize(key)),released:key=>!!justReleased?.has(normalize(key))};
      const date=new Date();a.clock={timestamp:date.getTime(),hour:date.getHours(),minute:date.getMinutes(),second:date.getSeconds(),day:date.getDate(),month:date.getMonth()+1,year:date.getFullYear(),weekday:date.getDay()};
      a.elapsed=(performance.now()-started)/1000;a.frame=p.frameCount;a.fps=p.frameRate();a.seed=seed;a.rand=random;
    }
  };
})();
