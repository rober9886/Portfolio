// Home title: each role acts itself out, then visitors can play with it while it stays on screen.
//   UX / UI  a cursor drags the word into place · move it, scale it by the corners, rotate it just outside them
//   Web      a browser grows from phone to desktop around the word · scroll the wireframe site inside, word included
//   Brand    each letter is drawn from its own outline and tries the brand colors · a handle changes the weight
//   Graphic  a curtain in cyan, magenta, yellow and black sweeps over Brand and leaves it white · the mouse brings out print dots
// Sizes are in em, so everything scales with the title. main.js sends "site:ready" when the page may start moving.
(() => {
  const title = document.querySelector('.hero-title')
  if (!title || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const slot = title.querySelector('.hero-word'), words = [...slot.children]
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches
  // Outlines of the letters in Brand and Graphic: DM Sans SemiBold, 1000 units per em, baseline at 0
  const GLYPHS = {'B':'M45 0V-700H320Q393 -700 442 -677Q492 -654 518 -614Q543 -573 543 -520Q543 -467 520 -431Q497 -395 459 -376Q441 -367 421 -361Q451 -355 477 -339Q515 -315 537 -276Q559 -238 559 -191Q559 -136 532 -92Q505 -49 454 -24Q403 0 329 0ZM165 -98H312Q371 -98 404 -126Q437 -154 437 -204Q437 -254 403 -284Q369 -313 310 -313H165ZM165 -404H303Q360 -404 390 -430Q420 -457 420 -504Q420 -550 390 -576Q360 -603 301 -603H165Z','r':'M40 0V-496H143L153 -388H157Q180 -440 206 -466Q231 -492 264 -500Q297 -508 341 -508V-382H309Q273 -382 245 -373Q216 -364 198 -347Q179 -329 170 -301Q160 -274 160 -235V0Z','a':'M203 12Q144 12 106 -8Q67 -29 48 -64Q30 -98 30 -139Q30 -186 54 -220Q79 -255 127 -274Q175 -294 246 -294H373Q373 -335 362 -362Q350 -388 326 -400Q303 -413 268 -413Q227 -413 196 -394Q166 -374 160 -333H42Q47 -387 77 -426Q107 -465 156 -486Q206 -508 269 -508Q340 -508 390 -484Q441 -459 467 -414Q493 -369 493 -305V0H394L381 -80H377Q363 -56 344 -39Q325 -22 304 -11Q282 0 256 6Q231 12 203 12ZM240 -83Q270 -83 294 -94Q317 -104 333 -123Q349 -142 358 -166Q368 -190 370 -217H259Q223 -217 200 -208Q177 -199 166 -184Q156 -168 156 -148Q156 -127 166 -112Q177 -98 196 -90Q214 -83 240 -83Z','n':'M40 0V-496H143L153 -416H157Q182 -459 224 -484Q265 -508 326 -508Q386 -508 429 -482Q472 -457 495 -406Q518 -356 518 -282V0H399V-270Q399 -336 371 -372Q344 -407 287 -407Q250 -407 222 -389Q193 -371 176 -338Q160 -304 160 -256V0Z','d':'M258 12Q187 12 135 -22Q82 -56 54 -115Q25 -173 25 -248Q25 -322 54 -381Q82 -440 136 -474Q190 -508 264 -508Q325 -508 369 -484Q412 -460 436 -426V-700H556V0H456L448 -90H444Q425 -57 397 -34Q369 -12 334 0Q300 12 258 12ZM291 -88Q336 -88 369 -108Q401 -129 419 -165Q438 -201 438 -249Q438 -296 419 -332Q401 -368 368 -389Q336 -409 291 -409Q248 -409 215 -388Q182 -368 164 -332Q146 -296 146 -249Q146 -201 164 -165Q182 -129 215 -108Q248 -88 291 -88Z','G':'M350 12Q257 12 186 -33Q114 -78 75 -158Q35 -239 35 -347Q35 -454 77 -536Q119 -619 197 -665Q276 -712 383 -712Q505 -712 586 -654Q667 -595 690 -491H555Q540 -543 497 -572Q453 -601 383 -601Q312 -601 261 -570Q211 -540 184 -482Q157 -425 157 -346Q157 -267 184 -210Q211 -153 260 -124Q309 -94 375 -94Q473 -94 523 -149Q573 -204 582 -292H401V-383H703V0H594L583 -126H579Q555 -81 521 -50Q487 -19 445 -4Q402 12 350 12Z','p':'M45 200V-496H146L153 -406H157Q177 -439 205 -462Q233 -484 268 -496Q303 -508 344 -508Q414 -508 467 -474Q519 -440 548 -381Q576 -323 576 -248Q576 -173 548 -115Q519 -56 465 -22Q412 12 337 12Q276 12 233 -12Q189 -36 165 -70V200ZM310 -87Q354 -87 387 -107Q419 -128 437 -164Q455 -200 455 -248Q455 -295 437 -331Q419 -367 387 -388Q354 -408 310 -408Q266 -408 233 -388Q200 -367 182 -331Q164 -295 164 -248Q164 -200 182 -164Q200 -128 233 -107Q266 -87 310 -87Z','h':'M45 0V-700H163V-413H167Q195 -460 237 -484Q279 -508 335 -508Q394 -508 436 -482Q478 -457 501 -406Q523 -356 523 -282V0H404V-270Q404 -336 378 -372Q351 -407 294 -407Q258 -407 228 -389Q198 -371 182 -338Q165 -304 165 -256V0Z','i':'M56 0V-496H176V0ZM116 -569Q83 -569 62 -590Q40 -610 40 -641Q40 -671 61 -691Q83 -712 116 -712Q149 -712 171 -691Q193 -671 193 -640Q193 -610 171 -590Q149 -569 116 -569Z','c':'M282 12Q203 12 146 -21Q88 -54 57 -113Q25 -171 25 -248Q25 -325 58 -383Q91 -441 149 -475Q208 -508 283 -508Q377 -508 441 -459Q505 -410 522 -325H396Q386 -366 355 -388Q324 -409 281 -409Q245 -409 214 -391Q184 -372 166 -336Q147 -300 147 -248Q147 -210 157 -181Q167 -152 186 -131Q204 -111 228 -100Q252 -89 281 -89Q310 -89 333 -99Q357 -109 373 -127Q390 -145 396 -171H522Q505 -88 440 -38Q376 12 282 12Z'}
  const BASE = .916 // baseline of the line, in em
  const COLORS = ['#ffd60a', '#ff5c47', '#5b8cff']
  const HOLD = 1000 // milliseconds between the end of an animation (or of the visitor's play) and the next word
  const OUT = 'cubic-bezier(.22,.8,.2,1)', SOFT = 'cubic-bezier(.45,0,.15,1)', POP = 'cubic-bezier(.3,1.5,.5,1)'

  const stacked = () => getComputedStyle(title).flexDirection === 'column' // two lines on phones
  const wait = ms => new Promise(r => setTimeout(r, ms))
  const el = (cls, parent, html = '') => {
    const e = document.createElement('i')
    e.className = cls
    e.innerHTML = html
    parent.append(e)
    return e
  }
  // Animates, keeps the last frame as plain style, and resolves when finished
  const move = (e, frames, duration, easing = OUT, delay = 0) => {
    const a = e.animate(frames, { duration, easing, delay, fill: 'both' })
    return a.finished.then(() => { if (e.getClientRects().length) { a.commitStyles(); a.cancel() } }, () => {})
  }
  const at = (x, y, rest = '') => ({ transform: `translate(${x}em,${y}em) ${rest}` })

  // Calls fn(0…1) on every frame for the given time
  const tween = (ms, fn, ease = t => 1 - (1 - t) ** 3) => new Promise(done => {
    const t0 = performance.now()
    const frame = now => {
      const t = Math.min(1, Math.max(0, (now - t0) / ms))
      fn(ease(t))
      t < 1 ? requestAnimationFrame(frame) : done()
    }
    requestAnimationFrame(frame)
  })
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
  const mix = (a, b, t) => a + (b - a) * t
  let busy = 0 // the word stays at least until this time (touch scrolling)

  // Splits a word into letters without losing the font's own kerning
  const split = w => {
    const size = parseFloat(getComputedStyle(w).fontSize), text = w.textContent, node = w.firstChild
    const left = w.getBoundingClientRect().left, range = document.createRange()
    const spots = [...text].map((c, i) => {
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const r = range.getBoundingClientRect()
      return { x: (r.left - left) / size, w: r.width / size }
    })
    w.wide = w.getBoundingClientRect().width / size
    w.style.width = w.wide + 'em'
    w.textContent = ''
    w.letters = [...text].map((c, i) => {
      const b = document.createElement('b')
      b.textContent = b.dataset.c = c
      b.style.left = spots[i].x + 'em'
      b.spot = spots[i]
      w.append(b)
      return b
    }).filter(b => b.textContent.trim())
  }

  // The wireframe site inside the browser: layout blocks only
  const SITE = `<div class="wf-hero"><div><b></b><b></b><b class="wf-thin"></b><b class="wf-key"></b></div><div class="wf-img"></div></div>
    <div class="wf-cards">${'<div><div class="wf-img"></div><b></b><b class="wf-thin"></b></div>'.repeat(3)}</div>
    <div class="wf-row"><div class="wf-img"></div><div><b></b><b class="wf-thin"></b><b class="wf-thin"></b><b class="wf-thin"></b></div></div>
    <div class="wf-band"><b></b><b class="wf-key"></b></div>
    <div class="wf-foot"><b></b><b></b><b></b><b></b></div>`

  const INKS = [
    { ink: 'rgb(0,174,239)', chip: '#00aeef', angle: 15, dx: -.03, dy: -.014 },
    { ink: 'rgb(236,0,140)', chip: '#ec008c', angle: 75, dx: .028, dy: -.01 },
    { ink: 'rgb(255,242,0)', chip: '#fff200', angle: 0, dx: .002, dy: .03 },
    { ink: '#000', chip: '#0a0a0a', angle: 45, dx: 0, dy: 0, key: true },
  ]
  // Draws a word as a halftone print: one turned grid of dots per ink, cut to the letters. The process inks add up
  // to white on the black page, so full dots give a solid white word; smaller dots show the separate inks.
  const printer = w => {
    const size = parseFloat(getComputedStyle(w).fontSize), dpr = Math.min(2, devicePixelRatio || 1), k = size * dpr
    const pad = .3, W = Math.ceil((w.wide + pad * 2) * k), H = Math.ceil((1.15 + pad * 2) * k), step = Math.max(.034, 4.2 / size) * k
    const canvas = document.createElement('canvas'), holder = el('print', w)
    canvas.width = W
    canvas.height = H
    holder.style.cssText = `left:${-pad}em;top:${-pad}em;width:${W / k}em;height:${H / k}em`
    holder.append(canvas)
    const ctx = canvas.getContext('2d'), shape = new Path2D()
    w.letters.forEach(b => shape.addPath(new Path2D(GLYPHS[b.dataset.c]), new DOMMatrix([k / 1000, 0, 0, k / 1000, (pad + b.spot.x) * k, (pad + BASE) * k])))
    // only dots on or near the letters are kept: a small picture of the thickened word tells which
    const m = Math.min(1, 24 / k), mw = Math.ceil(W * m), map = document.createElement('canvas'), mx = map.getContext('2d', { willReadFrequently: true })
    map.width = mw
    map.height = Math.ceil(H * m)
    mx.scale(m, m)
    mx.lineWidth = .2 * k
    mx.lineJoin = 'round'
    mx.fill(shape)
    mx.stroke(shape)
    const ground = mx.getImageData(0, 0, mw, map.height).data
    const plates = INKS.map(p => {
      const c = document.createElement('canvas')
      c.width = W
      c.height = H
      const a = p.angle * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a), dots = [], n = Math.ceil(Math.hypot(W, H) / 2 / step)
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
        const x = W / 2 + (i * cos - j * sin) * step, y = H / 2 + (i * sin + j * cos) * step
        if (x > 0 && x < W && y > 0 && y < H && ground[((y * m | 0) * mw + (x * m | 0)) * 4 + 3]) dots.push(x, y)
      }
      return { ...p, c, x2: c.getContext('2d'), dots }
    })
    const print = { canvas: holder, spot: null }
    print.draw = () => {
      const s = print.spot, sx = (s.x + pad) * k, sy = (s.y + pad) * k, off = s.on * .5, reach = .85 * k
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, W, H)
      for (const p of plates) {
        const g = p.x2
        g.globalCompositeOperation = 'source-over'
        g.clearRect(0, 0, W, H)
        g.fillStyle = p.ink
        g.beginPath()
        for (let i = 0; i < p.dots.length; i += 2) {
          const x = p.dots[i], y = p.dots[i + 1]
          const d = Math.hypot(x - sx, y - sy) / reach
          const tone = d < 1 ? 1 - s.on * .78 * (1 - d * d * (3 - 2 * d)) : 1
          const r = p.key ? step * .42 * (1 - tone) : step * mix(.16, .76, tone)
          if (r < .25) continue
          g.moveTo(x + r, y)
          g.arc(x, y, r, 0, 6.2832)
        }
        g.fill()
        g.globalCompositeOperation = 'destination-in'
        g.fillStyle = '#000'
        g.setTransform(1, 0, 0, 1, p.dx * off * k, p.dy * off * k)
        g.fill(shape)
        g.setTransform(1, 0, 0, 1, 0, 0)
        ctx.globalCompositeOperation = p.key ? 'destination-out' : 'lighter'
        ctx.drawImage(p.c, 0, 0)
      }
      ctx.globalCompositeOperation = 'source-over'
    }
    return print
  }

  // The print of a word takes a moment to prepare, so it is made once, ahead of time, and kept until the size changes
  let kept = null
  const prints = w => {
    const size = getComputedStyle(w).fontSize
    if (kept?.size !== size) { kept = { size, print: printer(w) }; kept.print.canvas.remove() }
    return kept.print
  }

  const scenes = {
    ux: {
      async enter(w) {
        const box = el('pick', w, '<u></u><u></u><u></u><u></u>')
        const guides = [el('guide v', w), el('guide h', w)]
        const hand = el('hand', w, '<svg viewBox="0 0 24 24"><path d="M4 2.5l16.5 7.2-7 2.6-2.8 7z" fill="currentColor" stroke="#0a0a0a" stroke-width="1.5" stroke-linejoin="round"/></svg><em>Robert</em>')
        w.box = box
        guides.forEach(g => { g.style.opacity = 0 })
        const x = w.wide * .8, from = stacked() ? at(-.3, -.3) : at(-.32, .5), start = at(x - .32, 1.1)
        w.style.transform = from.transform
        w.letters.forEach(b => move(b, [{ opacity: 0 }, { opacity: .45 }], 400))
        move(box, [{ opacity: 0 }, { opacity: 1 }], 300, OUT, 250)
        // the cursor sits inside the word, so it follows it while dragging
        await move(hand, [{ ...at(x + 1, 1.9), opacity: 0 }, { ...at(x, .72), opacity: 1 }], 650)
        await move(hand, [at(x, .72, 'scale(1)'), at(x, .72, 'scale(.86)')], 110)
        await move(w, [from, at(.05, -.05), at(0, 0)], 850, SOFT)
        w.letters.forEach(b => move(b, [{ opacity: .45 }, { opacity: 1 }], 250))
        guides.forEach(g => move(g, [{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: 1, offset: .6 }, { opacity: 0 }], 700))
        await move(hand, [at(x, .72, 'scale(.86)'), at(x, .72, 'scale(1)')], 160)
        await wait(160)
        // the click
        const ring = el('ring', w)
        ring.style.left = x + 'em'
        move(hand, [at(x, .72, 'scale(1)'), at(x, .72, 'scale(.82)'), at(x, .72, 'scale(1)')], 260)
        move(ring, [{ transform: 'scale(0)', opacity: .9 }, { transform: 'scale(1)', opacity: 0 }], 600)
        move(box, [{ opacity: 1 }, { opacity: 0 }], 300, OUT, 200)
        await move(w, [{ transform: 'scale(1)' }, { transform: 'scale(.965)', offset: .35 }, { transform: 'scale(1)' }], 420)
        move(hand, [{ ...at(x, .72), opacity: 1 }, { ...at(x + .9, 1.5), opacity: 0 }], 700, SOFT)
      },
      play(w) {
        const box = w.box, tag = el('tag', box)
        box.insertAdjacentHTML('afterbegin', '<q></q><q></q><q></q><q></q>') // rotation zones around the corners
        const now = { x: 0, y: 0, r: 0, s: 1 }
        let grip = null
        const show = on => move(box, [{ opacity: getComputedStyle(box).opacity }, { opacity: on ? 1 : 0 }], 200)
        const draw = () => {
          w.style.transform = `translate(${now.x}px,${now.y}px) rotate(${now.r}deg) scale(${now.s})`
          w.style.setProperty('--s', now.s)
        }
        const label = on => { tag.innerHTML = on ? `<em>${on}</em>` : '' }
        slot.classList.add('grab')
        box.classList.add('live-box')
        return {
          over: () => show(true),
          out: () => { if (!grip) show(false) },
          down: e => {
            const r = w.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2
            const kind = e.target.matches?.('.pick u') ? 'scale' : e.target.matches?.('.pick q') ? 'rotate' : 'move'
            grip = { kind, cx, cy, px: e.clientX, py: e.clientY, far: Math.hypot(e.clientX - cx, e.clientY - cy) || 1, turn: Math.atan2(e.clientY - cy, e.clientX - cx), ...now }
            slot.style.cursor = kind === 'move' ? 'grabbing' : getComputedStyle(e.target).cursor
            slot.setPointerCapture(e.pointerId)
            e.preventDefault()
          },
          move: e => {
            if (!grip) return
            if (grip.kind === 'move') {
              now.x = grip.x + e.clientX - grip.px
              now.y = grip.y + e.clientY - grip.py
            } else if (grip.kind === 'scale') {
              now.s = clamp(grip.s * Math.hypot(e.clientX - grip.cx, e.clientY - grip.cy) / grip.far, .3, 2)
              label(`${Math.round(w.offsetWidth * now.s)} × ${Math.round(w.offsetHeight * now.s)}`)
            } else {
              const turn = Math.atan2(e.clientY - grip.cy, e.clientX - grip.cx) - grip.turn
              now.r = ((grip.r + turn * 180 / Math.PI + 540) % 360) - 180
              if (Math.abs(now.r) < 3) now.r = 0
              label(Math.round(now.r) + '°')
            }
            draw()
          },
          up: () => { grip = null; slot.style.cursor = ''; label() },
          end: async () => {
            slot.classList.remove('grab')
            if (now.x || now.y || now.r || now.s !== 1) await move(w, [{ transform: w.style.transform }, { transform: 'translate(0,0) rotate(0deg) scale(1)' }], 650, POP)
          },
        }
      },
    },

    web: {
      tail: 300,
      async enter(w) {
        const win = el('win', w, '<s><u></u><u></u><u></u></s><em>390</em><div class="page"><div class="wf-word"></div><div class="site">' + SITE + '</div></div><i class="bar"></i>')
        const word = win.querySelector('.wf-word'), line = el('line', word), solid = el('solid', word), size = win.querySelector('em'), page = win.querySelector('.page'), site = win.querySelector('.site')
        const full = w.wide + .3, phone = .74, small = (phone - .24) / w.wide
        w.letters.forEach(b => { line.append(b.cloneNode(true)); solid.append(b.cloneNode(true)); b.style.opacity = 0 })
        w.style.setProperty('--fill', 0)
        win.style.height = 1.135 + 'em'
        title.classList.add('tall')
        // the word lives inside the page, exactly over its place in the title
        const a = w.getBoundingClientRect(), c = page.getBoundingClientRect()
        word.style.cssText = `left:${a.left - c.left}px;top:${a.top - c.top}px;width:${w.wide}em`
        // the demo scroll below stops as soon as the visitor takes over
        let mine = false
        const taken = () => { mine = true; busy = performance.now() + 1800 }
        for (const n of ['wheel', 'touchstart', 'touchmove']) page.addEventListener(n, taken, { passive: true })
        let goal = 0, on = false, last = 0, mineNow = false
        const glide = () => {
          const d = goal - page.scrollTop
          if (Math.abs(d) < 1 || !page.isConnected) { on = false; return }
          page.scrollTop += Math.sign(d) * Math.max(1, Math.abs(d) * .18)
          requestAnimationFrame(glide)
        }
        // While the mouse is on the browser the wheel moves only the small site and the real page keeps still.
        // A new turn of the wheel that starts at the end of the small site moves the real page again
        const wheel = e => {
          const max = page.scrollHeight - page.clientHeight, fresh = e.timeStamp - last > 220
          last = e.timeStamp
          if (!on) goal = page.scrollTop
          if (fresh) mineNow = e.deltaY > 0 ? goal < max - 1 : goal > 1
          if (!mineNow) return
          e.preventDefault()
          e.stopPropagation()
          taken()
          goal = clamp(goal + e.deltaY * (e.deltaMode ? 30 : 1) * .6, 0, max)
          if (!on) { on = true; requestAnimationFrame(glide) }
        }
        w.addEventListener('wheel', wheel, { passive: false })
        w.unwheel = () => w.removeEventListener('wheel', wheel)
        const set = (t, px) => {
          const s = mix(small, 1, t)
          win.style.width = mix(phone, full, t) + 'em'
          line.style.transform = `scale(${s})`
          site.style.marginTop = .15 + .72 * s + 'em'
          size.textContent = Math.round(px)
        }
        set(0, 390)
        line.style.opacity = 0
        move(line, [{ opacity: 0 }, { opacity: 1 }], 350)
        await move(win, [{ opacity: 0 }, { opacity: 1 }], 350)
        await wait(150)
        await tween(620, t => set(t * .45, mix(390, 810, t)))
        await wait(140)
        await tween(620, t => set(mix(.45, 1, t), mix(810, 1440, t)))
        win.classList.add('done')
        w.style.transition = '--fill .75s ' + SOFT
        w.style.setProperty('--fill', 1)
        await wait(650)
        w.style.transition = ''
        const bar = win.querySelector('.bar'), sync = () => {
          const h = page.clientHeight / page.scrollHeight
          bar.style.height = h * page.clientHeight + 'px'
          bar.style.transform = `translateY(${page.scrollTop * h}px)`
        }
        bar.style.top = page.offsetTop + 'px'
        page.addEventListener('scroll', sync, { passive: true })
        sync()
        w.page = page
        // a first scroll shows that it moves
        const far = page.scrollHeight - page.clientHeight, ease = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2
        const roll = t => { if (!mine) page.scrollTop = far * .6 * t }
        await tween(1000, roll, ease)
        await wait(250)
        await tween(900, t => roll(1 - t), ease)
      },
      play(w) {
        const { page } = w
        return { end: async () => {
          w.unwheel()
          const from = page.scrollTop
          if (from) await tween(450, t => { page.scrollTop = from * (1 - t) })
          w.letters.forEach(b => { b.style.opacity = 1 })
          title.classList.remove('tall')
          await move(w.querySelector('.win'), [{ opacity: 1 }, { opacity: 0 }], 300)
        } }
      },
    },

    brand: {
      tail: 200, // time its lines take to leave, part of HOLD
      async enter(w) {
        const ends = [w.letters[0].spot.x + .045, w.letters.at(-1).spot.x + w.letters.at(-1).spot.w - .012]
        const grid = ['cap', 'mid', 'base'].map(n => el('rule ' + n, w))
        const posts = ends.map(x => { const p = el('rule post', w); p.style.left = x + 'em'; return p })
        // every contour of every letter is one line that draws itself
        const art = el('glyphs', w, `<svg viewBox="0 0 ${w.wide * 1000} 1150">${w.letters.map(b => `<g transform="translate(${b.spot.x * 1000} ${BASE * 1000})"><path class="fill" d="${GLYPHS[b.dataset.c]}"/>${GLYPHS[b.dataset.c].split(/(?=M)/).map(d => `<path class="edge" pathLength="1" d="${d}"/>`).join('')}</g>`).join('')}</svg>`)
        const groups = [...art.querySelectorAll('g')]
        w.letters.forEach(b => { b.style.opacity = 0 })
        grid.forEach((g, i) => move(g, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 700, OUT, i * 90))
        posts.forEach((g, i) => move(g, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], 600, OUT, 200 + i * 90))
        await wait(300)
        await Promise.all(groups.flatMap((g, i) => [...g.querySelectorAll('.edge')].map((p, n) => move(p, [{ strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, opacity: 1 }], 1050, SOFT, i * 120 + n * 160))))
        await wait(80)
        // filled in, one color melting into the next and slowing down towards white
        groups.forEach((g, i) => g.querySelectorAll('.edge').forEach(p => move(p, [{ opacity: 1 }, { opacity: 0 }], 300, OUT, i * 35)))
        for (const [c, ms] of [[COLORS[0], 260], [COLORS[1], 320], [COLORS[2], 400], ['#fff', 560]]) {
          groups.forEach((g, i) => setTimeout(() => { g.firstChild.style.fill = c; g.firstChild.style.opacity = 1 }, i * 35))
          await wait(ms)
        }
        // from here on it is live text, so the weight can change
        const text = el('live', w, w.letters.map(b => b.dataset.c).join(''))
        art.remove()
        w.lines = [...grid, ...posts]
        w.weigh = v => {
          w.weight = v
          text.style.fontWeight = Math.round(v)
          const wide = text.offsetWidth / parseFloat(getComputedStyle(w).fontSize)
          slot.style.width = wide + 'em'
          posts[1].style.left = wide + .035 + 'em'
          w.dial?.style.setProperty('--at', (v - 100) / 900)
          if (w.dial) w.dial.querySelector('em').textContent = 'Weight ' + Math.round(v)
        }
        slot.style.transition = 'none'
        if (mouse && !stacked()) {
          w.dial = el('dial', w, '<u></u><em></em>')
          move(w.dial, [{ opacity: 0 }, { opacity: 1 }], 300)
        }
        w.weigh(600)
        const swing = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2
        for (const [a, b, ms] of [[600, 200, 520], [200, 950, 760], [950, 600, 480]]) await tween(ms, t => w.weigh(mix(a, b, t)), swing)
      },
      play(w) {
        let drag = false
        const set = e => { const r = w.dial.getBoundingClientRect(); w.weigh(100 + 900 * clamp((e.clientX - r.left) / r.width, 0, 1)) }
        return {
          down: e => { if (!e.target.closest('.dial')) return; drag = true; slot.setPointerCapture(e.pointerId); slot.style.cursor = 'ew-resize'; set(e); e.preventDefault() },
          move: e => { if (drag) set(e) },
          up: () => { drag = false; slot.style.cursor = '' },
          end: async () => {
            const from = w.weight
            if (w.dial) move(w.dial, [{ opacity: 1 }, { opacity: 0 }], 250)
            if (from !== 600) await tween(450, t => w.weigh(mix(from, 600, t)))
          },
        }
      },
      leave(w) {
        w.lines.forEach(g => move(g, [{ opacity: 1 }, { opacity: 0 }], 250))
        slot.style.transition = ''
        return wait(200)
      },
    },

    graphic: {
      covers: true, // the word before stays until the curtain has passed over it
      async enter(w, passed) {
        w.letters.forEach(b => { b.style.opacity = 0 })
        const chips = w.chips = el('chips', w, INKS.map(p => `<u style="--ink:${p.chip}"></u>`).join(''))
        const curtain = el('curtain', w), sheets = INKS.map(p => { const c = el('sheet', curtain); c.style.background = p.key ? 'var(--bg)' : p.chip; return c })
        const text = el('sheet', curtain)
        w.letters.forEach(b => { const c = b.cloneNode(true); c.style.opacity = 1; text.append(c) })
        await Promise.all([...sheets, text].map((c, i) => {
          const last = i >= 3
          if (sheets[i]) setTimeout(() => chips.children[i].classList.add('on'), 200 + i * 80)
          return move(c, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], 700, SOFT, (last ? 3 : i) * 80).then(() => { if (!i) passed() })
        }))
        w.letters.forEach(b => { b.style.opacity = 1 })
        curtain.remove()
      },
      play(w) {
        const print = prints(w)
        w.append(print.canvas)
        print.canvas.style.opacity = 0
        const spot = { x: 0, y: 0, on: 0 }, goal = { x: 0, y: 0, on: 0 }
        let running = false
        const frame = () => {
          if (!w.contains(print.canvas)) return
          spot.x += (goal.x - spot.x) * .3
          spot.y += (goal.y - spot.y) * .3
          spot.on += (goal.on - spot.on) * (goal.on ? .34 : .14)
          const done = !goal.on && spot.on < .01
          w.letters.forEach(b => { b.style.opacity = done ? 1 : 0 })
          print.canvas.style.opacity = done ? 0 : 1
          if (done) { running = false; return }
          print.spot = spot
          print.draw()
          requestAnimationFrame(frame)
        }
        const go = () => { if (!running) { running = true; requestAnimationFrame(frame) } }
        const follow = e => {
          const r = w.getBoundingClientRect(), f = r.width / w.wide
          goal.x = (e.clientX - r.left) / f
          goal.y = (e.clientY - r.top) / f
          if (spot.on < .02) { spot.x = goal.x; spot.y = goal.y }
          goal.on = 1
          go()
        }
        return { over: follow, move: follow, out: () => { goal.on = 0 }, end: () => { goal.on = 0; return move(w.chips, [{ opacity: 1 }, { opacity: 0 }], 250) } }
      },
    },
  }

  // ---------- running order ----------
  let lastMove = null // where the mouse is, for words that start under it
  addEventListener('pointermove', e => { lastMove = e }, { passive: true })
  let inside = false, visible = true, held = false, game = null
  if (mouse) {
    slot.addEventListener('pointerenter', e => { inside = true; game?.over?.(e) })
    slot.addEventListener('pointerleave', e => { inside = false; game?.out?.(e) })
    slot.addEventListener('pointerdown', e => { if (e.button === 0) { held = true; game?.down?.(e) } })
    addEventListener('pointermove', e => { if (inside || held) game?.move?.(e) }, { passive: true })
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (held) { held = false; game?.up?.(); if (!inside) game?.out?.() } })
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting }).observe(title)

  const clean = w => {
    w.getAnimations({ subtree: true }).forEach(a => a.cancel())
    w.querySelectorAll('i').forEach(i => i.remove())
    w.classList.remove('on')
    w.dial = null
    w.removeAttribute('style')
    w.style.width = w.wide + 'em'
    w.letters.forEach(b => { b.style.cssText = `left:${b.spot.x}em` })
  }

  const run = async () => {
    let before = null
    for (let i = 0; ; i = (i + 1) % words.length) {
      const w = words[i], scene = scenes[w.dataset.scene]
      slot.style.width = w.wide + 'em'
      w.classList.add('on')
      if (mouse && w.dataset.scene === 'brand') { const g = words.find(x => x.dataset.scene === 'graphic'); (window.requestIdleCallback || setTimeout)(() => prints(g)) }
      const passed = () => { if (before) clean(before); before = null }
      await scene.enter(w, passed)
      if (mouse) {
        game = scene.play(w)
        if (inside) game.over?.(lastMove)
      }
      const hold = HOLD - (scene.tail || 0)
      for (let left = hold; left > 0; left -= 100) {
        await wait(100)
        if (inside || held || !visible || document.hidden || performance.now() < busy) left = hold
      }
      const last = mouse ? game : scene.play(w)
      game = null
      await last?.end?.()
      await scene.leave?.(w)
      w.letters.forEach(b => { b.style.opacity = 1 })
      w.querySelectorAll('i').forEach(i => i.remove())
      if (scenes[words[(i + 1) % words.length].dataset.scene].covers) { before = w; continue }
      await Promise.all(w.letters.map((b, n) => move(b, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-.3em)' }], 320, 'cubic-bezier(.5,0,.8,.4)', n * 28)))
      clean(w)
    }
  }

  document.addEventListener('site:ready', async () => {
    await Promise.race([document.fonts.load('600 100px "DM Sans"'), wait(1500)])
    title.classList.add('live')
    words.forEach(split)
    words.forEach(w => w.classList.remove('on'))
    slot.style.width = words[0].wide + 'em'
    slot.offsetWidth
    title.classList.add('ready')
    run()
  }, { once: true })
})()
