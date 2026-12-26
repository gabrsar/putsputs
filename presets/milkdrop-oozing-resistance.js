// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-milkdrop-v1
// Rovastar - Oozing Resistance
// Source: butterchurn-presets 2.4.7. See vendor/butterchurn-presets-LICENSE.
MilkDrop.draw(p,a,s,s.milkdropPreset ??= {
  "baseVals": {
    "rating": 5,
    "gammaadj": 1,
    "decay": 0.985,
    "echo_zoom": 1.006596,
    "echo_alpha": 0.5,
    "additivewave": 1,
    "wave_thick": 1,
    "wave_brighten": 0,
    "wrap": 0,
    "wave_a": 2.85,
    "wave_scale": 0.01,
    "wave_smoothing": 0.63,
    "wave_mystery": -0.4,
    "modwavealphastart": 0.71,
    "modwavealphaend": 1.3,
    "warpscale": 1.331,
    "zoom": 0.999513,
    "warp": 0.01,
    "wave_r": 0.65,
    "wave_g": 0.65,
    "wave_b": 0.65,
    // This border is the only source of colour for the feedback loop.
    "ob_size": Math.max(.005,2/Math.max(1,Math.min(p.width,p.height)*(a.shaderScale??1))),
    "ob_r": 0.01,
    "ob_a": 1,
    "ib_size": 0.26,
    "mv_x": 64,
    "mv_y": 48,
    "mv_l": 0.5,
    "mv_r": 0.35,
    "mv_g": 0.35,
    "mv_b": 0.35,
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
      "baseVals": {},
      "init_eqs_str": "",
      "frame_eqs_str": "",
      "point_eqs_str": ""
    },
    {
      "baseVals": {},
      "init_eqs_str": "",
      "frame_eqs_str": "",
      "point_eqs_str": ""
    },
    {
      "baseVals": {},
      "init_eqs_str": "",
      "frame_eqs_str": "",
      "point_eqs_str": ""
    },
    {
      "baseVals": {},
      "init_eqs_str": "",
      "frame_eqs_str": "",
      "point_eqs_str": ""
    }
  ],
  "init_eqs_str": "a.q8=0;a.oldq8=0;",
  "putsFrameInputs": ["frameHueRRate", "frameHueGRate", "frameHueBRate"],
  "frame_eqs_str": "a.ob_r=.5+.5*Math.sin((a.puts_frameHueRRate??2)*a.time);a.ob_g=.5+.5*Math.sin((a.puts_frameHueGRate??1.23)*a.time);a.ob_b=.5+.5*Math.sin((a.puts_frameHueBRate??1.321)*a.time);a.wave_a=0;a.q8=a.oldq8+.003*div(pow(1.2*a.bass+.4*a.bass_att+.1*a.treb+.1*a.treb_att+.1*a.mid+.1*a.mid_att,6),a.fps);a.oldq8=a.q8;a.warp=0;",
  "putsPixelInputs": ["pixelOozeRot", "pixelOozeDriftX", "pixelOozeDriftY", "pixelOozeZoom", "pixelOozeRotRateX", "pixelOozeRotRateY", "pixelOozeDriftRateXx", "pixelOozeDriftRateXy", "pixelOozeDriftRateYx", "pixelOozeDriftRateYy", "pixelOozeZoomRateX", "pixelOozeZoomRateY"],
  "pixel_eqs_str": "a.rot=(a.puts_pixelOozeRot??.1)*(a.rad+Math.cos(5+5*Math.sin((a.puts_pixelOozeRotRateX??1.211)*a.q8)*a.x-.5)-Math.sin((5+5*Math.sin((a.puts_pixelOozeRotRateY??.973)*a.q8))*a.y-.5));a.dx=(a.puts_pixelOozeDriftX??.005)*(Math.cos(5+5*Math.sin((a.puts_pixelOozeDriftRateXx??1.311)*a.q8)*a.x-.5)-Math.sin((5+5*Math.sin((a.puts_pixelOozeDriftRateXy??.9431)*a.q8))*a.y-.5));a.dy=(a.puts_pixelOozeDriftY??.005)*(Math.cos(5+5*Math.sin((a.puts_pixelOozeDriftRateYx??1.021)*a.q8)*a.x-.5)-Math.sin((5+5*Math.sin((a.puts_pixelOozeDriftRateYy??.987)*a.q8))*a.y-.5));a.zoom=1-(a.puts_pixelOozeZoom??.005)*(a.rad+Math.cos(5+5*Math.sin((a.puts_pixelOozeZoomRateX??.943)*a.q8)*a.x-.5)-Math.sin((5+5*Math.sin((a.puts_pixelOozeZoomRateY??1.0961)*a.q8))*a.y-.5));",
  "warp": "",
  "comp": ""
});
