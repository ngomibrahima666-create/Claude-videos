// Why On Maps — Three.js globe engine (GeoGlobeTales v2 look). Pure function of time t.
// Earth radius 1. Imagery = plate-carree patches on sphere windows. Everything else is generated:
// painted region fills, ground labels, arcs, clouds, atmosphere, camera, split-screen, DOM anchors.
import * as THREE from "three";

const RAD = Math.PI / 180;
export const sph = (lon, lat, r = 1) => {
  const phi = (lon + 180) * RAD, th = (90 - lat) * RAD;
  return new THREE.Vector3(-r * Math.cos(phi) * Math.sin(th), r * Math.cos(th), r * Math.sin(phi) * Math.sin(th));
};

// ---------- deterministic helpers
const hash = (i) => { let x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const EASE = {
  lin: (u) => u,
  io: (u) => u * u * (3 - 2 * u),
  out: (u) => 1 - (1 - u) ** 3,
  in: (u) => u ** 3,
  back: (u) => { const c = 2.2; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; },
  step: (u) => (u >= 1 ? 1 : 0),
};
// keys: [[t, v, ease?], ...]  (ease applies to the segment ending at that key)
export function K(keys, t, def = 0) {
  if (!keys || !keys.length) return def;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e = "io"] = keys[i], [t0, v0] = keys[i - 1];
    if (t <= t1) { const u = t1 > t0 ? (t - t0) / (t1 - t0) : 1; return v0 + (v1 - v0) * EASE[e](u); }
  }
  return keys[keys.length - 1][1];
}
// camera keys [t, lon, lat, alt, heading, tilt] -> Hermite (log alt)
function camAt(keys, t) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const k0 = keys[i], k1 = keys[i + 1] || k0, dt = Math.max(1e-6, k1[0] - k0[0]);
  const u = Math.min(1, Math.max(0, (t - k0[0]) / dt));
  const val = (k, c) => (c === 3 ? Math.log(k[c]) : k[c]);
  const tan = (j, c) => { // monotone (no overshoot): harmonic mean of neighbour slopes
    const a = keys[j - 1], k = keys[j], b = keys[j + 1];
    if (!a || !b) { const p = a || k, q = b || k; return (val(q, c) - val(p, c)) / Math.max(1e-6, q[0] - p[0]); }
    const s0 = (val(k, c) - val(a, c)) / Math.max(1e-6, k[0] - a[0]), s1 = (val(b, c) - val(k, c)) / Math.max(1e-6, b[0] - k[0]);
    return s0 * s1 <= 0 ? 0 : 2 * s0 * s1 / (s0 + s1); };
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const out = [];
  for (let c = 1; c <= 5; c++) {
    let v = h00 * val(k0, c) + h10 * dt * tan(i, c) + h01 * val(k1, c) + h11 * dt * tan(i + 1, c);
    out.push(c === 3 ? Math.exp(v) : v);
  }
  return out; // lon lat alt heading tilt
}
function placeCam(cam, lon, lat, alt, head, tilt) {
  const T = sph(lon, lat), n = T.clone().normalize();
  const east = new THREE.Vector3(0, 1, 0).cross(n).normalize();
  if (east.lengthSq() < 1e-8) east.set(1, 0, 0);
  const north = n.clone().cross(east).normalize();
  const fwd = north.clone().multiplyScalar(Math.cos(head * RAD)).add(east.clone().multiplyScalar(Math.sin(head * RAD)));
  const dir = n.clone().multiplyScalar(Math.cos(tilt * RAD)).sub(fwd.clone().multiplyScalar(Math.sin(tilt * RAD)));
  cam.position.copy(T).add(dir.multiplyScalar(alt));
  cam.up.copy(fwd.clone().multiplyScalar(Math.cos(tilt * RAD)).add(n.clone().multiplyScalar(Math.sin(tilt * RAD))));
  cam.lookAt(T);
  cam.near = Math.max(1e-5, alt * 0.02); cam.far = alt + 4; cam.updateProjectionMatrix();
}

// ---------- imagery material (teal grade like the reference + edge feather)
function imageryMat(tex, feather, order) {
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: feather > 0, depthWrite: feather === 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uF = { value: feather };
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uF;")
      .replace("#include <map_fragment>", `#include <map_fragment>
        vec3 c = diffuseColor.rgb;
        float oce = smoothstep(0.02, 0.18, c.b - max(c.r, c.g * 0.92));
        float l = dot(c, vec3(0.3, 0.59, 0.11));
        vec3 ramp = mix(vec3(0.07, 0.25, 0.33), vec3(0.34, 0.74, 0.80), smoothstep(0.03, 0.42, l));
        c = mix(c * 1.1 + 0.02, ramp, oce * 0.82);
        diffuseColor.rgb = c;
        if (uF > 0.0) { vec2 q = vMapUv; float a = smoothstep(0.0, uF, q.x) * smoothstep(0.0, uF, 1.0 - q.x) * smoothstep(0.0, uF * 2.2, q.y) * smoothstep(0.0, uF * 2.2, 1.0 - q.y); diffuseColor.a *= a; }`);
  };
  m.customProgramCacheKey = () => "img" + (feather > 0 ? 1 : 0);
  return m;
}
const windowGeo = (w, e, s, n, r, seg = 64) =>
  new THREE.SphereGeometry(r, Math.max(8, Math.ceil(seg * (e - w) / 30) + 8), Math.max(8, Math.ceil(seg * (n - s) / 30) + 8), (w + 180) * RAD, (e - w) * RAD, (90 - n) * RAD, (n - s) * RAD);

// ---------- painted region fill (canvas, plate carree) -> sphere window
let NOISE;
function noiseCanvas() {
  if (NOISE) return NOISE;
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d");
  const img = x.createImageData(S, S);
  const g = (X, Y, f) => { const xi = Math.floor(X * f), yi = Math.floor(Y * f), fx = X * f - xi, fy = Y * f - yi; const h = (a, b) => hash(((a % f) + f) % f * 911 + ((b % f) + f) % f * 37 + f); const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (h(xi, yi) * (1 - sx) + h(xi + 1, yi) * sx) * (1 - sy) + (h(xi, yi + 1) * (1 - sx) + h(xi + 1, yi + 1) * sx) * sy; };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const X = i / S, Y = j / S; const v = g(X, Y, 4) * .5 + g(X, Y, 16) * .3 + g(X, Y, 64) * .2;
    const k = (j * S + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = v * 255; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0); NOISE = c; return c;
}
function shade(hex, f) { const c = new THREE.Color(hex); c.multiplyScalar(f); return "#" + c.getHexString(); }
function regionTexture(R) {
  let w = 1e9, e = -1e9, s = 1e9, n = -1e9;
  R.polys.forEach((p) => p[0].forEach(([lo, la]) => { w = Math.min(w, lo); e = Math.max(e, lo); s = Math.min(s, la); n = Math.max(n, la); }));
  const span = Math.max(e - w, n - s), m = span * 0.08 + 0.05; w -= m; e += m; s -= m; n += m;
  const ppd = Math.min(R.maxppd || 1500, (R.px || 1600) / Math.max(e - w, n - s));
  const W = Math.ceil((e - w) * ppd), H = Math.ceil((n - s) * ppd);
  const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  const path = new Path2D();
  R.polys.forEach((p) => p.forEach((ring) => ring.forEach(([lo, la], i) => { const X = (lo - w) * ppd, Y = (n - la) * ppd; i ? path.lineTo(X, Y) : path.moveTo(X, Y); })));
  const k = Math.max(3, Math.min(W, H) * 0.012) * (R.shadow ?? 1);
  // drop shadow + base fill
  x.save(); x.shadowColor = "rgba(0,0,0,.55)"; x.shadowBlur = k * 2.2; x.shadowOffsetX = k * .5; x.shadowOffsetY = k * .9;
  x.fillStyle = R.color; x.fill(path, "evenodd"); x.restore();
  // grunge / painted texture
  x.save(); x.clip(path, "evenodd");
  x.globalCompositeOperation = "multiply"; x.globalAlpha = .38;
  const N = noiseCanvas(), ts = Math.max(256, Math.min(W, H) * .6);
  for (let yy = 0; yy < H; yy += ts) for (let xx = 0; xx < W; xx += ts) x.drawImage(N, xx, yy, ts, ts);
  x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
  // inner edge darkening
  x.filter = `blur(${Math.max(2, k * .9)}px)`; x.strokeStyle = shade(R.color, .55); x.lineWidth = k * 2.4; x.stroke(path); x.filter = "none";
  x.restore();
  // inner lines (state borders etc.)
  if (R.lines) { x.save(); x.clip(path, "evenodd"); x.strokeStyle = "rgba(255,255,255,.55)"; x.lineWidth = Math.max(1, k * .22); x.beginPath();
    R.lines.forEach((ln) => ln.forEach(([lo, la], i) => { const X = (lo - w) * ppd, Y = (n - la) * ppd; i ? x.lineTo(X, Y) : x.moveTo(X, Y); })); x.stroke(); x.restore(); }
  // outline
  x.strokeStyle = R.outline || shade(R.color, .7); x.lineWidth = Math.max(1, k * (R.outlineW || .25)); x.stroke(path);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { tex, w, e, s, n };
}

// ---------- ground label (canvas text) -> sphere window
function labelTexture(L) {
  const fs = 160, pad = 40;
  const font = (L.font || "700 {s}px EBG").replace("{s}", fs);
  const mc = document.createElement("canvas").getContext("2d"); mc.font = font;
  const lines = String(L.text).split("\n");
  const tw = Math.max(...lines.map((l) => mc.measureText(l).width)), th = fs * 1.05 * lines.length;
  const rot = (L.rot || 0) * RAD, cw = Math.abs(tw * Math.cos(rot)) + Math.abs(th * Math.sin(rot)) + pad * 2, ch = Math.abs(tw * Math.sin(rot)) + Math.abs(th * Math.cos(rot)) + pad * 2;
  const c = document.createElement("canvas"); c.width = Math.ceil(cw); c.height = Math.ceil(ch); const x = c.getContext("2d");
  x.translate(cw / 2, ch / 2); x.rotate(-rot); x.font = font; x.textAlign = "center"; x.textBaseline = "middle";
  x.shadowColor = "rgba(0,0,0,.6)"; x.shadowBlur = 18; x.shadowOffsetY = 6;
  x.fillStyle = L.color || "#fff";
  lines.forEach((l, i) => x.fillText(l, 0, (i - (lines.length - 1) / 2) * fs * 1.05));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const hDeg = L.h * ch / th, wDeg = hDeg * (cw / ch) / Math.cos(L.lat * RAD);
  return { tex, w: L.lon - wDeg / 2, e: L.lon + wDeg / 2, s: L.lat - hDeg / 2, n: L.lat + hDeg / 2 };
}

// ---------- clouds (tangent planes with seeded soft noise texture)
function cloudTexture() {
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d");
  for (let i = 0; i < 40; i++) {
    const px = S / 2 + (hash(i) - .5) * S * .34, py = S / 2 + (hash(i + 50) - .5) * S * .2, r = S * (.05 + hash(i + 99) * .1);
    const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, "rgba(255,255,255,.6)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, S, S);
  }
  const t = new THREE.CanvasTexture(c); return t;
}

export async function createGlobe(cfg) {
  const { canvas, EP } = cfg;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, logarithmicDepthBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(1080, 1920, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(new THREE.Color(EP.space || "#0b1a2a"));
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(EP.fov || 34, 1080 / 1920, 0.001, 10);
  const cam2 = cam.clone(); cam2.setViewOffset(1080, 1920, -270, 0, 1080, 1920);
  const aniso = renderer.capabilities.getMaxAnisotropy();

  // imagery
  const loader = new THREE.TextureLoader();
  const loadTex = (u) => new Promise((res, rej) => loader.load(u, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; res(t); }, undefined, rej));
  let order = 0;
  for (const P of EP.patches) {
    const tex = await loadTex(P.src);
    const full = P.w === -180 && P.e === 180;
    const geo = full ? new THREE.SphereGeometry(1, 256, 128) : windowGeo(P.w, P.e, P.s, P.n, 1 + order * 2e-5);
    const mesh = new THREE.Mesh(geo, imageryMat(tex, full ? 0 : (P.feather ?? .04), order));
    mesh.renderOrder = order++; scene.add(mesh);
  }
  // atmosphere
  const atm = new THREE.Mesh(new THREE.SphereGeometry(1.035, 128, 64), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix*normal); vec4 p = modelViewMatrix*vec4(position,1.); vP = p.xyz; gl_Position = projectionMatrix*p; }",
    fragmentShader: "varying vec3 vN; varying vec3 vP; void main(){ float d = abs(dot(normalize(-vP), vN)); float f = pow(1.0 - d, 4.0); gl_FragColor = vec4(vec3(0.62,0.86,1.0) * f * 1.6, f); }",
  }));
  atm.renderOrder = -1; scene.add(atm);

  // regions
  const REG = {};
  for (const R of EP.regions) {
    const T = regionTexture(R);
    const m = new THREE.Mesh(windowGeo(T.w, T.e, T.s, T.n, 1 + (R.z || 1) * 1.5e-4),
      new THREE.MeshBasicMaterial({ map: T.tex, transparent: true, depthWrite: false, opacity: 0 }));
    m.renderOrder = 100 + (R.z || 1); scene.add(m); REG[R.id] = { m, R };
  }
  // labels
  const LAB = {};
  for (const L of EP.labels) {
    const T = labelTexture(L);
    const m = new THREE.Mesh(windowGeo(T.w, T.e, T.s, T.n, 1 + 4e-4, 16), new THREE.MeshBasicMaterial({ map: T.tex, transparent: true, depthWrite: false, opacity: 0 }));
    m.renderOrder = 300; scene.add(m); LAB[L.id] = { m, L, tex: T.tex };
  }
  // arcs (tube along lifted great circle)
  const ARC = {};
  for (const A of EP.arcs || []) {
    const [a, b] = [sph(...A.from).normalize(), sph(...A.to).normalize()];
    const om = Math.acos(Math.min(1, a.dot(b))), pts = [];
    for (let i = 0; i <= 96; i++) { const u = i / 96; const p = a.clone().multiplyScalar(Math.sin((1 - u) * om) / Math.sin(om)).add(b.clone().multiplyScalar(Math.sin(u * om) / Math.sin(om))); pts.push(p.normalize().multiplyScalar(1 + 5e-4 + (A.lift ?? .25) * om * Math.sin(Math.PI * u) * .35)); }
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 160, A.width || .003, 8, false);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: A.color || "#ffd23a", transparent: true, depthWrite: false, opacity: 1 }));
    m.renderOrder = 250; scene.add(m); ARC[A.id] = { m, curve, n: geo.index.count };
    geo.setDrawRange(0, 0);
  }
  // clouds
  const CL = [];
  if (EP.clouds) {
    const ct = cloudTexture(), C = EP.clouds;
    for (let i = 0; i < C.n; i++) {
      const lon = C.lon + (hash(i * 3 + 1) - .5) * C.dlon, lat = C.lat + (hash(i * 3 + 2) - .5) * C.dlat, r = 1 + C.r0 + hash(i * 7) * (C.r1 - C.r0);
      const sz = C.size * (.6 + hash(i * 11) * .9);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(sz * 1.6, sz), new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false, opacity: 0 }));
      const p = sph(lon, lat, r); m.position.copy(p); m.lookAt(p.clone().multiplyScalar(2)); m.rotateZ(hash(i * 5) * 6.28);
      m.renderOrder = 400; scene.add(m); CL.push({ m, base: .6 + hash(i * 13) * .4 });
    }
  }
  // split screen (second camera into render target, diagonal mask)
  const rt = new THREE.WebGLRenderTarget(1080, 1920, { colorSpace: THREE.SRGBColorSpace });
  const quadScene = new THREE.Scene(), quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const qMat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { tex: { value: rt.texture }, c: { value: 2 }, dirv: { value: new THREE.Vector2(1, .35).normalize() } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }",
    fragmentShader: "uniform sampler2D tex; uniform float c; uniform vec2 dirv; varying vec2 vUv; void main(){ vec2 p = (vUv - .5) * vec2(1080., 1920.) / 1920.; float d = dot(p, dirv) - c; if (d < -0.004) discard; vec4 col = texture2D(tex, vUv); gl_FragColor = d < 0.0035 ? vec4(1.) : vec4(col.rgb, 1.);\n#include <colorspace_fragment>\n}",
  });
  qMat.toneMapped = false;
  quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), qMat));

  // DOM anchors
  const anchors = [...document.querySelectorAll("[data-lon]")].map((el) => ({ el, p: sph(+el.dataset.lon, +el.dataset.lat, 1 + (+el.dataset.h || 0)), arc: el.dataset.arc, arcU: el.dataset.arcu, view: el.dataset.view || "1" }));
  const v = new THREE.Vector3();
  const project = (p, c) => { v.copy(p).project(c); return [(v.x + 1) * 540, (1 - v.y) * 960, v.z]; };

  function applyState(t, which) {
    const A = EP.anim;
    for (const id in REG) { const o = K(A["r:" + id], t, 0) * (REG[id].R.alpha ?? .9); REG[id].m.visible = o > .002; REG[id].m.material.opacity = o; }
    for (const id in LAB) {
      const o = K(A["l:" + id], t, 0), L = LAB[id]; L.m.visible = o > .002; L.m.material.opacity = Math.min(1, Math.max(0, o));
      const s = Math.max(.05, K(A["ls:" + id], t, 1) * (A["l:" + id] ? Math.min(1, .35 + .65 * EASE.back(Math.min(1, o))) : 1));
      L.tex.repeat.set(1 / s, 1 / s); L.tex.offset.set(.5 - .5 / s, .5 - .5 / s);
    }
    for (const id in ARC) { const f = K(A["a:" + id], t, 0), a = ARC[id]; a.m.visible = f > 0; a.m.geometry.setDrawRange(0, Math.floor(a.n * f / 3) * 3); a.m.material.opacity = K(A["ao:" + id], t, 1); }
    const co = K(A.clouds, t, 0); CL.forEach((c) => { c.m.material.opacity = co * c.base; c.m.visible = co > .002; });
  }

  function renderAt(t) {
    applyState(t);
    const sp = K(EP.anim.split, t, 0);
    if (sp > .001 && EP.cam2) {
      placeCam(cam2, ...camAt(EP.cam2, t));
      renderer.setRenderTarget(rt); renderer.render(scene, cam2); renderer.setRenderTarget(null);
    }
    placeCam(cam, ...camAt(EP.cam, t));
    renderer.autoClear = true; renderer.render(scene, cam);
    if (sp > .001 && EP.cam2) { qMat.uniforms.c.value = .62 - sp * .62 + (EP.splitC || 0) * sp; renderer.autoClear = false; renderer.render(quadScene, quadCam); renderer.autoClear = true; }
    // anchors
    const camPos = cam.position;
    for (const a of anchors) {
      let p = a.p;
      if (a.arc && ARC[a.arc]) p = ARC[a.arc].curve.getPointAt(Math.min(1, Math.max(0, K(EP.anim[a.arcU], t, 0))));
      const C = a.view === "2" ? cam2 : cam;
      const [x, y, z] = project(p, C);
      const vis = p.clone().normalize().dot(C.position.clone().sub(p)) > 0 && z < 1;
      a.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      a.el.style.visibility = vis ? "visible" : "hidden";
    }
    if (EP.onFrame) EP.onFrame(t);
  }
  return { renderAt, splitLine: () => 0 };
}
