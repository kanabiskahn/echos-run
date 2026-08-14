# Echo’s Run

Browser race-platformer set in **The Deep** (Firefly Medium / Exstinton).  
Now a **2.5D Three.js** run — same loop, bigger world.

**GitHub:** [kanabiskahn/echos-run](https://github.com/kanabiskahn/echos-run)  
**Studio:** Firefly Medium · Ryan Harris

---

## Play (local)

ES modules + Three.js — serve the folder (don’t open the HTML as a file):

```powershell
npx --yes serve web -p 5174
```

Then visit http://localhost:5174

---

## Layout

```text
echos-run/
├── web/                 # Current Three.js game (site-ready)
│   ├── index.html
│   ├── game.css
│   ├── src/
│   │   ├── game.js      # loop, physics, input, boards
│   │   ├── levels.js    # 5 shafts + new hazards
│   │   └── scene.js     # Three.js world, Echo, FX
│   └── legacy/          # previous 2D canvas build
├── .gitignore
└── README.md
```

**Website use:** copy or sync `web/` into the Firefly Medium site at  
`Website/games/echos-run/`  
(keep the site chrome in that copy’s `index.html`).

---

## What’s in the game

- 9 tall caverns in **The Deep**, exits A · B · C (high, shuffled each run)
- Low-poly Echo, bioluminescent lighting, fog, spores, bloom
- Run, boost, ladders, **air-jump**
- Moving shelves, crumbling rock, spore sentries, bounce springs
- Totems → score · glowcaps → score + boost
- Pickup combo bonus
- Weekly objectives (includes glowcaps / springs)
- Keyboard + mouse + touch
- Top 10 boards (3-letter tag)

**Still planned:** shared online board, more shafts / seeded runs, Deep story hooks.

The old 2D canvas build is in `web/legacy/`.

---

## License / rights

© Firefly Medium. All rights reserved.  
Game, characters, and The Deep / Exstinton lore are original IP.  
No open-source license is granted unless added later in writing.
