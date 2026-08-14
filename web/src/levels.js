/** Echo’s Run — The Deep. Pixel-space blueprints (Y-down). */

export const TOTAL_LEVELS = 9;

export function makeTotem(x, y, kind) {
  const pts = kind === "gold" ? 100 : kind === "silver" ? 60 : 30;
  return { x, y, kind, got: false, pts };
}

export function makeExit(id, x, y) {
  return { id, x, y, w: 30, h: 44, hit: false, time: null };
}

export function makeMover(x, y, w, h, axis, dist, speed, phase = 0) {
  return { x, y, w, h, axis, dist, speed, phase, baseX: x, baseY: y, dx: 0, dy: 0 };
}

export function makePatrol(x, y, axis, dist, speed, phase = 0) {
  return {
    x,
    y,
    w: 14,
    h: 14,
    r: 8,
    axis,
    dist,
    speed,
    phase,
    baseX: x,
    baseY: y,
    bob: 0,
  };
}

export function makeCrumble(x, y, w, h = 16) {
  return { x, y, w, h, state: "idle", timer: 0, shake: 0 };
}

export function makeCap(x, y) {
  return { x, y, got: false, pts: 20 };
}

export function makeSpring(x, y, w = 36) {
  return { x, y, w, h: 14, pulse: 0 };
}

const THEMES = {
  tunnels: {
    fog: 0x0a0c10,
    fogDensity: 0.02,
    ambient: 0x243038,
    ground: 0x12100c,
    accent: 0x3d8f9e,
    ember: 0xc45c3a,
    gold: 0xe8b84a,
  },
  shafts: {
    fog: 0x0b1016,
    fogDensity: 0.018,
    ambient: 0x1c3038,
    ground: 0x10140e,
    accent: 0x4aa8b8,
    ember: 0xd46840,
    gold: 0xf0c45c,
  },
  spiral: {
    fog: 0x0c1014,
    fogDensity: 0.019,
    ambient: 0x243028,
    ground: 0x12140e,
    accent: 0x5cba9a,
    ember: 0xe07048,
    gold: 0xffd070,
  },
  shelves: {
    fog: 0x090c14,
    fogDensity: 0.017,
    ambient: 0x202838,
    ground: 0x0e1016,
    accent: 0x6a9ed0,
    ember: 0xc85038,
    gold: 0xe8c878,
  },
  crown: {
    fog: 0x0c0e14,
    fogDensity: 0.016,
    ambient: 0x283848,
    ground: 0x14161c,
    accent: 0x7ad0e0,
    ember: 0xff7048,
    gold: 0xffe08a,
  },
};

const SPECS = [
  { name: "Lower tunnels", theme: THEMES.tunnels, w: 1860, h: 2480, seed: "lt-1" },
  { name: "Drip caverns", theme: THEMES.tunnels, w: 1740, h: 2680, seed: "dc-2" },
  { name: "Mid shafts", theme: THEMES.shafts, w: 1680, h: 2840, seed: "ms-3" },
  { name: "Spiral climb", theme: THEMES.spiral, w: 1580, h: 3060, seed: "sc-4" },
  { name: "High shelves", theme: THEMES.shelves, w: 1980, h: 2920, seed: "hs-5" },
  { name: "Fungus gallery", theme: THEMES.spiral, w: 1760, h: 3180, seed: "fg-6" },
  { name: "Ember vents", theme: THEMES.crown, w: 1880, h: 3040, seed: "ev-7" },
  { name: "The choke", theme: THEMES.shelves, w: 1640, h: 3280, seed: "tc-8" },
  { name: "Crown of The Deep", theme: THEMES.crown, w: 2040, h: 3520, seed: "cd-9" },
];

function makeRand(seed) {
  let s = 0;
  const str = String(seed);
  for (let i = 0; i < str.length; i++) s = (s * 31 + str.charCodeAt(i)) >>> 0;
  if (!s) s = 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function generateLevel(spec) {
  const rand = makeRand(spec.seed);
  const { name, theme, w, h } = spec;
  const groundY = h - 72;
  const spawn = { x: 52, y: groundY - 62 };

  const platforms = [{ x: 0, y: groundY, w: 420, h: 72 }];
  const ladders = [];
  const movers = [];
  const crumbles = [];
  const hazards = [];
  const patrols = [];
  const totems = [];
  const fungi = [];
  const springs = [];

  hazards.push(
    { x: 460, y: groundY + 22, w: 90, h: 50 },
    { x: 720, y: groundY + 22, w: 110, h: 50 },
    { x: 1080, y: groundY + 22, w: 80, h: 50 }
  );

  let routeX = 70;
  let dir = 1;
  let prevY = groundY;
  let band = 0;

  while (prevY > 160) {
    band += 1;
    const gap = 76 + Math.floor(rand() * 16);
    const y = prevY - gap;
    const pw = 108 + Math.floor(rand() * 86);
    const step = 108 + rand() * 92;
    routeX += dir * step;
    if (routeX < 28) {
      routeX = 28;
      dir = 1;
    }
    if (routeX + pw > w - 28) {
      routeX = w - 28 - pw;
      dir = -1;
    }

    const roll = rand();
    if (roll < 0.11 && band > 3) {
      movers.push(
        makeMover(
          routeX,
          y,
          pw,
          16,
          rand() > 0.45 ? "x" : "y",
          46 + rand() * 42,
          0.65 + rand() * 0.4,
          rand() * 4
        )
      );
    } else if (roll < 0.2 && band > 3) {
      crumbles.push(makeCrumble(routeX, y, pw, 16));
    } else {
      platforms.push({ x: routeX, y, w: pw, h: 16 });
    }

    if (band % 3 === 0 || (band % 2 === 0 && rand() > 0.55)) {
      const lx = clamp(routeX + pw * (0.2 + rand() * 0.4), 16, w - 30);
      ladders.push({ x: lx, y, w: 18, h: Math.max(90, prevY - y + 10) });
    }

    if (rand() > 0.32) {
      const side = rand() > 0.5 ? 1 : -1;
      const sx = clamp(routeX + side * (170 + rand() * 140), 20, w - 160);
      const sy = y - 18 + rand() * 36;
      platforms.push({ x: sx, y: sy, w: 88 + rand() * 72, h: 16 });
    }

    if (rand() > 0.42) {
      const kinds = ["bronze", "bronze", "silver", "silver", "gold"];
      totems.push(
        makeTotem(routeX + pw * (0.3 + rand() * 0.4), y - 38, kinds[Math.floor(rand() * kinds.length)])
      );
    }
    if (rand() > 0.68) fungi.push(makeCap(routeX + 18 + rand() * (pw - 30), y - 28));
    if (rand() > 0.84) springs.push(makeSpring(routeX + pw * 0.5 - 18, y - 14));

    if (band > 2 && rand() > 0.7) {
      patrols.push(
        makePatrol(
          routeX + 24 + rand() * 40,
          y - 56,
          rand() > 0.4 ? "x" : "y",
          36 + rand() * 48,
          0.95 + rand() * 0.55,
          rand() * 5
        )
      );
    }

    if (band % 7 === 0) {
      hazards.push({ x: clamp(routeX + pw + 40, 40, w - 120), y: y + 8, w: 54, h: 28 });
    }

    prevY = y;
  }

  const crownCount = 5;
  for (let i = 0; i < crownCount; i++) {
    const cx = 40 + ((w - 200) / (crownCount - 1)) * i + (rand() - 0.5) * 50;
    const cy = 88 + i * 22 + rand() * 36;
    platforms.push({
      x: clamp(cx, 24, w - 170),
      y: cy,
      w: 120 + rand() * 50,
      h: 16,
    });
  }

  if (ladders.length < 6) {
    ladders.push({ x: 80, y: 200, w: 18, h: 280 });
  }

  return {
    name,
    theme,
    w,
    h,
    spawn,
    platforms,
    movers,
    crumbles,
    ladders,
    hazards,
    patrols,
    totems,
    fungi,
    springs,
    exits: [],
  };
}

function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

export function placeRandomExits(level, seed) {
  const rand = makeRand(seed);
  const highCut = level.h * 0.4;
  let cands = level.platforms.filter((p) => p.y < highCut && p.w >= 90);
  if (cands.length < 4) cands = level.platforms.filter((p) => p.y < level.h * 0.52 && p.w >= 80);
  cands = shuffle(cands, rand);

  const picked = [];
  for (const p of cands) {
    if (picked.length >= 3) break;
    const tooClose = picked.some((q) => {
      const dx = Math.abs(q.x + q.w / 2 - (p.x + p.w / 2));
      const dy = Math.abs(q.y - p.y);
      return dx < 180 && dy < 70;
    });
    if (!tooClose) picked.push(p);
  }
  while (picked.length < 3 && cands[picked.length]) picked.push(cands[picked.length]);
  if (!picked.length) {
    picked.push({ x: level.w * 0.5, y: 120, w: 140, h: 16 });
  }

  const ids = shuffle(["A", "B", "C"], rand);
  level.exits = picked.slice(0, 3).map((p, i) => {
    const x = Math.round(p.x + p.w * 0.5 - 15);
    const y = Math.round(p.y - 44);
    return makeExit(ids[i], clamp(x, 8, level.w - 40), Math.max(8, y));
  });
}

const LEVELS = SPECS.map(generateLevel);

export function cloneLevel(i, exitSeed = "boot") {
  const src = LEVELS[i];
  const level = {
    name: src.name,
    theme: src.theme,
    w: src.w,
    h: src.h,
    spawn: { ...src.spawn },
    platforms: src.platforms.map((p) => ({ ...p })),
    movers: src.movers.map((m) => ({ ...m, x: m.baseX, y: m.baseY, dx: 0, dy: 0 })),
    crumbles: src.crumbles.map((c) => ({ ...c, state: "idle", timer: 0, shake: 0 })),
    ladders: src.ladders.map((l) => ({ ...l })),
    hazards: src.hazards.map((h) => ({ ...h })),
    patrols: src.patrols.map((p) => ({ ...p, x: p.baseX, y: p.baseY, bob: 0 })),
    totems: src.totems.map((t) => ({ ...t, got: false })),
    fungi: src.fungi.map((f) => ({ ...f, got: false })),
    springs: src.springs.map((s) => ({ ...s, pulse: 0 })),
    exits: [],
  };
  placeRandomExits(level, `${exitSeed}-${i}-${src.name}`);
  return level;
}

export function allSolids(level) {
  const list = level.platforms.slice();
  for (const m of level.movers) list.push(m);
  for (const c of level.crumbles) {
    if (c.state !== "gone") list.push(c);
  }
  for (const s of level.springs) list.push(s);
  return list;
}
