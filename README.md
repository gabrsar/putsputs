# putsputs

Browser-local audio visualizer and coding playground. Static files, no build step.

## Workflow on macOS and Windows

Run these commands from the root of the Git checkout.

| Command | What it does |
| --- | --- |
| `make dev` | Starts or reuses the server at [localhost:7777](http://localhost:7777/). |
| `make test` | Runs the Node regression tests. |
| `make build` | Regenerates preset thumbnails and updates the JS/CSS cache keys in the static site. |
| `make commit MSG="Describe your change"` | Stages all changes, including new files, and creates a local commit. |
| `make deploy` | On a clean `main`, runs the tests and pushes to `origin/main`. GitHub Pages publishes from the push. |

Use GNU Make, Git, Node.js 22+, Python 3, and Chrome or Edge. No npm
installation is needed. On macOS, Apple Command Line Tools provide `make`
and Python must be available as `python3`. On Windows, use PowerShell and
install GNU Make (for example, `choco install make` from an administrator
terminal with Chocolatey). Open a new terminal and check that `make`,
`git`, `node`, and `python` are on PATH.

Start with `make dev` while editing. When the change is ready, run
`make build`, `make test`, check `git status --short`, run `make commit`
with a message, then run `make deploy`. If Git rejects a push because the
remote advanced, run `git pull --no-rebase origin main`, resolve any
conflicts, and rerun build and tests before trying deploy again.

For server status or shutdown, run `bash dev.sh --status` or
`bash dev.sh --stop` on macOS, and `.\dev.ps1 -Status` or
`.\dev.ps1 -Stop` on Windows. The managers use port 7777 and keep runtime
files under the ignored `.dev/` directory.

The **FFT Playground** reference script (`presets/fft-playground.js`) provides a minimal white FFT line on black with time, resolution and audio uniforms; no decorative animation or finishing pass.

Ace loads from its CDN. Legacy sketches load p5.js on demand. DM Sans and Space Grotesk are self-hosted
under their SIL Open Font Licenses in assets/fonts/.

## Radio directory

The country filter initially uses the explicit region in the browser locale.
If there is no region it starts worldwide. Country and genre each accept
multiple choices. Matches use any selected country and any selected genre.
No IP lookup or location permission is needed. [Twemoji Country Flags](https://github.com/talkjs/country-flag-emoji-polyfill)
is served locally with [its license](assets/fonts/twemoji-country-flags-LICENSE.md).

Opening Radios dynamically loads the directory module and country lists from [Radio Browser](https://api.radio-browser.info/)
and [IPRD](https://iprd-org.github.io/iprd/data_files/). The browser combines
the selected country's IPRD playlist with local picks and Radio Browser records.
The scrollable list starts with up to 50 matches and adds up to 50 more
near the end. It uses cached results before requesting another batch. The
Show more button remains available for keyboard navigation and retries.
A + after the count indicates more pages.
Up to eight recent country lists plus any additional active selections stay in memory.
No backend, API key or scheduled import is required.

Name searches filter locally and, after 400 ms with at least three characters,
send the query and selected country to Radio Browser for matches in batches of 50.
The count reflects matching entries. Playback depends on stream availability,
browser codec support and CORS permission for Web Audio.

The browser stores up to 32 directory responses in Cache Storage for 24
hours. On a network failure it can reuse a copy less than seven days old.
The tab keeps up to 32 name searches for 15 minutes and the 96 most recently
used pairs of logo and background bitmaps. Across page loads, HTTP caching
of the original images depends on the station's server.

Station buttons load HTTPS logos as they approach the visible list. One
image supplies the sharp badge next to the name and a blurred 16 × 8
pixel background. Missing images leave the
button plain and the Now playing card uses a radio icon. While the card is
open and the radio is playing, it checks the public KEXP, FIP or AzuraCast
metadata feed every 20 seconds for supported stream URLs. Artist and title
appear below the selected station button when available. If both are missing, hover over
the button or focus it with the keyboard for details.
Switching stations, pausing or hiding the panel stops the checks.
Metadata is independent of audio playback.

With the dev server running, `node tests/radio-catalogue-browser.cjs` checks the
integration in headless Chrome using local fixtures. `node tests/choices-browser.cjs`
checks the shared pickers in the visualizer, MilkDrop Lab and Instrumentos.

## MilkDrop Lab

Abra [MilkDrop Lab](http://localhost:7777/lab/) pelo link na biblioteca MilkDrop. As versões válidas salvas no navegador aparecem na biblioteca do PutsPuts sob a coleção MilkDrop. O editor e a biblioteca compartilham o domínio local.

No servidor local, **Exportar → Preparar publicação** grava uma cópia validada no catálogo `presets/lab-catalog.js`. Ela fica disponível ao recarregar o PutsPuts e tem um link `/?preset=lab-<id>`. O catálogo pode seguir o fluxo normal de revisão e publicação do repositório. Os rascunhos e o histórico do editor ficam no navegador.

As fontes do Lab ficam em `lab-src/`. Para atualizar o build estático em `lab/`, rode `npm ci --prefix lab-src` e `make lab`. O site serve esses arquivos com o servidor existente. [Documentação do Lab](lab-src/README.md)

## Fluorescent instruments

Open [VFD](http://localhost:7777/?preset=vfd) and select one of 33 variants. See the [engine guide](VFD.md) for profiles, plate authoring, HDR output and repeatable tests.

## Project layout

- `index.html`, `studio.css` and `studio-ui.js` provide the studio interface.
- `app.js` connects the input, editor and active renderer. `render-quality.js` adapts
  resolution and shader detail, and `visual-transition.js` runs the crossfade.
- `player.js`, `audio-groups.js` and `rhythm-analysis.js` handle playback and analysis.
  `capture.html` and `capture-host.js` handle audio sharing in a separate window.
- `presets/` contains the visual code and `preset-previews.js` renders gallery cards.
  `tests/` contains regression checks.

## Three ways to explore

- **Primeira visita** explains the app and offers a no-permission visual demo.
- **Quero brincar** focuses on music, visual selection, shuffle and sound controls.
- **Laboratório completo** exposes code, FFT, individual bands, seeds and local presets.

Checkboxes on preset cards control shuffle eligibility. Manual selection remains possible.
Shuffle draws from enabled presets without repeating within a cycle. Timing is randomized;
sustained changes in energy/timbre may advance a transition, with a minimum dwell time.
Crossfades use independent image buffers to preserve each visual’s feedback.

## Paleta dinâmica

Em **Cor → Paleta do palco → Dinâmica**, cada visual escolhe o que compartilha uma cor. Em Rabiscos, todas as hachuras de uma figura usam a mesma tinta. No bordado, a cor acompanha o fio. Os visuais sem suporte usam a paleta original.

A anotação `// @element-color 205` define o matiz principal em graus. A semente varia esse centro em até 20°. Identificadores vizinhos percorrem tons próximos do centro. Para uma coleção, use uma lista de matizes na ordem dos modelos, como `// @element-color 205 165 27`.

- Em GLSL, coloque a anotação depois da precisão de `float`. Passe um identificador estável para `elementColor(id, corOriginal)`. Use `elementColor(id, corOriginal, true)` para destacar uma camada com o tom complementar.
- Em JavaScript, `a.elementHue?.(id) ?? matizOriginal` devolve um matiz em graus. Use `a.elementHue?.(id, true)` para o tom complementar. Para uma pincelada persistente, peça `a.elementHue?.()` ao começar e guarde o resultado com ela.

## Recording a visual

Click the red button beside the audio selector to record the visual with the
active audio source. Hover over the button to see the recording format. The
recorder prefers MP4, then tries WebM, MKV and Ogg video. If recording is
unavailable, hover over or focus the crossed-out button to find out why.
Click the stop icon or timer to download the video. The file
includes a small putsputs watermark in the lower right and excludes interface
controls. The recording follows player volume and mute. Microphone and shared
audio go directly to the recorder without playing through the speakers.
Pausing the visual or hiding the tab pauses recording.

The recorder targets 30 fps and fits the initial stage into 1920 × 1080
(1080 × 1920 in portrait). While recording, Auto keeps rendering at or below
the display's native resolution. Manual quality settings stay in effect.
The recorder uses local IndexedDB storage to reduce memory use on long takes.
It removes each temporary entry after reading the file reference and keeps
new data in memory if storage is unavailable.

Run `node tests/visual-recorder-browser.cjs` with
the development server running to check MP4 and WebM downloads and the
unavailable state in Chrome.

## Audio

Use Chrome/Edge for shared tab/system audio. The browser must offer audio for the
selected source; enable its share-audio checkbox. Keep the capture window open.
It analyzes audio locally and uses a same-origin BroadcastChannel to supply FFT data.
Reloading the main window preserves this connection; closing/reloading capture ends it.
Microphone and local audio-file playback are also available. Choose **Synthetic signal**
in the audio selector to animate the current visual without playback or capture.

On localhost:7777 the visualizer skips the intro and restores the last audio
source. The first visit uses **Synthetic signal** when there is no saved source.
A [sample link](http://localhost:7777/?preset=fft-playground&track=sem-chao)
opens with that catalog track selected, even on a first visit. The browser may
require a tap to enable sound. Opening a second preview leaves the first
playing until a click, tap, key press or scroll in the new preview. Focus and
hover alone do nothing. An intentional pause persists until you resume playback.

Tabs in one Chrome profile can follow the same playhead. Separate profiles keep
their own history. The development server coordinates playback between them
using temporary page IDs and receives no music, file names or station URLs.
Run `node tests/local-playback-browser.cjs` to check both cases.
Use [`?audio=auto`](http://localhost:7777/?audio=auto) to test the public site's
startup behavior. Explicit tutorial links still work.

The player remembers the last track, station, ambient mix or synthetic signal in this browser,
along with the playback position, volume, mute and pause settings. Stations
reconnect live. Only files saved with “Guardar neste navegador” survive closing
the player. Temporary files can follow playback to another open tab.

On the public site, when another tab opens, the first keeps playing until
the new one can start. The audio fades across for 450 ms. If autoplay is
blocked, click the play button in the new tab to complete the switch.
Run `node tests/playback-session-browser.cjs` with the development server
running to check this behavior in a separate, muted Chrome profile.

## Privacy and local presets

The current built-in visual and its seed, speed, brightness and quality stay in
the URL, including after automatic transitions. The URL and share button also
include the selected sample's catalog ID as `track`. Hover previews leave it
unchanged. Switching to a different kind of audio removes it.
The address bar and Share use a self-contained `?p=A…` code by default.
Turn off **Use short links** in About to see and share the full parameters.
This preference stays on the device. Both formats work without a redirect
service. The dictionaries and default groups in `link-code.js` are part of
the link format. Append new IDs without changing existing ones.
Shared links open that visual with the sequence held. The share button uses
the native share sheet, with clipboard and selectable-link fallbacks. Local
presets and edited code are not embedded or executed from URLs; export those
through the existing preset tools.

Audio stays on the device. Only an explicit video recording saves it. Editor code, saved presets,
selection settings and seeds stay in browser storage. No analytics are added.
Custom JavaScript executes the code the user loads. The third-party p5.js/Ace libraries use CDNs; fonts are self-hosted.

Local storage is scoped to a browser profile **and origin**. Export the JSON library to
transfer presets between localhost, WebStorm and the public site. Export `.js` for a single
code body. JSON/JS imports validate before updating the library. A failed save/import
preserves existing saved presets. Starting to edit pauses shuffle and file watching.

## Preset API

Each `.js` in `presets/` is the body of `draw(p,a,s)`:

- In legacy sketches, `p` is the p5 instance. `s`: state until the next apply.
- `a.time`, `a.elapsed`, `a.dt`, `a.frame`, `a.fps`.
- `a.seed`, `a.rand(min,max)`; seed also resets p5 random/noise generators.
- `a.mouse`: position, normalized position, velocity, acceleration, click/press/release.
- `a.keyboard.down/pressed/released(key)`; input ignores editable controls.
- `a.clock`: local browser date/time fields.
- `a.groups`: selected frequency grouping; `db`, `magnitude`, `hit`, `level`, etc.
- `a.music`: rolling-window energy, trend, direction, timbral centroid, volatility and pulse.
- `a.renderScale`: stable resolution choice; `a.showHUD`: laboratory-mode diagnostics.

`state.dispose` releases offscreen canvases and per-preset input listeners on transitions.
Preset errors stop that visual and show a recoverable message; audio remains connected.
The main history uses fixed time coordinates; performance culls only its faded oldest tail.

## Validation

Shader presets share `avsShaderAudio(a,s)` from `music-window.js`. It keeps
per-renderer band envelopes (45 ms attack / 320 ms release), transient tails,
a slow phrase envelope, timbral center, stereo pan and an integrated motion clock.
Disabled bands fade out; band sensitivity follows `groups.level`. These are
frequency-region heuristics, not instrument separation or beat/BPM detection.
Direct WebGL shaders receive `iBands`, `iAttack`, `iPhrase` (energy, center,
pan, trend) and `iMotion` through `avsShaderUniforms`. Julia and Mandelbrot use
the same envelopes with bounded camera motion. The tunnel stores the present
at history index zero and moves older events toward the vanishing point.

The shader signal also carries twelve log-spaced frequency regions and eight
bounded spatial events (age, intensity, broad region and stereo-influenced
position). Events expire after eight seconds and have per-region cooldowns;
each preset interprets them in its own materials rather than overlaying a
shared pulse shape. Flames advect buoyant plumes, laser diffraction scans dot
orders, nebula filaments ionize, fractals highlight their orbit traps, city
antennas signal, and individual stars develop spectral wakes.
Accumulated energy and transient activity drive a continuous minute-scale
journey. Each preset interprets this separately: open volumetric octogram
frames, fractal orbit-trap filigree, smoke and embers at different depths,
nebular transmittance, diffraction ghosts, laser galleries and city fog.

The solid shader corridor has no finite depth cap; high-frequency distant ribs
fade at subpixel scale. The octogram near volume continues into analytic distant
frames. Prism and Hyperdrive converge below pixel scale with darker distant
walls, instead of showing a large terminal opening.

Negroni preserves the original amber rectangle composition in WebGL2. New
beveled glass rails grow from the center on a slow clock independent of audio;
twelve additional near layers keep them alive until they leave the viewport.
Music excites damped motion, ripples and illumination in the background only.

Exponential Canvas2D feedback also uses `avsDecayHistory` before fresh marks.
It removes the 8-bit rounding floor at a fixed 60 Hz cadence so old dark marks
actually disappear. Permanent drawing surfaces are excluded. Clicking a visual
name selects and copies it; the UI remains visible while it is focused or
selected. The idle dissolve lasts four seconds, with reduced-motion support.

`shader-luminous-corridor.js` adapts the repeated-box corridor excerpt supplied
by the user, authored by Jan Mróz (jaszunio15), under
[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Changes include
column-stable periodic boxes, reduced neighbor searches, a stable camera,
twelve audio regions and spatial musical echoes. Attribution also appears in
the editable preset and its library description. `shader-warp-stars.js` is an
original cinematic warp starfield, with no Star Trek artwork or source assets.

Run the automated regression suite with `make test`.
Tests cover band boundaries, fixed dB scaling, rolling trends, every bundled preset with
regrouping and resize, bounded fractal camera motion, atomic local saves and asset wiring.
GPU appearance, browser audio permissions and actual frame rates require browser checks.

The library includes original reinterpretations of AVS Bass Spin, Dot Plane, Scope Star and
Roto Blitter, plus moire, polar, kaleidoscope, fire, fractal, Lorenz and landscape visuals.
References are linked in the upper-right About menu; these are not binary AVS preset conversions.

## Immersive stage and sequence

Space pauses or resumes playback and animation together. The player fades into a stereo
reverb tail as the visual slows down. For microphone and shared audio, Space controls
only the visual. Shift + Space toggles automatic preset switching. The sequence button
shows its current action; Random selects another enabled visual. Fullscreen controls use
transparent blurred glass and hide after 3.2 seconds without input; pointer movement or
keyboard input brings them back. Open dialogs and keyboard-focused controls stay usable.

The twin Lorenz attractors use independent left/right analyzers for live files, examples,
and shared audio. The portable silent preview contains mono analysis, so it falls back
to the combined signal until real stereo audio is connected.

The collection includes optical illusions, Perlin flow fields, woven fabric variations,
psychedelic kaleidoscopes, shader-supersampled fractals and independent per-preset bloom
histories. Preset code remains editable and importable.

## Capture and visual previews

Computer audio opens an animated guide in the main page, then the native browser picker. Audio availability depends on browser and operating system; video-only captures are rejected with guidance. External capture hides file transport controls.

Library cards display static WebP snapshots. Moving the pointer over a card changes the variant image without running a second visualizer. Automatic timing supports musical/dynamic changes and exact intervals through 30 minutes. Credits live in the header; page scrolling is confined to panels.


## Product interface

The compact layout keeps the canvas and playback controls inside the mobile viewport, including landscape and safe areas. Play/Create open scrollable panels; the Visuals library and audio source picker remain separate contextual controls. The language menu detects browser preferences by default and persists an explicit choice locally. Code, filenames, personal presets and song titles stay unchanged.

The default sample is the first movement of Beethoven's Symphony No. 5, performed by the Skidmore College Orchestra and released into the public domain. The catalog also includes Kevin MacLeod tracks under CC BY 4.0. See `assets/audio/LICENSE.txt` and the in-app credits. Audio files load when selected, and the initial silent visual uses a precomputed analysis of the default recording. Tap the animated sound prompt to start actual audio playback.

Automatic rendering limits pixel density and backs off expensive WebGL resolution after sustained slow frames. The preset library requests nearby static thumbnails and leaves the stage at its normal cadence. Higher quality can be selected explicitly in Play.

Computer/tab audio requires HTTPS and a browser that exposes screen capture with an audio track. The source must be selected by the user in the native browser picker with Share audio enabled. Firefox/mobile/OS combinations may not offer this; local music files remain available. Capture cancellation keeps the existing audio source. Shared audio is analyzed without connecting it to the speakers again, avoiding echoes.

## Live rhythm infrastructure

`rhythm-analysis.js` exposes `window.RollingRhythm` and the shared `window.avsRhythm`. Analysis runs once per audio update, before the visual speed control, from past/current FFT-region changes only. No track pre-analysis, dependencies or future audio is required.

Every visual receives `a.rhythm`: `bpm` (estimated 60–180), `confidence` (0–1), `tempoTrend` (-1–1), `direction` (`accelerating`, `decelerating`, `steady`, `unknown`), `energy`, `energyTrend`, `onset`, `activity`, `speed`, `windowSeconds` and `sampleCount`. The bounded rolling buffer keeps 12 seconds at 30 Hz; periodicity is estimated twice per second over the latest 6.5 seconds. BPM needs several seconds of periodic attacks, can have half/double-tempo ambiguity, and must be interpreted with confidence. A louder passage alone is not a tempo increase.

The shared visual clock integrates `a.rhythm.speed` smoothly alongside the user's speed slider, so Canvas and WebGL presets already use the analysis. `a.analysisTime` / `a.analysisDt` retain unscaled audio-analysis timing. Low-confidence passages use average intensity for motion instead of inventing a beat. Existing geometries, palettes and immutable visual histories are preserved.

Shaders using `avsShaderUniforms` can declare `uniform vec4 iRhythm;` (BPM, confidence, tempo trend, average intensity). The existing editable preset architecture and minimal FFT Playground remain unchanged. Test with `node --test --test-isolation=none tests/rhythm-analysis.test.cjs`; browser regression pages run on the existing server at port 7777.


## Preset thumbnail generation

`make build` reuses the local server and renders the bundled presets to
`assets/previews/*.webp`. Set the `PUTSPUTS_BROWSER` environment variable
to the absolute path to a Chromium executable if Chrome or Edge is installed
in a custom location. The generator also writes individual model and GLSL choice images under
`assets/previews/variants/`. The gallery reads `choices.json` when opened.
`renders.json` tracks source fingerprints for incremental generation. Run
`node scripts/render-previews.cjs` with the official server running to update
only the thumbnails. Imported visuals use bounded in-memory snapshots of
their first playback in this tab.

The existing `deploy.sh` and `deploy.ps1` launchers still support the
combined workflow of building, committing, testing, and pushing.

### Painéis para tocar ao vivo

Veja [como tocar, registrar e testar os controles de cada visual](PAINEIS-DJ.md), incluindo os gestos temporários, as modulações e as fórmulas MilkDrop.

### Shaders GLSL editáveis

Em **Criar → Novo shader**, o editor abre um fragment shader GLSL ES 3.00.
O host WebGL 2 fornece `iTime` (segundos do relógio visual), `iResolution`
(largura, altura e escala do framebuffer) e `iAudio` (textura de uma linha com
os bins do FFT normalizados). O preset pode declarar apenas os uniforms que usar.

Um comentário depois de um `uniform float` cria um controle deslizante.
Os quatro números são mínimo, máximo, passo e valor inicial:

```glsl
uniform float brilho; // @slider 0.1 2 0.05 1
```

Aplicar compila o programa. Mover o controle atualiza o uniform e o valor no
código. Salvar cria uma entrada na biblioteca deste navegador e Exportar código
gera um arquivo `.frag`. O JSON da biblioteca também preserva os ajustes.

O loop nativo executa GLSL e presets JS que declaram
`// @putsputs-native-host-v1`. Para esses scripts, `p` fornece as dimensões e
o contexto 2D do palco, e `a` e `s` seguem o contrato de áudio e estado.
Scripts p5 usam o runtime legado carregado sob demanda. Recursos criados pelo
preset devem ser liberados em `s.dispose`.

O visual **Fogo** reúne fogo volumétrico, pixels, vórtices e dois braseiros.
O link `/?preset=doom-fire` abre o Braseiro. O Braseiro experimental
permite comparar a mesma simulação inteira de calor
(240 × 144, 30 passos por segundo visual) em WebGL 2 e WebGPU. Abra
`/?preset=fire-pilot` ou `/?preset=fire-pilot&fire=gpu`. O segundo caminho
usa WebGL 2 enquanto inicializa o dispositivo ou se WebGPU estiver indisponível.

### Presets MilkDrop

Em **Visuais → MilkDrop**, explore os clássicos com miniaturas dos próprios
presets. Passe o mouse pelos cartões para ver imagens das variantes. A seleção vem do
[pacote padrão do Butterchurn](https://github.com/jberg/butterchurn-presets).
Os autores aparecem na biblioteca e o nome completo consta no código de cada preset.

Abra **Criar → Importar código** e escolha um arquivo `.milk`. A conversão
acontece no navegador e abre um sketch editável que pode ser salvo na biblioteca
ou exportado como `.js`. Para experimentar, selecione **MilkDrop · Vórtice de
vidro** na biblioteca. Ele usa o áudio já disponível no PutsPuts.

Em **Visuais → Presets MilkDrop → Adicionar arquivos .milk**, selecione vários
arquivos para criar cards no filtro **MilkDrop**. As prévias são geradas quando
os cards entram na área visível. Os presets importados ficam neste navegador.


A reprodução usa [Butterchurn 2.6.7](https://github.com/jberg/butterchurn) e
a importação usa o
[milkdrop-preset-converter 0.1.2](https://www.npmjs.com/package/milkdrop-preset-converter).
O conversor aceita equações e shaders MilkDrop 2 compatíveis com Butterchurn.
Presets que dependem de texturas externas podem ter aparência diferente.

O botão **Explorar acervo do projectM** carrega a árvore do commit definido em
`milkdrop.js` pela API do GitHub. Os arquivos `.milk` vêm desse mesmo commit,
sob demanda, para as prévias e a reprodução. Em localhost, se a árvore remota
estiver indisponível, o servidor pode oferecer a cópia em `.dev/milkdrop`.
