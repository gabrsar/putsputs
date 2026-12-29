(() => {
  'use strict';
  const containerId = 'GTM-PJ3JHMZ6';
  const local = location.hostname === 'localhost';
  const production = ['https://putsputs.com', 'https://www.putsputs.com'].includes(location.origin);
  if (!production && !local) return;

  const key = 'putsputs-analytics';
  const notice = document.getElementById('analytics-notice');
  const settings = document.getElementById('analytics-settings');
  const cookie = document.getElementById('analytics-cookie');
  let cookieTimer;
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  let loaded = false;

  const feedback = document.getElementById('visual-feedback');
  let offered=false;
  const destination = 'G-CX70ZVEJPF';
  function gtag() { window.dataLayer.push(arguments); }
  function applyAnalytics(value) {
    if (!production) return;
    window.putsErrors?.consent(value==='yes');
    window['ga-disable-' + destination] = value === 'no';
    if (value === 'no') {
      window.putsMetrics = undefined;
      reprise=undefined;
      seenReprise=false;
      if(loaded)gtag('consent','update',{analytics_storage:'denied'});
      if(feedback)feedback.hidden=true;
      requested=startedAt=undefined;
      exposure=lastSelection=audioRun=undefined;
      nextOrigin='initial';
      source='unknown';
      visual='custom';
      active=signal=signalClock=quietClock=0;
      live=ready=false;
      for (const item of (document.cookie || '').split(';')) {
        const name = item.trim().split('=')[0];
        if (!/^_ga(?:_CX70ZVEJPF)?$/.test(name)) continue;
        for (const domain of ['', '; Domain=putsputs.com']) {
          document.cookie = name + '=; Max-Age=0; Path=/' + domain;
        }
      }
      return;
    }
    window.dataLayer = window.dataLayer || [];
    gtag('consent', loaded ? 'update' : 'default', {
      analytics_storage: value === 'yes' ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    if (loaded) {
      window.putsMetrics = metrics;
      return;
    }
    // Preserve organic attribution without search terms, paths or private hosts.
    let referrer='';
    try{
      const url=new URL(document.referrer);
      if(url.protocol==='https:' && /^(?:www\.)?(?:google\.(?:com|com\.br|co\.uk|es|de|fr|pt|it|ca|co\.jp|co\.in|com\.au)|bing\.com|duckduckgo\.com|search\.yahoo\.com|search\.brave\.com)$/.test(url.hostname)){
        referrer='https://'+url.hostname+'/';
      }
    }catch{}
    gtag('set', {page_location:location.origin+'/',page_title:'PutsPuts',page_referrer:referrer,allow_google_signals:false});
    window.putsMetrics = metrics;
    loaded = true;
    window.dataLayer.push({'gtm.start': Date.now(), event: 'gtm.js'});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id=' + containerId;
    document.head.append(script);
  }

  // Only fixed categories and public preset paths cross this boundary.
  const entry = /[?&]lab=/.test(location.search) ? 'lab' : /[?&]preset=/.test(location.search) ? 'preset' : 'home';
  const errors = new Map();
  let requested,startedAt;
  let errorCount=0, visual='custom', exposure, ready=false, live=false;
  let source='unknown', signal=0, active=0;
  function preset(value) {
    if(value==='file:visual.js')return 'visual';
    const match=/^file:presets\/([a-z0-9-]+)\.(?:js|frag)$/.exec(value);
    return match ? match[1] : /^lab-/.test(value) ? 'lab' : 'custom';
  }
  const build=document.currentScript?.src?.match(/[?&]v=([a-f0-9]{12})/)?.[1] || 'dev';
  let appBuild;
  document.addEventListener('DOMContentLoaded',()=>{
    appBuild=document.querySelector('script[src^="app.js?"]')?.src?.match(/[?&]v=([a-f0-9]{12})/)?.[1];
  });
  function emit(name,fields={}) {
    if (!production || !loaded || choice==='no') return;
    try {
      gtag('event',name,{send_to:destination,visual_id:visual,build_id:appBuild||build,
        in_tutorial:window.PutsOnboarding?.active?1:0,measurement_mode:choice==='yes'?'cookies':'cookieless',...fields});
    } catch {} // A blocked tag must never interrupt playback.
  }
  function failure(code,value,error,recovery) {
    if (!/^(script|promise|context_lost|visual_load|shader_compile|draw|radio|example|local_read|storage|capture_stalled)$/.test(code)) return;
    const id=value===undefined?visual:preset(value);
    const key=id+'/'+code, now=Date.now();
    if(errorCount>=10 || now-errors.get(key)<60000)return;
    errors.set(key,now);
    errorCount++;
    emit('app_error',{visual_id:id,error_code:code});
    const failedSource=({radio:'radio',local_read:'local',example:'example'})[code]??source;
    if(choice==='yes')window.putsErrors?.capture(code,id,failedSource,appBuild||build,error,recovery);
  }
  const categories={
    tutorial_step:['welcome','listening','visual','music'],
    tutorial_skip:['welcome','listening','visual','music','done'],
    visual_share:['shared','cancelled','copied','manual'],
    capture_result:['connected','unsupported','blocked','no_audio','cancel_or_denied','failed','ended','opened'],
    mix_change:['changed'],editor_apply:['requested'],tutorial_complete:['done']
  };
  // Use a monotonic clock. The animation delta is deliberately capped and scaled.
  const seconds=ms=>Math.round(Math.max(0,ms))/1000;
  // Durations use monotonic counters for wall time, accepted signal and
  // observed silence. No timer or per-effect work per frame.
  const styles=['original','calm','vivid','night','prismatic'];
  const kinds=new Set(['mic','system','radio','example','local','ambient','none']);
  const checkpoint=120000;
  const durationBand=ms=>ms<10000?'a_under_10':ms<30000?'b_10_29':ms<60000?'c_30_59':
    ms<120000?'d_60_119':ms<300000?'e_120_299':ms<600000?'f_300_599':'g_600_plus';
  const stamp=now=>({time:now,signal:signalClock,quiet:quietClock});
  const elapsed=(since,now)=>({duration_seconds:seconds(now-since.time),signal_seconds:seconds(signalClock-since.signal),
    quiet_seconds:seconds(quietClock-since.quiet)});
  const slot=value=>typeof value==='string'&&/^[a-zA-Z][a-zA-Z0-9_.]{0,63}$/.test(value)?value:'default';
  let audioRun,signalClock=0,quietClock=0;
  function finishRun(run,now,reason){
    if(!run||now<=run.time)return;
    emit('usage_end',{...run.fields,...elapsed(run,now),duration_band:durationBand(now-run.time),
      end_reason:reason,in_tutorial:0});
  }
  function updateAudio(now,kind,start){
    if(audioRun?.kind===kind&&audioRun.start===start)return;
    finishRun(audioRun,now,kind==='none'?'disconnect':'source');
    // One continuous source can span many visuals. Only slices belong to a
    // visual, so never assign the entire source run to the final shader.
    audioRun={...stamp(now),kind,start,fields:{use_kind:'audio',visual_id:'all',audio_kind:kind,audio_start_kind:start}};
  }
  function flushEffect(detail,id,state,now,reason){
    if(now>state.since.time)emit('effect_slice',{...detail.context,effect_id:id,effect_state:state.on?'on':'off',use_origin:state.origin,
      ...elapsed(state.since,now),end_reason:reason});
    state.since=stamp(now);
  }
  function flushContext(detail,now,reason){
    if(now>detail.since.time)emit('usage_slice',{...detail.context,...elapsed(detail.since,now),end_reason:reason});
    detail.since=stamp(now);
    for(const [id,state] of detail.effects)flushEffect(detail,id,state,now,reason);
  }
  function closeDetail(e,now,reason){
    const d=e.detail;
    if(d){
      flushContext(d,now,reason);
      for(const run of d.runs.values())finishRun(run,now,reason);
    }
    if(reason!=='visual'){
      finishRun(audioRun,now,reason);
      audioRun=undefined;
    }
  }
  function measure(e,now,look,kind,start){
    if(e.tutorial)return;
    if(!kinds.has(kind))kind='none';
    if(kind==='none')start='none';
    else if(!['auto','restore'].includes(start))start='manual';
    if(visual==='custom'||visual==='lab')look=undefined;
    let d=e.detail;
    if(d&&d.look===look&&audioRun?.kind===kind&&audioRun.start===start){
      if(now-d.since.time>=checkpoint)flushContext(d,now,'checkpoint');
      return;
    }
    updateAudio(now,kind,start);
    const model=slot(look?.model),variant=slot(look?.variant),style=styles[look?.style]||'original';
    const previous=d?.context;
    const reason=!d?'initial':variant!==previous.variant_id?'variant':model!==previous.model_id?'model':
      style!==previous.style_id?'style':kind!==previous.audio_kind||start!==previous.audio_start_kind?'source':'';
    if(!d)d=e.detail={since:stamp(now),effects:new Map(),runs:new Map()};
    else if(reason)flushContext(d,now,reason);
    const initial=look?.random?'random':e.origin;
    const origin=previous?(reason==='variant'?(look?.automatic?'auto':'manual'):previous.variant_origin):initial;
    const base={selection_kind:e.origin,in_tutorial:0};
    d.context={...base,model_id:model,variant_id:variant,variant_origin:origin,style_id:style,
      audio_kind:kind,audio_start_kind:start};
    const keep=new Set();
    function run(key,type,id,method){
      keep.add(key);
      const old=d.runs.get(key);
      if(old?.id===id)return;
      finishRun(old,now,'change');
      d.runs.set(key,{...stamp(now),id,fields:{...base,use_kind:type,[type+'_id']:id,use_origin:method}});
    }
    if(variant!=='default')run('variant','variant',variant,origin);
    if(model!=='default')run('model','model',model,previous?'manual':initial);
    if(look)run('style','style',style,previous?'manual':e.origin);
    for(const [key,value] of Object.entries(look?.choices||{})){
      run('choice:'+key,'choice',slot(value),previous?'manual':initial);
    }
    const effects=look?.effects||{};
    for(const [id,state] of d.effects){
      if(Object.hasOwn(effects,id)&&effects[id]===state.on)continue;
      if(!reason)flushEffect(d,id,state,now,'toggle');
      d.effects.delete(id);
    }
    for(const [id,on] of Object.entries(effects)){
      if(slot(id)!==id||typeof on!=='boolean')continue;
      if(!d.effects.has(id)){
        const origin=previous?(look.manual===id?'manual':'indirect'):
          look.random?'random':e.origin==='link'?'link':e.origin==='resume'?'resume':'initial';
        d.effects.set(id,{on,since:stamp(now),origin});
      }
      if(on)run('effect:'+id,'effect',id,d.effects.get(id).origin);
    }
    for(const [key,old] of d.runs){
      if(keep.has(key))continue;
      finishRun(old,now,old.fields.use_kind==='effect'&&Object.hasOwn(effects,old.id)?'disabled':'unavailable');
      d.runs.delete(key);
    }
    d.look=look;
  }
  function endExposure(now=performance.now(),reason='stopped') {
    if(!exposure)return;
    const {start,activeMs,origin,tutorial}=exposure;
    closeDetail(exposure,now,reason);
    exposure=undefined;
    emit('visual_end',{visible_seconds:seconds(now-start),active_seconds:seconds(activeMs),
      selection_kind:origin,in_tutorial:tutorial,duration_band:durationBand(now-start),end_reason:reason});
  }
  // Only a presented, unmodified copy may open a visit. Previews, editor
  // copies and the outgoing renderer during a crossfade are not new visits.
  const repriseValue='file:presets/reprise.js';
  let reprise,seenReprise=false,focused=true;
  function endReprise(reason){
    if(!reprise)return;
    reprise.end(reason);
    reprise=undefined;
  }
  if(production)window.PutsRepriseAnalytics={
    create(){
      let disposed=false;
      return {
        frame(v,a){if(!disposed&&reprise)try{reprise.frame(v,a);}catch{}},
        action(id,v){if(!disposed&&reprise)try{reprise.action(id,v);}catch{}},
        dispose(){disposed=true;}
      };
    },
    controls(hidden){reprise?.use('controls',hidden?'hide':'show');}
  };
  const chapters={0:'spectrum',1:'attacks',3:'stereo',4:'tempo'};
  const eqCenters=[32,64,125,250,500,1000,2000,4000,8000,16000];
  const toggles=['echo','lowpass','muffle','phone'];
  const measures=['rms','peak','crest','centroid','rolloff','bass','mid','treble','attacks','interval','correlation','side','mono'];
  const regions=['bass','mid','treble','kick','snare','voice','brightness'];
  const lanes=['left','side','right','mono'];
  const concepts=new Set(('help left right pitchPower ring rate attack rhythm tempo confidence median perSecond ms seconds hz '+
    'octaves linear threeA spectrum bass mid treble brightness kick snare voice pitch harmonics solo band balance stereo '+
    'fft sum mono side mean correlation phase rms power peak crest dbfs db centroid rolloff khz nyquist bits float bitrate '+
    'format cancel eq io room history').split(' '));
  const regionOf=probe=>probe?.lo>0&&probe.hi>=probe.lo?
    regions[probe.lo*probe.hi<250**2?0:probe.lo*probe.hi<2048**2?1:2]:'other';

  function openReprise(origin){
    const visited=new Set(),features=new Set(),issues=new Map();
    let last,chapter,chapterStart=0,activeMs=0,frames=0,adapted=0,manual=0;
    let voluntary=false,term,hover,hoverAt,lane,probe,pending;
    let effect=false,compared=false,fault;
    const send=(event,fields)=>emit('reprise_'+event,{visual_id:'reprise',chapter_id:chapter||'loading',...fields});
    const available=()=>!document.hidden&&focused&&!library?.open&&!window.PutsOnboarding?.active;
    const closeChapter=()=>{if(chapter)send('chapter_end',{active_seconds:seconds(activeMs-chapterStart)});};
    const flush=()=>{
      if(!pending)return;
      send('action',pending.fields);
      pending=undefined;
    };
    function use(feature,result,kind='manual',continuous=false){
      if(!available()||!result)return;
      const now=performance.now();
      if(pending){
        if(continuous&&pending.fields.feature_id===feature&&now-pending.at<400){
          pending.fields.result=result;
          pending.at=now;
          return;
        }
        flush();
      }
      const fields={feature_id:feature,result,action_kind:kind,first_use:features.has(feature)?0:1};
      if(!features.size)fields.wait_ms=Math.round(activeMs);
      features.add(feature);
      if(continuous)pending={fields,at:now};
      else send('action',fields);
    }
    function issue(code){
      const now=performance.now();
      if(!available()||now-issues.get(code)<60000)return;
      issues.set(code,now);
      send('error',{error_code:code});
    }
    function action(id,v){
      if(!available()||typeof id!=='string')return;
      if(/^error:(analysis|pcm|playback|ineffective)$/.test(id))return issue(id.slice(6));
      if(id.startsWith('term:')){
        const concept=id.slice(5);
        if(concepts.has(concept)&&concept!==term)use('term',term=concept);
        return;
      }
      const fx=v.fx||{};
      if(/^(chapter[0134]|intro|skipIntro|stats|studio|info|explain|guide[0-3]|listenMono|listenStereo|escape)$/.test(id))voluntary=true;
      if(/^chapter[0134]$/.test(id))return use('chapter',chapters[+id.at(-1)]);
      if(/^guide[0-3]$/.test(id))return use('region',regions[+id.at(-1)+3]);
      if(/^stat([0-9]|1[0-2])$/.test(id))return use('metric',measures[+id.slice(4)]);
      if(/^window(5|30|Total)$/.test(id))
        return use('window',id.slice(6).toLowerCase());
      if(/^axis[0-2]$/.test(id)||id==='scaleExample'||id==='compareAxis')
        return use(id.startsWith('axis')?'scale':'scale_demo',['octaves','linear','bass'][Number(v.axis)]);
      if(/^floor[01]$/.test(id))return use('contrast',v.floor===48?'contrast':'detail');
      if(/^lane[01][0-3]$/.test(id)||id==='listenMono'||id==='listenStereo'){
        const selectedLane=v.hoverLane||v.monitor;
        lane=null;
        if(!selectedLane&&!v.pendingStereo&&id.startsWith('lane1')&&v.stereoPoint)
          return use('stereo_probe',lanes[+id.at(-1)],'manual',true);
        return use('stereo',v.pendingStereo?'request':lanes.includes(selectedLane)?selectedLane:'restore');
      }
      if(toggles.includes(id)){
        if(v.failed)return issue('ineffective');
        if(fx[id])effect=true;
        return use(id,fx[id]?'on':'off');
      }
      if(/^eq[0-9]$/.test(id)||/^(room|rate|bits)[0-4]$/.test(id)){
        const index=+id.at(-1);
        const result=id.startsWith('eq')?fx.eq?.[index]>0?'boost':fx.eq?.[index]<0?'cut':'flat':
          id.startsWith('room')?['dry','room','arena','stadium'][index]:
          id.startsWith('rate')?[0,8000,12000,16000,24000].includes(fx.rate)?String(fx.rate||'player'):null:
          [0,8,12,16,24].includes(fx.bits)?String(fx.bits||'float'):null;
        if(!result||v.failed)return issue('ineffective');
        if(!['flat','dry','player','float'].includes(result))effect=true;
        const feature=id.startsWith('eq')?'eq_'+eqCenters[index]:id.slice(0,-1);
        return use(feature,result,'manual',id.startsWith('eq'));
      }
      switch(id){
        case 'intro':return use('intro','open');
        case 'skipIntro':return use('intro','skip');
        case 'help':return use('help',v.help?'open':'close');
        case 'stats':case 'studio':case 'info':return use(id,v.page===id?'open':'close');
        case 'explain':return use('explain',measures[Number(v.stat)]);
        case 'nextStats':return use('metric_page',v.stat?'next':'previous');
        case 'probe':case 'summaryProbe':return use('probe',regionOf(v.probe),'manual',true);
        case 'releaseProbe':return use('probe','release');
        case 'zoom':return use('zoom',v.zoom?'focus':'context');
        case 'isolate':return use('isolate',fx.band?'isolate':'restore');
        case 'bypass':
          if(!fx.room&&!fx.bits&&!fx.rate&&!fx.eq?.some(Boolean)&&!fx.band&&!toggles.some(key=>fx[key]))issue('ineffective');
          else if(effect&&fx.bypass)compared=true;
          return use('bypass',fx.bypass?'original':'apply');
        case 'reset':case 'restore':return use('effects','reset');
        case 'listen':case 'playExample':return use('example','play');
        case 'unmute':return use('sound','unmute');
        case 'escape':return use('escape','dismiss');
      }
    }
    function frame(v,a){
      if(!available()){last=undefined;return;}
      const now=performance.now(),dt=now-last;
      last=now;
      if(dt>0&&dt<=1000&&!a.pausedRedraw&&!a.qualitySuspended&&!window.avsPlayer?.visualPaused){
        activeMs+=dt;
        frames++;
        if(a.qualityReason==='manual')manual++;
        else if(a.renderScale<.9)adapted++;
      }
      if(pending&&now-pending.at>=400)flush();
      const doc=v.doc;
      const next=v.page==='anatomy'?chapters[Number(doc?.scene)]:['intro','stats','studio','info'].includes(v.page)?v.page:null;
      const kind=voluntary?'manual':'automatic';
      if(next!==chapter){
        flush();
        closeChapter();
        chapter=next;
        chapterStart=activeMs;
        if(chapter){
          send('chapter',{result:visited.has(chapter)?'revisit':'first',action_kind:kind});
          visited.add(chapter);
        }
      }
      voluntary=false;
      const failure=v.failed?'conversion':
        (v.page==='studio'||v.page==='info')&&!v.url&&!window.avsPlayer?.canAudition?'unavailable':null;
      if(failure&&failure!==fault)issue(failure);
      fault=failure;
      const concept=v.guide?.box?.id;
      if(concept!==term){
        term=concept;
        if(concepts.has(term))use('term',term,v.guide.pin?'manual':'hover');
      }
      // Crossing the graph is not exploration. Keep only a sustained dwell
      // in one broad region or channel, never coordinates or measurements.
      const band=v.probe&&!v.probe.locked?regionOf(v.probe):null;
      const channel=lanes.includes(v.hoverLane)?v.hoverLane:null;
      const target=channel||band;
      if(target!==hover){hover=target;hoverAt=now;}
      if(!channel&&lane){
        if(lane.audible)use('stereo',lanes.includes(v.monitor)?v.monitor:'restore','hover');
        lane=null;
      }
      if(!band)probe=null;
      if(target&&now-hoverAt>=500){
        if(channel&&channel!==lane?.name){
          const audible=!!window.avsPlayer?.canAudition&&!window.avsPlayer?.isMuted;
          lane={name:channel,audible};
          use(audible?'stereo':'stereo_probe',channel,'hover');
        }
        else if(band&&band!==probe)use('probe',probe=band,'hover');
      }
    }
    function suspend(){
      flush();
      last=hover=undefined;
    }
    function end(result){
      suspend();closeChapter();
      send('end',{result,active_seconds:seconds(activeMs),
        fps_band:activeMs<2000?'short':frames*1000<30*activeMs?'low':frames*1000<55*activeMs?'medium':'high',
        quality_band:manual>frames/2?'manual':adapted>frames/2?'reduced':adapted?'mixed':'stable',
        effect_use:compared?'compared':effect?'tried':'none'});
    }
    send('open',{selection_kind:origin,result:seenReprise?'return':'first'});
    seenReprise=true;
    return {action,frame,use,suspend,end};
  }

  let nextOrigin='initial';
  let lastSelection;
  const metrics={
    event(name,result) {
      if(Object.hasOwn(categories,name)&&categories[name].includes(result))emit(name,{result});
    },
    failure,
    stopped(){endReprise('stopped');endExposure();},
    select(value,origin) {
      if(value===lastSelection && exposure?.value===value)return;
      window.putsErrors?.note('visual_selected');
      nextOrigin=['manual','sequence','auto','link'].includes(origin)?origin:ready?'other':'initial';
      if(lastSelection && value!==lastSelection)emit('visual_select',{visual_id:preset(value),selection_kind:nextOrigin});
      lastSelection=value;
    },
    share(value,result) {
      if(categories.visual_share.includes(result))emit('visual_share',{visual_id:preset(value),result});
    },
    radioFavorite(saved) {emit('radio_favorite_change',{audio_kind:'radio',result:saved?'added':'removed'});},
    favorite(value,saved) {emit('favorite_change',{visual_id:preset(value),result:saved?'added':'removed'});},
    request(kind) {
      if(!['mic','system','radio','example','local','ambient','auto'].includes(kind))return;
      window.putsErrors?.note('audio_requested');
      requested={kind,time:Date.now()};
      emit('audio_request',{audio_kind:kind,in_tutorial:window.PutsOnboarding?.active?1:0});
    },
    connected(kind) {
      window.putsErrors?.note('audio_connected');
      source=['mic','system','radio','example','local','ambient','auto'].includes(kind)?kind:'unknown';
      startedAt=requested?.kind===kind ? requested.time : undefined;
      requested=undefined;
      signal=0;
      live=false;
    },
    paused(kind,start){
      if(document.hidden||!exposure||window.putsMetrics!==metrics)return;
      const now=performance.now();
      if(!exposure.tutorial&&!library?.open)quietClock+=now-exposure.last;
      exposure.last=now;
      exposure.lastAudible=false;
      signal=0;
      measure(exposure,now,exposure.detail?.look,kind,start);
    },
    frame(value,audible,width,completed,look,kind=source==='auto'?'example':source,start=source==='auto'?'auto':'manual') {
      if(document.hidden || window.putsMetrics!==metrics)return;
      const now=performance.now(),tutorial=window.PutsOnboarding?.active?1:0;
      if(kinds.has(kind)&&kind!=='none'&&source!==kind&&!(source==='auto'&&kind==='example')){
        source=kind;
        signal=0;live=false;startedAt=undefined;
      }
      if(!exposure || value!==exposure.value || tutorial!==exposure.tutorial){
        const continuing=exposure?.value===value;
        if(value!==repriseValue||tutorial)endReprise('switch');
        endExposure(now,exposure?.tutorial!==tutorial?'tutorial':'visual');
        if(feedback)feedback.hidden=true;
        const origin=continuing?'resume':value===lastSelection?nextOrigin:ready?'other':'initial';
        exposure={value,start:now,last:now,activeMs:0,origin,tutorial,frames:0,elapsed:0};
        lastSelection=value;
        visual=preset(value);
        if(!ready){ready=true;emit('app_ready',{entry_kind:entry});}
        emit('visual_ready',{selection_kind:origin});
        if(value===repriseValue&&!tutorial&&!reprise)reprise=openReprise(origin);
        nextOrigin='resume';
      }
      const e=exposure;
      const ms=now-e.last;
      e.last=now;
      // A suspended render loop is not evidence of continuous audio or FPS.
      const excluded=tutorial || library?.open || ms>1000;
      // The elapsed frame belongs to the previous connection. A new
      // source's first loud sample cannot make 'none' audible retroactively.
      const changed=audioRun&&kinds.has(kind)&&kind!==audioRun.kind;
      const heard=changed?e.lastAudible:audible;
      e.lastAudible=audible;
      if(!excluded){
        if(heard){e.activeMs+=ms;signalClock+=ms;}
        else quietClock+=ms;
      }
      measure(e,now,look,kind,start);
      if(excluded){signal=0;return;}
      if(e.elapsed<10000){
        e.elapsed+=ms;
        if(completed===undefined || e.completed!==completed)e.frames++;
        e.completed=completed;
        if(e.elapsed>=10000)emit('visual_performance',{fps_band:e.frames<300?'low':e.frames<550?'medium':'high',
          width_band:width>=3800?'4k':width>=2500?'qhd':'standard'});
      }
      if(!audible){signal=0;return;}
      let increment=ms;
      if(!live){
        signal+=ms;
        if(signal<2000)return;
        increment=signal;
        live=true;
        const fields={audio_kind:source};
        if(startedAt!==undefined)fields.wait_ms=Math.max(0,Date.now()-startedAt);
        emit('audio_live',fields);
      }
      const previous=active;
      active+=increment;
      if(previous<30000 && active>=30000)emit('experience_active',{seconds:30,audio_kind:source});
      if(previous<120000 && active>=120000)emit('experience_active',{seconds:120,audio_kind:source});
    }
  };
  const library=document.getElementById('library-dialog');
  document.getElementById('library-toggle')?.addEventListener('click',()=>{
    if(!window.putsMetrics)return;
    emit('library_open');
    if(!feedback || offered || active<30000 || !exposure || performance.now()-exposure.start<10000 || document.fullscreenElement)return;
    offered=true;
    feedback.hidden=false;
    const shownVisual=visual;
    emit('feedback_shown');
    feedback.onclick=e=>{
      if(feedback.hidden || !['yes','no'].includes(e.target.value))return;
      feedback.hidden=true;
      emit('feedback_answer',{visual_id:shownVisual,result:e.target.value});
    };
    library.addEventListener('close',()=>{feedback.hidden=true;},{once:true});
  });
  window.addEventListener?.('error',e=>window.putsMetrics?.failure('script',undefined,e.error));
  window.addEventListener?.('unhandledrejection',e=>window.putsMetrics?.failure('promise',undefined,e.reason));
  document.addEventListener('webglcontextlost',()=>window.putsMetrics?.failure('context_lost'),true);
  document.addEventListener('puts-source-panel',e=>{if(e.detail.open)emit('audio_picker_open');});
  document.addEventListener('fullscreenchange',()=>emit('fullscreen_change',{result:document.fullscreenElement?'enter':'exit'}));
  document.addEventListener('puts-mix-changed',()=>emit('mix_change'));
  // Mobile browsers can discard a hidden document without firing pagehide.
  const suspend=(reason='hidden')=>{signal=0;reprise?.suspend();endExposure(performance.now(),reason);};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
  window.addEventListener?.('blur',()=>{focused=false;reprise?.suspend();});
  window.addEventListener?.('focus',()=>{focused=true;});
  window.addEventListener?.('pagehide',()=>{endReprise('pagehide');suspend('pagehide');});

  function offerChoice() {
    settings.hidden = false;
    notice.hidden = choice === 'yes' || choice === 'no';
  }

  settings.onclick = () => {
    document.getElementById('about-dialog').close();
    notice.hidden = false;
    notice.querySelector('button').focus();
  };
  for (const button of notice.querySelectorAll('.analytics-actions button')) {
    button.onclick = () => {
      choice = button.value;
      try { localStorage.setItem(key, choice); } catch {}
      notice.hidden = true;
      if (choice === 'yes') {
        cookie.hidden = false;
        clearTimeout(cookieTimer);
        cookieTimer = setTimeout(() => { cookie.hidden = true; }, 1550);
      }
      applyAnalytics(choice);
    };
  }
  window.addEventListener?.('storage', event => {
    if (event.key !== key) return;
    choice = event.newValue;
    applyAnalytics(choice);
    offerChoice();
  });
  applyAnalytics(choice);
  if (window.PutsOnboarding?.active) {
    emit('tutorial_begin');
    document.addEventListener('puts-intro-finished', () => {
      const ending = window.PutsOnboarding.notice;
      if (ending) ending.finished.then(offerChoice, offerChoice);
      else offerChoice();
    }, {once: true});
  } else {
    offerChoice();
  }
})();
