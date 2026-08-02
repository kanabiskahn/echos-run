(() => {
  "use strict";

  const STORAGE = {
    score: "fm_echos_run_score_v3",
    time: "fm_echos_run_time_v3",
    weekly: "fm_echos_run_weekly_v3",
  };
  const MAX_SCORES = 10;
  const TOTAL_LEVELS = 5;
  const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  const el = {
    level: document.getElementById("hud-level"),
    score: document.getElementById("hud-score"),
    totems: document.getElementById("hud-totems"),
    time: document.getElementById("hud-time"),
    boost: document.getElementById("hud-boost"),
    week: document.getElementById("hud-week"),
    obj: document.getElementById("hud-obj"),
    objMax: document.getElementById("hud-obj-max"),
    overlay: document.getElementById("overlay"),
    panelTitle: document.getElementById("panel-title"),
    panelBody: document.getElementById("panel-body"),
    weekBox: document.getElementById("week-box"),
    weekList: document.getElementById("week-list"),
    btnStart: document.getElementById("btn-start"),
    exitTimes: document.getElementById("exit-times"),
    controls: document.getElementById("controls-list"),
    ladderScore: document.getElementById("ladder-score"),
    ladderTime: document.getElementById("ladder-time"),
    ladderWeekly: document.getElementById("ladder-weekly"),
    toast: document.getElementById("toast"),
    touch: document.getElementById("touch"),
    initialsBox: document.getElementById("initials-box"),
    btnSubmit: document.getElementById("btn-submit-score"),
    init0: document.getElementById("init-0"),
    init1: document.getElementById("init-1"),
    init2: document.getElementById("init-2"),
  };

  let pendingResults = null;
  let initials = ["A", "A", "A"];
  let initFocus = 0;
  let lastTag = "AAA";

  const keys = new Set();
  const pad = {
    left: false,
    right: false,
    up: false,
    down: false,
    run: false,
    boost: false,
  };
  /** Mouse / pointer over canvas (world + UI) */
  const mouse = {
    over: false,
    x: 0, // canvas CSS-pixel space
    y: 0,
    worldX: 0,
    worldY: 0,
    left: false,
    right: false,
    middle: false,
  };

  /** @type {'title'|'playing'|'transition'|'won'|'dead'} */
  let phase = "title";
  let levelIndex = 0;
  let last = 0;
  let levelTime = 0;
  let totalTime = 0;
  let score = 0;
  let totemsGot = 0;
  let totemsByKind = { gold: 0, silver: 0, bronze: 0 };
  /** @type {string[]} exit id used to clear each level */
  let exitsUsed = [];
  let deaths = 0;
  let cameraX = 0;
  let cameraY = 0;
  let boostMeter = 100;
  let boostActive = 0;
  let jumpBuf = 0;
  let jumpHeld = false;
  let jumpCut = false;
  let coyote = 0;
  let wasOnGround = false;
  let mouseJumpPulse = false;
  let mouseSteerHold = 0;
  let transitionT = 0;
  let toastT = 0;
  let camTX = 0;
  let camTY = 0;
  /** @type {{id:string,label:string,check:function,done:boolean}[]} */
  let weeklyObjectives = [];
  let weekKey = "";

  const player = {
    x: 40,
    y: 0,
    w: 20,
    h: 28,
    vx: 0,
    vy: 0,
    onGround: false,
    onLadder: false,
    facing: 1,
  };

  /** @type {LevelRuntime|null} */
  let level = null;

  /**
   * @typedef {{x:number,y:number,w:number,h:number}} Rect
   * @typedef {{x:number,y:number,w:number,h:number}} Ladder
   * @typedef {{x:number,y:number,kind:'gold'|'silver'|'bronze',got:boolean,pts:number}} Totem
   * @typedef {{id:string,x:number,y:number,w:number,h:number,hit:boolean,time:number|null}} ExitGate
   * @typedef {{
   *   name:string, w:number, h:number, spawn:{x:number,y:number},
   *   platforms:Rect[], ladders:Ladder[], hazards:Rect[],
   *   totems:Totem[], exits:ExitGate[]
   * }} LevelRuntime
   */

  // --- Level blueprints (vertical maps, 3 exits each) ---

  function makeTotem(x, y, kind) {
    const pts = kind === "gold" ? 100 : kind === "silver" ? 60 : 30;
    return { x, y, kind, got: false, pts };
  }

  function makeExit(id, x, y) {
    return { id, x, y, w: 30, h: 44, hit: false, time: null };
  }

  /** @returns {LevelRuntime[]} */
  function buildAllLevels() {
    return [
      // Level 1 — Lower tunnels
      {
        name: "Lower tunnels",
        w: 1600,
        h: 1100,
        spawn: { x: 48, y: 980 },
        platforms: [
          { x: 0, y: 1040, w: 360, h: 60 },
          { x: 280, y: 960, w: 140, h: 20 },
          { x: 480, y: 900, w: 160, h: 20 },
          { x: 700, y: 840, w: 120, h: 20 },
          { x: 880, y: 920, w: 200, h: 20 },
          { x: 1120, y: 860, w: 140, h: 20 },
          { x: 1320, y: 980, w: 280, h: 120 },
          { x: 40, y: 780, w: 180, h: 20 },
          { x: 300, y: 700, w: 120, h: 20 },
          { x: 520, y: 640, w: 200, h: 20 },
          { x: 800, y: 580, w: 160, h: 20 },
          { x: 1040, y: 520, w: 180, h: 20 },
          { x: 1280, y: 460, w: 200, h: 20 },
          { x: 200, y: 480, w: 140, h: 20 },
          { x: 80, y: 360, w: 160, h: 20 },
          { x: 400, y: 300, w: 180, h: 20 },
          { x: 700, y: 260, w: 140, h: 20 },
          { x: 980, y: 220, w: 200, h: 20 },
          { x: 1280, y: 180, w: 220, h: 20 },
          { x: 600, y: 420, w: 100, h: 20 },
        ],
        ladders: [
          { x: 150, y: 780, w: 18, h: 260 },
          { x: 560, y: 640, w: 18, h: 260 },
          { x: 900, y: 580, w: 18, h: 340 },
          { x: 200, y: 360, w: 18, h: 120 },
          { x: 1100, y: 220, w: 18, h: 300 },
        ],
        hazards: [
          { x: 400, y: 1060, w: 70, h: 40 },
          { x: 640, y: 1060, w: 80, h: 40 },
          { x: 1000, y: 1060, w: 90, h: 40 },
        ],
        totems: [
          makeTotem(340, 920, "bronze"),
          makeTotem(560, 860, "bronze"),
          makeTotem(120, 740, "silver"),
          makeTotem(620, 600, "bronze"),
          makeTotem(880, 540, "silver"),
          makeTotem(1400, 420, "gold"),
          makeTotem(160, 320, "silver"),
          makeTotem(760, 220, "gold"),
          makeTotem(1400, 140, "bronze"),
        ],
        exits: [
          makeExit("A", 1400, 936),
          makeExit("B", 1320, 416),
          makeExit("C", 1400, 136),
        ],
      },
      // Level 2 — Mid shafts
      {
        name: "Mid shafts",
        w: 1500,
        h: 1200,
        spawn: { x: 40, y: 1080 },
        platforms: [
          { x: 0, y: 1140, w: 280, h: 60 },
          { x: 320, y: 1060, w: 120, h: 18 },
          { x: 500, y: 980, w: 140, h: 18 },
          { x: 720, y: 900, w: 100, h: 18 },
          { x: 900, y: 1020, w: 180, h: 18 },
          { x: 1140, y: 940, w: 160, h: 18 },
          { x: 1320, y: 1080, w: 180, h: 120 },
          { x: 80, y: 860, w: 160, h: 18 },
          { x: 360, y: 780, w: 140, h: 18 },
          { x: 600, y: 700, w: 180, h: 18 },
          { x: 880, y: 640, w: 120, h: 18 },
          { x: 1100, y: 560, w: 200, h: 18 },
          { x: 200, y: 560, w: 120, h: 18 },
          { x: 40, y: 440, w: 160, h: 18 },
          { x: 320, y: 360, w: 140, h: 18 },
          { x: 560, y: 280, w: 160, h: 18 },
          { x: 820, y: 220, w: 140, h: 18 },
          { x: 1080, y: 160, w: 220, h: 18 },
          { x: 700, y: 480, w: 100, h: 18 },
          { x: 1280, y: 400, w: 160, h: 18 },
        ],
        ladders: [
          { x: 100, y: 860, w: 18, h: 280 },
          { x: 420, y: 780, w: 18, h: 280 },
          { x: 680, y: 700, w: 18, h: 200 },
          { x: 980, y: 640, w: 18, h: 380 },
          { x: 120, y: 440, w: 18, h: 120 },
          { x: 900, y: 220, w: 18, h: 260 },
        ],
        hazards: [
          { x: 280, y: 1160, w: 60, h: 40 },
          { x: 680, y: 1160, w: 100, h: 40 },
          { x: 1080, y: 1160, w: 70, h: 40 },
        ],
        totems: [
          makeTotem(360, 1020, "bronze"),
          makeTotem(560, 940, "bronze"),
          makeTotem(140, 820, "silver"),
          makeTotem(700, 660, "bronze"),
          makeTotem(1200, 520, "gold"),
          makeTotem(260, 520, "silver"),
          makeTotem(100, 400, "bronze"),
          makeTotem(640, 240, "silver"),
          makeTotem(1200, 120, "gold"),
          makeTotem(1360, 360, "bronze"),
        ],
        exits: [
          makeExit("A", 1380, 1036),
          makeExit("B", 1320, 356),
          makeExit("C", 1200, 116),
        ],
      },
      // Level 3 — Spiral climb
      {
        name: "Spiral climb",
        w: 1400,
        h: 1300,
        spawn: { x: 60, y: 1180 },
        platforms: [
          { x: 0, y: 1240, w: 320, h: 60 },
          { x: 360, y: 1160, w: 100, h: 16 },
          { x: 520, y: 1080, w: 100, h: 16 },
          { x: 680, y: 1000, w: 100, h: 16 },
          { x: 840, y: 920, w: 100, h: 16 },
          { x: 1000, y: 1000, w: 160, h: 16 },
          { x: 1180, y: 1120, w: 220, h: 180 },
          { x: 200, y: 920, w: 120, h: 16 },
          { x: 80, y: 800, w: 140, h: 16 },
          { x: 320, y: 720, w: 120, h: 16 },
          { x: 520, y: 640, w: 140, h: 16 },
          { x: 760, y: 560, w: 120, h: 16 },
          { x: 980, y: 480, w: 160, h: 16 },
          { x: 1200, y: 400, w: 140, h: 16 },
          { x: 100, y: 560, w: 120, h: 16 },
          { x: 40, y: 400, w: 140, h: 16 },
          { x: 280, y: 300, w: 140, h: 16 },
          { x: 520, y: 220, w: 160, h: 16 },
          { x: 800, y: 160, w: 180, h: 16 },
          { x: 1100, y: 120, w: 200, h: 16 },
        ],
        ladders: [
          { x: 250, y: 920, w: 18, h: 320 },
          { x: 140, y: 800, w: 18, h: 120 },
          { x: 580, y: 640, w: 18, h: 440 },
          { x: 840, y: 560, w: 18, h: 360 },
          { x: 160, y: 400, w: 18, h: 160 },
          { x: 900, y: 160, w: 18, h: 320 },
        ],
        hazards: [
          { x: 340, y: 1260, w: 80, h: 40 },
          { x: 900, y: 1260, w: 100, h: 40 },
        ],
        totems: [
          makeTotem(400, 1120, "bronze"),
          makeTotem(720, 960, "bronze"),
          makeTotem(160, 880, "silver"),
          makeTotem(400, 680, "bronze"),
          makeTotem(840, 520, "silver"),
          makeTotem(1260, 360, "gold"),
          makeTotem(100, 520, "bronze"),
          makeTotem(80, 360, "silver"),
          makeTotem(360, 260, "bronze"),
          makeTotem(900, 120, "gold"),
          makeTotem(1200, 80, "silver"),
        ],
        exits: [
          makeExit("A", 1260, 1076),
          makeExit("B", 1240, 356),
          makeExit("C", 1200, 76),
        ],
      },
      // Level 4 — High shelves
      {
        name: "High shelves",
        w: 1700,
        h: 1250,
        spawn: { x: 50, y: 1120 },
        platforms: [
          { x: 0, y: 1180, w: 300, h: 70 },
          { x: 360, y: 1100, w: 130, h: 18 },
          { x: 560, y: 1020, w: 130, h: 18 },
          { x: 760, y: 940, w: 130, h: 18 },
          { x: 980, y: 1020, w: 200, h: 18 },
          { x: 1240, y: 940, w: 140, h: 18 },
          { x: 1460, y: 1100, w: 240, h: 150 },
          { x: 120, y: 900, w: 160, h: 18 },
          { x: 400, y: 820, w: 140, h: 18 },
          { x: 640, y: 740, w: 160, h: 18 },
          { x: 900, y: 660, w: 140, h: 18 },
          { x: 1140, y: 580, w: 180, h: 18 },
          { x: 1400, y: 500, w: 160, h: 18 },
          { x: 80, y: 640, w: 140, h: 18 },
          { x: 300, y: 520, w: 140, h: 18 },
          { x: 540, y: 420, w: 160, h: 18 },
          { x: 800, y: 320, w: 140, h: 18 },
          { x: 1060, y: 240, w: 180, h: 18 },
          { x: 1360, y: 160, w: 220, h: 18 },
          { x: 200, y: 300, w: 120, h: 18 },
        ],
        ladders: [
          { x: 180, y: 900, w: 18, h: 280 },
          { x: 480, y: 820, w: 18, h: 280 },
          { x: 720, y: 740, w: 18, h: 200 },
          { x: 1000, y: 660, w: 18, h: 360 },
          { x: 150, y: 640, w: 18, h: 260 },
          { x: 880, y: 320, w: 18, h: 340 },
          { x: 1500, y: 160, w: 18, h: 340 },
        ],
        hazards: [
          { x: 320, y: 1200, w: 90, h: 50 },
          { x: 900, y: 1200, w: 100, h: 50 },
          { x: 1300, y: 1200, w: 80, h: 50 },
        ],
        totems: [
          makeTotem(400, 1060, "bronze"),
          makeTotem(820, 900, "bronze"),
          makeTotem(200, 860, "silver"),
          makeTotem(720, 700, "bronze"),
          makeTotem(1220, 540, "gold"),
          makeTotem(1480, 460, "silver"),
          makeTotem(140, 600, "bronze"),
          makeTotem(380, 480, "silver"),
          makeTotem(620, 380, "bronze"),
          makeTotem(900, 280, "gold"),
          makeTotem(1480, 120, "gold"),
          makeTotem(260, 260, "silver"),
        ],
        exits: [
          makeExit("A", 1540, 1056),
          makeExit("B", 1460, 456),
          makeExit("C", 1480, 116),
        ],
      },
      // Level 5 — Crown of The Deep
      {
        name: "Crown of The Deep",
        w: 1800,
        h: 1400,
        spawn: { x: 60, y: 1280 },
        platforms: [
          { x: 0, y: 1340, w: 340, h: 60 },
          { x: 400, y: 1260, w: 120, h: 16 },
          { x: 600, y: 1180, w: 120, h: 16 },
          { x: 800, y: 1100, w: 120, h: 16 },
          { x: 1020, y: 1180, w: 180, h: 16 },
          { x: 1280, y: 1100, w: 140, h: 16 },
          { x: 1520, y: 1240, w: 280, h: 160 },
          { x: 100, y: 1080, w: 160, h: 16 },
          { x: 360, y: 980, w: 140, h: 16 },
          { x: 600, y: 880, w: 160, h: 16 },
          { x: 880, y: 800, w: 140, h: 16 },
          { x: 1140, y: 700, w: 180, h: 16 },
          { x: 1420, y: 620, w: 160, h: 16 },
          { x: 80, y: 800, w: 140, h: 16 },
          { x: 280, y: 680, w: 140, h: 16 },
          { x: 500, y: 560, w: 160, h: 16 },
          { x: 760, y: 460, w: 140, h: 16 },
          { x: 1020, y: 360, w: 180, h: 16 },
          { x: 1320, y: 280, w: 160, h: 16 },
          { x: 1560, y: 180, w: 200, h: 16 },
          { x: 200, y: 400, w: 120, h: 16 },
          { x: 40, y: 240, w: 160, h: 16 },
        ],
        ladders: [
          { x: 160, y: 1080, w: 18, h: 260 },
          { x: 440, y: 980, w: 18, h: 280 },
          { x: 700, y: 880, w: 18, h: 300 },
          { x: 980, y: 800, w: 18, h: 300 },
          { x: 160, y: 800, w: 18, h: 280 },
          { x: 860, y: 460, w: 18, h: 340 },
          { x: 1480, y: 280, w: 18, h: 340 },
          { x: 100, y: 240, w: 18, h: 160 },
        ],
        hazards: [
          { x: 360, y: 1360, w: 80, h: 40 },
          { x: 760, y: 1360, w: 100, h: 40 },
          { x: 1240, y: 1360, w: 90, h: 40 },
        ],
        totems: [
          makeTotem(440, 1220, "bronze"),
          makeTotem(860, 1060, "bronze"),
          makeTotem(180, 1040, "silver"),
          makeTotem(680, 840, "bronze"),
          makeTotem(1240, 660, "gold"),
          makeTotem(1500, 580, "silver"),
          makeTotem(160, 760, "bronze"),
          makeTotem(360, 640, "silver"),
          makeTotem(600, 520, "bronze"),
          makeTotem(860, 420, "gold"),
          makeTotem(1140, 320, "silver"),
          makeTotem(1660, 140, "gold"),
          makeTotem(100, 200, "gold"),
          makeTotem(260, 360, "bronze"),
        ],
        exits: [
          makeExit("A", 1620, 1196),
          makeExit("B", 1500, 576),
          makeExit("C", 1660, 136),
        ],
      },
    ];
  }

  const LEVELS = buildAllLevels();

  function cloneLevel(i) {
    const src = LEVELS[i];
    return {
      name: src.name,
      w: src.w,
      h: src.h,
      spawn: { ...src.spawn },
      platforms: src.platforms.map((p) => ({ ...p })),
      ladders: src.ladders.map((l) => ({ ...l })),
      hazards: src.hazards.map((h) => ({ ...h })),
      totems: src.totems.map((t) => ({ ...t, got: false })),
      exits: src.exits.map((e) => ({ ...e, hit: false, time: null })),
    };
  }

  // --- Week / objectives ---

  function getWeekKey() {
    const d = new Date();
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
    return `${t.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
  }

  function seededRand(seed) {
    let s = 0;
    for (let i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function runStats() {
    return {
      score,
      totemsGot,
      totemsByKind,
      totalTime: totalTime + (phase === "playing" || phase === "transition" ? levelTime : 0),
      exitsUsed,
      deaths,
      boostMeter,
      levelsCleared: exitsUsed.length,
    };
  }

  function buildWeeklyObjectives(key) {
    const rand = seededRand(key);
    const pool = [
      {
        id: "gold3",
        label: "Collect 3 gold totems",
        check: (s) => s.totemsByKind.gold >= 3,
      },
      {
        id: "silver6",
        label: "Collect 6 silver totems",
        check: (s) => s.totemsByKind.silver >= 6,
      },
      {
        id: "totems12",
        label: "Collect 12 totems of any kind",
        check: (s) => s.totemsGot >= 12,
      },
      {
        id: "score600",
        label: "Finish with at least 600 score",
        check: (s) => s.score >= 600,
      },
      {
        id: "score1000",
        label: "Finish with at least 1000 score",
        check: (s) => s.score >= 1000,
      },
      {
        id: "fast300",
        label: "Full clear under 300 seconds",
        check: (s) => s.levelsCleared >= 5 && s.totalTime <= 300,
      },
      {
        id: "fast420",
        label: "Full clear under 420 seconds",
        check: (s) => s.levelsCleared >= 5 && s.totalTime <= 420,
      },
      {
        id: "exitC",
        label: "Use exit C on 2 or more levels",
        check: (s) => s.exitsUsed.filter((e) => e === "C").length >= 2,
      },
      {
        id: "exitA",
        label: "Use exit A on 2 or more levels",
        check: (s) => s.exitsUsed.filter((e) => e === "A").length >= 2,
      },
      {
        id: "mixed",
        label: "Use at least 2 different exit letters",
        check: (s) => new Set(s.exitsUsed).size >= 2,
      },
      {
        id: "nodeath",
        label: "Full clear with 0 deaths",
        check: (s) => s.levelsCleared >= 5 && s.deaths === 0,
      },
      {
        id: "bronze8",
        label: "Collect 8 bronze totems",
        check: (s) => s.totemsByKind.bronze >= 8,
      },
    ];
    // Shuffle pick 3 unique
    const shuffled = pool.slice().sort(() => rand() - 0.5);
    return shuffled.slice(0, 3).map((o) => ({ ...o, done: false }));
  }

  function refreshWeeklyProgress() {
    const s = runStats();
    let done = 0;
    for (const o of weeklyObjectives) {
      o.done = o.check(s);
      if (o.done) done++;
    }
    return done;
  }

  function renderWeekList(showResults) {
    el.weekList.innerHTML = "";
    for (const o of weeklyObjectives) {
      const li = document.createElement("li");
      if (showResults) {
        li.className = o.done ? "done" : "miss";
        li.textContent = `${o.done ? "✓" : "·"} ${o.label}`;
      } else {
        li.textContent = o.label;
      }
      el.weekList.appendChild(li);
    }
  }

  // --- Scores ---

  function loadScores(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      const list = JSON.parse(raw);
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function pushScore(key, entry, sortFn) {
    const list = loadScores(key);
    list.push(entry);
    list.sort(sortFn);
    localStorage.setItem(key, JSON.stringify(list.slice(0, MAX_SCORES)));
  }

  function tagFromInitials() {
    return (initials[0] + initials[1] + initials[2]).toUpperCase();
  }

  function loadLastTag() {
    try {
      const t = localStorage.getItem("fm_echos_run_tag");
      if (t && /^[A-Z0-9]{3}$/.test(t)) {
        lastTag = t;
        initials = t.split("");
      }
    } catch {
      /* ignore */
    }
  }

  function saveLastTag(tag) {
    lastTag = tag;
    try {
      localStorage.setItem("fm_echos_run_tag", tag);
    } catch {
      /* ignore */
    }
  }

  function syncInitUI() {
    el.init0.textContent = initials[0];
    el.init1.textContent = initials[1];
    el.init2.textContent = initials[2];
    [el.init0, el.init1, el.init2].forEach((btn, i) => {
      btn.classList.toggle("active", i === initFocus);
    });
  }

  function cycleLetter(i, dir) {
    const cur = LETTERS.indexOf(initials[i]);
    const idx = cur < 0 ? 0 : cur;
    const next = (idx + dir + LETTERS.length) % LETTERS.length;
    initials[i] = LETTERS[next];
    syncInitUI();
  }

  function setLetter(i, ch) {
    const c = String(ch).toUpperCase();
    if (!LETTERS.includes(c)) return;
    initials[i] = c;
    if (i < 2) initFocus = i + 1;
    syncInitUI();
  }

  function saveFullClear(results, tag) {
    const base = {
      tag: tag || "AAA",
      score: results.score,
      totalTime: results.totalTime,
      totems: results.totemsGot,
      objectives: results.objectivesDone,
      objectivesMax: results.objectivesMax,
      week: weekKey,
      at: Date.now(),
    };
    pushScore(STORAGE.score, base, (a, b) => b.score - a.score || a.totalTime - b.totalTime);
    pushScore(STORAGE.time, base, (a, b) => a.totalTime - b.totalTime || b.score - a.score);
    pushScore(
      STORAGE.weekly,
      base,
      (a, b) =>
        b.objectives - a.objectives || a.totalTime - b.totalTime || b.score - a.score
    );
    renderLadders();
  }

  function boardLine(kind, r, i) {
    const name = r.tag || "???";
    const rank = String(i + 1).padStart(2, " ");
    if (kind === "score") {
      return { rank, name, rest: `${r.score} pts · ${Number(r.totalTime).toFixed(1)}s` };
    }
    if (kind === "time") {
      return { rank, name, rest: `${Number(r.totalTime).toFixed(1)}s · ${r.score} pts` };
    }
    return {
      rank,
      name,
      rest: `${r.objectives}/${r.objectivesMax} obj · ${Number(r.totalTime).toFixed(1)}s`,
    };
  }

  function renderLadders() {
    const boards = [
      { node: el.ladderScore, key: STORAGE.score, kind: "score", filter: null },
      { node: el.ladderTime, key: STORAGE.time, kind: "time", filter: null },
      {
        node: el.ladderWeekly,
        key: STORAGE.weekly,
        kind: "weekly",
        filter: (r) => r.week === weekKey,
      },
    ];
    for (const b of boards) {
      let list = loadScores(b.key);
      if (b.filter) list = list.filter(b.filter);
      // re-sort after filter
      if (b.kind === "score") list.sort((a, c) => c.score - a.score || a.totalTime - c.totalTime);
      if (b.kind === "time") list.sort((a, c) => a.totalTime - c.totalTime || c.score - a.score);
      if (b.kind === "weekly") {
        list.sort(
          (a, c) =>
            c.objectives - a.objectives || a.totalTime - c.totalTime || c.score - a.score
        );
      }
      b.node.innerHTML = "";
      if (!list.length) {
        const li = document.createElement("li");
        li.className = "empty";
        li.textContent = b.filter ? "No weekly clears yet." : "No scores yet — be first.";
        b.node.appendChild(li);
        continue;
      }
      list.slice(0, MAX_SCORES).forEach((row, i) => {
        const line = boardLine(b.kind, row, i);
        const li = document.createElement("li");
        li.innerHTML =
          `<span class="rank">${line.rank}.</span>` +
          `<span class="tag-name">${line.name}</span>` +
          `<span>${line.rest}</span>`;
        b.node.appendChild(li);
      });
    }
  }

  // --- HUD / UI ---

  function updateHud() {
    el.level.textContent = String(levelIndex + 1);
    el.score.textContent = String(score);
    el.totems.textContent = String(totemsGot);
    el.time.textContent = (totalTime + levelTime).toFixed(1);
    el.boost.textContent = String(Math.round(boostMeter));
    el.week.textContent = weekKey.replace(/^\d+-/, "");
    const done = refreshWeeklyProgress();
    el.obj.textContent = String(done);
    el.objMax.textContent = String(weeklyObjectives.length);
  }

  function showToast(msg, seconds) {
    el.toast.hidden = false;
    el.toast.textContent = msg;
    toastT = seconds;
  }

  function showOverlay(title, body, opts = {}) {
    phase = opts.phase || phase;
    el.overlay.classList.remove("hidden");
    el.panelTitle.textContent = title;
    el.panelBody.innerHTML = body;
    el.btnStart.hidden = opts.hidePlay === true;
    el.controls.hidden = !!opts.hideControls;
    el.weekBox.hidden = !!opts.hideWeek;
    el.initialsBox.hidden = !opts.showInitials;
    if (opts.showInitials) {
      loadLastTag();
      initials = lastTag.split("");
      initFocus = 0;
      syncInitUI();
    }
    if (opts.playLabel) el.btnStart.textContent = opts.playLabel;
    else el.btnStart.textContent = "Play";
    if (opts.exitTimesHtml) {
      el.exitTimes.hidden = false;
      el.exitTimes.innerHTML = opts.exitTimesHtml;
    } else {
      el.exitTimes.hidden = true;
      el.exitTimes.innerHTML = "";
    }
    if (opts.refreshWeekList) renderWeekList(!!opts.weekResults);
  }

  function hideOverlay() {
    el.overlay.classList.add("hidden");
  }

  // --- Level flow ---

  function resetPlayer() {
    player.x = level.spawn.x;
    player.y = level.spawn.y;
    player.vx = 0;
    player.vy = 0;
    player.onGround = false;
    player.onLadder = false;
    player.facing = 1;
    cameraX = Math.max(0, player.x - W * 0.4);
    cameraY = Math.max(0, player.y - H * 0.55);
    camTX = cameraX;
    camTY = cameraY;
    boostActive = 0;
    jumpBuf = 0;
    jumpCut = false;
    coyote = 0;
    wasOnGround = false;
    mouseJumpPulse = false;
    mouseSteerHold = 0;
  }

  const levelEntry = {
    score: 0,
    totems: 0,
    gold: 0,
    silver: 0,
    bronze: 0,
  };

  function startPlay() {
    levelIndex = 0;
    score = 0;
    totemsGot = 0;
    totemsByKind = { gold: 0, silver: 0, bronze: 0 };
    exitsUsed = [];
    deaths = 0;
    totalTime = 0;
    boostMeter = 100;
    loadLevel(0);
    hideOverlay();
    phase = "playing";
    showToast(`${level.name}`, 1.4);
    last = performance.now();
    requestAnimationFrame(loop);
  }

  function loadLevel(i) {
    levelIndex = i;
    level = cloneLevel(i);
    levelTime = 0;
    resetPlayer();
    levelEntry.score = score;
    levelEntry.totems = totemsGot;
    levelEntry.gold = totemsByKind.gold;
    levelEntry.silver = totemsByKind.silver;
    levelEntry.bronze = totemsByKind.bronze;
    updateHud();
  }

  function levelComplete(exitId) {
    totalTime += levelTime;
    exitsUsed.push(exitId);
    score += 75;

    if (levelIndex >= TOTAL_LEVELS - 1) {
      finishRun();
      return;
    }

    // Smooth auto-advance — no click
    phase = "transition";
    transitionT = 1.15;
    showToast(`Gate ${exitId} · Level ${levelIndex + 2}`, 1.2);
    updateHud();
  }

  function advanceAfterTransition() {
    loadLevel(levelIndex + 1);
    phase = "playing";
    showToast(level.name, 1.2);
  }

  function finishRun() {
    phase = "won";
    const finalTime = Math.round(totalTime * 10) / 10;
    const objectivesDone = refreshWeeklyProgress();
    pendingResults = {
      score,
      totalTime: finalTime,
      totemsGot,
      objectivesDone,
      objectivesMax: weeklyObjectives.length,
    };

    const objLines = weeklyObjectives
      .map((o) => `${o.done ? "✓" : "·"} ${o.label}`)
      .join("<br>");

    showOverlay(
      "Run complete",
      `Sign the top 10 with three letters.<br><br>` +
        `<strong>Time</strong> ${finalTime.toFixed(1)}s<br>` +
        `<strong>Score</strong> ${score}<br>` +
        `<strong>Totems</strong> ${totemsGot} ` +
        `(G${totemsByKind.gold} S${totemsByKind.silver} B${totemsByKind.bronze})<br>` +
        `<strong>Exits</strong> ${exitsUsed.join(" → ")}<br>` +
        `<strong>Deaths</strong> ${deaths}<br>` +
        `<strong>Weekly</strong> ${objectivesDone}/${weeklyObjectives.length}<br><br>` +
        `${objLines}`,
      {
        phase: "won",
        hidePlay: true,
        hideControls: true,
        hideWeek: false,
        showInitials: true,
        refreshWeekList: true,
        weekResults: true,
      }
    );
    draw();
  }

  function submitInitials() {
    if (!pendingResults) return;
    const tag = tagFromInitials();
    saveLastTag(tag);
    saveFullClear(pendingResults, tag);
    pendingResults = null;
    el.initialsBox.hidden = true;
    showOverlay(
      "On the board",
      `<strong>${tag}</strong> is on the top 10 ladders (high score · quickness · weekly).<br><br>Play again to beat your run.`,
      {
        phase: "won",
        playLabel: "Play again",
        hideControls: true,
        hideWeek: false,
        showInitials: false,
        refreshWeekList: true,
        weekResults: true,
      }
    );
  }

  function die() {
    if (phase !== "playing") return;
    deaths += 1;
    phase = "dead";
    showOverlay(
      "Fell into the dark",
      `Retry this level (score on this level resets). Full run time keeps going after you continue.<br>Deaths this run: <strong>${deaths}</strong>`,
      {
        phase: "dead",
        playLabel: "Retry level",
        hideControls: true,
        hideWeek: true,
      }
    );
  }

  function retryLevel() {
    score = levelEntry.score;
    totemsGot = levelEntry.totems;
    totemsByKind.gold = levelEntry.gold;
    totemsByKind.silver = levelEntry.silver;
    totemsByKind.bronze = levelEntry.bronze;
    loadLevel(levelIndex);
    boostMeter = Math.max(boostMeter, 40);
    hideOverlay();
    phase = "playing";
    last = performance.now();
    requestAnimationFrame(loop);
    updateHud();
  }

  function onExitHit(gate) {
    if (gate.hit || phase !== "playing") return;
    gate.hit = true;
    gate.time = Math.round(levelTime * 10) / 10;
    levelComplete(gate.id);
  }

  // --- Physics / controls ---

  function rects(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function keyLeft() {
    return keys.has("ArrowLeft") || keys.has("a") || keys.has("A") || pad.left;
  }
  function keyRight() {
    return keys.has("ArrowRight") || keys.has("d") || keys.has("D") || pad.right;
  }
  function keyUp() {
    return keys.has("ArrowUp") || keys.has("w") || keys.has("W") || pad.up;
  }
  function keyDown() {
    return keys.has("ArrowDown") || keys.has("s") || keys.has("S") || pad.down;
  }
  function keyJump() {
    // Space / touch / mouse click always jump.
    // W/↑ jump only when not on a ladder (on ladder they climb).
    const upAsJump = !player.onLadder && keyUp();
    return keys.has(" ") || pad.up || mouseJumpPulse || upAsJump;
  }
  function keyJumpHeld() {
    const upAsJump = !player.onLadder && keyUp();
    return keys.has(" ") || pad.up || mouse.left || upAsJump;
  }

  function mouseMoveDir() {
    if (!mouse.over || !level) return 0;
    const px = player.x + player.w / 2;
    const dx = mouse.worldX - px;
    const dead = 36;
    if (Math.abs(dx) < dead) return 0;
    // Soft: scale toward full at ~120px
    const t = Math.min(1, (Math.abs(dx) - dead) / 90);
    return Math.sign(dx) * (0.45 + 0.55 * t);
  }

  function mouseClimbDir() {
    if (!mouse.over || !level) return 0;
    if (mouseSteerHold < 0.08 && !mouse.right) return 0;
    const py = player.y + player.h / 2;
    const dy = mouse.worldY - py;
    const dead = 30;
    if (dy < -dead) return -1;
    if (dy > dead) return 1;
    return 0;
  }

  function inputX(dt) {
    let x = 0;
    if (keyLeft()) x -= 1;
    if (keyRight()) x += 1;

    // Mouse steer: hold LMB briefly (not a tap-jump), or hold RMB
    if (mouse.left) mouseSteerHold += dt;
    else mouseSteerHold = 0;

    const kb = keyLeft() || keyRight();
    if (!kb && mouse.over && (mouseSteerHold > 0.1 || mouse.right || mouse.middle)) {
      x += mouseMoveDir();
    }
    return Math.max(-1, Math.min(1, x));
  }

  function inputYClimb() {
    let y = 0;
    if (keyUp()) y -= 1;
    if (keyDown()) y += 1;
    const mc = mouseClimbDir();
    if (mc < 0) y -= 1;
    if (mc > 0) y += 1;
    return Math.max(-1, Math.min(1, y));
  }

  function wantsRun() {
    return keys.has("Shift") || pad.run || mouse.middle;
  }

  function wantsBoost() {
    return (
      keys.has("e") ||
      keys.has("E") ||
      keys.has("f") ||
      keys.has("F") ||
      pad.boost ||
      mouse.right
    );
  }

  function updateMouseWorld() {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const cx = (mouse.x - rect.left) * scaleX;
    const cy = (mouse.y - rect.top) * scaleY;
    mouse.worldX = cx + cameraX;
    mouse.worldY = cy + cameraY;
  }

  function ladderAt(px, py, pw, ph) {
    const body = { x: px + 2, y: py - 4, w: pw - 4, h: ph + 10 };
    for (const l of level.ladders) {
      const vol = { x: l.x - 6, y: l.y - 8, w: l.w + 12, h: l.h + 16 };
      if (rects(body, vol)) return l;
    }
    return null;
  }

  /**
   * Platforms are ONE-WAY tops only (land from above).
   * No side walls — stops the classic "stuck in a platform edge" bug.
   */
  function landOnPlatforms(prevBottom) {
    player.onGround = false;
    if (player.vy < 0) return; // going up — pass through
    if (player.onLadder) return; // climbing through floors

    let bestY = null;
    for (const p of level.platforms) {
      const feet = player.y + player.h;
      const head = player.y;
      // Horizontal overlap (small inset so edges don't snag)
      const overlapX =
        player.x + player.w > p.x + 3 && player.x < p.x + p.w - 3;
      if (!overlapX) continue;

      // Was above (or on) the surface last frame, now crossed/sunk into top
      const wasAbove = prevBottom <= p.y + 4;
      const nowOnOrIn = feet >= p.y && head < p.y + Math.min(24, p.h + 2);
      if (wasAbove && nowOnOrIn) {
        const landY = p.y - player.h;
        if (bestY == null || landY < bestY) bestY = landY;
      }
    }
    if (bestY != null) {
      player.y = bestY;
      player.vy = 0;
      player.onGround = true;
    }
  }

  /** If somehow buried inside a solid top slab, pop up onto it */
  function unstickFromPlatforms() {
    if (player.onLadder) return;
    for (const p of level.platforms) {
      if (!rects(player, p)) continue;
      // Only care about thin top zone — pop to surface
      const feet = player.y + player.h;
      const midY = player.y + player.h * 0.5;
      if (midY < p.y + 20 && feet > p.y) {
        player.y = p.y - player.h;
        if (player.vy > 0) player.vy = 0;
        player.onGround = true;
      }
    }
  }

  function update(dt) {
    if (phase !== "playing" || !level) return;

    updateMouseWorld();
    levelTime += dt;

    // Cap dt so collisions don't tunnel / stick after tab-switch
    if (dt > 0.05) dt = 0.05;

    const move = inputX(dt);
    const climb = inputYClimb();
    const running = wantsRun();

    const walk = 220;
    const run = 310;
    const boostSpd = 400;
    const accelG = 4200;
    const accelA = 2800;
    const frictionG = 3200;
    const frictionA = 700;
    const gravity = 2000;
    const jumpV = -580;
    const climbSpd = 210;
    const coyoteMax = 0.12;
    const jumpBufMax = 0.18;

    if (wantsBoost() && boostMeter > 2) {
      boostActive = 0.12;
      boostMeter = Math.max(0, boostMeter - 48 * dt);
    } else {
      boostActive = Math.max(0, boostActive - dt);
      boostMeter = Math.min(100, boostMeter + 22 * dt);
    }
    const boosting = boostActive > 0 && boostMeter > 0;

    let maxSpd = walk;
    if (running) maxSpd = run;
    if (boosting) maxSpd = boostSpd;

    player.onLadder = !!ladderAt(player.x, player.y, player.w, player.h);

    const jumpPressed = keyJump();
    if (jumpPressed && !jumpHeld) {
      jumpBuf = jumpBufMax;
      jumpCut = false;
    }
    if (!keyJumpHeld() && player.vy < -80 && !jumpCut && !player.onLadder) {
      player.vy *= 0.45;
      jumpCut = true;
    }
    jumpHeld = jumpPressed || keyJumpHeld();
    if (jumpBuf > 0) jumpBuf -= dt;
    if (mouseJumpPulse) mouseJumpPulse = false;

    if (player.onGround) coyote = coyoteMax;
    else if (coyote > 0) coyote -= dt;

    // --- Velocity from input ---
    if (player.onLadder) {
      if (climb !== 0) {
        player.vy = climb * climbSpd;
      } else {
        player.vy = 0;
      }
      if (move !== 0) {
        player.vx = move * walk * 0.85;
        player.facing = move > 0 ? 1 : -1;
      } else {
        player.vx = 0;
      }

      if (jumpBuf > 0 && climb === 0) {
        player.vy = jumpV * 0.92;
        player.vx = player.facing * 120;
        player.onLadder = false;
        jumpBuf = 0;
        coyote = 0;
        jumpCut = false;
      }
    } else {
      const onG = player.onGround || coyote > 0;
      const accel = onG ? accelG : accelA;
      const fric = onG ? frictionG : frictionA;

      if (move !== 0) {
        // Direct responsive move — less "sticky ice"
        const target = move * maxSpd;
        if (Math.abs(target - player.vx) < accel * dt) {
          player.vx = target;
        } else {
          player.vx += Math.sign(target - player.vx) * accel * dt;
        }
        player.facing = move > 0 ? 1 : -1;
      } else {
        const sign = Math.sign(player.vx) || 1;
        const next = Math.abs(player.vx) - fric * dt;
        player.vx = next > 0 ? sign * next : 0;
      }

      player.vy += gravity * dt;
      if (player.vy > 1000) player.vy = 1000;

      if (jumpBuf > 0 && (player.onGround || coyote > 0)) {
        player.vy = jumpV;
        player.onGround = false;
        coyote = 0;
        jumpBuf = 0;
        jumpCut = false;
      }
    }

    // --- Integrate + collide (one-way tops only) ---
    const prevBottom = player.y + player.h;

    // Free horizontal move — no side walls on platforms
    player.x += player.vx * dt;
    player.x = Math.max(0, Math.min(level.w - player.w, player.x));

    player.y += player.vy * dt;
    if (player.y < 0) {
      player.y = 0;
      if (player.vy < 0) player.vy = 0;
    }

    landOnPlatforms(prevBottom);
    unstickFromPlatforms();

    // Re-check ladder after move
    player.onLadder = !!ladderAt(player.x, player.y, player.w, player.h);

    // totems
    for (const t of level.totems) {
      if (t.got) continue;
      const dx = player.x + player.w / 2 - t.x;
      const dy = player.y + player.h / 2 - t.y;
      if (dx * dx + dy * dy < 22 * 22) {
        t.got = true;
        score += t.pts;
        totemsGot += 1;
        if (totemsByKind[t.kind] != null) totemsByKind[t.kind] += 1;
      }
    }

    for (const h of level.hazards) {
      if (rects(player, h)) {
        die();
        return;
      }
    }

    for (const e of level.exits) {
      if (!e.hit && rects(player, e)) onExitHit(e);
    }

    if (player.y > level.h + 60) {
      die();
      return;
    }

    player.x = Math.max(0, Math.min(level.w - player.w, player.x));
    if (player.y < 0) {
      player.y = 0;
      if (player.vy < 0) player.vy = 0;
    }

    // Smooth camera follow
    camTX = player.x + player.w / 2 - W * 0.4;
    camTY = player.y + player.h / 2 - H * 0.52;
    camTX = Math.max(0, Math.min(level.w - W, camTX));
    camTY = Math.max(0, Math.min(level.h - H, camTY));
    const camLerp = 1 - Math.pow(0.001, dt); // ~smooth
    cameraX += (camTX - cameraX) * Math.min(1, camLerp * 14);
    cameraY += (camTY - cameraY) * Math.min(1, camLerp * 14);

    updateHud();
  }

  // --- Draw ---

  function draw() {
    // bg
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0b1520");
    g.addColorStop(1, "#070a0e");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    if (!level) return;

    ctx.save();
    ctx.translate(-cameraX, -cameraY);

    // distant shafts
    ctx.fillStyle = "rgba(61, 143, 158, 0.05)";
    for (let i = 0; i < 10; i++) {
      ctx.fillRect(i * 200 + 30, 0, 6, level.h);
    }

    // platforms
    for (const p of level.platforms) {
      ctx.fillStyle = "#2a3848";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = "#3d8f9e";
      ctx.fillRect(p.x, p.y, p.w, 3);
    }

    // ladders
    for (const l of level.ladders) {
      ctx.fillStyle = "rgba(196, 140, 70, 0.85)";
      ctx.fillRect(l.x, l.y, 4, l.h);
      ctx.fillRect(l.x + l.w - 4, l.y, 4, l.h);
      ctx.strokeStyle = "rgba(232, 184, 74, 0.55)";
      ctx.lineWidth = 2;
      for (let y = l.y + 8; y < l.y + l.h; y += 14) {
        ctx.beginPath();
        ctx.moveTo(l.x, y);
        ctx.lineTo(l.x + l.w, y);
        ctx.stroke();
      }
    }

    // hazards
    for (const h of level.hazards) {
      const hg = ctx.createLinearGradient(h.x, h.y, h.x, h.y + h.h);
      hg.addColorStop(0, "rgba(196, 92, 58, 0.2)");
      hg.addColorStop(1, "rgba(196, 92, 58, 0.75)");
      ctx.fillStyle = hg;
      ctx.fillRect(h.x, h.y, h.w, h.h);
    }

    // totems
    const t = performance.now() / 1000;
    for (const to of level.totems) {
      if (to.got) continue;
      const color =
        to.kind === "gold" ? "#e8b84a" : to.kind === "silver" ? "#c5d0dc" : "#c47a4a";
      const pulse = 1 + Math.sin(t * 3 + to.x) * 0.12;
      ctx.beginPath();
      ctx.moveTo(to.x, to.y - 12 * pulse);
      ctx.lineTo(to.x + 9 * pulse, to.y + 10 * pulse);
      ctx.lineTo(to.x - 9 * pulse, to.y + 10 * pulse);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(to.x, to.y, 14 * pulse, 0, Math.PI * 2);
      ctx.fillStyle =
        to.kind === "gold"
          ? "rgba(232,184,74,0.15)"
          : to.kind === "silver"
            ? "rgba(197,208,220,0.12)"
            : "rgba(196,122,74,0.12)";
      ctx.fill();
    }

    // exits
    for (const e of level.exits) {
      ctx.fillStyle = e.hit ? "rgba(61, 143, 158, 0.25)" : "rgba(142, 200, 224, 0.3)";
      ctx.fillRect(e.x - 6, e.y - 10, e.w + 12, e.h + 18);
      ctx.fillStyle = e.hit ? "#3d8f9e" : "#8ec8e0";
      ctx.fillRect(e.x, e.y, e.w, e.h);
      ctx.fillStyle = e.hit ? "#6a9" : "#e8b84a";
      ctx.font = "bold 14px Segoe UI, sans-serif";
      ctx.fillText(e.id, e.x + 9, e.y + 28);
      if (!e.hit) {
        ctx.fillStyle = "rgba(238,242,246,0.7)";
        ctx.font = "11px Segoe UI, sans-serif";
        ctx.fillText("EXIT", e.x + 2, e.y - 4);
      }
    }

    // mouse aim cue when steering
    if (mouse.over && phase === "playing" && (mouseSteerHold > 0.1 || mouse.right)) {
      ctx.strokeStyle = "rgba(232, 184, 74, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(player.x + player.w / 2, player.y + player.h / 2);
      ctx.lineTo(mouse.worldX, mouse.worldY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(232, 184, 74, 0.5)";
      ctx.beginPath();
      ctx.arc(mouse.worldX, mouse.worldY, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // player
    ctx.fillStyle = boostActive > 0 ? "#f5d98a" : "#eef2f6";
    ctx.fillRect(player.x, player.y, player.w, player.h);
    ctx.fillStyle = "#3d8f9e";
    ctx.fillRect(
      player.facing > 0 ? player.x + 11 : player.x + 2,
      player.y + 7,
      7,
      5
    );
    if (wantsRun() || boostActive > 0) {
      ctx.fillStyle = "rgba(232, 184, 74, 0.5)";
      ctx.fillRect(
        player.facing > 0 ? player.x - 10 : player.x + player.w,
        player.y + 10,
        10,
        8
      );
    }

    // minimap-ish exit markers on tall levels: small compass bar
    ctx.restore();

    // top bar: exit status
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(0, 0, W, 28);
    ctx.font = "12px Segoe UI, sans-serif";
    ctx.fillStyle = "#9aa8b8";
    ctx.fillText(level.name, 12, 18);
    let ox = W - 200;
    for (const e of level.exits) {
      ctx.fillStyle = e.hit ? "#3d8f9e" : "#8ec8e0";
      ctx.fillRect(ox, 8, 18, 14);
      ctx.fillStyle = "#111";
      ctx.font = "bold 11px Segoe UI, sans-serif";
      ctx.fillText(e.id, ox + 5, 19);
      ox += 28;
    }

    // vignette
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.8);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.4)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  function loop(now) {
    const dt = Math.min(0.033, (now - last) / 1000 || 0);
    last = now;

    if (toastT > 0) {
      toastT -= dt;
      if (toastT <= 0) {
        toastT = 0;
        el.toast.hidden = true;
      }
    }

    if (phase === "transition") {
      transitionT -= dt;
      // Freeze player; keep drawing
      draw();
      if (transitionT <= 0) {
        advanceAfterTransition();
      }
      requestAnimationFrame(loop);
      return;
    }

    if (phase !== "playing") {
      draw();
      return;
    }
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // --- Input wiring (keyboard + mouse + touch) ---

  window.addEventListener("keydown", (e) => {
    keys.add(e.key);
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
      e.preventDefault();
    }
    if (e.key === "r" || e.key === "R") {
      if (phase === "playing" || phase === "dead") {
        if (phase === "dead") retryLevel();
        else {
          score = levelEntry.score;
          totemsGot = levelEntry.totems;
          loadLevel(levelIndex);
        }
      }
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key));

  function setMouseFromEvent(e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    updateMouseWorld();
  }

  canvas.addEventListener("pointerenter", () => {
    mouse.over = true;
  });
  canvas.addEventListener("pointerleave", () => {
    mouse.over = false;
    mouse.left = false;
    mouse.right = false;
    mouse.middle = false;
  });
  canvas.addEventListener("pointermove", (e) => {
    mouse.over = true;
    setMouseFromEvent(e);
  });
  canvas.addEventListener("pointerdown", (e) => {
    if (phase !== "playing") return;
    mouse.over = true;
    setMouseFromEvent(e);
    canvas.setPointerCapture(e.pointerId);
    if (e.button === 0) {
      mouse.left = true;
      mouseJumpPulse = true; // tap = jump; hold = steer after short delay
      mouseSteerHold = 0;
    }
    if (e.button === 2) mouse.right = true;
    if (e.button === 1) mouse.middle = true;
    e.preventDefault();
  });
  canvas.addEventListener("pointerup", (e) => {
    if (e.button === 0) mouse.left = false;
    if (e.button === 2) mouse.right = false;
    if (e.button === 1) mouse.middle = false;
  });
  canvas.addEventListener("pointercancel", () => {
    mouse.left = false;
    mouse.right = false;
    mouse.middle = false;
  });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  // Stop browser from stealing middle-click / side buttons while playing
  canvas.addEventListener("auxclick", (e) => e.preventDefault());

  el.btnStart.addEventListener("click", () => {
    if (phase === "dead") retryLevel();
    else if (phase === "title" || phase === "won") startPlay();
  });

  el.btnSubmit.addEventListener("click", () => submitInitials());

  [el.init0, el.init1, el.init2].forEach((btn, i) => {
    btn.addEventListener("click", () => {
      initFocus = i;
      cycleLetter(i, 1);
      syncInitUI();
    });
  });

  window.addEventListener("keydown", (e) => {
    if (phase !== "won" || el.initialsBox.hidden) return;
    if (e.key === "ArrowLeft") {
      initFocus = (initFocus + 2) % 3;
      syncInitUI();
      e.preventDefault();
    } else if (e.key === "ArrowRight") {
      initFocus = (initFocus + 1) % 3;
      syncInitUI();
      e.preventDefault();
    } else if (e.key === "ArrowUp") {
      cycleLetter(initFocus, 1);
      e.preventDefault();
    } else if (e.key === "ArrowDown") {
      cycleLetter(initFocus, -1);
      e.preventDefault();
    } else if (e.key === "Enter") {
      submitInitials();
      e.preventDefault();
    } else if (/^[a-zA-Z0-9]$/.test(e.key)) {
      setLetter(initFocus, e.key);
      e.preventDefault();
    }
  });

  function bindPad(btn, act) {
    const set = (v) => {
      if (act === "left") pad.left = v;
      if (act === "right") pad.right = v;
      if (act === "jump") pad.up = v;
      if (act === "down") pad.down = v;
      if (act === "run") pad.run = v;
      if (act === "boost") pad.boost = v;
    };
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      set(true);
    });
    const off = () => set(false);
    btn.addEventListener("pointerup", off);
    btn.addEventListener("pointercancel", off);
    btn.addEventListener("pointerleave", off);
  }
  document.querySelectorAll("#touch button").forEach((btn) => {
    bindPad(btn, btn.getAttribute("data-act"));
  });
  if (window.matchMedia("(pointer: coarse)").matches) {
    el.touch.hidden = false;
  }

  // boot
  weekKey = getWeekKey();
  weeklyObjectives = buildWeeklyObjectives(weekKey);
  loadLastTag();
  renderWeekList(false);
  renderLadders();
  level = cloneLevel(0);
  resetPlayer();
  updateHud();
  draw();
  showOverlay(
    "Echo’s Run",
    "One continuous run · <strong>5 levels</strong> · any exit gate (A·B·C) advances.<br>" +
      "Finish to sign the <strong>top 10</strong> with three letters — score, speed, or weekly objectives.",
    { phase: "title", playLabel: "Play", hideWeek: false, refreshWeekList: true }
  );
})();
