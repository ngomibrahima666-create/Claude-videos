// Coded 2D chibi "pawn" characters + talking flags (GeoGlobeTales-style), all SVG.
// Every animated part is a <g> whose transform attribute keeps a fixed numeric shape,
// so GSAP can tween it with attr:{transform} (no callbacks needed, seek-safe).
export const OL = "#2a2a2a";

const hats = {
  tricorn: (c) => `<path d="M-96 -268 Q-60 -300 0 -332 Q60 -300 96 -268 Q60 -282 0 -280 Q-60 -282 -96 -268 Z" fill="${c || "#1d2a44"}" stroke="${OL}" stroke-width="6" stroke-linejoin="round"/><path d="M-90 -270 Q0 -288 90 -270" fill="none" stroke="#e9c46a" stroke-width="7"/><circle cx="0" cy="-292" r="9" fill="#e9c46a" stroke="${OL}" stroke-width="3"/>`,
  wig: () => `<g fill="#f4f1ea" stroke="${OL}" stroke-width="5">${[-78, -62].map((x, i) => `<circle cx="${x}" cy="${-205 + i * 34}" r="24"/><circle cx="${-x}" cy="${-205 + i * 34}" r="24"/>`).join("")}<path d="M-80 -250 Q-70 -320 0 -324 Q70 -320 80 -250 Q60 -284 0 -288 Q-60 -284 -80 -250 Z"/></g><path d="M-20 -322 Q0 -336 20 -322" fill="none" stroke="#cfcac0" stroke-width="4"/>`,
  beanie: () => `<path d="M-80 -250 Q-78 -330 0 -334 Q78 -330 80 -250 Z" fill="#d6283b" stroke="${OL}" stroke-width="6"/><rect x="-84" y="-262" width="168" height="26" rx="12" fill="#f3f3f3" stroke="${OL}" stroke-width="5"/><circle cx="0" cy="-342" r="20" fill="#f3f3f3" stroke="${OL}" stroke-width="5"/>`,
  cap: () => `<path d="M-78 -252 Q-74 -324 0 -326 Q74 -324 78 -252 Z" fill="#1e2f5a" stroke="${OL}" stroke-width="6"/><path d="M20 -256 Q90 -262 116 -244 Q80 -238 20 -244 Z" fill="#16244a" stroke="${OL}" stroke-width="5"/><path d="M-12 -300 L0 -312 L12 -300 L8 -284 L-8 -284 Z" fill="#e9c46a" stroke="${OL}" stroke-width="3"/>`,
  explorer: () => `<ellipse cx="0" cy="-262" rx="118" ry="22" fill="#c9a46a" stroke="${OL}" stroke-width="6"/><path d="M-66 -264 Q-62 -332 0 -334 Q62 -332 66 -264 Z" fill="#d8b77c" stroke="${OL}" stroke-width="6"/><rect x="-66" y="-284" width="132" height="14" fill="#7a5530"/>`,
  tophat: (c) => `<rect x="-62" y="-400" width="124" height="140" rx="10" fill="${c || "#1b1b1f"}" stroke="${OL}" stroke-width="6"/><rect x="-62" y="-300" width="124" height="22" fill="#7a1f2b"/><ellipse cx="0" cy="-262" rx="104" ry="18" fill="${c || "#1b1b1f"}" stroke="${OL}" stroke-width="6"/>`,
  sombrero: (c) => `<ellipse cx="0" cy="-262" rx="168" ry="34" fill="${c || "#d9b26a"}" stroke="${OL}" stroke-width="6"/><path d="M-62 -266 Q-58 -360 0 -366 Q58 -360 62 -266 Z" fill="${c || "#d9b26a"}" stroke="${OL}" stroke-width="6"/><path d="M-62 -282 Q0 -296 62 -282" fill="none" stroke="#b5322a" stroke-width="12"/><path d="M-150 -262 Q0 -238 150 -262" fill="none" stroke="#a37e3c" stroke-width="5"/>`,
  shako: (c) => `<path d="M-64 -258 L-56 -360 L56 -360 L64 -258 Z" fill="${c || "#1e2f5a"}" stroke="${OL}" stroke-width="6"/><rect x="-66" y="-276" width="132" height="20" fill="#2b2b2b"/><path d="M-10 -360 L0 -392 L10 -360 Z" fill="#e9e9e9" stroke="${OL}" stroke-width="3"/><circle cx="0" cy="-320" r="14" fill="#e9c46a" stroke="${OL}" stroke-width="3"/><path d="M10 -260 Q70 -262 92 -246 Q60 -242 10 -248 Z" fill="#111" stroke="${OL}" stroke-width="4"/>`,
  cowboy: (c) => `<path d="M-150 -262 Q-120 -238 0 -240 Q120 -238 150 -262 Q120 -250 80 -256 Q74 -340 0 -344 Q-74 -340 -80 -256 Q-120 -250 -150 -262 Z" fill="${c || "#b07a3c"}" stroke="${OL}" stroke-width="6" stroke-linejoin="round"/><path d="M-80 -268 Q0 -280 80 -268" fill="none" stroke="#5a3a1c" stroke-width="10"/><path d="M-30 -330 Q0 -312 30 -330" fill="none" stroke="#8a5a2a" stroke-width="5"/>`,
  coon: () => `<path d="M-82 -246 Q-84 -330 0 -334 Q84 -330 82 -246 Q40 -262 0 -262 Q-40 -262 -82 -246 Z" fill="#8a6440" stroke="${OL}" stroke-width="6"/><path d="M70 -262 Q120 -250 130 -190 Q132 -170 116 -168 Q108 -220 66 -240 Z" fill="#8a6440" stroke="${OL}" stroke-width="5"/>${[0,1,2].map((i)=>`<path d="M${100+i*8} ${-232+i*22} q12 2 18 -6" fill="none" stroke="#3a2a1a" stroke-width="7"/>`).join("")}`,
  bicorne: () => `<path d="M-130 -262 Q-90 -330 0 -332 Q90 -330 130 -262 Q60 -284 0 -284 Q-60 -284 -130 -262 Z" fill="#1b1b2a" stroke="${OL}" stroke-width="6"/><path d="M-120 -266 Q0 -296 120 -266" fill="none" stroke="#e9c46a" stroke-width="8"/><circle cx="0" cy="-300" r="16" fill="#ce1126" stroke="#fff" stroke-width="5"/>`,
  napo: () => `<path d="M-150 -258 Q-120 -330 0 -330 Q120 -330 150 -258 Q90 -290 0 -292 Q-90 -290 -150 -258 Z" fill="#141420" stroke="${OL}" stroke-width="6"/><path d="M-140 -262 Q0 -300 140 -262" fill="none" stroke="#e9c46a" stroke-width="6"/><circle cx="-60" cy="-300" r="14" fill="#0055a4" stroke="#fff" stroke-width="5"/><circle cx="-60" cy="-300" r="5" fill="#ef4135"/>`,
  morion: () => `<path d="M-120 -250 Q-60 -236 0 -238 Q60 -236 120 -250 Q100 -262 70 -262 Q66 -340 0 -350 Q-66 -340 -70 -262 Q-100 -262 -120 -250 Z" fill="#c9ced6" stroke="${OL}" stroke-width="6" stroke-linejoin="round"/><path d="M0 -350 Q-6 -380 0 -396 Q6 -380 0 -350 Z" fill="#c9ced6" stroke="${OL}" stroke-width="5"/><path d="M-60 -290 Q0 -306 60 -290" fill="none" stroke="#9aa2ad" stroke-width="5"/>`,
  turban: () => `<path d="M-84 -238 Q-90 -320 0 -326 Q90 -320 84 -238 Q40 -256 0 -254 Q-40 -256 -84 -238 Z" fill="#c0392b" stroke="${OL}" stroke-width="6"/><path d="M-80 -268 Q0 -300 80 -268 M-82 -248 Q0 -276 82 -248" fill="none" stroke="#e9c46a" stroke-width="7"/><path d="M40 -310 Q70 -380 54 -410 Q44 -370 30 -318 Z" fill="#fff" stroke="${OL}" stroke-width="4"/>`,
  straw: () => `<ellipse cx="0" cy="-262" rx="140" ry="26" fill="#e8c96a" stroke="${OL}" stroke-width="6"/><path d="M-70 -264 Q-66 -336 0 -338 Q66 -336 70 -264 Z" fill="#f0d57c" stroke="${OL}" stroke-width="6"/><rect x="-70" y="-284" width="140" height="14" fill="#c0392b"/>`,
  army: (c) => `<path d="M-96 -250 Q-92 -346 0 -350 Q92 -346 96 -250 Z" fill="${c || "#4a5630"}" stroke="${OL}" stroke-width="6"/><rect x="-112" y="-262" width="224" height="22" rx="11" fill="${c || "#4a5630"}" stroke="${OL}" stroke-width="5"/><path d="M0 -326 L7 -310 L24 -310 L10 -300 L15 -284 L0 -294 L-15 -284 L-10 -300 L-24 -310 L-7 -310 Z" fill="#f2f2f2"/>`,
  ushanka: (c) => `<path d="M-84 -232 Q-90 -330 0 -336 Q90 -330 84 -232 Q40 -262 0 -262 Q-40 -262 -84 -232 Z" fill="${c || "#7a5232"}" stroke="${OL}" stroke-width="6"/><path d="M-92 -250 Q-108 -200 -96 -160 Q-78 -160 -72 -200 Z M92 -250 Q108 -200 96 -160 Q78 -160 72 -200 Z" fill="#a37b52" stroke="${OL}" stroke-width="5"/><rect x="-90" y="-282" width="180" height="34" rx="16" fill="#a37b52" stroke="${OL}" stroke-width="5"/><circle cx="0" cy="-266" r="10" fill="#e9c46a" stroke="${OL}" stroke-width="3"/>`,
  none: () => "",
};
const hairs = {
  brown: () => `<path d="M-78 -222 Q-80 -312 0 -316 Q80 -312 78 -222 Q60 -280 0 -282 Q-40 -282 -78 -222 Z" fill="#6b4226" stroke="${OL}" stroke-width="5"/>`,
  grey: () => `<path d="M-78 -222 Q-80 -312 0 -316 Q80 -312 78 -222 Q60 -280 0 -282 Q-40 -282 -78 -222 Z" fill="#cfd2d6" stroke="${OL}" stroke-width="5"/>`,
  black: () => `<path d="M-78 -222 Q-80 -312 0 -316 Q80 -312 78 -222 Q60 -280 0 -282 Q-40 -282 -78 -222 Z" fill="#2a1d14" stroke="${OL}" stroke-width="5"/>`,
  none: () => "",
};

const props = {
  quill: `<g transform="translate(0,82) rotate(-30)"><path d="M0 0 L4 -70 Q30 -110 10 -150 Q-14 -100 -4 -70 Z" fill="#fff" stroke="${OL}" stroke-width="4"/></g>`,
  passport: `<g transform="translate(-6,70) rotate(-12)"><rect x="-24" y="-34" width="52" height="68" rx="6" fill="#1f3c88" stroke="${OL}" stroke-width="4"/><circle cx="2" cy="-4" r="11" fill="none" stroke="#e9c46a" stroke-width="3"/><rect x="-12" y="16" width="28" height="4" fill="#e9c46a"/></g>`,
  phone: `<g transform="translate(0,78) rotate(10)"><rect x="-14" y="-30" width="28" height="56" rx="6" fill="#222" stroke="${OL}" stroke-width="3"/><rect x="-9" y="-22" width="18" height="34" rx="2" fill="#7fd8ff"/></g>`,
  scroll: `<g transform="translate(0,86)"><rect x="-34" y="-18" width="68" height="36" rx="4" fill="#f3e2b8" stroke="${OL}" stroke-width="4"/><circle cx="-34" cy="0" r="10" fill="#e5cf98" stroke="${OL}" stroke-width="4"/><circle cx="34" cy="0" r="10" fill="#e5cf98" stroke="${OL}" stroke-width="4"/></g>`,
  letter: `<g transform="translate(0,84) rotate(-8)"><rect x="-30" y="-22" width="60" height="44" rx="4" fill="#fbf6ea" stroke="${OL}" stroke-width="4"/><path d="M-30 -22 L0 4 L30 -22" fill="none" stroke="${OL}" stroke-width="4"/><circle cx="0" cy="4" r="7" fill="#b5322a"/></g>`,
  rifle: `<g transform="translate(0,70) rotate(-18)"><rect x="-6" y="-120" width="12" height="150" rx="4" fill="#6b4226" stroke="${OL}" stroke-width="4"/><rect x="-3" y="-160" width="6" height="50" fill="#555" stroke="${OL}" stroke-width="3"/></g>`,
  fist: "",
  sword: `<g transform="translate(0,80) rotate(-20)"><rect x="-4" y="-150" width="10" height="150" rx="3" fill="#dfe6ee" stroke="${OL}" stroke-width="4"/><rect x="-18" y="-6" width="38" height="10" rx="4" fill="#e9c46a" stroke="${OL}" stroke-width="3"/></g>`,
  bill: `<g transform="translate(0,82) rotate(-10)"><rect x="-34" y="-18" width="68" height="36" rx="4" fill="#cfe8c4" stroke="${OL}" stroke-width="4"/><circle cx="0" cy="0" r="10" fill="none" stroke="#3c7a3c" stroke-width="4"/></g>`,
  sack: `<g transform="translate(0,96)"><path d="M-34 -30 Q-46 30 0 34 Q46 30 34 -30 Q20 -44 0 -42 Q-20 -44 -34 -30 Z" fill="#c9a061" stroke="${OL}" stroke-width="5"/><path d="M-16 -42 Q0 -56 16 -42" fill="none" stroke="${OL}" stroke-width="5"/><text x="0" y="12" text-anchor="middle" font-family="PP" font-weight="800" font-size="34" fill="#5a3d1c">$</text></g>`,
  pick: `<g transform="translate(0,84) rotate(-25)"><rect x="-5" y="-130" width="10" height="140" rx="4" fill="#8a6440" stroke="${OL}" stroke-width="4"/><path d="M-60 -126 Q0 -150 60 -126 L54 -114 Q0 -134 -54 -114 Z" fill="#9aa2ad" stroke="${OL}" stroke-width="4"/></g>`,
  pan: `<g transform="translate(-20,88)"><ellipse cx="0" cy="0" rx="58" ry="16" fill="#7a7f88" stroke="${OL}" stroke-width="5"/><ellipse cx="0" cy="-2" rx="42" ry="9" fill="#6aa6c9"/><g id="PANGOLD">${[[-14, -4], [6, -2], [18, -6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#ffd34d" stroke="#b07a00" stroke-width="2"/>`).join("")}</g></g>`,
  knife: `<g transform="translate(0,84) rotate(-30)"><rect x="-5" y="-10" width="10" height="26" rx="4" fill="#8a5a2b" stroke="${OL}" stroke-width="3"/><path d="M-4 -10 L0 -40 L4 -10 Z" fill="#dfe6ee" stroke="${OL}" stroke-width="3"/></g>`,
  none: "",
};

// origin = feet centre. Height ~ 340 units.
export function chibi(id, o = {}) {
  const coat = o.coat || "#2f5fb3", trim = o.trim || "#f1d27a", skin = o.skin || "#f7d3b2", pants = o.pants || "#ece6d6", boots = o.boots || "#2b2b2b";
  const leg = (x, side) => `<g id="${id}-l${side}" transform="rotate(0,${x},-78)"><rect x="${x - 15}" y="-80" width="30" height="66" rx="12" fill="${pants}" stroke="${OL}" stroke-width="5"/><path d="M${x - 20} -18 Q${x - 22} 2 ${x + (side === "L" ? -2 : 4)} 2 L${x + 22} 2 Q${x + 22} -18 ${x + 14} -20 Z" fill="${boots}" stroke="${OL}" stroke-width="5"/></g>`;
  const arm = (x, side, prop) => `<g id="${id}-a${side}" transform="rotate(0,${x},-158)"><rect x="${x - 15}" y="-166" width="30" height="78" rx="14" fill="${coat}" stroke="${OL}" stroke-width="5"/><circle cx="${x}" cy="-84" r="17" fill="${skin}" stroke="${OL}" stroke-width="5"/>${prop ? `<g transform="translate(${x},-166)">${props[prop]}</g>` : ""}</g>`;
  const mouths = `<g transform="translate(0,-196)">
    <path id="${id}-m0" d="M-18 0 Q0 18 18 0" fill="none" stroke="${OL}" stroke-width="6" stroke-linecap="round"/>
    <path id="${id}-m1" d="M-17 -4 Q0 -8 17 -4 Q14 24 0 26 Q-14 24 -17 -4 Z" fill="#7a2230" stroke="${OL}" stroke-width="5" opacity="0"/>
    <path id="${id}-m2" d="M-18 12 Q0 -6 18 12" fill="none" stroke="${OL}" stroke-width="6" stroke-linecap="round" opacity="0"/>
    <ellipse id="${id}-m3" cx="0" cy="8" rx="12" ry="15" fill="#7a2230" stroke="${OL}" stroke-width="5" opacity="0"/>
  </g>`;
  return `<g id="${id}" transform="translate(0,0) scale(1)" opacity="${o.hidden ? 0 : 1}">
  <ellipse cx="0" cy="2" rx="70" ry="13" fill="#000" opacity=".25"/>
  ${leg(-24, "L")}${leg(24, "R")}
  <g id="${id}-up" transform="translate(0,0) rotate(0,0,-70)">
    ${arm(-70, "L", o.propL)}
    <path d="M-60 -176 Q-74 -110 -66 -72 Q0 -60 66 -72 Q74 -110 60 -176 Q0 -192 -60 -176 Z" fill="${coat}" stroke="${OL}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M0 -180 L0 -70" stroke="${trim}" stroke-width="7"/>${[-150, -124, -98].map((y) => `<circle cx="14" cy="${y}" r="5" fill="${trim}" stroke="${OL}" stroke-width="2"/>`).join("")}
    ${o.collar ? `<path d="M-26 -182 L0 -150 L26 -182" fill="#fff" stroke="${OL}" stroke-width="4"/>` : ""}
    ${arm(70, "R", o.propR)}
    <g id="${id}-hd" transform="translate(0,0) rotate(0,0,-176)">
      <circle cx="0" cy="-232" r="86" fill="${skin}" stroke="${OL}" stroke-width="6"/>
      ${hairs[o.hair || "none"]()}
      <circle cx="-48" cy="-206" r="13" fill="#ff8f8f" opacity=".55"/><circle cx="48" cy="-206" r="13" fill="#ff8f8f" opacity=".55"/>
      <g id="${id}-br" transform="translate(0,0)"><path d="M-46 -262 Q-30 -272 -16 -262" fill="none" stroke="${OL}" stroke-width="6" stroke-linecap="round"/><path d="M16 -262 Q30 -272 46 -262" fill="none" stroke="${OL}" stroke-width="6" stroke-linecap="round"/></g>
      <g id="${id}-ey" transform="translate(0,-232) scale(1,1)"><ellipse cx="-30" cy="0" rx="12" ry="17" fill="${OL}"/><ellipse cx="30" cy="0" rx="12" ry="17" fill="${OL}"/><circle cx="-26" cy="-6" r="4.5" fill="#fff"/><circle cx="34" cy="-6" r="4.5" fill="#fff"/></g>
      ${mouths}
      ${o.glasses ? `<g fill="none" stroke="#222" stroke-width="5"><circle cx="-30" cy="-232" r="22"/><circle cx="30" cy="-232" r="22"/><line x1="-8" y1="-232" x2="8" y2="-232"/></g>` : ""}
      ${o.beard ? `<path d="M-62 -214 Q-60 -150 0 -140 Q60 -150 62 -214 Q40 -184 0 -186 Q-40 -184 -62 -214 Z" fill="${o.beard}" stroke="${OL}" stroke-width="4"/>` : ""}
      ${o.mustache ? `<path d="M-30 -206 Q-14 -216 0 -206 Q14 -216 30 -206 Q14 -198 0 -204 Q-14 -198 -30 -206 Z" fill="#6b4226" stroke="${OL}" stroke-width="3"/>` : ""}
      ${hats[o.hat || "none"](o.hatColor)}
    </g>
  </g>
</g>`;
}

// Talking flag on a pole. origin = pole foot.
export function flagChar(id, kind) {
  const W = 200, H = 128;
  const usa = `<rect x="0" y="0" width="${W}" height="${H}" fill="#fff"/>${[0, 2, 4, 6, 8, 10, 12].map((i) => `<rect x="0" y="${(i * H) / 13}" width="${W}" height="${H / 13}" fill="#c8102e"/>`).join("")}<rect x="0" y="0" width="${W * 0.42}" height="${(H * 7) / 13}" fill="#2d3e8f"/>${[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4].map((c) => `<circle cx="${8 + c * 15.5 + (r % 2) * 7}" cy="${8 + r * 15}" r="3" fill="#fff"/>`).join("")).join("")}`;
  const can = `<rect x="0" y="0" width="${W}" height="${H}" fill="#fff"/><rect x="0" y="0" width="${W / 4}" height="${H}" fill="#d52b1e"/><rect x="${(W * 3) / 4}" y="0" width="${W / 4}" height="${H}" fill="#d52b1e"/><path transform="translate(${W / 2},${H / 2 + 4}) scale(1.05)" d="M0 -38 L7 -24 L16 -28 L12 -8 L26 -18 L28 -10 L38 -12 L32 4 L38 8 L14 24 L18 34 L2 30 L2 44 L-2 44 L-2 30 L-18 34 L-14 24 L-38 8 L-32 4 L-38 -12 L-28 -10 L-26 -18 L-12 -8 L-16 -28 L-7 -24 Z" fill="#d52b1e"/>`;
  const tex = `<rect x="0" y="0" width="${W}" height="${H}" fill="#fff"/><rect x="${W / 3}" y="${H / 2}" width="${(2 * W) / 3}" height="${H / 2}" fill="#bf0a30"/><rect x="0" y="0" width="${W / 3}" height="${H}" fill="#002868"/><path transform="translate(${W / 6},${H / 2}) scale(1.5)" d="M0 -18 L5 -6 L18 -6 L8 2 L12 15 L0 7 L-12 15 L-8 2 L-18 -6 L-5 -6 Z" fill="#fff"/>`;
  const fra = `<rect x="0" y="0" width="${W / 3}" height="${H}" fill="#0055a4"/><rect x="${W / 3}" y="0" width="${W / 3}" height="${H}" fill="#fff"/><rect x="${(2 * W) / 3}" y="0" width="${W / 3}" height="${H}" fill="#ef4135"/>`;
  const gbr = `<rect x="0" y="0" width="${W}" height="${H}" fill="#012169"/><path d="M0 0 L${W} ${H} M${W} 0 L0 ${H}" stroke="#fff" stroke-width="26"/><path d="M0 0 L${W} ${H} M${W} 0 L0 ${H}" stroke="#c8102e" stroke-width="9"/><path d="M${W / 2} 0 V${H} M0 ${H / 2} H${W}" stroke="#fff" stroke-width="40"/><path d="M${W / 2} 0 V${H} M0 ${H / 2} H${W}" stroke="#c8102e" stroke-width="22"/>`;
  const bur = `<rect x="0" y="0" width="${W}" height="${H}" fill="#fbf6ea"/><path d="M14 12 L${W - 14} ${H - 12} M${W - 14} 12 L14 ${H - 12}" stroke="#b5122a" stroke-width="16" stroke-linecap="round"/>${[[40, 34], [70, 52], [130, 52], [160, 34], [40, 94], [70, 76], [130, 76], [160, 94]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#b5122a"/>`).join("")}`;
  const dnk = `<rect x="0" y="0" width="${W}" height="${H}" fill="#c8102e"/><rect x="62" y="0" width="26" height="${H}" fill="#fff"/><rect x="0" y="51" width="${W}" height="26" fill="#fff"/>`;
  const ohi = `<path d="M0 0 H${W} L${W * 0.72} ${H / 2} L${W} ${H} H0 Z" fill="#fff"/>${[0, 2, 4].map((i) => `<path d="M0 ${(i * H) / 5} H${W - (i % 4) * 0} L${W * 0.72 + (W * 0.28 * Math.abs(2.5 - i - 0.5)) / 2.5} ${((i + 1) * H) / 5} H0 Z" fill="#c8102e"/>`).join("")}<path d="M0 0 L${W * 0.5} ${H / 2} L0 ${H} Z" fill="#0b2d6b"/><circle cx="${W * 0.2}" cy="${H / 2}" r="16" fill="#fff"/><circle cx="${W * 0.2}" cy="${H / 2}" r="9" fill="#c8102e"/>`;
  const mic = `<rect x="0" y="0" width="${W}" height="${H}" fill="#0b2d6b"/><circle cx="${W / 2}" cy="${H / 2}" r="34" fill="#4a8ac9" stroke="#e9c46a" stroke-width="7"/><path d="M${W / 2 - 16} ${H / 2 + 12} L${W / 2} ${H / 2 - 16} L${W / 2 + 16} ${H / 2 + 12} Z" fill="#e9c46a"/>`;
  const mex = `<rect x="0" y="0" width="${W / 3}" height="${H}" fill="#006847"/><rect x="${W / 3}" y="0" width="${W / 3}" height="${H}" fill="#fff"/><rect x="${(2 * W) / 3}" y="0" width="${W / 3}" height="${H}" fill="#ce1126"/>`;
  const esp = `<rect x="0" y="0" width="${W}" height="${H}" fill="#c60b1e"/><rect x="0" y="${H / 4}" width="${W}" height="${H / 2}" fill="#ffc400"/><rect x="40" y="46" width="26" height="34" rx="4" fill="#c60b1e" stroke="#ad1519" stroke-width="3"/>`;
  const pri = `<rect x="0" y="0" width="${W}" height="${H}" fill="#fff"/>${[0, 2, 4].map((i) => `<rect x="0" y="${(i * H) / 5}" width="${W}" height="${H / 5}" fill="#ed0000"/>`).join("")}<path d="M0 0 L${W * 0.48} ${H / 2} L0 ${H} Z" fill="#0050f0"/><path transform="translate(${W * 0.16},${H / 2}) scale(1.3)" d="M0 -18 L5 -6 L18 -6 L8 2 L12 15 L0 7 L-12 15 L-8 2 L-18 -6 L-5 -6 Z" fill="#fff"/>`;
  const cub = `<rect x="0" y="0" width="${W}" height="${H}" fill="#fff"/>${[0, 2, 4].map((i) => `<rect x="0" y="${(i * H) / 5}" width="${W}" height="${H / 5}" fill="#002a8f"/>`).join("")}<path d="M0 0 L${W * 0.48} ${H / 2} L0 ${H} Z" fill="#cf142b"/><path transform="translate(${W * 0.16},${H / 2}) scale(1.3)" d="M0 -18 L5 -6 L18 -6 L8 2 L12 15 L0 7 L-12 15 L-8 2 L-18 -6 L-5 -6 Z" fill="#fff"/>`;
  const rus = `<rect x="0" y="0" width="${W}" height="${H / 3}" fill="#fff"/><rect x="0" y="${H / 3}" width="${W}" height="${H / 3}" fill="#0039a6"/><rect x="0" y="${(2 * H) / 3}" width="${W}" height="${H / 3}" fill="#d52b1e"/>`;
  const st = (x, y, r) => `<path transform="translate(${x},${y}) scale(${r / 18})" d="M0 -18 L5 -6 L18 -6 L8 2 L12 15 L0 7 L-12 15 L-8 2 L-18 -6 L-5 -6 Z" fill="#ffb612"/>`;
  const grl = `<rect x="0" y="0" width="${W}" height="${H / 2}" fill="#fff"/><rect x="0" y="${H / 2}" width="${W}" height="${H / 2}" fill="#d00c33"/><path d="M${W * 0.375 - 42} ${H / 2} A42 42 0 0 1 ${W * 0.375 + 42} ${H / 2} Z" fill="#d00c33"/><path d="M${W * 0.375 - 42} ${H / 2} A42 42 0 0 0 ${W * 0.375 + 42} ${H / 2} Z" fill="#fff"/>`;
  const eu = `<rect x="0" y="0" width="${W}" height="${H}" fill="#003399"/>${[...Array(12)].map((_, i) => st(W / 2 + 40 * Math.cos(i * Math.PI / 6), H / 2 + 40 * Math.sin(i * Math.PI / 6), 7).replace("#ffb612", "#ffcc00")).join("")}`;
  const ak = `<rect x="0" y="0" width="${W}" height="${H}" fill="#0f204b"/>${[[24, 98], [46, 92], [64, 96], [84, 92], [92, 112], [120, 112], [124, 88]].map(([x, y]) => st(x, y, 7)).join("")}${st(170, 24, 11)}`;
  return `<g id="${id}" transform="translate(0,0) scale(1)" opacity="0">
  <rect x="-7" y="-330" width="14" height="330" rx="6" fill="#8a8f98" stroke="${OL}" stroke-width="4"/><circle cx="0" cy="-334" r="11" fill="#e9c46a" stroke="${OL}" stroke-width="4"/>
  <g id="${id}-wv" transform="translate(0,0) skewY(0)">
    <g transform="translate(6,-320)">
      <g>${kind === "grl" ? grl : kind === "eu" ? eu : kind === "rus" ? rus : kind === "ak" ? ak : kind === "esp" ? esp : kind === "pri" ? pri : kind === "cub" ? cub : kind === "usa" ? usa : kind === "mex" ? mex : kind === "tex" ? tex : kind === "fra" ? fra : kind === "ohi" ? ohi : kind === "mic" ? mic : kind === "dnk" ? dnk : kind === "bur" ? bur : kind === "gbr" ? gbr : can}</g>
      <rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="${OL}" stroke-width="5"/>
      <g id="${id}-ey" transform="translate(${W / 2},${H / 2 - 6}) scale(1,1)"><ellipse cx="-26" cy="0" rx="16" ry="20" fill="#fff" stroke="${OL}" stroke-width="4"/><ellipse cx="26" cy="0" rx="16" ry="20" fill="#fff" stroke="${OL}" stroke-width="4"/><circle cx="-22" cy="4" r="8" fill="${OL}"/><circle cx="30" cy="4" r="8" fill="${OL}"/></g>
      <g transform="translate(${W / 2},${H / 2 + 30})"><path id="${id}-m0" d="M-16 -4 Q0 12 16 -4" fill="none" stroke="${OL}" stroke-width="6" stroke-linecap="round"/><path id="${id}-m1" d="M-15 -6 Q0 -9 15 -6 Q12 16 0 18 Q-12 16 -15 -6 Z" fill="#7a2230" stroke="${OL}" stroke-width="4" opacity="0"/><path id="${id}-m2" d="M-16 8 Q0 -6 16 8" fill="none" stroke="${OL}" stroke-width="6" stroke-linecap="round" opacity="0"/></g>
      <g id="${id}-aR" transform="rotate(0,${W},${H / 2})"><path d="M${W} ${H / 2} Q${W + 30} ${H / 2 + 6} ${W + 46} ${H / 2 + 30}" fill="none" stroke="${OL}" stroke-width="7" stroke-linecap="round"/><circle cx="${W + 48}" cy="${H / 2 + 34}" r="12" fill="#fff" stroke="${OL}" stroke-width="5"/></g>
    </g>
  </g>
</g>`;
}

// Round avatar badge with a chibi head (like the ref's circular avatars on the map).
export function avatar(id, o, ring) {
  return `<g id="${id}" transform="translate(0,0) scale(1)" opacity="0"><circle r="100" fill="#e9eef5" stroke="${ring}" stroke-width="12"/><clipPath id="${id}-c"><circle r="94"/></clipPath><g clip-path="url(#${id}-c)"><g transform="translate(0,175) scale(.78)">${chibi(id + "h", { ...o, hidden: false })}</g></g></g>`;
}

export function bubble(id, text, w = 380, tail = "bl") {
  const h = 92, tx = tail === "bl" ? 40 : w - 70;
  return `<g id="${id}" transform="translate(0,0) scale(1)" opacity="0"><path d="M0 0 H${w} Q${w + 16} 0 ${w + 16} 16 V${h} Q${w + 16} ${h + 16} ${w} ${h + 16} H${tx + 40} L${tx + 6} ${h + 52} L${tx + 14} ${h + 16} H0 Q-16 ${h + 16} -16 ${h} V16 Q-16 0 0 0 Z" fill="#fff" stroke="${OL}" stroke-width="6"/><text x="${w / 2}" y="${h / 2 + 22}" text-anchor="middle" font-family="PP" font-weight="800" font-size="46" fill="#1a1a1a">${text}</text></g>`;
}
