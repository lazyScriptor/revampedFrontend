#!/usr/bin/env node
// Makes the still pictures of Gee in public/gee/ from src/features/gee/mascot.js. Run after changing him:
//   node scripts/gee-stills.mjs        (needs Google Chrome; set CHROME to its path if it is elsewhere)
// Each picture is cropped to what it shows; src/features/gee/Gee.tsx places it by the same numbers.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = new URL('..', import.meta.url).pathname.replace(/%20/g, ' ')
const views = JSON.parse(readFileSync(join(root, 'src/features/gee/views.json'), 'utf8'))
const gee = readFileSync(join(root, 'src/features/gee/mascot.js'), 'utf8').replace(/export (class|const)/g, '$1')
const dir = mkdtempSync(join(tmpdir(), 'gee-'))
writeFileSync(join(dir, 'x.html'), `<body><script>${gee}
let seed = 7; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
const out = {}
for (const [name, { mode, at, view }] of Object.entries(${JSON.stringify(views)})) {
  MODES[mode].still = at
  const g = new Gee(document.createElement('div'), { size: 400, mode, still: true })
  const s = g.svg; s.setAttribute('viewBox', view.join(' ')); s.setAttribute('width', view[2]); s.setAttribute('height', view[3]); for (const a of ['style', 'role', 'aria-label']) s.removeAttribute(a)
  s.querySelectorAll('[opacity="0"],[opacity="0.00"]').forEach((n) => n.remove()); s.querySelectorAll('[style*="none"]').forEach((n) => n.remove()); s.querySelectorAll('[data-p]').forEach((n) => n.removeAttribute('data-p')); s.querySelectorAll('[style=""]').forEach((n) => n.removeAttribute('style'))
  out[name] = new XMLSerializer().serializeToString(s).replace(/\\n\\s*/g, '')
}
document.body.innerHTML = ''; const p = document.createElement('pre'); p.textContent = 'GEE' + btoa(unescape(encodeURIComponent(JSON.stringify(out)))) + 'EEG'; document.body.append(p)
</script>`)
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const dom = execFileSync(chrome, ['--headless=new', '--disable-gpu', `--user-data-dir=${join(dir, 'c')}`, '--dump-dom', pathToFileURL(join(dir, 'x.html')).href], { encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] })
const found = dom.match(/GEE([A-Za-z0-9+/=]+)EEG/)
if (!found) throw new Error('Chrome gave no pictures back')
mkdirSync(join(root, 'public/gee'), { recursive: true })
for (const [name, svg] of Object.entries(JSON.parse(Buffer.from(found[1], 'base64').toString('utf8')))) { writeFileSync(join(root, `public/gee/${name}.svg`), svg); console.log(`${name}.svg ${(svg.length / 1024).toFixed(1)} kB`) }
