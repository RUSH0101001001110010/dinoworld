# 🦕 DINOWORLD — *Little Eggs. Big Adventures.*

A mobile-first **augmented reality** dinosaur adventure for the web.
Mama Dino has lost seven eggs. Explore your real surroundings through your phone camera, find each egg, watch it hatch into an animated 3D baby, befriend all seven, and bring the family home.

Built with **React + Vite + TypeScript + Three.js**, **WebXR** (immersive-ar, Hit Test, Anchors, DOM Overlay) and **MindAR** image tracking as a fallback.

---

## ✨ What's in the game

The UI recreates the approved 12-screen storyboard (`reference/ui-storyboard.jpg`); every screen is a working React component.

| # | Screen | Route / component | What happens |
|---|---|---|---|
| 1 | Welcome | `#/` · `Welcome.tsx` | Chompy popping out of an egg, Start / Continue Adventure, sound toggle, menu |
| 2 | Meet Mama Dino | `#/story` · `Story.tsx` | Coral wave header, Mama Dino, paged dialogue card, "I'll Help!" |
| 3 | Your Mission | `#/mission` · `Mission.tsx` | Seven egg slots (fill in as you find babies), how-to-play steps, Explore Now |
| 4 | AR camera | `#/ar` · `ARScreen.tsx` | Real camera AR: back, egg counter, hint bubble, corner reticle, Collection / big place button / Hint |
| 5 | You found an Egg! | overlay · `StoryOverlays.tsx` | Opens when you tap an egg in AR — "Tap to Hatch!" |
| 6 | It's Hatching! | HUD over the live AR view | Shake → cracks → shell splits → baby pops out, with progress dots |
| 7 | New Friend! | sheet over AR | Teal header, the baby, name, species, quote, **Let's Be Friends!** Tap the camera view above the sheet to close it — the baby stays and can be tapped again |
| 8 | My Dino Family | `#/collection` · `Collection.tsx` | Found babies + locked "???" eggs, x / 7 progress, bottom nav. Saved in `localStorage` |
| 9 | Profile | `#/profile/<id>` · `Profile.tsx` | Big art, name, species, personality chips, Dino Facts, quote, prev/next arrows, **See in 3D** (the AR model) |
| 10 | Explore | `#/explore` · `ExploreMap.tsx` | Illustrated map of the seven egg spots; the next egg wobbles; tap to search in AR |
| 11 | The Big Reunion | `#/reunion` · `Reunion.tsx` | Mama surrounded by her babies, confetti, dialogue, Complete Adventure |
| 12 | Adventure Complete | `#/complete` · `Complete.tsx` | Trophy, checklist, Play Again |

Screens 8–10 share the bottom navigation (home · raised play button → AR · family book). Every screen has the back circle and the 2×2-dots menu (sound, home, map, family, markers, new game).

**The cast** (from the approved lineup, `reference/character-lineup.jpg`): Mama Dino and seven babies —
Tricky (Triceratops) · Chompy (T. rex) · Spike (Stegosaurus) · Noodles (Brachiosaurus) · Pebble (Ankylosaurus) · Bubbles (Parasaurolophus) · Floppy (Pterodactylus — a flying reptile, not a dinosaur; the game says so).

Each character has an individual transparent PNG + thumbnail cut from the lineup (`public/assets/characters/<id>/`) for the 2D screens, and a matching procedural Three.js model (colours sampled from the lineup) for AR. Floppy hovers and flaps its wings; everyone blinks, breathes and bounces.

---

## 📱 AR modes & device compatibility (honest version)

| Mode | How it works | Where it works |
|---|---|---|
| **World AR** (best) | WebXR `immersive-ar` session, rear camera, **Hit Test API** finds real floors/tables, reticle placement, **Anchors API** locks eggs to the world (when the browser supports anchors), DOM overlay UI. Babies can also *follow you*. | **Android + Chrome** with *Google Play Services for AR* installed (most modern Android phones). |
| **Marker AR** | MindAR natural-image tracking on the live rear camera feed. Each of the seven printable egg markers anchors its own egg. Content is attached to the **marker**, not to arbitrary surfaces. | **iPhone Safari**, Android browsers without WebXR, laptops with a camera. |
| **3D Preview** | No camera — a 3D forest clearing with the hidden eggs. Clearly labelled “not AR”. | Anything with WebGL (desktops, projectors for a jury demo). |

The AR screen detects support automatically and recommends the right mode. iOS Safari does **not** support WebXR AR, so iPhones use Marker AR.

> ⚠️ Camera and WebXR only work on **HTTPS** (or `localhost`). Testing on `localhost` on your PC does **not** prove phone AR works — test the deployed `https://` link on the phone.

---

## 🚀 Run locally

```bash
npm install
npm run dev          # http://localhost:5173 (desktop preview / 3D Preview mode)
npm run build        # type-check + production build into dist/
npm run preview      # serve the production build
```

### Testing on your phone over Wi-Fi

```bash
npm run dev:phone
```

This starts Vite on your network with a self-signed HTTPS certificate. Open the `https://<your-PC-ip>:5173` URL it prints on your phone (same Wi-Fi), accept the certificate warning, and try World AR / Marker AR. The most reliable test is still the Vercel deployment.

---

## 🖨️ Markers (for Marker AR)

1. Open the game → **menu (2×2 dots) → Printable egg markers** (or `/#/markers`).
2. Tap **Print all** (one marker per page) or download each PNG. You can also show them on a laptop/tablet screen.
3. Make them at least ~10 cm wide, lay them flat in good light, avoid glare.
4. Play button → **Marker AR** → point the camera at a marker.

Files: `public/markers/marker-1.png … marker-7.png` and the pre-compiled MindAR target file `public/markers/targets.mind`.

**Regenerating markers** (only if you change `src/ar/markers.ts` or the character colours): run `npm run dev`, open `http://localhost:5173/#/dev/markers`, press **Generate & compile**. Keep the tab in the foreground. It overwrites the PNGs and `targets.mind` in `public/markers/`. If `targets.mind` is ever missing, the game compiles the markers in the browser on first use (slow on phones).

## 🎨 Regenerating the character art

The PNGs in `public/assets/characters/` are cut out of `reference/character-lineup.jpg`:

```bash
pip install pillow numpy
python tools/extract_characters.py            # writes <id>.png and <id>-thumb.png per character
```

Crop boxes per character are at the top of the script.

---

## ☁️ Deploy to Vercel via GitHub

1. Create a new GitHub repository and push this folder (install Git first if needed):
   ```bash
   git init
   git add .
   git commit -m "DINOWORLD"
   git branch -M main
   git remote add origin https://github.com/<you>/dinoworld.git
   git push -u origin main
   ```
2. In Vercel → **Add New… → Project** → import the repository.
3. Framework preset: **Vite** (auto-detected). Build command `npm run build`, output `dist` (already set in `vercel.json`). No environment variables are needed.
4. Deploy, then open the `https://….vercel.app` link on your phone.

`vercel.json` also sends a `Permissions-Policy` header allowing camera and `xr-spatial-tracking` for the site.

---

## 📲 Mobile testing checklist

- [ ] Opens on the phone over HTTPS, no horizontal scrolling (360 / 375 / 390 / 430 px widths)
- [ ] Start → Mama Dino → Mission → Explore map → play button (AR)
- [ ] Android Chrome: World AR asks for camera permission, corner reticle turns yellow on the floor, the big button uncovers an egg
- [ ] Tap the egg → "You found an Egg!" → Tap to Hatch → "It's Hatching!" → speech bubble → "New Friend!" sheet
- [ ] Tap the camera view above the sheet → it closes, the baby stays in AR and can be tapped again
- [ ] Let's Be Friends → toast + counter updates → next egg can be placed
- [ ] iPhone: Marker AR shows eggs on the printed markers
- [ ] Reload → collection is still saved
- [ ] At 7/7 → “Return to Mama” → reunion → Adventure Complete → Play Again
- [ ] Mute button silences everything

---

## 🗂️ Project structure

```
public/
  assets/characters/  one folder per character: <id>.png + <id>-thumb.png (cut from the lineup)
  markers/            seven printable markers + compiled MindAR targets.mind
  vendor/mindar/      MindAR image-tracking build (MIT), loaded only in Marker AR
reference/            the approved UI storyboard and character lineup
tools/                extract_characters.py (cuts character PNGs out of the lineup)
src/
  data/               ✏️ dinosaurs.ts (names, colours, dialogue, verified facts), story.ts
  game/               progress.ts (localStorage store), PlayWorld.ts (eggs, hatching, taps — shared by all modes)
  characters/         DinoFactory.ts (procedural 3D babies + Mama), DinoAnimator.ts, Egg.ts, thumbnails.ts
  ar/                 WebXRMode.ts, MarkerMode.ts, PreviewMode.ts, markers.ts
  three/              toolkit.ts (toon materials, particles), environment.ts (forest props)
  audio/              sound.ts — all sounds synthesised live with Web Audio (original, no licences)
  components/         UI kit · Chrome (wave headers, top bar, menu, bottom nav) · Art (character art, eggs,
                      trophy, map) · StoryOverlays (screens 5–7 + profile body) · MiniStage/DinoViewer (3D)
  pages/              Welcome, Story, Mission, ExploreMap, ARScreen, Collection, Profile, Reunion, Complete,
                      Markers, DevMarkers
  styles/             global.css (base kit) + theme.css (storyboard palette and screen styles)
```

**Editing characters:** change `src/data/dinosaurs.ts` — dialogue, personality, facts, voice pitch, colours. No game logic changes needed.

---

## 🎨 Assets & credits

- Character illustrations come from the project's own approved character lineup (`reference/character-lineup.jpg`), cut into individual transparent PNGs by `tools/extract_characters.py`.
- The 3D AR models, eggs, environments, SVG illustrations, icons, logo and sounds are generated in code — no external models, images or audio files.
- Fonts: Baloo 2 and Nunito (SIL Open Font License), bundled via Fontsource.
- MindAR by HiuKim Yuen — MIT licence (`public/vendor/mindar/LICENSE.txt`).
- Three.js — MIT licence.

Scientific facts were checked against museum/encyclopaedia sources; personalities and jokes are fiction and are shown separately from the facts.
