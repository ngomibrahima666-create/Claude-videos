// World kit: Kenney CC0 furniture loader + complete closed rooms + outside views + limb collision.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/addons/RoundedBoxGeometry.js";
export const MODELS = {};
const loader = new GLTFLoader();
export async function loadModels(names) {
  await Promise.all(names.map(async (n) => {
    const g = await loader.loadAsync(`assets/models/${n}.glb`);
    const s = g.scene; s.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(s), c = b.getCenter(new THREE.Vector3());
    const w = new THREE.Group(); s.position.set(-c.x, -b.min.y, -c.z); w.add(s);
    s.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.material = m.material.clone(); m.material.roughness = Math.min(0.75, m.material.roughness ?? 0.7); m.material.metalness = Math.min(0.3, m.material.metalness ?? 0); } });
    w.userData.size = b.getSize(new THREE.Vector3());
    MODELS[n] = w;
  }));
}
// place a Kenney model. o: { x, y, z, ry, w|h|d (target size along that axis before rotation), s (uniform), sx, sy, sz, colors:{matName:hex}, solid }
export function model(parent, name, o = {}) {
  const src = MODELS[name]; if (!src) throw new Error("model " + name);
  const m = src.clone(true); const sz = src.userData.size;
  let s = o.s || 1;
  if (o.w) s = o.w / sz.x; else if (o.h) s = o.h / sz.y; else if (o.d) s = o.d / sz.z;
  m.scale.set(s * (o.sx || 1), s * (o.sy || 1), s * (o.sz || 1));
  m.position.set(o.x || 0, o.y || 0, o.z || 0); m.rotation.y = o.ry || 0;
  if (o.colors) m.traverse((x) => { if (x.isMesh && o.colors[x.material.name]) { x.material = x.material.clone(); x.material.color.set(o.colors[x.material.name]); } });
  parent.add(m);
  if (o.solid) { parent.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m); (parent.userData.solids ||= []).push(b); m.userData.box = b; }
  return m;
}
// top surface height of a placed object at its centre (raycast)
const ray = new THREE.Raycaster();
export function topAt(obj, x, z, maxY = 50) {
  obj.updateMatrixWorld(true);
  ray.set(new THREE.Vector3(x, maxY, z), new THREE.Vector3(0, -1, 0));
  const h = ray.intersectObject(obj, true); return h.length ? h[0].point.y : null;
}
// chair seat height and seat centre (world): sample a grid, ignore the back rest (highest band)
export function seatOf(chair) {
  chair.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(chair), H = b.max.y;
  const pts = [];
  for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) {
    const x = b.min.x + ((b.max.x - b.min.x) * i) / 6, z = b.min.z + ((b.max.z - b.min.z) * j) / 6;
    const y = topAt(chair, x, z, H + 5); if (y !== null && y < H * 0.7) pts.push([x, y, z]);
  }
  pts.sort((a, b) => a[1] - b[1]);
  const med = pts[Math.floor(pts.length / 2)] || [0, H * 0.45, 0];
  const seat = pts.filter((p) => Math.abs(p[1] - med[1]) < 0.25);
  const cx = seat.reduce((a, p) => a + p[0], 0) / seat.length, cz = seat.reduce((a, p) => a + p[2], 0) / seat.length;
  return { y: Math.max(...seat.map((p) => p[1])), x: cx, z: cz };
}
// ---------------- textures ----------------
export function cvTex(w, h, draw, rep) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function planks(c1, c2, rep) {
  return cvTex(512, 512, (g, w, h) => {
    const r = rnd(9); const rows = 8, rh = h / rows;
    for (let y = 0; y < rows; y++) { let x = -r() * 200; while (x < w) { const L = 160 + r() * 140; const c = new THREE.Color(c1).lerp(new THREE.Color(c2), r()); g.fillStyle = "#" + c.getHexString(); g.fillRect(x, y * rh, L, rh); g.st
rokeStyle = "rgba(0,0,0,0.10)"; g.lineWidth = 1.5; for (let k = 0; k < 5; k++) { g.beginPath(); const yy = y * rh + 6 + k * (rh / 5) + r() * 3; g.moveTo(x, yy); g.bezierCurveTo(x + L * 0.3, yy + 3, x + L * 0.6, yy - 3, x + L, yy); g.stroke(); } g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x, y * rh, 2, rh); x += L; } g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(0, y * rh, w, 2); }
  }, rep);
}
export function tiles(c1, c2, n, grout, rep) {
  return cvTex(512, 512, (g, w, h) => { const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.
fillStyle = c2 && (i + j) % 2 ? c2 : c1; g.fillRect(i * s, j * s, s, s); g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(i * s + 3, j * s + 3, s - 6, 4); } g.fillStyle = grout || "#c9cfd4"; for (let i = 0; i <= n; i++) { g.fillRect(i * s - 2, 0, 4, h); g.fillRect(0, i * s - 2, w, 4); } }, rep);
}
export function paint(c, rep, pattern) {
  return cvTex(256, 256, (g, w, h) => {
    g.fillStyle = c; g.fillRect(0, 0, w, h);
    const r = rnd(4); for (let i = 0; i < 1400; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.025)"; g.fillRect(r() * w, r() * h, 2, 2); }
    if (pattern === "stripes") { g.fillStyle = "rgba(255,255,255,0.22)"; for (let i = 0; i < 8; i++) g.fillRect(i * 32 + 4, 0, 12, h); }
    if (pattern === "dots") { g.fillStyle = "rgba(255,255,255,0.55)"; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { g.beginPath(); g.arc(20 + i * 42 + (j % 2) * 21, 20 + j * 42, 4.5, 0, 7); g.fill(); } }
    if (pattern === "stars") { g.fillStyle = "rgba(255,255,255,0.7)"; for (let i = 0; i < 9; i++) { const x = 20 + (i % 3) * 85 + (Math.floor(i / 3) % 2) * 40, y = 30 + Math.floor(i / 3) * 85; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, rr = k % 2 ? 5 : 12; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); } }
  }, rep);
}
// outside view seen through windows — 3 modes
export function outsideTex(mode, kind = "street") {
  return cvTex(1024, 512, (g, w, h) => {
    const r = rnd(kind === "street" ? 3 : 8);
    const sky = g.createLinearGradient(0, 0, 0, h);
    if (mode === "night") { sky.addColorStop(0, "#0d1640"); sky.addColorStop(1, "#2c3d7a"); }
    else if (mode === "morning") { sky.addColorStop(0, "#7fb5e8"); sky.addColorStop(0.6, "#ffd2a0"); sky.addColorStop(1, "#ffb27a"); }
    else { sky.addColorStop(0, "#5fb2f0"); sky.addColorStop(1, "#c9ecff"); }
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    if (mode === "night") { g.fillStyle = "#fff"; for (let i = 0; i < 90; i++) { g.globalAlpha = 0.4 + r() * 0.6; g.fillRect(r() * w, r() * h * 0.55, 2, 2); } g.globalAlpha = 1; g.fillStyle = "#fff8d8"; g.beginPath(); g.arc(780, 90, 42, 0, 7); g.fill(); g.fillStyle = "rgba(255,248,216,0.15)"; g.beginPath(); g.arc(780, 90, 80, 0, 7); g.fill(); }
    else { g.fillStyle = "rgba(255,255,255,0.9)"; for (let i = 0; i < 6; i++) { const x = r() * w, y = 40 + r() * 120; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + k * 26, y + Math.sin(k) * 8, 22 + r() * 14, 0, 7); g.fill(); } } }
    // far trees
    const tree = mode === "night" ? "#1b3a2c" : mode === "morning" ? "#5d9a4e" : "#4caf50";
    for (let i = 0; i < 22; i++) { g.fillStyle = tree; g.beginPath(); g.arc(i * 50 + r() * 20, 330 + r() * 20, 40 + r() * 20, 0, 7); g.fill(); }
    // houses
    const hc = ["#f4e3c4", "#cfe3f7", "#f7d0d8", "#e3f2cf", "#fff3b0"], rc = ["#c0504d", "#4d6fc0", "#7a4d9e", "#9e6b4d", "#3f8f5a"];
    const dim = mode === "night" ? 0.35 : mode === "morning" ? 0.85 : 1;
    for (let i = 0; i < 6; i++) {
      const x = 20 + i * 175, y = 300, bw = 140, bh = 110;
      const c = new THREE.Color(hc[i % 5]).multiplyScalar(dim), rcol = new THREE.Color(rc[i % 5]).multiplyScalar(dim);
      g.fillStyle = "#" + c.getHexString(); g.fillRect(x, y, bw, bh);
      g.fillStyle = "#" + rcol.getHexString(); g.beginPath(); g.moveTo(x - 12, y); g.lineTo(x + bw / 2, y - 60); g.lineTo(x + bw + 12, y); g.fill();
      for (const [wx, wy] of [[x + 18, y + 25], [x + 88, y + 25]]) { g.fillStyle = mode === "night" ? (r() > 0.35 ? "#ffd77a" : "#223") : "#bfe3ff"; g.fillRect(wx, wy, 34, 30); g.strokeStyle = "#fff"; g.lineWidth = 3; g.strokeRect(wx, wy, 34, 30); }
      g.fillStyle = "#" + new THREE.Color("#7a4b2a").multiplyScalar(dim).getHexString(); g.fillRect(x + 58, y + 60, 26, 50);
    }
    // fence + grass
    g.fillStyle = mode === "night" ? "#24402d" : "#6cc24a"; g.fillRect(0, 410, w, h - 410);
    g.fillStyle = mode === "night" ? "#6d7486" : "#ffffff"; for (let i = 0; i < 52; i++) g.fillRect(i * 20, 380, 8, 50); g.fillRect(0, 395, w, 6);
  });
}
// ---------------- rooms ----------------
const T = 0.6; // wall thickness
const OUT = { day: null, night: null, morning: null };
export const BACKDROPS = [];
export function setMode(mode) {
  for (const b of BACKDROPS) b.material.map = b.userData.tex[mode] || b.userData.tex.day;
  for (const b of BACKDROPS) b.material.needsUpdate = true;
}
function boxM(w, h, d, m, r = 0) {
  const g = r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
  const x = new THREE.Mesh(g, m); x.castShadow = false; x.receiveShadow = true; return x;
}
function panelDoorTex(c) {
  return cvTex(256, 512, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(0,0,0,0.16)"; g.lineWidth = 6; for (const [x, y, ww, hh] of [[30, 30, 196, 190], [30, 260, 196, 220]]) { g.strokeRect(x, y, ww, hh); g.strokeStyle = "rgba(255,255,255,0.35)"; g.strokeRect(x + 8, y + 8, ww - 16, hh - 16); g.strokeStyle = "rgba(0,0,0,0.16)"; } });
}
/**
 * room(parent, o) — fully closed room centred at (o.cx, o.cz).
 * o = { cx, cz, w, d, h, floor, wall, low (wainscot material), lowH, ceil, trim, openings: [{wall:'N'|'S'|'W'|'E', at (world coord along the wall), w, h, y0, kind:'window'|'door'|'gap', open (rad), door colour, curtains, outside}] }
 */
export function room(parent, o) {
  const g = new THREE.Group(); g.position.set(o.cx || 0, 0, o.cz || 0); parent.add(g);
  const { w, d, h } = o;
  const trimM = new THREE.MeshStandardMaterial({ color: o.trim || "#ffffff", roughness: 0.5 });
  // floor + ceiling
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), o.floor); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: o.ceil || "#f7f4ee", roughness: 0.9 })); ce.rotation.x = Math.PI / 2; ce.position.y = h; g.add(ce);
  const walls = { N: [0, -d / 2, 0, w], S: [0, d / 2, Math.PI, w], W: [-w / 2, 0, Math.PI / 2, d], E: [w / 2, 0, -Math.PI / 2, d] };
  for (const k of ["N", "S", "W", "E"]) {
    const [x, z, ry, L] = walls[k];
    const wg = new THREE.Group(); wg.position.set(x, 0, z); wg.rotation.y = ry; g.add(wg);
    // local u: N u=x, S u=-x, W u=-z, E u=z  (relative to room centre)
    const ops = (o.openings || []).filter((p) => p.wall === k).map((p) => {
      const rel = k === "N" ? p.at - (o.cx || 0) : k === "S" ? -(p.at - (o.cx || 0)) : k === "W" ? -(p.at - (o.cz || 0)) : p.at - (o.cz || 0);
      return { ...p, u0: rel - p.w / 2, u1: rel + p.w / 2, y0: p.y0 || 0 };
    }).sort((a, b) => a.u0 - b.u0);
    const rect = (u0, u1, y0, y1) => {
      if (u1 - u0 < 0.01 || y1 - y0 < 0.01) return;
      const parts = o.low && o.lowH ? [[y0, Math.min(y1, o.lowH), o.low], [Math.max(y0, o.lowH), y1, o.wall]] : [[y0, y1, o.wall]];
      for (const [a, b, m] of parts) {
        if (b - a < 0.01) continue;
        const mm = m.map ? m.clone() : m; if (mm.map) { mm.map = m.map.clone(); mm.map.repeat.set((u1 - u0) / 6, (b - a) / 6); mm.map.needsUpdate = true; }
        const bx = boxM(u1 - u0, b - a, T, mm); bx.position.set((u0 + u1) / 2, (a + b) / 2, -T / 2); wg.add(bx);
      }
    };
    let u = -L / 2 - T;
    for (const p of ops) { rect(u, p.u0, 0, h); rect(p.u0, p.u1, 0, p.y0); rect(p.u0, p.u1, p.y0 + p.h, h); u = p.u1; 
}
    rect(u, L / 2 + T, 0, h);
    // baseboard + crown (skip door spans)
    let bu = -L / 2;
    const base = (a, b) => { if (b - a < 0.05) return; const bb = boxM(b - a, 0.6, 0.14, trimM); bb.position.set((a + b) / 2, 0.3, 0.07); wg.add(bb); };
    for (const p of ops) { if (p.kind !== "window") { base(bu, p.u0); bu = p.u1; } }
    base(bu, L / 2);
    const cr = boxM(L, 0.4, 0.2, trimM); cr.position.set(0, h - 0.2, 0.1); wg.add(cr);
    if (o.lowH && o.rail !== false) { let ru = -L / 2; const rail = (a, b) => { if (b - a < 0.05) return; const rb = boxM(b - a, 0.22, 0.16, trimM); rb.position.set((a + b) / 2, o.lowH, 0.08); wg.add(rb); }; for (const p of ops) { if (p.y0 < o.lowH && p.y0 + p.h > o.lowH) { rail(ru, p.u0); ru = p.u1; } } rail(ru, L / 2); }
    // openings
    for (const p of ops) {
      const cu = (p.u0 + p.u1) / 2;
      // casing
      const cw = 0.35;
      const sides = [[p.u0 - cw / 2, p.y0 + p.h / 2, cw, p.h + cw], [p.u1 + cw / 2, p.y0 + p.h / 2, cw, p.h + cw], [cu, p.y0 + p.h + cw / 2, p.w + cw * 2, cw]];
      if (p.kind === "window") sides.push([cu, p.y0 - 0.15, p.w + 0.9, 0.3]);
      for (const [x, y, ww, hh] of sides) { const c = boxM(ww, hh, 0.22, trimM); c.position.set(x, y, 0.11); wg.add(c); }
      // reveal (jambs inside the wall thickness)
      for (const [x, ww] of [[p.u0 + 0.04, 0.08], [p.u1 - 0.04, 0.08]]) { const j = boxM(ww, p.h, T, trimM); j.position.set(x, p.y0 + p.h / 2, -T / 2); wg.add(j); }
      const top = boxM(p.w, 0.08, T, trimM); top.position.set(cu, p.y0 + p.h - 0.04, -T / 2); wg.add(top);
      if (p.kind === "window") {
        const sill = boxM(p.w, 0.08, T, trimM); sill.position.set(cu, p.y0 + 0.04, -T / 2); wg.add(sill);
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), new THREE.MeshStandardMaterial({ color: "#cfeeff", transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.2 }));
        glass.position.set(cu, p.y0 + p.h / 2, -T / 2); wg.add(glass);
        const mu = boxM(0.16, p.h, 0.16, trimM); mu.position.set(cu, p.y0 + p.h / 2, -T / 2); wg.add(mu);
        const mh = boxM(p.w, 0.16, 0.16, trimM); mh.position.set(cu, p.y0 + p.h * 0.55, -T / 2); wg.add(mh);
        const kind = p.outside || "street";
        const bd = new THREE.Mesh(new THREE.PlaneGeometry(p.w * 3.2, p.h * 2.6), new THREE.MeshBasicMaterial({ map: outsideTex("day", kind), toneMapped: false }));
        bd.userData.tex = { day: bd.material.map, night: outsideTex("night", kind), morning: outsideTex("morning", kind) };
        bd.position.set(cu, p.y0 + p.h / 2 + 0.5, -T - 7); wg.add(bd); BACKDROPS.push(bd);
        if (p.curtains) {
          const cm = new THREE.MeshStandardMaterial({ map: cvTex(128, 256, (gg, ww, hh) => { gg.fillStyle = p.curtains; gg.fillRect(0, 0, ww, hh); for (let i = 0; i < 8; i++) { gg.fillStyle = i % 2 ? "rgba(0,0,0,0.10)" : "rgba(255,255,255,0.10)"; gg.fillRect(i * 16, 0, 16, hh); } }), roughness: 0.9 });
          for (const s of [-1, 1]) { const cu2 = boxM(1.3, p.h + 1.6, 0.35, cm, 0.12); cu2.position.set(cu + s * (p.w / 2 + 0.55), p.y0 + p.h / 2 - 0.2, 0.45); wg.add(cu2); }
          const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, p.w + 3.4, 12), new THREE.MeshStandardMaterial({ color: "#8a6a45", metalness: 0.4, roughness: 0.4 })); rod.rotation.z = Math.PI / 2; rod.position.set(cu, p.y0 + p.h + 0.75, 0.45); wg.add(rod);
        }
      }
      if (p.kind === "door") {
        const dm = new THREE.MeshStandardMaterial({ map: panelDoorTex(p.color || "#f4f1ea"), roughness: 0.55 });
        const hinge = new THREE.Group(); hinge.position.set(p.u0 + 0.05, p.y0, -0.05); wg.add(hinge);
        const door = boxM(p.w - 0.1, p.h - 0.06, 0.22, [dm, dm, dm, dm, dm, dm]); door.position.set((p.w - 0.1) / 2, (p.h - 0.06) / 2, 0); door.castShadow = true; hinge.add(door);
        const knobM = new THREE.MeshStandardMaterial({ color: "#d4b25a", metalness: 0.8, roughness: 0.25 });
        for (const zz of [0.2, -0.2]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), knobM); k.position.set(p.w - 0.55, p.h * 0.47, zz); hinge.add(k); }
        hinge.rotation.y = p.open || 0;
      }
    }
  }
  g.userData.solids = parent.userData.solids;
  return g;
}
// framed picture on a wall
export function picture(parent, x, y, z, ry, w, h, draw, frame = "#6b4a2f") {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  const f = boxM(w + 0.3, h + 0.3, 0.16, new THREE.MeshStandardMaterial({ color: frame, roughness: 0.5 })); f.position.z = 0.08; g.add(f);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: cvTex(256, Math.round((256 * h) / w), draw), roughness: 0.8 })); p.position.z = 0.17; g.add(p);
  return g;
}
// ---------------- limb collision ----------------
const _v = new THREE.Vector3();
function limbPoints(limb, len, n) {
  limb.updateMatrixWorld(true); const pts = [];
  for (let i = 1; i <= n; i++) { _v.set(0, -(len * i) / n, 0); pts.push(limb.localToWorld(_v.clone())); }
  return pts;
}
function hits(pts, r, solids) {
  for (const b of solids) for (const p of pts) if (p.x > b.min.x - r && p.x < b.max.x + r && p.y > b.min.y - r && p.y 
< b.max.y + r && p.z > b.min.z - r && p.z < b.max.z + r) return true;
  return false;
}
export function resolveLimbs(ch, solids) {
  if (!solids || !solids.length || !ch.root.visible) return;
  const s = ch.root.scale.x, r = 0.42 * s;
  ch.root.updateMatrixWorld(true);
  // legs (seated under a table): push the whole body back if needed
  const fwd = new THREE.Vector3(Math.sin(ch.root.rotation.y), 0, Math.cos(ch.root.rotation.y));
  for (let k = 0; k < 40; k++) {
    const pts = [...limbPoints(ch.legs[0], 1.9, 6), ...limbPoints(ch.legs[1], 1.9, 6)];
    if (!hits(pts, r, solids)) break;
    ch.root.position.addScaledVector(fwd, -0.05); ch.root.updateMatrixWorld(true);
  }
  for (const arm of ch.arms) {
    const bx = arm.rotation.x, bz = arm.rotation.z, side = arm.position.x > 0 ? 1 : -1;
    if (!hits(limbPoints(arm, 1.95, 7), r, solids)) continue;
    let best = null;
    for (let k = 1; k <= 40 && !best; k++) for (const [dx, dz] of [[-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1], [0, -1]]) {
      arm.rotation.x = bx + dx * k * 0.04; arm.rotation.z = bz + side * dz * k * 0.04;
      if (!hits(limbPoints(arm, 1.95, 7), r, solids)) { best = [arm.rotation.x, arm.rotation.z]; break; }
    }
    if (best) { arm.rotation.x = best[0]; arm.rotation.z = best[1]; } else { arm.rotation.x = bx; arm.rotation.z = bz; }
  }
}
