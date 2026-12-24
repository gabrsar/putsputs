// The browser DSN is public. Never put a Sentry auth token here.
(() => {
  const dsn='https://191f6f2b71c15bedcad1ca837be85b2a@o4512651570642944.ingest.us.sentry.io/4512651578966016';
  const environment=location.hostname==='localhost'?'development':'production';
  let enabled=false, loading, epoch=0;
  const actions=[];
  const allowedActions=new Set(['visual_selected','visual_presented','model_changed','style_changed',
    'transition_started','audio_requested','audio_connected','fullscreen_enter','fullscreen_exit',
    'quality_auto','quality_ultra','quality_detail','quality_balanced','quality_performance','context_restored']);
  function note(message){
    if(!enabled || !allowedActions.has(message))return;
    if(actions.length===12)actions.shift();
    actions.push({timestamp:Math.floor(Date.now()/1000),category:'player',message});
  }
  const quality=()=>['auto','ultra','balanced','performance','detail'].includes(document.getElementById('render-quality')?.value)
    ?document.getElementById('render-quality').value:'unknown';
  const fullscreen=()=>!!document.fullscreenElement||!!document.getElementById('visual-screen')?.classList.contains('immersive');
  document.addEventListener('avs-preset-presented',()=>note('visual_presented'));
  document.addEventListener('avs-preset-model-change',()=>note('model_changed'));
  document.addEventListener('webglcontextrestored',()=>note('context_restored'),true);
  document.getElementById('quick-variation')?.addEventListener('click',()=>note('style_changed'));
  document.getElementById('render-quality')?.addEventListener('change',()=>note('quality_'+quality()));
  const number=(value,max,step=1)=>Number.isFinite(value)&&value>=0&&value<=max
    ?Number((Math.round(value/step)*step).toFixed(2)):undefined;
  function snapshot(visual){
    try{
      const shader=state.stageShader??state.geometry;
      const gl=state.linked?.gl??state.gl;
      const scale=renderMode.nativeShader?a.shaderScale:a.pixelDensity;
      const pixels=sketch.width*sketch.height*scale*scale;
      const current=drawCode?.usagePreset==='file:visual.js'?'visual':
        drawCode?.usagePreset?.match(/^file:presets\/([a-z0-9-]+)\.(?:frag|js)$/)?.[1];
      const texture=shader?.textureLimit??(gl&&!gl.isContextLost?.()?gl.getParameter?.(gl.MAX_TEXTURE_SIZE):undefined);
      return {
        renderer:shader?.offscreen?'webgl_worker':renderMode.milkdrop?'milkdrop':
          renderMode.usesWebGL?'webgl':'canvas',
        texture_limit:!texture?'unknown':texture>=16384?'16k+':texture>=8192?'8k':'4k_or_less',
        gpu_ms:number(a.gpuFrameMs,1000,2),cpu_ms:number(a.renderFrameMs,1000,2),
        fps:number(a.workerFps??a.fps,500,2),scale:number(scale,8,.05),tier:number(a.shaderTier,3),
        render_size:!Number.isFinite(pixels)?'unknown':pixels<1.4e6?'720p_or_less':pixels<3e6?'1080p':pixels<6e6?'1440p':pixels<10e6?'4k':'above_4k',
        quality:quality(),fullscreen:fullscreen(),transition:!!window.visualTransition?.active,
        model_transition:!!PresetSettings.switchingModel,model:current?number(PresetSettings.model,2147483647):undefined,
        model_name:current?PresetSettings.diagnosticModel:undefined,
        variant:current?['original','calm','vivid','night','prismatic'][PresetSettings.styleIndex]:undefined,
        displayed_visual:current??'custom',scope:current===visual?'current_stage':'previous_or_custom_stage'
      };
    }catch{return {renderer:'unknown'};}
  }
  // Only return fixed phrases and a bounded line number, never driver text or shader tokens.
  function classify(code,error){
    const text=typeof error?.message==='string'?error.message.slice(0,2048):'';
    const rules=[
      [/Frame unavailable/,'frame_unavailable'],
      [/context.*lost|contexto.*perdido/i,'context_lost'],
      [/WebGL 2 indisponível|WebGL unavailable/i,'webgl_unavailable'],
      [/out of memory|allocation failed/i,'out_of_memory'],
      [/undeclared identifier/i,'undeclared_identifier'],
      [/syntax error|unexpected token/i,'syntax_error'],
      [/cannot convert|type mismatch|dimension mismatch/i,'type_mismatch'],
      [/no matching overloaded function/i,'no_matching_overload'],
      [/too many uniforms|too many varyings|exceeds.*limit/i,'resource_limit'],
      [/link failed|linking failed|programa WebGL/i,'link_failed'],
      [/cannot read properties of (?:null|undefined)/i,'missing_object'],
      [/is not a function/i,'invalid_function'],
      [/failed to fetch|networkerror/i,'network_failure'],
      [/maximum call stack/i,'stack_overflow']
    ];
    const reason=rules.find(([pattern])=>pattern.test(text))?.[1]??
      (['NotAllowedError','NotSupportedError','QuotaExceededError','AbortError','SecurityError','InvalidStateError'].includes(error?.name)?error.name:'unspecified');
    const line=code==='shader_compile'?text.match(/(?:^|\n)\s*(?:ERROR:\s*)?\d{1,4}:(\d{1,6}):/i)?.[1]:undefined;
    return {reason,glsl_line:line?Number(line):undefined};
  }
  const safeFrame=frame=>{
    try {
      const url=new URL(frame.filename);
      if(url.origin!==location.origin || !/^\/(?:presets\/)?[\w-]+\.js$/.test(url.pathname))return [];
      if(!Array.from(document.scripts).some(script=>script.src&&new URL(script.src).pathname===url.pathname))return [];
      return [{filename:url.origin+url.pathname,lineno:number(frame.lineno,1e7),colno:number(frame.colno,1e7),
        function:/^[\w.$ ]{1,80}$/.test(frame.function)?frame.function:'?',in_app:true}];
    } catch {return [];}
  };
  function load(){
    return loading??=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='vendor/sentry-browser-11.29.0.min.js';
      script.onerror=reject;
      script.onload=()=>{
        try{
          const sdk=window.Sentry;
          sdk.init({
            dsn,environment,defaultIntegrations:false,sendDefaultPii:false,
            sendClientReports:false,enableLogs:false,maxBreadcrumbs:0,
            transportOptions:{fetchOptions:{referrerPolicy:'no-referrer',credentials:'omit'}},
            beforeSend(event){
              if(!enabled || event.extra?.epoch!==epoch)return null;
              const exception=event.exception?.values?.[0];
              if(!exception)return null;
              const frames=(exception.stacktrace?.frames||[]).slice(-20).flatMap(safeFrame);
              const {error_code,visual_id,audio_kind}=event.tags;
              const {stage,diagnosis,recovery,history}=event.extra;
              const {reason,glsl_line}=diagnosis;
              const detail=reason==='unspecified'?'':' · '+reason;
              const level=recovery==='stopped'?'fatal':recovery==='fallback'?'warning':'error';
              const type=/^(Type|Range|Syntax|Reference|URI|Eval)?Error$/.test(exception.type)?exception.type:'Error';
              // Rebuild from allowed fields. No request URL, original message, user or console data.
              return {event_id:event.event_id,timestamp:event.timestamp,platform:'javascript',
                environment,release:'putsputs@'+event.extra.build,level,tags:{error_code,visual_id,audio_kind,reason,recovery,renderer:stage.renderer},
                contexts:{rendering:stage,diagnosis},breadcrumbs:history,
                fingerprint:['{{ default }}',error_code,visual_id,reason],
                exception:{values:[{type,value:'PutsPuts '+error_code+detail+(glsl_line?' · GLSL L'+glsl_line:''),stacktrace:{frames}}]}};
            }
          });
          resolve(sdk);
        }catch(error){reject(error);}
      };
      document.head.append(script);
    });
  }
  window.putsErrors={
    note,
    consent(accepted){
      if(enabled!==accepted)epoch++;
      enabled=accepted===true;
      if(!enabled)actions.length=0;
    },
    async capture(code,visual,source,build,error,outcome){
      if(!enabled || !/^(script|promise|context_lost|visual_load|shader_compile|draw|radio|example|local_read|storage|capture_stalled)$/.test(code))return;
      if(!/^[a-z0-9-]{1,80}$/.test(visual))visual='custom';
      if(!['custom','lab','visual'].includes(visual)){
        const options=document.getElementById('preset')?.options;
        if(!options||!Array.from(options).some(({value})=>value==='file:presets/'+visual+'.js'||value==='file:presets/'+visual+'.frag'))visual='custom';
      }
      if(!/^(mic|system|radio|example|local|ambient|auto)$/.test(source))source='unknown';
      if(!/^[a-f0-9]{12}$/.test(build))build='dev';
      const generation=epoch;
      try{
        const stage=snapshot(visual),diagnosis=classify(code,error);
        const recovery=['fallback','stopped','retrying'].includes(outcome)?outcome:'unknown';
        const history=actions.slice();
        const exception=error instanceof Error?error:new Error(code);
        const sdk=await load();
        if(!enabled || generation!==epoch)return;
        sdk.captureException(exception,{tags:{error_code:code,visual_id:visual,audio_kind:source},
          extra:{epoch:generation,build,stage,diagnosis,recovery,history}});
      }catch{} // A blocked SDK must not break rendering or cause recursive reports.
    }
  };
})();
