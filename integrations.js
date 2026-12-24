(() => {
  'use strict';
  const containerId = 'GTM-PJ3JHMZ6';
  const paypalUrl = 'https://www.paypal.com/donate/?hosted_button_id=VHL3RQRFTDFNJ';

  const donate = document.getElementById('donate');
  const local = location.hostname === 'localhost';
  if (/^https:\/\/(?:www\.)?paypal\.(?:com|me)\/[^\s]+$/i.test(paypalUrl)) {
    donate.href = paypalUrl;
    donate.hidden = true;
  } else if (local) {
    donate.setAttribute('aria-disabled', 'true');
    donate.hidden = true;
  }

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
      if(loaded)gtag('consent','update',{analytics_storage:'denied'});
      if(feedback)feedback.hidden=true;
      requested=startedAt=undefined;
      exposure=lastSelection=undefined;
      nextOrigin='initial';
      source='unknown';
      visual='custom';
      active=signal=0;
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
    document.getElementById('stats-donate')?.addEventListener('click',()=>emit('donation_click',{provider:'paypal'}));
    donate.addEventListener('click', () => emit('donation_click',{provider:'paypal'}));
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
  function endExposure(now=performance.now()) {
    if(!exposure)return;
    const {start,activeMs,origin,tutorial}=exposure;
    exposure=undefined;
    emit('visual_end',{visible_seconds:seconds(now-start),active_seconds:seconds(activeMs),
      selection_kind:origin,in_tutorial:tutorial});
  }
  let nextOrigin='initial';
  let lastSelection;
  const metrics={
    event(name,result) {
      if(Object.hasOwn(categories,name)&&categories[name].includes(result))emit(name,{result});
    },
    failure,
    stopped(){endExposure();},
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
    frame(value,audible,width,completed) {
      if(document.hidden || window.putsMetrics!==metrics)return;
      const now=performance.now(),tutorial=window.PutsOnboarding?.active?1:0;
      if(!exposure || value!==exposure.value || tutorial!==exposure.tutorial){
        const continuing=exposure?.value===value;
        endExposure(now);
        if(feedback)feedback.hidden=true;
        const origin=continuing?'resume':value===lastSelection?nextOrigin:ready?'other':'initial';
        exposure={value,start:now,last:now,activeMs:0,origin,tutorial,frames:0,elapsed:0};
        lastSelection=value;
        visual=preset(value);
        if(!ready){ready=true;emit('app_ready',{entry_kind:entry});}
        emit('visual_ready',{selection_kind:origin});
        nextOrigin='resume';
      }
      const e=exposure;
      const ms=now-e.last;
      e.last=now;
      // A suspended render loop is not evidence of continuous audio or FPS.
      if(tutorial || library?.open || ms>1000){signal=0;return;}
      if(e.elapsed<10000){
        e.elapsed+=ms;
        if(completed===undefined || e.completed!==completed)e.frames++;
        e.completed=completed;
        if(e.elapsed>=10000)emit('visual_performance',{fps_band:e.frames<300?'low':e.frames<550?'medium':'high',
          width_band:width>=3800?'4k':width>=2500?'qhd':'standard'});
      }
      if(!audible){signal=0;return;}
      e.activeMs+=ms;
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
  const suspend=()=>{signal=0;endExposure();};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
  window.addEventListener?.('pagehide',suspend);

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
