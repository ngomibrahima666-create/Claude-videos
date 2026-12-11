// DOG JOBS — "In this town, every huss gives a dog a job" (@synelite1 format)
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { V, clamp, lerp, seg, eio, eout } from "./sb.js";
import { makeChar } from "./char.js";
import { resolveLimbs, model, loadModels } from "./world.js";
import * as C from "./chars.js";
import * as L from "./props/lib.js";
import * as D from "./props/dogs.js";
import { buildSets, lightRig, SETS, REF, X } from "./sets.js";
const { W, cue, DUR } = window.EP;
// ---------------- renderer (crisp: exposure 0.95, GTAO) ----------------
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("gl"), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(1080, 1920, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
const camera = new THREE.PerspectiveCamera(45, 1080 / 1920, 0.05, 900);
const composer = new EffectComposer(renderer); composer.setPixelRatio(1); composer.setSize(1080, 1920);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, 1080, 1920); gtao.blendIntensity = 0.7;
gtao.updateGtaoMaterial({ radius: 0.8, distanceExponent: 1.5, thickness: 1.4, scale: 1, samples: 12 });
composer.addPass(gtao); composer.addPass(new OutputPass());
const hemi = new THREE.HemisphereLight("#eef6ff", "#a08a70", 1.0); scene.add(hemi);
const key = new THREE.DirectionalLight("#fff4e0", 2.0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.04;
scene.add(key); scene.add(key.target);
function shadowBox(r) { Object.assign(key.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 260 }); key.shadow.camera.updateProjectionMatrix(); }
// ---------------- cast ----------------
const hero = C.hero(), friend = C.friend(), coach = C.coach(), mom = C.mom(), dad = C.dad(), mayor = C.mayor(), grandma = C.grandma();
const TOWNIE = [["#e53935", "#2f4b7a", "short", "#2b1a10"], ["#fdd835", "#3a3a3a", "long", "#e0b04a"], ["#8e24aa", "#2c2c35", "curly", "#111"], ["#00897b", "#4a3f35", "spiky", "#5b3421"], ["#fb8c00", "#2f4b7a", "pigtails", "#8a3a1a"], ["#ec407a", "#33363f", "bun", "#2b1a10"], ["#1e88e5", "#2c2c35", "short", "#9a9aa2"], ["#43a047", "#4a5a8a", "long", "#111"]];
const SKINS = ["#f2c8a0", "#d9a57c", "#8a5a3c", "#f6d5b5", "#b97a50", "#efc39b", "#a86a45", "#f2c8a0"];
const townies = TOWNIE.map(([sh, pa, hr, hc], i) => makeChar({ skin: SKINS[i], hair: hr, hairColor: hc, shirtColor: sh, pants: pa, shoes: ["#fff", "#222", "#d23b3b"][i % 3], lashes: hr === "long" || hr === "pigtails" || hr === "bun", seed: 40 + i }));
const CH = [hero, friend, coach, mom, dad, mayor, grandma, ...townies];
for (const c of CH) scene.add(c.root);
// dogs
const buddy = D.jobDog("#c98a4b"), mailDog = D.jobDog("#d9a35f"), busDog = D.jobDog("#6b4a35"), teachDog = D.jobDog("#8a6a4a"), chefDog = D.jobDog("#f2f2f2"), mayorDog = D.jobDog("#b5835a");
const goldens = ["7", "11", "23", "3", "9"].map((n) => D.jobDog("#e0a94a", { num: n, jerseyCol: "#d62d20" }));
const bulldog = D.jobDog("#a0826d");
const extra = ["#c98a4b", "#f2f2f2", "#6b4a35", "#e0a94a", "#8a6a4a", "#3a3a3a"].map((c) => D.jobDog(c));
const DOGS = [buddy, mailDog, busDog, teachDog, chefDog, mayorDog, ...goldens, bulldog, ...extra];
for (const d of DOGS) { scene.add(d); for (const k in d.userData.wear) { const w = d.userData.wear[k]; w.userData.p0 = w.position.clone(); } }
const BALLS = Array.from({ length: 14 }, () => { const b = L.basketball(); scene.add(b); return b; });
let ballIdx = 0; const ball = () => { const b = BALLS[ballIdx++]; b.visible = true; return b; };
const bus = D.schoolBus(); scene.add(bus);
const car = D.convertible("#e8473a"); scene.add(car);
const paper = D.testPaper("F"); scene.add(paper);
let box = null;
// ---------------- pose helpers ----------------
const tmp = new THREE.Vector3();
function put(ch, set, x, y, z, ry = 0, s = null) { if (s === null) s = ch === hero || ch === friend ? 0.8 : 1; ch.root.visible = true; ch.root.position.set(X[set] + x, y, z); ch.root.rotation.y = ry; ch.root.scale.setScalar(s); ch.scale = s; return ch; }
function idle(ch, t, a = 1) { ch.hips.position.y = 2 + Math.sin(t * 2.2) * 0.02 * a; ch.arms[0].rotation.z = -0.05 - Math.sin(t * 2.2) * 0.02 * a; ch.arms[1].rotation.z = 0.05 + Math.sin(t * 2.2) * 0.02 * a; ch.neck.rotation.y += Math.sin(t * 0.9) * 0.05 * a; }
function walk(ch, t, sp = 1) { const p = t * 7 * sp, a = Math.sin(p) * 0.6; ch.legs[0].rotation.x = a; ch.legs[1].rotation.x = -a; ch.arms[0].rotation.x = -a * 0.8; ch.arms[1].rotation.x = a * 0.8; ch.hips.position.y = 2 + Math.abs(Math.cos(p)) * 0.07; }
function run(ch, t, sp = 1.6) { walk(ch, t, sp); ch.legs[0].rotation.x *= 1.4; ch.legs[1].rotation.x *= 1.4; }
function sitFloor(ch) { ch.legs[0].rotation.x = ch.legs[1].rotation.x = -Math.PI / 2; ch.hips.position.y = 0.5; }
function sitChair(ch, seatY = 2.0) { ch.legs[0].rotation.x = ch.legs[1].rotation.x = -Math.PI / 2; ch.hips.position.y = seatY; }
function talk(ch, t, base, open = "talk") { ch.face({ ...base, mouth: Math.sin(t * 22) > -0.1 ? open : base.mouth || "smile" }); }
function headC(ch) { const v = new THREE.Vector3(); ch.head.getWorldPosition(v); v.y += 0.6 * ch.scale; return v; }
const fwd = (ch) => new THREE.Vector3(Math.sin(ch.root.rotation.y), 0, Math.cos(ch.root.rotation.y));
function dribble(ch, b, t, f = 2.4, side = 1, floorY = null) {
  const arm = ch.arms[side > 0 ? 1 : 0], ph = Math.abs(Math.cos(Math.PI * t * f));
  arm.rotation.set(-0.55 - 0.25 * ph, 0, side * 0.15);
  ch.root.updateMatrixWorld(true);
  const hand = arm.localToWorld(tmp.set(0, -2.1, 0.15)).clone();
  const s = b.scale.x, r = 0.62 * s, fy = floorY ?? ch.root.position.y;
  const top = hand.y - 2 * r;
  b.position.set(hand.x, fy + Math.max(0, top - fy) * ph, hand.z);
  b.userData.ball.rotation.x = t * 9;
  return b;
}
function handPos(ch, side = 1, off = [0, -2.1, 0.15]) { ch.root.updateMatrixWorld(true); return ch.arms[side > 0 ? 1 : 0].localToWorld(new THREE.Vector3(...off)); }
// dogs
function dput(d, set, x, y, z, ry = 0, s = 1) { d.visible = true; d.position.set(X[set] + x, y, z); d.rotation.y = ry; d.scale.setScalar(s); return d; }
function dhead(d) { d.updateMatrixWorld(true); return d.userData.head.localToWorld(new THREE.Vector3(0, 0.1, 0.2)); }
function dmouth(d) { d.updateMatrixWorld(true); return d.userData.head.localToWorld(new THREE.Vector3(0, -0.62, 1.5)); }
function pop(d, item, lt, t0 = 0.05) { const w = d.userData.wear[item]; w.visible = true; const u = seg(lt, t0, 0.32); w.position.copy(w.userData.p0); w.position.y += 3.2 * (1 - eout(u)); const sq = u < 1 ? 1 : 1 + Math.max(0, 0.18 - (lt - t0 - 0.32)) * 1.2; w.scale.set(sq, 2 - sq, sq); return w; }
function wear(d, list) { for (const k of list) d.userData.wear[k].visible = true; }
function dogIdle(d, t) { D.dogWag(d, t); d.userData.head.rotation.x = Math.sin(t * 2.5) * 0.04; }
function ballInMouth(d, b) { const m = dmouth(d); const r = 0.62 * b.scale.x; b.position.set(m.x, m.y - r, m.z); return b; }
// ---------------- cameras ----------------
function F(ch, o) { return (u) => { const hc = headC(ch); const k = o.k ?? 1.45; const d = k * lerp(o.d, o.d1 ?? o.d, u) * (o.abs ? 1 : Math.max(ch.scale, o.min ?? 0.15)); const yw = lerp(o.yaw || 0, o.yaw1 ?? (o.yaw || 0), u), dy = lerp(o.dy || 0, o.dy1 ?? (o.dy || 0), u); const a = ch.root.rotation.y + yw; return { pos: hc.clone().add(V(Math.sin(a) * d, dy * ch.scale + 0.02, Math.cos(a) * d)), look: hc.clone().add(V(0, (o.ly || 0) * ch.scale, 0)) }; }; }
function Fd(d, o) { return (u) => { const hc = dhead(d); const k = o.k ?? 1.45; const dist = k * lerp(o.d, o.d1 ?? o.d, u) * d.scale.x; const yw = lerp(o.yaw || 0, o.yaw1 ?? (o.yaw || 0), u), dy = lerp(o.dy || 0, o.dy1 ?? (o.dy || 0), u); const a = d.rotation.y + yw; return { pos: hc.clone().add(V(Math.sin(a) * dist, dy, Math.cos(a) * dist)), look: hc.clone().add(V(0, o.ly || 0, 0)) }; }; }
function Cm(set, p0, l0, p1, l1) { const dx = X[set]; return (u) => ({ pos: V(p0[0] + dx, p0[1], p0[2]).lerp(V(p1[0] + dx, p1[1], p1[2]), u), look: V(l0[0] + dx, l0[1], l0[2]).lerp(V(l1[0] + dx, l1[1], l1[2]), u) }); }
// ---------------- SHOTS ----------------
const SH = []; const S = (t, set, mode, fov, cam, fn) => SH.push({ t, set, mode, fov, cam, fn });
const c = cue;
const GREY = { eyes: "happy", mouth: "grin" };
// townsfolk dribbling along the road + dogs on the sidewalks (dressed = after the twist)
const street = (lt, dressed = false) => {
  const lanes = [[-14, -2.2], [-9, 1.8], [-4, -1.4], [2, 2.4], [7, -2.6], [12, 1.2], [17, -1.0], [22, 2.0]];
  townies.forEach((p, i) => { const [x, z] = lanes[i]; put(p, "town", x + lt * 2.2, 0.03, z, Math.PI / 2, i % 3 === 1 ? 0.8 : 1); walk(p, lt + i * 0.3, 0.8); dribble(p, ball(), lt + i * 0.17, 2.4); p.face(GREY); });
  const outfits = [["mailCap", "mailBag"], ["toque"], ["policeCap"], ["glasses", "tie"], ["topHat", "sash"], ["busCap", "shades"]];
  extra.forEach((d, i) => { dput(d, "town", -12 + i * 6.5 + lt * 2.6, 0.35, i % 2 ? 5.6 : -5.6, Math.PI / 2, 0.75); D.dogWalk(d, lt + i * 0.2, 0.9); if (dressed) wear(d, outfits[i]); });
};
// 1 — aerial town, everybody dribbling, dogs strolling
S(0, "town", "day", 50, Cm("town", [8, 21, 13], [5, 0, -3], [11, 19, 12], [8, 0, -3]), (lt) => {
  street(lt); put(hero, "town", 4 + lt * 2.2, 0.03, 0, Math.PI / 2); walk(hero, lt, 0.8); dribble(hero, ball(), lt, 2.4); hero.face({ eyes: "open", mouth: "smile" });
});
// 2 — every huss: close on the ball hitting the asphalt
S(c("every") - 0.08, "town", "day", 40, (u) => { const q = hero.root.position; return { pos: q.clone().add(V(4.6, 2.4, 5.4)), look: q.clone().add(V(0.5, 1.7, 0.2)) }; }, (lt) => {
  put(hero, "town", 0, 0.03, 0, 0.3); dribble(hero, ball(), lt, 2.6); hero.face({ eyes: "squint", mouth: "smirk" });
});
// 3 — gives a dog a job: a mail cap drops on the dog's head, the bag appears
S(c("gives") - 0.06, "town", "day", 40, Fd(mailDog, { d: 5.2, d1: 4.6, yaw: 0.55, dy: 0.6, ly: 0.3 }), (lt) => {
  dput(mailDog, "town", -2, 0.35, 5.8, 0.35); dogIdle(mailDog, lt); pop(mailDog, "mailCap", lt, 0.12); if (lt > 0.45) wear(mailDog, ["mailBag"]); mailDog.userData.tail.rotation.z = Math.sin(lt * 22) * 0.8;
  put(hero, "town", 2.6, 0.03, 2.2, -0.6); dribble(hero, ball(), lt, 2.6); hero.face({ eyes: "happy", mouth: "grin" });
});
// 4-6 — HUSS x3 on the court: each huss, a dog nearby gets a hat
const HATS3 = [["toque", chefDog], ["policeCap", extra[2]], ["glasses", teachDog]];
for (const [k, n] of [[0, 2], [1, 3], [2, 4]]) S(c("huss", n) - 0.06, "court", "day", 40 + k * 6, F(hero, { d: [5.2, 6.0, 5.4][k], yaw: [0.5, -0.6, 0.15][k], dy: [-0.4, 0.4, 1.4][k], ly: -0.9 }), (lt) => {
  put(hero, "court", 0, 0, 4, [0.3, -0.4, 0][k]); dribble(hero, ball(), lt + k * 0.2, 3.0, k === 1 ? -1 : 1); hero.face({ eyes: "squint", mouth: "grin" }); hero.hips.position.y = 2 - 0.12;
  const [hat, d] = HATS3[k]; const a = hero.root.rotation.y + [0.5, -0.6, 0.15][k]; const side = [-1, 1, -1][k];
  dput(d, "court", Math.sin(a) * -3.5 + Math.cos(a) * side * 2.0, 0, 4 + Math.cos(a) * -3.5 - Math.sin(a) * side * 2.0, a - side * 0.4); dogIdle(d, lt); pop(d, hat, lt, 0.04);
});
// 7 — best hooper in town: dunk at the outdoor hoop
S(c("you", 1) - 0.05, "court", "day", 46, Cm("court", [7.5, 6, -9], [0, 8, -20.5], [6.5, 6.8, -10.5], [0, 8.6, -20.5]), (lt, d) => {
  const j = Math.sin(Math.min(1, lt / d) * Math.PI); put(hero, "court", 0, j * 4.6, -18.3, Math.PI); hero.arms[1].rotation.set(-3.0, 0, 0.1); hero.arms[0].rotation.set(-0.6, 0, -0.4); hero.legs[0].rotation.x = 0.4; hero.legs[1].rotation.x = -0.3; hero.face({ eyes: "happy", mouth: "grin" });
  const h = handPos(hero, 1, [0, -2.3, 0]); const b = ball(); b.position.set(h.x, h.y - 0.62, h.z);
});
// 8 — ten thousand husses a day: golden court, fast dribble, balls everywhere, dogs watching
S(c("10") - 0.1, "court", "morning", 44, Cm("court", [-12, 7, 18], [0, 2.4, 2], [-9, 6, 14], [0, 2.4, 2]), (lt) => {
  put(hero, "court", 0, 0, 2, -0.5); run(hero, lt, 1.2); hero.root.position.x = X.court + Math.sin(lt * 2) * 2.5; dribble(hero, ball(), lt, 4.0); hero.face({ eyes: "squint", mouth: "grin" });
  for (let i = 0; i < 5; i++) { const b = ball(); b.position.set(X.court - 8 + i * 1.6, 0, 8 + (i % 2) * 1.3); }
  extra.slice(0, 3).forEach((d, i) => { dput(d, "court", -12, 0, -2 + i * 4.5, Math.PI / 2 - 0.3, 0.8); d.userData.head.rotation.y = Math.sin(lt * 4 + i) * 0.3; D.dogWag(d, lt + i); });
});
// 9 — now a dog delivers our mail (letter in the mouth, to the mailbox)
S(c("now", 1) - 0.08, "town", "day", 42, (u) => { const p = mailDog.position; return { pos: V(p.x + 7.5, 4.6, p.z + 10.5), look: V(p.x - 0.8, 2.4, p.z - 1.0) }; }, (lt, d) => {
  dput(mailDog, "town", -6.4 + Math.min(lt, d * 0.7) * 1.6, 0.35, -5.9, Math.PI / 2 - 0.25); if (lt < d * 0.7) D.dogWalk(mailDog, lt, 0.9); else dogIdle(mailDog, lt); wear(mailDog, ["mailCap", "mailBag", "letter"]);
});
// 10 — a dog drives the school bus
S(c("a", 5) - 0.06, "town", "day", 46, (u) => { const p = bus.position; return { pos: V(p.x - 15, 7.4, 8.6).lerp(V(p.x - 13.5, 7.2, 8.4), u), look: V(p.x - 3.5, 4.4, p.z) }; }, (lt) => {
  bus.visible = true; bus.position.set(X.town + 26 - lt * 5, 0, 1.6); bus.rotation.y = Math.PI; bus.updateMatrixWorld(true);
  const dv = bus.localToWorld(bus.userData.driver.clone()); dput(busDog, "town", 0, 0, 0, -Math.PI / 2, 0.62); busDog.position.copy(dv).add(V(-1.0, 0, 0.5)); wear(busDog, ["busCap", "shades"]); D.dogWag(busDog, lt); busDog.userData.head.rotation.y = 0.7;
  bus.userData.seats.slice(0, 4).forEach((s, i) => { const p = townies[i]; const w = bus.localToWorld(s.clone()); put(p, "town", 0, 0, 0, -Math.PI / 2 - 0.9, 0.5); p.root.position.set(w.x, w.y, w.z + 2.4); sitFloor(p); p.face({ eyes: i % 2 ? "wide" : "happy", mouth: i % 2 ? "o" : "laugh", brows: i % 2 ? "up" : "none" }); });
});
// 11 — a dog is my new teacher (classroom, dog on the teacher's desk)
S(c("a", 6) - 0.06, "school", "day", 52, Cm("school", [-11, 9.0, 10.5], [4, 3.6, -6.5], [-10, 8.6, 10.0], [4.6, 3.6, -6.5]), (lt) => {
  dput(teachDog, "school", 8.6, REF.deskTop, -7.5, 0.1); wear(teachDog, ["glasses", "tie"]); D.dogBark(teachDog, lt, 3); D.dogWag(teachDog, lt);
  const sd = REF.studentDesks; const kids = [townies[0], townies[1], townies[2], townies[4], townies[5], hero];
  kids.forEach((p, i) => { const s = sd[i]; put(p, "school", s.x, 0, s.z + 2.0, Math.PI); sitChair(p, 2.05); p.arms[0].rotation.x = p.arms[1].rotation.x = -1.2; p.face(p === hero ? { eyes: "sad", mouth: "frown", brows: "sad" } : { eyes: "open", mouth: "smile" }); });
  return [{ pt: dhead(teachDog).add(V(0, 1.2, 0)), text: "WOOF! Pop quiz!", at: 0.2, size: 40 }];
});
// 12 — and he gave me an F (test paper, tears)
S(c("and", 1) - 0.06, "school", "day", 40, F(hero, { d: 5.0, d1: 4.6, yaw: 0.3, dy: 0.3, ly: -1.5 }), (lt) => {
  const s = REF.studentDesks[5]; put(hero, "school", s.x + 2.9, 0, s.z + 1.2, Math.PI); hero.face({ eyes: "sad", mouth: "wobble", brows: "sad", tears: clamp(lt * 1.5, 0, 1) });
  hero.arms[0].rotation.set(-1.0, 0, -0.25); hero.arms[1].rotation.set(-1.0, 0, 0.25);
  const h0 = handPos(hero, -1, [0, -1.9, 0]), h1 = handPos(hero, 1, [0, -1.9, 0]); paper.visible = true; paper.position.copy(h0).add(h1).multiplyScalar(0.5).add(V(0, 0.35, 0)); paper.scale.setScalar(0.5); paper.rotation.order = "YXZ"; paper.rotation.set(0.35, Math.PI, 0);
});
// 13 — a dog even took my dad's job (bakery: chef dog behind the counter)
S(c("a", 7) - 0.06, "bakery", "day", 44, Cm("bakery", [3.5, 6.4, 11], [0, 4.6, -4.5], [2.8, 6.0, 9.8], [0, 4.6, -4.5]), (lt) => {
  dput(chefDog, "bakery", -1.5, REF.crateTop, -6.0, 0); wear(chefDog, ["toque", "bread"]); D.dogWag(chefDog, lt); chefDog.userData.head.rotation.x = Math.sin(lt * 3) * 0.06;
  put(townies[5], "bakery", 5.5, 0, 0.6, Math.PI - 0.6); townies[5].face({ eyes: "wide", mouth: "o", brows: "up" }); idle(townies[5], lt);
});
// 14 — at the bakery: dad walks out with his box, crying
S(c("dad's") - 0.06, "bakery", "day", 42, F(dad, { d: 6.2, d1: 5.8, yaw: -0.3, dy: 0.2, ly: -1.5 }), (lt) => {
  put(dad, "bakery", -1 - lt * 1.2, 0, 2.2, -Math.PI / 2 + 0.25); walk(dad, lt, 0.6); dad.face({ eyes: "sad", mouth: "wobble", brows: "sad", tears: 0.9 });
  dad.arms[0].rotation.set(-0.85, 0, 0.3); dad.arms[1].rotation.set(-0.85, 0, -0.3); const h0 = handPos(dad, -1, [0, -1.9, 0]), h1 = handPos(dad, 1, [0, -1.9, 0]); box.visible = true; box.position.copy(h0).add(h1).multiplyScalar(0.5).add(V(0, -0.85, 0)); box.rotation.set(0, dad.root.rotation.y, 0);
  dput(chefDog, "bakery", -1.5, REF.crateTop, -6.0, -0.5); wear(chefDog, ["toque"]); D.dogWag(chefDog, lt);
});
// 15 — coach begged me to stop (gym, empty practice)
S(c("coach") - 0.08, "gym", "day", 42, Cm("gym", [0.8, 4.6, 15.6], [-2.2, 3.0, 4], [0.4, 4.4, 14.6], [-2.2, 3.0, 4]), (lt) => {
  put(coach, "gym", -3.4, 0, 3.4, 0.35); coach.face({ eyes: "sad", mouth: "wobble", brows: "sad" }); coach.neck.rotation.x = 0.1;
  coach.arms[0].rotation.set(-1.25, 0, 0.45); coach.arms[1].rotation.set(-1.25, 0, -0.45);
  put(hero, "gym", -0.6, 0, 6.6, Math.PI + 0.4); dribble(hero, ball(), lt, 2.6); hero.face({ eyes: "squint", mouth: "grin" });
  return [{ who: coach, text: "Please... stop.", at: 0.3, size: 42 }];
});
// 16 — one more huss (coach warns, finger up)
S(c("one", 1) - 0.08, "gym", "day", 40, F(coach, { d: 5.6, d1: 5.2, yaw: -0.25, dy: -0.2, ly: -0.6 }), (lt) => {
  put(coach, "gym", -3.4, 0, 3.4, 0.35); coach.face({ eyes: "squint", mouth: "flat", brows: "angry" }); coach.arms[1].rotation.set(-2.7, 0, 0.1); coach.arms[0].rotation.set(-0.2, 0, -0.1);
});
// 17 — the dogs will run the whole town (mayor dog + crew on the street)
S(c("dogs", 1) - 0.06, "town", "day", 44, Fd(mayorDog, { d: 6.4, d1: 5.6, yaw: 0.25, dy: 1.6, ly: -0.2 }), (lt) => {
  dput(mayorDog, "town", 0, 0.35, -5.8, 0.15); wear(mayorDog, ["topHat", "sash"]); D.dogBark(mayorDog, lt, 2.5); D.dogWag(mayorDog, lt);
  const crew = [[extra[2], ["policeCap"], -3.4], [mailDog, ["mailCap", "mailBag"], 3.4], [chefDog, ["toque"], -6.8], [teachDog, ["glasses", "tie"], 6.8]];
  crew.forEach(([d, w, x], i) => { dput(d, "town", x, 0.35, -5.3 + Math.abs(x) * 0.12, 0.15 - x * 0.02, 0.9); wear(d, w); D.dogWag(d, lt + i); });
  return [{ pt: dhead(mayorDog).add(V(0, 1.9, 0)), text: "Vote DOG!", at: 0.25, size: 44 }];
});
// 18 — but I couldn't stop
S(c("but") - 0.06, "gym", "day", 40, F(hero, { d: 4.8, d1: 4.3, yaw: -0.5, dy: 0, ly: -1.1 }), (lt) => {
  put(hero, "gym", 2, 0, 6, 0.6); dribble(hero, ball(), lt, 2.8); hero.face({ eyes: "squint", mouth: "grin" });
});
// 19-20 — HUSS HUSS: two more dogs get jobs
const HATS2 = [["busCap", extra[5]], ["topHat", extra[1]]];
for (const [k, n] of [[0, 6], [1, 7]]) S(c("huss", n) - 0.06, "gym", "day", 42 + k * 4, F(hero, { d: [5.4, 6.0][k], yaw: [0.6, -0.7][k], dy: [-0.3, 1.0][k], ly: -1.0 }), (lt) => {
  put(hero, "gym", 2, 0, 6, 0.6); dribble(hero, ball(), lt + 0.3, 3.0, k ? -1 : 1); hero.face({ eyes: "squint", mouth: "laugh" });
  const [hat, d] = HATS2[k]; const a = 0.6 + [0.6, -0.7][k]; const side = k ? 1 : -1;
  dput(d, "gym", 2 - Math.sin(a) * 3.5 + Math.cos(a) * side * 2.0, 0, 6 - Math.cos(a) * 3.5 - Math.sin(a) * side * 2.0, a - side * 0.4); dogIdle(d, lt); pop(d, hat, lt, 0.04);
});
// 21 — then came the final (packed gym)
S(c("then") - 0.08, "gym", "night", 52, Cm("gym", [18, 15, 30], [0, 3, -2], [15, 13.5, 26], [0, 3.5, -3]), (lt) => {
  REF.crowdW.userData.setPose(lt + 3, 1); REF.crowdE.userData.setPose(lt, 1); REF.scoreboard.userData.set(58, 60, 4, "0:12");
  goldens.forEach((g, i) => { dput(g, "gym", -6 + i * 3, 0, -6 - (i % 2) * 2, 0); wear(g, ["jersey", "brows"]); D.dogWag(g, lt + i); });
  put(hero, "gym", 0, 0, 6, Math.PI); put(friend, "gym", 3, 0, 7, Math.PI);
});
// 22 — five golden retrievers walk in
S(c("other") - 0.08, "gym", "night", 46, Cm("gym", [9, 4.2, 15], [0, 3.4, -3], [8, 4.4, 13.5], [0, 3.6, -3]), (lt) => {
  REF.crowdW.userData.setPose(lt, 0.4); REF.crowdE.userData.setPose(lt, 0.4);
  goldens.forEach((g, i) => { dput(g, "gym", -6 + i * 3, 0, -6 + lt * 1.4 - (i % 2) * 1.5, 0); D.dogWalk(g, lt + i * 0.2, 0.7); wear(g, ["jersey", "brows"]); });
});
// 23 — the referee was a bulldog
S(c("the", 8) - 0.06, "gym", "night", 40, Fd(bulldog, { d: 4.0, d1: 3.4, yaw: 0.45, dy: 0.2, ly: -0.3 }), (lt) => {
  REF.crowdW.userData.setPose(lt, 0.3); REF.crowdE.userData.setPose(lt, 0.3);
  dput(bulldog, "gym", 6, 0, -2, -0.4); bulldog.scale.set(1.15, 0.9, 1.0); wear(bulldog, ["refShirt", "whistle", "brows"]); bulldog.userData.head.rotation.y = Math.sin(lt * 3) * 0.15;
  return [{ pt: dhead(bulldog).add(V(0, 1.3, 0)), text: "*TWEET*", at: 0.35, size: 40 }];
});
// 24 — the whole gym barked at me (crowd + goldens barking at hero)
S(c("the", 9) - 0.06, "gym", "night", 44, Cm("gym", [7.0, 3.4, 11.5], [0, 2.6, 0.5], [6.4, 3.2, 10.8], [0, 2.8, 0.5]), (lt) => {
  REF.crowdW.userData.setPose(lt * 1.4, 1); REF.crowdE.userData.setPose(lt, 1);
  goldens.forEach((g, i) => { const a = -0.9 + i * 0.45; dput(g, "gym", Math.sin(a) * 6, 0, -Math.cos(a) * 6 + 1, -a * 0.9); wear(g, ["jersey", "brows"]); D.dogBark(g, lt + i * 0.13, 6); });
  put(hero, "gym", 0, 0, 5.2, Math.PI); hero.face({ eyes: "wide", mouth: "o", brows: "up" });
  return [{ fixed: [540, 700], text: "WOOF! WOOF!", at: 0.35, size: 66 }];
});
// 25 — "Bro, they're too fast!" (friend on the bench, goldens zooming past)
S(c("bro") - 0.06, "gym", "night", 42, F(friend, { d: 4.8, d1: 4.4, yaw: -0.4, dy: 0.2, ly: -0.9 }), (lt) => {
  put(friend, "gym", -10.5, 0, 7, Math.PI / 2); talk(friend, lt, { eyes: "wide", mouth: "o", brows: "up" }, "open"); friend.arms[0].rotation.set(-2.6, 0, -0.3); friend.arms[1].rotation.set(-2.6, 0, 0.3);
  goldens.slice(0, 3).forEach((g, i) => { dput(g, "gym", -6 + i * 2.6, 0, 14 - lt * 16 - i * 3, Math.PI); D.dogRun(g, lt + i * 0.1); wear(g, ["jersey"]); });
  return [{ who: friend, text: "Bro, they're too fast!", at: 0.1, size: 40 }];
});
// 26 — they steal every ball (golden snatches it from hero)
S(c("they", 1) - 0.06, "gym", "night", 42, Cm("gym", [6.5, 4.4, 12.5], [0, 2.0, 3], [6.0, 4.2, 11.8], [-0.5, 2.0, 3]), (lt, d) => {
  REF.crowdW.userData.setPose(lt, 0.6); REF.crowdE.userData.setPose(lt, 0.6);
  put(hero, "gym", 0.6, 0, 3, 0.2 + lt * 2.5); hero.face({ eyes: "wide", mouth: "o", brows: "up" }); hero.arms[1].rotation.set(-1.2, 0, 0.3);
  const g = goldens[1]; dput(g, "gym", 3.0 - lt * 7, 0, 0.4, -Math.PI / 2); D.dogRun(g, lt); wear(g, ["jersey", "brows"]); ballInMouth(g, ball());
});
// 27 — that's when I got it
S(c("that's") - 0.06, "gym", "night", 40, F(hero, { d: 3.0, d1: 2.5, yaw: 0.25, dy: 0.3 }), (lt) => {
  put(hero, "gym", 1.1, 0, 2.2, Math.PI + 0.3); hero.face({ eyes: "squint", mouth: "smirk", brows: "angry" }); hero.neck.rotation.x = -0.1; idle(hero, lt);
});
// 28 — what do dogs love more than anything? (goldens stare at the ball)
S(c("what") - 0.06, "gym", "night", 44, Cm("gym", [-6.5, 5.4, 12], [-0.5, 2.8, 1.5], [-6.0, 5.2, 11.2], [-0.5, 2.8, 1.5]), (lt) => {
  put(hero, "gym", 0, 0, 4.5, Math.PI); hero.face({ eyes: "squint", mouth: "smirk" }); hero.arms[1].rotation.set(-2.9, 0, 0.15);
  const h = handPos(hero, 1, [0, -2.2, 0]); const b = ball(); b.position.set(h.x, h.y - 0.1 + Math.sin(lt * 3) * 0.3, h.z); b.position.x += Math.sin(lt * 2.4) * 0.8;
  goldens.forEach((g, i) => { const x = -4 + i * 2.2; dput(g, "gym", x, 0, -1.5 - Math.abs(i - 2) * 0.6, Math.atan2(b.position.x - X.gym - x, b.position.z + 1.5) * 0.4); wear(g, ["jersey"]); D.dogWag(g, lt * 1.5 + i); const hd = g.userData.head; hd.rotation.x = -0.45; hd.rotation.y = (b.position.x - X.gym - x) * 0.08; });
});
// 29 — I faked a throw (wind-up)
S(c("i", 3) - 0.06, "gym", "night", 44, Cm("gym", [7.2, 4.2, 11.5], [0, 3.2, 2], [6.8, 4.0, 10.9], [0, 3.2, 2]), (lt, d) => {
  const u = seg(lt, 0, d * 0.6); put(hero, "gym", 0, 0, 4.5, Math.PI - 0.5); hero.face({ eyes: "squint", mouth: "grin" }); hero.arms[1].rotation.set(-2.2 - u * 0.9, 0, 0.2); hero.arms[0].rotation.set(-1.0, 0, -0.3); hero.legs[0].rotation.x = -0.35; hero.legs[1].rotation.x = 0.3;
  const h = handPos(hero, 1, [0, -2.2, 0]); const b = ball(); b.position.set(h.x, h.y - 0.4, h.z);
  goldens.slice(0, 3).forEach((g, i) => { dput(g, "gym", -3 + i * 3, 0, -2.5, 0); wear(g, ["jersey"]); D.dogWag(g, lt * 2 + i); g.userData.head.rotation.x = -0.3; });
});
// 30 — "FETCH!" (arm whips forward, ball hidden behind his back)
S(c("fetch") - 0.06, "gym", "night", 42, F(hero, { d: 3.6, d1: 3.2, yaw: 0.45, dy: 0.2, ly: -0.6 }), (lt) => {
  put(hero, "gym", 0, 0, 4.5, Math.PI); hero.face({ eyes: "squint", mouth: "open", brows: "angry" }); hero.arms[1].rotation.set(-2.4, 0, -0.1); hero.arms[0].rotation.set(0.6, 0, -0.1);
  const h = handPos(hero, -1, [0, -2.1, -0.4]); const b = ball(); b.position.set(h.x, h.y - 0.62, h.z);
  return [{ who: hero, text: "FETCH!", at: 0.05, size: 72 }];
});
// 31 — all five dogs ran out the door
S(c("all") - 0.06, "gym", "night", 46, Cm("gym", [-7.0, 5.0, 15], [0, 2.4, 36], [-6.6, 4.8, 16], [0, 2.4, 36]), (lt) => {
  REF.crowdW.userData.setPose(lt, 0.5); REF.crowdE.userData.setPose(lt, 0.5);
  goldens.forEach((g, i) => { dput(g, "gym", -3 + i * 1.5, 0, 18 + lt * 12 + (i % 2) * 2, (i - 2) * 0.05); D.dogRun(g, lt + i * 0.1, 1.2); wear(g, ["jersey"]); });
  put(hero, "gym", 2.2, 0, 15, 0.1); hero.face({ eyes: "happy", mouth: "laugh" }); const b = ball(); const h = handPos(hero, -1, [0, -2.1, -0.4]); b.position.set(h.x, h.y - 0.62, h.z);
});
// 32 — HUSS! alone on the court
S(c("huss", 8) - 0.06, "gym", "night", 42, F(hero, { d: 3.8, d1: 3.3, yaw: -0.5, dy: -0.4, ly: -1.0 }), (lt) => {
  put(hero, "gym", 0, 0, 0, Math.PI - 0.2); dribble(hero, ball(), lt, 3.0); hero.face({ eyes: "happy", mouth: "grin" });
});
// 33 — the court was empty (aerial, bulldog ref looking around)
S(c("the", 11) - 0.06, "gym", "night", 48, Cm("gym", [0, 26, 22], [0, 0, -2], [0, 24, 19], [0, 0, -3]), (lt) => {
  REF.crowdW.userData.setPose(lt, 0.2); REF.crowdE.userData.setPose(lt, 0.2);
  put(hero, "gym", 0, 0, -4 - lt * 2, Math.PI); run(hero, lt, 1.4); dribble(hero, ball(), lt, 3.0); hero.face({ eyes: "happy", mouth: "grin" });
  dput(bulldog, "gym", 8, 0, 2, -0.8); bulldog.scale.set(1.15, 0.9, 1.0); wear(bulldog, ["refShirt", "whistle"]); bulldog.userData.head.rotation.y = Math.sin(lt * 4) * 0.8;
});
// 34 — huss, I scored alone (layup, ball through the net)
S(c("huss", 9) - 0.06, "gym", "night", 44, (u) => { const r = REF.gymRim; return { pos: V(X.gym + r.x + 7.5, r.y - 1.0, r.z + 11.0).lerp(V(X.gym + r.x + 6.5, r.y - 1.4, r.z + 9.6), u), look: V(X.gym + r.x, r.y - 3.2, r.z + 1.0) }; }, (lt, d) => {
  const r = REF.gymRim; const u = seg(lt, 0, 0.75); const j = Math.sin(u * Math.PI); put(hero, "gym", r.x, j * 4.0, r.z + 4.0 - u * 1.8, Math.PI); hero.face({ eyes: "happy", mouth: "grin" });
  hero.arms[1].rotation.set(-2.9, 0, 0.1); hero.arms[0].rotation.set(-0.5, 0, -0.3); hero.legs[0].rotation.x = 0.5 * j; hero.legs[1].rotation.x = -0.3 * j;
  const b = ball(); if (lt < 0.55) { const h = handPos(hero, 1, [0, -2.3, 0]); b.position.set(h.x, h.y - 0.62, h.z); } else { const v = seg(lt, 0.55, 0.35), w = seg(lt, 0.9, 0.6); const p0 = handPos(hero, 1, [0, -2.3, 0]); if (v < 1) b.position.set(lerp(p0.x, X.gym + r.x, v), lerp(p0.y - 0.62, r.y + 0.3, v) + Math.sin(v * Math.PI) * 1.2, lerp(p0.z, r.z, v)); else b.position.set(X.gym + r.x, r.y + 0.3 - eio(w) * (r.y + 0.3), r.z); }
  REF.crowdW.userData.setPose(lt, 0.5); REF.crowdE.userData.setPose(lt, 0.5);
});
// 35 — we won by one point
S(c("we") - 0.06, "gym", "night", 44, Cm("gym", [0, 17, 22], [0, 21.5, 0], [0, 17.4, 20], [0, 21.5, 0]), (lt) => {
  REF.scoreboard.userData.set(61, 60, 4, "0:00"); REF.crowdW.userData.setPose(lt, 1); REF.crowdE.userData.setPose(lt, 1);
});
// 36 — next morning, the whole town started hussing
S(c("the", 12) - 0.06, "town", "morning", 50, Cm("town", [-1, 10, 1.5], [10, 1.6, -1], [1, 9.4, 1.5], [12, 1.6, -1]), (lt) => { street(lt, true); });
// 37 — the mayor
S(c("mayor") - 0.1, "town", "morning", 40, F(mayor, { d: 4.6, d1: 4.1, yaw: 0.35, dy: -0.2, ly: -1.2 }), (lt) => {
  put(mayor, "town", -4, 0.31, 6.2, 0.2); dribble(mayor, ball(), lt, 2.2, 1, 0.31); mayor.face({ eyes: "happy", mouth: "grin" }); idle(mayor, lt);
});
// 38 — the baker (chef dog bounces a ball on its nose)
S(c("baker") - 0.08, "bakery", "day", 42, Cm("bakery", [4.6, 4.8, 10.6], [2, 3.9, 3.5], [4.2, 4.6, 10.0], [2, 3.9, 3.5]), (lt) => {
  dput(chefDog, "bakery", 2, 0, 2.5, 0.3, 0.8); wear(chefDog, ["toque"]); D.dogWag(chefDog, lt); const ph = Math.abs(Math.sin(lt * 6)); chefDog.userData.head.rotation.x = -0.25 * ph;
  chefDog.updateMatrixWorld(true); const n = chefDog.userData.head.localToWorld(new THREE.Vector3(0, 0.1, 1.4)); const b = ball(); b.position.set(n.x, n.y + ph * 1.6, n.z);
});
// 39 — even grandma (on her porch)
S(c("even", 2) - 0.06, "town", "morning", 40, F(grandma, { d: 6.4, d1: 5.8, yaw: 0.04, dy: -0.4, ly: -1.9 }), (lt) => {
  const h = REF.houseN6.position; put(grandma, "town", h.x - 2.6, 1.1, h.z + 4.5 + 0.5, 0); dribble(grandma, ball(), lt, 1.8, 1, 1.1); grandma.face({ eyes: "happy", mouth: "grin" });
});
// 40-42 — HUSS x3: each of them gives a dog a job
const trio = [[mayor, extra[0], "mailCap"], [dad, extra[3], "policeCap"], [grandma, extra[4], "glasses"]];
for (const [k, n] of [[0, 10], [1, 11], [2, 12]]) S(c("huss", n) - 0.06, "town", "morning", 44, Cm("town", [3 + k * 6 + 1.5 - (k === 2 ? 3.2 : 0), k === 2 ? 6.8 : 4.4, 13.5], [3 + k * 6, 2.0, 2], [3 + k * 6 + 1.2 - (k === 2 ? 3.2 : 0), k === 2 ? 6.2 : 3.6, 12.5], [3 + k * 6, 1.6, 2]), (lt) => {
  const [ch, d, hat] = trio[k]; put(ch, "town", 3 + k * 6 - 1.4, 0.03, 2, 0.3); dribble(ch, ball(), lt, 2.6); ch.face({ eyes: "happy", mouth: "grin" });
  dput(d, "town", 3 + k * 6 + 2.0, 0.03, 2.6, -0.4, 0.85); dogIdle(d, lt); pop(d, hat, lt, 0.05);
});
// 43 — now every dog in town has a job (dressed dogs everywhere)
S(c("now", 2) - 0.06, "town", "morning", 48, Cm("town", [8, 24, 11], [9, 0, -1], [10, 23, 10.5], [11, 0, -1]), (lt) => {
  street(lt, true);
  [[mailDog, ["mailCap", "mailBag", "letter"]], [chefDog, ["toque", "bread"]], [teachDog, ["glasses", "tie"]], [mayorDog, ["topHat", "sash"]], [busDog, ["busCap", "shades"]]].forEach(([d, w], i) => { dput(d, "town", 0 + i * 4.2 + lt * 1.8, 0.35, i % 2 ? -5.9 : 5.9, Math.PI / 2, 0.8); D.dogWalk(d, lt + i * 0.3); wear(d, w); });
});
// 44 — my dog pays the rent (kitchen: buddy hands mom a $100 bill)
S(c("my", 3) - 0.06, "kitchen", "day", 58, Cm("kitchen", [-8.2, 5.0, 12.4], [-8.9, 2.9, 5.0], [-8.4, 4.8, 11.8], [-8.9, 2.9, 5.0]), (lt) => {
  put(mom, "kitchen", -10.0, 0, 5.0, Math.PI / 2 - 0.35); mom.face({ eyes: "wide", mouth: "o", brows: "up" }); mom.arms[1].rotation.set(-1.0, 0, 0.1);
  dput(buddy, "kitchen", -6.9, 0, 5.2, -Math.PI / 2 + 0.25, 0.8); wear(buddy, ["bill", "tie"]); D.dogWag(buddy, lt); buddy.userData.head.rotation.x = -0.12;
  put(hero, "kitchen", -4.4, 0, 2.6, -0.9); hero.face({ eyes: "wide", mouth: "o", brows: "up" }); idle(hero, lt);
});
// 45 — my dog drives the car (convertible on the yard road, hero in the back)
S(c("my", 4) - 0.06, "yard", "day", 44, (u) => { const p = car.position; return { pos: V(p.x + 9.0, 4.6, p.z - 5.5), look: V(p.x - 0.4, 2.6, p.z - 0.2) }; }, (lt) => {
  car.visible = true; car.position.set(X.yard - 8 + lt * 5, 0, 18.4); car.rotation.y = 0; car.updateMatrixWorld(true);
  const dv = car.localToWorld(car.userData.driver.clone()); dput(buddy, "yard", 0, 0, 0, Math.PI / 2, 0.55); buddy.position.copy(dv).add(V(-0.4, 0.5, 0)); wear(buddy, ["shades"]); D.dogWag(buddy, lt);
  const bk = car.localToWorld(car.userData.back.clone()); put(hero, "yard", 0, 0, 0, Math.PI / 2, 0.8); hero.root.position.copy(bk).add(V(-0.3, 0.0, -0.1)); sitChair(hero, 0.65); hero.face({ eyes: "sad", mouth: "frown", brows: "sad" });
});
// 46 — and I'm the one sleeping in the doghouse
S(c("and", 4) - 0.06, "yard", "morning", 44, (u) => { const p = REF.doghouse.getWorldPosition(new THREE.Vector3()); return { pos: V(p.x + 3.4, 2.9, p.z + 9.6).lerp(V(p.x + 2.6, 2.4, p.z + 7.6), u), look: V(p.x + 0.2, 1.5, p.z + 0.5) }; }, (lt) => {
  const dh = REF.doghouse; dh.updateMatrixWorld(true); const p = dh.localToWorld(new THREE.Vector3(0, 0.12, 0.4)); put(hero, "yard", 0, 0, 0, dh.rotation.y, 0.7); hero.root.position.copy(p); sitFloor(hero); hero.neck.rotation.z = 0.25; hero.face({ eyes: "closed", mouth: "flat" });
  return [{ pt: headC(hero).add(V(0.6, 1.2, 0)), text: "Zzz...", at: 0.4, size: 40 }];
});
// 47 — HUSS (one sad dribble at the doghouse door, buddy relaxes in the car)
S(c("huss", 13) - 0.06, "yard", "morning", 42, (u) => { const p = REF.doghouse.getWorldPosition(new THREE.Vector3()); return { pos: V(p.x + 6.0, 4.6, p.z + 14.5), look: V(p.x + 1.4, 3.0, p.z + 3.8) }; }, (lt) => {
  const dh = REF.doghouse; dh.updateMatrixWorld(true); const p = dh.localToWorld(new THREE.Vector3(0, 0.12, 4.0)); put(hero, "yard", 0, 0, 0, dh.rotation.y, 0.8); hero.root.position.copy(p); dribble(hero, ball(), lt, 1.4); hero.face({ eyes: "sad", mouth: "smile", brows: "sad" });
  car.visible = true; car.position.set(X.yard + 10, 0, -2); car.rotation.y = Math.PI / 2; car.updateMatrixWorld(true); const dv = car.localToWorld(car.userData.driver.clone()); dput(buddy, "yard", 0, 0, 0, Math.PI, 0.7); buddy.position.copy(dv).add(V(0, 0.5, 0)); wear(buddy, ["shades"]); D.dogWag(buddy, lt);
});
SH.sort((a, b) => a.t - b.t);
// ---------------- captions: one word at a time; "Huss" with punctuation or capital = "HUSS!" ----------------
const capEl = document.getElementById("cap");
const W2 = []; for (const w of W) { const raw = w.w.trim(); if (/^,\d/.test(raw) && W2.length) { W2[W2.length - 1] = { ...W2[W2.length - 1], w: W2[W2.length - 1].w + raw, e: w.e }; } else W2.push(w); }
const words = W2.map((w) => { const raw = w.w.trim(); let t = raw.replace(/[.!?;:"]/g, "").replace(/,$/, ""); if (/^Huss[.!,]?$/.test(raw) || /^huss[.!,]$/.test(raw)) t = "HUSS!"; else if (/^bro,?$/i.test(raw)) t = "bro,"; else if (/^fetch/i.test(raw)) t = "FETCH!"; return { s: w.s, e: w.e, t }; });
function caption(t) { let g = null; for (const x of words) { if (x.s - 0.03 <= t) g = x; else break; } capEl.textContent = g ? g.t : ""; capEl.style.fontSize = g && (g.t === "HUSS!" || g.t === "FETCH!") ? "70px" : "58px"; }
const bubLayer = document.getElementById("bubbles"), BUBS = [];
function bubbleEl(i) { if (!BUBS[i]) { const d = document.createElement("div"); d.className = "bub"; d.innerHTML = '<div class="b"></div><div class="tail"></div>'; bubLayer.appendChild(d); BUBS[i] = d; } return BUBS[i]; }
function project(p) { const v = p.clone().project(camera); return [(v.x * 0.5 + 0.5) * 1080, (-v.y * 0.5 + 0.5) * 1920]; }
// ---------------- render ----------------
let ready = false;
function renderAt(t) {
  if (!ready) return;
  t = clamp(t, 0, DUR - 0.001);
  let i = 0; while (i < SH.length - 1 && SH[i + 1].t <= t) i++;
  const sh = SH[i], lt = t - sh.t, d = (i < SH.length - 1 ? SH[i + 1].t : DUR) - sh.t;
  for (const k in SETS) SETS[k].visible = k === sh.set;
  for (const ch of CH) { ch.reset(); ch.root.visible = false; ch.root.rotation.set(0, 0, 0); }
  for (const b of BALLS) { b.visible = false; b.scale.setScalar(1); } ballIdx = 0;
  for (const dg of DOGS) { D.dogReset(dg); dg.visible = false; for (const k in dg.userData.wear) { const w = dg.userData.wear[k]; w.position.copy(w.userData.p0); w.scale.set(1, 1, 1); } }
  bus.visible = car.visible = paper.visible = false; paper.scale.setScalar(1); box.visible = false;
  REF.crowdW.userData.setPose(0, 0); REF.crowdE.userData.setPose(0, 0); const practice = sh.t < c("then") - 0.1; REF.crowdW.visible = REF.crowdE.visible = !practice; REF.scoreboard.userData.set(0, 0, 1, "8:00");
  lightRig(renderer, scene, hemi, key, sh.set, sh.mode); shadowBox(sh.set === "gym" ? 45 : sh.set === "town" || sh.set === "court" || sh.set === "yard" ? 40 : 22);
  const res = sh.fn(lt, d) || [];
  const vis = CH.filter((c2) => c2.root.visible);
  for (const ch of vis) ch.root.updateMatrixWorld(true);
  const solids = SETS[sh.set].userData.solids || [];
  for (const ch of vis) if (ch.scale >= 0.5) resolveLimbs(ch, [...solids, ...vis.filter((o) => o !== ch && o.scale >= 0.5).flatMap((o) => [new THREE.Box3().setFromObject(o.torso), new THREE.Box3().setFromObject(o.head.children[0])])]);
  const u = eio(clamp(lt / d, 0, 1)), cm = sh.cam(u);
  camera.fov = sh.fov; camera.position.copy(cm.pos); camera.position.x += Math.sin(t * 1.3) * 0.015; camera.position.y += Math.sin(t * 1.7 + 1) * 0.012;
  camera.lookAt(cm.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); key.target.updateMatrixWorld();
  composer.render();
  let n = 0;
  for (const b of res) {
    if (!b.text) continue;
    const el = bubbleEl(n++), k = lt - b.at;
    const p = b.fixed ? b.fixed : b.pt ? project(b.pt) : project(headC(b.who).add(V(0, 1.05 * b.who.scale, 0)));
    el.querySelector(".b").textContent = b.text; el.querySelector(".b").style.fontSize = (b.size || 44) + "px";
    const pop2 = k < 0 ? 0 : k < 0.12 ? 0.6 + (k / 0.12) * 0.48 : k < 0.2 ? 1.08 - ((k - 0.12) / 0.08) * 0.08 : 1;
    const w = el.offsetWidth || 400, h = el.offsetHeight || 100;
    const x = clamp(p[0] - w / 2, 30, 1050 - w), y = clamp(p[1] - h - 30, 300, 980);
    el.style.transform = `translate(${x}px, ${y}px) scale(${pop2})`; el.style.opacity = k < 0 ? 0 : 1;
  }
  for (let j = n; j < BUBS.length; j++) BUBS[j].style.opacity = 0;
  caption(t);
}
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
(async () => {
  await buildSets(scene); await loadModels(["cardboardBoxOpen"]); box = model(scene, "cardboardBoxOpen", { w: 1.9 });
  await document.fonts.ready; ready = true; renderAt(window.__hfThreeTime || 0); window.__sceneReady && window.__sceneReady();
})();
