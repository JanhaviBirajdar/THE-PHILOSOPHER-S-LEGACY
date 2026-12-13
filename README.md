# THE PHILOSOPHER'S LEGACY

> **"Discover the Magic. Uncover the Mystery. Become a Legend."**

An original third-person 3D open-world fantasy adventure built with **React, TypeScript, Three.js, React Three Fiber, Drei, Rapier Physics, Zustand, Framer Motion, Tailwind CSS, and Supabase**.

---

## Milestone 1 Playable Vertical Slice

This build delivers the complete Milestone 1 playable demo:

1. **Animated 3D Main Menu** — Live WebGL floating relic & candle-lantern showcase, New Adventure, Continue Adventure (persisted across refreshes), Character Customization, Multiplayer & Co-op Chess, Settings (Low/Medium/High quality presets), and How to Play.
2. **Interactive 3D Character Creation** — Real-time rotating 3D wizard preview with customizable name, complexion, 5 hairstyles, hair colors, 3 outfits, 5 cloak colors, and accessories.
3. **Chapter I — Bramblewood Cottage (Mysterious Home & Garden)** — Full third-person over-the-shoulder controller with Rapier physics, camera collision, sprinting, jumping, crouching, collectibles, and 3 interactive mysterious phenomena (levitating porch lanterns, glowing sundial inscription, humming heirloom relic).
4. **Invitation Cinematic & Dialogue** — Envoy Aurelia Vance & her brass owl construct deliver the Astralwick Academy Invitation via branching dialogue and awaken the Moonstone Waygate.
5. **Chapter II — Lanternwick Market & Wand Shop** — Step through the Waygate into a magical cobblestone shopping street, visit Vespera's Fine Wands to bind one of 4 unique wands, collect the *Primer of Luminous Arts* spellbook, and unlock **Lumis** and **Kinetis**.
6. **First Spell Puzzle & Archive Gate** — Aim and cast **Lumis** (`1` + `F`/Click) to illuminate the shadowed pedestal, then strike all 3 Resonance Crystals with **Kinetis** (`2` + `F`/Click) to unseal the Archive Gate and complete Milestone 1.

---

## Controls

| Input | Action |
|---|---|
| `W / A / S / D` or Arrow Keys | Move Wizard |
| `SHIFT` | Sprint |
| `SPACE` | Jump |
| `C` | Toggle Crouch |
| `Mouse Drag` / `Scroll` | Rotate Camera / Zoom Distance |
| `E` | Interact / Collect / Speak |
| `F` or `Left Click` | Cast Selected Spell |
| `1–5` or `Q` | Switch Spell / Open Spell Wheel |
| `TAB` / `J` / `M` / `ESC` | Inventory / Quest Journal / World Map / Pause |

Touch devices (or Desktop with *Virtual Touch Controls: Always* in Settings) include a left virtual joystick and right-side Jump, Sprint, Interact, Cast, and Spell Switch buttons.

---

## Installation & Local Development

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Configure Supabase for online multiplayer & cloud saves
cp .env.example .env

# 3. Start the Vite dev server
npm run dev

# 4. Typecheck & build for production
npm run build
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for architecture and Vercel/Supabase deployment details.
