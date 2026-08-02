# Echo’s Run

Browser race-platformer set in **The Deep** (Firefly Medium / Exstinton).

**GitHub:** [kanabiskahn/echos-run](https://github.com/kanabiskahn/echos-run)  
**Studio:** Firefly Medium · Ryan Harris  

---

## Play (local)

Open the web build:

```text
web/index.html
```

Or from this folder:

```powershell
npx --yes serve web -p 5174
```

Then visit http://localhost:5174

---

## Layout

```text
echos-run/
├── web/                 # Current HTML5 game (site-ready)
│   ├── index.html
│   ├── game.js
│   └── game.css
├── .gitignore           # Godot-friendly
└── README.md
```

**Website use:** copy or sync `web/` into the Firefly Medium site at  
`Website/games/echos-run/`  
(or host this repo via GitHub Pages and link from the arcade).

---

## What’s in the game

- 5 vertical levels, exits A · B · C  
- Run, boost, ladders  
- Totems → score; full run → top 10 boards (3-letter tag)  
- Weekly objectives  
- Keyboard + mouse + touch  

**Planned:** Godot port, fungus/mushroom collectibles, more levels / random levels, Deep story hooks.

---

## License / rights

© Firefly Medium. All rights reserved.  
Game, characters, and The Deep / Exstinton lore are original IP.  
No open-source license is granted unless added later in writing.

---

## Godot (next)

When the Godot project lands, keep it at the repo root (or `godot/`) and export web builds into `web/` for the site.
