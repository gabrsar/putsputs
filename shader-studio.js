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
  function compile(source,{isCurrent,background=false} = {}) {
    const sliders = parameters(source);
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
    if (!gl) throw Error('WebGL 2 indisponível.');
    const dispose = () => {canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();};
    let program;
    try {
      const parallel = (background || isCurrent) && gl.getExtension('KHR_parallel_shader_compile');
      if (background && !parallel) {dispose();return null;}
      program = gl.createProgram();
      const vertex = '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
      const shaders = [];
      for (const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,source.trimStart()]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader,code);gl.compileShader(shader);
        gl.attachShader(program,shader);
        shaders.push(shader);
      }
      gl.linkProgram(program);
      const finish = () => {
        if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
          const errors = shaders.map(shader => gl.getShaderInfoLog(shader)).filter(Boolean);
          throw Error(errors.join('\n') || gl.getProgramInfoLog(program) || 'Falha ao compilar o shader.');
        }
        for (const shader of shaders) gl.deleteShader(shader);
        return setup();
      };
      if (!parallel) return finish();
      return new Promise((resolve,reject) => {
        function poll() {
          try {
            if (isCurrent && !isCurrent()) {dispose();resolve(null);return;}
            if (gl.isContextLost()) throw Error('O contexto WebGL foi perdido durante a compilação.');
            if (gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR)) resolve(finish());
            else setTimeout(poll,50);
          } catch(error) {dispose();reject(error);}
        }
        poll();
      });
    } catch(error){dispose();throw error;}

    function setup() {
      gl.useProgram(program);
      const location = name => gl.getUniformLocation(program,name);
      const resolution=location('iResolution'), time=location('iTime'), audio=location('iAudio');
      for (const slider of sliders) {
        slider.location=location(slider.name);gl.uniform1f(slider.location,slider.value);
      }
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      for (const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,key,gl.NEAREST);
      gl.uniform1i(audio,0);
      // Optional textures. Only allocate and sample them for presets that use them.
      function signalTexture(name,unit,width,height,format){
        const loc=location(name);
        if(loc==null)return null;
        const texture=gl.createTexture();
        gl.activeTexture(gl.TEXTURE0+unit);
        gl.bindTexture(gl.TEXTURE_2D,texture);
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
      const uploadWave=signalTexture('iWaveLR',5,512,2,gl.R8);
      // Travelling stereo envelopes, newest sample first. Four seconds at 48 Hz.
      const uploadPulse=signalTexture('iPulseLR',7,192,2,gl.R8);
      const pulseRows=uploadPulse&&[new Uint8Array(192),new Uint8Array(192)];
      const pulseFraction=location('iPulseFraction');
      let pulseClock=1;
      const uploadHistory=signalTexture('iSpectrumHistory',6,256,128,gl.R8);
      const waveRow=uploadWave&&new Uint8Array(512),historyRow=uploadHistory&&new Uint8Array(256);
      const historyHead=location('iHistoryHead');
      let head=0,elapsed=1;
      const stereoAudio=location('iStereoAudio'), stereoAvailable=location('iStereoAvailable');
      const stereoTexture=stereoAudio==null?null:gl.createTexture();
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
      const sceneTexture = scenePass != null && sceneSampler != null ? gl.createTexture() : null;
      const sceneFramebuffer = sceneTexture ? gl.createFramebuffer() : null;
      let sceneWidth = 0, sceneHeight = 0, sceneReady = false;
      if (sceneFramebuffer) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D,sceneTexture);
        for (const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
        for (const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
        gl.uniform1i(sceneSampler,2);
        gl.activeTexture(gl.TEXTURE0);
      }
      const waterMotion = location('iWaterMotion');
      const skyMotion = location('iSkyMotion');
      let waterEnergy = 0, waterTravel = 0;
      let skyEnergy = 0, skyTreble = 0, cloudTravel = 0;
      let stereoBins=1;
      const uniformSetters=new Map();
      const methods=new Map([[gl.FLOAT,'uniform1fv'],[gl.FLOAT_VEC2,'uniform2fv'],[gl.FLOAT_VEC3,'uniform3fv'],[gl.FLOAT_VEC4,'uniform4fv']]);
      for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
        const info=gl.getActiveUniform(program,i),key=info.name.replace(/\[0\]$/,'');
        const method=methods.get(info.type),loc=location(info.name);
        if(method)uniformSetters.set(key,v=>typeof v==='number'?gl.uniform1f(loc,v):gl[method](loc,v));
      }
      const bands=location('iBands'),travel=location('iTravel');
      let forward=0,heading=0;
      const sheetLocation=location('iInkSheet');
      const sheetTexture=sheetLocation==null?null:gl.createTexture();
      let sheet,sheetKey,needsUpload,needsStorage;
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
      const threadLocation=location('iThreadTime');
      let threadTime=0, pulse=0;
      // Analytic ink uses the pen clock as the address of a circular
      // spectrum history. 64 clock units cover even the slowest ribbon.
      const traceLocation=location('iInkTrace');
      const trace=traceLocation==null?null:new Uint8Array(1024*4);
      const traceSound=trace?createInkSpectrum():null;
      let traceIndex=-1;
      if(trace){
        gl.activeTexture(gl.TEXTURE4);
        gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1024,1,0,gl.RGBA,gl.UNSIGNED_BYTE,trace);
        gl.uniform1i(traceLocation,4);
        gl.activeTexture(gl.TEXTURE0);
      }
      const paletteLocation=location('iCellInk[0]');
      const palette=paletteLocation==null?null:new Float32Array(24*2);
      let energy=0, hue=0, lastCell=-1;
      const envelopes=new Float32Array(3);
      const surface={gl,program};
      const optics=source.match(/^\/\/ @optics (shader-(?:opal|event-horizon|menger|space-grid|space-planes|space-ring))\s*$/m)?.[1];
      const seasonMotion=location('iSeasonMotion');
      let seasonTarget=sliders.find(slider=>slider.name==='Estacao')?.value??0;
      let leafGrowth=null,fallAge=0,fallAmount=0,previousSeason=seasonTarget;
      let bins=0;
      return {source,sliders,dispose,get contextLost(){return gl.isContextLost();},
        initialPixels:sceneFramebuffer?1280*720:undefined,setUniform(name,value){uniformSetters.get(name)?.(value);},set(slider,value){
        if(slider===velocity)penSpeed=value;
        if(seasonMotion!=null&&slider.name==='Estacao')seasonTarget=value;
        gl.uniform1f(slider.location,value);
      },draw(p,a,present=true){
        const w=Math.max(1,Math.round(p.width*a.shaderScale)),h=Math.max(1,Math.round(p.height*a.shaderScale));
        if(canvas.width!==w)canvas.width=w;
        if(canvas.height!==h)canvas.height=h;
        gl.viewport(0,0,w,h);gl.uniform3f(resolution,w,h,a.shaderScale);gl.uniform1f(time,a.time);
        if(typeof window!=='undefined')window.avsShaderLook?.(a,surface);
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
          const bits=(a.presetParams?.model??0)&131071&~240;
          const mode=bits===256?7:bits===0?0:31-Math.clz32(bits)-8;
          if(mode>=0&&(mode<=6||bits===256||bits===65536)){
            const key=[a.seed,mode].join('/');
            const fresh=key!==sheetKey||sheet.width!==p.width||sheet.height!==p.height;
            if(fresh){
              const previous=key===sheetKey?sheet:null;
              sheet=createInkSheet(p.width,p.height,a.seed??1337,mode,previous?.canvas);
              if(previous?.pen)Object.assign(sheet.pen,previous.pen);
              needsUpload=true;
              sheet.width=p.width;sheet.height=p.height;
              needsStorage=true;
              sheetKey=key;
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
          if(threadLocation!=null){
            const bass=Math.min(1,Math.max(0,a.bass||0));
            const attack=Math.max(0,bass-ink[1]);
            pulse=Math.max(attack,pulse*Math.exp(-dt/.16));
            threadTime+=(a.dt??1/60)*(.95+1.4*bass+.8*ink[2]+3.5*pulse);
            gl.uniform1f(threadLocation,threadTime);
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
            if(canvas.style.filter!==filter)canvas.style.filter=filter;
          }
        }
        if(audio && a.spectrum.length){
          if(bins!==a.spectrum.length){
            bins=a.spectrum.length;gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,bins,1,0,gl.RED,gl.FLOAT,null);
          }
          gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,bins,1,gl.RED,gl.FLOAT,a.spectrum);
        }
        if(uploadWave||uploadPulse){
          const stereo=a.stereo;
          const split=stereo?.available&&stereo.left?.waveform?.length&&stereo.right?.waveform?.length;
          pulseClock+=48*Math.min(.1,Math.max(0,a.analysisDt??a.dt??1/60));
          const steps=Math.floor(pulseClock);
          pulseClock-=steps;
          if(uploadPulse)gl.uniform1f(pulseFraction,pulseClock);
          for(let channel=0;channel<2;channel++){
            const samples=split?(channel?stereo.right:stereo.left).waveform:a.waveform;
            const offset=Math.max(0,(samples?.length||0)-512);
            let power=0;
            for(let i=0;i<512;i++){
              const value=samples?.[offset+i]||0;
              power+=value*value;
              if(uploadWave)waveRow[i]=Math.round(128+127*Math.max(-1,Math.min(1,value)));
            }
            if(uploadWave)uploadWave(channel,waveRow);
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
          while(elapsed>=1){
            elapsed--;
            head=(head+1)%128;
            for(let i=0;i<256;i++){
              const bin=Math.floor((.006+.96*(i/255)**2)*a.spectrum.length);
              historyRow[i]=Math.round(255*Math.min(1,Math.max(0,a.spectrum[bin]||0)));
            }
            uploadHistory(head,historyRow);
          }
          gl.uniform1f(historyHead,(head+.5)/128);
        }
        if(stereoTexture){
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
          const height = Math.ceil(h * .8);
          gl.activeTexture(gl.TEXTURE2);
          if (sceneWidth !== w || sceneHeight !== height) {
            gl.bindTexture(gl.TEXTURE_2D,sceneTexture);
            gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
            gl.bindFramebuffer(gl.FRAMEBUFFER,sceneFramebuffer);
            gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,sceneTexture,0);
            sceneReady = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
            sceneWidth = w;
            sceneHeight = height;
          }
          if (sceneReady) {
            gl.bindTexture(gl.TEXTURE_2D,null);
            gl.bindFramebuffer(gl.FRAMEBUFFER,sceneFramebuffer);
            gl.viewport(0,0,w,height);
            gl.uniform1f(scenePass,1);
            gl.drawArrays(gl.TRIANGLES,0,3);
          }
          gl.bindFramebuffer(gl.FRAMEBUFFER,null);
          gl.bindTexture(gl.TEXTURE_2D,sceneTexture);
          gl.activeTexture(gl.TEXTURE0);
          gl.viewport(0,0,w,h);
          gl.uniform1f(scenePass,sceneReady ? 2 : 0);
        }
        if(optics&&a.drawFinishedShader){
          a.drawFinishedShader(surface,w,h,a,optics);
          gl.useProgram(program);
        }else gl.drawArrays(gl.TRIANGLES,0,3);
        if(a.directWebGL)a.presentWebGL(canvas);
        else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
      }};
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
  return {template,isShader,compile,parameters,controls};
})();
