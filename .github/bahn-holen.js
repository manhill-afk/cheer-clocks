// bahn-holen.js [datei] - holt die Bahndaten der ISS von CelesTrak, Standard: iss.csv daneben. Vor jedem Veroeffentlichen: node public/bahn-holen.js
// Im oeffentlichen Repo ruft iss.yml es alle fuenf Tage auf. CelesTrak bittet darum, nicht oefter zu fragen als noetig: Ist die Datei jung genug, passiert nichts.
'use strict';
const fs = require('fs'), path = require('path');
const ZIEL = path.resolve(process.argv[2] || path.join(__dirname, 'iss.csv')), alt = fs.existsSync(ZIEL) ? fs.readFileSync(ZIEL, 'utf8') : '';
const zeit = s => Date.parse((/,(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)/.exec(s) || [])[1] + 'Z'), tage = s => (Date.now() - zeit(s)) / 864e5;
(async () => {
  if (alt && tage(alt) < 1) { console.log('Noch frisch: ' + tage(alt).toFixed(1) + ' Tage alt'); return; }
  const r = await fetch('https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=CSV', { headers: { 'User-Agent': 'clock-site-build/1.0' }, signal: AbortSignal.timeout(20000) });
  const s = (await r.text()).replace(/\r\n/g, '\n');
  if (!r.ok || s.length > 2000 || !/^OBJECT_NAME,.*\nISS \(ZARYA\),.*,25544,/.test(s) || !(tage(s) > -2 && tage(s) < 30)) throw new Error('Antwort passt nicht: ' + r.status + ' ' + s.slice(0, 120));
  if (alt && zeit(s) <= zeit(alt)) { console.log('CelesTrak hat nichts Neueres, ' + tage(alt).toFixed(1) + ' Tage alt'); return; }
  fs.writeFileSync(ZIEL, s);
  console.log('Neu: ' + new Date(zeit(s)).toISOString().slice(0, 16) + ' Weltzeit');
})().catch(e => { console.error('Bahndaten nicht geholt: ' + e.message); process.exit(1); });
