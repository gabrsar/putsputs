// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-milkdrop-v1
// Flexi, fishbrain, Geiss + Martin - tokamak witchery
// Source: butterchurn-presets 2.4.7. See vendor/butterchurn-presets-LICENSE.
function baseTokamak(){
 return {
  "baseVals": {
    "rating": 5,
    "gammaadj": 1.56,
    "decay": 1,
    "echo_zoom": 0.362,
    "echo_orient": 1,
    "wave_mode": 7,
    "additivewave": 1,
    "modwavealphabyvolume": 1,
    "wave_brighten": 0,
    "darken": 1,
    "wave_a": 0.001,
    "wave_scale": 1.286,
    "wave_smoothing": 0.63,
    "modwavealphastart": 0.71,
    "modwavealphaend": 1.3,
    "warpscale": 1.331,
    "fshader": 1,
    "zoom": 1.004,
    "warp": 0.19788,
    "sx": 0.99967,
    "sy": 0.9999,
    "wave_g": 0.65,
    "wave_b": 0.65,
    "ob_size": 0,
    "ob_a": 1,
    "mv_x": 64,
    "mv_y": 48,
    "mv_l": 0,
    "mv_a": 0
  },
  "shapes": [
    {
      "baseVals": {
        "enabled": 0
      }
    },
    {
      "baseVals": {
        "enabled": 0
      }
    },
    {
      "baseVals": {
        "enabled": 0
      }
    },
    {
      "baseVals": {
        "enabled": 0
      }
    }
  ],
  "waves": [
    {
      "baseVals": {
        "enabled": 1,
        "thick": 1,
        "r": 0,
        "g": 0.3,
        "b": 0.75
      },
      "init_eqs_str": "a.ma=0;a.mx=0;a.my=0;",
      "frame_eqs_str": "",
      "point_eqs_str": "a.ma+=3.1415*above(a.bass,1)*.01*a.bass;a.ma-=3.1415*above(a.treb,1)*.01*a.treb;a.mx+=.0002*Math.cos(a.ma);a.my+=.0002*Math.sin(a.ma);a.mx=.00001<Math.abs(above(a.mx,.9))?.9-a.mx:a.mx;a.my=.00001<Math.abs(above(a.my,.9))?.9-a.my:a.my;a.mx=.00001<Math.abs(below(a.mx,.1))?.9+a.mx:a.mx;a.my=.00001<Math.abs(below(a.my,.1))?.9+a.my:a.my;a.x=a.mx;a.y=a.my;a.a=above(a.bass+a.mid+a.treb,.8);"
    },
    {
      "baseVals": {
        "enabled": 1,
        "thick": 1,
        "r": 0,
        "b": 0
      },
      "init_eqs_str": "a.ma=0;a.mx=0;a.my=0;",
      "frame_eqs_str": "",
      "point_eqs_str": "a.ma+=3.1415*above(a.bass,1)*.05*a.bass;a.ma-=3.1415*above(a.mid,1)*.05*a.mid;a.mx+=.0001*Math.cos(a.ma);a.my+=.0001*Math.sin(a.ma);a.mx=.00001<Math.abs(above(a.mx,.9))?.9-a.mx:a.mx;a.my=.00001<Math.abs(above(a.my,.9))?.9-a.my:a.my;a.mx=.00001<Math.abs(below(a.mx,.1))?.9+a.mx:a.mx;a.my=.00001<Math.abs(below(a.my,.1))?.9+a.my:a.my;a.x=a.mx;a.y=a.my;a.a=above(a.bass+a.mid+a.treb,.1);"
    },
    {
      "baseVals": {
        "enabled": 1,
        "thick": 1,
        "g": 0.5,
        "b": 0
      },
      "init_eqs_str": "a.ma=0;a.mx=0;a.my=0;",
      "frame_eqs_str": "",
      "point_eqs_str": "a.ma+=3.1415*above(a.mid,1)*.01*a.mid;a.ma-=3.1415*above(a.treb,1)*.01*a.treb;a.mx+=.0004*Math.cos(a.ma);a.my+=.0004*Math.sin(a.ma);a.mx=.00001<Math.abs(above(a.mx,.9))?.9-a.mx:a.mx;a.my=.00001<Math.abs(above(a.my,.9))?.9-a.my:a.my;a.mx=.00001<Math.abs(below(a.mx,.1))?.9+a.mx:a.mx;a.my=.00001<Math.abs(below(a.my,.1))?.9+a.my:a.my;a.x=a.mx;a.y=a.my;a.a=above(a.bass+a.mid+a.treb,.3);"
    },
    {
      "baseVals": {
        "enabled": 1,
        "thick": 1,
        "r": 0.4,
        "g": 0,
        "b": 0.6
      },
      "init_eqs_str": "a.ma=0;a.mx=0;a.my=0;",
      "frame_eqs_str": "",
      "point_eqs_str": "a.ma+=3.1415*above(a.bass,.5)*.02*a.bass;a.ma-=3.1415*above(a.treb,.5)*.02*a.treb;a.mx+=.0008*Math.cos(a.ma);a.my+=.0008*Math.sin(a.ma);a.mx=.00001<Math.abs(above(a.mx,.9))?.9-a.mx:a.mx;a.my=.00001<Math.abs(above(a.my,.9))?.9-a.my:a.my;a.mx=.00001<Math.abs(below(a.mx,.1))?.9+a.mx:a.mx;a.my=.00001<Math.abs(below(a.my,.1))?.9+a.my:a.my;a.x=a.mx;a.y=a.my;a.a=above(a.bass+a.mid+a.treb,.2);"
    }
  ],
  "init_eqs_str": "a.du=0;a.q1=0;a.mm=0;a.tt=0;a.mult=0;a.ang2=0;a.dv=0;a.mx=0;a.mn=0;a.bb=0;a.q2=0;a.dist=0;",
  "putsFrameInputs": ["frameHueRRate", "frameHueGRate", "frameHueBRate"],
  "frame_eqs_str": "a.wave_r+=.2*(.6*Math.sin((a.puts_frameHueRRate??.98)*a.time)+.4*Math.sin(1.047*a.time));a.wave_g+=.2*(.6*Math.sin((a.puts_frameHueGRate??.835)*a.time)+.4*Math.sin(1.081*a.time));a.wave_b+=.2*(.6*Math.sin((a.puts_frameHueBRate??.814)*a.time)+.4*Math.sin(1.011*a.time));a.q1=2*a.cx-1+.6*(.6*Math.sin(.374*a.time)+.4*Math.sin(.294*a.time));a.q2=2*a.cy-1+.6*(.6*Math.sin(.393*a.time)+.4*Math.sin(.223*a.time));a.warp=0;a.zoom=1;a.bb=.99*a.bb+.02*a.bass;a.mm=.99*a.mm+.02*a.mid;a.tt=.99*a.tt+.02*a.treb;a.mx=Math.max(Math.max(a.bb,a.mm),a.tt);a.mn=Math.min(Math.min(a.bb,\na.mm),a.tt);a.ob_r=div(a.bb-a.mn,a.mx-a.mn);a.ob_b=div(a.mm-a.mn,a.mx-a.mn);a.ob_g=div(a.tt-a.mn,a.mx-a.mn);",
  "putsPixelInputs": ["pixelLoopRate", "pixelLoopAmp", "pixelLoopFreq", "pixelLoopLobes", "pixelLoopPhase"],
  "pixel_eqs_str": "a.du=2*a.x-1-a.q1;a.dv=2*a.y-1-a.q2;a.dist=sqrt(a.du*a.du+a.dv*a.dv);a.ang2=Math.atan2(a.du,a.dv)+(a.puts_pixelLoopRate??.15)*a.time;a.mult=(a.puts_pixelLoopAmp??.05)*Math.sin((a.puts_pixelLoopFreq??.05)*a.dist);a.dx=a.mult*Math.sin((a.puts_pixelLoopLobes??2)*a.ang2-(a.puts_pixelLoopPhase??1.5));a.dy=a.mult*Math.cos((a.puts_pixelLoopLobes??2)*a.ang2-(a.puts_pixelLoopPhase??1.5));",
  "warp": " shader_body { \n  vec4 tmpvar_1;\n  tmpvar_1.w = 1.0;\n  vec4 tmpvar_2;\n  tmpvar_2 = texture (sampler_main, uv);\n  tmpvar_1.xyz = ((texture (sampler_main, clamp (\n    (uv - (((vec2(0.0, 64.0) * texsize.zw) * dot (\n      (tmpvar_2.xyz - 0.35)\n    , vec3(0.32, 0.49, 0.29))) * (dot (tmpvar_2.xyz, vec3(0.32, 0.49, 0.29)) - 0.4)))\n  , 0.0, 1.0)).xyz - 0.0011) + ((texture (sampler_noise_lq, \n    (((uv_orig * texsize.xy) * (texsize_noise_lq.zw * 1.5)) + rand_frame.xy)\n  ) - 0.5) * 0.0038).xyz);\n  ret = tmpvar_1.xyz;\n }",
  "comp": " shader_body { \n  vec2 uv1_1;\n  vec2 tmpvar_2;\n  tmpvar_2.y = 0.0;\n  tmpvar_2.x = texsize.z;\n  vec2 tmpvar_3;\n  tmpvar_3.x = 0.0;\n  tmpvar_3.y = texsize.w;\n  vec2 tmpvar_4;\n  tmpvar_4.x = (texture (sampler_main, (uv - tmpvar_2)).xyz - texture (sampler_main, (uv + tmpvar_2)).xyz).x;\n  tmpvar_4.y = (texture (sampler_main, (uv - tmpvar_3)).xyz - texture (sampler_main, (uv + tmpvar_3)).xyz).x;\n  uv1_1 = ((0.3 * cos(\n    ((uv - 0.5) * 2.0)\n  )) - tmpvar_4);\n  float tmpvar_5;\n  tmpvar_5 = clamp ((0.04 / sqrt(\n    dot (uv1_1, uv1_1)\n  )), 0.0, 1.0);\n  uv1_1 = ((0.3 * cos(\n    (uv1_1 * 12.0)\n  )) - (9.0 * tmpvar_4));\n  vec4 tmpvar_6;\n  tmpvar_6.w = 1.0;\n  tmpvar_6.xyz = (tmpvar_5 + ((texture (sampler_main, uv).xyz * 12.0) * vec3(clamp (\n    (0.04 / sqrt(dot (uv1_1, uv1_1)))\n  , 0.0, 1.0))));\n  ret = tmpvar_6.xyz;\n }"
 };
}

const model=a.presetParams?.model??0;
const variants=s.tokamakModels??=[];
if(!variants[model]){
 const preset=baseTokamak();
 const band=model&1?'bass':model&2?'mid':model&4?'treb':null;
 const waves=preset.waves.filter(wave=>wave.baseVals.enabled);
 for(const [index,wave] of waves.entries()){
  if(band){
   // The positive and negative turns cancel if both read the same band.
   // Keep their counter-rotation and give the selected band its own fold.
   const cycles=band==='bass'?1:band==='mid'?2:4;
   wave.point_eqs_str+=`a.x+=.047*Math.min(a.${band},2)*Math.sin(a.ma+a.sample*6.2831853*${cycles}+${index});`;
  }
  if(model&24)wave.point_eqs_str+=`
   a.fold=a.sample*6.2831853*${model&8?2+index:5+index}+a.ma;
   a.foldRadius=${model&8?.041:.028}*Math.sin(3.14159265*a.sample);
   a.x+=a.foldRadius*Math.cos(a.fold);
   a.y+=a.foldRadius*Math.sin(a.fold);`;
  if(model&32){
   wave.baseVals.samples=Math.min(512,Math.round((wave.baseVals.samples??256)*1.45));
   wave.point_eqs_str+='a.a=Math.min(1,a.a*1.5);';
  }
  if(model&64)wave.point_eqs_str+='a.a*=.57;';
  if(model&128)wave.point_eqs_str+=`
   a.mix=.5+.5*Math.sin(a.ma+a.sample*6.283+${index});
   a.r=.12+.85*a.mix;a.g=.22+.68*(1-a.mix);a.b=.97-.34*a.mix;`;
  if(model&256)wave.point_eqs_str+='a.r=.96;a.g=.20+.61*Math.abs(Math.sin(a.ma));a.b=.08;';
 }
 if(model&32)preset.warp=preset.warp.replace('vec2(0.0, 64.0)','vec2(0.0, 78.0)');
 variants[model]=preset;
}
MilkDrop.draw(p,a,s,variants[model],model);
