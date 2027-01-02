/* eslint-disable no-unused-vars */ // Gee, the mascot. Same file as docs/MASCOT/gee.js and the website's src/lib/gee.js, apart from this line. Change all three.
// Gee, the GearGrid mascot. A soft gear with one piece that goes out and comes back, like a rented machine.
// Piece out: the gap makes him a G. Piece home: he is whole. His eyes never leave it.
//
// One rig (what can move) and modes (what it does). A new action is a new entry in MODES;
// the drawing never changes. Play one with gee.set('paid'). Plain SVG, no libraries, so the web app can use it as it is.

const TAU = Math.PI * 2
const rad = (d) => (d * Math.PI) / 180
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) }
const mix = (a, b, t) => a + (b - a) * t
const f1 = (n) => n.toFixed(1), f2 = (n) => n.toFixed(2)
const NS = 'http://www.w3.org/2000/svg'
let uid = 0

/** A damped spring: everything that moves goes through one, so nothing starts or stops dead. */
class Spring {
  constructor(v = 0, stiff = 120, damp = 14) { this.v = v; this.to = v; this.s = 0; this.k = stiff; this.c = damp }
  step(dt) { this.s += (this.k * (this.to - this.v) - this.c * this.s) * dt; this.v += this.s * dt }
}

// ── shape ──
const RO = 138, RI = 90, BALL = 83
const GAP = rad(-49)                                   // where the gap starts; it ends at the bar of the G
const BAR = { x: 30, top: 5, bottom: 41 }
const PIECE = { a0: rad(-47.4), a1: rad(0), a: rad(-23.6), r: 114, size: 29 }
const HOME = { x: Math.cos(PIECE.a) * PIECE.r, y: Math.sin(PIECE.a) * PIECE.r }

/** Points along a closed outline, and how close each one is to a corner (corners are rounded most). */
function outline(parts, soft) {
  const pts = [], ends = []
  for (const part of parts) { pts.push(...part); ends.push(pts.length - 1) }
  const N = pts.length
  const corner = pts.map((_, i) => Math.max(...ends.map((c) => { const d = Math.min(Math.abs(i - c), N - Math.abs(i - c)); return Math.exp(-((d / soft) ** 2)) })))
  return { pts, corner, N }
}
/** Round an outline like clay: wide averaging at the corners, a whisper everywhere else. */
function clay(raw, corner, N, most) {
  const out = new Float32Array(N * 2)
  for (let i = 0; i < N; i++) {
    const sig = 0.9 + corner[i] * (typeof most === 'number' ? most : most(i)), k = Math.ceil(sig * 2.2); let sx = 0, sy = 0, sw = 0
    for (let j = -k; j <= k; j++) { const n = ((i + j + N) % N) * 2, g = Math.exp(-(j * j) / (2 * sig * sig)); sx += raw[n] * g; sy += raw[n + 1] * g; sw += g }
    out[i * 2] = sx / sw; out[i * 2 + 1] = sy / sw
  }
  return out
}
const STEP = 4.2
const arc = (from, to, r, edge) => { const n = Math.ceil((Math.abs(to - from) * r) / STEP); return Array.from({ length: n + 1 }, (_, i) => ({ a: mix(from, to, i / n), edge })) }
const cap = (a, r0, r1) => { const n = Math.ceil(Math.abs(r1 - r0) / STEP); return Array.from({ length: n }, (_, i) => ({ a, edge: 2, r: mix(r0, r1, (i + 1) / (n + 1)) })) }
const line = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / STEP); return Array.from({ length: n }, (_, i) => { const x = mix(x0, x1, (i + 1) / (n + 1)), y = mix(y0, y1, (i + 1) / (n + 1)); return { a: Math.atan2(y, x), edge: 2, r: Math.hypot(x, y) } }) }

const barOut = Math.asin(BAR.top / RO), barIn = Math.asin(BAR.bottom / RI)
const BODY = outline([
  arc(GAP, barOut - TAU, RO, 0),
  line(RO * Math.cos(barOut), BAR.top, BAR.x, BAR.top),
  line(BAR.x, BAR.top, BAR.x, BAR.bottom),
  line(BAR.x, BAR.bottom, RI * Math.cos(barIn), BAR.bottom),
  arc(barIn - TAU, GAP, RI, 1),
  cap(GAP, RI, RO),
], 7)
const BIT = outline([arc(PIECE.a1, PIECE.a0, RO, 0), cap(PIECE.a0, RO, RI), arc(PIECE.a0, PIECE.a1, RI, 1), cap(PIECE.a1, RI, RO)], 6)

const wallPath = `M${f1(80 * Math.cos(barIn - 0.1))} ${f1(80 * Math.sin(barIn - 0.1))}A80 80 0 1 1 ${f1(80 * Math.cos(GAP - 0.32))} ${f1(80 * Math.sin(GAP - 0.32))}`

const ringPath = (r, half, side) => { const a = side > 0 ? 0 : Math.PI; return `M${f1(r * Math.cos(a - half))} ${f1(r * Math.sin(a - half))}A${f1(r)} ${f1(r)} 0 0 1 ${f1(r * Math.cos(a + half))} ${f1(r * Math.sin(a + half))}` }
const RED = '#DF6F55'

export class Gee {
  constructor(el, { size = 480, mode = 'rest', tiny = size < 64, still = false, on = {} } = {}) {
    this.el = el; this.teeth = tiny ? 8 : 10; this.tiny = tiny; this.on = on
    this.t = 0; this.last = 0; this.running = false
    // the rig
    this.springs = []
    const sp = (name, v, k, c) => { this[name] = new Spring(v, k, c); this.springs.push(this[name]) }
    sp('turn', 0, 95, 9)                               // teeth, in teeth
    sp('lookX', 0, 70, 13); sp('lookY', 0, 70, 13)
    sp('ballX', 0, 90, 9); sp('ballY', 0, 90, 9)
    sp('lid', 1, 620, 42)                              // 1 open, 0 shut
    sp('squash', 0, 170, 11)
    sp('lean', 0, 60, 9)                               // degrees, from his foot
    sp('tuck', 0, 260, 15)                             // the piece pressed in (-) or out (+) of its place
    sp('loose', 0, 130, 15)                            // 0 a piece of the ring, 1 a small gear of its own
    sp('spin', 0, 90, 10)                              // the small gear, in radians
    sp('gold', 0, 90, 16); sp('hurt', 0, 150, 22); sp('crack', 0, 120, 17)       // the piece as a coin, or broken
    sp('seen', 1, 90, 17)                              // the piece there (1) or missing (0)
    sp('deep', 1, 12, 7)                               // how deep he breathes
    this.at = { ...HOME, z: 1 }; this.shake = 0; this.flip = 1; this.roll = 0
    this.face = 'open'; this.waves = []; this.beads = []; this.rings = []; this.bubbles = []
    this.nextBlink = 1.6; this.blinkUntil = 0; this.pointer = null
    this.set(mode)
    if (still) this.freeze()
    this.build(size); this.draw()
  }

  /** Play a mode. Actions that end go on to what follows them (`then`). */
  set(mode) {
    const from = this.playing
    if (MODES[mode].clears?.(from) && this.mode !== 'clear' && this.seen.v > 0.1 && from) { this.mode = 'clear'; this.c = 0; this.next = mode; this.seen.to = 0; this.outline = false; return this }
    this.mode = this.playing = mode; this.c = 0; this.m = { tick: this.t + 0.8, look: this.t + 0.8 }
    this.from = { ...this.at }; this.ease = 0
    this.lean.to = 0; this.hurt.to = this.crack.to = this.gold.to = 0; this.seen.to = 1; this.deep.to = 1; this.outline = false; this.flip = 1
    this.beads.forEach((b) => (b.end ??= this.t))
    MODES[mode].start?.(this, from)
    return this
  }
  /** The moment that tells the action best, for places where he should not move. */
  freeze() { if (this.mode === 'clear') { this.seen.v = 0; this.set(this.next) } const M = MODES[this.mode]; for (let i = 0; i < (M.still ?? 2) * 120; i++) { this.nextBlink = this.t + 1; if (this.face === 'open' && !this.swap) this.blinkUntil = 0; this.step(1 / 120) } return this }

  build(size) {
    const id = `g${++uid}`, s = document.createElementNS(NS, 'svg')
    for (const [k, v] of Object.entries({ viewBox: '-215 -205 430 430', width: size, height: size, role: 'img', 'aria-label': 'Gee, the GearGrid mascot' })) s.setAttribute(k, v)
    s.style.overflow = 'visible'
    const eye = (n) => `<g data-p="e${n}"><rect/><path fill="none" stroke="#17383A" stroke-width="9" stroke-linecap="round"/><circle fill="#fff"/></g>`
    const ball3 = (k, a, b, c) => `<radialGradient id="${id}${k}" cx=".34" cy=".26" r=".95"><stop offset="0" stop-color="${a}"/><stop offset=".42" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`
    s.innerHTML = `
      <defs>
        <radialGradient id="${id}b" gradientUnits="userSpaceOnUse" cx="-58" cy="-78" r="262"><stop offset="0" stop-color="#FFD27A"/><stop offset=".36" stop-color="#F9B23F"/><stop offset=".74" stop-color="#EE9A22"/><stop offset="1" stop-color="#CF7A10"/></radialGradient>
        <radialGradient id="${id}f" cx=".38" cy=".3" r=".82"><stop offset="0" stop-color="#FFFDF6"/><stop offset=".6" stop-color="#FFF0CF"/><stop offset="1" stop-color="#EBC98D"/></radialGradient>
        ${ball3('k', '#7CCDBF', '#3B9C90', '#1F655F')}${ball3('o', '#FFF0B0', '#FFD04A', '#D99A12')}${ball3('r', '#FFB59F', '#E67E62', '#B5492F')}
        <radialGradient id="${id}l" cx=".56" cy=".6" r=".62"><stop offset=".72" stop-color="#8A5A18" stop-opacity="0"/><stop offset="1" stop-color="#8A5A18" stop-opacity=".42"/></radialGradient>
        <radialGradient id="${id}s"><stop offset="0" stop-color="#17383A" stop-opacity=".30"/><stop offset=".55" stop-color="#17383A" stop-opacity=".13"/><stop offset="1" stop-color="#17383A" stop-opacity="0"/></radialGradient>
        <clipPath id="${id}c"><circle r="${BALL}"/></clipPath>
      </defs>
      <ellipse data-p="shadow" cy="176" rx="118" ry="17" fill="url(#${id}s)"/>
      <ellipse data-p="shadow2" cy="176" rx="34" ry="7" fill="url(#${id}s)"/>
      <g data-p="around" fill="none" stroke-linecap="round"/>
      <g data-p="all">
        <path data-p="wall" d="${wallPath}" fill="none" stroke="#B66C10" stroke-width="26"/>
        <g data-p="ball">
          <circle r="${BALL}" fill="url(#${id}f)"/>
          <g data-p="eyes" fill="#17383A">${eye(0)}${eye(1)}</g>
          <g clip-path="url(#${id}c)"><circle data-p="lip" r="${BALL + 4}" fill="url(#${id}l)"/><rect data-p="barshade" x="${BAR.x - 3}" y="${BAR.top + 9}" width="90" height="${BAR.bottom - BAR.top}" rx="18" fill="#8A5A18" opacity=".17"/></g>
        </g>
        <path data-p="body" fill="url(#${id}b)"/>
        <g fill="none" stroke="#FFF4D8" stroke-linecap="round" stroke-width="10" opacity=".55"><path data-p="shine"/><path data-p="shine2"/></g>
        <path data-p="empty" fill="#17383A" fill-opacity=".05" stroke="#17383A" stroke-width="4" stroke-dasharray="11 9" stroke-linecap="round" opacity="0"/>
        <g data-p="piece">
          <path data-p="bit" fill="url(#${id}k)" fill-rule="evenodd"/><path data-p="coin" fill="url(#${id}o)"/><circle data-p="rim" r="19" fill="none" stroke="#C98A0C" stroke-width="3.5"/><path data-p="broken" fill="url(#${id}r)" fill-rule="evenodd"/>
          <path data-p="crack" d="M5 -31L-5 -14L7 -5M-5 7L5 17L-3 31" fill="none" stroke="#5E1F12" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          <path data-p="glint" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
        </g>
      </g>`
    this.p = {}; s.querySelectorAll('[data-p]').forEach((n) => { this.p[n.dataset.p] = n })
    if (this.tiny) for (const n of ['shine', 'shine2', 'glint', 'lip', 'barshade', 'shadow', 'shadow2', 'rim']) { this.p[n].remove(); this.p[n] = null }
    this.svg = s; this.el.append(s)
  }

  // ── what a touch does: the three slowest wobbles of a water drop (ω² ∝ m(m-1)(m+2)) ──
  wobble(angle, power) { this.waves.push({ a: angle, p: power, t: 0 }); if (this.waves.length > 5) this.waves.shift() }
  bump(a) {
    let d = 0
    for (const w of this.waves) d -= w.p * (9 * Math.exp(-3.4 * w.t) * Math.cos(15 * w.t) * Math.cos(2 * (a - w.a)) + 5.5 * Math.exp(-4.6 * w.t) * Math.cos(29 * w.t) * Math.cos(3 * (a - w.a)) + 3 * Math.exp(-6 * w.t) * Math.cos(45 * w.t) * Math.cos(4 * (a - w.a)))
    return d
  }
  poke(angle = rad(-120)) {
    this.wobble(angle, 1); this.squash.s += 1.5; this.tuck.s += 130
    this.ballX.s -= Math.cos(angle) * 190; this.ballY.s -= Math.sin(angle) * 190
    this.smileUntil = this.t + 1.4; this.on.poke?.()
  }
  // ── small gestures the modes are made of ──
  tick(power = 0.08) { this.turn.to += 1; this.wobble(rad(90), power); this.on.tick?.() }
  ticking(every, power) { if (this.t > this.m.tick) { this.tick(power); this.m.tick = this.t + every } }
  blink(len = 0.11) { this.blinkUntil = this.t + len }
  look(x, y) { this.lookX.to = clamp(x, -1, 1); this.lookY.to = clamp(y, -1, 1) }
  watch(at = this.at) { this.look(at.x / 165, at.z < 0 ? -0.75 : (at.y - 10) / 125) }
  glance(every = 1.3) {
    if (this.pointer) this.look(this.pointer.x, this.pointer.y)
    else if (this.t > this.m.look) { const away = Math.random() > 0.5; this.look(away ? (Math.random() * 2 - 1) * 0.6 : 0, away ? (Math.random() - 0.5) * 0.5 : 0); this.m.look = this.t + every + Math.random() * 1.6 }
  }
  feel(want) {                                          // change eyes behind a blink
    if (this.t < (this.smileUntil ?? 0)) want = 'glad'
    if (want !== this.face && !this.swap) { this.swap = this.t + 0.07; this.blinkUntil = this.t + 0.1 }
    if (this.swap && this.t > this.swap) { this.face = want; this.swap = 0 }
  }
  leave() { this.loose.to = 1; this.tuck.to = 0; this.tuck.s += 150; this.wobble(PIECE.a, -0.55); this.squash.s -= 0.5; this.on.leave?.() }
  arrive() { this.loose.to = 0; this.tuck.s -= 210; this.wobble(PIECE.a, 0.75); this.squash.s += 0.9; this.ballX.s -= 70; this.ballY.s += 40; this.on.arrive?.() }
  /** True once, the first time the action passes `s` seconds. */
  once(s, key = s) { if (this.c >= s && !this.m[key]) { this.m[key] = true; return true } return false }

  /** Round him on a tilted path, in front first, then behind. 0 and 1 are home. */
  orbit(u) {
    const go = mix(u, smooth(u), 0.45), a = rad(-27) + go * TAU, tilt = rad(-9)
    const ex = 186 * Math.cos(a), ey = 104 * Math.sin(a), ox = ex * Math.cos(tilt) - ey * Math.sin(tilt), oy = 16 + ex * Math.sin(tilt) + ey * Math.cos(tilt)
    // slips away gently, is drawn in quickly at the end
    const w = u < 0.15 ? smooth(u / 0.15) : u > 0.86 ? 1 - ((u - 0.86) / 0.14) ** 2.4 : 1
    return { x: mix(HOME.x, ox, w), y: mix(HOME.y, oy, w), z: mix(1, Math.sin(a), u < 0.5 ? smooth(u / 0.05) : u > 0.95 ? 1 - smooth((u - 0.95) / 0.03) : 1) }
  }

  frame = (now) => {
    if (!this.running) return
    const dt = clamp((now - this.last) / 1000, 0, 0.05); this.last = now
    this.step(dt); this.draw(); requestAnimationFrame(this.frame)
  }
  step(dt) {
    this.t += dt; this.c += dt; this.shake = 0
    const M = MODES[this.mode], spot = M.run(this, dt) ?? null
    // the piece: where the mode puts it, reached smoothly from wherever it was
    this.ease = Math.min(1, this.ease + dt / 0.5)
    const r = PIECE.r + this.tuck.v, to = spot ?? { x: Math.cos(PIECE.a) * r, y: Math.sin(PIECE.a) * r, z: 1 }, e = smooth(this.ease)
    this.at = { x: mix(this.from.x, to.x, e), y: mix(this.from.y, to.y, e), z: mix(this.from.z, to.z, e), s: mix(this.from.s ?? 1, to.s ?? 1, e) }

    const { t } = this
    if (t > this.nextBlink) { if (this.face === 'open') this.blink(); this.nextBlink = t + (Math.random() < 0.18 ? 0.28 : 2.6 + Math.random() * 3.2) }
    this.lid.to = this.shut || t < this.blinkUntil ? 0 : this.wide ?? 1; this.wide = undefined
    for (let i = 0, h = dt / 3; i < 3; i++) for (const s of this.springs) s.step(h)
    for (const w of this.waves) w.t += dt
    this.waves = this.waves.filter((w) => w.t < 2.2)
    this.rings = this.rings.filter((q) => t - q < 0.9); this.bubbles = this.bubbles.filter((q) => t - q.t < 3.4); this.beads = this.beads.filter((q) => !q.end || t - q.end < 0.35)
    if (M.len && this.c >= M.len) { this.on.done?.(this.playing); this.set(M.then ?? 'rest') }
  }
  start() { if (!this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(this.frame) } return this }
  stop() { this.running = false; return this }

  draw() {
    const { p, t, at } = this
    // breathing: in a little faster than out, as at rest
    const b = (t % 5.2) / 5.2, breath = (b < 0.42 ? smooth(b / 0.42) : 1 - smooth((b - 0.42) / 0.58)) * this.deep.v
    const phase = (this.turn.v * TAU) / this.teeth + PIECE.a, high = this.tiny ? 15 : 10.5
    const wave = (a) => Math.tanh(1.9 * Math.cos(this.teeth * (a - phase))) / Math.tanh(1.9)
    const wob = (a) => this.bump(a) + breath * 2.4
    const path = (xy, N, x = 0, y = 0) => { let d = `M${f1(xy[0] + x)} ${f1(xy[1] + y)}`; for (let i = 1; i < N; i++) d += `L${f1(xy[i * 2] + x)} ${f1(xy[i * 2 + 1] + y)}`; return d + 'Z' }
    const m = clamp(this.loose.v, 0, 1.15), m1 = Math.min(m, 1), seen = clamp(this.seen.v, 0, 1)

    // the body
    let raw = new Float32Array(BODY.N * 2)
    BODY.pts.forEach((q, i) => {
      const w = wob(q.a)
      const r = q.edge === 0 ? RO + high * wave(q.a) + w : q.edge === 1 ? RI + w * 0.35 : q.r + w * 0.6 * clamp((q.r - 40) / 60, 0, 1)
      raw[i * 2] = Math.cos(q.a) * r; raw[i * 2 + 1] = Math.sin(q.a) * r
    })
    const open = Math.max(m1, 1 - seen)
    p.body.setAttribute('d', path(clay(raw, BODY.corner, BODY.N, (i) => (Math.abs(BODY.pts[i].a - GAP) < 0.4 ? mix(1.5, 3.6, open) : 2.1)), BODY.N))

    // the piece: part of the ring at home, a small gear of its own when out
    const N = BIT.N
    raw = new Float32Array(N * 2)
    BIT.pts.forEach((q, i) => {
      const w = wob(q.a)
      const r = q.edge === 0 ? RO + high * wave(q.a) + w : q.edge === 1 ? RI + w * 0.35 : q.r + w * 0.6
      raw[i * 2] = Math.cos(q.a) * r - HOME.x; raw[i * 2 + 1] = Math.sin(q.a) * r - HOME.y
    })
    const home = clay(raw, BIT.corner, N, 1.2), size = PIECE.size * (this.tiny ? 1.25 : 1), gold = clamp(this.gold.v, 0, 1), hurt = clamp(this.hurt.v, 0, 1), spin = this.spin.v + this.roll
    p.empty.setAttribute('opacity', f2(this.outline ? 0.75 * (1 - seen) : 0)); if (this.outline) { p.empty.setAttribute('d', path(home, N, HOME.x, HOME.y)); p.empty.setAttribute('stroke-dashoffset', f1(-t * 9)) }
    for (let i = 0; i < N; i++) {
      const a = Math.atan2(home[i * 2 + 1], home[i * 2]), r = size + 3.9 * (1 - gold) * (Math.tanh(1.1 * Math.cos(6 * (a - spin))) / 0.8)
      home[i * 2] = mix(home[i * 2], Math.cos(a) * r, m); home[i * 2 + 1] = mix(home[i * 2 + 1], Math.sin(a) * r, m)
    }
    const hole = 8.5 * m1, shape = path(home, N), holed = shape + (hole > 0.5 ? `M${f1(hole)} 0A${f1(hole)} ${f1(hole)} 0 1 0 ${f1(-hole)} 0A${f1(hole)} ${f1(hole)} 0 1 0 ${f1(hole)} 0Z` : '')
    p.bit.setAttribute('d', holed); p.bit.setAttribute('opacity', gold > 0.97 ? 0 : 1)
    p.coin.setAttribute('d', shape); p.coin.setAttribute('opacity', f2(gold)); p.rim?.setAttribute('opacity', f2(gold * m1)); p.broken.setAttribute('d', holed); p.broken.setAttribute('opacity', f2(hurt))
    const split = clamp(this.crack.v, 0, 1); p.crack.setAttribute('opacity', f2(hurt * m1)); p.crack.setAttribute('stroke-width', f1(5.5 * split)); if (split < 0.06) p.crack.setAttribute('opacity', 0); p.crack.setAttribute('transform', `rotate(${f1((spin * 180) / Math.PI)})`)
    const near = mix(1, (0.84 + 0.2 * at.z) * (at.s ?? 1), m1)
    p.piece.setAttribute('transform', `translate(${f2(at.x)} ${f2(at.y)}) scale(${f2(near * this.flip)} ${f2(near)})`); p.piece.setAttribute('opacity', f2(seen))
    p.glint?.setAttribute('d', m > 0.5 ? 'M-17 -9A19 19 0 0 1 -8 -17.5' : 'M-9 -31Q-1 -24 3 -14'); p.glint?.setAttribute('opacity', f2(0.6 * Math.abs(m - 0.5) * 2 * (1 - hurt * 0.5)))
    // behind him or in front
    const behind = at.z < 0 && m > 0.3
    if (behind !== this.behind) { this.behind = behind; if (behind) p.all.prepend(p.piece); else p.all.append(p.piece) }

    const sq = this.squash.v * 0.11, rise = breath * 5
    p.all.setAttribute('transform', `translate(${f2(this.shake)} ${f2(150 - rise)}) rotate(${f2(this.lean.v + this.shake * 0.5)}) scale(${(1 + sq * 0.8 - breath * 0.006).toFixed(4)} ${(1 - sq + breath * 0.016).toFixed(4)}) translate(0 -150)`)
    p.shadow?.setAttribute('transform', `translate(${f1(this.lean.v * 1.2)} 176) scale(${(1 - breath * 0.05 + sq * 0.5).toFixed(3)} 1) translate(0 -176)`)
    p.shadow2?.setAttribute('transform', `translate(${f1(at.x)} ${f1(at.z * 7)})`); p.shadow2?.setAttribute('opacity', f2(m1 * seen * near * clamp((Math.abs(at.x) - 60) / 60, 0.25, 1)))

    // around him: late days, ringing, sleep
    let out = ''
    for (const q of this.beads) { const k = q.end ? 1 - (t - q.end) / 0.35 : clamp((t - q.t) / 0.3, 0, 1), s = q.end ? k : 1 + Math.sin(k * Math.PI) * 0.35 - (1 - k) ** 3; out += `<circle cx="${f1(Math.cos(q.a) * 186)}" cy="${f1(Math.sin(q.a) * 186)}" r="${f1(Math.max(0, 11 * s))}" fill="${RED}"/>` }
    for (const q of this.rings) { const k = (t - q) / 0.9, o = f2((1 - k) * 0.8); for (const side of [-1, 1]) out += `<path d="${ringPath(162 + k * 40, 0.42, side)}" stroke="#2F7F78" stroke-width="${f1(9 - k * 5)}" opacity="${o}"/>` }
    for (const q of this.bubbles) { const k = (t - q.t) / 3.4, r = 6 + 15 * smooth(k * 1.3), pop = k > 0.9 ? 1 + (k - 0.9) * 5 : 1; out += `<circle cx="${f1(66 + k * 78 + Math.sin(k * 7 + q.w) * 9)}" cy="${f1(-108 - k * 78)}" r="${f1(r * pop)}" stroke="#6FAE9F" stroke-width="${f1(3.6 * (k > 0.9 ? (1 - k) * 10 : 1))}" fill="#fff" fill-opacity="${f2(0.55 * (k > 0.9 ? (1 - k) * 10 : 1))}"/>` }
    if (out || this.hadOut) { p.around.innerHTML = out; this.hadOut = !!out }

    // the face is a ball resting in the gear: it turns when he looks, and lags when he is moved
    const lx = this.lookX.v, ly = this.lookY.v
    p.ball.setAttribute('transform', `translate(${f2(this.ballX.v + lx * 2.5)} ${f2(this.ballY.v + ly * 2)})`)
    const lid = clamp(this.lid.v, 0.06, 1.2), closed = this.face !== 'open', up = this.face === 'sleep' ? -1 : 1
    ;(this.tiny ? [-38, 20] : [-33, 19]).forEach((bx, i) => {
      const x = bx + lx * 22, y = (this.tiny ? -33 : -29) + ly * 17, flat = Math.sqrt(Math.max(0.2, 1 - (x / (BALL * 1.06)) ** 2)), [rect, curve, dot] = p[`e${i}`].children
      const big = this.tiny ? 1.5 : 1, w = 21 * flat * (1 + (1 - Math.min(1, lid)) * 0.22) * big, h = Math.max(5, 38 * lid) * big
      rect.style.display = closed ? 'none' : ''; curve.style.display = closed ? '' : 'none'; dot.style.display = closed || lid < 0.85 || this.tiny ? 'none' : ''
      for (const [k, v] of [['x', x - w / 2], ['y', y - h / 2], ['width', w], ['height', h], ['rx', Math.min(w, h) / 2]]) rect.setAttribute(k, f2(v))
      curve.setAttribute('d', `M${f2(x - 13 * flat)} ${f2(y + 5 * up)}Q${f2(x)} ${f2(y - 14 * up)} ${f2(x + 13 * flat)} ${f2(y + 5 * up)}`)
      dot.setAttribute('cx', f2(x + 3 * flat + lx * 1.5)); dot.setAttribute('cy', f2(y - 9 + ly * 1.5)); dot.setAttribute('r', 4.2)
    })
    // light stays put while the teeth pass under it
    if (p.shine) {
      const shine = (a0, a1, r) => { let s = ''; for (let i = 0; i <= 14; i++) { const a = mix(a0, a1, i / 14), R = r + this.bump(a) * 0.8 + breath * 2; s += `${i ? 'L' : 'M'}${f1(Math.cos(a) * R)} ${f1(Math.sin(a) * R)}` } return s }
      p.shine.setAttribute('d', shine(rad(-163), rad(-112), 121)); p.shine2.setAttribute('d', shine(rad(-101), rad(-98), 121))
    }
  }
}

// ── modes ──
// run(g, dt) is called every frame; g.c is seconds since the action began. It returns where the
// piece should be, or nothing for "at home". `len`: how long a one-time action takes, `then`: what follows.
const AWAY = { x: 178, y: -34, z: 0.5 }

export const MODES = {
  clear: { run(g) { g.loose.to = g.loose.v > 0.5 ? 1 : 0; if (g.c > 0.24) g.set(g.next); return g.loose.to ? g.from : undefined } },

  /** At rest: the days tick along; a piece goes out, he watches it all the way, it comes home. */
  rest: {
    still: 4.1,
    start(g) { g.loose.to = 0 },
    run(g, dt) {
      if (g.stay) { g.ticking(1.7); g.feel('open'); g.glance(); return }      // stay: everything is home and stays home
      const LOOP = 12.5, OUT = 3.4, TIME = 6, c = g.c % LOOP, { m } = g
      const u = (c - OUT) / TIME, out = u >= 0 && u < 1
      g.tuck.to = c > OUT - 0.4 && c < OUT ? -7 : 0
      if (out && !m.out) { m.out = true; g.leave() }
      if (!out && m.out) { m.out = false; g.arrive(); m.glad = g.t + 1.9; m.tick = g.t + 0.3 }
      g.ticking(g.t < m.glad ? 0.42 : 1.7)
      g.feel(g.t < m.glad ? 'glad' : 'open')
      if (out) { g.roll += dt * 2.1; if (u > 0.9) g.loose.to = 1 - smooth((u - 0.9) / 0.1); g.watch(); return g.orbit(u) }
      if (c > OUT - 0.9 && c < OUT) g.look(0.75, -0.3); else g.glance()
    },
  },

  /** A bill is made: the piece goes out to the customer and stays out. */
  out: {
    still: 2.2,
    start(g, from) { if (['late', 'missing', 'back', 'paid'].includes(from)) { g.from = { ...HOME, z: 1 }; g.ease = 1; g.seen.v = 1; g.loose.v = 0 } g.loose.to = g.ease === 1 ? 0 : g.loose.to },
    run(g, dt) {
      const c = g.c
      if (c < 0.45) { g.tuck.to = -11; g.look(0.75, -0.3); g.loose.to = 0; return }
      if (g.once(0.45)) { g.leave(); g.m.tick = g.t + 0.5 }
      const k = smooth((c - 0.45) / 0.85); g.roll += dt * (c < 1.6 ? 5 * (1.7 - c) + 1 : 1)
      g.ticking(1.7); g.feel(c > 1 && c < 2.4 ? 'glad' : 'open')
      if (c < 2.4 || Math.sin(c * 0.9) > 0.1) g.watch(); else g.glance()
      return { x: mix(HOME.x, AWAY.x, k), y: mix(HOME.y, AWAY.y, k) + Math.sin(c * 1.5) * 7 * k, z: mix(1, AWAY.z, k) }
    },
  },

  /** It is returned: the piece comes round from behind and clicks home. */
  back: {
    len: 4.4, still: 2.05, clears: (from) => !['out', 'late'].includes(from),
    start(g, from) { if (!['out', 'late'].includes(from)) { g.from = { x: -250, y: 58, z: 0.3 }; g.seen.v = 0; g.loose.v = 1; g.m.fresh = true } g.loose.to = 1 },
    run(g, dt) {
      const c = g.c, IN = g.m.fresh ? 2.3 : 1.5, u = mix(g.m.fresh ? 0.44 : 0.74, 1, clamp(c / IN, 0, 1))
      if (g.once(IN)) { g.arrive(); g.m.tick = g.t + 0.25 }
      g.feel(c > IN ? 'glad' : 'open')
      if (c < IN) { g.roll += dt * 4; if (c > IN - 0.15) g.loose.to = 0.2; g.watch(); return g.orbit(u) }
      g.look(0, 0); g.ticking(0.42)
    },
  },

  /** It is late: far away and small. He leans out to see it; a red day is added for every day late. */
  late: {
    still: 4.3,
    start(g) { g.loose.to = 1; g.m.tick = g.t + 1.2 },
    run(g, dt) {
      const c = g.c, { m } = g
      g.roll += dt * 0.5
      if (g.t > m.tick) {
        g.tick(0.12); m.tick = g.t + 1.05
        const live = g.beads.filter((b) => !b.end).length
        if (live < 5) g.beads.push({ a: rad(-164 + live * 15), t: g.t }); else { g.beads.forEach((b) => (b.end = g.t)); g.on.late?.(); m.tick = g.t + 1.6 }
      }
      const self = (c % 4.2) > 3.3                      // a worried look at you, then back to the road
      g.feel('open'); g.wide = 1.12
      if (self) { g.look(0, 0.1); g.lean.to = 0 } else { g.look(0.95, -0.85); g.lean.to = 7 }
      return { x: 176 + Math.sin(c * 0.7) * 6, y: -150 + Math.sin(c * 1.1) * 5, z: 0.2, s: 0.62 }
    },
  },

  /** It is paid: the piece comes back as a coin, hops into the gap and turns into him again. */
  paid: {
    len: 4, still: 0.9, clears: () => true,
    start(g) { g.from = { x: 268, y: 120, z: 1 }; g.ease = 1; g.seen.v = 0; g.loose.v = 1; g.loose.to = 1; g.gold.v = 1; g.gold.to = 1 },
    run(g, dt) {
      const c = g.c, ROLL = 0.75, LAND = 1.3
      g.feel(c > LAND ? 'glad' : 'open')
      g.gold.to = c > 2.3 ? 0 : 1
      if (c < ROLL) { const k = 1 - (1 - c / ROLL) ** 2; g.roll += dt * 9; g.watch(); return { x: mix(268, 168, k), y: 120, z: 1 } }
      if (g.once(ROLL)) g.on.coin?.()
      if (c < LAND) {
        const k = (c - ROLL) / (LAND - ROLL); g.flip = Math.cos(k * TAU * 1.5) ** 2 * 0.92 + 0.08; if (k > 0.85) g.loose.to = 0; g.watch()
        return { x: mix(168, HOME.x, k), y: mix(120, HOME.y, k) - Math.sin(k * Math.PI) * 118, z: 1 }
      }
      if (g.once(LAND)) { g.flip = 1; g.arrive(); g.m.tick = g.t + 0.2 }
      g.look(0, 0); if (c < 3) g.ticking(0.3)
    },
  },

  /** It came back broken: he holds it on his arm and works on it until it fits again. */
  repair: {
    still: 2.3, clears: () => true,
    start(g) { g.m.lap = -1 },
    run(g, dt) {
      const LAP = 6.6, lap = Math.floor(g.c / LAP), c = g.c % LAP, { m } = g
      if (lap !== m.lap) { m.lap = lap; m.done = m.fixed = false; m.turns = 0; g.from = { x: 128, y: -262, z: 1 }; g.ease = 1; g.seen.v = 0; g.seen.to = 1; g.loose.v = 1; g.loose.to = 1; g.hurt.v = g.hurt.to = g.crack.v = g.crack.to = 1; m.landed = false }
      const LAND = 0.5, HEAL = 4.1, IN = 4.6
      if (c < LAND) { g.feel('open'); g.look(0.7, -0.9); return { x: 118, y: mix(-262, -25, (c / LAND) ** 2), z: 1 } }
      if (!m.landed) { m.landed = true; g.squash.s += 0.8; g.wobble(rad(0), 0.45); m.next = g.t + 0.6; g.on.land?.() }
      if (c < HEAL) {                                   // three careful turns, like a spanner
        if (g.t > m.next) { m.turns++; g.spin.to += 0.95; g.wobble(rad(-10), 0.14); g.lean.to = m.turns % 2 ? 3 : -1; g.on.tick?.(); m.next = g.t + 0.72 }
        g.hurt.to = 1; g.crack.to = clamp(1 - m.turns * 0.24, 0, 1); g.feel('open'); g.look(0.85, 0.35)
        return { x: 118, y: -25 - Math.abs(Math.sin(c * 9)) * 26 * Math.exp(-(c - LAND) * 3.2), z: 1 }
      }
      g.hurt.to = g.crack.to = 0; g.lean.to = 0
      if (c < IN) { const k = (c - HEAL) / (IN - HEAL); if (k > 0.5) g.loose.to = 0; g.watch(); return { x: mix(118, HOME.x, smooth(k)), y: mix(-25, HOME.y, smooth(k)) - Math.sin(k * Math.PI) * 24, z: 1 } }
      if (!m.done) { m.done = true; g.arrive(); m.tick = g.t + 0.3 }
      g.feel('glad'); g.look(0, 0); g.ticking(0.42)
    },
  },

  /** A machine is missing: nothing in the gap but its dashed outline. He looks everywhere. */
  missing: {
    still: 1.5,
    start(g) { g.seen.to = 0; g.outline = true },
    run(g) {
      const spots = [[-0.9, 0.1, -5], [0.9, 0.5, 6], [0.1, -0.95, 0], [0.75, -0.35, 4], [0, 0.1, 0]], i = Math.floor(g.c / 0.95) % spots.length, [x, y, tilt] = spots[i]
      if (i !== g.m.i) { g.m.i = i; if (i !== 1) g.blink(0.09); g.wobble(rad(90), 0.1); g.on.search?.() }
      g.look(x, y); g.lean.to = tilt; g.feel('open'); g.wide = 1.1; g.loose.to = 0
    },
  },

  /** A customer is calling: he rings like a phone. */
  calling: {
    still: 0.28,
    run(g) {
      const c = g.c % 3, on = c < 0.5 || (c > 0.72 && c < 1.22)
      if (on) { g.shake = Math.sin(g.t * 74) * 3.4; g.tuck.to = 3 + Math.sin(g.t * 60) * 3 } else g.tuck.to = 0
      if (on && !g.m.on) { g.rings.push(g.t); g.squash.s -= 0.35; g.on.ring?.() }
      if (on && g.t - (g.rings.at(-1) ?? 0) > 0.24) g.rings.push(g.t)
      g.m.on = on; g.feel('open'); g.wide = on ? 1.16 : 1; g.look(on ? 0 : g.c % 6 > 3 ? 0.35 : -0.35, on ? -0.1 : 0)
      g.loose.to = 0
    },
  },

  /** Loading: the piece runs round and round over his teeth. */
  loading: {
    still: 0.9,
    start(g) { g.loose.to = 1; g.m.a = PIECE.a },
    run(g, dt) {
      g.m.a += dt * 2.7; g.roll += dt * 2.7 * 3.1
      const a = g.m.a, tooth = Math.tanh(1.9 * Math.cos(g.teeth * (a - (g.turn.v * TAU) / g.teeth - PIECE.a))), r = RO + 24 + tooth * 10
      const at = { x: Math.cos(a) * r, y: Math.sin(a) * r, z: 0.8, s: 0.84 }
      g.look((at.x / r) * 0.8, (at.y / r) * 0.75); g.feel('open')
      const lap = Math.floor((a * g.teeth) / TAU); if (lap !== g.m.lap) { g.m.lap = lap; g.wobble(a, 0.1); g.on.tick?.() }
      return at
    },
  },

  /** Nothing is out: everything is home and he sleeps. */
  asleep: {
    still: 4.6,
    start(g) { g.loose.to = 0; g.deep.to = 2.7; g.m.bubble = g.t + 1.2; g.m.tick = g.t + 3 },
    run(g) {
      g.feel(g.c > 0.9 ? 'sleep' : 'open'); g.look(0.05, 0.3); g.lean.to = g.c > 0.9 ? -4 : 0; g.ticking(5.2, 0.04)
      if (g.t > g.m.bubble) { g.bubbles.push({ t: g.t, w: Math.random() * 6 }); g.m.bubble = g.t + 2.2 }
    },
  },
}
