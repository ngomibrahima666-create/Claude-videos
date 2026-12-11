 // Sets for TINY HUSS â€” each set is a group at its own x offset, built only from checked props.
import * as THREE from "three";
import { M, rb, bx, cy, sp, at, tex } from "./props/lib.js";
import * as L from "./props/lib.js";
import * as T from "./props/town.js";
import * as G from "./props/gym.js";
import * as D from "./props/dogs.js";
import { outsideTex } from "./world.js";
import { loadModels, model, room, picture, planks, tiles, paint, topAt } from "./world.js";
export const X = { town: 0, court: 200, kitchen: 300, gym: 400, bed: 500, school: 600, bakery: 700, yard: 800 };
export const SETS = {}, REF = {};
function addSet(scene, name) { const g = new THREE.Group(); g.position.x = X[name]; scene.add(g); g.updateMatrixWorld(true); g.userData = { x: X[name], solids: [], lamps: [], name }; SETS[name] = g; return g; }
function lamp(S, x, y, z, color, power, dist, modes) { const l = new THREE.PointLight(color, 0, dist, 1.5); l.position.set(x, y, z); S.add(l); S.userData.lamps.push({ l, power, modes }); return l; }
function sky(top, bottom) { return new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, map: tex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(0.55, bottom); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) })); }
function clouds(S, n, seed) { let s = seed; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); const m = M("#ffffff", { roughness: 1, emissive: "#ffffff", emissiveIntensity: 0.25 }); for (let i = 0; i < n; i++) { const c = new THREE.Group(); for (let k = 0; k < 5; k++) { const b = sp(3 + r() * 2.5, m, 16, 12); b.position.set(k * 3.2 - 6, r() * 1.5, r() * 2); b.scale.y = 0.65; b.castShadow = false; c.add(b); } c.position.set(-150 + r() * 300, 60 + r() * 25, -120 - r() * 80); S.add(c); } }
function grass(S, w, d, z = 0) { const t = tex(256, 256, (g, W, H) => { g.fillStyle = "#6bbf4a"; g.fillRect(0, 0, W, H); let s = 2; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 1800; i++)
{ g.fillStyle = r() > 0.5 ? "#5fb240" : "#79cd58"; g.fillRect(r() * W, r() * H, 3, 6); } }, [w / 8, d / 8]); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M("#fff", { map: t, roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.z = z; m.receiveShadow = true; S.add(m); }
export async function buildSets(scene) {
  await loadModels(["kitchenCabinet", "kitchenSink", "kitchenStove", "kitchenFridge", "kitchenCabinetUpper", "hoodModern", "kitchenMicrowave", "kitchenCoffeeMachine", "toaster", "tableCloth", "chairCushion", "pottedPlant", "rugRectangle", "rugRound", "bedSingle", "sideTableDrawers", "lampSquareTable", "bookcaseOpen", "bear", "plantSmall1", "desk", "chairDesk", "trashcan", "chair", "kitchenStoveElectric", "books", "lampRoundFloor"]);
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
    const chart = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 6), M("#fff", { map: tex(128, 480, (g, w, h) => { g.fillStyle = "#fffdf4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#333"; g.fillStyle = "#333"; g.font = "bold 22px sans-serif"; for (let i = 0; i <= 24; i++) { const y = h - (i / 24) * h; g.lineWidth = i % 4 ? 2 : 4; g.beginPath(); g.moveTo(i % 4 ? 70 : 50, y); g.lineTo(w, y); g.stroke(); if (i % 4 === 0 && i) g.fillText(String(i / 4) + "'", 6, y + 8); }
}), roughness: 0.8 }));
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
  }
  // ===== KITCHEN (Kenney + room) =====
  {
    const S = addSet(scene, "kitchen");
    room(S, { cx: 0, cz: 0, w: 30, d: 24, h: 12, floor: new THREE.MeshStandardMaterial({ map: planks("#c08a52", "#a8743f", [5, 4]), roughness: 0.45 }), wall: new THREE.MeshStandardMaterial({ map: paint("#fdf0dc", [1, 1], "stripes"), roughness: 0.85 }), low: new THREE.MeshStandardMaterial({ map: paint("#ffffff", [1, 1]), roughness: 0.7 }), lowH: 3.4, trim: "#ffffff",
      openings: [{ wall: "N", at: -4.66, w: 5.2, h: 4.2, y0: 5.0, kind: "window" }, { wall: "E", at: -4, w: 5, h: 5, y0: 3.4, kind: "window", curtains: "#ffd6a5" }, { wall: "W", at: 6, w: 3.8, h: 8, kind: "door" }] });
    const kz = -12 + 1.96;
    model(S, "kitchenFridge", { s: 8.7, x: -12.2, z: -12 + 1.3, solid: true });
    model(S, "kitchenCabinet", { s: 8.7, x: -8.4, z: kz, solid: true }); model(S, "kitchenSink", { s: 8.7, x: -4.66, z: kz, solid: true }); model(S, "kitchenStove", { s: 8.7, x: -0.92, z: kz, solid: true }); model(S, "kitchenCabinet",
{ s: 8.7, x: 2.82, z: kz, solid: true });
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
    room(S, { cx: 0, cz: 0, w: W, d: D, h: H, floor: new THREE.MeshStandardMaterial({ color: "#8a6a45", roughness: 0.6 }), wall: new THREE.MeshStandardMaterial({ map: paint("#d9dee8", [1, 1]), roughness: 0.85 }), low: new THREE.MeshStandardMaterial({ map: paint("#2a4fa8", [1, 1]), roughness: 0.8 }), lowH: 8, ceil: "#e9edf3", trim: "#ffffff",
      openings: [{ wall: "S", at: 0, w: 8, h: 10, kind: "door", open: -1.9, color: "#2a4fa8" }] });
    { const bd = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshBasicMaterial({ map: outsideTex("day", "street"), toneMapped: false })); at(bd, 0, 10, 46, 0, Math.PI, 0); S.add(bd); const gr2 = new THREE.Mesh(new THREE.PlaneGeometry(60, 10), M("#6cc24a", { roughness: 0.95 })); gr2.rotation.x = -Math.PI / 2; gr2.position.set(0, 0.01, 43); S.add(gr2); REF.gymDoor = new THREE.Vector3(0, 0, 38); }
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
    for (const z of [-24, 0, 24]) lamp(S, 0, H - 3, z, "#fff6e6", 900, 90, ["day", "night", "morning"]);
    const mic = L.microscope(); at(mic, -12.3, 0, 13.2, 0, Math.PI / 2); mic.scale.setScalar(1); S.add(mic); REF.microscope = mic;
    const tbl = rb(3, 1.2, 2.4, M("#3b4450", { roughness: 0.5 }), 0.08); at(tbl, -12.3, 0.6, 13.2); S.add(tbl); mic.position.y = 1.2;
  }
  // ===== CLASSROOM =====
  {
    const S = addSet(scene, "school");
    room(S, { cx: 0, cz: 0, w: 30, d: 24, h: 12, floor: new THREE.MeshStandardMaterial({ map: tiles("#e8e2d0", "#d8d0b8", 10, "#c9c0a8", [3, 2.4]), roughness: 0.5 }), wall: new THREE.MeshStandardMaterial({ map: paint("#fff1cf", [1, 1]), roughness: 0.85 }), low: new THREE.MeshStandardMaterial({ map: paint("#7aa6d8", [1, 1]), roughness: 0.8 }), lowH: 3.4, trim: "#ffffff",
      openings: [{ wall: "E", at: -4, w: 5, h: 4.6, y0: 3.6, kind: "window", curtains: "#a5d8ff" }, { wall: "E", at: 5, w: 5, h: 4.6, y0: 3.6, kind: "window" }, { wall: "W", at: 7, w: 3.8, h: 8, kind: "door", color: "#c98a4b" }] });
    const cb = D.chalkboard(["2 + 2 = HUSS?", "DOGS > CATS", "NO HUSS IN CLASS!"], "F"); at(cb, -2, 3.4, -11.65); S.add(cb); REF.board = new THREE.Vector3(-2, 6.7, -11.5);
    model(S, "desk", { w: 6, x: 8, z: -7.5, solid: true }); model(S, "books", { w: 1.6, x: 6.6, y: topAt(S, X.school + 6.6, -7.5) ?? 3, z: -7.5 });
    REF.deskTop = topAt(S, X.school + 9.5, -7.5) ?? 3;
    REF.studentDesks = [];
    for (const [i, x] of [-8, -1.5, 5].entries()) for (const [j, z] of [0.5, 6].entries()) { const d2 = D.schoolDesk(); at(d2, x, 0, z); S.add(d2); model(S, "chair", { h: 4.4, x, z: z + 2.2, ry: Math.PI }); REF.studentDesks.push(new THREE.Vector3(x, 0, z)); }
    picture(S, 14.6, 7.5, -8.5, -Math.PI / 2, 3.4, 2.4, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.font = "900 64px sans-serif"; g.textAlign = "center"; ["#e53935", "#43a047", "#1e88e5"].forEach((c, i) => { g.fillStyle = c; g.fillText("ABC"[i], w / 2 - 80 + i * 80, h / 2 + 22); }); });
    picture(S, -14.6, 7.0, -2, Math.PI / 2, 3.0, 3.0, (g, w, h) => { g.fillStyle = "#ffe9a8"; g.fillRect(0, 0, w, h); g.fillStyle = "#c98a4b"; g.beginPath(); g.arc(w / 2, h / 2 + 10, 70, 0, 7); g.fill(); g.fillStyle = "#3a2414"; g.font = "900 34px sans-serif"; g.textAlign = "center"; g.fillText("GOOD BOY", w / 2, 50); });
    const clk = new THREE.Group(); const face = cy(1.0, 1.0, 0.2, M("#fff", { map: tex(256, 256, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#222"; g.lineWidth = 14; g.beginPath(); g.arc(w / 2, h / 2, 118, 0, 7); g.stroke(); g.lineWidth = 10; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2, 50); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + 60, h / 2); g.stroke(); }) }), 32); face.rotation.x = Math.PI / 2; clk.add(face); at(clk, 9, 9.6, -11.6); S.add(clk);
    const ceil = cy(1.0, 1.1, 0.3, M("#ffffff", { emissive: "#fff6e0", emissiveIntensity: 1.0 }), 32); at(ceil, 0, 11.85, 0); S.add(ceil);
  }
  // ===== BAKERY =====
  {
    const S = addSet(scene, "bakery");
    room(S, { cx: 0, cz: 0, w: 28, d: 22, h: 12, floor: new THREE.MeshStandardMaterial({ map: tiles("#f4efe6", "#3a3a3a", 8, "#cfc8bb", [3, 2.4]), roughness: 0.4 }), wall: new THREE.MeshStandardMaterial({ map: paint("#fde3c4", [1, 1], "stripes"), roughness: 0.85 }), low: new THREE.MeshStandardMaterial({ map: paint("#8a5a30", [1, 1]), roughness: 0.7 }), lowH: 3.0, trim: "#ffffff",
      openings: [{ wall: "W", at: 4, w: 4.2, h: 8, kind: "door", color: "#3b7a57", open: -1.2 }, { wall: "E", at: 2, w: 5, h: 4.4, y0: 3.6, kind: "window", curtains: "#ffd6a5" }] });
    { const bd = new THREE.Mesh(new THREE.PlaneGeometry(30, 16), new THREE.MeshBasicMaterial({ map: outsideTex("day", "street"), toneMapped: false })); at(bd, -22, 6, 4, 0, Math.PI / 2, 0); S.add(bd); }
    for (const x of [-6, 6]) { const sh = D.breadShelf(9); at(sh, x, 0, -10.1); S.add(sh); }
    const sg = D.sign("BAKERY", "#c95b4a", 10, 2.2); at(sg, 0, 9.6, -10.85); S.add(sg);
    const ctr = D.bakeryCounter(12); at(ctr, 0, 0, -2.5); S.add(ctr); S.userData.solids.push(new THREE.Box3().setFromObject(ctr));
    const crate = rb(3.0, 1.6, 3.0, M("#a8743f", { roughness: 0.7 }), 0.08); at(crate, -1.5, 0.8, -6.2); S.add(crate); REF.crateTop = 1.6;
    model(S, "kitchenStoveElectric", { s: 8.7, x: 11.8, z: -9.8, solid: true });
    for (const [x, z] of [[-9, 6], [9, 6]]) { const tb = cy(1.6, 1.6, 0.15, M("#f4f4f4"), 28); at(tb, x, 3.0, z); S.add(tb); const leg = cy(0.15, 0.3, 3.0, M("#333"), 12); at(leg, x, 1.5, z); S.add(leg); const lf = D.croissant(); at(lf, x, 3.08, z); S.add(lf); }
    model(S, "pottedPlant", { h: 5.0, x: 12.5, z: 9 });
    const ceil = cy(1.0, 1.1, 0.3, M("#ffffff", { emissive: "#fff6e0", emissiveIntensity: 1.0 }), 32); at(ceil, 0, 11.85, 0); S.add(ceil);
  }
  // ===== YARD: house, driveway, doghouse =====
  {
    const S = addSet(scene, "yard");
    S.add(sky("#4a9be8", "#cfeaff")); clouds(S, 8, 21); grass(S, 300, 300);
    const h = T.house(1, false); at(h, 0, 0, -16); S.add(h);
    for (const [x, z, ry, Lf] of [[-14, 0, Math.PI / 2, 24], [16, 0, Math.PI / 2, 24], [-7.5, 12, 0, 13]]) { const f = T.fence(Lf, "#ffffff"); at(f, x, 0, z, 0, ry); S.add(f); }
    const drive = bx(7, 0.06, 26, M("#b9b6ad", { roughness: 0.9 })); at(drive, 10, 0.03, -1); S.add(drive);
    const dh = D.doghouse("#c0504d", "HUSS"); at(dh, -6.5, 0, 2.5, 0, 0.35); S.add(dh); REF.doghouse = dh;
    for (let i = 0; i < 3; i++) { const t = T.tree(i + 80); at(t, -24 + i * 22, 0, -32); S.add(t); }
    const t2 = T.tree(91); at(t2, -20, 0, 8); S.add(t2);
    const road2 = T.road(200); at(road2, 0, 0, 20); S.add(road2);
    for (let i = 0; i < 4; i++) { const hh = T.house((i + 2) % 5, false); at(hh, -40 + i * 26, 0, 38, 0, Math.PI); S.add(hh); }
    const mb = T.mailbox("#c0392b"); at(mb, 14, 0, 13.5); S.add(mb);
  }
  // ===== BEDROOM with dollhouse =====
  {
    const S = addSet(scene, "bed");
    room(S, { cx: 0, cz: 0, w: 26, d: 22, h: 12, floor: new THREE.MeshStandardMaterial({ map: planks("#d9b892", "#c9a47a", [5, 4]), roughness: 0.5 }), wall: new THREE.MeshStandardMaterial({ map: paint("#cfe6ff", [1, 1], "stars"), roughness: 0.85 }), low: new THREE.MeshStandardMaterial({ map: paint("#ffffff", [1, 1]), roughness: 0.7 }), lowH: 3.4, trim: "#ffffff",
      openings: [{ wall: "N", at: 6, w: 5, h: 4.4, y0: 4, kind: "window", curtains: "#ffd166" }, { wall: "W", at: 5, w: 3.8, h: 8, kind: "door" }] });
    const dh = G.dollhouse(); at(dh, -2, 0.25, -5.6); S.add(dh); REF.dollhouse = dh;
    model(S, "bedSingle", { w: 5.8, sy: 1.6, x: 9.5, z: -2, ry: 0, colors: { carpet: "#3557d6", carpetWhite: "#ffffff" } });
    model(S, "rugRound", { w: 9, x: -1, z: 1, colors: { carpet: "#f6c26b", carpetDarker: "#eab052" } });
    model(S, "bookcaseOpen", { h: 7.2, x: -12, z: -6, ry: Math.PI / 2 });
    model(S, "bear", { h: 2.2, x: -10.5, z: 4, ry: 0.7 });
    const ball = L.basketball(); at(ball, 4, 0, 4); S.add(ball);
    picture(S, 12.95, 6.5, 5, -Math.PI / 2, 3, 4, (g, w, h) => { g.fillStyle = "#2a3f9e"; g.fillRect(0, 0, w, h); g.fillStyle = "#f5c542"; g.font = "900 70px Georgia, serif"; g.textAlign = "center"; g.fillText("HUSS", w / 2, h / 2 + 24); });
    const ceil = cy(1.0, 1.1, 0.3, M("#ffffff", { emissive: "#fff6e0", emissiveIntensity: 1.0 }), 32); at(ceil, 0, 11.85, 0); S.add(ceil);
  }
}
// lighting per set/mode â€” crisp, never blown (exposure <= 1.0)
export function lightRig(renderer, scene, hemi, key, setName, mode) {
  const S = SETS[setName], x = S.userData.x;
  for (const k in SETS) for (const L2 of SETS[k].userData.lamps) L2.l.intensity = k === setName && L2.modes.includes(mode) ? L2.power : 0;
  const outdoor = setName === "town" || setName === "court" || setName === "yard";
  renderer.toneMappingExposure = 0.95;
  if (outdoor) {
    scene.background = new THREE.Color("#9fd4ff");
    if (mode === "morning") { hemi.color.set("#ffe8cc"); hemi.groundColor.set("#7a8a5a"); hemi.intensity = 1.05; key.color.set("#ffd9a8"); key.intensity = 2.0; key.position.set(x - 40, 30, 40); }
    else { hemi.color.set("#e6f2ff"); hemi.groundColor.set("#7aa860"); hemi.intensity = 1.0; key.color.set("#fff4e2"); key.intensity = 2.2; key.position.set(x + 30, 50, 40); }
    key.target.position.set(x, 0, 0); scene.environmentIntensity = 0.35;
  } else {
    scene.background = new THREE.Color("#000");
    hemi.color.set("#fff8ee"); hemi.groundColor.set("#9a8670"); hemi.intensity = setName === "gym" ? 0.95 : 1.1; key.color.set("#fff2dc"); key.intensity = setName === "gym" ? 1.4 : 1.6;
    key.position.set(x + 10, 34, 24); key.target.position.set(x, 0, -2); scene.environmentIntensity = 0.32;
  }
}
