# Relativistic Odyssey

[Fall through the horizon](http://localhost:7777/?preset=relativistic-odyssey&odyssey-model=9) · [Fly the horizon skim](https://putsputs.com/?preset=relativistic-odyssey&odyssey-model=8) · [See the disk from the polar orbit](https://putsputs.com/?preset=relativistic-odyssey&odyssey-model=7)

This WebGL2 visualizer traces light around a black hole with adjustable spin and charge. The skim makes a powered turnaround. The free-fall route crosses the horizon once before fading into a new run. Choose **Cinematics** for the music visualization or **Physical Realism** for a more constrained optical model. The latter still uses a procedural gas distribution, an uncalibrated temperature scale, an animated camera and a synthetic sky.

## Cinematic flights

Choose a variation under the preset title. Open **Current preset** in Settings to adjust physics, plasma, photography, camera, celestial objects, time dilation, HUD and cabin, music response or quality. At unit speed each new camera path takes 90 seconds by default. Change **Shot duration** to adjust this interval. Camera azimuth continues drifting across cycles.

| Variation | What to watch |
|---|---|
| [Relativistic Ocean](http://localhost:7777/?preset=relativistic-odyssey&odyssey-model=10) | Ripples break up the reflection of the moving disk. Clouds and water are local screen-space effects. |
| [Eclipse](http://localhost:7777/?preset=relativistic-odyssey&odyssey-model=11) | A planet and moon interrupt the bent rays at different depths. |
| [A far away monster](http://localhost:7777/?preset=relativistic-odyssey&odyssey-model=12) | Watch the small mirrored craft cross the star field. Its rounded observation chamber sits near the top of the blade. |
| [Plasma Sea](http://localhost:7777/?preset=relativistic-odyssey&odyssey-model=13) | The camera passes through the emitting layer twice per cycle. |
| [Black hole scenery](http://localhost:7777/?preset=relativistic-odyssey&odyssey-model=15) | Onboard time slows relative to signal arrival time. The craft reddens and fades from sight. |

Turn on **Effects → Cabin** over any scene. [Ocean with a full flight deck](http://localhost:7777/?preset=relativistic-odyssey&odyssey-model=10&odyssey-cabin=on&odyssey-hud=4) combines the cockpit with telemetry. The old [route 14](http://localhost:7777/?preset=relativistic-odyssey&odyssey-model=14) is reserved for saved links and retains its original camera. Route 15 retains the Last Light trajectory. The new camera selector can follow the scene or switch to the onboard path, polar orbit, approach, pursuit, contemplative view or free fall.

The ocean uses a procedural 3D height field. Three displaced mountain ranges are traced from the local observer and shaded from finite-difference normals. Reflection samples the resulting sky and coastline with animated wave slopes. The atmosphere, water and layered cockpit optics are local rendering approximations. The craft has a tapered elliptical hull and a spherical chamber. Each bent ray segment is tested against both surfaces. The shader uses their analytic normals and an approximate reflection of the disk and sky. Four local samples estimate coverage along the silhouette.

**Auto** selects amber for the original routes and Relativistic Blue for routes 10–15. The art direction changes the sky, emission colors and stream structure. Physical Realism keeps the thermal spectrum and fixed exposure. The water, glass, craft, planets and their illumination are scenic illustrations in both filters. Their positions are staged relative to the camera. The ray marcher checks for intersections inside each segment and accumulates gas opacity before the hit. Fine arcs emerge when the path bends back through the gas. Extra images depend on visibility and sampling.

Last Light uses an illustrative radial fall from rest at infinity with outgoing radial signals. For the Schwarzschild timing model, x = √(r/Rs) gives a received frequency ratio of 1 − 1/x. The distant clock counts differences in arrival time. The displayed radius and onboard clock correspond to emission. With spin or charge, the horizon rescales this timing model. The staged offset, reflections and brightness are artistic choices. The exterior camera does not measure the exact spectrum or time of flight from a moving extended source.

The cinematic gas uses advected noise at several scales with staggered sampling through the volume. The bands from the shared audio input are smoothed separately. Low frequencies move the layers and modulate opacity, mids shape filaments and highs affect small highlights. Slowly varying drive changes exposure. Turn off disk music to compare the flow in silence.

## Simulation controls

Choose **Physics → Physical model** to set Schwarzschild (0, 0), Kerr (+0.93, 0), Reissner–Nordström (0, 0.88) or Kerr–Newman (+0.78, 0.58). The pairs specify spin and charge. Moving either slider returns to Custom. The model sets the geodesics independently of the optical filter and palette. Magnetic filament strength, jet brightness and collimation are independent artistic controls.

In **Settings → Current preset**, the three sliders below the optical filter work in both modes. Start with the [default route](http://localhost:7777/?preset=relativistic-odyssey&odyssey-model=0) and compare the ring at opposite spins. [ScienceClic’s explanation at 12:50](https://www.youtube.com/watch?v=ABFGKdKKKyg&t=770s) distinguishes the asymmetric shadow from the Doppler brightening of approaching gas.

- **Black hole spin** is a* from −1 to 1. Positive spin follows the disk. Ergosphere starts at +0.84 unless overridden. Other routes start at zero.
- **Electric charge** is the magnitude q = |Q|/M in geometrized units. The metric depends on q². Moving either slider lowers the other magnitude if necessary to keep a*² + q² ≤ 1. The gas follows neutral test-particle orbits. Large charges are hypothetical.
- **Magnetic field** runs from 0 to 1. It winds luminous filaments into the disk and narrows and brightens the polar outflow. Disable **Polar jets** to see the disk alone. This is a procedural illustration of [magnetic collimation](https://science.nasa.gov/asset/hubble/magnetic-funnel-around-a-supermassive-black-hole/), with no calibrated field strength or feedback into the metric.

### Time dilation and horizon crossing

**Time dilation** defaults to On. With clocks adds a visor to the other routes. The HUD switch hides it. On the exterior routes the disk and nearby particles use the time rate from the powered camera displacement, including gravitational and velocity effects. Off removes this rate adjustment while keeping light bending and frequency shifts.

**Fall beyond the horizon** is route 9. Under **Time dilation**, choose 72, 120, 180 or 300 seconds at unit speed. The horizon crossing takes place one quarter of the way through each flight. The default is 72 seconds, with 54 seconds inside. Choose **Stay in darkness** to hold the final black frame until **Restart fall** or switch back to **Repeat**. The visor uses the skim's range scale, with the pointer continuing into the hatched area. It fades as the camera turns toward the sky. The display shows onboard proper time in Rs/c, the Boyer–Lindquist radius and the instantaneous exterior coordinate rate dt/dτ. This rate is a coordinate comparison, not a prediction of the observed speed of distant events. At the crossing the rate readout changes to the horizon radius. No mass in seconds is assumed.

At full cinematic intensity, the final view gradually changes from a rectilinear to a stereographic lens. The rays are traced again for each direction. The viewing angle and playback timing are artistic choices that compress the remaining sky to a point. Cinematics adds a path-dependent emission delay and a cool shift while dilation is enabled. Physical Realism keeps a rectilinear view, integrated emission times and the thermal spectrum. Each new descent uses a different meridian, latitude and camera roll.

The observer follows an inward trajectory with unit conserved energy and zero axial angular momentum at fixed latitude. See the [free-fall frames described by Hamilton and Lisle](https://arxiv.org/abs/gr-qc/0411060). The shader starts rays in the falling frame and traces them back toward exterior sources using ingoing time and azimuth. The gas uses advanced time on this route, or onboard time with dilation off. The disk pattern and interior are illustrative. The simulation omits negative-energy light paths and interior matter, and ends before reaching the singularity. The fade restarts the flight without an outward crossing.

### Spin and charge

Both filters use the [Kerr–Newman null potentials](https://arxiv.org/abs/2208.11906). In Rs units, M = ½, a = a*/2 and Q² = q²/4. For a past-directed ray, ℓ is the signed axial angular momentum divided by the magnitude of the energy at infinity. The radial potential is (r² + a² + aℓ)² − (r² − r + a² + Q²)[η + (ℓ + a)²], where η is the normalized Carter constant. The integrator takes fourth-order force-gradient steps in r² times the Mino time differential, with a separate midpoint update for azimuthal dragging and travel time. The camera boost and frequency shifts use locally nonrotating frames. The equatorial disk uses the marginally stable orbit for the selected parameters and continues inward at its conserved energy and angular momentum. Debris trajectories and the camera rail are still scripted or simplified.

## What the camera sees at zero spin and charge

The unit of length is the Schwarzschild radius Rs. The horizon is at 1 Rs, the photon sphere at 1.5 Rs, and the innermost stable circular orbit for a massive particle at 3 Rs. The visor's green 2 Rs line is a fictional operational threshold. The closest approach on the skim is 1.055 Rs. The free-fall route continues inward past the horizon.

Below the photon sphere, even some outward-directed rays turn back. For a static observer at R, the sine of the critical angle is (3√3/2)√(1−1/R)/R. The choice of hemisphere changes at 1.5 Rs. This produces a shrinking view of the outside sky as the observer approaches the horizon. Motion changes the apparent angle by aberration. The visible edge of the emitting plasma can differ from the vacuum capture boundary. See [Perlick and Tsupko on black hole shadows](https://arxiv.org/abs/2105.07101).

The rays start in the moving observer frame. The boost to a local static frame precedes conversion to the initial affine tangent. The energy at infinity is normalized to one. With L = x × v, the acceleration is −1.5 |L|² x / |x|⁵. A kick–drift–kick update follows most rays. Near |L|² = 27/4, a fourth-order force-gradient step reduces errors near the unstable orbit. Capture terminates the background contribution. A finite integration budget of 640 steps, a finite sky boundary and adaptive step sizes limit the higher-order images.

On powered routes, **Physical Realism** treats one animation time unit as three units of camera proper time. Each displacement is projected into the local static frame, with radial distances stretched by the inverse lapse. The same proper time interval sets both the velocity used for aberration and the elapsed Schwarzschild time for the gas. This is a discrete approximation to a powered path. The flight model does not solve for thrust, structural loads or survivability. The Juno and Colossal routes are also choreographed.

## Gas, material and light

- In the Schwarzschild case, outside 3 Rs equatorial gas rotates at Ω = 1/√(2r³). Inside, the velocity field continues with the ISCO constants E = √(8/9), L = √3 in units where Rs = c = 1. In the local static frame the inward speed is √((3/r−1)³/8). The finite-thickness application and crossfaded flow maps are approximations. Real magnetic stresses can change the flow, as discussed by [Rule et al.](https://arxiv.org/abs/2505.13701).
- The large spiral pattern, turbulent strands, scale height, optical depth and low-density gaps are procedural. The vertical profile is normalized as its thickness changes. The density fades through the plunging region. There is no magnetohydrodynamics solver.
- Light is integrated front to back. In Physical Realism the absorption path in the material frame is the affine interval divided by the gravitational frequency shift (including frame dragging) and the emitter Doppler factor. Retarded emission time uses a midpoint approximation. The three Planck samples at 650, 550 and 450 nm use the shifted temperature. A thin-disk flux taper and residual plunge emission are illustrative. See [relativistic radiative transfer](https://arxiv.org/abs/1207.4234).
- An approaching emitter brightens according to its local direction relative to the ray. Lensed arcs sample the same plasma at different positions and times. No manual scrolling reversal is applied. See [NASA's disk visualization](https://science.nasa.gov/svs/black-hole-accretion-disk-visualization/).
- Jets in the physical filter use a prescribed bipolar flow at 0.72 c, a retarded noise pattern and a bolometric beaming approximation. The spectrum, launching mechanism and radiation dose are unspecified.
- Opaque rock intersections stop light from behind them. Small fragments use approximate projected pixel coverage. Near-lens trails sample the first substantial extinction depth and approximate the remaining column. Each particle uses a ten-segment ribbon in the local disk plane. Cinematics compresses a wider orbital arc into a short luminous tail, takes its direction from the gas speed relative to the camera along the orbit, and shortens edge-on glints. Physical Realism uses the ring radius and a short exposure with linear camera motion. Both approximate the local projection without tracing separate null geodesics for the particles. The coarse grid holds four candidates per cell and moving debris does not have a full retarded-time intersection solver. The dramatic rocks, trails and collisions are artistic scale cues.
- Cinematics uses an amber palette, adaptive exposure, glow and a smoothed observer boost. Grain, afterimages, radio loss, blackout and acceleration cues are artistic effects. The display uses HDR intermediate buffers and tone-mapped output.

## Flight controls

The ruler follows the radius as the camera approaches the outer horizon. The hatched segment marks the interior. The two arcs display radius and relative clock rate or, in Last Light, the emission and arrival clocks. The automatic setting enables the display in the cabin, the plunge, Last Light and selected warnings. Choose Minimal, Cinematic, Scientific or Full to keep instruments visible elsewhere. The HUD switch disables the projector independently of the cabin.

Full adds a schematic orbital plane with camera longitude and a short history of the clock or signal ratio. The static limit is shown at the camera latitude for rotating models away from the axis. The magnetic field is normalized. During free fall the exterior coordinate ratio is replaced by the horizon radius at crossing. The projector dims as the exterior view is lost. The canopy reflects the projector after the glass warp, and structural elements obscure the projection.

The horizon skim issues three localized pulses on approach, switches to an emergency warning and confirms escape above 2 Rs. Once the camera is outbound beyond 2.65 Rs, the confirmation stays steady for three more seconds, then flashes green three times in 1.5 seconds before switching off. Returning inside the warning zone resets the timer. The Effects row has independent Vignette and HUD switches, both on by default. Vignette affects both optical filters. Turn it off for neutral edge brightness. HUD controls the horizon skim visor. Pulse and acceleration remain separate settings. Reduced motion suppresses the alarm pulses and closes the visor without animation. The visitor's language selects Portuguese or English visor text. The music can change the pace. Only jet encounters can interrupt reception. Disk crossings and the horizon skim clear any frozen image or receiver burn-in. Physical Realism disables music-driven gas distortion, explosions, receiver failures and the pilot's blackout.

## Resolution and performance

High uses alternating samples on tall internal buffers with temporal reconstruction. Ultra and Cinematic trace the whole frame. The adaptive budget has a quality-dependent floor. Text and cockpit optics are composited at presentation resolution. Cinematic and explicit supersampling lock the internal scale. The resolution slider still applies. Supersampling multiplies each dimension by 1.25 or 1.5. Native 4K with supersampling can require substantial GPU memory.

Median frame times in headless Chrome with synchronous readback on Apple M4 Pro, 21 frames per ocean view with six warm-up frames omitted, High, route position 0.1, adaptation off. These are render timings for individual shots. The browser and audio pipeline also affect playback.

| Output | Internal scale | Ocean | Ocean with full cockpit |
|---|---:|---:|---:|
| 1920 × 1080 | 100% | 15.0 ms | 17.0 ms |
| 2560 × 1440 | 100% | 24.1 ms | — |
| 3840 × 2160 | 100% | 48.4 ms | — |
| 3840 × 2160 | 50% | 21.4 ms | — |

The [rotating crossing check](http://localhost:7777/tests/odyssey.html?model=9&spin=.93&shadow&scale=1&width=512&route=.13,.23,.25,.3,.42,.6,.8&frames=1) and [charged rotating crossing](http://localhost:7777/tests/odyssey.html?model=9&spin=.78&charge=.58&shadow&scale=1&width=512&route=.13,.23,.25,.3,.42,.6,.8&frames=1) found 8 classifications at the edge of the shadow differing from the reference across 2,064,384 samples. Maximum normalized potential error was 0.000047, within the 0.0001 test threshold.

## Reproduction and limits

Use the project server at localhost port 7777. Run `make test` for Node regression tests. The browser harness also checks WebGL errors and finite values in the raw HDR buffer. A position is a path parameter, not a time in seconds.

- [Switch optical filters every frame in the cabin](http://localhost:7777/tests/odyssey.html?switch&model=14&spin=.8&charge=.5&magnetism=1&route=.1&width=640&scale=1&frames=16&bench). Repeat with model 10 to check the ocean composite. No framebuffer feedback or WebGL errors should occur.
- [Free-fall capture boundary](http://localhost:7777/tests/odyssey.html?shadow&model=9&route=.12,.22,.249,.25,.3,.48,.71,.87&width=512&scale=1&frames=1). For a nonrotating hole the diagnostic compares with the aberrated critical direction on either side of the horizon. Add `&charge=.8` to test the charged case or `&spin=.6&charge=.4` to use the rotating radial potential.
- [Rotating charged shadow](http://localhost:7777/tests/odyssey.html?shadow&spin=.8&charge=.4&route=1,2,8&width=640&scale=1&frames=1) and [charged static shadow](http://localhost:7777/tests/odyssey.html?shadow&charge=1&model=8&route=1.65,1.23,1.04,.85,0&width=640&scale=1&frames=1). The rotating check compares capture against turning points of the radial potential using the same initial ray constants. For mismatches, maxBoundaryError reports the minimum potential magnitude divided by max(1, r⁴) at the outer minimum. The static check measures radial direction cosine error. Both checks fail above 0.0001.
- [Magnetized disk and jets](http://localhost:7777/tests/odyssey.html?spin=.8&charge=.6&magnetism=1&route=1,8&width=960&scale=1&frames=2). Compare with `&jets=0` and `&filter=1`.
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
