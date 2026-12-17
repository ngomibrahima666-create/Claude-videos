// node mkwords.js stt.json  -> words.json
const fs = require('fs');
const segs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).segments;
const SPLIT = { '47e': ['quarante-septième'], '2': ['deux', 'à'], '3': ['trois', 'à'], '0': ['zéro'], '10': ['dix'], '21': ['vingt', 'et', 'un'], '15': ['quinze'], '8': ['huit'] };
const MERGE = [];   // mots composés coupés par la transcription
const out = [];
for (let i = 0; i < segs.length; i++) {
  const s = segs[i];
  const m = MERGE.find(([a, b]) => s.text.toLowerCase() === a && segs[i + 1] && segs[i + 1].text.toLowerCase() === b);
  if (m) { out.push({ w: m.join('-'), start: s.start, end: segs[i + 1].end }); i++; continue; }
  if (SPLIT[s.text]) { const parts = SPLIT[s.text], d = (s.end - s.start) / parts.length; parts.forEach((p, k) => out.push({ w: p, start: s.start + k * d, end: s.start + (k + 1) * d })); continue; }
  out.push({ w: s.text, start: s.start, end: s.end });
}
fs.writeFileSync('words.json', JSON.stringify(out));
console.log(out.length, 'mots');
