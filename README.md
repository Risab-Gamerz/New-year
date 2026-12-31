# A Little Universe for Chenu ❤️

A cinematic, interactive 3D New Year 2027 surprise from **Risab** to **Chandrani (Chenu)**.

It is built as a directed journey, not a long scrolling page:

1. **The Mystery** – stars wake up, two glowing particles find each other, and a 3D heart invites her in.
2. **Our Story** – 24 April and 1 July, with two stars, a growing galaxy and a golden thread that reveals **Risab & Chandrani** in 3D type.
3. **Our Memories** – six floating 3D photo frames with tilt, hover, click-to-open lightbox and captions.
4. **Our Song** – a floating music player and an audio-reactive crystal orb with a circular visualizer.
5. **A Letter for Chenu** – a 3D envelope with a golden heart seal that opens into the handwritten letter.
6. **The Grand Finale** – a glowing heart opens into wings of light, a golden shockwave, layered fireworks and the big typography.
7. **One Last Thing** – a calm starry sky, the final message, and a replay button.

Hidden extras: glowing wish stars reveal little messages when tapped, and hearts release sparkles when hovered or tapped. Every scene has its own 3D camera position and transitions through a soft cinema veil.

## Run it

```bash
# install dependencies (Bun or npm)
bun install        # or: npm install

# development server
bun run dev        # or: npm run dev
# open http://127.0.0.1:5173

# production build
bun run build      # or: npm run build
# output is in dist/

# preview the production build
bun run preview    # or: npm run preview
# open http://127.0.0.1:4173
```

The site is a static single-page app. Upload the contents of `dist/` to any static host (Netlify, Vercel, Cloudflare Pages, GitHub Pages, etc.). All asset paths are relative, so it also works in a subfolder.

## Deploy to GitHub Pages

This project is ready for GitHub Pages. A workflow at `.github/workflows/deploy.yml` builds the site and publishes it every time you push to `main` or `master`.

1. Create a new repository on GitHub (for example, `special-for-chenu`).
2. Open a terminal in this project folder and push it:

   ```bash
   git init
   git add .
   git commit -m "A little universe for Chenu"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```

3. In the GitHub repository, open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
4. Open the **Actions** tab. The “Deploy to GitHub Pages” workflow runs on its own. You can also open it and click **Run workflow**.
5. When it turns green, open `https://<your-username>.github.io/<repo-name>/`.

Notes:
- Do not change `base: './'` in `vite.config.js`. It makes the site work at any repository name.
- Pages on a private repository needs a GitHub plan that supports it. A public repository works on the free plan.
- The site has no server and no routes, so no extra rewrite rules are needed.

## Add your real photos

The six real photos from `pics/` are now in the gallery. They keep their own shape (portrait or landscape), and the 3D frames and the 2D gallery fit each photo instead of cropping it. To change a photo, replace the file and, if its shape is different, update the `aspect` value (width / height) for that photo in `PHOTOS` inside `src/lib/constants.js`:

```
public/images/photo1.jpg
public/images/photo2.jpg
public/images/photo3.jpg
public/images/photo4.jpg
public/images/photo5.jpg
public/images/photo6.jpg
```

To change a caption, edit `PHOTOS` in `src/lib/constants.js`. The original `pics/` folder stays in the repository for reference; the site loads the optimised copies from `public/images/`.

## Add the song

The player loads:

```
public/music/perfect.mp3
```

**Important:** the file that ships with this project is an original 38-second ambient placeholder, so that nothing is broken or missing. It is **not** “Perfect” by Ed Sheeran.

Replace `public/music/perfect.mp3` with a copy of “Perfect” by Ed Sheeran that you legally own or have permission to use (for example, purchased from a music store). The player and visualizer will use your file automatically. Audio never plays by itself: it starts only after Chenu presses play.

## Quality and performance

- Adapts to the device: **High** (desktop), **Medium** (capable phones and tablets) and **Low** (lighter devices, bloom off).
- You can force a level for testing: `/?quality=high`, `/?quality=medium` or `/?quality=low`.
- To preview the 2D fallback on a device that does have WebGL, open `/?fallback=1`.
- If frame rate drops, the app steps down the quality once in a while automatically.
- Phones get fewer stars, petals and particles, lower pixel ratio and cheaper geometry.
- Respects `prefers-reduced-motion`: camera moves snap, particles and the heart hold still, and decorative animation is removed.
- If WebGL is missing or fails, the whole story is shown as a calm 2D page with the same photos, song, letter and finale text.

## Accessibility notes

- All controls are real buttons, tabs, sliders and dialogs with labels.
- The lightbox and letter close with `Escape`; the lightbox moves with the left and right arrow keys.
- Text uses strong contrast, readable sizes and does not rely on hover alone.
- No horizontal scrolling on phones.

## Project map

```
public/
  images/           photo1.jpg ... photo6.jpg (replace with real photos)
  music/            perfect.mp3 (replace with your licensed song)
  favicon.svg
src/assets/fonts/   local fonts (Cinzel, Cormorant Garamond, Great Vibes, Caveat, Manrope); bundled by Vite
.github/workflows/deploy.yml   builds and deploys the site to GitHub Pages
scripts/
  make_placeholders.py        builds the six gallery placeholders
  make_placeholder_music.py   builds the original ambient placeholder track (needs Python + ffmpeg)
src/
  App.jsx                     scene director, timing, audio, transitions, replay
  lib/                        constants, hooks, quality presets, preload, audio hook
  components/three/           R3F scenes, particles, shaders, backdrop, heart, camera rig
  components/scenes/          text and UI for each scene
  components/ui/              loader, top bar, player, lightbox, veil, 2D fallback
  index.css                   theme, typography, responsive layout rules
```

## Tech

React 18, Vite 5, Three.js, React Three Fiber, Drei, postprocessing (Bloom + Vignette), GSAP, Framer Motion, Tailwind CSS, and custom GLSL shaders for stars, petal-free particle bursts, fireworks, the golden thread, the crystal orb and the opening flash.

## A note on fonts

All fonts are served locally from `src/assets/fonts/` (downloaded from the open-source Google Fonts repository): Cinzel, Cormorant Garamond, Great Vibes, Caveat and Manrope. Vite bundles them into `dist/assets/`, so they load from any subfolder. No external font or CDN request is needed at runtime, so the site also works offline after it loads.

---

Made with love for Chenu. Happy New Year 2027. ❤️
