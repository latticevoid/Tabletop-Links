<div align="center">

<div align="center" style="width: 100%; height: 280px; overflow: hidden; border-radius: 12px;">
  <img src="/image.jpg" alt="Tabletop Links" width="100%" height="280" style="width: 100%; height: 280px; object-fit: cover; object-position: center; display: block;" />
</div>

# Tabletop Links

**A tactile 3D tabletop mini-golf game built with React, Three.js, TypeScript, and Tailwind CSS.**  
*Sloped ramps · Spinning windmills · Moving brass bumpers · Boost lanes · Procedural audio · Hole-in-one confetti*

<br />

[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-000000?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

![Courses](https://img.shields.io/badge/Courses-9_Holes-1d4c30?style=flat-square)
![Total Par](https://img.shields.io/badge/Total_Par-31-c99e4c?style=flat-square)
![Assets](https://img.shields.io/badge/External_Assets-Zero-b83b28?style=flat-square)
![Persistence](https://img.shields.io/badge/Scores-localStorage-52463a?style=flat-square)

<br />

[Overview](#-overview) · [The 9 Holes](#-the-nine-holes-par-31) · [Controls](#-controls) · [Architecture](#-architecture) · [Getting Started](#-getting-started) · [Author](#-author)

</div>

---

## ✨ Overview

**Tabletop Links** brings miniature golf to a sunlit drafting table. Every hole is framed on a custom walnut-and-brass diorama plinth rendered completely procedurally—no downloaded 3D models, texture packs, or audio files required.

> [!NOTE]
> Everything from the striped turf grain, travertine stone, rippled sand, and dimpled golf ball to the windmill tower, lighthouse, cacti, alpine cabin, and Web Audio chimes is generated at runtime in pure TypeScript.

### Highlights

| Feature | What You Get |
| :--- | :--- |
| 🏞️ **9 Diorama Courses** | Distinct themes—meadow, windmill, terrace, pinball court, harbor, canyon, clockwork, alpine, and observatory |
| 🎱 **Custom 3D Physics** | Substepped (`4×`) collision solver with slopes, gravity, sand drag, boost pads, angled walls, moving gates, spinning blades, and cup lip funneling |
| 🎯 **1-Bounce Aim Preview** | Real-time dotted trajectory preview that reflects off walls and bumpers as you pull back |
| 🔊 **Procedural Soundscape** | Web Audio synthesizer for putts, wood clacks, brass bumper chimes, boost whooshes, water splashes, cup rattles, and fanfare arpeggios |
| 🎉 **Celebration Bursts** | Zero-GC pooled `InstancedMesh` system (`160` particles) for hole-in-one confetti, bumper sparks, and water splashes |
| 🏆 **Scorecard & Records** | Par-relative labels (`Hole in One!`, `Albatross`, `Eagle`, `Birdie`, `Par`, `Bogey`+), hole directory, and best-score persistence via `localStorage` |
| 📷 **Flexible Camera** | Free orbit, scroll zoom, and three view presets: `Follow`, `Top`, and `Low` |

---

## ⛳ The Nine Holes (Par 31)

| # | Hole | Theme | Par | Signature Mechanics |
| :-: | :--- | :--- | :-: | :--- |
| `01` | **Meadow Welcome** | Meadow | **2** | Straight ace lane flanked by brass bumpers and tucked corner banks |
| `02` | **The Windmill Gate** | Windmill | **3** | Rotating windmill blade sweeping in front of a stone arch with sand traps |
| `03` | **Twin Terrace** | Terrace | **3** | Elevated upper green connected by a brass-railed center ramp |
| `04` | **Bumper Court** | Pinball | **3** | Rubber bounce corners and three patrolling crimson/brass bumpers |
| `05` | **Harbor Bridges** | Harbor | **3** | Dual boardwalks over a sapphire pond with a left-lane express boost strip |
| `06` | **Canyon Switchback** | Canyon | **4** | Terracotta S-bend, sliding block gate, desert sand bunker, and cliff ramp |
| `07` | **Clockwork Courtyard** | Clockwork | **4** | Counter-rotating twin spinners, dual boost pads, and stone courtyard |
| `08` | **Alpine Roller** | Alpine | **4** | Downhill roller drop, valley sand drift, sliding gate, and uphill cabin green |
| `09` | **Grand Observatory** | Observatory | **5** | Multi-tier finale with boost ramp, flanking ponds, moving bumpers, and spinner |

<details>
<summary><b>📊 Scoring Terminology</b></summary>

<br />

| Strokes vs Par | Label |
| :-: | :--- |
| `1` stroke total | **Hole in One!** |
| `-3` or better | **Albatross** |
| `-2` | **Eagle** |
| `-1` | **Birdie** |
| `0` | **Par** |
| `+1` | **Bogey** |
| `+2` | **Double Bogey** |
| `+3` or worse | **`+N`** |

</details>

---

## 🎮 Controls

| Action | Mouse / Touch | Keyboard |
| :--- | :--- | :--- |
| **Aim & Set Power** | Click & drag backward anywhere on the course | `Arrow` keys or `WASD` |
| **Putt** | Release drag | `Space` |
| **Orbit Camera** | Right-drag or `Shift` + drag | `Q` / `E` |
| **Zoom Camera** | Mouse wheel | — |
| **Cycle Camera Mode** | Top-right camera button (`Follow` / `Top` / `Low`) | `C` |
| **Restart Hole** | Top-right restart button | `R` |
| **Mute / Unmute** | Top-right audio button | `M` |
| **Pause / Resume** | Top-right pause button | `Esc` / `P` |

> [!TIP]
> On **Hole 5 (Harbor Bridges)**, try the narrow left boardwalk boost strip for an aggressive shot straight toward the cup—or play it safe along the wider right bridge to stay dry!

---

## 🏗 Architecture

The simulation is cleanly decoupled from React: pure physics and scoring logic live in standalone TypeScript modules (tested directly with `node:test`), while the Three.js scene owns the animation loop and pushes lightweight HUD snapshots back to React.

```mermaid
flowchart LR
    subgraph UI["React Shell (src/components)"]
        App[App.tsx]
        Title[TitleOverlay]
        Hud[GameHud]
        Modals[Modals]
    end

    subgraph Engine["3D Engine & Loop (src/game)"]
        Eng[engine.ts]
        Props[props.ts]
        Tex[textures.ts]
        Aud[audio.ts]
    end

    subgraph Core["Pure Domain Logic (src/game)"]
        Courses[courses.ts]
        Phys[physics.ts]
        Rules[rules.ts]
        Types[types.ts]
    end

    App --> Title & Hud & Modals
    App <-->|callbacks & snapshots| Eng
    Eng --> Props & Tex & Aud
    Eng --> Phys & Courses & Rules
    Phys --> Courses & Types
    Rules --> Types
```

<details>
<summary><b>📁 Project Structure</b></summary>

<br />

```text
src/
├── App.tsx                  # Root shell, keyboard shortcuts, and state wiring
├── index.css                # Tailwind v4 import, fonts, and viewport styling
├── main.tsx                 # React entry point
├── components/
│   ├── TitleOverlay.tsx     # Emblem lockup, Play / Select Hole actions, and footer
│   ├── GameHud.tsx          # Hole/par card, floating toolbar, power bar, and footer
│   └── Modals.tsx           # Course directory, pause menu, and scorecard dialogs
└── game/
    ├── courses.ts           # All 9 handcrafted hole definitions (geometry, hazards, props)
    ├── engine.ts            # Three.js renderer, lighting, camera, input, particles, loop
    ├── physics.ts           # Pure substepped 3D physics & 1-bounce aim preview
    ├── physics.test.ts      # Automated node:test suite for physics & scoring
    ├── props.ts             # Composite 3D props (windmill, lighthouse, cabin, trees, etc.)
    ├── rules.ts             # Par labels, scorecard totals, and localStorage persistence
    ├── textures.ts          # Procedural CanvasTexture PBR & bump map generators
    ├── audio.ts             # Procedural Web Audio synthesizer
    └── types.ts             # Shared TypeScript interfaces
```

</details>

<details>
<summary><b>🎨 Visual & Audio Craft</b></summary>

<br />

- **Procedural Canvas Textures** (`src/game/textures.ts`): Striped turf bump, walnut wood grain & bump, boardwalk planks, travertine masonry & bump, rippled sand & bump, chevron boost pad, linen drafting tabletop with faint grid, dimpled golf ball bump, contact shadow disc, and lighthouse stripes.
- **Composite Diorama Props** (`src/game/props.ts`): Cypress, oak, and pine trees, stone-and-canvas windmill with rotating rotor, birdhouse, glowing lanterns, wooden bench, brass bollards, hedges, boulders, lilypads, striped lighthouse, cacti, mesa arch, alpine cabin, and domed grand observatory.
- **Synthesized Web Audio** (`src/game/audio.ts`): Unlocked cleanly on first user gesture with zero external audio downloads.

</details>

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** `18+` and **npm**

### Commands

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (http://localhost:3000)
npm run dev

# 3. Type-check the codebase
npm run lint

# 4. Run physics & scoring unit tests
npx tsx --test src/game/physics.test.ts

# 5. Build for production
npm run build

# 6. Preview the production bundle
npm run preview
```

---

## 🧪 Testing

The core physics engine and scoring rules are verified with Node's built-in test runner (`node:test`) covering:

- [x] Tee and cup surface placement across all 9 holes
- [x] Hole 1 straight ace putt capture
- [x] Wall bounce reflection physics
- [x] Ramp climbing on elevated terraces
- [x] Moving bumper collisions and kick response
- [x] Water hazard splash detection and recovery + bridge support
- [x] Aim trajectory preview bounce rays
- [x] Par delta calculation, labels, and personal best record tracking

Run the full suite anytime with:

```bash
npx tsx --test src/game/physics.test.ts
```

---

## 👤 Author

<div align="center">

Built by **@latticevoid**

[![Instagram](https://img.shields.io/badge/Instagram-%40latticevoid-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://instagram.com/latticevoid)

<sub>Thanks for playing — go sink a Hole in One! ⛳</sub>

</div>
