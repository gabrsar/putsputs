// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-milkdrop-v1
// Geiss - Thumb Drum
// Source: butterchurn-presets 2.4.7. See vendor/butterchurn-presets-LICENSE.
const model=a.presetParams?.model??0;
const variants=s.thumbDrumModels??=[];
MilkDrop.draw(p,a,s,variants[model]??=buildThumbDrum(),model);

function buildThumbDrum(){
 const preset={
  "baseVals": {
    "rating": 5,
    "gammaadj": 1.9,
    "echo_zoom": 1.16936,
    "wave_mode": 5,
    "additivewave": 1,
    "wave_a": 0,
    "wave_scale": 0.899719,
    "wave_smoothing": 0.63,
    "wave_mystery": 1,
    "modwavealphastart": 2,
    "modwavealphaend": 2,
    "warpscale": 2.593743,
    "zoom": 1.00496,
    "warp": 0.278033,
    "sx": 0.999666,
    "sy": 0.9999,
    "wave_r": 0.65,
    "wave_g": 0.65,
    "wave_b": 0.65,
    "mv_x": 0,
    "mv_y": 48,
    "mv_dx": -0.941273,
    "mv_dy": 0.426319,
    "mv_l": 5,
    "mv_r": 0.315997,
    "mv_g": 0.078173,
    "mv_b": 0.941976,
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
  "init_eqs_str": "a.du=0;a.q1=0;a.rg=0;a.q9=0;a.mult=0;a.ang2=0;a.dv=0;a.q4=0;a.q2=0;a.dist=0;a.q3=0;a.rg=0;",
  "putsFrameInputs": ["frameDrumOrbit1", "frameDrumOrbit2", "frameDrumOrbit3", "frameDrumOrbit4"],
  "frame_eqs_str": "a.wave_r+=.35*(.6*Math.sin(.98*a.time)+.4*Math.sin(1.047*a.time));a.wave_g+=.35*(.6*Math.sin(.835*a.time)+.4*Math.sin(1.081*a.time));a.wave_b+=.35*(.6*Math.sin(.814*a.time)+.4*Math.sin(1.011*a.time));a.q1=2*a.cx-1+(a.puts_frameDrumOrbit1??.52)*(.6*Math.sin(.374*a.time)+.4*Math.sin(.294*a.time));a.q2=2*a.cy-1+(a.puts_frameDrumOrbit2??.52)*(.6*Math.sin(.393*a.time)+.4*Math.sin(.223*a.time));a.q3=2*a.cx-1+(a.puts_frameDrumOrbit3??.52)*(.6*Math.sin(.174*-a.time)+.4*Math.sin(.364*a.time));a.q4=2*a.cy-1+(a.puts_frameDrumOrbit4??.52)*(.6*Math.sin(.234*a.time)+.4*Math.sin(.271*-a.time));\na.decay-=.01*equal(mod(a.frame,5),0);a.rg=Math.max(.95*a.rg,.3+.5*Math.min(2,1.3*Math.max(0,a.mid_att-1)));a.q9=a.rg;",
  "putsPixelInputs": ["pixelDrumFirstStrength", "pixelDrumSecondStrength", "pixelDrumFirstPhase", "pixelDrumSecondPhase"],
  "pixel_eqs_str": "a.du=2*a.x-1-a.q1;a.dv=2*a.y-1-a.q2;a.dist=sqrt(a.du*a.du+a.dv*a.dv);a.ang2=Math.atan2(a.du,a.dv);a.mult=div((a.puts_pixelDrumFirstStrength??.008),a.dist+.4);a.dx=a.mult*Math.sin(a.ang2-(a.puts_pixelDrumFirstPhase??1.5));a.dy=a.mult*Math.cos(a.ang2-(a.puts_pixelDrumFirstPhase??1.5));a.du=2*a.x-1-a.q3;a.dv=2*a.y-1-a.q4;a.dist=sqrt(a.du*a.du+a.dv*a.dv);a.ang2=Math.atan2(a.du,a.dv);a.mult=div((a.puts_pixelDrumSecondStrength??.008),a.dist+.4);a.dx+=a.mult*Math.sin(a.ang2+(a.puts_pixelDrumSecondPhase??1.5));a.dy+=a.mult*Math.cos(a.ang2+(a.puts_pixelDrumSecondPhase??1.5));",
  "warp": " shader_body { \n  vec3 ret_1;\n  vec2 tmpvar_2;\n  tmpvar_2 = mix (uv_orig, uv, vec2(q9));\n  ret_1 = texture (sampler_main, tmpvar_2).xyz;\n  ret_1 = (ret_1 + ((ret_1 - \n    ((texture (sampler_blur1, tmpvar_2).xyz * scale1) + bias1)\n  ) * 0.3));\n  ret_1 = (ret_1 * 0.9);\n  ret_1 = (ret_1 + ((\n    ((texture (sampler_noise_lq, ((\n      (uv_orig * texsize.xy)\n     * \n      (texsize_noise_lq.zw * 0.4)\n    ) + rand_frame.xy)).xyz - 0.5) / 256.0)\n   * 122.0) * clamp (\n    (treb_att - 1.0)\n  , 0.0, 1.0)));\n  ret_1 = mix (ret_1, vec3(dot (ret_1, vec3(0.32, 0.49, 0.29))), vec3(0.2, 0.2, 0.2));\n  vec4 tmpvar_3;\n  tmpvar_3.w = 1.0;\n  tmpvar_3.xyz = ret_1;\n  ret = tmpvar_3.xyz;\n }",
  "comp": " shader_body { \n  vec4 tmpvar_1;\n  tmpvar_1.w = 1.0;\n  tmpvar_1.xyz = (0.3 + (0.4 * vec3(dot (texture (sampler_main, uv).xyz, vec3(0.32, 0.49, 0.29)))));\n  ret = tmpvar_1.xyz;\n }"
 };
 const colorComposite=`shader_body {
  vec3 ink=texture(sampler_main,uv).xyz;
  float luminance=dot(ink,vec3(.32,.49,.29));
  ret=vec3(.20)+ink*.62+vec3(luminance*.08);
 }`;
 if(((model&1)!==0)){
  preset.comp=`shader_body {
   vec3 weights=vec3(.32,.49,.29);
   vec3 ink=texture(sampler_main,uv).xyz;
   vec3 pooled=texture(sampler_blur1,uv).xyz*scale1+bias1;
   float density=dot(pooled,weights), luminance=dot(ink,weights);
   float body=smoothstep(.08,.46,density);
   float crest=smoothstep(.38,.83,density);
   vec3 color=mix(vec3(.46,.24,1.15),vec3(.12,.90,.68),body);
   color=mix(color,vec3(1.12,.67,.16),crest);
   ret=vec3(.072)+color*(.145+luminance*.76)+vec3(luminance*.1);
  }`;
 }else if(((model&2)!==0)){
  preset.warp=preset.warp.replace('  vec4 tmpvar_3;',`
  vec2 displacement=(tmpvar_2-uv_orig)*vec2(texsize.x/max(1.,texsize.y),1.);
  float speed=length(displacement);
  float moving=smoothstep(.002,.013,speed);
  float rush=smoothstep(.010,.035,speed);
  vec3 color=mix(vec3(.17,.68,1.35),vec3(1.45,.36,.14),moving);
  color=mix(color,vec3(1.18,1.,.39),rush*.66);
  float luminance=dot(ret_1,vec3(.32,.49,.29));
  color/=max(.16,dot(color,vec3(.32,.49,.29)));
  ret_1=mix(vec3(luminance),luminance*color,.79);
  vec4 tmpvar_3;`);
  preset.comp=colorComposite;
 }
  if(((model&4)!==0)){
  preset.init_eqs_str+='a.breath=0;';
  preset.frame_eqs_str+='a.breath=.94*a.breath+.06*Math.min(1.7,Math.max(0,a.bass_att-.82));a.zoom=.991+.019*Math.sin(a.time*.91)+.023*a.breath;';
  preset.warp=preset.warp.replace('tmpvar_2 = mix (uv_orig, uv, vec2(q9));',
   'tmpvar_2 = mix (uv_orig, uv, vec2(max(.60,q9)));');
 }
 if(model&56){
  const count=model&8?5:model&16?2:4;
  const free=Boolean(model&32);
  preset.warp=preset.warp.replace('  ret_1 = texture',`
   for(int i=0;i<${count};i++){
    float k=float(i);
    float angle=k*6.2831853/${count}.+time*(${free?'(.25+.14*k)':'0.37'});
    vec2 center=.5+vec2(cos(angle),sin(angle))*${free?'.29+.09*sin(k*3.5+time*.21)':'.24'};
    vec2 delta=tmpvar_2-center;
    float turn=(mod(k,2.)*2.-1.)*exp(-18.*dot(delta,delta))*(.065+.025*sin(time+k));
    tmpvar_2=center+mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*delta;
   }
   ret_1 = texture`);
 }
 if(model&64)preset.warp=preset.warp.replace('  vec4 tmpvar_3;',`
  float tick=floor(time*7.);
  vec2 drop=fract(sin(vec2(tick*12.73,tick*77.11))*43758.5);
  float stamp=exp(-dot(uv_orig-drop,uv_orig-drop)*2450.)*exp(-fract(time*7.)*12.);
  ret_1+=stamp*(.5+.5*sin(tick+vec3(.1,2.2,4.4)));
  vec4 tmpvar_3;`);
 if(model&128)preset.warp=preset.warp.replace('  ret_1 = texture',`
  vec2 edge=tmpvar_2-.5;
  float sink=smoothstep(.28,.59,length(edge));
  tmpvar_2+=sink*(.026*edge+.013*vec2(sin(edge.y*19.+time),cos(edge.x*19.-time)));
  ret_1 = texture`);
 return preset;
}
