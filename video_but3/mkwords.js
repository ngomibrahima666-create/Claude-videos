// node mkwords.js stt.json  -> words.json
const fs = require('fs');
const segs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).segments;
// nombres écrits en chiffres par la transcription -> mots du script
const SPLIT = { '68e': ['soixante-huitième'], '2': ['deux'], '0': ['zéro'], '3': ['trois', 'à'] };
const DROP = [];
const out = [];
for (let i = 0; i < segs.length; i++) {
  const s = segs[i];
  if (SPLIT[s.text]) {
    const st = s.start, en = s.end, parts = SPLIT[s.text], d = (en - st) / parts.length;
    parts.forEach((p, k) => out.push({ w: p, start: st + k * d, end: st + (k + 1) * d }));
    continue;
  }
  out.push({ w: s.text, start: s.start, end: s.end });
}
fs.writeFileSync('words.json', JSON.stringify(out));
console.log(out.length, 'mots');
