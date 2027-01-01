// Home title: each role acts itself out, then reacts to the mouse while it stays on screen.
//   UX / UI  a cursor drags the word into place and clicks it · drag it yourself
//   Web      a browser grows from phone to desktop, then the outline fills in · slide between outline and solid
//   Brand    drawn from construction lines, then tries the brand colors · each letter takes a color
//   Graphic  built from solid shapes and printed out of register · the print layers follow the mouse
// Sizes are in em, so everything scales with the title. main.js sends "site:ready" when the page may start moving.
(() => {
  const title = document.querySelector('.hero-title')
  if (!title || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const slot = title.querySelector('.hero-word'), words = [...slot.children]
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches
  const COLORS = ['#ffd60a', '#ff5c47', '#5b8cff']
  const HOLD = 1500 // milliseconds a finished word stays before the next one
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
    return a.finished.then(() => { if (e.isConnected) { a.commitStyles(); a.cancel() } }, () => {})
  }
  const at = (x, y, rest = '') => ({ transform: `translate(${x}em,${y}em) ${rest}` })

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
        let from = null, x = 0, y = 0
        const show = on => move(w.box, [{ opacity: getComputedStyle(w.box).opacity }, { opacity: on ? 1 : 0 }], 200)
        const drop = () => {
          if (!from) return
          from = null
          slot.classList.remove('held')
          move(w, [{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], 650, POP)
        }
        slot.classList.add('grab')
        return {
          over: () => show(true),
          out: () => { if (!from) show(false) },
          down: e => { from = e; x = y = 0; slot.classList.add('held'); slot.setPointerCapture(e.pointerId); e.preventDefault() },
          move: e => { if (from) { x = e.clientX - from.clientX; y = e.clientY - from.clientY; w.style.transform = `translate(${x}px,${y}px)` } },
          up: drop,
          end: () => { drop(); slot.classList.remove('grab') },
        }
      },
    },

    web: {
      async enter(w) {
        const line = el('line', w), full = w.wide + .3, phone = .74
        const solid = el('solid', w)
        w.letters.forEach(b => { line.append(b.cloneNode(true)); solid.append(b.cloneNode(true)); b.style.opacity = 0 })
        const win = el('win', w, '<s><u></u><u></u><u></u></s><em>390</em>'), size = win.querySelector('em')
        w.style.setProperty('--fill', 0)
        const small = (phone - .24) / w.wide
        const steps = [[phone, small, 390], [phone + (full - phone) * .45, small + (1 - small) * .45, 810], [full, 1, 1440]]
        await Promise.all([move(win, [{ opacity: 0, width: phone + 'em' }, { opacity: 1, width: phone + 'em' }], 350), move(line, [{ opacity: 0, transform: `scale(${small})` }, { opacity: 1, transform: `scale(${small})` }], 350)])
        for (let i = 1; i < 3; i++) {
          const [a, b] = [steps[i - 1], steps[i]], t0 = performance.now(), ms = 620
          const count = () => {
            const t = Math.min(1, (performance.now() - t0) / ms)
            size.textContent = Math.round(a[2] + (b[2] - a[2]) * (1 - (1 - t) ** 3))
            if (t < 1 && win.isConnected) requestAnimationFrame(count)
          }
          count()
          await Promise.all([move(win, [{ width: a[0] + 'em' }, { width: b[0] + 'em' }], ms), move(line, [{ transform: `scale(${a[1]})` }, { transform: `scale(${b[1]})` }], ms)])
          await wait(120)
        }
        w.style.transition = '--fill .75s ' + SOFT
        w.style.setProperty('--fill', 1)
        await wait(650)
        move(win, [{ opacity: 1 }, { opacity: 0 }], 400)
        await wait(150)
        w.style.transition = ''
      },
      play(w) {
        const bar = el('bar', w)
        const back = () => { w.style.transition = '--fill .6s ' + OUT; w.style.setProperty('--fill', 1); bar.classList.remove('on') }
        return {
          move: e => {
            const r = w.getBoundingClientRect(), p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width / 1.06))
            w.style.transition = '--fill .15s linear'
            w.style.setProperty('--fill', p)
            bar.classList.add('on')
          },
          out: back, end: back,
        }
      },
    },

    brand: {
      async enter(w) {
        const grid = ['cap', 'mid', 'base'].map(n => el('rule ' + n, w))
        const rings = w.letters.filter(b => 'adn'.includes(b.dataset.c)).map(b => {
          const r = el('circle', w, '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="49.5" pathLength="1"/></svg>')
          r.style.left = b.spot.x + b.spot.w / 2 - .27 - (b.dataset.c === 'd' ? .03 : 0) + 'em'
          return r.querySelector('circle')
        })
        const posts = [w.letters[0].spot.x + .075, w.letters.at(-1).spot.x + w.letters.at(-1).spot.w - .05].map(x => { const p = el('rule post', w); p.style.left = x + 'em'; return p })
        const line = el('line', w)
        w.letters.forEach(b => line.append(b.cloneNode(true)))
        w.style.setProperty('--fill', 1)
        w.letters.forEach(b => { b.style.opacity = 0 })
        line.style.opacity = 0
        grid.forEach((g, i) => move(g, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 700, OUT, i * 90))
        posts.forEach((g, i) => move(g, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], 600, OUT, 200 + i * 90))
        rings.forEach((c, i) => move(c, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 800, SOFT, 250 + i * 120))
        await wait(650)
        await Promise.all([...line.children].map((b, i) => move(b, [{ opacity: 0 }, { opacity: 1 }], 350, OUT, i * 70)).concat(move(line, [{ opacity: 0 }, { opacity: 1 }], 200)))
        await wait(150)
        move(line, [{ opacity: 1 }, { opacity: 0 }], 200, OUT, 60)
        // filled in, one palette after the other, ending in white
        for (const c of [...COLORS, '#fff']) {
          w.letters.forEach((b, i) => setTimeout(() => { b.style.color = c; b.style.opacity = 1 }, i * 35))
          await wait(c === '#fff' ? 200 : 230)
        }
        const away = [...grid, ...posts].map(g => move(g, [{ opacity: 1 }, { opacity: 0 }], 450)).concat(rings.map(c => move(c, [{ opacity: 1 }, { opacity: 0 }], 450)))
        line.remove()
        await Promise.all(away)
      },
      play(w) {
        let n = 0, last = null
        w.letters.forEach(b => { b.style.transition = 'color .25s, transform .45s ' + POP })
        const calm = () => { last = null; w.letters.forEach(b => { b.style.color = '#fff'; b.style.transform = '' }) }
        return {
          move: e => {
            const r = w.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * w.wide
            const b = w.letters.findLast(l => l.spot.x <= x) || w.letters[0]
            if (b === last) return
            if (last) last.style.transform = ''
            last = b
            b.style.color = COLORS[n++ % COLORS.length]
            b.style.transform = 'translateY(-.05em)'
          },
          out: calm, end: calm,
        }
      },
    },

    graphic: {
      async enter(w) {
        const shapes = ['disc', 'quarter', 'square', 'half', 'disc', 'square', 'quarter']
        w.classList.add('print')
        w.style.setProperty('--px', -1)
        w.style.setProperty('--py', .6)
        await Promise.all(w.letters.map(async (b, i) => {
          b.style.opacity = 0
          const s = el('shape ' + shapes[i], w), side = Math.min(.5, Math.max(.3, b.spot.w * .86))
          s.style.cssText = `left:${b.spot.x + b.spot.w / 2 - side / 2}em;width:${side}em;height:${side}em;top:${.915 - side}em;background:${COLORS[i % 3]}`
          await move(s, [{ transform: 'translateY(.5em) rotate(-90deg) scale(0)' }, { transform: 'none' }], 620, POP, i * 65)
          await wait(160)
          move(s, [{ transform: 'none', opacity: 1 }, { transform: 'scale(.5) rotate(45deg)', opacity: 0 }], 260, SOFT)
          await move(b, [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'none' }], 380, POP, 60)
          b.style.transform = ''
          s.remove()
        }))
        await wait(260)
        // the color layers slide into register
        w.style.transition = `--px .7s ${POP}, --py .7s ${POP}`
        w.style.setProperty('--px', 0)
        w.style.setProperty('--py', 0)
        await wait(600)
      },
      play(w) {
        const set = (x, y, t) => { w.style.transition = `--px ${t}, --py ${t}`; w.style.setProperty('--px', x); w.style.setProperty('--py', y) }
        const calm = () => set(0, 0, '.7s ' + POP)
        return {
          move: e => {
            const r = w.getBoundingClientRect(), c = v => Math.max(-1, Math.min(1, v))
            set(c((e.clientX - r.left - r.width / 2) / (r.width / 2)) * 1.3, c((e.clientY - r.top - r.height / 2) / (r.height / 2)), '.2s ease-out')
          },
          out: calm, end: calm,
        }
      },
    },
  }

  // ---------- running order ----------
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
    w.classList.remove('print', 'on')
    w.removeAttribute('style')
    w.style.width = w.wide + 'em'
    w.letters.forEach(b => { b.style.cssText = `left:${b.spot.x}em` })
  }

  const run = async () => {
    for (let i = 0; ; i = (i + 1) % words.length) {
      const w = words[i], scene = scenes[w.dataset.scene]
      slot.style.width = w.wide + 'em'
      w.classList.add('on')
      await scene.enter(w)
      if (mouse) {
        game = scene.play(w)
        if (inside) game.over?.()
      }
      for (let left = HOLD; left > 0; left -= 100) {
        await wait(100)
        if (inside || held || !visible || document.hidden) left = Math.max(left, 900)
      }
      game?.end?.()
      game = null
      w.querySelectorAll('i').forEach(i => i.remove())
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
