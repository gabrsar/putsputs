# PutsPuts: shared development conventions

## Official project
- Work in this existing repository: `C:/Users/Biel Gato/Documents/projects/putsputs`.
- Official Git remote: `https://github.com/gabrsar/putsputs.git`; `CNAME`: `putsputs.com`.
- Preserve local changes from all sessions. Read the latest files before editing. Coordinate overlapping changes with the relevant chat when authorized by the user.
- Never create another clone, worktree, copy or experimental project without explicit authorization. Do not deploy, push or publish without authorization.

## Single local server
- The ONLY development port is **7777**. The ONLY user-facing local origin is **http://localhost:7777/**. Never fall back to another port or switch hostname to 127.0.0.1 in links.
- Use the canonical root's `dev.ps1` from any terminal directory. No arguments reuses a healthy server or starts one. `-Restart` restarts; `-Stop` stops; `-Status` reports URL/PID/health; `-Open` starts/reuses and opens the browser.
- Use headless Google Chrome by default for browser tests, visual checks, screenshots and error checks. Open a visible window only when the user requests a preview or the check requires one. On macOS, use `./dev.sh` without `-Open` for headless checks.
- Open PutsPuts and its user-facing previews in Google Chrome by default, preserving the full URL and preset parameters. On macOS, use `./dev.sh -Open` for the home page or `./dev.sh && open -a "Google Chrome" "<full URL>"` for a specific preview. Keep the system default browser unchanged.
- Do not launch `python -m http.server`, Node, IDE preview servers or parallel development servers. Do not revive old launchers or ports.
- The manager identifies its own server by the absolute `dev-server.py` command line and verifies its HTTP health identity. Never kill by port alone, generic executable name or an unverified stored PID. Never stop another project's process.
- Keep the auxiliary audio-capture window open when refreshing visuals. Browser storage and audio channels belong to the exact localhost:7777 origin.
- After visual changes, validate in the running app and include `http://localhost:7777/` (with the preset query when relevant) in the final reply.

## Product and visual direction
- PutsPuts is a full-window music visualizer and editable p5.js / shader playground. Keep the stage visually dominant and the controls compact and discoverable.
- The main home visual is `presets/terrain-history.js`: neon/Tron terrain, musical generation line, star field and rare shooting stars. Preserve the geometry and colors of recorded rows; new music must not make old terrain wobble, sink or recolor abruptly.
- Audio changes should feel connected to the music without overwhelming the visual. Preserve the FFT Playground as the minimal reference preset.
- Keep idle fading reliable in normal and fullscreen use. The requested timing is to begin after 3 seconds and finish by 6 seconds; focused sliders and select controls must not hold it open indefinitely.
- Visual fidelity matters alongside performance. For expensive shaders, measure at 4K and aim for 60 FPS, but compare the image before accepting simplifications. Use shared calculations, batching and reduced distant detail where it is hard to see.

## FFT Playground
- `presets/fft-playground.js` is the minimal starting point: pure black, white live FFT line, no decorative time animation, no bloom or postprocessing.
- The preset exposes `iTime`, `iResolution`, and audio texture `iAudio`; retain the existing editable preset architecture.

## Validation
- Static HTML/CSS/JS: no build step or package installation. Python standard library serves development files; PowerShell manages Windows processes.
- Run applicable Node regression tests separately from the server and deploy scripts. Never add tests or a build requirement to normal server startup.
- Check the running preset in the browser after visual changes. Keep production cache versions in `index.html` aligned with changed static scripts when publishing.

## Shared live rhythm
- Reuse `a.rhythm` / `rhythm-analysis.js` for live tempo, confidence, energy and trend; do not create separate per-shader BPM analyzers.
- The common visual clock already integrates `a.rhythm.speed`. Do not multiply a preset's clock by this speed again. Use `a.analysisTime` / `a.analysisDt` when unscaled audio timing is required.
- BPM is an estimate with possible half/double ambiguity. Check confidence; intensity changes and tempo changes are different signals. Preserve the minimal FFT Playground without decorative animation.
