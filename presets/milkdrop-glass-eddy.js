// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-milkdrop-v1
// Original MilkDrop preset authored for PutsPuts.
const model=a.presetParams?.model??0;
const presets=s.glassModels??=[];
MilkDrop.draw(p,a,s,presets[model]??={
  "shapes": [
    {
      "baseVals": {
        "enabled": 1,
        "sides": [5,3,4,6,64][model]??5,
        "additive": 1,
        "rad": 0.11,
        "a": 0.16,
        "a2": 0.04,
        "border_a": 0.36,
        "r": 0.35,
        "g": 0.8,
        "b": 1,
        "r2": 0.6,
        "g2": 0.15,
        "b2": 0.95
      },
      "init_eqs_str": " ",
      "frame_eqs_str": "a['ang']=(a['time']*0.5); a['rad']=(0.09+(0.025*Math.min(a['bass'], 2))); a['x']=(0.5+(0.06*Math.sin((a['time']*0.7)))); a['y']=(0.5+(0.08*Math.cos((a['time']*0.53))));"
    },
    {"baseVals": {"enabled": 0}},
    {"baseVals": {"enabled": 0}},
    {"baseVals": {"enabled": 0}}
  ],
  "waves": [
    {"baseVals": {"enabled": 0}},
    {"baseVals": {"enabled": 0}},
    {"baseVals": {"enabled": 0}},
    {"baseVals": {"enabled": 0}}
  ],
  "init_eqs_str": "",
  "putsFrameInputs": ["frameHueRRate", "frameHueGRate", "frameHueBRate"],
  "frame_eqs_str": "a['zoom']=((1.016+(0.012*Math.sin((a['time']*0.93))))+(0.007*Math.min(a['bass_att'], 2))); a['rot']=((0.014*Math.sin((a['time']*0.41)))+0.009); a['wave_r']=(0.56+(0.4*Math.sin((a['time']*(a.puts_frameHueRRate??0.41))))); a['wave_g']=(0.56+(0.4*Math.sin(((a['time']*(a.puts_frameHueGRate??0.41))+2.1)))); a['wave_b']=(0.56+(0.4*Math.sin(((a['time']*(a.puts_frameHueBRate??0.41))+4.2))));",
  "putsPixelInputs": ["pixelEddyAmp", "pixelEddyRings", "pixelEddyRate", "pixelEddyZoom"],
  "pixel_eqs_str": "a['rot']=(a['rot']+(((a.puts_pixelEddyAmp??0.045)*Math.sin(((a['rad']*(a.puts_pixelEddyRings??8))-(a.puts_pixelEddyRate??1)*a['time'])))*a['rad'])); a['zoom']=(a['zoom']+(a['rad']*(a.puts_pixelEddyZoom??0.027)));",
  "baseVals": {
    "decay": 0.966,
    "gammaadj": 1.45,
    "wave_a": 0.78,
    "wave_scale": 1.3,
    "wave_mode": 1,
    "additivewave": 1,
    "wave_thick": 1,
    "darken_center": 1,
    "zoom": 1.025,
    "warp": 0.18,
    "rot": 0.009,
    "wave_r": 0.34,
    "wave_g": 0.8,
    "mv_a": 0
  },
  "warp": "",
  "comp": ""
},model);
