# Virtual fluorescent instruments

Run `make dev` and open [VFD](http://localhost:7777/?preset=vfd). One library entry contains 33 families with 35 selectable layouts. The first two are the original green Observatório and amber Matriz, rebuilt with the shared optical engine. Select a variant from the studio or use a link such as [Horizonte](http://localhost:7777/?preset=vfd&vfd-model=horizon). Earlier vfd-* links select the corresponding variant.

## Camera modes

**Fixa** keeps the whole instrument in view. **VFD Rithym** incorporates automatic macro shots into both camera routes. [Variar](http://localhost:7777/?preset=vfd&vfd-model=mirror&vfd-camera=rithym) visits all 35 layouts. [Manter componente](http://localhost:7777/?preset=vfd&vfd-model=mirror&vfd-camera=rithym&vfd-route=single) varies the framing of the selected layout without changing the hardware. The camera follows musical energy and the shared beat estimate. Reduced motion keeps it still.

Each layout has five paths in `V.cameraMap` in `vfd-plates.js`. The path coordinates use the plate's 1200 × 540 artwork. Positions can be anchored to a meter, an arc or a fixed landmark. A wider establishing shot separates cycles of close-ups. The planner weighs recent energy, distance, change of scale and pan direction. It skips inactive meter bands and keeps a separate history for each instrument. See the [Portuguese camera brief](VFD-RITHYM.md).

On [Mirror](http://localhost:7777/?preset=vfd&vfd-model=mirror), click POP, ROCK or CLASSIC to shape the spectrum visually. LIVE emphasizes peaks, HALL leaves delayed trails and STAGE spreads energy across adjacent bands. The EQ and DSP labels bypass or restore their respective selections. These controls leave audio playback unchanged. Each bank holds its selection until changed or the preset is reloaded.

Click elsewhere on the display to cycle through FPS, local time, time with date and the default readout. The Leitura control sets the initial choice. The two classic variants also have bar, line and mirrored modes. Fita uses playback time when available and counts active audio time otherwise. Fase shows a correlation-derived angle only for stereo sources. The other readouts use the display clock, source metadata and measured frame rate.

Start with **Well Preserved**. Move the pointer across the stage to change the viewing angle. **Factory New** removes wear, bad contacts and chassis motion. **Vintage** increases wear, **Loose Contact** makes faults easier to observe, and **Overdrive** and **Experimental** raise the drive voltage and add transient effects. These are artistic simulations. The meters and counter are illustrative instruments, with no calibration to a DAC or recorded tape.

In Efeitos, Display envelhecido increases uneven phosphor wear and glass contamination. Mau contato briefly dims groups of active segments. They work independently and switching them off restores the chosen hardware profile. Reduced motion suppresses contact failures.

The shared VFD controls are stored per studio style. Emission drives the tube before scattering. Exposure scales the assembled image. Age, instability, vibration and artistic intensity multiply the profile settings. Only exceptional attacks above recent RMS peaks with a sharp spectral rise drive vibration, light pulse and glass ripple. Sustained bass and beat timing alone leave the assembly still. Set artistic intensity to zero to disable both. Reduced motion in the studio, the VFD controls or the OS slows the animation, lengthens the response and suppresses contact events, movement of the glass and flashes.

## Signal path

1. `vfd-core.js` maps the host detail magnitudes to 32 logarithmic bands with a spectrum fallback. The two extra meter channels use stereo RMS or the same mono level when stereo is unavailable. Phase uses correlation as a proxy. Attack, release, peak timers, positive flux, shared rhythm estimates and a 16-row delay line run on the analysis clock. Travel uses the existing scaled visual clock.
2. The amber matrix also analyzes 78 independent bands across its 104-column grid. Each factory in `vfd-plates.js` lays out fixed artwork once per seed. Each cell has a paint operation, bounds, linear RGB, ballast variation, response and a driver. The seeded supply model integrates active duty, group contacts and load. Three substepped damped oscillators move the plate, glass and chassis independently.
3. `vfd-optics.js` packs antialiased coverage into a guarded R8 atlas. One instanced draw adds linear radiance. A six-step reduction pyramid supplies local glow, glass diffusion and spill. The final pass applies mesh and filament shading, parallax, two displaced ghosts, transmission, a view-dependent strip light, surface contamination, grain and a common RGB highlight shoulder. The host warms up the program, targets and output before presenting the first frame. A variant switch replaces the atlas and cell drivers while retaining the WebGL context, WebGPU output and signal history. The host can lower the resolution while keeping the same plate. Smaller screens letterbox the physical instrument.
4. `vfd-output.js` binds settings and manages presentation. WebGL 2 is required. With EXT_color_buffer_float the scene and reductions use RGBA16F. The fallback stores reduced radiance in RGBA8 and compensates on output, with less precision and possible saturation. SDR uses an sRGB transfer curve. Crossfades and thumbnail draws use SDR.

The [reference brief](VFD-REFERENCIAS.md) maps each photo to a layout. Studio and Nocturne appear in the VU style row. Torre 10 is the spectral version of Torre. The UX face uses an absorptive LCD mask. Scope adds an XY trace from the stereo waveform with a delayed copy for mono. Its graticule stays visible with no samples.

Torre uses two 40-step columns and separate peak markers. Studio and Nocturne use continuous moving-coil needles with independent stops, damping and return springs. Both meter types use a relative zero at 0.18 RMS after sensitivity. These are artistic scales, unsuitable for calibration. The heater and individual patches retain heat during playback and cool under reduced load. Changing plates resets thermal history. Dust, light caught on unpowered segments and thermal color drift are artistic approximations.

Paleta offers original colors, four monochromes and four combinations for body, secondary, peak and overload markings. Luz de fundo adds uneven illumination under the glass using the palette color. Zero switches it off. Try 0.35 for a soft wash. The main settings panel exposes HDR and bezel brightness for all 15 variants. HDR → SDR indicates a fallback. A bezel setting of 1 restores the previous brightness. See the [HDR audit](HDR.md) for the other renderers.

Automatic HDR requires direct presentation, float buffers, a high dynamic range media query, WebGPU and a confirmed extended rgba16float canvas. The WebGL to WebGPU bridge encodes linear values from 0 to 8 with a square root in 8 bits per channel and decodes them in WGSL before applying the extended sRGB transfer curve. This can quantize shadows. The headroom slider limits the shoulder relative to reference white. Browser compositing, stage color filters and display settings can further limit brightness. The physical peak in nits is unknown. A rejected configuration or loss of the device returns to SDR. See [Chrome’s extended canvas notes](https://developer.chrome.com/blog/new-in-webgpu-129).

## Adding a plate

Register a factory before the first draw. Define a V.faces entry with glass width, height, corner radius, housing width, material and optional chamfer flag. The centre is (600, 270) and y increases downward. Place readout and calendar cells inside the instrument itself. The Carcaça selector overrides the original finish with brushed steel, wood, plastic, acrylic, painted metal or no housing. For example, this factory drives a left-channel arc with a separate marker.

```js
PutsVFD.plates.check = g => {
  for (let i = 0; i < 40; i++) {
    const angle = Math.PI * (1 + i / 40);
    g.arc(600, 390, 300, angle, angle + .065, 24,
      i < 34 ? 'mint' : 'gold', f => Number(f.bands[32] * 40 > i),
      1, { group: i >> 3, decay: .09 });
    g.arc(600, 390, 330, angle, angle + .065, 7, 'white',
      f => Number(f.peak[32] > 0 && Math.min(39, Math.floor(f.peak[32]*40)) === i));
  }
};
```

Use `box`, `poly`, `path`, `arc`, `label`, `character` or `segment([x,y,width,height], paint, color, driver, options)`. Include stroke widths in custom bounds. Drivers return a scalar and may read the previous cell level for hysteresis. Use a numeric constant for a steady lamp. Optional overrides include group, limit, attack and decay in seconds, wear and error. Reuse a closure per column for expensive calculations. Construct geometry only in the factory.

Append the ID to `PutsVFD.models` in `vfd-core.js`, add the corresponding label at the same index in `preset-settings.js` and add translations to `i18n.js`. Existing indices are stored in local settings. The single `presets/vfd.js` wrapper connects all variants to the host.

## Validation

- `node --test tests/*.test.cjs` includes silence, quiet levels, sudden attacks, peak hold, stereo separation, clock independence, seeded faults, group recovery, calm mode and finite geometry.
- With the dev server running, [the bench](http://localhost:7777/tests/vfd.html) uses synthetic FFT and stereo values without audio playback. With Chrome and the existing lab-src Playwright installation, run `node tests/vfd-browser.cjs`. It exports SDR images to `.dev/vfd/`, checks visible pixels, measures 30 queued draws with a final readback and 60 animation frames, exercises a mocked HDR query and fixed-point fallback, then checks the live app’s preset change, persisted hardware profile, fullscreen and resize. Batch times exclude display pacing. The simulated query checks API compatibility only.
- On an Apple M4 Pro with headless Chrome and Metal, the measured animation cadence was 60 Hz for Prototype 07 at 2560 × 1440 and about 54–58 Hz for Prototype 07, Spectral Terrain, Fine Dot and Magnetic Field at 3840 × 2160. The session advertised SDR. Validate extended highlights separately on HDR hardware against a reference white patch with stage filters disabled. Performance varies with presentation, power mode, other GPU work and browser.

## Design references

The collection uses original drawings. Research included the published descriptions for Posy’s [VFD Displays](https://www.youtube.com/watch?v=PkPSDOjhxwM) and [Segmented Displays](https://www.youtube.com/watch?v=RTB5XhjbgZA), [segment layouts and templates](https://github.com/upiir/posy_design_into_real_display) and [Technics SH-8066 photographs](https://www.ebay.com/itm/313882060191). Tape Counter explores alternate numeral construction with curved corners and an independent flag for 1. Exact hardware in the videos could not be confirmed.


### Refinamento de câmera, paletas e vidro

A rota alterna plano geral, macro leve (campo vertical mínimo de 92% da peça) e médio (62%). A cada 18 planos há uma oportunidade de detalhe mais fechado, apenas se o alvo for um indicador emissivo rastreável; escalas mecânicas e áreas sem rastreamento mantêm contexto. Os campos incluem componentes vizinhos, com centro limitado à abertura.

Paletas multicoloridas distribuem três paradas espaciais no fósforo principal, inclusive nas peças originalmente monocromáticas. A distribuição segue a largura da peça, ou a altura em peças verticais; cores auxiliares continuam seguindo sua função. As posições e cores ficam fixas na arte e são recalculadas apenas ao trocar a paleta. Original e opções monocromáticas permanecem disponíveis.

Glass blur usa ruído Perlin de gradiente em até três marcas alongadas e esparsas na superfície externa. A máscara varia com a seed e a peça, pode estar ausente, e não acompanha o áudio ou a tela. O desfoque local é mais leve e usa a textura de detalhe em macro, mantendo a maior parte do vidro nítida.
