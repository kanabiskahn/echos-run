import { TOTAL_LEVELS, cloneLevel, allSolids } from "./levels.js";
import { createWorld, VIEW_W as W, VIEW_H as H } from "./scene.js";

const STORAGE = {
  score: "fm_echos_run_score_v5",
  time: "fm_echos_run_time_v5",
  weekly: "fm_echos_run_weekly_v5",
};
const MAX_SCORES = 10;
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

const canvas = document.getElementById("game");
const world = createWorld(canvas);

const el = {
  level: document.getElementById("hud-level"),
  score: document.getElementById("hud-score"),
  totems: document.getElementById("hud-totems"),
  caps: document.getElementById("hud-caps"),
  time: document.getElementById("hud-time"),
  boost: document.getElementById("hud-boost"),
  week: document.getElementById("hud-week"),
  obj: document.getElementById("hud-obj"),
  objMax: document.getElementById("hud-obj-max"),
  name: document.getElementById("hud-name"),
  gates: document.getElementById("hud-gates"),
  levelMax: document.getElementById("hud-level-max"),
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
const pad = { left: false, right: false, up: false, down: false, run: false, boost: false };
const mouse = {
  over: false,
  x: 0,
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
let fungiGot = 0;
let springsUsed = 0;
let combo = 0;
let comboT = 0;
let totemsByKind = { gold: 0, silver: 0, bronze: 0 };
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
let airJumps = 1;
let mouseJumpPulse = false;
let mouseSteerHold = 0;
let transitionT = 0;
let toastT = 0;
let camTX = 0;
let camTY = 0;
let weeklyObjectives = [];
let weekKey = "";
let runSeed = `boot-${Date.now()}`;
let clock = 0;
let riding = null;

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

let level = null;

const levelEntry = { score: 0, totems: 0, gold: 0, silver: 0, bronze: 0, fungi: 0, springs: 0 };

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
    fungiGot,
    springsUsed,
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
    { id: "gold3", label: "Collect 3 gold totems", check: (s) => s.totemsByKind.gold >= 3 },
    { id: "silver6", label: "Collect 6 silver totems", check: (s) => s.totemsByKind.silver >= 6 },
    { id: "totems12", label: "Collect 12 totems of any kind", check: (s) => s.totemsGot >= 12 },
    { id: "score900", label: "Finish with at least 900 score", check: (s) => s.score >= 900 },
    { id: "score1500", label: "Finish with at least 1500 score", check: (s) => s.score >= 1500 },
    { id: "fast540", label: "Full clear under 540 seconds", check: (s) => s.levelsCleared >= TOTAL_LEVELS && s.totalTime <= 540 },
    { id: "fast780", label: "Full clear under 780 seconds", check: (s) => s.levelsCleared >= TOTAL_LEVELS && s.totalTime <= 780 },
    { id: "exitC", label: "Use exit C on 2 or more levels", check: (s) => s.exitsUsed.filter((e) => e === "C").length >= 2 },
    { id: "exitA", label: "Use exit A on 2 or more levels", check: (s) => s.exitsUsed.filter((e) => e === "A").length >= 2 },
    { id: "mixed", label: "Use at least 2 different exit letters", check: (s) => new Set(s.exitsUsed).size >= 2 },
    { id: "nodeath", label: "Full clear with 0 deaths", check: (s) => s.levelsCleared >= TOTAL_LEVELS && s.deaths === 0 },
    { id: "bronze8", label: "Collect 8 bronze totems", check: (s) => s.totemsByKind.bronze >= 8 },
    { id: "caps4", label: "Collect 4 glowcaps", check: (s) => s.fungiGot >= 4 },
    { id: "caps8", label: "Collect 8 glowcaps", check: (s) => s.fungiGot >= 8 },
    { id: "spring2", label: "Bounce on 2 spore springs", check: (s) => s.springsUsed >= 2 },
  ];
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
    fungi: results.fungiGot,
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
    (a, b) => b.objectives - a.objectives || a.totalTime - b.totalTime || b.score - a.score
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
    { node: el.ladderWeekly, key: STORAGE.weekly, kind: "weekly", filter: (r) => r.week === weekKey },
  ];
  for (const b of boards) {
    let list = loadScores(b.key);
    if (b.filter) list = list.filter(b.filter);
    if (b.kind === "score") list.sort((a, c) => c.score - a.score || a.totalTime - c.totalTime);
    if (b.kind === "time") list.sort((a, c) => a.totalTime - c.totalTime || c.score - a.score);
    if (b.kind === "weekly") {
      list.sort((a, c) => c.objectives - a.objectives || a.totalTime - c.totalTime || c.score - a.score);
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

function updateHud() {
  el.level.textContent = String(levelIndex + 1);
  if (el.levelMax) el.levelMax.textContent = String(TOTAL_LEVELS);
  el.score.textContent = String(score);
  el.totems.textContent = String(totemsGot);
  if (el.caps) el.caps.textContent = String(fungiGot);
  el.time.textContent = (totalTime + levelTime).toFixed(1);
  el.boost.textContent = String(Math.round(boostMeter));
  el.week.textContent = weekKey.replace(/^\d+-/, "");
  const done = refreshWeeklyProgress();
  el.obj.textContent = String(done);
  el.objMax.textContent = String(weeklyObjectives.length);
  if (el.name && level) el.name.textContent = level.name;
  if (el.gates && level) {
    el.gates.textContent = level.exits.map((e) => (e.hit ? `[${e.id}]` : e.id)).join(" ");
  }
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
  el.btnStart.textContent = opts.playLabel || "Play";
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
  airJumps = 1;
  mouseJumpPulse = false;
  mouseSteerHold = 0;
  riding = null;
  combo = 0;
  comboT = 0;
}

function startPlay() {
  runSeed = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  levelIndex = 0;
  score = 0;
  totemsGot = 0;
  fungiGot = 0;
  springsUsed = 0;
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
}

function loadLevel(i) {
  levelIndex = i;
  level = cloneLevel(i, runSeed);
  levelTime = 0;
  resetPlayer();
  world.loadLevel(level);
  levelEntry.score = score;
  levelEntry.totems = totemsGot;
  levelEntry.gold = totemsByKind.gold;
  levelEntry.silver = totemsByKind.silver;
  levelEntry.bronze = totemsByKind.bronze;
  levelEntry.fungi = fungiGot;
  levelEntry.springs = springsUsed;
  updateHud();
}

function levelComplete(exitId) {
  totalTime += levelTime;
  exitsUsed.push(exitId);
  score += 75;
  combo = 0;

  if (levelIndex >= TOTAL_LEVELS - 1) {
    finishRun();
    return;
  }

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
    fungiGot,
    objectivesDone,
    objectivesMax: weeklyObjectives.length,
  };

  const objLines = weeklyObjectives.map((o) => `${o.done ? "✓" : "·"} ${o.label}`).join("<br>");

  showOverlay(
    "Run complete",
    `Sign the top 10 with three letters.<br><br>` +
      `<strong>Time</strong> ${finalTime.toFixed(1)}s<br>` +
      `<strong>Score</strong> ${score}<br>` +
      `<strong>Totems</strong> ${totemsGot} ` +
      `(G${totemsByKind.gold} S${totemsByKind.silver} B${totemsByKind.bronze})<br>` +
      `<strong>Glowcaps</strong> ${fungiGot}<br>` +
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
  combo = 0;
  world.deathBurst(player.x + player.w / 2, player.y + player.h / 2);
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
  fungiGot = levelEntry.fungi;
  springsUsed = levelEntry.springs;
  loadLevel(levelIndex);
  boostMeter = Math.max(boostMeter, 40);
  hideOverlay();
  phase = "playing";
  last = performance.now();
  updateHud();
}

function onExitHit(gate) {
  if (gate.hit || phase !== "playing") return;
  gate.hit = true;
  gate.time = Math.round(levelTime * 10) / 10;
  world.gateBurst(gate.x + gate.w / 2, gate.y);
  levelComplete(gate.id);
}

function rects(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function hitsPatrol(player, p) {
  const px = player.x + player.w * 0.5;
  const py = player.y + player.h * 0.42;
  const cx = p.x + p.w * 0.5;
  const cy = p.y + p.h * 0.5 + (p.bob || 0);
  const dx = px - cx;
  const dy = py - cy;
  const r = (p.r || 8) + 6;
  return dx * dx + dy * dy < r * r;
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
  return keys.has("e") || keys.has("E") || keys.has("f") || keys.has("F") || pad.boost || mouse.right;
}

function updateMouseWorld() {
  const rect = canvas.getBoundingClientRect();
  const cx = ((mouse.x - rect.left) / rect.width) * W;
  const cy = ((mouse.y - rect.top) / rect.height) * H;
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

let justLanded = false;

function landOnPlatforms(prevBottom) {
  player.onGround = false;
  riding = null;
  justLanded = false;
  if (player.vy < 0) return;
  if (player.onLadder) return;

  let bestY = null;
  let bestPlat = null;
  for (const p of allSolids(level)) {
    const feet = player.y + player.h;
    const head = player.y;
    const overlapX = player.x + player.w > p.x + 3 && player.x < p.x + p.w - 3;
    if (!overlapX) continue;
    const wasAbove = prevBottom <= p.y + 4;
    const nowOnOrIn = feet >= p.y && head < p.y + Math.min(24, p.h + 2);
    if (wasAbove && nowOnOrIn) {
      const landY = p.y - player.h;
      if (bestY == null || landY < bestY) {
        bestY = landY;
        bestPlat = p;
      }
    }
  }
  if (bestY != null) {
    player.y = bestY;
    player.vy = 0;
    player.onGround = true;
    riding = bestPlat;
    justLanded = true;
    airJumps = 1;
  }
}

function unstickFromPlatforms() {
  if (player.onLadder || player.vy < 0) return;
  for (const p of allSolids(level)) {
    if (!rects(player, p)) continue;
    const feet = player.y + player.h;
    const midY = player.y + player.h * 0.5;
    if (midY < p.y + 20 && feet > p.y) {
      player.y = p.y - player.h;
      if (player.vy > 0) player.vy = 0;
      player.onGround = true;
      riding = p;
    }
  }
}

function updateMovers(dt) {
  const t = clock;
  for (const m of level.movers) {
    const prevX = m.x;
    const prevY = m.y;
    const osc = Math.sin(t * m.speed + m.phase) * m.dist;
    if (m.axis === "x") {
      m.x = m.baseX + osc;
      m.y = m.baseY;
    } else {
      m.x = m.baseX;
      m.y = m.baseY + osc;
    }
    m.dx = m.x - prevX;
    m.dy = m.y - prevY;
  }
  for (const p of level.patrols) {
    const osc = Math.sin(t * p.speed + p.phase) * p.dist;
    if (p.axis === "x") {
      p.x = p.baseX + osc;
      p.y = p.baseY;
    } else {
      p.x = p.baseX;
      p.y = p.baseY + osc;
    }
    p.bob = Math.sin(t * 3.2 + p.phase) * 4;
  }
}

function updateCrumbles(dt) {
  for (const c of level.crumbles) {
    if (c.state === "idle") {
      if (riding === c) {
        c.state = "shake";
        c.timer = 0.48;
      }
    } else if (c.state === "shake") {
      c.timer -= dt;
      c.shake = Math.sin(clock * 40) * 3;
      if (c.timer <= 0) {
        c.state = "gone";
        c.timer = 2.8;
        if (riding === c) {
          player.onGround = false;
          riding = null;
        }
      }
    } else if (c.state === "gone") {
      c.timer -= dt;
      if (c.timer <= 0) {
        c.state = "idle";
        c.shake = 0;
      }
    }
  }
}

function addScore(pts, label) {
  comboT = 1.6;
  combo += 1;
  const bonus = combo >= 3 ? Math.round(pts * Math.min(0.8, (combo - 2) * 0.15)) : 0;
  score += pts + bonus;
  if (bonus > 0 && combo === 3) showToast(`Combo x${combo}`, 0.8);
  else if (combo >= 5 && combo % 2 === 1) showToast(`Combo x${combo}${label ? " · " + label : ""}`, 0.7);
}

function update(dt) {
  if (phase !== "playing" || !level) return;

  updateMouseWorld();
  levelTime += dt;
  if (dt > 0.05) dt = 0.05;
  if (comboT > 0) {
    comboT -= dt;
    if (comboT <= 0) combo = 0;
  }

  updateMovers(dt);

  const move = inputX(dt);
  const climb = inputYClimb();
  const running = wantsRun();

  const walk = 220;
  const run = 310;
  const boostSpd = 420;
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

  if (player.onGround) {
    coyote = coyoteMax;
    airJumps = 1;
  } else if (coyote > 0) coyote -= dt;

  if (player.onLadder) {
    if (climb !== 0) player.vy = climb * climbSpd;
    else player.vy = 0;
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
      const target = move * maxSpd;
      if (Math.abs(target - player.vx) < accel * dt) player.vx = target;
      else player.vx += Math.sign(target - player.vx) * accel * dt;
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
    } else if (jumpBuf > 0 && airJumps > 0) {
      player.vy = jumpV * 0.86;
      airJumps -= 1;
      jumpBuf = 0;
      jumpCut = false;
      player.onGround = false;
    }
  }

  const prevBottom = player.y + player.h;

  player.x += player.vx * dt;
  if (riding && riding.dx) player.x += riding.dx;
  player.x = Math.max(0, Math.min(level.w - player.w, player.x));

  player.y += player.vy * dt;
  if (riding && riding.dy) player.y += riding.dy;
  if (player.y < 0) {
    player.y = 0;
    if (player.vy < 0) player.vy = 0;
  }

  landOnPlatforms(prevBottom);
  unstickFromPlatforms();
  updateCrumbles(dt);

  if (justLanded && riding && Object.prototype.hasOwnProperty.call(riding, "pulse")) {
    player.vy = -760;
    player.onGround = false;
    riding.pulse = 0.18;
    riding = null;
    justLanded = false;
    springsUsed += 1;
    airJumps = 1;
    showToast("Spring", 0.45);
  }
  for (const s of level.springs) {
    if (s.pulse > 0) s.pulse = Math.max(0, s.pulse - dt);
  }

  player.onLadder = !!ladderAt(player.x, player.y, player.w, player.h);

  for (const t of level.totems) {
    if (t.got) continue;
    const dx = player.x + player.w / 2 - t.x;
    const dy = player.y + player.h / 2 - t.y;
    if (dx * dx + dy * dy < 22 * 22) {
      t.got = true;
      addScore(t.pts, t.kind);
      totemsGot += 1;
      if (totemsByKind[t.kind] != null) totemsByKind[t.kind] += 1;
      world.collectBurst(t.x, t.y, t.kind);
    }
  }

  for (const f of level.fungi) {
    if (f.got) continue;
    const dx = player.x + player.w / 2 - f.x;
    const dy = player.y + player.h / 2 - f.y;
    if (dx * dx + dy * dy < 20 * 20) {
      f.got = true;
      fungiGot += 1;
      addScore(f.pts, "cap");
      boostMeter = Math.min(100, boostMeter + 14);
      world.collectBurst(f.x, f.y, "cap");
    }
  }

  for (const h of level.hazards) {
    if (rects(player, h)) {
      die();
      return;
    }
  }
  for (const p of level.patrols) {
    if (hitsPatrol(player, p)) {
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

  camTX = player.x + player.w / 2 - W * 0.4;
  camTY = player.y + player.h / 2 - H * 0.52;
  camTX = Math.max(0, Math.min(level.w - W, camTX));
  camTY = Math.max(0, Math.min(level.h - H, camTY));
  const camLerp = 1 - Math.pow(0.001, dt);
  cameraX += (camTX - cameraX) * Math.min(1, camLerp * 14);
  cameraY += (camTY - cameraY) * Math.min(1, camLerp * 14);

  updateHud();
}

function paint(dt) {
  world.sync({
    player,
    level,
    boosting: boostActive > 0 && boostMeter > 0,
    time: clock,
    phase,
    dt,
  });
  world.render();
}

function loop(now) {
  const dt = Math.min(0.033, (now - last) / 1000 || 0);
  last = now;
  clock += dt;

  if (toastT > 0) {
    toastT -= dt;
    if (toastT <= 0) {
      toastT = 0;
      el.toast.hidden = true;
    }
  }

  if (phase === "transition") {
    transitionT -= dt;
    paint(dt);
    if (transitionT <= 0) advanceAfterTransition();
    requestAnimationFrame(loop);
    return;
  }

  if (phase === "playing") update(dt);
  paint(dt);
  requestAnimationFrame(loop);
}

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
        fungiGot = levelEntry.fungi;
        springsUsed = levelEntry.springs;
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
    mouseJumpPulse = true;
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

weekKey = getWeekKey();
weeklyObjectives = buildWeeklyObjectives(weekKey);
loadLastTag();
renderWeekList(false);
renderLadders();
level = cloneLevel(0, runSeed);
world.loadLevel(level);
resetPlayer();
updateHud();
showOverlay(
  "Echo’s Run",
  `One long climb through <strong>The Deep</strong> · <strong>${TOTAL_LEVELS} caverns</strong>. Gates A·B·C spawn high and move each run.<br>` +
    "Totems, glowcaps, moving shelves, crumbling rock, spore sentries, and springs.<br>" +
    "Air-jump once. Finish to sign the <strong>top 10</strong>.",
  { phase: "title", playLabel: "Play", hideWeek: false, refreshWeekList: true }
);
last = performance.now();
requestAnimationFrame(loop);
