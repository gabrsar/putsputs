# Relativistic Odyssey

[Open the preset](http://localhost:7777/?preset=relativistic-odyssey). The first settings view selects the journey. Open the full panel for the renderer controls. Use High for the default flight. Ultra and Cinematic increase both ray and volume work. For a fixed resolution, disable dynamic resolution and take the app's own render scale into account. HDR requires WebGL2 with EXT_color_buffer_float.

## What the light follows

The shader uses Schwarzschild radii, a static local observer frame and an affine ray equation. For a direction n at radius R the tangential component of the initial tangent is divided by sqrt(1 − 1/R). With L = x × v the Schwarzschild acceleration is −1.5 |L|² x / |x|⁵. A kick–drift–kick update takes shorter steps near the photon sphere and disk. Captured rays receive no sky light. The shadow, multiple disk crossings and secondary stellar images result from tracing those paths. The last sampled direction at the outer boundary approximates escape to infinity. Finite step sizes and the 640-step ceiling limit how many orders survive. No emissive sphere or screen-space ring is drawn.

The camera velocity is scaled and capped for cinematic aberration. Gas motion and local gravitational lapse contribute to a frequency ratio g. Emission uses a g⁴ bolometric multiplier, a stylized temperature palette and exponential extinction. Disk density tapers through the Schwarzschild ISCO at radius 3. Differential advection uses overlapping time windows to limit shear. Neither the plasma nor the palette is a numerical magnetohydrodynamics or spectral simulation.

Spin adds a local azimuthal offset and transports position and tangent together with an inverse-cube twist. Ergosphere forces this effect on. It approximates frame dragging without integrating Kerr geodesics. Flare history is evaluated at a retarded time using accumulated segment length weighted by inverse lapse squared, capped near capture. The optional rhythm mapping scales the approximate photon orbit delay toward half a beat when tempo confidence is sufficient. The first image can itself arrive after the onset. Secondary images depend on visibility and absorption.

## Flight and rendering

The flight interpolates cylindrical position, pan, tilt, bank and lens. Separate rails cover the five focused models. The main rail chooses detours ahead of the next lap and varies inclination and framing continuously. A clearance correction lifts or lowers the eye near large bodies. Independent orbital motion drives the debris grid. Each cell stores four candidates, prioritizing fragments and large bodies over dust. Dense clusters can lose small pieces. Fragmentation is a timed breakup with paired ejecta and secondary chips, without a general rigid-body collision solver. Craters are shaded surface features. Disk lighting on rocks uses an inward light direction.

The first pass integrates the visible scene into linear half-float HDR. The second reprojects a representative depth, rejects inconsistent history, clamps to nearby colors and samples along motion. This is approximate for bent rays, moving material and transparent volumes. A one-pixel exposure pass adapts to mipmapped luminance. The final pass combines several bloom scales, diffraction, grain, dithering and a filmic curve. The first uncached shader compilation can take several seconds. The app uses its existing background preparation hook.

## Reproduction

Run the canonical dev.ps1, then open [the flight harness](http://localhost:7777/tests/odyssey.html?route=0,2.18,5,6.4,8,11,16&width=880&frames=5). The route numbers are spline positions. The harness seeks once per shot and reports PNG data, renderer and elapsed milliseconds including synchronous readback. It checks WebGL errors every frame and scans the raw HDR buffer every 300 frames. Run node tests/odyssey.test.cjs separately for camera and envelope regressions.

On the RTX 4070 Ti Super with Chrome headless and ANGLE D3D11, High at fixed 80% internal resolution gave the following median frame times after dropping the first frame of each 12-frame shot.

| Output | Approach | Disk surf | Slingshot |
| --- | ---: | ---: | ---: |
| [2560 × 1440](http://localhost:7777/tests/odyssey.html?width=2560&route=0,5,8&frames=12&bench) | 5.4 ms | 8.2 ms | 6.3 ms |
| [3840 × 2160](http://localhost:7777/tests/odyssey.html?width=3840&route=0,5,8&frames=12&bench) | 10.9 ms | 16.5 ms | 13.0 ms |

These are short renderer measurements. Browser presentation, live analysis, other apps and display cadence can affect sustained FPS. Cold compilation took about seven seconds. Apple M4 Pro was unavailable.

The [accelerated endurance check](http://localhost:7777/tests/odyssey.html?route=0&long&bench&width=256) advances 9,000 frames at 0.1 simulated seconds per frame in a single context at 256 × 144. It spends five simulated minutes each in silence, a low-level signal and strong synthetic pulses. It does not measure real-time endurance, GPU memory use or the aesthetic response to a particular recording.
