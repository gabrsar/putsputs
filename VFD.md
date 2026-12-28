# Virtual fluorescent instruments

Run `make dev` and open [VFD](http://localhost:7777/?preset=vfd). One library entry contains 32 families with 37 selectable layouts. [Fenolite](http://localhost:7777/?preset=vfd&vfd-model=fenolite) adds four views of a stereo LED board. The automatic camera tour still covers the 33 fluorescent layouts. The first two are the original green Observatório and amber Matriz, rebuilt with the shared optical engine. Select a variant from the studio or use a link such as [Horizonte](http://localhost:7777/?preset=vfd&vfd-model=horizon). Earlier `vfd-*` links select the corresponding variant. The old `canopy` and `mirror` links and saved slots open Prism 70.

**Zoom** starts at 85%. **Aleatório** picks a different intermediate framing (65%, 75% or 85%) and saves the resulting percentage in the current style. At 100%, a small margin surrounds the glass. The larger zooms still pan with the pointer.

[Pontos](http://localhost:7777/?preset=vfd&vfd-model=fine) draws two opposing amber sweeps. Bass, mids and the local spectrum shape the traces. The two rows under the clock show the left and right channel levels.

## Frentes hi-fi

| Modelo | Construção e controles |
| --- | --- |
| [Matriz](http://localhost:7777/?preset=vfd&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&vfd-model=pixel-matrix&vfd-camera=rithym&vfd-route=single) | Duas fileiras de alturas diferentes separam análise, memórias e nível. |
| [Prism 70](http://localhost:7777/?preset=vfd&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&vfd-model=prism&vfd-camera=rithym&vfd-route=single) | O espectro curvo mostra 19 bandas com picos independentes. Dois arcos indicam os níveis L/R. Clique nas legendas de EQ e DSP no vidro. |
| [RX 90](http://localhost:7777/?preset=vfd&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&vfd-model=receiver&vfd-camera=rithym&vfd-route=single) | Laterais de madeira, seis entradas em linha, três ajustes menores e um único volume graduado. |
| [Fita](http://localhost:7777/?preset=vfd&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&vfd-model=deck&vfd-camera=rithym&vfd-route=single) | Porta fumê, transporte metálico, teclas auxiliares e ajuste de gravação à direita. |

Os links mantêm o componente na câmera Rithym. O app exibe só o vidro. Na bancada de testes, **Fixa → Zoom 50%** revela a frente completa. Os botões físicos são cenográficos. A opção **Controles do aparelho** oculta as peças e inscrições, mantendo a mesma carcaça. Trilogy 19 conserva o vidro contínuo sem teclas.

Cada composição em `V.panels` usa a origem no centro do vidro e Y positivo para baixo. As coordenadas individuais alimentam o atlas e os testes. O shader recebe até oito grupos, com o passo positivo para fileiras e negativo para colunas. Só a tecla mais próxima de cada grupo recebe relevo por fragmento. Rode `node tests/vfd-panels-browser.cjs` com o servidor ativo para conferir as peças, a visibilidade e os links.

## Fotografia do aparelho

Na [abertura de Trilogy 19](http://localhost:7777/?preset=vfd&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&vfd-model=trilogy&vfd-camera=rithym), a sequência começa com o vidro contínuo e a lateral do gabinete em perspectiva. Quando o sinal permite, os detalhes seguintes acompanham o Relevo, o visor junto ao volume do RX 90, o carretel da Fita, o ponteiro do VU Studio e as colunas do Prism 70. O plano de conjunto seguinte mostra o Iso. A opção **Manter componente** percorre os detalhes do aparelho escolhido.

Em **Fixa**, use 100% para o recorte de produto e 50% para revelar as laterais, o tampo e o apoio. No [RX 90](http://localhost:7777/?preset=vfd&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&vfd-model=receiver), o detalhe 5 enquadra o mostrador através do primeiro plano desfocado. Na Fita, o detalhe 5 mostra a tecla PLAY quando disponível.

`V.portraits` guarda a pose, profundidade e luz de cada gabinete. O eixo Z local entra pela frente. A projeção e sua inversa são compartilhadas entre o fragmento, `renderer.project` e `renderer.pick`. A distância axial do raio determina a nitidez do depósito, da grade, do vidro e dos controles. A abertura zero recupera a profundidade de campo máxima. A caixa e os comandos usam interseções e coberturas analíticas. O fundo de estúdio e a penumbra sobre o apoio são aproximações em tempo real.

Com o servidor ativo, execute `node tests/vfd-photography-browser.cjs` para verificar os limites dos gabinetes nas duas orientações, a projeção de cliques e os controles ocultos. Rode `node tests/vfd-credits-browser.cjs` para verificar a recomendação de [VFD Displays, de Posy](https://www.youtube.com/watch?v=PkPSDOjhxwM) no visual e nos créditos do app.

## Camera modes

**Fixa** centres the glass. In the hardware bench, 50% zoom fits the whole chassis in the frame. Switching off **Carcaça** or setting **Brilho da borda** to zero leaves only the glass and disables the transport close-up. **Controles do aparelho** can hide the physical controls independently while the housing is visible. In **Configurações avançadas → Animação → Detalhe fixo**, choose 1–5 to hold a close-up while the meters run. The first detail on Trilogy follows the channel indicator on entry. The fifth on Fita looks at the PLAY key when the controls and housing are visible. **VFD Rithym** incorporates automatic macro shots into both camera routes. [Variar](http://localhost:7777/?preset=vfd&vfd-model=prism&vfd-camera=rithym) visits all 33 layouts. [Manter componente](http://localhost:7777/?preset=vfd&vfd-model=prism&vfd-camera=rithym&vfd-route=single) varies the framing of the selected layout without changing the hardware. The camera follows musical energy and the shared beat estimate. Visual speed controls travel within each shot. Cuts stay on the audio clock. When no source is connected, the camera previews the route. Silence in a connected source holds the shot.

**Reduzir movimento** slows the camera and removes fast transitions and flashes. With system motion reduction active as well, the camera cuts between stationary views. The VFD’s own **Movimento e flashes → Reduzidos** locks the selected view. Manual camera and route choices persist across styles and visits to the library. A shared link overrides them for that visit.

Each layout has five paths in `V.cameraMap` in `vfd-plates.js`. The path coordinates use the plate's 1200 × 540 artwork. Positions can be anchored to a meter, an arc or a fixed landmark. Each cycle starts with a wide shot followed by five close-ups framed at the scale of their subjects. The planner weighs recent energy, distance, change of scale and pan direction. It skips inactive meter bands and keeps a separate history for each instrument. See the [Portuguese camera brief](VFD-RITHYM.md).

On [Prism 70](http://localhost:7777/?preset=vfd&vfd-model=prism), click POP, ROCK or CLASSIC to shape the spectrum visually. LIVE emphasizes peaks, HALL leaves delayed trails and STAGE spreads energy across adjacent bands. The EQ and DSP labels bypass or restore their respective selections. These controls leave audio playback unchanged. Each bank holds its selection until changed or the preset is reloaded.

Click the glass to cycle through the readouts supported by the selected layout. The decorative transport keys have no effect on playback or readouts. The Leitura control sets the initial choice. The two classic variants also have bar, line and mirrored modes. Fita uses player time when available, simulates elapsed time in demo mode and resets without a transport. Fase shows signed L/R correlation from −1 to +1 on an open arc and a numeric readout. Mono and missing channels leave the scale inactive. The other readouts use the display clock, source metadata and measured frame rate.

Start with **Well Preserved**. Move the pointer across the stage to change the viewing angle. **Factory New** removes wear, bad contacts and chassis motion. **Vintage** increases wear, **Loose Contact** makes faults easier to observe, and **Overdrive** and **Experimental** raise the drive voltage and add transient effects. These are artistic simulations. The meters and counter are illustrative instruments, with no calibration to a DAC or recorded tape.

In Efeitos, Display envelhecido increases uneven phosphor wear and glass contamination. Mau contato briefly dims groups of active segments. They work independently and switching them off restores the chosen hardware profile. Reduced motion suppresses contact failures.

The shared VFD controls are stored per studio style. Emission drives the tube before scattering. Exposure scales the assembled image. Age, instability, vibration and artistic intensity multiply the profile settings. Only exceptional attacks above recent RMS peaks with a sharp spectral rise drive vibration, light pulse and glass ripple. Sustained bass and beat timing alone leave the assembly still. Set artistic intensity to zero to disable both. Reduced motion in the studio, the VFD controls or the OS slows the animation, lengthens the response and suppresses contact events, movement of the glass and flashes.

### Inspeção em macro

Em **Filtros → Plano focal**, alterne entre **Fósforo** e **Grade elétrica**. Com **Abertura** em zero, os dois planos ficam nítidos. Aumentar a abertura reduz a profundidade de campo. Em **Manual**, a **Distância de foco** vai de 0 (fundo) a 1 (grade ou ponteiro) e 2 (vidro). O aparelho determina os nomes dos planos. Observe a **Expansão do depósito** no foco traseiro. O valor zero preserva o desenho nominal e o valor 1 é o padrão. O controle é independente do halo.

## Signal path

1. `vfd-core.js` maps the host detail magnitudes to 32 logarithmic bands with a spectrum fallback. Panels with printed frequencies use separate bands with geometric crossovers and summed bin power. The two extra meter channels use stereo RMS or the same mono level when stereo is unavailable. The correlation meter smooths the two channel powers and their cross product over 160 ms before normalization. Attack, release, peak timers, positive flux, shared rhythm estimates and a 16-row delay line run on the analysis clock. Travel uses the existing scaled visual clock.
2. The amber matrix also analyzes 78 independent bands across its 104-column grid. Each factory in `vfd-plates.js` lays out fixed artwork once per seed. Each cell has a paint operation, bounds, linear RGB, ballast variation, response and a driver. The seeded supply model integrates active duty, group contacts and load. Three substepped damped oscillators move the plate, glass and chassis independently.
3. `vfd-optics.js` packs antialiased coverage into a guarded R8 atlas. One instanced draw adds linear radiance. A six-step reduction pyramid supplies local glow, glass diffusion and spill. The final pass applies mesh and filament shading, parallax, two displaced ghosts, transmission, a view-dependent strip light, surface contamination, grain and a common RGB highlight shoulder. The host warms up the program, targets and output before presenting the first frame. A variant switch replaces the atlas and cell drivers while retaining the WebGL context, WebGPU output and signal history. The host can lower the resolution while keeping the same plate. Smaller screens letterbox the physical instrument.
4. `vfd-output.js` binds settings and manages presentation. WebGL 2 is required. With EXT_color_buffer_float the scene and reductions use RGBA16F. The fallback stores reduced radiance in RGBA8 and compensates on output, with less precision and possible saturation. SDR uses an sRGB transfer curve. Crossfades and thumbnail draws use SDR.

Each housing finish samples a shared mipmapped grain texture in physical part coordinates. Camera distance, focus and motion blur determine the detail level. Run `node tests/vfd-housing-browser.cjs` with the local app running to check flicker across five finishes and verify that grain stays aligned during a pan.

The [reference brief](VFD-REFERENCIAS.md) maps each photo to a layout. Studio and Nocturne appear in the VU style row. Torre 10 is the spectral version of Torre. The UX face uses an absorptive LCD mask. Scope plots R−L horizontally and L+R vertically with one gain per sweep. Identical channels draw a vertical line, opposite channels a horizontal line, and equal sine waves in quadrature a circle. A single waveform switches to a triggered mono time sweep. Changing axes clears the trace. In silence the phosphor fades and the graticule stays visible.

Torre uses two 40-step columns and separate peak markers. Studio and Nocturne use continuous moving-coil needles with independent stops, damping and return springs. Zero is relative to a normalized amplitude of 0.35 after sensitivity, using RMS for moving coils and peak amplitude for Torre. These are artistic scales, unsuitable for calibration. The heater and individual patches retain heat during playback and cool under reduced load. Changing plates resets thermal history. Dust, light caught on unpowered segments and thermal color drift are artistic approximations.

Paleta offers original colors, four monochromes and four combinations for body, secondary, peak and overload markings. Luz de fundo adds uneven illumination under the glass using the palette color. Zero switches it off. Try 0.35 for a soft wash. The main settings panel exposes HDR and bezel brightness for all 33 variants. HDR → SDR indicates a fallback. A bezel setting of 1 restores the previous brightness. See the [HDR audit](HDR.md) for the other renderers.

Automatic HDR requires direct presentation, float buffers, a high dynamic range media query, WebGPU and a confirmed extended rgba16float canvas. The WebGL to WebGPU bridge encodes linear values from 0 to 8 with a square root in 8 bits per channel and decodes them in WGSL before applying the extended sRGB transfer curve. This can quantize shadows. The headroom slider limits the shoulder relative to reference white. Browser compositing, stage color filters and display settings can further limit brightness. The physical peak in nits is unknown. A rejected configuration or loss of the device returns to SDR. See [Chrome’s extended canvas notes](https://developer.chrome.com/blog/new-in-webgpu-129).

## Adding a plate

Register a factory before the first draw. Define a V.faces entry with glass width, height, corner radius, bezel width, material and optional chamfer flag. Add a V.cabinets entry with full chassis dimensions and its centre relative to the glass. The optional shot width, height and centre set the resting crop independently. The centre is (600, 270) and y increases downward. Place readout and calendar cells inside the instrument itself. The Carcaça selector overrides the original finish with brushed steel, wood, plastic, acrylic, painted metal or no housing. For example, this factory drives a left-channel arc with a separate marker.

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

Append the ID to `PutsVFD.modelSlots` in `vfd-core.js`, add the corresponding label at the same index in `preset-settings.js` and add translations to `i18n.js`. Existing indices are stored in local settings. Keep retired slots reserved and map their links with `canonicalModel`. The camera and tests use the filtered list in `PutsVFD.models`. The single `presets/vfd.js` wrapper connects all variants to the host.

## Validation

- Run `node tests/vfd-macro-browser.cjs` for focus, coverage and material checks and `node tests/vfd-camera-browser.cjs` for shots and routing.

- `node --test tests/*.test.cjs` includes silence, quiet levels, sudden attacks, peak hold, stereo separation, clock independence, seeded faults, group recovery, calm mode and finite geometry.
- With the dev server running, [the bench](http://localhost:7777/tests/vfd.html) uses synthetic FFT and stereo values without audio playback. With Chrome and the existing lab-src Playwright installation, run `node tests/vfd-browser.cjs`. It exports SDR images to `.dev/vfd/`, checks visible pixels, measures 30 queued draws with a final readback and 60 animation frames, exercises a mocked HDR query and fixed-point fallback, then checks the live app’s preset change, persisted hardware profile, fullscreen and resize. Batch times exclude display pacing. The simulated query checks API compatibility only.
- On an Apple M4 Pro with headless Chrome and Metal, the measured animation cadence was 60 Hz for Prototype 07 at 2560 × 1440 and about 54–58 Hz for Prototype 07, Spectral Terrain, Fine Dot and Magnetic Field at 3840 × 2160. The session advertised SDR. Validate extended highlights separately on HDR hardware against a reference white patch with stage filters disabled. Performance varies with presentation, power mode, other GPU work and browser.

## Design references

The collection uses original drawings. Research included the published descriptions for Posy’s [VFD Displays](https://www.youtube.com/watch?v=PkPSDOjhxwM) and [Segmented Displays](https://www.youtube.com/watch?v=RTB5XhjbgZA), [segment layouts and templates](https://github.com/upiir/posy_design_into_real_display) and [Technics SH-8066 photographs](https://www.ebay.com/itm/313882060191). Tape Counter explores alternate numeral construction with curved corners and an independent flag for 1. Exact hardware in the videos could not be confirmed.


### Refinamento de câmera, paletas e vidro

Cada ciclo começa com o plano geral e percorre cinco detalhes. A câmera acompanha a tendência das barras e dos ponteiros em intervalos de meio segundo. Em oscilações fortes, ela abre o plano uma vez e espera perto dos picos recorrentes. O foco automático permanece no fósforo, no ponteiro ou na tecla durante o plano. Para inspecionar a grade, selecione **Grade elétrica**. A duração dos planos acompanha a batida mesmo em câmera lenta. Em trechos de volume baixo, o limiar de seleção dos detalhes acompanha a energia do sinal.

Paletas multicoloridas distribuem três paradas espaciais no fósforo principal, inclusive nas peças originalmente monocromáticas. A distribuição segue a largura da peça, ou a altura em peças verticais; cores auxiliares continuam seguindo sua função. As posições e cores ficam fixas na arte e são recalculadas apenas ao trocar a paleta. Original e opções monocromáticas permanecem disponíveis.

Glass blur usa ruído Perlin de gradiente em até três marcas alongadas e esparsas na superfície externa. A máscara varia com a seed e a peça. As marcas permanecem no vidro quando a imagem ou o áudio mudam. O desfoque local é mais leve e usa a textura de detalhe em macro, mantendo a maior parte do vidro nítida.
