// Sets for TINY HUSS â€” each set is a group at its own x offset, built only from checked props.
import * as THREE from "three";
import { M, rb, bx, cy, sp, at, tex } from "./props/lib.js";
import * as L from "./props/lib.js";
import * as T from "./props/town.js";
import * as G from "./props/gym.js";
import * as GM from "./props/gma.js";
import { loadModels, model, room, picture, planks, tiles, paint, topAt } from "./world.js";
export const X = { town: 0, court: 200, kitchen: 300, gym: 400, bed: 500, yard: 600 };
export const SETS = {}, REF = {};
function addSet(scene, name) { const g = new THREE.Group(); g.position.x = X[name]; scene.add(g); g.updateMatrixWorld(true); g.userData = { x: X[name], solids: [], lamps: [], name }; SETS[name] = g; return g; }
function lamp(S, x, y, z, color, power, dist, modes) { const l = new THREE.PointLight(color, 0, dist, 1.5); l.position.set(x, y, z); S.add(l); S.userData.lamps.push({ l, power, modes }); return l; }
function sky(top, bottom) { return new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, map: tex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(0.55, bottom); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) })); }
function clouds(S, n, seed) { let s = seed; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); const m = M("#ffffff", { roughness: 1, emissive: "#ffffff", emissiveIntensity: 0.25 }); for (let i = 0; i < n; i++) { const c = new THREE.Group(); for (let k = 0; k < 5; k++) { const b = sp(3 + r() * 2.5, m, 16, 12); b.position.set(k * 3.2 - 6, r() * 1.5, r() * 2); b.scale.y = 0.65; b.castShadow = false; c.add(b); } c.position.set(-150 + r() * 300, 60 + r() * 25, -120 - r() * 80); c.userData.isCloud = true; S.add(c); } }
function grass(S, w, d, z = 0) { const t = tex(256, 256, (g, W, H) => { g.fillStyle = "#6bbf4a"; g.fillRect(0, 0, W, H); let s = 2; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 1800; i++) { g.fillStyle = r() > 0.5 ? "#5fb240" : "#79cd58"; g.fillRect(r() * W, r() * H, 3, 6); } }, [w / 8, d / 8]); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M("#fff", { map: t, roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.z = z; m.receiveShadow = true; S.add(m); }
export async function buildSets(scene) {
  await loadModels(["kitchenCabinet", "kitchenSink", "kitchenStove", "kitchenFridge", "kitchenCabinetUpper", "hoodModern", "kitchenMicrowave", "kitchenCoffeeMachine", "toaster", "tableCloth", "chairCushion", "pottedPlant", "rugRectangle", "rugRound", "bedSingle", "sideTableDrawers", "lampSquareTable", "bookcaseOpen", "bear", "plantSmall1", "desk", "chairDesk", "trashcan"]);
  // ===== TOWN: road along x, houses both sides =====
  {
    const S = addSet(scene, "town");
    S.add(sky("#4a9be8", "#cfeaff")); clouds(S, 10, 4); grass(S, 420, 260);
    const rd = T.road(240); S.add(rd);
    const V = [0, 1, 2, 3, 4];
    for (let i = 0; i < 12; i++) { const h = T.house(V[i % 5], false); at(h, -88 + i * 16, 0, -18); S.add(h); REF["houseN" + i] = h; }
    for (let i = 0; i < 12; i++) { const h = T.house(V[(i + 2) % 5], false); at(h, -80 + i * 16, 0, 18, 0, Math.PI); S.add(h); }
    for (let i = 0; i < 12; i++) { const t = T.tree(i + 2); at(t, -82 + i * 16, 0, -9.5); S.add(t); const t2 = T.tree(i + 30); at(t2, -74 + i * 16, 0, 9.5); S.add(t2); }
    for (let i = 0; i < 10; i++) { const l = T.streetLamp(false); at(l, -76 + i * 16, 0, -4.9); S.add(l); const l2 = T.streetLamp(false); at(l2, -68 + i * 16, 0, 4.9, 0, Math.PI); S.add(l2); }
    for (let i = 0; i < 12; i++) { const m = T.mailbox(["#2b6cb0", "#c0392b", "#444", "#2f7a4a"][i % 4]); at(m, -84 + i * 16, 0, -7.6); S.add(m); }
    for (let i = 0; i < 12; i++) { const f = T.fence(9, "#ffffff"); at(f, -92 + i * 16, 0, -10.6); S.add(f); }
    const c1 = T.car("#e8473a"); at(c1, 14, 0, 2.2); S.add(c1); const c2 = T.car("#3b82f6"); at(c2, -50, 0, -2.2, 0, Math.PI); S.add(c2); const c3 = T.car("#f5c542"); at(c3, 46, 0, 2.2); S.add(c3);
    // height chart painted on house N5 side for the "one inch shorter" gag (wall x)
    const chart = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 6), M("#fff", { map: tex(128, 480, (g, w, h) => { g.fillStyle = "#fffdf4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#333"; g.fillStyle = "#333"; g.font = "bold 22px sans-serif"; for (let i = 0; i <= 24; i++) { const y = h - (i / 24) * h; g.lineWidth = i % 4 ? 2 : 4; g.beginPath(); g.moveTo(i % 4 ? 70 : 50, y); g.lineTo(w, y); g.stroke(); if (i % 4 === 0 && i) g.fillText(String(i / 4) + "'", 6, y + 8); } }), roughness: 0.8 }));
    at(chart, -24.5, 3.6, -7.55); S.add(chart); const board = rb(1.9, 6.4, 0.18, M("#8a5a30", { roughness: 0.7 }), 0.05); at(board, -24.5, 3.6, -7.7); S.add(board); const stake = rb(0.3, 1.2, 0.3, M("#6b4a2f"), 0.05); at(stake, -24.5, 0.4, -7.75); S.add(stake); REF.chartPos = new THREE.Vector3(-23.3, 0, -7.0);
  }
  // ===== OUTDOOR COURT =====
  {
    const S = addSet(scene, "court");
    S.add(sky("#4a9be8", "#cfeaff")); clouds(S, 8, 9); grass(S, 300, 300);
    const c = L.court(30, 50, false); S.add(c);
    const h1 = L.hoop(); at(h1, 0, 0, -21.5); S.add(h1); REF.courtRim = new THREE.Vector3(0, 10, -21);
    const h2 = L.hoop(); at(h2, 0, 0, 21.5, 0, Math.PI); S.add(h2);
    for (const x of [-16, 16]) { const f = new THREE.Group(); for (let z = -26; z <= 26; z += 2) { const p = cy(0.08, 0.08, 7, M("#4a5560", { metalness: 0.6 }), 8); at(p, x, 3.5, z); f.add(p); } const mesh = new THREE.Mesh(new THREE.PlaneGeometry(52, 7), M("#7d8893", { transparent: true, opacity: 0.35, side: THREE.DoubleSide, roughness: 0.6 })); at(mesh, x, 3.5, 0, 0, Math.PI / 2); f.add(mesh); S.add(f); }
    const b = L.bench(8, "#2b59c3"); at(b, -13.5, 0, 6, 0, Math.PI / 2); S.add(b);
    for (let i = 0; i < 5; i++) { const h = T.house(i, false); at(h, -40 + i * 18, 0, -46); S.add(h); }
    for (let i = 0; i < 8; i++) { const t = T.tree(i + 50); at(t, -30 + i * 9, 0, -33 + (i % 2) * 3); S.add(t); }
    for (let i = 0; i < 6; i++) { const t = T.tree(i + 70); at(t, i % 2 ? 24 : -24, 0, -18 + i * 8); S.add(t); }
    const lp = T.streetLamp(false); at(lp, 15, 0, -10); S.add(lp);
    // night dressing (shown only in "night" mode): dark sky, moon, lit lamps on the 4 corners
    const skyD = S.children[0]; const skyN = sky("#070b24", "#1d2a5c"); skyN.visible = false; S.add(skyN);
    const mn = GM.moon(); at(mn, -60, 70, -160); mn.visible = false; S.add(mn);
    const nl = []; for (const [x, z, r] of [[-17, -24, Math.PI / 4], [17, -24, -Math.PI / 4], [-17, 24, (3 * Math.PI) / 4], [17, 24, -(3 * Math.PI) / 4]]) { const l = T.streetLamp(true); at(l, x, 0, z, 0, r); l.visible = false; S.add(l); nl.push(l); lamp(S, x * 0.9, 8, z * 0.9, "#ffe2a8", 260, 60, ["night"]); }
    S.userData.night = (on) => { skyD.visible = !on; skyN.visible = on; mn.visible = on; for (const l of nl) l.visible = on; S.children.forEach((o) => { if (o.userData.isCloud) o.visible = !on; }); };
  }
  // ===== KITCHEN (Kenney + room) =====
  {
    const S = addSet(scene, "kitchen");
    room(S, { cx: 0, cz: 0, w: 30, d: 24, h: 12, floor: new THREE.MeshStandardMaterial({ map: planks("#c08a52", "#a8743f", [5, 4]), roughness: 0.45 }), wall: new THREE.MeshStandardMaterial({ map: paint("#fdf0dc", [1, 1], "stripes"), roughness: 0.85 }), low: new THREE.MeshStandardMaterial({ map: paint("#ffffff", [1, 1]), roughness: 0.7 }), lowH: 3.4, trim: "#ffffff",
      openings: [{ wall: "N", at: -4.66, w: 5.2, h: 4.2, y0: 5.0, kind: "window" }, { wall: "E", at: -4, w: 5, h: 5, y0: 3.4, kind: "window", curtains: "#ffd6a5" }, { wall: "W", at: 6, w: 3.8, h: 8, kind: "door" }] });
    const kz = -12 + 1.96;
    model(S, "kitchenFridge", { s: 8.7, x: -12.2, z: -12 + 1.3, solid: true });
    model(S, "kitchenCabinet", { s: 8.7, x: -8.4, z: kz, solid: true }); model(S, "kitchenSink", { s: 8.7, x: -4.66, z: kz, solid: true }); model(S, "kitchenStove", { s: 8.7, x: -0.92, z: kz, solid: true }); model(S, "kitchenCabinet", { s: 8.7, x: 2.82, z: kz, solid: true });
    model(S, "kitchenCabinetUpper", { s: 8.7, x: -8.4, y: 7.2, z: -12 + 0.96 }); model(S, "kitchenCabinetUpper", { s: 8.7, x: 2.82, y: 7.2, z: -12 + 0.96 }); model(S, "hoodModern", { s: 8.7, x: -0.92, y: 6.9, z: -12 + 1.25 });
    model(S, "kitchenMicrowave", { s: 8.7, x: -8.4, y: 3.92, z: kz - 0.2 }); model(S, "kitchenCoffeeMachine", { s: 8.7, x: 3.3, y: 3.92, z: kz - 0.4 }); model(S, "toaster", { s: 8.7, x: 1.4, y: 3.92, z: kz });
    const bs = new THREE.Mesh(new THREE.PlaneGeometry(18.6, 3.2), new THREE.MeshStandardMaterial({ map: tiles("#e7f1f4", null, 6, "#c3cfd5", [6, 1]), roughness: 0.3 })); bs.position.set(-4.7, 5.5, -11.98); S.add(bs);
    model(S, "tableCloth", { w: 8.6, x: 2, z: 2, solid: true, colors: { carpet: "#ffffff" } });
    for (const [x, z, r] of [[2, -1.7, 0], [2, 5.7, Math.PI], [-3.6, 2, Math.PI / 2], [7.6, 2, -Math.PI / 2]]) model(S, "chairCushion", { h: 4.8, sx: 1.35, sz: 1.35, x, z, ry: r });
    model(S, "rugRound", { w: 7, x: -6, z: 5, colors: { carpet: "#9fc5e8", carpetDarker: "#7fb0dd" } });
    model(S, "pottedPlant", { h: 5.5, x: 13.3, z: -9.8 }); model(S, "pottedPlant", { h: 5.5, x: -13.2, z: 10.5 });
    const bowl = cy(0.9, 0.6, 0.6, M("#d6573a"), 20); at(bowl, -9.5, 0.3, 4.5); S.add(bowl); const food = cy(0.75, 0.75, 0.1, M("#8a5a30"), 20); at(food, -9.5, 0.56, 4.5); S.add(food);
    const name = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.4), M("#fff", { map: tex(256, 72, (g, w, h) => { g.fillStyle = "#d6573a"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 48px sans-serif"; g.textAlign = "center"; g.fillText("BUDDY", w / 2, 54); }) })); at(name, -9.5, 0.35, 5.42); S.add(name);
    picture(S, -14.6, 6.5, -4, Math.PI / 2, 3.2, 2.4, (g, w, h) => { g.fillStyle = "#87c4ff"; g.fillRect(0, 0, w, h); g.fillStyle = "#e0701f"; g.beginPath(); g.arc(w / 2, h / 2 + 10, 50, 0, 7); g.fill(); g.strokeStyle = "#1c1410"; g.lineWidth = 5; g.beginPath(); g.arc(w / 2, h / 2 + 10, 50, 0, 7); g.moveTo(w / 2 - 50, h / 2 + 10); g.lineTo(w / 2 + 50, h / 2 + 10); g.stroke(); });
    const ceil = cy(1.0, 1.1, 0.3, M("#ffffff", { emissive: "#fff6e0", emissiveIntensity: 1.0 }), 32); at(ceil, 0, 11.85, 0); S.add(ceil);
  }
  // ===== GYM =====
  {
    const S = addSet(scene, "gym");
    const W = 76, D = 76, H = 30;
    room(S, { cx: 0, cz: 0, w: W, d: D, h: H, floor: new THREE.MeshStandardMaterial({ color: "#8a6a45", roughness: 0.6 }), wall: new THREE.MeshStandardMaterial({ map: paint("#d9dee8", [1, 1]), roughness: 0.85 }), low: new THREE.MeshStandardMaterial({ map: paint("#2a4fa8", [1, 1]), roughness: 0.8 }), lowH: 8, ceil: "#e9edf3", trim: "#ffffff" });
    const c = L.court(30, 52, true); S.add(c);
    const h1 = L.hoop({ rimY: 10 }); at(h1, 0, 0, -24); S.add(h1); REF.gymRim = new THREE.Vector3(0, 10, -23.5);
    const h2 = L.hoop({ rimY: 10 }); at(h2, 0, 0, 24, 0, Math.PI); S.add(h2);
    const bN = G.bleachers(56, 6, 3, 0.9); at(bN, 0, 0, -0, 0, 0); bN.position.set(-20.5, 0, 0); bN.rotation.y = Math.PI / 2; S.add(bN); REF.crowdW = bN;
    const bS = G.bleachers(56, 6, 7, 0.9); bS.position.set(20.5, 0, 0); bS.rotation.y = -Math.PI / 2; S.add(bS); REF.crowdE = bS;
    const sb = G.scoreboard(); at(sb, 0, 22, 0); S.add(sb); REF.scoreboard = sb;
    const sb2 = sb.clone(); // second face is part of the same board (two sided)
    const benchH = L.bench(10, "#2b59c3"); at(benchH, -14.2, 0, 8, 0, Math.PI / 2); S.add(benchH); REF.benchHome = benchH; S.userData.solids.push(new THREE.Box3().setFromObject(benchH));
    const benchA = L.bench(10, "#d62d20"); at(benchA, -14.2, 0, -8, 0, Math.PI / 2); S.add(benchA);
    for (const [x, z, t, col] of [[-37.6, -20, "CHAMPIONS", "#d62d20"], [-37.6, 0, "HUSS CITY", "#2a3f9e"], [-37.6, 20, "GO HUSS!", "#f5a623"], [37.6, -20, "2026", "#2a3f9e"], [37.6, 0, "FINALS", "#d62d20"], [37.6, 20, "STATE", "#2f7a4a"]]) { const bnr = G.banner(t, col, 7, 3.4); at(bnr, x, 21, z, 0, x < 0 ? Math.PI / 2 : -Math.PI / 2); S.add(bnr); 
}
    for (const x of [-12, 0, 12]) for (const z of [-24, -8, 8, 24]) { const gl = G.gymLight(); at(gl, x, H - 0.4, z); S.add(gl); }
    for (const z of [-24, 0, 24]) lamp(S, 0, H - 3, z, "#fff6e6", 520, 90, ["day", "night", "morning"]);
    const clk = GM.wallClock(); clk.scale.setScalar(2.4); at(clk, 14, 19, -37.65); S.add(clk); REF.gymClock = clk;
    const rc = GM.rockingChair(); at(rc, -12.6, 0, 14.5, 0, Math.PI / 2); S.add(rc); REF.rocker = rc;
  }
  // ===== BEDROOM with dollhouse =====
  {
    const S = addSet(scene, "bed");
    room(S, { cx: 0, cz: 0, w: 26, d: 22, h: 12, floor: new THREE.MeshStandardMaterial({ map: planks("#d9b892", "#c9a47a", [5, 4]), roughness: 0.5 }), wall: new THREE.MeshStandardMaterial({ map: paint("#cfe6ff", [1, 1], "stars"), roughness: 0.85 }), low: new THREE.MeshStandardMaterial({ map: paint("#ffffff", [1, 1]), roughness: 0.7 }), lowH: 3.4, trim: "#ffffff",
      openings: [{ wall: "N", at: 6, w: 5, h: 4.4, y0: 4, kind: "window", curtains: "#ffd166" }, { wall: "W", at: 5, w: 3.8, h: 8, kind: "door" }] });
    const bclk = GM.wallClock(); bclk.scale.setScalar(0.9); at(bclk, 11.2, 8.2, -10.65); S.add(bclk); REF.bedClock = bclk;
    model(S, "sideTableDrawers", { h: 2.6, x: 4.6, z: -8.6 }); model(S, "lampSquareTable", { h: 2.2, x: 4.6, y: 2.6, z: -8.6 });
    const blk = rb(5.0, 0.6, 5.6, M("#ffffff", { map: tex(128, 128, (g, w, h) => { g.fillStyle = "#c77dff"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,0.35)"; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.fillRect(i * 32 + 4, j * 32 + 4, 24, 24); }), roughness: 0.8 }), 0.25); blk.visible = false; S.add(blk); REF.blanket = blk;
    REF.bed = model(S, "bedSingle", { w: 5.8, sy: 1.6, x: 9.5, z: -5.5, ry: 0, colors: { carpet: "#8ecae6", carpetWhite: "#ffffff" } });
    model(S, "rugRound", { w: 9, x: -1, z: 1, colors: { carpet: "#f6c26b", carpetDarker: "#eab052" } });
    model(S, "bookcaseOpen", { h: 7.2, x: -12, z: -6, ry: Math.PI / 2 });
    model(S, "bear", { h: 2.2, x: -10.5, z: 4, ry: 0.7 });
    const ball = L.basketball(); at(ball, 4, 0, 4); S.add(ball);
    picture(S, 12.95, 6.5, 5, -Math.PI / 2, 3, 4, (g, w, h) => { g.fillStyle = "#2a3f9e"; g.fillRect(0, 0, w, h); g.fillStyle = "#f5c542"; g.font = "900 70px Georgia, serif"; g.textAlign = "center"; g.fillText("HUSS", w / 2, h / 2 + 24); }); // grandson's photo
    const ceil = cy(1.0, 1.1, 0.3, M("#ffffff", { emissive: "#fff6e0", emissiveIntensity: 1.0 }), 32); at(ceil, 0, 11.85, 0); S.add(ceil);
  }
  // ===== GRANDMA'S YARD: house, driveway hoop, mailbox at the curb, road =====
  {
    const S = addSet(scene, "yard");
    S.add(sky("#4a9be8", "#cfeaff")); clouds(S, 8, 21); grass(S, 300, 220);
    const rd = T.road(160); rd.position.z = 8; S.add(rd);
    const h = T.house(3, false); at(h, 0, 0, -14); S.add(h); REF.gHouse = h;
    for (const [x, v] of [[-22, 1], [22, 4], [-44, 2], [44, 0]]) { const o = T.house(v, false); at(o, x, 0, -14); S.add(o); }
    for (const [x, v] of [[-30, 2], [-8, 0], [14, 1], [36, 3]]) { const o = T.house(v, false); at(o, x, 0, 30, 0, Math.PI); S.add(o); }
    const dw = new THREE.Mesh(new THREE.PlaneGeometry(6, 14.5), M("#c9c6bd", { roughness: 0.9 })); dw.rotation.x = -Math.PI / 2; at(dw, 10, 0.03, -6.75, -Math.PI / 2); dw.receiveShadow = true; S.add(dw);
    const hp = L.hoop(); at(hp, 10, 0, -9.5); S.add(hp); REF.yardRim = new THREE.Vector3(10, 10, -9.0);
    const mb = T.mailbox("#c0392b"); at(mb, 8.1, 0, 0.0, 0, Math.PI / 2); S.add(mb); REF.mailbox = mb;
    for (const x of [-11, 17]) { const f = T.fence(9, "#ffffff"); at(f, x, 0, -1.2); S.add(f); }
    for (const [x, z, sd] of [[-16, -4, 3], [-27, -3, 5], [27, -4, 7], [-36, -6, 9], [38, -5, 11]]) { const t = T.tree(sd); at(t, x, 0, z); S.add(t); }
    for (const x of [-20, 20]) { const l = T.streetLamp(false); at(l, x, 0, 3.4); S.add(l); }
    const car = T.car("#3b82f6"); at(car, -18, 0, 10.2, 0, Math.PI); S.add(car);
  }
}
// lighting per set/mode â€” crisp, never blown (exposure <= 1.0)
export function lightRig(renderer, scene, hemi, key, setName, mode) {
  const S = SETS[setName], x = S.userData.x;
  for (const k in SETS) for (const L2 of SETS[k].userData.lamps) L2.l.intensity = k === setName && L2.modes.includes(mode) ? L2.power : 0;
  const outdoor = setName === "town" || setName === "court" || setName === "yard";
  if (SETS.court.userData.night) SETS.court.userData.night(setName === "court" && mode === "night");
  renderer.toneMappingExposure = 0.95;
  if (outdoor) {
    scene.background = new THREE.Color("#9fd4ff");
    if (mode === "night") { scene.background = new THREE.Color("#0b1233"); hemi.color.set("#8fa4e8"); hemi.groundColor.set("#3a4060"); hemi.intensity = 0.95; key.color.set("#c4d2ff"); key.intensity = 1.1; key.position.set(x - 30, 50, -40); }
    else if (mode === "morning") { hemi.color.set("#ffe8cc"); hemi.groundColor.set("#7a8a5a"); hemi.intensity = 1.05; key.color.set("#ffd9a8"); key.intensity = 2.0; key.position.set(x - 40, 30, 40); }
    else { hemi.color.set("#e6f2ff"); hemi.groundColor.set("#7aa860"); hemi.intensity = 1.0; key.color.set("#fff4e2"); key.intensity = 2.2; key.position.set(x + 30, 50, 40); }
    key.target.position.set(x, 0, 0); scene.environmentIntensity = 0.35;
  } else {
    scene.background = new THREE.Color("#000");
    hemi.color.set("#fff8ee"); hemi.groundColor.set("#9a8670"); hemi.intensity = setName === "gym" ? 0.85 : 1.1; key.color.set("#fff2dc"); key.intensity = setName === "gym" ? 1.1 : 1.6;
    key.position.set(x + 10, 34, 24); key.target.position.set(x, 0, -2); scene.environmentIntensity = 0.32;
  }
}
