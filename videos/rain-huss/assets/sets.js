// Sets for TINY HUSS â€” each set is a group at its own x offset, built only from checked props.
import * as THREE from "three";
import { M, rb, bx, cy, sp, at, tex } from "./props/lib.js";
import * as L from "./props/lib.js";
import * as T from "./props/town.js";
import * as G from "./props/gym.js";
import * as GM from "./props/gma.js";
import * as R from "./props/rain.js";
import { loadModels, model, room, picture, planks, tiles, paint, topAt } from "./world.js";
export const X = { town: 0, court: 200, kitchen: 300, yard: 600, back: 700, class: 800, office: 900 };
export const SETS = {}, REF = {};
function addSet(scene, name) { const g = new THREE.Group(); g.position.x = X[name]; scene.add(g); g.updateMatrixWorld(true); g.userData = { x: X[name], solids: [], lamps: [], name }; SETS[name] = g; return g; }
function lamp(S, x, y, z, color, power, dist, modes) { const l = new THREE.PointLight(color, 0, dist, 1.5); l.position.set(x, y, z); S.add(l); S.userData.lamps.push({ l, power, modes }); return l; }
function sky(top, bottom) { return new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, map: tex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(0.55, bottom); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) })); }
function clouds(S, n, seed) { let s = seed; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); const m = M("#ffffff", { roughness: 1, emissive: "#ffffff", emissiveIntensity: 0.25 }); for (let i = 0; i < n; i++) { const c = new THREE.Group(); for (let k = 0; k < 5; k++) { const b = sp(3 + r() * 2.5, m, 16, 12); b.position.set(k * 3.2 - 6, r() * 1.5, r() * 2); b.scale.y = 0.65; b.castShadow = false; c.add(b); } c.position.set(-150 + r() * 300, 60 + r() * 25, -120 - r() * 80); c.userData.isCloud = true; S.add(c); } }
function grass(S, w, d, z = 0) { const t = tex(256, 256, (g, W, H) => { g.fillStyle = "#6bbf4a"; g.fillRect(0, 0, W, H); let s = 2; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 1800; i++) { g.fillStyle = r() > 0.5 ? "#5fb240" : "#79cd58"; g.fillRect(r() * W, r() * H, 3, 6); } }, [w / 8, d / 8]); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M("#fff", { map: t, roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.z = z; m.receiveShadow = true; S.add(m); S.userData.grass = m; return m; }

// weather per outdoor set: skies (day/rain/dry), grass + leaves tint for drought, flood sheet
const DRY_GRASS = () => tex(256, 256, (g, W, H) => { g.fillStyle = "#d8b85a"; g.fillRect(0, 0, W, H); let s = 3; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 1800; i++) { g.fillStyle = r() > 0.5 ? "#c9a548" : "#e6c872"; g.fillRect(r() * W, r() * H, 3, 6); } g.strokeStyle = "rgba(120,80,30,0.35)"; g.lineWidth = 2; for (let i = 0; i < 40; i++) { g.beginPath(); let x = r() * W, y = r() * H; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 30; y += (r() - 0.5) * 30; g.lineTo(x, y); } g.stroke(); } });
function weather(S, floodW = 300, floodD = 220) {
  const sk = { day: S.children.find((o) => o.geometry && o.geometry.type === "SphereGeometry" && o.geometry.parameters.radius === 400), rain: sky("#5d6878", "#a9b3bf"), dry: sky("#f0a040", "#ffe2a0") };
  sk.rain.visible = sk.dry.visible = false; S.add(sk.rain); S.add(sk.dry);
  const sunP = R.sun(14); sunP.position.set(40, 55, -230); sunP.lookAt(0, 0, 0); sunP.visible = false; S.add(sunP);
  const leafMats = new Set(); S.traverse((o) => { if (o.isMesh && o.material && o.material.color && !o.material.map) { const c = o.material.color; if (c.g > c.r * 1.15 && c.g > c.b * 1.15) leafMats.add(o.material); } });
  for (const m of leafMats) m.userData.c0 = m.color.clone();
  const g = S.userData.grass, gMap = g ? g.material.map : null, dMap = g ? DRY_GRASS() : null; if (dMap && gMap) { dMap.wrapS = dMap.wrapT = THREE.RepeatWrapping; dMap.repeat.copy(gMap.repeat); }
  const flood = R.waterSheet(floodW, floodD); flood.visible = false; S.add(flood); S.userData.flood = flood;
  S.userData.weather = (mode) => {
    const k = mode === "rain" ? "rain" : mode === "dry" ? "dry" : "day";
    if (sk.day) sk.day.visible = k === "day"; sk.rain.visible = k === "rain"; sk.dry.visible = k === "dry"; sunP.visible = k === "dry";
    S.children.forEach((o) => { if (o.userData.isCloud) o.visible = k === "day"; });
    for (const m of leafMats) m.color.copy(m.userData.c0).lerp(new THREE.Color(k === "dry" ? "#b59a45" : m.userData.c0), k === "dry" ? 0.75 : 0);
    if (g) { g.material.map = k === "dry" ? dMap : gMap; g.material.needsUpdate = true; }
  };
  S.userData.setFlood = (y) => { flood.visible = y != null; if (y != null) flood.position.y = y; };
}
export async function buildSets(scene) {
  await loadModels(["desk", "chairDesk", "laptop", "bookcaseClosedWide", "washer", "kitchenCabinet", "kitchenSink", "kitchenStove", "kitchenFridge", "kitchenCabinetUpper", "hoodModern", "kitchenMicrowave", "kitchenCoffeeMachine", "toaster", "tableCloth", "chairCushion", "pottedPlant", "rugRectangle", "rugRound", "bedSingle", "sideTableDrawers", "lampSquareTable", "bookcaseOpen", "bear", "plantSmall1", "desk", "chairDesk", "trashcan"]);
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
    REF.townCar = c1; const tank = R.carTank(); c1.add(tank); tank.visible = false; REF.carTank = tank;
    { const cab = c1.children[1], win = c1.children[2], wm0 = win.material, wm1 = M("#bfe6ff", { transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false }); const roof = rb(4.6, 0.2, 3.3, cab.material, 0.08); at(roof, -0.5, 3.62, 0); roof.visible = false; c1.add(roof);
      REF.setTank = (on) => { tank.visible = on; cab.visible = !on; roof.visible = on; win.material = on ? wm1 : wm0; }; }
    const sg = R.sign(); at(sg, -26, 0, -6.2); sg.visible = false; S.add(sg); REF.noSign = sg;
    weather(S, 400, 60);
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
  weather(SETS.court, 300, 300);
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
    const cal = R.calendar(); cal.scale.setScalar(1.3); at(cal, 9.5, 6.4, -11.92); S.add(cal); REF.calendar = cal;
  }
  // ===== HUSS'S YARD: house, driveway hoop, clothesline, mailbox at the curb, road =====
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
    const cl = R.clothesline(); at(cl, -8, 0, -4.5); S.add(cl); REF.clothes = cl;
    weather(S, 300, 220);
  }
  // ===== BACKYARD: above-ground pool, flower bed, cactus, crop plot, fences =====
  {
    const S = addSet(scene, "back");
    S.add(sky("#4a9be8", "#cfeaff")); clouds(S, 8, 33); grass(S, 300, 240);
    const h = T.house(1, false); at(h, -2, 0, -24); S.add(h);
    for (const [x, v] of [[-26, 3], [22, 0]]) { const o = T.house(v, false); at(o, x, 0, -30); S.add(o); }
    const pl = R.pool(12, 7); at(pl, 0, 1.7, -4); S.add(pl); REF.pool = pl;
    const wallM = M("#e9e3d6", { roughness: 0.7 });
    for (const [x, z, w, d] of [[0, -4 - 4.1, 14.4, 0.6], [0, -4 + 4.1, 14.4, 0.6], [-7.1, -4, 0.6, 8.8], [7.1, -4, 0.6, 8.8]]) { const b = rb(w, 1.75, d, wallM, 0.08); at(b, x, 0.875, z); S.add(b); S.userData.solids.push(new THREE.Box3().setFromObject(b).translate(new THREE.Vector3(X.back, 0, 0))); }
    const pat = new THREE.Mesh(new THREE.PlaneGeometry(22, 16), M("#d9d2c3", { map: tex(128, 128, (g, w, hh) => { g.fillStyle = "#ddd5c4"; g.fillRect(0, 0, w, hh); g.strokeStyle = "#bdb3a0"; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, hh); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } }, [6, 4]), roughness: 0.85 }));
    pat.rotation.x = -Math.PI / 2; at(pat, 0, 0.02, -4, -Math.PI / 2); pat.receiveShadow = true; S.add(pat);
    REF.flowers = []; const fc = ["#ff4f9a", "#ffd23a", "#ff7043", "#ab47bc", "#42a5f5", "#ff4f9a", "#ffd23a", "#ff7043", "#ab47bc", "#42a5f5"];
    const bed = rb(20, 0.4, 2.4, M("#6b4528", { roughness: 0.95 }), 0.1); at(bed, 0, 0.2, 8); S.add(bed);
    for (let i = 0; i < 10; i++) { const f = R.flower(fc[i], i); f.scale.setScalar(1.4); at(f, -9 + i * 2, 0.4, 8 + (i % 2 ? 0.5 : -0.4)); S.add(f); REF.flowers.push(f); }
    const ca = R.cactus(); at(ca, 10, 0, -1); S.add(ca); REF.cactus = ca;
    const rs = R.sign(["OFFICIAL TOWN", "RAINMAKER"], "#fff6d0", false, 6, 3); at(rs, -5.4, 0, 4.8); rs.visible = false; S.add(rs); REF.rmSign = rs;
    const cp = R.cropPlot(); at(cp, 22, 0, -2); S.add(cp); REF.crops = cp;
    for (const [x, z, ry, L2] of [[-14, -14, 0, 9], [-5, -14, 0, 9], [4, -14, 0, 9], [13, -14, 0, 9]]) { const f = T.fence(L2, "#ffffff"); at(f, x, 0, z, 0, ry); S.add(f); }
    for (const [x, z, sd] of [[-20, -12, 4], [30, -14, 6], [-24, 6, 8], [34, 10, 12]]) { const t = T.tree(sd); at(t, x, 0, z); S.add(t); }
    weather(S, 300, 240);
  }
  // ===== CLASSROOM =====
  {
    const S = addSet(scene, "class");
    room(S, { cx: 0, cz: 0, w: 30, d: 24, h: 12, floor: new THREE.MeshStandardMaterial({ map: planks("#c9a06a", "#b48a55", [5, 4]), roughness: 0.5 }), wall: new THREE.MeshStandardMaterial({ map: paint("#e3f0da", [1, 1]), roughness: 0.85 }), low: new THREE.MeshStandardMaterial({ map: paint("#7fb07a", [1, 1]), roughness: 0.8 }),
      openings: [{ wall: "E", at: -4, w: 5, h: 5, y0: 3.4, kind: "window", curtains: "#ffd166" }, { wall: "E", at: 6, w: 5, h: 5, y0: 3.4, kind: "window", curtains: "#ffd166" }, { wall: "W", at: 7, w: 3.8, h: 8, kind: "door" }] });
    const board = rb(14, 5.4, 0.2, M("#2f5a3f", { roughness: 0.9, map: tex(512, 200, (g, w, h) => { g.fillStyle = "#2f5a3f"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,0.9)"; g.font = "700 44px sans-serif"; g.textAlign = "center"; g.fillText("Today: WEATHER", w / 2, 70); g.font = "700 36px sans-serif"; g.fillText("rain + rain = more rain", w / 2, 140); }) }), 0.05); at(board, 0, 6.0, -11.85); S.add(board);
    const frame = rb(14.6, 6.0, 0.12, M("#8a6a45"), 0.05); at(frame, 0, 6.0, -11.95); S.add(frame);
    const tray = rb(14, 0.2, 0.5, M("#8a6a45"), 0.05); at(tray, 0, 3.2, -11.6); S.add(tray);
    model(S, "desk", { w: 5.2, x: -6, z: -6.5, solid: true }); model(S, "chairDesk", { h: 3.6, x: -6, z: -4.5, ry: Math.PI });
    for (const x of [-8, 0, 8]) for (const z of [0, 6]) { model(S, "desk", { w: 3.8, x, z, solid: true }); model(S, "chairDesk", { h: 3.4, x, z: z + 1.8, ry: Math.PI }); }
    model(S, "bookcaseClosedWide", { h: 6, x: 12.4, z: -10.6 });
    picture(S, -14.6, 6.5, -2, Math.PI / 2, 4, 3, (g, w, h) => { g.fillStyle = "#87c4ff"; g.fillRect(0, 0, w, h); g.fillStyle = "#9aa4b2"; for (const [x, y, r] of [[90, 90, 40], [140, 80, 50], [190, 95, 36]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.strokeStyle = "#2b6cb0"; g.lineWidth = 6; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(70 + i * 20, 140); g.lineTo(60 + i * 20, 190); g.stroke(); } });
    const ceil = cy(1.0, 1.1, 0.3, M("#ffffff", { emissive: "#fff6e0", emissiveIntensity: 1.0 }), 32); at(ceil, 0, 11.85, 0); S.add(ceil);
  }
  // ===== MAYOR'S OFFICE =====
  {
    const S = addSet(scene, "office");
    room(S, { cx: 0, cz: 0, w: 26, d: 22, h: 12, floor: new THREE.MeshStandardMaterial({ map: planks("#8a5a35", "#7a4c2b", [5, 4]), roughness: 0.5 }), wall: new THREE.MeshStandardMaterial({ map: paint("#efe4cf", [1, 1], "stripes"), roughness: 0.85 }), low: new THREE.MeshStandardMaterial({ map: paint("#5a3a22", [1, 1]), roughness: 0.7 }),
      openings: [{ wall: "N", at: -5, w: 5, h: 5, y0: 3.6, kind: "window", curtains: "#c62828" }, { wall: "W", at: 6, w: 3.8, h: 8, kind: "door" }] });
    model(S, "desk", { w: 7, x: 1, z: -2, solid: true }); model(S, "chairDesk", { h: 4.4, x: 1, z: -5.2 });
    model(S, "laptop", { w: 1.6, x: 2.2, y: 2.86, z: -2, ry: Math.PI });
    model(S, "bookcaseClosedWide", { h: 7, x: -12.4, z: -4, ry: Math.PI / 2 });
    model(S, "rugRectangle", { w: 10, x: 1, z: 2, colors: { carpet: "#a83232" } });
    const sf = R.safe(); at(sf, 8.5, 0, -8.6); S.add(sf); REF.safe = sf; S.userData.solids.push(new THREE.Box3().setFromObject(sf).translate(new THREE.Vector3(X.office, 0, 0)));
    const pole = cy(0.08, 0.08, 8, M("#d4af37", { metalness: 0.8, roughness: 0.25 }), 10); at(pole, 11.5, 4, -9.5); S.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), M("#fff", { side: THREE.DoubleSide, map: tex(256, 160, (g, w, h) => { g.fillStyle = "#2a3f9e"; g.fillRect(0, 0, w, h); g.fillStyle = "#f5c542"; g.font = "900 110px Georgia, serif"; g.textAlign = "center"; g.fillText("H", w / 2, 120); }) })); at(flag, 9.8, 6.8, -9.5); S.add(flag);
    picture(S, 2, 7.6, -10.95, 0, 3.4, 4, (g, w, h) => { g.fillStyle = "#c9b48a"; g.fillRect(0, 0, w, h); g.fillStyle = "#efc39b"; g.fillRect(w / 2 - 50, 90, 100, 90); g.fillStyle = "#1b1b1f"; g.fillRect(w / 2 - 60, 80, 120, 14); g.fillRect(w / 2 - 38, 20, 76, 62); g.fillStyle = "#1e2433"; g.fillRect(w / 2 - 80, 180, 160, h); g.fillStyle = "#111"; g.fillRect(w / 2 - 30, 120, 12, 12); g.fillRect(w / 2 + 18, 120, 12, 12); }, "#d4af37");
    model(S, "pottedPlant", { h: 5, x: -10.5, z: 8.5 });
    const ceil = cy(1.0, 1.1, 0.3, M("#ffffff", { emissive: "#fff6e0", emissiveIntensity: 1.0 }), 32); at(ceil, 0, 11.85, 0); S.add(ceil);
  }
}
// lighting per set/mode â€” crisp, never blown (exposure <= 1.0)
export function lightRig(renderer, scene, hemi, key, setName, mode) {
  const S = SETS[setName], x = S.userData.x;
  for (const k in SETS) for (const L2 of SETS[k].userData.lamps) L2.l.intensity = k === setName && L2.modes.includes(mode) ? L2.power : 0;
  const outdoor = setName === "town" || setName === "court" || setName === "yard" || setName === "back";
  if (S.userData.weather) S.userData.weather(mode);
  renderer.toneMappingExposure = 0.95;
  if (outdoor) {
    scene.background = new THREE.Color("#9fd4ff");
    if (mode === "night") { scene.background = new THREE.Color("#0b1233"); hemi.color.set("#8fa4e8"); hemi.groundColor.set("#3a4060"); hemi.intensity = 0.95; key.color.set("#c4d2ff"); key.intensity = 1.1; key.position.set(x - 30, 50, -40); }
    else if (mode === "morning") { hemi.color.set("#ffe8cc"); hemi.groundColor.set("#7a8a5a"); hemi.intensity = 1.05; key.color.set("#ffd9a8"); key.intensity = 2.0; key.position.set(x - 40, 30, 40); }
    else if (mode === "rain") { scene.background = new THREE.Color("#8a94a2"); hemi.color.set("#c9d3e0"); hemi.groundColor.set("#5a6470"); hemi.intensity = 1.05; key.color.set("#dfe6f0"); key.intensity = 1.0; key.position.set(x + 20, 50, 30); }
    else if (mode === "dry") { scene.background = new THREE.Color("#ffd28a"); hemi.color.set("#fff0d0"); hemi.groundColor.set("#b8964a"); hemi.intensity = 1.0; key.color.set("#ffe2b0"); key.intensity = 2.3; key.position.set(x + 30, 60, 40); }
    else { hemi.color.set("#e6f2ff"); hemi.groundColor.set("#7aa860"); hemi.intensity = 1.0; key.color.set("#fff4e2"); key.intensity = 2.2; key.position.set(x + 30, 50, 40); }
    key.target.position.set(x, 0, 0); scene.environmentIntensity = 0.35;
  } else {
    scene.background = new THREE.Color("#000");
    hemi.color.set("#fff8ee"); hemi.groundColor.set("#9a8670"); hemi.intensity = setName === "gym" ? 0.85 : 1.1; key.color.set("#fff2dc"); key.intensity = setName === "gym" ? 1.1 : 1.6;
    key.position.set(x + 10, 34, 24); key.target.position.set(x, 0, -2); scene.environmentIntensity = 0.32;
  }
}
