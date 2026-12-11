// Sets for RAINY HUSS â€” each set is a group at its own x offset, built only from checked props.
import * as THREE from "three";
import { M, rb, bx, cy, sp, at, tex } from "./props/lib.js";
import * as L from "./props/lib.js";
import * as T from "./props/town.js";
import * as G from "./props/gym.js";
import * as R from "./props/rain.js";
import { loadModels, model, room, picture, planks, tiles, paint, topAt } from "./world.js";
export const X = { town: 0, court: 200, gym: 400 };
export const SETS = {}, REF = {};
function addSet(scene, name) { const g = new THREE.Group(); g.position.x = X[name]; scene.add(g); g.updateMatrixWorld(true); g.userData = { x: X[name], solids: [], lamps: [], name }; SETS[name] = g; return g; }
function lamp(S, x, y, z, color, power, dist, modes) { const l = new THREE.PointLight(color, 0, dist, 1.5); l.position.set(x, y, z); S.add(l); S.userData.lamps.push({ l, power, modes }); return l; }
function sky(top, bottom) { return new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, map: tex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0,0, h); gr.addColorStop(0, top); gr.addColorStop(0.55, bottom); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) })); }
function clouds(S, n, seed) { let s = seed; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); const m = M("#ffffff", { roughness: 1, emissive: "#ffffff", emissiveIntensity: 0.25 }); for (let i = 0; i < n; i++) { const c = new THREE.Group(); for (let k = 0; k < 5; k++) { const b = sp(3 + r() * 2.5, m, 16, 12); b.position.set(k *3.2 - 6, r() * 1.5, r() * 2); b.scale.y = 0.65; b.castShadow = false; c.add(b); } c.position.set(-150 + r() * 300, 60 + r() * 25, -120 - r() * 80); S.add(c); } }
function grass(S, w, d, z = 0) { const t = tex(256, 256, (g, W, H) => { g.fillStyle = "#6bbf4a"; g.fillRect(0, 0, W,H); let s = 2; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 1800; i++){ g.fillStyle = r() > 0.5 ? "#5fb240" : "#79cd58"; g.fillRect(r() * W, r() * H, 3, 6); } }, [w / 8, d / 8]); const m= new THREE.Mesh(new THREE.PlaneGeometry(w, d), M("#fff", { map: t, roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.z = z; m.receiveShadow = true; S.add(m); }
// overcast sky + storm clouds, shown in "rain" mode instead of the blue sky
function rainSky(S, seed) {
  const g = new THREE.Group(); g.add(sky("#7d8ea3", "#c9d3dd"));
  let k = seed; const r = () => ((k = (k * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 16; i++) { const c = R.stormCloud(seed + i, 0.05); c.scale.setScalar(4 + r() * 3); c.position.set(-180 + r() * 360, 55 + r() * 25, -90 - r() * 120); c.traverse((m) => { if (m.isMesh) m.castShadow = false; }); g.add(c); }
  g.visible = false; S.add(g); S.userData.rainSky = g;
}
function daySky(S, seed, n) { const g = new THREE.Group(); g.add(sky("#4a9be8", "#cfeaff")); clouds(g, n, seed); S.add(g); S.userData.daySky = g; }
export async function buildSets(scene) {

  // ===== TOWN: road along x, houses both sides =====
  {
    const S = addSet(scene, "town");
    daySky(S, 4, 10); rainSky(S, 21); grass(S, 420, 260);
    const rd = T.road(240); S.add(rd);
    const V = [0, 1, 2, 3, 4];
    for (let i = 0; i < 12; i++) { const h = T.house(V[i % 5], false); at(h, -88 + i * 16, 0, -18); S.add(h); REF["houseN" + i] = h; }
    for (let i = 0; i < 12; i++) { const h = T.house(V[(i + 2) % 5], false); at(h, -80 + i * 16, 0, 18, 0, Math.PI);S.add(h); }
    for (let i = 0; i < 12; i++) { const t = T.tree(i + 2); at(t, -82 + i * 16, 0, -9.5); S.add(t); const t2 = T.tree(i + 30); at(t2, -74 + i * 16, 0, 9.5); S.add(t2); }
    for (let i = 0; i < 10; i++) { const l = T.streetLamp(false); at(l, -76 + i * 16, 0, -4.9); S.add(l); const l2 =T.streetLamp(false); at(l2, -68 + i * 16, 0, 4.9, 0, Math.PI); S.add(l2); }
    for (let i = 0; i < 12; i++) { const m = T.mailbox(["#2b6cb0", "#c0392b", "#444", "#2f7a4a"][i % 4]); at(m, -84 + i * 16, 0, -7.6); S.add(m); }
    for (let i = 0; i < 12; i++) { const f = T.fence(9, "#ffffff"); at(f, -92 + i * 16, 0, -10.6); S.add(f); }
    const c1 = T.car("#e8473a"); at(c1, 14, 0, 2.2); S.add(c1); const c2 = T.car("#3b82f6"); at(c2, -50, 0, -2.2, 0,Math.PI); S.add(c2); const c3 = T.car("#f5c542"); at(c3, 46, 0, 2.2); S.add(c3);
    const pst = R.poster(); at(pst, -32, 0, -6.3); S.add(pst); REF.poster = pst;
    const sch = R.schoolSign("SCHOOL"); at(sch, 30, 0, -6.2); S.add(sch); REF.school = sch;
    const wt = R.water(520, 320); wt.visible = false; S.add(wt); REF.townWater = wt;
  }
  // ===== OUTDOOR COURT =====
  {
    const S = addSet(scene, "court");
    daySky(S, 9, 8); rainSky(S, 33); grass(S, 300, 300);
    const sn = R.sun(10); sn.position.set(70, 175, -150); S.add(sn); S.userData.daySky.add(sn); REF.sun = sn;
    const c = L.court(30, 50, false); S.add(c);
    const h1 = L.hoop(); at(h1, 0, 0, -21.5); S.add(h1); REF.courtRim = new THREE.Vector3(0, 10, -21);
    const h2 = L.hoop(); at(h2, 0, 0, 21.5, 0, Math.PI); S.add(h2);
    for (const x of [-16]) { const f = new THREE.Group(); for (let z = -26; z <= 26; z += 2) { const p = cy(0.08, 0.08, 7, M("#4a5560", { metalness: 0.6 }), 8); at(p, x, 3.5, z); f.add(p); } const mesh = new THREE.Mesh(new THREE.PlaneGeometry(52, 7), M("#7d8893", { transparent: true, opacity: 0.35, side: THREE.DoubleSide, roughness: 0.6 })); at(mesh, x, 3.5, 0, 0, Math.PI / 2); f.add(mesh); S.add(f); }
    const b = L.bench(8, "#2b59c3"); at(b, -13.5, 0, 6, 0, Math.PI / 2); S.add(b);
    const b2 = L.bench(8, "#e8b04a"); at(b2, -13.5, 0, -7, 0, Math.PI / 2); S.add(b2); REF.awayBench = b2;
    const cac = R.cactus(); at(cac, -13.8, 0, -12.6); S.add(cac); REF.cactus = cac;
    const bl = G.bleachers(44, 5, 5, 0.92); bl.position.set(21.5, 0, 0); bl.rotation.y = -Math.PI / 2; S.add(bl); REF.courtCrowd = bl;
    const sbp = G.scoreboard(); at(sbp, 0, 17, -27); S.add(sbp); REF.courtScore = sbp;
    for (const x of [-3.8, 3.8]) { const pole = cy(0.25, 0.25, 15, M("#3b4450", { metalness: 0.5, roughness: 0.4 }), 12); at(pole, x, 7.5, -27.8); S.add(pole); }
    const cw = R.water(300, 300); cw.visible = false; S.add(cw); REF.courtWater = cw;
    for (let i = 0; i < 5; i++) { const h = T.house(i, false); at(h, -40 + i * 18, 0, -46); S.add(h); }
    for (let i = 0; i < 8; i++) { const t = T.tree(i + 50); at(t, -30 + i * 9, 0, -33 + (i % 2) * 3); S.add(t); }
    for (let i = 0; i < 6; i++) { const t = T.tree(i + 70); at(t, i % 2 ? 24 : -24, 0, -18 + i * 8); S.add(t); }
    const lp = T.streetLamp(false); at(lp, 15, 0, -10); S.add(lp);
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
    for (const [x, z, t, col] of [[-37.6, -20, "CHAMPIONS", "#d62d20"], [-37.6, 0, "HUSS CITY", "#2a3f9e"], [-37.6, 20, "GO HUSS!", "#f5a623"], [37.6, -20, "2026", "#2a3f9e"], [37.6, 0, "FINALS", "#d62d20"], [37.6, 20, "STATE", "#2f7a4a"]]) { const bnr = G.banner(t, col, 7, 3.4); at(bnr, x, 21, z, 0, x < 0 ? Math.PI / 2 : -Math.PI / 2); S.add(bnr);}
    for (const x of [-12, 0, 12]) for (const z of [-24, -8, 8, 24]) { const gl = G.gymLight(); at(gl, x, H - 0.4, z); S.add(gl); }
    for (const z of [-24, 0, 24]) lamp(S, 0, H - 3, z, "#fff6e6", 900, 90, ["day", "night", "morning"]);
    const mic = L.microscope(); at(mic, -12.3, 0, 13.2, 0, Math.PI / 2); mic.scale.setScalar(1); S.add(mic); REF.microscope = mic;
    const tbl = rb(3, 1.2, 2.4, M("#3b4450", { roughness: 0.5 }), 0.08); at(tbl, -12.3, 0.6, 13.2); S.add(tbl); mic.position.y = 1.2;
    mic.visible = tbl.visible = false;
    const gw = R.water(75, 75); gw.visible = false; S.add(gw); REF.gymWater = gw;
  }
}
// lighting per set/mode â€” crisp, never blown (exposure <= 1.0)
export function lightRig(renderer, scene, hemi, key, setName, mode) {
  const S = SETS[setName], x = S.userData.x;
  for (const k in SETS) for (const L2 of SETS[k].userData.lamps) L2.l.intensity = k === setName && L2.modes.includes(mode) ? L2.power : 0;
  const outdoor = setName === "town" || setName === "court";
  renderer.toneMappingExposure = 0.95;
  if (outdoor) {
    const rainy = mode === "rain";
    for (const k of ["town", "court"]) { SETS[k].userData.daySky.visible = !rainy; SETS[k].userData.rainSky.visible = rainy; }
    scene.background = new THREE.Color(rainy ? "#a9b6c4" : "#9fd4ff");
    if (rainy) { hemi.color.set("#dfe7f0"); hemi.groundColor.set("#6f7f70"); hemi.intensity = 1.15; key.color.set("#e8eef6"); key.intensity = 1.0; key.position.set(x + 20, 50, 30); }
    else if (mode === "hot") { hemi.color.set("#fff1d6"); hemi.groundColor.set("#a89060"); hemi.intensity = 1.0; key.color.set("#fff0d0"); key.intensity = 2.4; key.position.set(x + 30, 55, 40); }
    else if (mode === "morning") { hemi.color.set("#ffe8cc"); hemi.groundColor.set("#7a8a5a"); hemi.intensity = 1.05; key.color.set("#ffd9a8"); key.intensity = 2.0; key.position.set(x - 40, 30, 40); }
    else { hemi.color.set("#e6f2ff"); hemi.groundColor.set("#7aa860"); hemi.intensity = 1.0; key.color.set("#fff4e2"); key.intensity = 2.2; key.position.set(x + 30, 50, 40); }
    key.target.position.set(x, 0, 0); scene.environmentIntensity = 0.35;
  } else {
    scene.background = new THREE.Color("#000");
    hemi.color.set("#fff8ee"); hemi.groundColor.set("#9a8670"); hemi.intensity = setName === "gym" ? 0.95 : 1.1; key.color.set("#fff2dc"); key.intensity = setName === "gym" ? 1.4 : 1.6;
    key.position.set(x + 10, 34, 24); key.target.position.set(x, 0, -2); scene.environmentIntensity = 0.32;
  }
}
