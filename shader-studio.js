// Editable GLSL ES 3.00 presets. The annotation is also the portable saved value.
const ShaderStudio = (() => {
  const template = `#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
// @slider mínimo máximo passo valor
uniform float ondas; // @slider 1 24 1 8
uniform float brilho; // @slider 0.1 2 0.05 1
out vec4 cor;

void main() {
  vec2 uv = gl_FragCoord.xy / iResolution.xy;
  float audio = texture(iAudio, vec2(uv.x, 0.5)).r;
  float fase = uv.x * ondas + iTime;
  float y = 0.35 + audio * 0.4 + sin(fase) * 0.12;
  float luz = exp(-abs(uv.y - y) * 65.0) * brilho;
  cor = vec4(luz * (0.55 + 0.45 * cos(fase + vec3(0, 2, 4))), 1);
}`;
  const isShader = source => /^\s*#version\s+300\s+es\b/.test(source);
  const inkDrawingBits=model=>model&131071&~240;
  const isDoodleModel=model=>inkDrawingBits(model)===4096;
  // Each visual chooses a central hue in degrees. Keep adjacent IDs close,
  // and use the opposite side of the wheel only for explicit accents.
  const elementMarker = /^[ \t]*\/\/ @element-color((?:[ \t]+\d{1,3})*)[ \t]*\r?$/m;
  // A collection can specify one hue per model. The first also acts as fallback.
  function elementBases(source){
    const list=elementMarker.exec(source)?.[1].trim();
    return list ? list.split(/[ \t]+/).map(Number) : [210];
  }
  const supportsElementColors = source => elementMarker.test(source) || /\ba\.elementHue\b/.test(source);
  function elementHue(seed, id, base=210, accent=false) {
    const phase = id/16 + .25;
    const shade = 4*Math.abs(phase-Math.floor(phase)-.5)-1;
    const center = base + (seed??1337)%41 - 20;
    return (center + (accent ? 180+12*shade : 24*shade) + 360)%360;
  }
  function createElementPalette(source='') {
    const bases=elementBases(source);
    let next=0,seed,base;
    const hue=(id=next++,accent=false)=>elementHue(seed,id,base,accent);
    return frame=>{
      if(!frame.presetParams?.dynamicColor)return undefined;
      if(seed!==frame.seed){seed=frame.seed;next=0;}
      base=bases[frame.presetParams.model]??bases[0];
      return hue;
    };
  }
  // Expand just the opt-in line so compiler errors retain their editor line numbers.
  const elementLibrary = `
      uniform float iElementHue;
      bool dynamicColors(){ return iElementHue >= 0.; }
      vec3 elementColor(float id, bool accent){
        float shade = 4.*abs(fract(id/16.+.25)-.5)-1.;
        float hue = iElementHue + (accent ? 180.+12.*shade : 24.*shade)/360.;
        vec3 ramp = abs(fract(hue + vec3(0.,2./3.,1./3.))*6.-3.);
        return .17 + .83 * clamp(ramp-1.,0.,1.);
      }
      vec3 elementColor(float id){ return elementColor(id,false); }
      vec3 elementColor(float id, vec3 original, bool accent){
        return dynamicColors() ? elementColor(id,accent) : original;
      }
      vec3 elementColor(float id, vec3 original){
        return elementColor(id,original,false);
      }`.replace(/\s+/g,' ');
  const elementShader = source => source.replace(elementMarker,elementLibrary);
  const annotation = /^(\s*uniform\s+float\s+(\w+)\s*;\s*\/\/\s*@slider\s+)(\S+)\s+(\S+)\s+(\S+)\s+(\S+)[ \t]*$/gm;
  function parameters(source) {
    const lines = source.split(/\r?\n/);
    const choices = new Map();
    for (const line of lines) {
      const match = line.match(/^\s*\/\/\s*@choices\s+(\w+)\s+(.+)$/);
      if (match) choices.set(match[1],match[2].split('|').map(label=>label.trim()));
    }
    const declarations = lines.filter(line=>/^\s*uniform\b.*\/\/\s*@slider\b/.test(line));
    return declarations.map(line => {
      const match=[...line.matchAll(annotation)][0];
      if(!match)throw Error('Use uniform float nome; // @slider mínimo máximo passo valor');
      const [min,max,step,value] = match.slice(3).map(Number);
      if (![min,max,step,value].every(Number.isFinite) || min>=max || step<=0 || value<min || value>max)
        throw Error('Intervalo inválido em ' + match[2]);
      const name = match[2];
      const labels = choices.get(name);
      if (labels && (step !== 1 || ![min,max,value].every(Number.isInteger)
        || labels.length !== max - min + 1 || labels.some(label=>!label)))
        throw Error('Opções inválidas em ' + name);
      return labels ? {name,min,max,step,value,labels} : {name,min,max,step,value};
    });
  }
  // One device for the live GLSL stage. Programs in use are never handed to
  // another scene, even if both halves of a blend use identical source.
  const createCanvas=()=>typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas');
  // The WebGL linker fixes locations for the lifetime of a program. Never
  // retain textures, slider values or audio histories in this metadata.
  const layouts=new WeakMap(),textureLimits=new WeakMap();
  let stageDevice;
  // Only linked programs survive a switch. Active/transition scenes own their buffers.
  const smallDevice=(globalThis.navigator?.deviceMemory??8)<=4;
  const programLimit=smallDevice?2:5,sourceLimit=(smallDevice?128:512)*1024;
  function deviceForStage(){
    if(stageDevice&&!stageDevice.gl.isContextLost())return stageDevice;
    const canvas=createCanvas();
    const gl=canvas.getContext('webgl2',{alpha:!!globalThis.StageColor,antialias:false,depth:false});
    if(!gl)return null;
    const idle=new Map();
    let chars=0,users=0,timer,hits=0,misses=0,evictions=0;
    const device={
      canvas,gl,owner:null,post:{users:0},
      acquire(source){
        clearTimeout(timer);users++;
        const program=idle.get(source);
        if(program){
          hits++;idle.delete(source);chars-=source.length;
        }else misses++;
        return program;
      },
      release(source,program,reusable){
        if(!gl.isContextLost()){
          if(program&&reusable&&source.length<=sourceLimit&&!idle.has(source)){
            idle.set(source,program);chars+=source.length;
            while(idle.size>programLimit||chars>sourceLimit){
              const key=idle.keys().next().value;
              gl.deleteProgram(idle.get(key));idle.delete(key);
              chars-=key.length;evictions++;
            }
          }else if(program)gl.deleteProgram(program);
        }
        if(--users)return;
        canvas.remove?.();
        if(gl.isContextLost())return;
        // Drop large backing stores immediately. Keep linked programs briefly
        // for a round trip through a JS or MilkDrop preset.
        canvas.width=canvas.height=1;
        timer=setTimeout(()=>{
          if(users||device!==stageDevice)return;
          stageDevice=null;
          gl.getExtension('WEBGL_lose_context')?.loseContext();
        },30000);
      },
      stats:()=>({users,idle:idle.size,chars,hits,misses,evictions})
    };
    canvas.addEventListener('webglcontextlost',()=>{
      idle.clear();chars=0;
      if(stageDevice===device)stageDevice=null;
    });
    return stageDevice=device;
  }
  // Each scene owns at most one query. Poll only on sampled frames and
  // never request a result until the driver has marked it available.
  function createGpuTimer(gl){
    const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
    if(!ext)return;
    let query,pending=false,draws=0,ms;
    return {
      get ms(){return ms;},
      begin(){
        if(draws++%8!==0||gl.isContextLost())return false;
        if(pending){
          if(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))return false;
          if(gl.getParameter(ext.GPU_DISJOINT_EXT))ms=undefined;
          else{
            const value=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;
            if(value>0&&Number.isFinite(value))ms=ms===undefined?value:ms+.2*(value-ms);
          }
          pending=false;
        }
        query??=gl.createQuery();
        if(!query)return false;
        gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
        return true;
      },
      end(){gl.endQuery(ext.TIME_ELAPSED_EXT);pending=true;},
      dispose(){if(query)gl.deleteQuery(query);}
    };
  }
  // The loop and its twist coast independently. Integrating pen speed keeps
  // both phases continuous when the user moves the slider mid-phrase.
  function createFoldMotion(gl,fold,waves){
    let travel=0,turn=0,low=0;
    let age=2,force=0,previousAge=2,previousForce=0;
    return (a,ink,dt,speed)=>{
      const motion=a.reducedMotion ? .12 : 1;
      const step=Math.max(0,a.dt??dt)*speed/.035*motion;
      travel+=step*(.15+.24*ink[1]+.12*ink[2]);
      turn+=step*(.10+.23*ink[2]+.08*ink[3]);
      // At most two plucks can overlap. Each clears the sheet within 1.58s.
      // Age them in audio seconds, independent of the visual clock.
      const bass=Math.max(0,Math.min(1,a.bass||0));
      const kick=Math.max(0,bass-low);
      low+=(bass-low)*(-Math.expm1(-dt/.17));
      age=Math.min(2,age+dt);
      previousAge=Math.min(2,previousAge+dt);
      if(dt>0&&age>.82&&kick>.055){
        previousAge=age;
        previousForce=force;
        age=0;
        force=Math.min(1,3*kick+.45*(a.rhythm?.onset||0));
      }
      gl.uniform3f(fold,travel,turn,ink[2]*motion);
      gl.uniform4f(waves,age,force*motion,previousAge,previousForce*motion);
    };
  }
  // The HDR composite uses texture units 7 through 11.
  const rainAtlasUnit=12;
  let rainFont;
  // Rasterize once per rain surface, including on the offscreen stage worker.
  function createSymbolRain(gl,atlas,events,slots){
    const sheet=typeof OffscreenCanvas==='function'?new OffscreenCanvas(2048,1536):document.createElement('canvas');
    sheet.width=2048;sheet.height=1536;
    const ctx=sheet.getContext('2d');
    ctx.fillStyle='#fff';
    const rows=[
      '✦✧✳✴✵✶✷✸','✹✺✻✼✽✾❀❖',
      '∞∇∫∑⊕⊗≋∴','⇌⇄↯↗↘↔⇧⇩',
      '☾☼♢♧♤♡☯☮','♄♆♅♃♁☿♀♂',
      '◉◎◈◇◐◒◍◬','⊞⊛⌘⌖⌬⌗⌁⌂'
    ];
    // Bootstrap Icons 1.13.1: navigation, status, backups, music, playback,
    // devices, files and desktop actions. Use system symbols until ready.
    const icons=[
      '\uf116\uf117\uf12f\uf138\uf130\uf131\uf132\uf12b',
      '\uf623\uf33b\uf336\uf1dc\uf26b\uf505\uf431\uf567',
      '\uf297\uf295\uf299\uf292\uf7d8\uf8b0\uf412\uf6f2',
      '\uf4a0\uf49e\uf49f\uf377\uf684\uf413\uf490\uf608',
      '\uf4f3\uf4c2\uf551\uf55d\uf544\uf813\uf611\uf60d',
      '\uf4ff\uf3e5\uf61c\uf682\uf187\uf451\uf499\uf2e1',
      '\uf3d8\uf78b\uf30a\uf603\uf4b3\uf470\uf528\uf290',
      '\uf47b\uf600\uf32f\uf18a\uf52a\uf425\uf620\uf5c3'
    ];
    const classics=['♠♣♦♜♞♝♛♚','♫♬♩♭♮♯♪♨','★☆☂☃☄☢☣☤','◀▶▲▼◆●■□','╬╳╱╲░▒▓█','±÷×≠≈≤≥√','§¶©®™†‡※'];
    // Unicode frequency ranks 1–200 (2021). Keep variation selectors with their base.
    // https://www.kaggle.com/datasets/mcpenguin/unicode-emoji-frequency-ranks
    const emoji=[
      '😂 ❤️ 🤣 👍 😭 🙏 😘 🥰',
      '😍 😊 🎉 😁 💕 🥺 😅 🔥',
      '☺️ 🤦 ♥️ 🤷 🙄 😆 🤗 😉',
      '🎂 🤔 👏 🙂 😳 🥳 😎 👌',
      '💜 😔 💪 ✨ 💖 👀 😋 😏',
      '😢 👉 💗 😩 💯 🌹 💞 🎈',
      '💙 😃 😡 💐 😜 🙈 🤞 😄',
      '🤤 🙌 🤪 ❣️ 😀 💋 💀 👇',
      '💔 😌 💓 🤩 🙃 😬 😱 😴',
      '🤭 😐 🌞 😒 😇 🌸 😈 🎶',
      '✌️ 🎊 🥵 😞 💚 ☀️ 🖤 💰',
      '😚 👑 🎁 💥 🙋 ☹️ 😑 🥴',
      '👈 💩 ✅ 👋 🤮 😤 🤢 🌟',
      '❗ 😥 🌈 💛 😝 😫 😲 🖕',
      '‼️ 🔴 🌻 🤯 💃 👊 🤬 🏃',
      '😕 👁️ ⚡ ☕ 🍀 💦 ⭐ 🦋',
      '🤨 🌺 😹 🤘 🌷 💝 💤 🤝',
      '🐰 😓 💘 🍻 😟 😣 🧐 😠',
      '🤠 😻 🌙 😛 🤙 🙊 🧡 🤡',
      '🤫 🌼 🥂 😷 🤓 ☠️ 🥶 😶',
      '😖 🎵 🚶 😙 🍆 🤑 💅 😗',
      '🐶 🍓 ✋ 👅 👄 🌿 🚨 ➡️',
      '📣 🤟 🍑 🍃 😮 💎 📢 🌱',
      '⚠️ 🙁 🍷 😪 🌚 🏆 🍒 ✔️',
      '💉 ❌ 💢 🛒 😸 🐾 👎 🚀'
    ];
    // Atlas slots 384–767. Keep ranges in sync with pickGlyph in motion-study-09.
    const characters=[
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
      'ÁÀÂÃÄÇÉÈÊËÍÎÏÑÓÔÕÖÚÛÜÝáàâãäçéèêëíîïñóôõöúûüý',
      'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя',
      'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩαβγδεζηθικλμνξοπρστυφχψω',
      'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん',
      '天地玄黄宇宙洪荒日月星辰山川河海风雨雷电云雪冰火水木金土光影梦心花鸟鱼龙马虎猫犬夜空春夏秋冬东西南北红蓝青白黑绿紫人手目耳口大中小上下左右前后远近长短高低明暗新旧城市音乐声舞飞行林森竹石沙浪潮',
      '0123456789!?@#$%&*+-=<>/()[]{}:;'
    ].join('');
    // Four eight-symbol groups per atlas row.
    function drawRow(row,y){
      const family=y<2?'Zapf Dingbats':y<4?'Cambria Math':'Apple Symbols';
      ctx.font='72px "'+family+'", "Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols 2", sans-serif';
      if(y>=8&&y<16)ctx.font='72px RainIcons';
      if(y>=23)ctx.font='72px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      if(y>=48)ctx.font='600 64px system-ui, sans-serif';
      const symbols=y>=23&&y<48?row.split(' '):[...row];
      symbols.forEach((symbol,x)=>{
        const glyph=(y>=8&&y<16)||y>=23?symbol:symbol+'\uFE0E',m=ctx.measureText(glyph);
        const scale=50/Math.max(y>=48?40:1,m.actualBoundingBoxLeft+m.actualBoundingBoxRight,m.actualBoundingBoxAscent+m.actualBoundingBoxDescent);
        ctx.save();
        ctx.translate(64*(x+8*(y%4))+32,64*Math.floor(y/4)+32);
        ctx.scale(scale,scale);
        ctx.fillText(glyph,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
        ctx.restore();
      });
    }
    rows.forEach(drawRow);
    classics.forEach((row,i)=>drawRow(row,i+16));
    emoji.forEach((row,i)=>drawRow(row,i+23));
    for(let i=0;i<characters.length;i+=8)drawRow(characters.slice(i,i+8),48+i/8);
    const fonts=globalThis.fonts??globalThis.document?.fonts;
    if(fonts&&!rainFont){
      rainFont=new FontFace('RainIcons','url("/assets/fonts/bootstrap-icons.woff2")');
      fonts.add(rainFont);
      rainFont.load().catch(()=>console.warn('Digital Rain: using system symbols'));
    }
    let ready=false;
    function upload(){
      ready=rainFont?.status==='loaded';
      if(ready){
        ctx.clearRect(0,128,2048,128);
        icons.forEach((row,i)=>drawRow(row,i+8));
      }else ctx.drawImage(sheet,0,0,2048,128,0,128,2048,128);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    upload();
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform1i(atlas,rainAtlasUnit);
    // Compact survivors within each lane, so the shader can stop at the
    // first empty slot. Density changes never truncate an existing trail.
    const lanes=40,drops=new Float32Array(lanes*slots*4);
    const edges=new Uint32Array(lanes+1),baseline=new Float32Array(lanes);
    const peak=new Float32Array(lanes),cooldown=new Float32Array(lanes);
    let lastBins,lastHz;
    const sequence=new Uint32Array(lanes);
    let lastTime,serial=0;
    return (a,time)=>{
      if(!ready&&rainFont?.status==='loaded'){
        gl.activeTexture(gl.TEXTURE0+rainAtlasUnit);
        upload();
        gl.activeTexture(gl.TEXTURE0);
      }
      const dt=Math.max(0,Math.min(.1,a.analysisDt??a.dt??1/60));
      const travel=Math.max(0,time-(lastTime??time));
      lastTime=time;
      for(let start=0;start<drops.length;start+=slots*4){
        let next=start;
        for(let i=start;i<start+slots*4&&drops[i+1];i+=4){
          const power=drops[i+1],depth=drops[i+2];
          drops[i]+=travel*(1+1.45*power)*(1.08-.25*depth);
          // Include the offscreen start and the last glyph at maximum zoom.
          if(drops[i]<=2.24+1.48+1.15*power){
            if(i!==next)drops.copyWithin(next,i,i+4);
            next+=4;
          }
          if(i>=next)drops[i+1]=0;
        }
      }
      const bins=a.spectrum?.length||0,hz=a.binHz||24000/bins;
      if(bins && (bins!==lastBins||hz!==lastHz)){
        // Logarithmic spacing with at least one FFT bin per lane.
        const end=Math.min(bins,Math.ceil(18000/hz));
        const first=Math.max(1,Math.round(25/hz));
        for(let b=0;b<=lanes;b++){
          const edge=Math.round(first*Math.pow(end/first,b/lanes));
          edges[b]=Math.min(end,Math.max(edge,b?edges[b-1]+1:first));
        }
        lastBins=bins;lastHz=hz;
        baseline.fill(0);peak.fill(0);
      }
      for(let b=0;b<lanes;b++){
        let level=0;
        if(bins)for(let k=edges[b];k<edges[b+1];k++)level=Math.max(level,a.spectrum[k]);
        level=Math.min(1,level);
        cooldown[b]-=dt;
        const rise=level-baseline[b];
        baseline[b]+=rise*(-Math.expm1(-dt/.15));
        // Rearm only after a dip. Sustained notes cannot retrigger on a timer.
        if(peak[b]){
          peak[b]=Math.max(peak[b],level);
          if(peak[b]-level<.045)continue;
          peak[b]=0;
        }
        if(cooldown[b]>0||level<.065||rise<.042+.045*baseline[b])continue;
        peak[b]=level;
        cooldown[b]=.28;
        // Spread fractional layers evenly over the spectrum (17 and 40 are coprime).
        const limit=a.rainLimit??160;
        const capacity=Math.min(slots,Math.floor(limit/lanes)+Number(b*17%lanes<limit%lanes));
        for(let i=b*slots*4;i<(b*slots+capacity)*4;i+=4){
          if(drops[i+1])continue;
          const power=Math.min(1,.78*level+.45*rise);
          drops[i]=0;
          drops[i+1]=power;
          // Independent depth per strike: 0 at the front, 1 at the back.
          const depth=sequence[b]*.414213562+b*.569840291+((a.seed??0)%997)*.173;
          drops[i+2]=depth-Math.floor(depth);
          // The fractional seed steps through the full lane independently
          // of other frequencies. Consecutive hits stay well separated.
          const phase=((a.seed??0)%997)*.397+b*.754877666+sequence[b]++*.618033989;
          drops[i+3]=(++serial%4096)+(phase-Math.floor(phase));
          break;
        }
      }
      gl.uniform4fv(events,drops);
    };
  }
  // A short oscilloscope trace and two seconds of absolute sample peaks.
  // One instance per surface so previews and crossfades keep independent histories.
  // Fixed visual-time samples. Only the leading point changes between
  // ticks, so recorded bends survive new attacks and uneven frame rates.
  function createFlightHistory(){
    const row=new Float32Array(33*4);
    const smooth=new Float64Array(3);
    let tick,previous;
    return (time,levels)=>{
      const now=Math.floor(time*20);
      if(previous==null||time<previous||now-tick>=32){
        for(let i=0;i<3;i++)smooth[i]=levels?.[i+1]??0;
        for(let j=0;j<=32;j++)row.set(smooth,4*j);
        tick=now;
      }else if(time>previous){
        const steps=now-tick;
        if(steps)row.copyWithin(4+steps*4,4);
        for(let i=0;i<3;i++){
          const target=levels?.[i+1]??0,from=smooth[i];
          const rate=i===0?6:4.5;
          for(let j=0;j<steps;j++){
            const dt=(now-j)/20-previous;
            row[4*(j+1)+i]=target+(from-target)*Math.exp(-rate*dt);
          }
          smooth[i]=target+(from-target)*Math.exp(-rate*(time-previous));
        }
        row.set(smooth);
        tick=now;
      }
      previous=time;
      for(let j=1;j<=32;j++)row[4*j+3]=time-(tick+1-j)/20;
      return row;
    };
  }

  // Each birth has the same four orbit components over the whole frame.
  // Leave projection, palette, band response and controls in the editable shader.
  function flightOrbit(time,history,orbit){
    for(let i=0;i<history.length;i+=4){
      const birth=time-history[i+3];
      const angle=1.56*birth+.17*Math.sin(1.37*birth);
      orbit[i]=Math.sin(angle);
      orbit[i+1]=Math.cos(angle);
      orbit[i+2]=Math.sin(3.68*birth+.69*Math.sin(1.23*birth));
      orbit[i+3]=Math.sin(7.25*birth+.65*Math.sin(1.77*birth));
    }
    return orbit;
  }

  function createStereoTrace(count=32){
    const trace=new Float32Array((count+1)*4);
    const peaks=[new Float32Array(count+1),new Float32Array(count+1)];
    let fraction=0,started=false;
    return (a,elapsed=a.analysisDt??a.dt??1/60)=>{
      const dt=Math.min(.1,Math.max(0,elapsed));
      if(started&&!dt)return trace;
      const stereo=a.stereo;
      const split=stereo?.available&&stereo.left?.waveform?.length&&stereo.right?.waveform?.length;
      const left=split?stereo.left.waveform:a.waveform;
      const right=split?stereo.right.waveform:left;
      const length=Math.min(left?.length||0,right?.length||0);
      const width=Math.min(length,Math.round(.016*(a.sampleRate||48000)));
      // Trigger both channels at the same rising crossing to keep their phase.
      let start=length-width;
      const trigger=split&&stereo.balance>0?right:left;
      for(let i=start;i>Math.max(0,start-width);i--){
        if(trigger[i-1]<=0&&trigger[i]>0){start=i;break;}
      }
      const blend=started?-Math.expm1(-dt/.036):1;
      fraction+=dt*count/2;
      const steps=Math.floor(fraction);
      fraction-=steps;
      for(let ch=0;ch<2;ch++){
        const samples=ch?right:left,row=peaks[ch];
        let peak=0;
        for(let i=0;i<length;i++)peak=Math.max(peak,Math.abs(samples[i]));
        if(steps){
          row.copyWithin(steps,0);
          row.fill(peak,0,steps);
        }
        row[0]=Math.max(peak,row[0]);
        for(let j=0;j<=count;j++){
          const index=4*j+ch;
          const lo=start+Math.floor(width*(count-j)/(count+1));
          const hi=start+Math.floor(width*(count+1-j)/(count+1));
          let sum=0;
          for(let i=lo;i<hi;i++)sum+=samples[i];
          trace[index]+=blend*(sum/Math.max(1,hi-lo)-trace[index]);
          trace[index+2]=j?row[j]+fraction*(row[j-1]-row[j]):row[0];
        }
      }
      started=true;
      return trace;
    };
  }

  // Fixed-time seismograph. Entry zero follows the live tip. All older
  // entries retain their position and intensity until they leave the tail.
  function createBridgeFlow(){
    const count=96,hz=10,line=new Float32Array(2*(count+1)*4);
    const drops=new Float32Array(48),motion=new Float32Array(48);
    const channels=[{},{}];
    let last,model,epoch,slot,serial,next;
    return (a,settings)=>{
      const time=a.steadyTime??a.time,mode=a.presetParams?.model??0;
      const dual=mode===1,coil=settings.trackCoil>.5;
      const reset=last==null||time<last||mode!==model||time-last>1;
      if(reset){
        epoch=time;model=mode;slot=serial=0;next=time;
        drops.fill(0);motion.fill(0);
      }
      const dt=reset?0:time-last;
      last=time;
      const clock=(time-epoch)*hz;
      for(let ch=0;ch<(dual?2:1);ch++){
        const s=channels[ch],base=ch*(count+1)*4;
        // Integrate changes in period without rotating the recorded tail.
        const rate=2*Math.PI/Math.max(1,(ch?settings.trackPeriod2:settings.trackPeriod)??28);
        if(reset)s.angle=Math.PI*ch;
        s.angle+=rate*dt;
        const phase=settings.trackHeadOffset+s.angle-rate*(time-epoch);
        const point=(index,t,y,heat)=>{
          const angle=phase+rate*t+settings.trackHeadWobble*Math.sin(settings.trackHeadRate*t);
          const z=1/(1-.602*Math.cos(angle));
          line[index]=.974*Math.sin(angle)*z;
          line[index+1]=.15+(y-.15)*z;
          line[index+2]=z;line[index+3]=heat;
        };
        if(reset){
          s.tick=0;s.fast=s.slow=s.y=s.speed=s.heat=0;
          for(let j=1;j<=count;j++)point(base+j*4,(1-j)/hz,0,0);
        }
        const side=dual&&a.stereo?.available?(ch?a.stereo.right:a.stereo.left):null;
        const level=side?.rms??a.level??0;
        const drive=Math.min(1,1.15*level+.48*(a.bass||0)+.32*(a.mid||0)+.18*(a.treble||0));
        const oldY=s.y,oldHeat=s.heat;
        // A damped needle responds to changes in energy. Constant levels
        // settle to the centre instead of flattening against the limit.
        const steps=Math.ceil(dt*120);
        for(let k=0;k<steps;k++){
          const h=dt/steps;
          s.fast+=(drive-s.fast)*-Math.expm1(-h/.035);
          s.slow+=(drive-s.slow)*-Math.expm1(-h/.30);
          const target=.108*Math.tanh(3.1*(s.fast-s.slow))*settings.audioAmount/.72;
          s.speed+=h*(370*(target-s.y)-22*s.speed);
          s.y+=h*s.speed;
          s.heat+=(drive-s.heat)*-Math.expm1(-h/.09);
        }
        while(s.tick<Math.floor(clock)){
          const stamp=++s.tick/hz;
          const u=Math.max(0,Math.min(1,1-(time-epoch-stamp)/dt));
          line.copyWithin(base+8,base+4,base+count*4);
          point(base+4,stamp,oldY+(s.y-oldY)*u,oldHeat+(s.heat-oldHeat)*u);
        }
        point(base,time-epoch,s.y,s.heat);
      }
      // Release from a recorded hot segment. Its velocity and origin stay
      // independent of subsequent needle motion.
      if(time>=next&&settings.audioAmount>.05&&(settings.trackParticles||settings.trackSparks)){
        const ch=dual?serial%2:0,base=ch*(count+1)*4;
        let pick=0,best=.64;
        for(let j=1;j<48;j++){
          const i=base+4*j;
          const weight=line[i+3]*(.78+.22*((j*.618+serial*.414)%1));
          if(weight>best){best=weight;pick=i;}
        }
        if(pick){
          const angle=Math.atan2(line[pick+5]-line[pick-3],line[pick+4]-line[pick-4])+
            (serial%4<2?1:-1)*Math.PI/2+((serial*.41421)%1-.5)*1.25;
          const speed=.32+.29*((serial*.75488)%1);
          drops.set([line[pick],line[pick+1],time,(ch?-1:1)*(pick-base)/4/count*2.54],slot);
          motion.set([speed*Math.cos(angle),speed*Math.sin(angle),.47+.31*((serial*.618)%1),Math.min(1,(best-.64)*5)],slot);
          slot=(slot+4)%drops.length;
          next=time+.12;
        }else next=time+.04;
        serial++;
      }
      return {line,drops,motion,dual,coil,offset:clock%1};
    };
  }

  // Each instance covers just one short span, never the whole screen.
  function bridgeRenderer(gl,location,sliders){
    const flow=createBridgeFlow(),settings={};
    const points=location('iBridge[0]'),releases=location('iReleases[0]'),motion=location('iReleaseMotion[0]');
    const pass=location('iBridgePass'),phase=location('iBridgePhase');
    const output=location('ppOutputMode');
    return a=>{
      for(const slider of sliders)settings[slider.name]=slider.applied;
      const data=flow(a,settings),n=data.dual?2:1;
      gl.uniform4fv(points,data.line);
      gl.uniform4fv(releases,data.drops);
      gl.uniform4fv(motion,data.motion);
      gl.uniform2f(phase,data.offset,data.coil?1:0);
      const draw=(layer,count)=>{
        gl.uniform1i(pass,layer);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count);
      };
      draw(0,1);
      // Apply display dithering once, never once per overlapping glow.
      if(output!=null)gl.uniform1i(output,0);
      gl.enable(gl.BLEND);
      // Screen the light over an opaque stage. Additive alpha exceeds 1 on
      // RGBA16F, exposing the rectangular bounds of every overlapping quad.
      gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_COLOR,gl.ZERO,gl.ONE);
      try{
        gl.blendEquation(gl.MAX);
        if(settings.trackFloor)draw(1,48*n);
        if(settings.trackCeiling)draw(2,48*n);
        gl.blendEquation(gl.FUNC_ADD);
        draw(3,16*n);
        gl.blendEquation(gl.MAX);
        draw(4,96*n);
        draw(5,96*n*(data.coil?10:3));
        gl.blendEquation(gl.FUNC_ADD);
        draw(6,n);
        if(settings.trackParticles||settings.trackSparks)draw(7,12);
      }finally{
        gl.disable(gl.BLEND);
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.ONE,gl.ZERO);
      }
    };
  }

  function compile(source,{isCurrent,background=false,stage=false,measure=false} = {}) {
    const sliders = parameters(source);
    const spatialSand=/^\/\/ @geometry chladni$/m.test(source);
    const bridges=/^\/\/ @geometry bridges$/m.test(source);
    let sandStage;
    const fragment=elementShader(source.trimStart());
    const output=globalThis.StageColor?.fragment(fragment)??fragment;
    // Preserve opaque WebGL semantics for custom programs outside the
    // standard single-output contract, including multiple render targets.
    const managed=output!==fragment;
    const device=stage&&(managed||!globalThis.StageColor)?deviceForStage():null;
    const canvas=device?.canvas??createCanvas();
    const gl=device?.gl??canvas.getContext('webgl2',{alpha:managed,antialias:false,depth:false});
    if (!gl) throw Error('WebGL 2 indisponível.');
    let program=device?.acquire(source),ready=false,disposed=false,sceneFramebuffer,tileFramebuffer,surface;
    let timer;
    const textures=[];
    const texture=unit=>textures[unit]=gl.createTexture();
    function select(){
      if(!device||device.owner===textures)return;
      device.owner=textures;
      gl.useProgram(program);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      for(let i=0;i<textures.length;i++)if(textures[i]){
        gl.activeTexture(gl.TEXTURE0+i);
        gl.bindTexture(gl.TEXTURE_2D,textures[i]);
      }
      gl.activeTexture(gl.TEXTURE0);
    }
    function dispose(){
      if(disposed)return;
      disposed=true;
      timer?.dispose();
      sandStage?.dispose();
      if(!device){canvas.remove?.();gl.getExtension('WEBGL_lose_context')?.loseContext();return;}
      if(device.owner===textures){device.owner=null;gl.useProgram(null);}
      for(const t of textures)if(t)gl.deleteTexture(t);
      if(sceneFramebuffer)gl.deleteFramebuffer(sceneFramebuffer);
      if(tileFramebuffer)gl.deleteFramebuffer(tileFramebuffer);
      if(surface?.pool&&!--surface.pool.users)window.releaseShaderPost?.(gl,surface.pool);
      device.release(source,program,ready);
    }
    try {
      if(program){
        if(isCurrent&&!isCurrent()){ready=true;dispose();return null;}
        const shader=setup();ready=true;return shader;
      }
      const parallel = (background || isCurrent) && gl.getExtension('KHR_parallel_shader_compile');
      if (background && !parallel) {dispose();return null;}
      program = gl.createProgram();
      const vertex = bridges?fragment.replace('#version 300 es','#version 300 es\n#define BRIDGE_VERTEX 1'):spatialSand?source.trimStart().replace('#version 300 es','#version 300 es\n#define CHLADNI_VERTEX 1'):'#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
      const shaders = [];
      for (const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,output]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader,code);gl.compileShader(shader);
        gl.attachShader(program,shader);
        if(device)gl.deleteShader(shader);
        shaders.push(shader);
      }
      gl.linkProgram(program);
      const finish = () => {
        if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
          const errors = shaders.map(shader => gl.getShaderInfoLog(shader)).filter(Boolean);
          throw Error(errors.join('\n') || gl.getProgramInfoLog(program) || 'Falha ao compilar o shader.');
        }
        for (const shader of shaders){
          if(device)gl.detachShader(program,shader);
          else gl.deleteShader(shader);
        }
        const shader=setup();ready=true;return shader;
      };
      if (!parallel) return finish();
      return new Promise((resolve,reject) => {
        function poll() {
          try {
            if (isCurrent && !isCurrent()) {dispose();resolve(null);return;}
            if (gl.isContextLost()) throw Error('O contexto WebGL foi perdido durante a compilação.');
            if (gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR)) resolve(finish());
            else setTimeout(poll,background?50:12);
          } catch(error) {dispose();reject(error);}
        }
        poll();
      });
    } catch(error){dispose();throw error;}

    function setup() {
      if(device)select();else gl.useProgram(program);
      let layout=layouts.get(program);
      if(!layout){
        layout={locations:new Map()};
        layouts.set(program,layout);
      }
      const {locations}=layout;
      const location=name=>{
        if(!locations.has(name))locations.set(name,gl.getUniformLocation(program,name));
        return locations.get(name);
      };
      const resolution=location('iResolution'), time=location('iTime'), audio=location('iAudio');
      let resolutionWidth,resolutionHeight,resolutionScale;
      // Integrate FFT speed per band. Changing audioAmount affects only future motion.
      const advanceLocation=location('iBandAdvance[0]');
      const bases=elementBases(source);
      const paletteModeLocation=location('iPaletteMode'),paletteMixLocation=location('iPaletteMix');
      let paletteMix;
      const elementLocation=elementMarker.test(source)?location('iElementHue'):null;
      const advance=advanceLocation==null?null:new Float32Array(18);
      const amount=advance&&sliders.find(slider=>slider.name==='audioAmount');
      const advanceIndices=advance&&new Uint32Array(advance.length*8);
      let previousTime,advanceBins;
      function updateBandAdvance(a){
        const dt=Math.max(0,a.time-(previousTime??a.time));
        previousTime=a.time;
        const bins=a.spectrum?.length||0;
        if(dt>0&&bins>=20){
          const step=dt*6*Math.max(0,amount?.applied??1);
          if(advanceBins!==bins){
            advanceBins=bins;
            let start=Math.max(1,Math.round(bins/512));
            for(let band=0;band<18;band++){
              const end=Math.max(band+2,Math.round(bins/512*(512*.55)**((band+1)/18)));
              for(let j=0;j<8;j++)advanceIndices[band*8+j]=start+Math.floor((2*j+1)*(end-start)/16);
              start=end;
            }
          }
          for(let band=0;band<18;band++){
            let power=0;
            for(let j=0;j<8;j++)power+=a.spectrum[advanceIndices[band*8+j]]**2;
            advance[band]+=step*Math.min(1,Math.sqrt(power/8)*(1.4+.085*band));
          }
        }
        gl.uniform1fv(advanceLocation,advance);
      }
      for (const slider of sliders) {
        slider.applied=slider.value;slider.location=location(slider.name);gl.uniform1f(slider.location,slider.value);
      }
      gl.bindTexture(gl.TEXTURE_2D,texture(0));
      for (const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,key,gl.NEAREST);
      gl.uniform1i(audio,0);
      // Optional textures. Only allocate and sample them for presets that use them.
      function signalTexture(name,unit,width,height,format){
        const loc=location(name);
        if(loc==null)return null;
        const signal=texture(unit);
        gl.activeTexture(gl.TEXTURE0+unit);
        gl.bindTexture(gl.TEXTURE_2D,signal);
        gl.texStorage2D(gl.TEXTURE_2D,1,format,width,height);
        for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
          gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.uniform1i(loc,unit);
        gl.activeTexture(gl.TEXTURE0);
        return (row,data)=>{
          gl.activeTexture(gl.TEXTURE0+unit);
          gl.texSubImage2D(gl.TEXTURE_2D,0,0,row,width,1,gl.RED,gl.UNSIGNED_BYTE,data);
          gl.activeTexture(gl.TEXTURE0);
        };
      }
      const atlas=location('iSymbols');
      let updateRain;
      if(atlas!=null){
        gl.activeTexture(gl.TEXTURE0+rainAtlasUnit);
        gl.bindTexture(gl.TEXTURE_2D,texture(rainAtlasUnit));
        // Saved edits may still index five slots per frequency lane.
        const slots=location('iRain[199]')==null?4:5;
        updateRain=createSymbolRain(gl,atlas,location('iRain[0]'),slots);
        gl.activeTexture(gl.TEXTURE0);
      }
      const flightLocation=location('iFlightHistory[0]');
      const flightHistory=flightLocation==null?null:createFlightHistory();
      const orbitLocation=flightHistory?location('iFlightOrbit[0]'):null;
      const orbit=orbitLocation==null?null:new Float32Array(33*4);
      const stereoTraceLocation=location('iTraceLR[0]');
      const updateTrace=stereoTraceLocation==null?null:createStereoTrace(location('iTraceLR[64]')==null?32:64);
      const steadyTime=location('iSteadyTime');
      const renderBridges=bridges?bridgeRenderer(gl,location,sliders):null;
      let traceElapsed=0;
      const uploadWave=signalTexture('iWaveLR',5,512,2,gl.R8);
      // Travelling stereo envelopes, newest sample first. Four seconds at 48 Hz.
      const uploadPulse=signalTexture('iPulseLR',7,192,2,gl.R8);
      const pulseRows=uploadPulse&&[new Uint8Array(192),new Uint8Array(192)];
      const pulseFraction=location('iPulseFraction');
      let pulseClock=1;
      const uploadHistory=signalTexture('iSpectrumHistory',6,256,128,gl.R8);
      const waveRow=uploadWave&&new Uint8Array(512),historyRow=uploadHistory&&new Uint8Array(256);
      const historyHead=location('iHistoryHead');
      const historyIndices=uploadHistory&&new Uint32Array(historyRow.length);
      let head=0,elapsed=1,historyBins;
      const stereoAudio=location('iStereoAudio'), stereoAvailable=location('iStereoAvailable');
      const stereoTexture=stereoAudio==null?null:texture(1);
      if(stereoTexture){
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D,stereoTexture);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,1,2,0,gl.RED,gl.UNSIGNED_BYTE,null);
        gl.uniform1i(stereoAudio,1);
        gl.activeTexture(gl.TEXTURE0);
      }
      const sceneSeed = location('iSceneSeed');
      if (sceneSeed != null) gl.uniform4f(sceneSeed,Math.random(),Math.random(),Math.random(),Math.random());
      const scenePass = location('iScenePass');
      const sceneSampler = location('iScene');
      const sceneTexture = scenePass != null && sceneSampler != null ? texture(2) : null;
      sceneFramebuffer = sceneTexture ? gl.createFramebuffer() : null;
      let sceneWidth = 0, sceneHeight = 0, sceneReady = false;
      if (sceneFramebuffer) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D,sceneTexture);
        for (const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
        for (const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
        gl.uniform1i(sceneSampler,2);
        gl.activeTexture(gl.TEXTURE0);
      }
      // Opt-in spatial index for the garden's stable branch layout. Independent
      // of the animated painting, it survives frames but never layout changes.
      const tileSampler=sceneFramebuffer?location('iGardenTiles'):null;
      const tileEnabled=tileSampler!=null?location('iGardenIndexed'):null;
      const gardenSize=tileEnabled!=null?location('iGardenSize'):null;
      let tileTexture,tileDirty=true,indexWidth=0,indexHeight=0;
      if(tileEnabled!=null){
        tileTexture=texture(5);
        gl.activeTexture(gl.TEXTURE5);
        gl.bindTexture(gl.TEXTURE_2D,tileTexture);
        gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,256,32);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
        tileFramebuffer=gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER,tileFramebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tileTexture,0);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
          gl.deleteFramebuffer(tileFramebuffer);tileFramebuffer=null;
        }
        gl.uniform1i(tileSampler,5);gl.uniform1i(tileEnabled,tileFramebuffer?1:0);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0);
      }
      const sandLocation=location('iSandBed');
      const sand=sandLocation==null?null:Chladni.create();
      const sandLevels=sand&&location('iPlates[0]'),sandCamera=sand&&location('iSandCamera');
      const sandLens=sand&&location('iSandLens');
      const sandOptions=sand&&{};
      if(spatialSand&&sand)sandStage=ChladniStage.create(gl,location);
      if(sand){
        gl.activeTexture(gl.TEXTURE0+8);
        gl.bindTexture(gl.TEXTURE_2D,texture(8));
        gl.texStorage2D(gl.TEXTURE_2D,1,gl.R8,Chladni.width,Chladni.height);
        for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
          gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
        for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
          gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
        gl.uniform1i(sandLocation,8);
        gl.activeTexture(gl.TEXTURE0);
      }
      const waterMotion = location('iWaterMotion');
      const skyMotion = location('iSkyMotion');
      let waterEnergy = 0, waterTravel = 0;
      let skyEnergy = 0, skyTreble = 0, cloudTravel = 0;
      let stereoBins=1;
      // Only presets setting custom uniforms need reflection.
      function setUniform(name,value){
        if(disposed)return;
        if(!layout.setters){
          const setters=layout.setters=new Map();
          const methods=new Map([[gl.FLOAT,'uniform1fv'],[gl.FLOAT_VEC2,'uniform2fv'],[gl.FLOAT_VEC3,'uniform3fv'],[gl.FLOAT_VEC4,'uniform4fv']]);
          const count=gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);
          for(let i=0;i<count;i++){
            const info=gl.getActiveUniform(program,i),method=methods.get(info.type);
            if(method)setters.set(info.name.replace(/\[0\]$/,''),{method,loc:location(info.name)});
          }
        }
        const setter=layout.setters.get(name);
        if(!setter)return;
        if(name==='iResolution')resolutionWidth=undefined;
        tileDirty=true;select();
        if(typeof value==='number')gl.uniform1f(setter.loc,value);
        else gl[setter.method](setter.loc,value);
      }
      const bands=location('iBands'),travel=location('iTravel');
      const reduction=location('iDetailReduction');
      let lastTier=-1;
      let forward=0,heading=0;
      const sheetLocation=location('iInkSheet');
      const sheetTexture=sheetLocation==null?null:texture(3);
      let sheet,sheetKey,heldSheet,needsUpload,needsStorage,pageTurnRequested=false;
      const fallTime=location('iFallTime');
      const fallReactivity=fallTime&&sliders.find(s=>s.name==='audioAmount');
      let fallClock=0,lastFallTime;
      const velocity=sliders.find(s=>s.name==='velocidade');
      let penSpeed=velocity?.value??.035;
      if(sheetTexture){
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D,sheetTexture);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.uniform1i(sheetLocation,3);
        gl.activeTexture(gl.TEXTURE0);
      }
      const inkLocation=location('iInk');
      const ink=new Float32Array(4);
      let inkTime=0;
      const foldLocation=location('iFold');
      const advanceFold=foldLocation==null?null:createFoldMotion(gl,foldLocation,location('iFoldWave'));
      const threadLocation=location('iThreadTime');
      const inkAge=threadLocation&&location('iInkAge');
      let threadTime=0, pulse=0, clearedAt=-64;
      // Analytic ink uses the pen clock as the address of a circular
      // spectrum history. 64 clock units cover even the slowest ribbon.
      const traceLocation=location('iInkTrace');
      const trace=traceLocation==null?null:new Uint8Array(1024*4);
      const traceSound=trace?createInkSpectrum():null;
      let traceIndex=-1;
      if(trace){
        gl.activeTexture(gl.TEXTURE4);
        gl.bindTexture(gl.TEXTURE_2D,texture(4));
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1024,1,0,gl.RGBA,gl.UNSIGNED_BYTE,trace);
        gl.uniform1i(traceLocation,4);
        gl.activeTexture(gl.TEXTURE0);
      }
      const paletteLocation=location('iCellInk[0]');
      const palette=paletteLocation==null?null:new Float32Array(24*2);
      if(palette)gl.uniform2fv(paletteLocation,palette);
      let energy=0, hue=0, lastCell=-1;
      const envelopes=new Float32Array(3);
      const outputMode=managed?location('ppOutputMode'):null;
      surface={gl,program,outputMode};
      const optics=source.match(/^\/\/ @optics (shader-(?:opal|menger|space-grid|space-planes|space-ring|symbol-rain))\s*$/m)?.[1];
      if(device&&optics){
        surface.pool=device.post;
        surface.pool.users++;
      }
      const seasonMotion=location('iSeasonMotion');
      let seasonTarget=sliders.find(slider=>slider.name==='Estacao')?.value??0;
      let leafGrowth=null,fallAge=0,fallAmount=0,previousSeason=seasonTarget;
      let bins=0,lastSignal,screenFilter='';
      if(measure)timer=createGpuTimer(gl);
      return {source,sliders,dispose,
        turnInkPage:sheetTexture?()=>{
          if(disposed||pageTurnRequested||sheet?.manualPageTurning)return false;
          pageTurnRequested=true;
          return true;
        }:undefined,
        get manualPageTurning(){return !disposed&&(pageTurnRequested||!!sheet?.manualPageTurning);},
        clearDrawing:sheetTexture?()=>{
          // Discard the dry page and any hover copy. Analytic strokes use
          // their deposition time so the pen can continue along its path.
          sheet=sheetKey=heldSheet=undefined;
          clearedAt=threadTime;
        }:undefined,
        get textureLimit(){
          if(!textureLimits.has(gl)&&!gl.isContextLost())textureLimits.set(gl,gl.getParameter(gl.MAX_TEXTURE_SIZE));
          return textureLimits.get(gl);
        },
        get gpuFrameMs(){return timer?.ms;},
        get screenFilter(){return screenFilter;},get contextLost(){return gl.isContextLost();},
        initialPixels:sceneFramebuffer?1280*720:undefined,setUniform,set(slider,value){
        if(disposed||slider.applied===value)return;
        tileDirty=true;select();slider.applied=value;
        if(slider===velocity)penSpeed=value;
        if(seasonMotion!=null&&slider.name==='Estacao')seasonTarget=value;
        gl.uniform1f(slider.location,value);
      },draw(p,a,present=true){
        if(disposed)return;
        select();
        const timing=timer?.begin();
        try{return paint(p,a,present);}finally{if(timing)timer.end();}
      }};
      function paint(p,a,present){
        if(device&&!travel&&canvas.style?.filter)canvas.style.filter='';
        const scale=a.shaderScale;
        const w=Math.max(1,Math.round(p.width*scale)),h=Math.max(1,Math.round(p.height*scale));
        if(canvas.width!==w)canvas.width=w;
        if(canvas.height!==h)canvas.height=h;
        if(outputMode!=null){
          surface.output=StageColor.configure(gl,a,w,h);
          canvas.colorInternal='fragment';
          canvas.colorCurve='display';
          if(sceneTexture||optics||sandStage)gl.uniform1i(outputMode,0);
        }
        gl.viewport(0,0,w,h);
        if(resolution!=null&&(resolutionWidth!==w||resolutionHeight!==h||resolutionScale!==scale)){
          gl.uniform3f(resolution,w,h,scale);
          resolutionWidth=w;resolutionHeight=h;resolutionScale=scale;
        }
        // Slow the glyphs and focus pull together. Audio attacks still use analysisDt.
        const shaderTime=updateRain?a.time/3:a.time;
        gl.uniform1f(time,shaderTime);
        if(steadyTime!=null)gl.uniform1f(steadyTime,a.steadyTime??a.time);
        if(paletteModeLocation!=null)gl.uniform1i(paletteModeLocation,a.presetParams?.paletteMode??0);
        if(paletteMixLocation!=null){
          const target=a.presetParams?.paletteMode?1:0;
          if(paletteMix==null||a.reducedMotion)paletteMix=target;
          else paletteMix+=Math.sign(target-paletteMix)*Math.min(Math.abs(target-paletteMix),Math.max(0,a.analysisDt??a.dt??0)/.65);
          gl.uniform1f(paletteMixLocation,paletteMix);
        }
        if(elementLocation!=null){
          const base=bases[a.presetParams?.model]??bases[0];
          gl.uniform1f(elementLocation,a.presetParams?.dynamicColor ? elementHue(a.seed,0,base)/360 : -1);
        }
        if(advance)updateBandAdvance(a);
        if(reduction!=null&&lastTier!==a.shaderTier){
          lastTier=a.shaderTier;
          gl.uniform1i(reduction,Math.max(0,2-(lastTier??3)));
        }
        if(typeof window!=='undefined')window.avsShaderLook?.(a,surface);
        if(flightHistory){
          const history=flightHistory(shaderTime,surface.look?.levels);
          gl.uniform4fv(flightLocation,history);
          if(orbit)gl.uniform4fv(orbitLocation,flightOrbit(shaderTime,history,orbit));
        }
        updateRain?.(a,shaderTime);
        if(fallTime!=null){
          // Integrate the already tempo-scaled clock so changes in energy never jump the strands.
          const levels=surface.look?.levels;
          const drive=levels?Math.min(1,.85*levels[1]+.95*levels[2]+.32*levels[3]):0;
          const rate=1+(fallReactivity?.applied??1)*(1.9*drive-.96);
          if(lastFallTime==null)fallClock=a.time;
          else fallClock+=(a.time-lastFallTime)*rate;
          lastFallTime=a.time;
          gl.uniform1f(fallTime,fallClock);
        }
        if(seasonMotion!=null){
          const dt=Math.min(.1,Math.max(0,a.analysisDt??a.dt??1/60));
          const bare=seasonTarget>=.5;
          if(leafGrowth===null)leafGrowth=bare?0:1;
          else if(bare&&previousSeason<.5){
            fallAge=0;
            fallAmount=leafGrowth;
          }
          previousSeason=seasonTarget;
          leafGrowth=bare?Math.max(0,leafGrowth-dt/1.6):Math.min(1,leafGrowth+dt/2.4);
          if(fallAmount>0){
            fallAge+=dt;
            if(fallAge>=3.6)fallAmount=0;
          }
          gl.uniform4f(seasonMotion,leafGrowth,fallAge,fallAmount,1);
        }
        // Integrate pen speed so changes in volume never relocate a stroke.
        if(sheetTexture){
          const model=a.presetParams?.model??0;
          const bits=inkDrawingBits(model);
          const mode=bits===256?7:bits===0?0:31-Math.clz32(bits)-8;
          // Fading, smudging, pen width and color write to the paper. Draw a
          // temporary sheet for those previews so leaving restores the pen too.
          const preview=a.presetParams?.inkPreview&(131072|262144|524288|4194304);
          if(heldSheet&&preview!==heldSheet.preview){
            // A click confirms the preview without starting its drawing over.
            if(model!==heldSheet.model){
              ({sheet,sheetKey}=heldSheet);
              needsStorage=needsUpload=true;
            }
            heldSheet=null;
          }
          if(mode>=0&&(mode<=6||bits===256||bits===65536)){
            const key=[a.seed,mode,mode===4?0:model&4194304].join('/');
            const fork=preview&&!heldSheet&&!!sheet;
            if(fork)heldSheet={sheet,sheetKey,preview,model};
            const resized=sheet&&(sheet.width!==p.width||sheet.height!==p.height);
            const fresh=fork||key!==sheetKey||(resized&&!sheet.turning);
            if(fresh){
              const previous=key===sheetKey?sheet:null;
              sheet=createInkSheet(p.width,p.height,a.seed??1337,mode,previous?.canvas,a.presetParams?.dynamicColor);
              if(previous?.pen)Object.assign(sheet.pen,previous.pen);
              needsUpload=true;
              sheet.width=p.width;sheet.height=p.height;
              needsStorage=true;
              sheetKey=key;
            }
            if(pageTurnRequested){
              pageTurnRequested=false;
              if(isDoodleModel(model)&&sheet.turnPage?.())needsUpload=true;
            }
            if(sheet.advance(a,penSpeed/.035,present))needsUpload=true;
            if(!present)return;
            if(needsUpload){
              gl.activeTexture(gl.TEXTURE3);
              if(needsStorage)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet.preview);
              else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,sheet.preview);
              needsUpload=needsStorage=false;
              gl.activeTexture(gl.TEXTURE0);
            }
          }
        }
        if(inkLocation!=null){
          const dt=Math.min(.1,a.analysisDt??a.dt??1/60);
          const targets=[a.bass,a.mid,a.treble];
          for(let i=0;i<3;i++){
            const level=Math.min(1,Math.max(0,targets[i]||0));
            const response=level>ink[i+1] ? .38 : 1.35;
            ink[i+1]+=(level-ink[i+1])*(-Math.expm1(-dt/response));
          }
          inkTime+=(a.dt??1/60)*(.83+.43*ink[1]+.28*ink[2]+.11*ink[3]);
          ink[0]=inkTime;
          gl.uniform4fv(inkLocation,ink);
          if(advanceFold&&((a.presetParams?.model??0)&14))advanceFold(a,ink,dt,penSpeed);
          if(threadLocation!=null){
            const bass=Math.min(1,Math.max(0,a.bass||0));
            const attack=Math.max(0,bass-ink[1]);
            pulse=Math.max(attack,pulse*Math.exp(-dt/.16));
            threadTime+=(a.dt??1/60)*(.95+1.4*bass+.8*ink[2]+3.5*pulse);
            gl.uniform1f(threadLocation,threadTime);
            if(inkAge)gl.uniform1f(inkAge,threadTime-clearedAt);
            if(trace&&((a.presetParams?.model??0)&32783)){
              const sound=traceSound.update(a);
              const head=Math.floor(threadTime*16);
              for(let i=Math.max(traceIndex,head-1023,0);i<=head;i++){
                const k=(i%1024)*4;
                trace[k]=Math.round(255*sound.level);
                trace[k+1]=Math.round(255*sound.center);
                trace[k+2]=Math.round(255*sound.low);
                trace[k+3]=Math.round(255*Math.max(sound.high,sound.change));
              }
              traceIndex=head+1;
              if(!present)return;
              gl.activeTexture(gl.TEXTURE4);
              gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,1024,1,gl.RGBA,gl.UNSIGNED_BYTE,trace);
              gl.activeTexture(gl.TEXTURE0);
            }
          }
          if(palette){
            // Sample the whole mix when a new cell starts. Finished ink stays dry.
            const mix=(ink[1]+ink[2]+ink[3])/3;
            energy+=(mix-energy)*(-Math.expm1(-dt/2.4));
            hue=(hue+dt*(.007+.052*energy))%1;
            const cell=Math.floor((inkTime%312)/12)-1;
            if(cell!==lastCell && cell>=0 && cell<24){
              palette[2*cell]=hue;
              palette[2*cell+1]=energy;
              gl.uniform2fv(paletteLocation,palette);
            }
            lastCell=cell;
          }
        }
        if(bands){
          const dt=Math.min(.1,a.analysisDt??a.dt??1/60);
          const targets=[a.bass,a.mid,a.treble];
          for(let i=0;i<3;i++){
            const target=Math.min(1,Math.max(0,targets[i]||0));
            const response=target>envelopes[i] ? .12 : .46;
            envelopes[i]+=(target-envelopes[i])*(1-Math.exp(-dt/response));
          }
          gl.uniform3fv(bands,envelopes);
          if(travel){
            // Integrate velocity so a change in level never jumps the camera.
            const step=Math.min(.1,a.dt??1/60);
            forward+=step*(.78+.68*envelopes[0]);
            heading+=step*(.54+1.15*envelopes[1]-.32*envelopes[0]);
            gl.uniform2f(travel,forward,heading);
            const blur=Math.round(Math.max(0,envelopes[0]-.48)*15)/10;
            const filter=blur ? 'blur('+blur+'px)' : 'none';
            screenFilter=filter;
            if(canvas.style&&canvas.style.filter!==filter)canvas.style.filter=filter;
          }
        }
        // Live textures track the analyser, not the display refresh. History
        // and feedback below still advance on every presentation.
        const fresh=a.analysisSequence==null||lastSignal!==a.analysisSequence;
        lastSignal=a.analysisSequence;
        if(updateTrace){
          traceElapsed+=a.analysisDt??a.dt??1/60;
          if(fresh){
            gl.uniform4fv(stereoTraceLocation,updateTrace(a,traceElapsed));
            traceElapsed=0;
          }
        }
        if(sand){
          for(const slider of sliders)sandOptions[slider.name]=slider.applied;
          sandOptions.model=a.presetParams?.model??0;
          sandOptions.aspect=w/h;
          if(sand.update(a,sandOptions,fresh)){
            gl.activeTexture(gl.TEXTURE0+8);
            gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,Chladni.width,Chladni.height,gl.RED,gl.UNSIGNED_BYTE,sand.pixels);
            gl.activeTexture(gl.TEXTURE0);
          }
          gl.uniform4fv(sandLevels,sand.levels);
          gl.uniform4fv(sandCamera,sand.camera.view);
          gl.uniform4fv(sandLens,sand.camera.lens);
          if(!present)return;
        }
        if(audio && a.spectrum.length && (fresh||bins!==a.spectrum.length)){
          if(bins!==a.spectrum.length){
            bins=a.spectrum.length;gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,bins,1,0,gl.RED,gl.FLOAT,null);
          }
          gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,bins,1,gl.RED,gl.FLOAT,a.spectrum);
        }
        if((uploadWave&&fresh)||uploadPulse){
          const stereo=a.stereo;
          const split=stereo?.available&&stereo.left?.waveform?.length&&stereo.right?.waveform?.length;
          pulseClock+=48*Math.min(.1,Math.max(0,a.analysisDt??a.dt??1/60));
          const steps=Math.floor(pulseClock);
          pulseClock-=steps;
          if(uploadPulse)gl.uniform1f(pulseFraction,pulseClock);
          if((uploadWave&&fresh)||(uploadPulse&&steps))for(let channel=0;channel<2;channel++){
            const samples=split?(channel?stereo.right:stereo.left).waveform:a.waveform;
            const offset=Math.max(0,(samples?.length||0)-512);
            let power=0;
            for(let i=0;i<512;i++){
              const value=samples?.[offset+i]||0;
              power+=value*value;
              if(uploadWave&&fresh)waveRow[i]=Math.round(128+127*Math.max(-1,Math.min(1,value)));
            }
            if(uploadWave&&fresh)uploadWave(channel,waveRow);
            if(uploadPulse&&steps){
              const row=pulseRows[channel];
              const rms=samples?.length?Math.sqrt(power/Math.min(512,samples.length)):(a.bass||0)*.2;
              const target=255*(1-Math.exp(-6*rms));
              for(let j=0;j<steps;j++){
                row.copyWithin(1,0,191);
                row[0]=Math.round(row[1]+(target-row[1])*(target>row[1]?.6:.21));
              }
              uploadPulse(channel,row);
            }
          }
        }
        if(uploadHistory){
          elapsed+=Math.max(0,Math.min(.1,a.analysisDt??a.dt??1/60))*24;
          if(elapsed>=1&&historyBins!==a.spectrum.length){
            historyBins=a.spectrum.length;
            for(let i=0;i<256;i++)historyIndices[i]=Math.floor((.006+.96*(i/255)**2)*historyBins);
          }
          while(elapsed>=1){
            elapsed--;
            head=(head+1)%128;
            for(let i=0;i<256;i++){
              historyRow[i]=Math.round(255*Math.min(1,Math.max(0,a.spectrum[historyIndices[i]]||0)));
            }
            uploadHistory(head,historyRow);
          }
          gl.uniform1f(historyHead,(head+.5)/128);
        }
        if(stereoTexture&&fresh){
          const left=a.stereo?.left?.spectrum,right=a.stereo?.right?.spectrum;
          const ready=Boolean(a.stereo?.available&&left?.length&&left.length===right?.length);
          gl.uniform1f(stereoAvailable,Number(ready));
          if(ready){
            gl.activeTexture(gl.TEXTURE1);
            if(stereoBins!==left.length){
              stereoBins=left.length;
              gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,stereoBins,2,0,gl.RED,gl.UNSIGNED_BYTE,null);
            }
            gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
            gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,stereoBins,1,gl.RED,gl.UNSIGNED_BYTE,left);
            gl.texSubImage2D(gl.TEXTURE_2D,0,0,1,stereoBins,1,gl.RED,gl.UNSIGNED_BYTE,right);
            gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
            gl.activeTexture(gl.TEXTURE0);
          }
        }
        if (waterMotion != null || skyMotion != null) {
          const dt = Math.min(.1,Math.max(0,a.analysisDt ?? a.dt ?? 1/60));
          const visualDt = Math.max(0,a.dt ?? dt);
          const bass = Math.min(1,Math.max(0,a.bass || 0));
          const mid = Math.min(1,Math.max(0,a.mid || 0));
          const treble = Math.min(1,Math.max(0,a.treble || 0));
          if (waterMotion != null) {
            const level = .78 * bass + .22 * mid;
            waterEnergy += (level - waterEnergy) * -Math.expm1(-dt / 2.5);
            waterTravel += visualDt * .135 * waterEnergy;
            gl.uniform2f(waterMotion,waterEnergy,waterTravel);
          }
          if (skyMotion != null) {
            const level = .40 * bass + .38 * mid + .22 * treble;
            skyEnergy += (level - skyEnergy) * -Math.expm1(-dt / 7.5);
            skyTreble += (treble - skyTreble) * -Math.expm1(-dt / 10.);
            cloudTravel += visualDt * .016 * skyTreble;
            gl.uniform3f(skyMotion,skyEnergy,skyTreble,cloudTravel);
          }
        }
        if (sceneFramebuffer) {
          // The quality controller may trim the landscape independently of
          // the animated foreground. Don't downsample already small surfaces.
          const ratio=gardenSize!=null&&w*h>2100000 ? (a.shaderTier===0?.625:a.shaderTier===1?.8:1) : 1;
          const width=Math.ceil(w*ratio),height=Math.ceil(Math.ceil(h*.8)*ratio);
          if(gardenSize!=null)gl.uniform2f(gardenSize,width,height);
          if(indexWidth!==w||indexHeight!==h){tileDirty=true;indexWidth=w;indexHeight=h;}
          gl.activeTexture(gl.TEXTURE2);
          if (sceneWidth !== width || sceneHeight !== height) {
            gl.bindTexture(gl.TEXTURE_2D,sceneTexture);
            gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
            gl.bindFramebuffer(gl.FRAMEBUFFER,sceneFramebuffer);
            gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,sceneTexture,0);
            sceneReady = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
            sceneWidth = width;
            sceneHeight = height;
          }
          if (sceneReady) {
            gl.bindTexture(gl.TEXTURE_2D,null);
            if(tileFramebuffer){
              gl.activeTexture(gl.TEXTURE5);
              gl.bindTexture(gl.TEXTURE_2D,null);
              gl.bindFramebuffer(gl.FRAMEBUFFER,tileFramebuffer);
              gl.disable(gl.DITHER);
              if(tileDirty){
                gl.viewport(0,0,192,32);gl.uniform1f(scenePass,3);
                gl.drawArrays(gl.TRIANGLES,0,3);
              }
              // Only the last 64 columns track moving leaves and ripples.
              gl.viewport(192,0,64,32);gl.uniform1f(scenePass,4);
              gl.drawArrays(gl.TRIANGLES,0,3);
              gl.enable(gl.DITHER);
              gl.bindTexture(gl.TEXTURE_2D,tileTexture);
              gl.activeTexture(gl.TEXTURE2);tileDirty=false;
            }
            gl.bindFramebuffer(gl.FRAMEBUFFER,sceneFramebuffer);
            gl.viewport(0,0,width,height);
            gl.uniform1f(scenePass,1);
            gl.drawArrays(gl.TRIANGLES,0,3);
          }
          gl.bindFramebuffer(gl.FRAMEBUFFER,null);
          gl.bindTexture(gl.TEXTURE_2D,sceneTexture);
          gl.activeTexture(gl.TEXTURE0);
          gl.viewport(0,0,w,h);
          gl.uniform1f(scenePass,sceneReady ? 2 : 0);
        }
        if(sandStage)sandStage.draw(w,h,sand,sandOptions,surface);
        else if(optics&&a.drawFinishedShader){
          a.drawFinishedShader(surface,w,h,a,optics);
          gl.useProgram(program);
        }else{
          if(outputMode!=null)gl.uniform1i(outputMode,surface.output);
          if(renderBridges)renderBridges(a);
          else gl.drawArrays(gl.TRIANGLES,0,3);
        }
        if(a.directWebGL)a.presentWebGL(canvas);
        else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
      }
    }
  }
  function controls(shader,onChange){
    const panel=document.getElementById('shader-controls');
    panel.replaceChildren();panel.hidden=!shader?.sliders.length;
    for(const slider of shader?.sliders??[]){
      const label = document.createElement('label');
      const input = document.createElement(slider.labels ? 'select' : 'input');
      const output = document.createElement('output');
      label.className = 'field';
      label.append(slider.name,input);
      if (slider.labels) {
        for (const [index,text] of slider.labels.entries()) {
          const option = document.createElement('option');
          option.value = String(slider.min + index);
          option.textContent = text;
          input.append(option);
        }
      } else {
        Object.assign(input,{type:'range',min:slider.min,max:slider.max,step:slider.step});
        label.append(output);
      }
      panel.append(label);
      input.value = String(slider.value);
      output.value = input.value;
      input.oninput = () => {
        const source=codeEditor.getValue();
        if(source!==shader.source){input.value=slider.value;document.getElementById('error').textContent='Aplique as alterações no código antes de ajustar os controles.';return;}
        slider.value = Number(input.value);
        output.value = input.value;
        shader.set(slider,slider.value);
        onChange?.(slider);
        shader.source=source.replace(annotation,(line,prefix,name,min,max,step)=>name===slider.name?prefix+[min,max,step,input.value].join(' '):line);
        codeEditor.setValue(shader.source);document.dispatchEvent(new Event('avs-editor-user-edit'));
      };
    }
  }
  return {template,isShader,createBridgeFlow,createStereoTrace,createFlightHistory,flightOrbit,isDoodleModel,compile,parameters,controls,supportsElementColors,elementHue,elementShader,createElementPalette,stageStats:()=>stageDevice?.stats()??null};
})();
