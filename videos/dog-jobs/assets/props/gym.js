 // Gym props: bleachers with an instanced crowd, scoreboard, banner, ceiling light, dollhouse.
import * as THREE from "three";
import { M, rb, bx, cy, sp, at, tex } from "./lib.js";
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// one small face texture shared by the crowd (2 dot eyes + smile)
const faceT = (() => tex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "#151515"; for (const x of [44, 84]) { g.beginPath(); g.ellipse(x, 54, 7, 10, 0, 0, 7); g.fill(); } g.strokeStyle = "#151515"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.arc(64, 70, 16, 0.25, Math.PI - 0.25); g.stroke(); }))();
// BLEACHERS: rows of steps (len along x, rising towards -z) with an instanced crowd.
// returns group; group.userData.crowd = { mesh parts, setPose(t) } for cheering animation
export function bleachers(len = 40, rows = 7, seed = 3, density = 0.85) {
  const g = new THREE.Group(), R = rnd(seed);
  const stepH = 1.5, stepD = 2.4;
  const wood = M("#c8a06a", { roughness: 0.6 }), riser = M("#2a4fa8", { roughness: 0.6 });
  for (let i = 0; i < rows; i++) {
    const s = rb(len, 0.35, stepD, wood, 0.06); at(s, 0, (i + 1) * stepH, -i * stepD); g.add(s);
    const r = bx(len, stepH, 0.2, riser); at(r, 0, (i + 0.5) * stepH + 0.2, -i * stepD + stepD / 2); g.add(r);
    const fill = bx(len, (i + 1) * stepH, stepD, M("#22408a", { roughness: 0.8 })); at(fill, 0, ((i + 1) * stepH) / 2, -i * stepD - 0.1); fill.castShadow = false; g.add(fill);
  }
  const rail = cy(0.08, 0.08, len, M("#c9ced6", { metalness: 0.8, roughness: 0.3 }), 10); at(rail, 0, stepH + 2.0, stepD / 2 + 0.2, 0, 0, Math.PI / 2); g.add(rail);
  // crowd (instanced): torso, head, 2 arms, hair, face decal
  const people = [];
  for (let i = 0; i < rows; i++) for (let x = -len / 2 + 1.2; x < len / 2 - 1; x += 1.7) if (R() < density) people.push({ x: x + (R() - 0.5) * 0.4, y: (i + 1) * stepH + 0.18, z: -i * stepD - 0.2, c: R(), s: 0.68 + R() * 0.12, ph: R() * 6.28 });
  const N = people.length;
  const torsoI = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 1), M("#ffffff", { roughness: 0.6 }), N);
  const headI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.62, 0.62, 1.2, 20), M("#ffffff", { roughness: 0.5 }), N);
  const faceI = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshStandardMaterial({ map: faceT, transparent: true, roughness: 0.6 }), N);
  const hairI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.68, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M("#ffffff", { roughness: 0.55 }), N);
  const armI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 2, 0.9), M("#ffffff", { roughness: 0.6 }), N * 2);  const shirts = ["#e53935", "#1e88e5", "#43a047", "#fdd835", "#8e24aa", "#fb8c00", "#ffffff", "#ec407a", "#00897b"], skins = ["#f2c8a0", "#d9a57c", "#8a5a3c", "#f6d5b5", "#b97a50"], hairs = ["#2b1a10", "#5b3421", "#111111", "#e0b04a", "#9a9aa2", "#8a3a1a"];
  const col = new THREE.Color();
  people.forEach((p, k) => { const r2 = rnd(((seed * 7919 + k * 104729) ^ 0x5bd1e995) >>> 0); r2(); r2(); r2(); torsoI.setColorAt(k, col.set(shirts[Math.floor(r2() * shirts.length)])); const sk = skins[Math.floor(r2() * skins.lengt
h)]; headI.setColorAt(k, col.set(sk)); armI.setColorAt(2 * k, col.set(sk)); armI.setColorAt(2 * k + 1, col.set(sk)); hairI.setColorAt(k, col.set(hairs[Math.floor(r2() * hairs.length)])); faceI.setColorAt(k, col.set("#ffffff")); });
  for (const m of [torsoI, headI, hairI, armI]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
  g.add(faceI);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3();
  function setPose(t, cheer = 0.6) {
    people.forEach((p, k) => {
      const jump = Math.max(0, Math.sin(t * 9 + p.ph)) * 0.35 * cheer, s = p.s;
      S.set(s, s, s);
      P.set(p.x, p.y + 1.0 * s + jump, p.z); q.identity(); mtx.compose(P, q, S); torsoI.setMatrixAt(k, mtx);
      P.set(p.x, p.y + 2.65 * s + jump, p.z); mtx.compose(P, q, S); headI.setMatrixAt(k, mtx);
      P.set(p.x, p.y + 3.12 * s + jump, p.z); mtx.compose(P, q, S); hairI.setMatrixAt(k, mtx);
      P.set(p.x, p.y + 2.62 * s + jump, p.z + 0.625 * s); mtx.compose(P, q, S); faceI.setMatrixAt(k, mtx);
      for (const side of [-1, 1]) { const raw = Math.sin(t * 5 + p.ph + side * 0.4) * 9; const up = cheer > 0.2 ? Math.min(1, Math.max(0, raw)) : 0; e.set(0, 0, side * (0.06 + up * 2.95)); q.setFromEuler(e); const off = new THREE.Vector3(0, -0.95 * s, 0).applyQuaternion(q); P.set(p.x + side * 1.45 * s + off.x, p.y + 1.95 * s + jump + off.y, p.z); mtx.compose(P, q, S); armI.setMatrixAt(2 * k + (side > 0 ? 1 : 0), mtx); }
    });
    for (const m of [torsoI, headI, hairI, faceI, armI]) m.instanceMatrix.needsUpdate = true;
  }
  setPose(0, 0.3);
  g.userData.setPose = setPose;
  return g;
}
// SCOREBOARD (hanging, ~8 wide): call g.userData.set(home, guest, quarter, time)
export function scoreboard() {
  const g = new THREE.Group();
  const frame = rb(9, 4.6, 1.2, M("#1a1d24", { roughness: 0.4 }), 0.15); g.add(frame);
  const cnv = document.createElement("canvas"); cnv.width = 900; cnv.height = 460; const ctx = cnv.getContext("2d");  const t = new THREE.CanvasTexture(cnv); t.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 4.2), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); face.position.z = 0.61; g.add(face);
  const back = face.clone(); back.rotation.y = Math.PI; back.position.z = -0.61; g.add(back);
  for (const x of [-3, 3]) { const cab = cy(0.04, 0.04, 6, M("#444"), 6); at(cab, x, 5, 0); g.add(cab); }
  let last = "";
  g.userData.set = (home, guest, q = 4, clock = "0:01") => {
    const k = `${home}|${guest}|${q}|${clock}`; if (k === last) return; last = k;
    ctx.fillStyle = "#0b0d12"; ctx.fillRect(0, 0, 900, 460);
    ctx.font = "bold 46px sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#ffffff"; ctx.fillText("HOME", 190, 70); ctx.fillText("GUEST", 710, 70);
    ctx.font = "bold 190px monospace"; ctx.fillStyle = "#ff3b30"; ctx.fillText(String(home).padStart(2, "0"), 190, 260); ctx.fillStyle = "#ffb020"; ctx.fillText(String(guest).padStart(2, "0"), 710, 260);
    ctx.font = "bold 50px sans-serif"; ctx.fillStyle = "#ffffff"; ctx.fillText("QTR " + q, 450, 120);
    ctx.font = "bold 110px monospace"; ctx.fillStyle = "#33ff77"; ctx.fillText(clock, 450, 400);
    t.needsUpdate = true;
  };
  g.userData.set(0, 0, 1, "8:00");
  return g;
}
// BANNER (pennant on the wall)
export function banner(text = "CHAMPIONS", col = "#d62d20", w = 6, h = 3) {
  const t = tex(512, 256, (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); c.fillStyle = "#ffffff"; c.font = "bold 64px sans-serif"; c.textAlign = "center"; c.fillText(text, W / 2, H / 2 + 22); c.fillStyle = "#ffd24a"; c.fillRect(0, 0, W, 16); c.fillRect(0, H - 16, W, 16); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M("#ffffff", { map: t, roughness: 0.9, side: THREE.DoubleSide }));
  const g = new THREE.Group(); g.add(m); const rod = cy(0.06, 0.06, w + 0.4, M("#c9a86a", { metalness: 0.6 }), 8); at(rod, 0, h / 2 + 0.05, 0.02, 0, 0, Math.PI / 2); g.add(rod); return g;
}
// GYM CEILING LIGHT (emissive panel + housing)
export function gymLight() {
  const g = new THREE.Group();
  const h = rb(3, 0.4, 1.6, M("#3a3f47", { metalness: 0.4, roughness: 0.4 }), 0.08); g.add(h);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.3), M("#ffffff", { emissive: "#fff8e6", emissiveIntensity: 1.6 })); p.rotation.x = Math.PI / 2; p.position.y = -0.21; g.add(p);
  return g;
}
// DOLLHOUSE (open front, 3 floors x 2 rooms, ~12 wide x 14 tall x 5 deep) â€” tiny people live inside
export function dollhouse() {
  const g = new THREE.Group(), R = rnd(9);
  const wood = M("#f4e6d0", { roughness: 0.6 }), roofM = M("#e86a8a", { roughness: 0.5 }), trim = M("#ffffff", { roughness: 0.4 });
  const W = 12, D = 5, FH = 3.8;
  const back = rb(W, FH * 3, 0.3, wood, 0.05); at(back, 0, (FH * 3) / 2 + 0.3, -D / 2); g.add(back);
  for (const x of [-W / 2, W / 2]) { const s = rb(0.3, FH * 3, D, wood, 0.05); at(s, x, (FH * 3) / 2 + 0.3, 0); g.add(s); }
  const wallpapers = ["#ffd9e8", "#d6f0ff", "#fff3c4", "#e2f7d9", "#efe1ff", "#ffe3cf"];
  const floors = ["#c08a52", "#b07a45", "#d0a070"];
  for (let f = 0; f <= 3; f++) { const fl = rb(W, 0.3, D, M(f === 0 ? "#b98a5a" : floors[f % 3], { roughness: 0.5 }), 0.04); at(fl, 0, 0.15 + f * FH, 0); g.add(fl); }
  const mid = rb(0.25, FH * 3, D - 0.2, wood, 0.03); at(mid, 0, (FH * 3) / 2 + 0.3, 0); g.add(mid);
  g.userData.rooms = [];
  for (let f = 0; f < 3; f++) for (const s of [-1, 1]) {
    const k = f * 2 + (s > 0 ? 1 : 0);
    const wp = new THREE.Mesh(new THREE.PlaneGeometry(W / 2 - 0.4, FH - 0.3), M(wallpapers[k], { roughness: 0.9 })); at(wp, s * (W / 4), 0.3 + f * FH + FH / 2, -D / 2 + 0.17); g.add(wp);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.2), M("#9fd3f5", { roughness: 0.1, emissive: "#9fd3f5", emissiveIntensity: 0.15 })); at(win, s * (W / 4), 0.3 + f * FH + FH * 0.6, -D / 2 + 0.18); g.add(win);
    const wf = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.85, 4, 1), trim); at(wf, s * (W / 4), 0.3 + f * FH + FH * 0.6, -D / 2 + 0.19, 0, 0, Math.PI / 4); wf.scale.set(1.05, 0.9, 1); g.add(wf);
    // mini furniture
    const by = 0.3 + f * FH;
    if (k === 0) { const sofa = rb(2.4, 0.9, 1.0, M("#4f6fae"), 0.2); at(sofa, s * 3.6, by + 0.45, -1.3); g.add(sof
a); const tv = rb(1.4, 0.9, 0.15, M("#111"), 0.04); at(tv, s * 1.6, by + 1.4, -2.2); g.add(tv); }
    if (k === 1) { const tbl = cy(0.8, 0.8, 0.12, M("#c08a52"), 20); at(tbl, s * 3, by + 1.0, -0.6); g.add(tbl); const leg = cy(0.08, 0.08, 1.0, M("#8a5a30"), 8); at(leg, s * 3, by + 0.5, -0.6); g.add(leg); }
    if (k === 2 || k === 3) { const bed = rb(2.4, 0.6, 1.3, M(k === 2 ? "#ff8fbf" : "#8fd3ff"), 0.15); at(bed, s * 3.2, by + 0.3, -1.4); g.add(bed); const pil = rb(0.7, 0.25, 1.0, M("#ffffff"), 0.1); at(pil, s * 4.2, by + 0.7, -1.4); g.add(pil); }
    if (k === 4) { const hoopB = rb(1.2, 0.8, 0.08, M("#ffffff"), 0.03); at(hoopB, s * 3, by + 2.6, -2.25); g.add(hoopB); const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 6, 20), M("#e8401c")); at(r, s * 3, by + 2.25, -1.95, Math.PI / 2); g.add(r); }
    if (k === 5) { const shelf = rb(2.0, 2.2, 0.6, M("#c08a52"), 0.05); at(shelf, s * 3.6, by + 1.1, -2.0); g.add(shelf); }
    const lampG = sp(0.18, M("#fff4c8", { emissive: "#ffe39a", emissiveIntensity: 0.8 }), 10, 8); at(lampG, s * (W / 4), by + FH - 0.45, -0.3); g.add(lampG);
    g.userData.rooms.push(new THREE.Vector3(s * (W / 4), by, 0.3));
  }
  // roof
  const tri = new THREE.Shape(); tri.moveTo(-W / 2 - 0.6, 0); tri.lineTo(0, 3.6); tri.lineTo(W / 2 + 0.6, 0); tri.lineTo(-W / 2 - 0.6, 0);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: D + 0.8, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2 }), roofM); roof.position.set(0, FH * 3 + 0.3, -D / 2 - 0.4); roof.castShadow = true; g.add(roof);
  const attic = new THREE.Mesh(new THREE.ShapeGeometry((() => { const s = new THREE.Shape(); s.moveTo(-W / 2, 0); s.lineTo(0, 3.2); s.lineTo(W / 2, 0); s.lineTo(-W / 2, 0); return s; })()), M("#ffd9e8")); attic.position.set(0, FH * 3 + 0.31, -D / 2 + 0.2); g.add(attic);
  const heart = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), M("#ff4f9a", { roughness: 0.4 })); at(heart, 0, FH * 3 + 1.4, -D / 2 + 0.22); g.add(heart);
  for (const x of [-W / 2, W / 2]) for (let f = 0; f <= 3; f++) { const tt = bx(0.4, 0.4, 0.4, trim); at(tt, x, 0.3 + f * FH, D / 2 - 0.2); g.add(tt); }
  const base = rb(W + 1.2, 0.5, D + 1.2, M("#ffffff", { roughness: 0.4 }), 0.1); at(base, 0, -0.1, 0); g.add(base);
  return g;
}
