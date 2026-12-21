# Relativistic Odyssey

[Fly the horizon skim](https://putsputs.com/?preset=relativistic-odyssey&odyssey-model=8) · [See the disk from the polar orbit](https://putsputs.com/?preset=relativistic-odyssey&odyssey-model=7)

This WebGL2 visualizer traces light in a Schwarzschild spacetime. The camera follows a scripted path with a powered turnaround. Choose **Cinematics** for the music visualization or **Physical Realism** for a more constrained optical model. The latter still uses a procedural gas distribution, an uncalibrated temperature scale, an animated camera and a synthetic sky.

## What the camera sees

The unit of length is the Schwarzschild radius Rs. The horizon is at 1 Rs, the photon sphere at 1.5 Rs, and the innermost stable circular orbit for a massive particle at 3 Rs. The visor's green 2 Rs line is a fictional operational threshold. The closest approach on the skim is 1.055 Rs. No trajectory crosses the horizon and returns.

Below the photon sphere, even some outward-directed rays turn back. For a static observer at R, the sine of the critical angle is (3√3/2)√(1−1/R)/R. The choice of hemisphere changes at 1.5 Rs. This produces a shrinking view of the outside sky as the observer approaches the horizon. Motion changes the apparent angle by aberration. The visible edge of the emitting plasma can differ from the vacuum capture boundary. See [Perlick and Tsupko on black hole shadows](https://arxiv.org/abs/2105.07101).

The rays start in the moving observer frame. The boost to a local static frame precedes conversion to the initial affine tangent. The energy at infinity is normalized to one. With L = x × v, the acceleration is −1.5 |L|² x / |x|⁵. A kick–drift–kick update follows most rays. Near |L|² = 27/4, a fourth-order force-gradient step reduces errors near the unstable orbit. Capture terminates the background contribution. A finite integration budget of 640 steps, a finite sky boundary and adaptive step sizes limit the higher-order images.

**Physical Realism** treats one animation time unit as three units of camera proper time. Each displacement is projected into the local static frame, with radial distances stretched by the inverse lapse. The same proper time interval sets both the velocity used for aberration and the elapsed Schwarzschild time for the gas. This is a discrete approximation to a powered path. The flight model does not solve for thrust, structural loads or survivability. The Juno and Colossal routes are also choreographed.

## Gas, material and light

- Outside 3 Rs, equatorial gas rotates at Ω = 1/√(2r³). Inside, the velocity field continues with the ISCO constants E = √(8/9), L = √3 in units where Rs = c = 1. In the local static frame the inward speed is √((3/r−1)³/8). The finite-thickness application and crossfaded flow maps are approximations. Real magnetic stresses can change the flow, as discussed by [Rule et al.](https://arxiv.org/abs/2505.13701).
- The large spiral pattern, turbulent strands, scale height, optical depth and low-density gaps are procedural. The vertical profile is normalized as its thickness changes. The density fades through the plunging region. There is no magnetohydrodynamics solver.
- Light is integrated front to back. In Physical Realism the absorption path in the material frame is the affine interval divided by the local lapse and the emitter Doppler factor. Retarded emission time uses a midpoint approximation. The three Planck samples at 650, 550 and 450 nm use the shifted temperature. A thin-disk flux taper and residual plunge emission are illustrative. See [relativistic radiative transfer](https://arxiv.org/abs/1207.4234).
- An approaching emitter brightens according to its local direction relative to the ray. Lensed arcs sample the same plasma at different positions and times. No manual scrolling reversal is applied. See [NASA's disk visualization](https://science.nasa.gov/svs/black-hole-accretion-disk-visualization/).
- Jets in the physical filter use a prescribed bipolar flow at 0.72 c, a retarded noise pattern and a bolometric beaming approximation. The spectrum, launching mechanism, magnetic field and radiation dose are unspecified.
- Opaque rock intersections stop light from behind them. Small fragments use approximate projected pixel coverage. Near-lens trails sample the first substantial extinction depth and approximate the remaining column. Each particle uses a ten-segment ribbon in the local disk plane. Cinematics compresses a wider orbital arc into a short luminous tail, takes its direction from the gas speed relative to the camera along the orbit, and shortens edge-on glints. Physical Realism uses the ring radius and a short exposure with linear camera motion. Both approximate the local projection without tracing separate null geodesics for the particles. The coarse grid holds four candidates per cell and moving debris does not have a full retarded-time intersection solver. The dramatic rocks, trails and collisions are artistic scale cues.
- Cinematics uses an amber palette, adaptive exposure, glow, an optional spin approximation and a smoothed observer boost. Only the cinematic spin effect twists rays. Neither filter integrates Kerr geodesics. Grain, afterimages, radio loss, blackout and acceleration cues are artistic effects. The display uses HDR intermediate buffers and tone-mapped output.

## Flight controls

The visor ruler anchors the horizon at 1 Rs. Its linear scale zooms continuously with radial clearance. At 1.055 Rs the smallest ticks are 0.01 Rs apart. On escape the ruler drops fine divisions and restores distant landmarks. The [Schwarzschild circular orbits](https://www.cita.utoronto.ca/~pfeiffer/Courses/17_GR2/Pfeiffer.pdf) are the photon sphere at 1.5 Rs, the innermost bound circular orbit (IBCO, marginally bound) at 2 Rs and the innermost stable circular orbit (ISCO) at 3 Rs. The operating limit happens to coincide with the IBCO.

Schwarzschild has no exterior ergosphere. Below 1.5 Rs, Cinematics with nonzero spin shows a separate [Kerr comparison](https://sites.science.oregonstate.edu/physics/coursewikis/GGR/book/ggr/kerr.html). It uses the spin slider as dimensionless a* and the camera direction to estimate latitude. The two numbers are the outer horizon and outer static limit in Boyer–Lindquist coordinates, divided by 2GM/c². They coincide on the axis. The comparison does not change the flight, the main scale or the ray equations. Physical Realism always uses zero spin.

The horizon skim issues three localized pulses on approach, switches to an emergency warning and confirms escape above 2 Rs. Once the camera is outbound beyond 2.65 Rs, the confirmation stays steady for three more seconds, then flashes green three times in 1.5 seconds before switching off. Returning inside the warning zone resets the timer. The Effects row has independent Vignette and HUD switches, both on by default. Vignette affects both optical filters. Turn it off for neutral edge brightness. HUD controls the horizon skim visor. Pulse and acceleration remain separate settings. Reduced motion suppresses the alarm pulses and closes the visor without animation. The visitor's language selects Portuguese or English visor text. The music can change the pace. Only jet encounters can interrupt reception. Disk crossings and the horizon skim clear any frozen image or receiver burn-in. Physical Realism disables music-driven gas distortion, explosions, receiver failures and the pilot's blackout.

## Reproduction and limits

Use the project server at localhost port 7777. Run `make test` for Node regression tests. The browser harness also checks WebGL errors and finite values in the raw HDR buffer. A position is a path parameter, not a time in seconds.

- [Vacuum escape cone test](http://localhost:7777/tests/odyssey.html?shadow&model=8&route=1.65,1.23,1.04,.85,0&width=768&scale=1&frames=1) and [polar views](http://localhost:7777/tests/odyssey.html?shadow&model=7&route=1.3,3.5&width=768&scale=1&frames=1). The harness bypasses matter and compares the GPU integrator with the analytic criterion for each initial ray. Use one frame for full pixel coverage. With High settings on an Apple M4 Pro, 3 of 2,322,432 rays differed, all within 0.000006 in radial direction cosine. This only tests the capture decision. It does not validate brightness, spectra or every direction of deflection.
- [Particle passes](http://localhost:7777/tests/odyssey.html?model=8&route=.13,3.12&width=1280&scale=1&frames=6). Compare both sides of the disk. Ribbons should turn smoothly toward the local orbital center, narrow toward the tail and avoid folding back near tangency. Add `&filter=1` to check the subtler physical exposure.
- [Physical filter](http://localhost:7777/tests/odyssey.html?model=7&filter=1&route=0,1.3&width=960&frames=7) and [cinematic close pass](http://localhost:7777/tests/odyssey.html?model=8&filter=0&route=1.51,1.94,2.31&width=960&frames=7).
- [1080p timing](http://localhost:7777/tests/odyssey.html?model=8&route=1.53,1.94,2.45&width=1920&scale=1&frames=36&bench) and [4K output with 1080p internal resolution](http://localhost:7777/tests/odyssey.html?model=8&route=1.53,1.94,2.45&width=3840&scale=.5&frames=36&bench).

Measured median milliseconds per draw in Chrome headless on an Apple M4 Pro, with synchronous readback. Two runs of 36 frames per shot and version in A/B/B/A order, omitting six warm-up frames per run. The renderer uses checkerboard sampling on eligible frames. Full app presentation, audio and thermal load may change the results.

| Output and version | Approach | Acceleration | Recovery |
|---|---:|---:|---:|
| 1080p, e6aab35 | 23.35 | 29.00 | 31.15 |
| 1080p, 6b0cace | 21.30 | 27.20 | 27.40 |
| 4K upscaled, e6aab35 | 25.70 | 31.50 | 31.85 |
| 4K upscaled, 6b0cace | 23.60 | 29.45 | 30.60 |

The live adaptive mode starts at up to 1080p, probes for higher resolution when frame time allows, and reduces resolution under sustained load. The fixed-scale numbers above are not sustained FPS claims.

One additional [4K internal run](http://localhost:7777/tests/odyssey.html?model=8&route=1.53,1.94,2.45&width=3840&scale=1&frames=26&bench) at High had 50th-percentile times of 39.4, 57.2 and 68.1 ms across the same three shots after six warm-up frames. Keep adaptive scaling on for interactive use. At High the grid is 3840 × 2160 and eligible frames still reconstruct alternating samples.
