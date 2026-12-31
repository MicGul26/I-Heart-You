# EverBloom

A cinematic generative particle artwork, rendered in real time using vanilla JavaScript and WebGL GLSL shaders. No external dependencies, images, APIs, or backend.

## Run
Open `index.html` in a modern browser with WebGL enabled. The animation and soundtrack attempt to play automatically. If the browser blocks audible autoplay, tap once anywhere on the canvas to start both together. Drag with a mouse to orbit and use the scroll wheel to zoom. On a touch screen, a single-finger drag orbits the sculpture. Two fingers pinch to zoom or twist to orbit. Particle density is fixed at every zoom level, with a minimum visible point size for phone displays. Reload to restart. The experience has no on-screen controls or text.

## GitHub Pages
1. Create a repository (for example, `EverBloom`).
2. Upload the HTML, CSS and JavaScript into the repository root, then commit. Include your own authorized soundtrack only in private hosting; do not publicly distribute music without the necessary rights.
3. In GitHub Settings → Pages, choose Deploy from a branch, select main and / (root), and Save.
4. Visit the published Pages URL.

## Code
- `index.html`: canvas and an edge-to-edge canvas.
- `style.css`: full-screen responsive presentation.
- `main.js`: seeded procedural generation, heart equation, petals, stems, leaves, GPU particle animation, and camera controls.

Change flower positions/colors in the `blooms` array in `main.js`. The cinematic sequence lasts approximately 41 seconds: two mirrored particle corkscrews growing from the top cleft, with a wide initial flourish that tightens after 1.5 seconds into three compact braided filaments and fine residual sparks, settling directly into both halves of the hollow outline to meet at the lower point, a brief hold, inside-out three-dimensional spiral fill, then darker, full-petaled velvet roses growing on compact stems on both the front and back, with individual petals drifting away. The camera slowly turns left, right, and left during the reveal, then continues rotating gently at about four degrees per second with no automatic vertical tilt. Dragging pauses the added automatic spin until released. The private hosted site uses an approximately 41-second excerpt from the supplied recording, starting at an estimated 33 seconds. The animation uses the audio playback clock, and its light pulses follow the measured 30 Hz audio accent envelope. The supplied vocal excerpt plays once. The original piano introduction plays once, then a four-beat phrase repeats continuously from a pitch- and phase-matched splice inside the same sustained piano note. Web Audio loops decoded samples without seeking, with the regular WAV loop as a fallback; the visual timeline remains completed. The authorized audio assets (soundtrack.mp3, instrumental-phrase.wav, and instrumental-loop.wav) must be supplied separately for code-only exports. The page has no visible words or controls, fits portrait and landscape displays, respects reduced-motion preferences, and uses fewer particles on mobile.

The dedication appears near the end of the rose reveal, in distinctly separated fine pink and warm-white particles: connected flowing cursive particle letterforms spell “I [small particle heart] you Ally” with “~ bf” as a smaller signature beneath. The small heart mirrors the large heart’s two-stream outline, interior fill and miniature rose blooming. The tiny heart has deliberately irregular clusters of varied-size roses, and velvet roses grow out of the particle pen strokes in every letter and the signature. The main heart keeps its original outer roses, while the inner blossoms on its front and rear differ in spacing, color, and size. The lettering stays legible while the main heart rotates, and the music continues.
