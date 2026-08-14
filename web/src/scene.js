import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

export const SCALE = 16;
export const VIEW_W = 960;
export const VIEW_H = 540;

const LOW =
  window.matchMedia("(max-width: 720px)").matches ||
  window.matchMedia("(pointer: coarse)").matches ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function pxToWorld(x, y, levelH) {
  return new THREE.Vector3(x / SCALE, (levelH - y) / SCALE, 0);
}

function hash(n) {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

function makeRockTexture() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#1a222c";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {
    const x = hash(i * 3.1) * size;
    const y = hash(i * 7.7) * size;
    const r = 4 + hash(i * 11.3) * 18;
    const v = 18 + hash(i * 17.9) * 28;
    ctx.fillStyle = `rgba(${v + 8},${v + 14},${v + 18},${0.35 + hash(i) * 0.4})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.7, hash(i * 2) * 6, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = `rgba(61,143,158,${0.04 + hash(i + 9) * 0.08})`;
    ctx.lineWidth = 1 + hash(i + 3) * 2;
    ctx.beginPath();
    ctx.moveTo(hash(i * 4) * size, hash(i * 5) * size);
    ctx.quadraticCurveTo(
      hash(i * 6) * size,
      hash(i * 8) * size,
      hash(i * 9) * size,
      hash(i * 2.2) * size
    );
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePortalTexture() {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
  g.addColorStop(0, "rgba(232,232,255,0.95)");
  g.addColorStop(0.35, "rgba(142,200,224,0.7)");
  g.addColorStop(0.75, "rgba(61,143,158,0.25)");
  g.addColorStop(1, "rgba(61,143,158,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function disposeObject(obj) {
  obj.traverse((child) => {
    if (child.geometry) child.geometry.dispose();
    const mat = child.material;
    if (!mat) return;
    const list = Array.isArray(mat) ? mat : [mat];
    for (const m of list) {
      if (m.userData && m.userData.shared) continue;
      if (m.map && m.map.userData && m.map.userData.owned) m.map.dispose();
      m.dispose();
    }
  });
}

function clearGroup(group) {
  while (group.children.length) {
    const child = group.children[0];
    group.remove(child);
    disposeObject(child);
  }
}

function makeEcho() {
  const root = new THREE.Group();
  root.name = "echo";

  const cloak = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.34, 0.55, 6, 10),
    new THREE.MeshStandardMaterial({
      color: 0x8aa4b6,
      roughness: 0.48,
      metalness: 0.12,
      emissive: 0x243848,
      emissiveIntensity: 0.22,
    })
  );
  cloak.position.y = 0.72;
  cloak.castShadow = true;
  root.add(cloak);

  const chest = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0x7ad0e0,
      emissive: 0x3d8f9e,
      emissiveIntensity: 1.35,
      roughness: 0.35,
    })
  );
  chest.position.set(0, 0.78, 0.26);
  root.add(chest);

  const hood = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0x5c7384,
      roughness: 0.55,
      emissive: 0x1a2830,
      emissiveIntensity: 0.18,
    })
  );
  hood.position.y = 1.28;
  hood.scale.set(1, 0.95, 1.05);
  hood.castShadow = true;
  root.add(hood);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.08, 0.06),
    new THREE.MeshStandardMaterial({
      color: 0xd8f4ff,
      emissive: 0x8ec8e0,
      emissiveIntensity: 2.2,
      roughness: 0.18,
    })
  );
  visor.position.set(0, 1.28, 0.24);
  root.add(visor);

  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xfff6d0,
      emissive: 0xffe08a,
      emissiveIntensity: 3.2,
    })
  );
  lamp.position.set(0, 1.42, 0.22);
  root.add(lamp);

  const scarf = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.55, 0.06),
    new THREE.MeshStandardMaterial({
      color: 0xc45c3a,
      roughness: 0.65,
      emissive: 0x401808,
      emissiveIntensity: 0.25,
    })
  );
  scarf.position.set(-0.18, 0.7, -0.12);
  scarf.rotation.z = 0.25;
  root.add(scarf);

  const armL = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.07, 0.32, 4, 6),
    new THREE.MeshStandardMaterial({ color: 0x6a8294, roughness: 0.55 })
  );
  armL.position.set(-0.38, 0.78, 0);
  root.add(armL);
  const armR = armL.clone();
  armR.position.x = 0.38;
  root.add(armR);

  const legL = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.08, 0.34, 4, 6),
    new THREE.MeshStandardMaterial({ color: 0x3a4c58, roughness: 0.6 })
  );
  legL.position.set(-0.14, 0.22, 0);
  root.add(legL);
  const legR = legL.clone();
  legR.position.x = 0.14;
  root.add(legR);

  const light = new THREE.PointLight(0xffe6a8, 3.6, 18, 1.45);
  light.position.set(0, 1.4, 0.45);
  root.add(light);
  const faceFill = new THREE.PointLight(0xfff4dc, 2.6, 8, 1.5);
  faceFill.position.set(0.15, 1.2, 1.2);
  root.add(faceFill);

  root.userData = { cloak, chest, visor, lamp, scarf, armL, armR, legL, legR, light, faceFill };
  return root;
}

function addMushroom(parent, x, y, z, scale, accent, gold) {
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06 * scale, 0.08 * scale, 0.28 * scale, 6),
    new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.8 })
  );
  stem.position.set(x, y + 0.14 * scale, z);
  parent.add(stem);
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.18 * scale, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 0.55,
      roughness: 0.45,
    })
  );
  cap.position.set(x, y + 0.3 * scale, z);
  parent.add(cap);
  const spec = new THREE.Mesh(
    new THREE.SphereGeometry(0.04 * scale, 6, 6),
    new THREE.MeshStandardMaterial({
      color: gold,
      emissive: gold,
      emissiveIntensity: 1.1,
    })
  );
  spec.position.set(x, y + 0.36 * scale, z);
  parent.add(spec);
}

export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !LOW,
    alpha: false,
    powerPreference: LOW ? "low-power" : "high-performance",
  });
  renderer.setClearColor(0x070a0e, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LOW ? 1.25 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  renderer.shadowMap.enabled = !LOW;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a0c10, 0.018);
  scene.background = new THREE.Color(0x080a0e);

  const camera = new THREE.PerspectiveCamera(46, VIEW_W / VIEW_H, 0.2, 160);
  camera.position.set(8, 12, 26);
  const camKey = new THREE.PointLight(0xfff6e4, 3.1, 34, 1.5);
  camKey.position.set(-1.2, 1.4, 5);
  camera.add(camKey);
  scene.add(camera);

  const hemi = new THREE.HemisphereLight(0x8ec8e0, 0x2a2018, 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2dc, 0.95);
  sun.position.set(4, 16, 20);
  sun.castShadow = !LOW;
  if (!LOW) {
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 70;
    sun.shadow.camera.left = -22;
    sun.shadow.camera.right = 22;
    sun.shadow.camera.top = 16;
    sun.shadow.camera.bottom = -16;
  }
  scene.add(sun);
  scene.add(sun.target);
  const fill = new THREE.DirectionalLight(0xffc8a0, 0.42);
  fill.position.set(-10, 8, 14);
  scene.add(fill);
  const follow = new THREE.SpotLight(0xfff1d0, 4.2, 26, 0.62, 0.4, 1.25);
  follow.position.set(0, 8, 8);
  scene.add(follow);
  scene.add(follow.target);

  const env = new THREE.Group();
  const actors = new THREE.Group();
  const fx = new THREE.Group();
  scene.add(env, actors, fx);

  const echo = makeEcho();
  actors.add(echo);

  const rockTex = makeRockTexture();
  rockTex.userData.owned = true;
  const portalTex = makePortalTexture();
  portalTex.userData.owned = true;

  const mats = {
    stone: new THREE.MeshStandardMaterial({
      color: 0x2a3848,
      map: rockTex,
      roughness: 0.88,
      metalness: 0.06,
    }),
    lip: new THREE.MeshStandardMaterial({
      color: 0x3d8f9e,
      emissive: 0x3d8f9e,
      emissiveIntensity: 0.45,
      roughness: 0.4,
    }),
    crumble: new THREE.MeshStandardMaterial({
      color: 0x5a4838,
      roughness: 0.9,
      emissive: 0x2a1808,
      emissiveIntensity: 0.2,
    }),
    mover: new THREE.MeshStandardMaterial({
      color: 0x3a5060,
      emissive: 0x1a3040,
      emissiveIntensity: 0.35,
      roughness: 0.55,
    }),
    hazard: new THREE.MeshStandardMaterial({
      color: 0xc45c3a,
      emissive: 0xc45c3a,
      emissiveIntensity: 0.9,
      roughness: 0.4,
    }),
    rail: new THREE.MeshStandardMaterial({
      color: 0xc48c46,
      roughness: 0.55,
      metalness: 0.25,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: 0xe8b84a,
      emissive: 0xe8b84a,
      emissiveIntensity: 0.85,
      roughness: 0.3,
      metalness: 0.35,
    }),
    silver: new THREE.MeshStandardMaterial({
      color: 0xc5d0dc,
      emissive: 0x8aa0b4,
      emissiveIntensity: 0.7,
      roughness: 0.28,
      metalness: 0.55,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: 0xc47a4a,
      emissive: 0x8a4a28,
      emissiveIntensity: 0.65,
      roughness: 0.4,
      metalness: 0.25,
    }),
    cap: new THREE.MeshStandardMaterial({
      color: 0x5cba9a,
      emissive: 0x3d8f9e,
      emissiveIntensity: 1.1,
      roughness: 0.35,
    }),
    patrol: new THREE.MeshStandardMaterial({
      color: 0xff7048,
      emissive: 0xc45c3a,
      emissiveIntensity: 1.3,
      roughness: 0.25,
    }),
    spring: new THREE.MeshStandardMaterial({
      color: 0xe8b84a,
      emissive: 0xe8b84a,
      emissiveIntensity: 0.7,
      roughness: 0.4,
    }),
    back: new THREE.MeshStandardMaterial({
      color: 0x121820,
      map: rockTex.clone(),
      roughness: 1,
      metalness: 0,
    }),
  };
  for (const m of Object.values(mats)) m.userData.shared = true;

  const spores = (() => {
    const count = LOW ? 220 : 700;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (hash(i) - 0.5) * 90;
      pos[i * 3 + 1] = hash(i + 2) * 50;
      pos[i * 3 + 2] = (hash(i + 4) - 0.5) * 24;
      seed[i] = hash(i + 9);
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.PointsMaterial({
      color: 0x8ec8e0,
      size: 0.09,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);
    return { pts, pos, seed, count };
  })();

  const burstGeo = new THREE.BufferGeometry();
  const BURST_N = 80;
  burstGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(BURST_N * 3), 3));
  const burstMat = new THREE.PointsMaterial({
    color: 0xe8b84a,
    size: 0.16,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const burstPts = new THREE.Points(burstGeo, burstMat);
  fx.add(burstPts);
  const burstVel = [];
  for (let i = 0; i < BURST_N; i++) burstVel.push({ x: 0, y: 0, z: 0, life: 0 });

  const trail = [];
  const trailMat = new THREE.MeshBasicMaterial({
    color: 0xe8b84a,
    transparent: true,
    opacity: 0.35,
  });
  for (let i = 0; i < 10; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), trailMat.clone());
    s.visible = false;
    fx.add(s);
    trail.push(s);
  }

  let composer = null;
  if (!LOW) {
    try {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloom = new UnrealBloomPass(new THREE.Vector2(VIEW_W, VIEW_H), 0.42, 0.55, 0.72);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
    } catch (err) {
      console.warn("Echo’s Run: bloom disabled", err);
      composer = null;
    }
  }

  const bindings = {
    platforms: [],
    movers: [],
    crumbles: [],
    ladders: [],
    hazards: [],
    patrols: [],
    totems: [],
    fungi: [],
    springs: [],
    exits: [],
  };

  let levelH = 1100;
  let levelW = 1600;
  const camPos = new THREE.Vector3(8, 12, 26);
  const look = new THREE.Vector3();
  let shake = 0;

  function boxAt(rect, depth, mat, yLift = 0) {
    const w = Math.max(0.2, rect.w / SCALE);
    const h = Math.max(0.12, rect.h / SCALE);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), mat);
    const p = pxToWorld(rect.x + rect.w / 2, rect.y + rect.h / 2, levelH);
    mesh.position.set(p.x, p.y + yLift, 0);
    mesh.castShadow = !LOW;
    mesh.receiveShadow = true;
    return mesh;
  }

  function loadLevel(level) {
    clearGroup(env);
    bindings.platforms.length = 0;
    bindings.movers.length = 0;
    bindings.crumbles.length = 0;
    bindings.ladders.length = 0;
    bindings.hazards.length = 0;
    bindings.patrols.length = 0;
    bindings.totems.length = 0;
    bindings.fungi.length = 0;
    bindings.springs.length = 0;
    bindings.exits.length = 0;

    levelH = level.h;
    levelW = level.w;
    const theme = level.theme;
    scene.fog.color.setHex(theme.fog);
    scene.fog.density = theme.fogDensity;
    scene.background.setHex(theme.fog);
    renderer.setClearColor(theme.fog, 1);
    hemi.color.setHex(theme.accent);
    hemi.groundColor.setHex(theme.ground);
    mats.lip.color.setHex(theme.accent);
    mats.lip.emissive.setHex(theme.accent);
    mats.cap.emissive.setHex(theme.accent);

    const backW = level.w / SCALE + 18;
    const backH = level.h / SCALE + 12;
    const midX = level.w / SCALE / 2;
    const midY = level.h / SCALE / 2;
    mats.back.map.repeat.set(backW / 6, backH / 6);
    mats.back.color.setHex(0x1a1612);

    const deep = new THREE.Mesh(
      new THREE.BoxGeometry(backW + 8, backH + 8, 4),
      new THREE.MeshStandardMaterial({ color: 0x08090c, roughness: 1 })
    );
    deep.position.set(midX, midY, -11);
    env.add(deep);

    const wallCount = LOW ? 8 : 16;
    for (let i = 0; i < wallCount; i++) {
      const chunk = new THREE.Mesh(
        new THREE.BoxGeometry(
          6 + hash(i * 2.1) * 10,
          7 + hash(i * 3.3) * 14,
          2.2 + hash(i) * 2.8
        ),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color().setHSL(0.08, 0.12, 0.1 + hash(i + 4) * 0.08),
          map: rockTex,
          roughness: 0.97,
        })
      );
      chunk.position.set(
        hash(i * 5.2) * (level.w / SCALE),
        hash(i * 7.1) * (level.h / SCALE),
        -7.2 - hash(i + 2) * 2.4
      );
      chunk.rotation.z = (hash(i + 9) - 0.5) * 0.4;
      chunk.receiveShadow = true;
      env.add(chunk);
    }

    const sideMat = new THREE.MeshStandardMaterial({
      color: 0x16120e,
      map: rockTex,
      roughness: 1,
    });
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(5.5, backH + 6, 14), sideMat);
    leftWall.position.set(-2.4, midY, -1);
    env.add(leftWall);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(5.5, backH + 6, 14), sideMat);
    rightWall.position.set(level.w / SCALE + 2.4, midY, -1);
    env.add(rightWall);

    const ceil = new THREE.Mesh(
      new THREE.BoxGeometry(backW + 6, 3.4, 16),
      new THREE.MeshStandardMaterial({ color: 0x12100c, roughness: 1 })
    );
    ceil.position.set(midX, backH - 0.4, -1);
    env.add(ceil);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(backW, 2.4, 16),
      new THREE.MeshStandardMaterial({ color: 0x0a0908, roughness: 1 })
    );
    floor.position.set(midX, -0.6, 0);
    floor.receiveShadow = true;
    env.add(floor);

    const dripN = LOW ? 18 : 42;
    for (let i = 0; i < dripN; i++) {
      const tall = 1.6 + hash(i * 2.4) * 4.2;
      const drip = new THREE.Mesh(
        new THREE.ConeGeometry(0.18 + hash(i) * 0.38, tall, 6),
        new THREE.MeshStandardMaterial({ color: 0x1c1814, roughness: 0.95 })
      );
      drip.position.set(
        hash(i * 3.7) * (level.w / SCALE),
        backH - 1.2 - tall * 0.45,
        -3.2 - hash(i + 5) * 3.5
      );
      drip.rotation.x = Math.PI;
      env.add(drip);
    }

    const riseN = LOW ? 12 : 26;
    for (let i = 0; i < riseN; i++) {
      const tall = 1.1 + hash(i * 4.1) * 2.8;
      const rise = new THREE.Mesh(
        new THREE.ConeGeometry(0.28 + hash(i + 2) * 0.5, tall, 6),
        new THREE.MeshStandardMaterial({ color: 0x221c16, roughness: 1 })
      );
      rise.position.set(hash(i * 6.2) * (level.w / SCALE), tall * 0.45, -3.8 - hash(i) * 2);
      env.add(rise);
    }

    const glowN = LOW ? 5 : 10;
    for (let i = 0; i < glowN; i++) {
      const vein = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 3 + hash(i) * 6, 0.08),
        new THREE.MeshStandardMaterial({
          color: theme.accent,
          emissive: theme.accent,
          emissiveIntensity: 0.55 + hash(i + 3) * 0.4,
        })
      );
      vein.position.set(
        1.5 + hash(i * 8) * (level.w / SCALE),
        hash(i * 2.2) * (level.h / SCALE),
        -4.6
      );
      vein.rotation.z = (hash(i + 11) - 0.5) * 0.8;
      env.add(vein);
    }

    const foreN = LOW ? 4 : 8;
    for (let i = 0; i < foreN; i++) {
      const sil = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.1 + hash(i) * 1.4, 0),
        new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 1 })
      );
      const left = hash(i * 9.1) < 0.5;
      sil.position.set(
        left ? -1.2 - hash(i) * 1.4 : level.w / SCALE + 1.2 + hash(i) * 1.4,
        hash(i * 1.7) * (level.h / SCALE * 0.75),
        3.8 + hash(i + 1) * 1.4
      );
      env.add(sil);
    }

    for (const p of level.platforms) {
      const g = new THREE.Group();
      const body = boxAt(p, 1.6 + Math.min(2.2, p.w / 220), mats.stone);
      g.add(body);
      const lip = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(0.2, p.w / SCALE), 0.07, 1.72),
        mats.lip
      );
      const top = pxToWorld(p.x + p.w / 2, p.y, levelH);
      lip.position.set(top.x, top.y + 0.02, 0);
      g.add(lip);
      if (p.w > 80 && hash(p.x + p.y) > 0.45) {
        addMushroom(g, top.x - p.w / SCALE * 0.3, top.y, 0.55, 0.7 + hash(p.x) * 0.6, theme.accent, theme.gold);
      }
      env.add(g);
      bindings.platforms.push(g);
    }

    for (const m of level.movers) {
      const mesh = boxAt(m, 1.5, mats.mover);
      const rim = new THREE.Mesh(
        new THREE.BoxGeometry(m.w / SCALE, 0.08, 1.6),
        new THREE.MeshStandardMaterial({
          color: theme.gold,
          emissive: theme.gold,
          emissiveIntensity: 0.55,
        })
      );
      rim.position.y = m.h / SCALE / 2 + 0.02;
      mesh.add(rim);
      env.add(mesh);
      bindings.movers.push(mesh);
    }

    for (const c of level.crumbles) {
      const mesh = boxAt(c, 1.35, mats.crumble.clone());
      env.add(mesh);
      bindings.crumbles.push(mesh);
    }

    for (const l of level.ladders) {
      const g = new THREE.Group();
      const h = l.h / SCALE;
      const railGeo = new THREE.CylinderGeometry(0.04, 0.04, h, 6);
      const left = new THREE.Mesh(railGeo, mats.rail);
      const right = new THREE.Mesh(railGeo, mats.rail);
      left.position.x = -0.18;
      right.position.x = 0.18;
      g.add(left, right);
      const rungs = Math.max(3, Math.floor(l.h / 16));
      for (let i = 0; i < rungs; i++) {
        const rung = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.06), mats.rail);
        rung.position.y = -h / 2 + (i + 0.5) * (h / rungs);
        g.add(rung);
      }
      const mid = pxToWorld(l.x + l.w / 2, l.y + l.h / 2, levelH);
      g.position.copy(mid);
      env.add(g);
      bindings.ladders.push(g);
    }

    for (const h of level.hazards) {
      const mesh = boxAt(h, 1.8, mats.hazard);
      mesh.position.y -= 0.05;
      env.add(mesh);
      bindings.hazards.push(mesh);
    }

    for (const p of level.patrols) {
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 0), mats.patrol);
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 10, 8),
        new THREE.MeshBasicMaterial({
          color: 0xc45c3a,
          transparent: true,
          opacity: 0.14,
          depthWrite: false,
        })
      );
      const g = new THREE.Group();
      g.add(orb, halo);
      env.add(g);
      bindings.patrols.push({ group: g, orb });
    }

    const totemGeo = new THREE.OctahedronGeometry(0.42, 0);
    for (const t of level.totems) {
      const kind = t.kind === "gold" ? mats.gold : t.kind === "silver" ? mats.silver : mats.bronze;
      const mesh = new THREE.Mesh(totemGeo, kind);
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.7, 10, 8),
        new THREE.MeshBasicMaterial({
          color: t.kind === "gold" ? 0xe8b84a : t.kind === "silver" ? 0xc5d0dc : 0xc47a4a,
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
        })
      );
      const g = new THREE.Group();
      g.add(mesh, glow);
      env.add(g);
      bindings.totems.push({ group: g, core: mesh });
    }

    for (const f of level.fungi) {
      const g = new THREE.Group();
      addMushroom(g, 0, 0, 0, 1.15, theme.accent, theme.gold);
      env.add(g);
      bindings.fungi.push(g);
    }

    for (const s of level.springs) {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.16, 10), mats.spring);
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5),
        mats.cap
      );
      cap.position.y = 0.22;
      const g = new THREE.Group();
      g.add(pad, cap);
      env.add(g);
      bindings.springs.push({ group: g, cap });
    }

    for (const e of level.exits) {
      const g = new THREE.Group();
      const colMat = new THREE.MeshStandardMaterial({
        color: 0x8ec8e0,
        emissive: 0x3d8f9e,
        emissiveIntensity: 0.7,
        roughness: 0.35,
        metalness: 0.2,
      });
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.6, 0.22), colMat);
      const postR = postL.clone();
      postL.position.set(-0.7, 1.15, 0);
      postR.position.set(0.7, 1.15, 0);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 0.24), colMat);
      lintel.position.set(0, 2.45, 0);
      const portal = new THREE.Mesh(
        new THREE.PlaneGeometry(1.25, 2.2),
        new THREE.MeshBasicMaterial({
          map: portalTex,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      portal.position.set(0, 1.15, 0.02);
      const badge = makeLetterSprite(e.id);
      badge.position.set(0, 2.75, 0.1);
      g.add(postL, postR, lintel, portal, badge);
      env.add(g);
      bindings.exits.push({ group: g, portal, colMat });
    }
  }

  function makeLetterSprite(letter) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 64;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#e8b84a";
    ctx.font = "bold 48px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(letter, 64, 32);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.userData.owned = true;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
    const spr = new THREE.Sprite(mat);
    spr.scale.set(1.1, 0.55, 1);
    return spr;
  }

  function placeRect(mesh, rect, yOff = 0) {
    const p = pxToWorld(rect.x + rect.w / 2, rect.y + rect.h / 2, levelH);
    mesh.position.set(p.x, p.y + yOff, 0);
  }

  function burst(x, y, color) {
    const origin = pxToWorld(x, y, levelH);
    burstMat.color.set(color);
    burstMat.opacity = 1;
    const pos = burstGeo.attributes.position.array;
    for (let i = 0; i < BURST_N; i++) {
      pos[i * 3] = origin.x;
      pos[i * 3 + 1] = origin.y;
      pos[i * 3 + 2] = origin.z;
      const a = Math.random() * Math.PI * 2;
      const s = 2 + Math.random() * 7;
      burstVel[i].x = Math.cos(a) * s;
      burstVel[i].y = Math.sin(a) * s + 2;
      burstVel[i].z = (Math.random() - 0.5) * s;
      burstVel[i].life = 0.45 + Math.random() * 0.35;
    }
    burstGeo.attributes.position.needsUpdate = true;
    shake = Math.max(shake, 0.18);
  }

  function sync(state) {
    const { player, level, boosting, time, phase, dt } = state;
    if (!level) return;

    const p = pxToWorld(player.x + player.w / 2, player.y + player.h, levelH);
    echo.position.set(p.x, p.y, 0);
    echo.rotation.y = player.facing >= 0 ? 0 : Math.PI;
    echo.visible = phase !== "dead";

    const ud = echo.userData;
    const running = Math.abs(player.vx) > 40 && player.onGround;
    const climb = player.onLadder;
    const t = time;
    const swing = running ? Math.sin(t * 14) * 0.55 : climb ? Math.sin(t * 8) * 0.4 : Math.sin(t * 2) * 0.06;
    ud.legL.rotation.x = swing;
    ud.legR.rotation.x = -swing;
    ud.armL.rotation.x = -swing * 0.7;
    ud.armR.rotation.x = swing * 0.7;
    ud.cloak.scale.y = 1 + Math.sin(t * 2.2) * 0.03;
    ud.scarf.rotation.z = 0.25 + Math.sin(t * 5 + player.vx * 0.01) * 0.18;
    ud.scarf.rotation.x = boosting ? 0.4 : Math.sin(t * 3) * 0.08;
    if (!player.onGround && !climb) {
      ud.legL.rotation.x = 0.45;
      ud.legR.rotation.x = 0.15;
    }
    const glow = boosting ? 2.6 : 1.2 + Math.sin(t * 3) * 0.2;
    ud.chest.material.emissiveIntensity = glow;
    ud.lamp.material.emissiveIntensity = boosting ? 4.2 : 3.2;
    ud.light.intensity = boosting ? 5.2 : 3.6;
    ud.light.color.set(boosting ? 0xffe08a : 0xffe6a8);
    if (ud.faceFill) ud.faceFill.intensity = boosting ? 3.4 : 2.6;
    echo.rotation.z = THREE.MathUtils.clamp(-player.vx / 1400, -0.18, 0.18);

    for (let i = 0; i < bindings.movers.length; i++) {
      placeRect(bindings.movers[i], level.movers[i]);
    }
    for (let i = 0; i < bindings.crumbles.length; i++) {
      const c = level.crumbles[i];
      const mesh = bindings.crumbles[i];
      mesh.visible = c.state !== "gone";
      placeRect(mesh, c, c.state === "shake" ? Math.sin(t * 40) * 0.06 : 0);
      if (mesh.material && mesh.material.emissive) {
        mesh.material.emissiveIntensity = c.state === "shake" ? 0.8 : 0.2;
      }
    }
    for (let i = 0; i < bindings.patrols.length; i++) {
      const ptl = level.patrols[i];
      const b = bindings.patrols[i];
      const wp = pxToWorld(ptl.x + ptl.w / 2, ptl.y + ptl.h / 2 + (ptl.bob || 0), levelH);
      b.group.position.copy(wp);
      b.orb.rotation.x = t * 2.2;
      b.orb.rotation.y = t * 1.6;
    }
    for (let i = 0; i < bindings.totems.length; i++) {
      const to = level.totems[i];
      const b = bindings.totems[i];
      b.group.visible = !to.got;
      if (to.got) continue;
      const wp = pxToWorld(to.x, to.y, levelH);
      b.group.position.set(wp.x, wp.y + 0.35 + Math.sin(t * 2.4 + to.x) * 0.12, 0);
      b.core.rotation.y = t * 1.4;
    }
    for (let i = 0; i < bindings.fungi.length; i++) {
      const f = level.fungi[i];
      const g = bindings.fungi[i];
      g.visible = !f.got;
      if (f.got) continue;
      const wp = pxToWorld(f.x, f.y, levelH);
      g.position.set(wp.x, wp.y - 0.1, 0.15);
      g.rotation.y = Math.sin(t * 1.5 + i) * 0.25;
    }
    for (let i = 0; i < bindings.springs.length; i++) {
      const s = level.springs[i];
      const b = bindings.springs[i];
      const wp = pxToWorld(s.x + s.w / 2, s.y, levelH);
      const squash = s.pulse > 0 ? 0.65 : 1;
      b.group.position.set(wp.x, wp.y, 0);
      b.group.scale.y = squash;
      b.cap.position.y = 0.22 * squash;
    }
    for (let i = 0; i < bindings.exits.length; i++) {
      const e = level.exits[i];
      const b = bindings.exits[i];
      const wp = pxToWorld(e.x + e.w / 2, e.y + e.h, levelH);
      b.group.position.set(wp.x, wp.y, 0);
      b.portal.material.opacity = e.hit ? 0.2 : 0.55 + Math.sin(t * 3 + i) * 0.25;
      b.colMat.emissiveIntensity = e.hit ? 0.2 : 0.7;
    }
    for (let i = 0; i < bindings.hazards.length; i++) {
      const mesh = bindings.hazards[i];
      mesh.material.emissiveIntensity = 0.7 + Math.sin(t * 5 + i) * 0.35;
    }

    const pos = spores.pos;
    for (let i = 0; i < spores.count; i++) {
      const seed = spores.seed[i];
      pos[i * 3] = ((seed * 90 + t * (0.4 + seed) + i) % (levelW / SCALE + 10)) - 5;
      pos[i * 3 + 1] = ((seed * 40 + t * 0.35 + hash(i + 3) * 8) % (levelH / SCALE + 6));
      pos[i * 3 + 2] = (seed - 0.5) * 18;
    }
    spores.pts.geometry.attributes.position.needsUpdate = true;

    const bpos = burstGeo.attributes.position.array;
    let alive = 0;
    for (let i = 0; i < BURST_N; i++) {
      if (burstVel[i].life <= 0) continue;
      burstVel[i].life -= dt;
      burstVel[i].y -= 8 * dt;
      bpos[i * 3] += burstVel[i].x * dt;
      bpos[i * 3 + 1] += burstVel[i].y * dt;
      bpos[i * 3 + 2] += burstVel[i].z * dt;
      if (burstVel[i].life > 0) alive++;
    }
    burstGeo.attributes.position.needsUpdate = true;
    burstMat.opacity = alive ? Math.min(1, burstMat.opacity) : Math.max(0, burstMat.opacity - dt * 3);

    if (boosting || Math.abs(player.vx) > 240) {
      const slot = trail[Math.floor(t * 24) % trail.length];
      slot.visible = true;
      slot.position.copy(echo.position);
      slot.position.y += 0.7;
      slot.material.opacity = boosting ? 0.45 : 0.18;
    }
    for (const s of trail) {
      s.material.opacity *= 0.92;
      if (s.material.opacity < 0.03) s.visible = false;
    }

    const lookAhead = THREE.MathUtils.clamp(player.vx / SCALE * 0.35, -4.5, 4.5);
    const target = pxToWorld(player.x + player.w / 2, player.y + player.h / 2, levelH);
    look.lerp(target, 1 - Math.pow(0.0008, dt));
    const dist = phase === "title" ? 30 : 24;
    const hover = phase === "title" ? Math.sin(t * 0.35) * 2 : 0;
    camPos.set(look.x + lookAhead + hover, look.y + 3.2, dist);
    if (phase === "title") {
      camPos.x = level.spawn.x / SCALE + 10 + Math.sin(t * 0.2) * 4;
      camPos.y = (levelH - level.spawn.y) / SCALE + 4;
    }
    if (shake > 0) {
      camPos.x += (Math.random() - 0.5) * shake * 1.4;
      camPos.y += (Math.random() - 0.5) * shake * 0.8;
      shake = Math.max(0, shake - dt);
    }
    camera.position.lerp(camPos, 1 - Math.pow(0.002, dt));
    camera.lookAt(look.x, look.y + 1.1, 0);
    sun.position.set(camera.position.x + 3, camera.position.y + 12, 18);
    sun.target.position.copy(look);
    sun.target.updateMatrixWorld();
    follow.position.set(echo.position.x + 1.4, echo.position.y + 6.2, 7);
    follow.target.position.set(echo.position.x, echo.position.y + 0.9, 0);
    follow.target.updateMatrixWorld();
    follow.intensity = boosting ? 5.4 : 4.2;
  }

  function resize() {
    const wrap = canvas.parentElement;
    const w = Math.max(320, wrap ? wrap.clientWidth : canvas.clientWidth);
    const h = Math.round(w * (VIEW_H / VIEW_W));
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (composer) composer.setSize(w, h);
  }

  function render() {
    if (composer) composer.render();
    else renderer.render(scene, camera);
  }

  function collectBurst(x, y, kind) {
    const color = kind === "gold" ? 0xe8b84a : kind === "silver" ? 0xc5d0dc : kind === "cap" ? 0x5cba9a : 0xc47a4a;
    burst(x, y, color);
  }

  function deathBurst(x, y) {
    burst(x, y + 10, 0xc45c3a);
    shake = 0.45;
  }

  function gateBurst(x, y) {
    burst(x, y, 0x8ec8e0);
  }

  resize();
  window.addEventListener("resize", resize);

  return {
    loadLevel,
    sync,
    render,
    resize,
    collectBurst,
    deathBurst,
    gateBurst,
    camera,
    renderer,
  };
}
