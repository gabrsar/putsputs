// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-milkdrop-v1
// martin - ghost city
// Source: butterchurn-presets 2.4.7. See vendor/butterchurn-presets-LICENSE.
const model = a.presetParams?.model ?? 0;
s.cityModels ??= [];
MilkDrop.draw(p,a,s,s.cityModels[model] ??= ghostCity(model),model);

function ghostCity(model) {
const preset = {
  "baseVals": {
    "rating": 0,
    "gammaadj": 1.980001,
    "decay": 0.5,
    "echo_zoom": 0.999998,
    "echo_alpha": 0.5,
    "echo_orient": 3,
    "wave_mode": 6,
    "wave_thick": 1,
    "modwavealphabyvolume": 1,
    "darken": 1,
    "wave_a": 0.001,
    "wave_scale": 0.159809,
    "wave_smoothing": 0.45,
    "wave_mystery": 0.08,
    "modwavealphastart": 0,
    "modwavealphaend": 1.32,
    "warpanimspeed": 1.4595,
    "warpscale": 2.0067,
    "zoom": 0.9999,
    "warp": 0.01,
    "sx": 0.9999,
    "wave_r": 0,
    "wave_g": 0,
    "wave_b": 0,
    "wave_y": 0.9,
    "ob_r": 1,
    "ob_g": 1,
    "ob_b": 1,
    "ib_size": 0.26,
    "mv_x": 64,
    "mv_y": 48,
    "mv_l": 1.85,
    "mv_r": 0.4999,
    "mv_g": 0.4999,
    "mv_b": 0.4999,
    "mv_a": 0,
    "b1x": 0.6999,
    "b1ed": 0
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
  "init_eqs_str": "a.index=0;a.q22=0;a.q21=0;a.q6=0;a.q1=0;a.dec_med=0;a.q5=0;a.rott=0;a.is_beat=0;a.q23=0;a.k1=0;a.q24=0;a.dec_slow=0;a.q4=0;a.q26=0;a.p2=0;a.avg=0;a.movez=0;a.beat=0;a.p1=0;a.peak=0;a.q2=0;a.q27=0;a.q3=0;a.t0=0;a.q32=0;a.q7=0;a.q20=0;",
  "putsFrameInputs": ["frameHitThreshold", "frameHitCooldown"],
  "frame_eqs_str": "a.dec_med=pow(.9,div(30,a.fps));a.dec_slow=pow(.99,div(30,a.fps));a.beat=Math.max(Math.max(a.bass,a.mid),a.treb);a.avg=a.avg*a.dec_slow+a.beat*(1-a.dec_slow);a.is_beat=above(a.beat,(a.puts_frameHitThreshold??.2)+a.avg+a.peak)*above(a.time,a.t0+(a.puts_frameHitCooldown??.2));a.t0=a.is_beat*a.time+(1-a.is_beat)*a.t0;a.peak=a.is_beat*a.beat+(1-a.is_beat)*a.peak*a.dec_med;a.index=mod(a.index+a.is_beat,8);a.q20=a.avg;a.q21=a.beat;a.q22=a.peak;a.q23=a.index;a.q24=a.is_beat;a.q26=a.bass+a.mid+a.treb;a.k1=a.is_beat*equal(a.index,0);a.p1=\na.k1*(a.p1+1)+(1-a.k1)*a.p1;a.p2=a.dec_slow*a.p2+(1-a.dec_slow)*a.p1;a.rott=div(3.1416*a.p2,4);a.q27=a.index+1;a.q1=Math.cos(a.rott);a.q2=Math.sin(a.rott);a.q3=-a.q2;a.q4=a.q1;a.zoom=1;a.rot=-0*a.index;a.q32=pow(.996,div(30,a.fps));a.q5=div(Math.sin(div(a.time,11))+1,5);a.movez+=div(.06,a.fps)*(1.1+a.q1);a.q6=a.movez;a.q7=.005*Math.sin(div(a.time,15));",
  "pixel_eqs_str": "",
  "pixel_eqs": "",
  "warp": "vec3 xlat_mutablenoise;\nvec2 xlat_mutablers;\nvec2 xlat_mutablers0;\nvec2 xlat_mutableuv1;\n shader_body { \n  vec3 copy_1;\n  vec2 tmpvar_2;\n  tmpvar_2.x = 0.5;\n  tmpvar_2.y = q5;\n  xlat_mutableuv1 = (uv - tmpvar_2);\n  float tmpvar_3;\n  tmpvar_3 = (1.0/(xlat_mutableuv1.y));\n  xlat_mutablers0.x = (xlat_mutableuv1.x * tmpvar_3);\n  xlat_mutablers0.y = tmpvar_3;\n  xlat_mutablers.x = xlat_mutablers0.x;\n  xlat_mutablers.y = (tmpvar_3 + (time * 0.3));\n  xlat_mutablenoise = (vec3(dot (texture (sampler_pw_noise_lq, (xlat_mutablers / 63.0)), vec4(0.32, 0.49, 0.29, 0.0))) * (dot (texture (sampler_pw_noise_lq, \n    (xlat_mutablers / 12.0)\n  ), vec4(0.32, 0.49, 0.29, 0.0)) + 0.5));\n  xlat_mutablenoise = (xlat_mutablenoise * (clamp (\n    ((10.0 * xlat_mutablenoise) - 8.0)\n  , 0.0, 1.0) * clamp (\n    (2.0 / tmpvar_3)\n  , 0.0, 1.0)));\n  vec2 tmpvar_4;\n  tmpvar_4.x = uv.x;\n  tmpvar_4.y = (uv.y - (0.024 / tmpvar_3));\n  vec2 tmpvar_5;\n  tmpvar_5.x = uv.x;\n  tmpvar_5.y = (uv.y - (0.012 / tmpvar_3));\n  copy_1 = (texture (sampler_main, tmpvar_4).xyz + texture (sampler_main, tmpvar_5).xyz);\n  vec2 tmpvar_6;\n  tmpvar_6.x = uv.x;\n  tmpvar_6.y = (uv.y - (0.006 / tmpvar_3));\n  copy_1 = (copy_1 + texture (sampler_main, tmpvar_6).xyz);\n  vec4 tmpvar_7;\n  tmpvar_7.w = 1.0;\n  tmpvar_7.xyz = ((xlat_mutablenoise + (\n    (((copy_1 / 3.0) * (1.0 + slow_roam_cos).xyz) / 2.0)\n   * 0.99)) - 0.005);\n  ret = tmpvar_7.xyz;\n }",
  "comp": "vec3 xlat_mutablecont;\nvec3 xlat_mutableneu;\nvec3 xlat_mutableret1;\nvec2 xlat_mutablers2;\n shader_body { \n  vec2 uv_1;\n  float inten_2;\n  float dist_3;\n  uv_1 = (uv - 0.5);\n  uv_1 = (uv_1 * aspect.xy);\n  dist_3 = (1.0 - fract(q6));\n  inten_2 = ((dist_3 * (1.0 - dist_3)) * 6.0);\n  vec2 tmpvar_4;\n  tmpvar_4 = fract(((uv_1 * dist_3) + 0.55));\n  xlat_mutableneu = texture (sampler_main, tmpvar_4).xyz;\n  xlat_mutableret1 = max (vec3(0.0, 0.0, 0.0), (xlat_mutableneu * inten_2));\n  xlat_mutablecont = max (vec3(0.0, 0.0, 0.0), ((\n    -(texture (sampler_main, tmpvar_4).xyz)\n   + \n    ((texture (sampler_blur1, (tmpvar_4 + q7)).xyz * scale1) + bias1)\n  ) * inten_2));\n  dist_3 = (1.0 - fract((0.5 + q6)));\n  inten_2 = ((dist_3 * (1.0 - dist_3)) * 6.0);\n  vec2 tmpvar_5;\n  tmpvar_5 = fract(((uv_1 * dist_3) + 0.55));\n  xlat_mutableneu = texture (sampler_main, tmpvar_5).xyz;\n  xlat_mutableret1 = max (xlat_mutableret1, (xlat_mutableneu * inten_2));\n  xlat_mutablecont = max (xlat_mutablecont, ((\n    -(texture (sampler_main, tmpvar_5).xyz)\n   + \n    ((texture (sampler_blur1, (tmpvar_5 + q7)).xyz * scale1) + bias1)\n  ) * inten_2));\n  dist_3 = (1.0 - fract((1.0 + q6)));\n  inten_2 = ((dist_3 * (1.0 - dist_3)) * 6.0);\n  vec2 tmpvar_6;\n  tmpvar_6 = fract(((uv_1 * dist_3) + 0.55));\n  xlat_mutableneu = texture (sampler_main, tmpvar_6).xyz;\n  xlat_mutableret1 = max (xlat_mutableret1, (xlat_mutableneu * inten_2));\n  xlat_mutablecont = max (xlat_mutablecont, ((\n    -(texture (sampler_main, tmpvar_6).xyz)\n   + \n    ((texture (sampler_blur1, (tmpvar_6 + q7)).xyz * scale1) + bias1)\n  ) * inten_2));\n  vec2 tmpvar_7;\n  tmpvar_7.y = 5.0;\n  tmpvar_7.x = (time / 12.0);\n  xlat_mutablers2 = ((0.1 * cos(\n    ((uv_1 * 3.0) + tmpvar_7)\n  )) + (0.1 * xlat_mutableret1).xy);\n  vec4 tmpvar_8;\n  tmpvar_8.w = 1.0;\n  tmpvar_8.xyz = (((-0.1 * xlat_mutableret1) + (\n    (clamp ((0.005 / sqrt(\n      dot (xlat_mutablers2, xlat_mutablers2)\n    )), 0.0, 1.0) * vec3(18.0, 16.2, 10.8))\n   * \n    (0.2 + (0.3 * xlat_mutableret1))\n  )) + ((\n    dot (xlat_mutablecont, vec3(0.32, 0.49, 0.29))\n   * \n    (1.0 + slow_roam_cos)\n  ) / 2.0).xyz);\n  ret = tmpvar_8.xyz;\n }"
};
  if (((model&1)!==0)) {
    // Color the building samples in the city projection before the depth layers combine.
    preset.comp = preset.comp.replaceAll(
      /xlat_mutableneu = texture \(sampler_main, (tmpvar_[456])\).xyz;/g,
      (_,uv)=>`vec3 facade_${uv}=.63+.37*cos(vec3(.2,2.3,4.4)+floor(${uv}.x*22.)*2.39);
      xlat_mutableneu=texture(sampler_main,${uv}).rgb*(.42+1.37*facade_${uv});`
    ).replace('vec3(18.0, 16.2, 10.8)','vec3(15.0, 13.0, 15.5)');
  } else if (((model&2)!==0)) {
    preset.comp = preset.comp.replace('  ret = tmpvar_8.xyz;', `
  float facade = dot(xlat_mutableret1, vec3(0.32, 0.49, 0.29));
  float edges = dot(xlat_mutablecont, vec3(0.32, 0.49, 0.29));
  float scene = max(0.0, dot(tmpvar_8.xyz, vec3(0.32, 0.49, 0.29)));
  float district = smoothstep(-0.4, 0.4, uv_1.x + 0.18 * sin(time * 0.12));
  vec3 neon = mix(vec3(0.06, 0.79, 1.0), vec3(0.97, 0.10, 0.83), district);
  ret = vec3(0.008, 0.012, 0.032) + vec3(0.08, 0.11, 0.21) * facade
      + neon * (1.35 * edges + 0.42 * scene * scene);
`);
  }
  if(((model&4)!==0)) {
    // Cut avenues where the city's projected field is born. Their width follows depth.
    preset.warp = preset.warp.replace('  vec2 tmpvar_4;', `
  float avenue = abs(fract(xlat_mutablers0.x * 0.45 + 0.5) - 0.5);
  xlat_mutablenoise *= smoothstep(0.16, 0.25, avenue);
  vec2 tmpvar_4;`);
  }
  return preset;
}
