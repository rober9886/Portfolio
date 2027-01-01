(() => {
  const $ = (s, el = document) => el.querySelector(s)
  const $$ = (s, el = document) => [...el.querySelectorAll(s)]
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  // Smooth wheel scrolling
  const lenis = !calm && window.Lenis ? new Lenis({ autoRaf: true }) : null
  $('[data-top]').addEventListener('click', e => {
    e.preventDefault()
    lenis ? lenis.scrollTo(0) : scrollTo(0, 0)
  })

  // Navigation hides on the way down and returns on the way up
  const nav = $('.nav')
  let last = scrollY
  addEventListener('scroll', () => {
    if (Math.abs(scrollY - last) < 6) return
    nav.classList.toggle('hide', scrollY > last && scrollY > 120)
    last = scrollY
  }, { passive: true })
  nav.addEventListener('focusin', () => nav.classList.remove('hide'))

  // Home video: a window of 75% opens to the full screen while it scrolls in, stays a moment, and closes on the way out
  const film = $('.hero-video')
  if (film && !calm) {
    film.classList.add('opens')
    const frame = film.firstElementChild, ease = t => t * t * (3 - 2 * t)
    const part = (v, a, b) => ease(Math.min(1, Math.max(0, (v - a) / (b - a))))
    const size = () => {
      const r = film.getBoundingClientRect(), h = innerHeight
      if (r.bottom < 0 || r.top > h) return
      const shut = 1 - part(-r.top, -.8 * h, .22 * h), out = part(-r.top, .62 * h, 1.45 * h), s = Math.max(shut, out)
      frame.style.setProperty('--side', 12.5 * s + '%')
      frame.style.setProperty('--bottom', 25 * shut + '%')
      frame.style.setProperty('--top', 25 * out + '%')
      frame.style.setProperty('--round', 16 * s + 'px')
    }
    addEventListener('scroll', size, { passive: true })
    addEventListener('resize', size)
    size()
  }

  // Latest projects: the layers hang on the inside of a cylinder around the visitor. Scrolling turns it; layers at
  // different depths and speeds give the parallax, and the mouse adds a little more
  const ride = $('.ride')
  if (ride && !calm) {
    ride.classList.add('on')
    const pieces = $$('.piece', ride), stage = $('.stage', ride), mouse = { x: 0, y: 0 }, soft = { x: 0, y: 0, at: null }
    // depth: how far in front of the wall, speed: how fast it passes by
    const KINDS = { 'piece-name': { depth: 0, speed: 1 }, 'piece-img': { depth: .05, speed: 1.16 }, 'piece-info': { depth: .02, speed: .86 }, 'piece-tags': { depth: .03, speed: 1.3 } }
    let layers = [], unit = 0, active = false
    const measure = () => {
      unit = pieces[0].offsetWidth
      // on phones the labels sit right under the title, which can take one or two lines
      pieces.forEach(p => {
        const info = $('.piece-info', p), tags = $('.piece-tags', p)
        tags.style.top = innerWidth < 810 ? info.offsetTop + info.offsetHeight + 12 + 'px' : ''
      })
      layers = pieces.map(p => [...p.children].map(e => ({ e, ...KINDS[e.className], x: e.offsetLeft + e.offsetWidth / 2 - unit / 2 })))
    }
    // Which project is in front: 0, 1, 2… It lingers a little on every project
    const where = () => {
      const r = ride.getBoundingClientRect(), h = innerHeight, span = ride.offsetHeight - h, n = pieces.length - 1
      if (r.top > 0) return -.55 * Math.min(1, r.top / h)
      const v = Math.min(1, -r.top / span) * n, i = Math.min(n - 1, Math.floor(v)), t = v - i
      return i + .45 * t + .55 * t * t * t * (t * (t * 6 - 15) + 10)
    }
    const draw = () => {
      if (!active) return
      const goal = where()
      if (soft.at === null) soft.at = goal
      soft.at += (goal - soft.at) * .14
      soft.x += (mouse.x - soft.x) * .06
      soft.y += (mouse.y - soft.y) * .06
      const R = unit * 2.4, step = Math.max(1.25 * unit, .95 * innerWidth) / R
      layers.forEach((list, i) => {
        const d = i - soft.at, far = Math.abs(d)
        pieces[i].classList.toggle('now', far < .5)
        pieces[i].style.visibility = far > 1.15 ? 'hidden' : ''
        if (far > 1.15) return
        list.forEach(l => {
          const turn = l.x / R + d * step * l.speed - soft.x * (.005 + l.depth * .12)
          l.e.style.transform = `translate(${-l.x}px,${-soft.y * l.depth * 220}px) translateZ(${R}px) rotateY(${-turn}rad) translateZ(${-R + l.depth * unit}px)`
          if (l.e.className === 'piece-img') l.e.style.filter = far > .02 ? `brightness(${(1 - far * .75).toFixed(3)})` : ''
          else l.e.style.opacity = Math.max(0, 1 - far * (l.e.className === 'piece-name' ? 1 : 2)).toFixed(3)
        })
      })
      requestAnimationFrame(draw)
    }
    measure()
    document.fonts?.ready.then(measure)
    addEventListener('resize', measure)
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1 } }, { passive: true })
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !active) { active = true; soft.at = null; draw() } else if (!e.isIntersecting) active = false
    }, { rootMargin: '10% 0px' }).observe(ride)
    // Keyboard: bring the focused project to the front
    pieces.forEach((p, i) => p.addEventListener('focus', () => {
      if (!p.matches(':focus-visible')) return
      stage.scrollLeft = 0
      const y = ride.getBoundingClientRect().top + scrollY + (ride.offsetHeight - innerHeight) * i / (pieces.length - 1)
      lenis ? lenis.scrollTo(y) : scrollTo(0, y)
    }))
  }

  // Menu
  const menu = $('.menu'), dots = $('.dots')
  const behind = [nav, $('main'), $('.footer')]
  const setMenu = open => {
    if (open) menu.hidden = false
    menu.offsetWidth // register the start state so the transition runs
    menu.classList.toggle('open', open)
    dots.setAttribute('aria-expanded', open)
    behind.forEach(el => { el.inert = open })
    document.documentElement.style.overflow = open ? 'hidden' : ''
    open ? lenis?.stop() : lenis?.start()
    if (open) return $('.menu-close').focus({ preventScroll: true })
    dots.focus({ preventScroll: true })
    setTimeout(() => { if (!menu.classList.contains('open')) menu.hidden = true }, 350)
  }
  const closeMenu = () => { if (menu.classList.contains('open')) setMenu(false) }
  dots.addEventListener('click', () => setMenu(true))
  $('.menu-close').addEventListener('click', closeMenu)
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu() })
  addEventListener('pageshow', e => { if (e.persisted) closeMenu() })

  // Reveals: play a little after entering the screen, reset once the block is back below it
  const show = els => els.forEach((el, i) => {
    if (el.classList.contains('in')) return
    el.style.setProperty('--d', Math.min(i, 6) * 80 + 'ms')
    el.classList.add('in')
  })
  const enter = new IntersectionObserver(entries => show(entries.filter(e => e.isIntersecting).map(e => e.target)), { rootMargin: '0px 0px -8%' })
  const edge = new IntersectionObserver(entries => {
    show(entries.filter(e => e.isIntersecting && e.target.closest('.foot')).map(e => e.target))
    entries.forEach(({ target, isIntersecting, boundingClientRect: r }) => {
      if (!isIntersecting && r.top > 0) target.classList.remove('in')
    })
  })
  const startReveals = () => {
    const all = $$('.rv, .mask, .zoom > div')
    all.forEach(el => { enter.observe(el); edge.observe(el) })
    // At the end of the page nothing can stay hidden near the bottom edge
    const atEnd = () => { if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) show(all.filter(el => el.getBoundingClientRect().top < innerHeight)) }
    addEventListener('scroll', atEnd, { passive: true })
    setTimeout(atEnd, 300)
    document.dispatchEvent(new Event('site:ready')) // starts the Home title (hero.js)
  }

  // Videos load and play only while visible
  const videos = new IntersectionObserver(entries => entries.forEach(({ target: v, isIntersecting }) => {
    if (!isIntersecting) return v.pause()
    if (!v.src) v.src = v.dataset.src
    if (calm) v.controls = true
    else v.play().catch(() => {})
  }), { rootMargin: '200px' })
  $$('video').forEach(v => videos.observe(v))

  // Home greeting (a small script in the page head decides if it plays)
  const FIRST = 600, EACH = 360 // milliseconds each greeting stays on screen
  const loader = $('.preloader')
  if (loader && !calm && document.documentElement.classList.contains('greet')) {
    const greetings = JSON.parse(loader.dataset.words), p = $('p', loader)
    const end = FIRST + EACH * (greetings.length - 1)
    loader.style.setProperty('--load', end + 'ms')
    lenis?.stop()
    greetings.slice(1).forEach((w, i) => setTimeout(() => { p.textContent = w }, FIRST + i * EACH))
    setTimeout(() => { loader.classList.add('done'); lenis?.start(); startReveals() }, end)
    setTimeout(() => loader.remove(), end + 1100)
  } else {
    loader?.remove()
    startReveals()
  }

  // Over a project card the mouse cursor turns into a round "Go check it" badge
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && $('.piece, .project, .card')) {
    const badge = document.createElement('div')
    badge.className = 'badge'
    badge.setAttribute('aria-hidden', 'true')
    badge.innerHTML = `<svg class="ring" viewBox="0 0 100 100"><path id="ring" fill="none" d="M11.5 50a38.5 38.5 0 0 1 77 0a38.5 38.5 0 0 1-77 0"/><text fill="currentColor"><textPath href="#ring" textLength="241.9">GO CHECK IT&#160;·&#160;GO CHECK IT&#160;·&#160;</textPath></text></svg>
      <svg class="go" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="1.75" d="M4 12h15M13 6l6 6-6 6"/></svg>`
    document.body.append(badge)
    document.documentElement.classList.add('has-badge')
    const follow = e => {
      badge.style.transform = `translate(${e.clientX}px,${e.clientY}px)`
      badge.classList.toggle('on', !!e.target.closest?.('.piece, .project, .card'))
    }
    addEventListener('pointermove', follow, { passive: true })
    addEventListener('pointerover', follow, { passive: true }) // also when the page scrolls under a still mouse
    document.documentElement.addEventListener('pointerleave', () => badge.classList.remove('on'))
    addEventListener('pageshow', () => badge.classList.remove('on'))
  }

  // Thumbnail grids: a click makes the image grow from its place in the grid to a large view
  $$('.gallery').forEach(gallery => {
    const thumbs = $$('.thumb', gallery), view = document.createElement('dialog')
    const chevron = '<svg viewBox="0 0 24 24" width="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M9 5l7 7-7 7"/></svg>'
    view.className = 'viewer'
    view.setAttribute('aria-label', $('.caption', gallery).textContent)
    view.innerHTML = `<img alt=""><button type="button" class="close" aria-label="Close"><svg viewBox="0 0 24 24" width="20" aria-hidden="true"><path stroke="currentColor" stroke-width="2" d="M5 5l14 14M19 5L5 19"/></svg></button>
      <button type="button" class="prev" aria-label="Previous image">${chevron}</button><button type="button" class="next" aria-label="Next image">${chevron}</button><p aria-live="polite"></p>`
    gallery.append(view)
    const big = $('img', view)
    let at = 0, closing = false
    const put = i => {
      thumbs[at].style.visibility = ''
      at = (i + thumbs.length) % thumbs.length
      const small = $('img', thumbs[at])
      thumbs[at].style.visibility = 'hidden'
      big.style.backgroundImage = `url("${small.currentSrc || small.src}")`
      big.src = thumbs[at].href
      big.alt = small.alt
      $('p', view).textContent = `${at + 1} / ${thumbs.length}`
    }
    // Moves the large image between the thumbnail's place and the middle of the screen
    const grow = back => {
      const a = thumbs[at].getBoundingClientRect(), b = big.getBoundingClientRect()
      const small = { transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width})` }
      return big.animate(back ? [{ transform: 'none' }, small] : [small, { transform: 'none' }], { duration: calm ? 0 : back ? 400 : 600, easing: 'cubic-bezier(.22,.8,.2,1)', fill: back ? 'forwards' : 'none' })
    }
    const close = async () => {
      if (closing) return
      closing = true
      view.classList.remove('on')
      const move = grow(true)
      await Promise.race([move.finished, new Promise(r => setTimeout(r, 600))]) // never wait on a stalled animation
      thumbs[at].style.visibility = ''
      view.close()
      move.cancel()
      document.documentElement.style.overflow = ''
      lenis?.start()
      thumbs[at].focus({ preventScroll: true })
      closing = false
    }
    const step = n => {
      if (closing) return
      put(at + n)
      big.animate([{ opacity: 0, transform: `translateX(${calm ? 0 : n * 40}px)` }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'ease-out' })
    }
    thumbs.forEach((t, i) => t.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      put(i)
      lenis?.stop()
      document.documentElement.style.overflow = 'hidden'
      view.showModal()
      grow()
      view.offsetWidth // register the start state so the fade runs
      view.classList.add('on')
    }))
    $('.prev', view).addEventListener('click', () => step(-1))
    $('.next', view).addEventListener('click', () => step(1))
    view.addEventListener('click', e => { if (e.target === view || e.target.closest('.close')) close() })
    view.addEventListener('cancel', e => { e.preventDefault(); close() })
    view.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); close() }
      if (e.key === 'ArrowLeft') step(-1)
      if (e.key === 'ArrowRight') step(1)
    })
  })

  // Contact form
  const form = $('.contact form')
  form?.addEventListener('submit', async e => {
    e.preventDefault()
    const note = $('.form-note', form), button = $('button', form)
    button.disabled = true
    note.textContent = 'Sending…'
    try {
      const r = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      })
      if (!r.ok) throw new Error(r.status)
      form.reset()
      note.textContent = 'Thank you! Your message was sent.'
    } catch {
      note.textContent = 'Something went wrong. Please try again, or reach me on LinkedIn.'
    }
    button.disabled = false
  })
})()
