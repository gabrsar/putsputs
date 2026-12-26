// Convert between the handle position and the actual value. Keep typed precision.
globalThis.ControlScale=(()=>{
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const free=f=>!f.options&&!f.effectSwitch&&!f.simulationHint&&!f.bounded&&
  !/^(?:ringSpeed|adaptive|supersample|resolution|fallDuration|shotDuration|fov|holdEnd|hudLight|projectionLevel|oceanDistance|mountains|integration|samples|strands|copies|duration|pan|tubeShot|tubeMagnify|uniform:(?:Peixes|Duracao|Sintonia))$/.test(f.name)&&f.step!==1;
 function create(f){
  const {min,max}=f.yolo??f,{step}=f,span=max-min,open=!!f.yolo||free(f),log=f.log&&min>0;
  const symmetric=open&&min<0&&max>0;
  const start=symmetric?0:min;
  const end=f.yolo?Math.min(max*2,(max+f.max)/2):f.accepted??(max+Math.max(Math.abs(max),span*.5));
  const leftEnd=f.yolo?Math.min(-2*min,(-min-f.min)/2):-2*min;
  // The last five percent of each half reaches the full finite YOLO range.
  // Keep a reversible scale so typing, dragging and restoring agree.
  const expand=(limit,hard,t)=>limit*Math.pow(hard/limit,t);
  const contract=(v,limit,hard)=>Math.log(v/limit)/Math.log(hard/limit);
  const tau=1e-7;
  // Linear to 80%, faster to 95%, then a continuous expanding tail.
  function outward(x,lo,hi,limit,hard=f.max){
   if(!open||x<=.8){
    const k=open?x/.8:x;
    return log?lo*(hi/lo)**k:lo+(hi-lo)*k;
   }
   if(x<=.95)return hi+(limit-hi)*(x-.8)/.15;
   if(f.yolo)return expand(limit,hard,(x-.95)/.05);
   return limit+(limit-hi)*Math.expm1((x-.95)*46);
  }
  function inward(v,lo,hi,limit,hard=f.max){
   if(!open||v<=hi)return (open?.8:1)*(log?Math.log(Math.max(lo,v)/lo)/Math.log(hi/lo):(v-lo)/(hi-lo));
   if(v<=limit)return .8+.15*(v-hi)/(limit-hi);
   if(f.yolo)return .95+.05*contract(v,limit,hard);
   return .95+Math.log1p((v-limit)/(limit-hi))/46;
  }
  function position(v){
   if(!span)return 0;
   if(!symmetric)return clamp(inward(v,start,max,end));
   return clamp(v<0?.5-.5*inward(-v,0,-min,leftEnd,-f.min):.5+.5*inward(v,0,max,end));
  }
  function normalize(v){
   if(!Number.isFinite(v))return;
   if(f.section)return clamp(step===1?Math.round(v):v,f.min,f.max);
   if(!Number.isFinite(Math.fround(v)))return;
   if(f.integer||step===1)v=Math.round(v);
   return open?v:clamp(v,min,max);
  }
  function value(x,fine=false){
   if(f.yolo&&x<=0)return f.min;
   if(f.yolo&&x>=1)return f.max;
   if(!open)x=clamp(x);
   if(!symmetric)x=Math.max(0,x);
   const raw=!symmetric?outward(x,min,max,end):x<.5?-outward(1-x*2,0,-min,leftEnd,-f.min):outward(x*2-1,0,max,end);
   const tick=fine&&step!==1?step/10:step;
   const origin=f.yolo?0:min;
   return normalize(+((origin+Math.round((raw-origin)/tick)*tick).toPrecision(11)));
  }
  const pickAt=t=>value(symmetric?.1+t*.8:t*(open?.8:1));
  const proposed=f.suggestions??[min,pickAt(.25),f.value,pickAt(.75),max];
  const picks=Array.from(new Set(proposed.filter(Number.isFinite))).sort((a,b)=>a-b);
  return {value,position,normalize,picks,open,zone:v=>!open?0:v> end+tau||v<(symmetric?-leftEnd:min)-tau?2:v>max+tau||v<min-tau?1:0};
 }
 return {create,free,clamp};
})();
