// Builds the site from src/ into docs/ (the folder GitHub Pages serves). Run: node build.mjs
// No dependencies. All text lives in src/content/*.json, all styling in src/styles.css.
import { readFileSync as read, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs'
import { dirname } from 'node:path'
import { createHash } from 'node:crypto'

const SRC = 'src/', OUT = 'docs/'
const json = f => JSON.parse(read(`${SRC}content/${f}.json`, 'utf8'))
const site = json('site')
const CASES = ['megaverse-web', 'megaverse-branding', 'tenenbaum-web'] // /project-<name>
const PROJECTS = ['the-vault', 'kiero', 'cerec-depot']                 // /projects/<name>

// ---------- helpers ----------
const amp = s => s.replace(/&(?!#?\w+;)/g, '&amp;')
const attr = s => amp(s.replace(/<[^>]+>/g, '')).replace(/"/g, '&quot;')
const isVideo = s => s.endsWith('.mp4')

// In styles.css, "@[a|b|c|d]" means phone | tablet (810+) | desktop (1280+) | large (1920+).
const BP = ['', '(min-width:810px)', '(min-width:1280px)', '(min-width:1920px)']
const expandCss = css => css.replace(/([^{}]+)\{([^{}]*@\[[^{}]*)\}/g, (_, sel, body) => {
  const decls = body.split(';').map(d => d.trim()).filter(Boolean)
  const pick = (d, i) => d.replace(/@\[([^\]]*)\]/g, (_, v) => v.split('|')[i].trim())
  let out = `${sel}{${decls.map(d => pick(d, 0)).join(';')}}`
  for (let i = 1; i < 4; i++) {
    const changed = decls.filter(d => pick(d, i) !== pick(d, i - 1)).map(d => pick(d, i))
    if (changed.length) out += `\n@media ${BP[i]}{${sel.trim()}{${changed.join(';')}}}`
  }
  return out
})

function webpWidth(file) {
  const b = read(file), kind = b.toString('latin1', 12, 16)
  if (kind === 'VP8X') return 1 + b.readUIntLE(24, 3)
  if (kind === 'VP8L') return 1 + (b.readUInt16LE(21) & 0x3fff)
  return b.readUInt16LE(26) & 0x3fff
}

// "photo.m.webp" next to "photo.webp" is an optional smaller copy for phones.
function img(root, src, { alt = '', sizes = '100vw', eager = false, cls = '' } = {}) {
  const small = src.replace(/\.webp$/, '.m.webp')
  const set = small !== src && existsSync(SRC + small)
    ? ` srcset="${root}${small} ${webpWidth(SRC + small)}w, ${root}${src} ${webpWidth(SRC + src)}w" sizes="${sizes}"` : ''
  return `<img${cls && ` class="${cls}"`} src="${root}${src}"${set} alt="${attr(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`
}
const video = (root, src, { alt = '', cls = '' } = {}) =>
  `<video${cls && ` class="${cls}"`} data-src="${root}${src}" poster="${root}${src.replace('.mp4', '.poster.jpg')}" muted loop playsinline preload="none" ${alt ? `aria-label="${attr(alt)}"` : 'aria-hidden="true"'}></video>`
const media = (root, src, opt = {}) => (isVideo(src) ? video : img)(root, src, opt)
// "wideHeight" is the fixed image height in px on screens over 1920px (without it the image keeps its shape)
const ratios = (r, h) => `style="${r.map((v, i) => `--r${i}:${v}`).join(';')}${h ? `;--h:${h}px` : ''}"`

const maskLines = lines => lines.map(t => `<span class="mask"><span>${amp(t)}</span></span>`).join('')
const arrowUpRight = '<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 12l1.41 1.41L11 7.83V20h2V7.83l5.58 5.59L20 12l-8-8-8 8z"/></svg>'
// Text whose letters roll up one after another on hover. KERN keeps the font's own letter spacing for split words.
const KERN = { Wo: -.052, To: -.091, et: -.014, to: -.014, Le: -.022, at: -.011, ke: -.038 }
const roll = text => `<span class="roll" aria-hidden="true">${[...text].map((c, i) => {
  const k = KERN[(text[i - 1] || '') + c], ch = c === ' ' ? '&nbsp;' : attr(c)
  return `<i data-c="${ch}" style="--i:${i}${k ? `;margin-left:${k}em` : ''}">${ch}</i>`
}).join('')}</span>`
const pill = (href, text) => `<a class="pill rv" href="${href}" aria-label="${attr(text)}">${roll(text)}</a>`

// ---------- shared sections ----------
const NAV = [['Home', '', 'home'], ['Work', 'work', 'work'], ['About', 'about', 'about'], ['Contact', 'contact', 'contact']]
const link = (root, href) => root + href || './'

const nav = (root, page) => `
<header class="nav" id="top">
  <a class="logo" href="${link(root, '')}" aria-label="Home"><img src="${root}media/logo.svg" alt="" width="56" height="40"></a>
  <button class="dots" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="menu"><i></i><i></i><i></i><i></i></button>
  <a class="nav-cta" href="${root}contact" aria-label="Get in touch"><span class="line">${roll('Get in touch')}</span></a>
</header>
<div class="menu" id="menu" role="dialog" aria-modal="true" aria-label="Menu" hidden>
  <button class="menu-close" type="button" aria-label="Close menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" stroke-width="2" d="M5 5l14 14M19 5L5 19"/></svg></button>
  <nav aria-label="Main">${NAV.map(([t, h, id], i) => `
    <a href="${link(root, h)}" aria-label="${t}"${id === page ? ' aria-current="page"' : ''}><span class="up">${roll(t)}${id === page ? `<sup aria-hidden="true">(${i + 1})</sup>` : ''}</span></a>`).join('')}
  </nav>
  <p class="menu-foot"><span>${site.copyright}</span><a class="ul" href="${site.linkedin}" target="_blank" rel="noopener" aria-label="LinkedIn">${roll('LinkedIn')}</a></p>
</div>`

const cta = root => `
<section class="cta">
  <p class="rv">Think I’d fit your project?</p>
  <h2>${maskLines(['Get in touch!'])}</h2>
  ${pill(root + 'contact', "Let's Chat!")}
</section>`

const footer = () => {
  const set = `<span>${site.marquee.map(amp).join(' • ')} • </span>`
  return `
<footer class="footer">
  <div class="marquee big rv" aria-hidden="true"><div class="track">${set.repeat(4)}</div></div>
  <div class="foot">
    <p class="rv">${site.copyright}</p>
    <div class="rv"><a class="ul" href="${site.linkedin}" target="_blank" rel="noopener" aria-label="LinkedIn">${roll('LinkedIn')}${arrowUpRight}</a></div>
    <div class="rv"><a class="ul" href="#top" data-top aria-label="Go Back to Top">${roll('Go Back to Top')}</a></div>
  </div>
</footer>`
}

const logos = root => {
  const set = [1, 2, 3, 4, 5, 6, 7].map(i => `<div class="logo-${i}"><img src="${root}media/logos/logo-${i}.webp" alt="" loading="lazy"></div>`).join('')
  return `
<section class="logos rv" aria-hidden="true"><div class="track">${set.repeat(4)}</div></section>`
}

const card = (root, c) => `
<a class="card rv" href="${root}${c.href}">
  <div class="card-img">${media(root, c.img, { sizes: '(min-width:810px) 50vw, 100vw' })}</div>
  <div class="card-text"><div><h3>${amp(c.title)}</h3><p>${amp(c.tags)}</p></div><time>${c.year}</time></div>
</a>`

// Project with summary (Work page)
const project = (root, p, i) => `
  <a class="project rv" href="${root}${p.href}">
    <p class="project-n">(0${i + 1}) (${p.kind || 'Case study'})</p>
    <div class="project-img">${media(root, p.media, { sizes: '(min-width:1920px) 920px, (min-width:1280px) 720px, 100vw' })}</div>
    <div class="project-text"><div><p class="client">${amp(p.client)}</p><h2>${amp(p.title)}</h2><p>${amp(p.text)}</p></div>
    <ul>${p.tags.map(t => `<li>${amp(t)}</li>`).join('')}</ul></div>
  </a>`

// Latest projects on Home: layers on a curved wall that turns while scrolling (src/main.js). Every layer has a copy for the floor reflection
const ride = (root, list) => `
  <div class="ride" style="--count:${list.length}"><div class="stage">${list.map((p, i) => {
    const pic = media(root, p.media, { sizes: '(min-width:810px) 45vw, 90vw' }), still = media(root, p.media.replace('.mp4', '.poster.jpg'), { sizes: '(min-width:810px) 45vw, 90vw' })
    return `
    <a class="piece" href="${root}${p.href}" aria-label="${attr(`${p.name}: ${p.title}`)}">
      <div class="piece-name"><span>${amp(p.name)}</span><span class="mirror" aria-hidden="true">${amp(p.name)}</span></div>
      <div class="piece-img"><div>${pic}</div><div class="mirror" aria-hidden="true">${still}</div></div>
      <div class="piece-info"><p><b>(0${i + 1})</b> ${amp(p.kind)} — ${p.year}</p><h3>${amp(p.title)}</h3></div>
      <p class="piece-tags">${p.tags.map(amp).join(' · ')}</p>
    </a>`
  }).join('')}
  </div></div>`

const experience = about => `
<section class="split exp${about ? ' exp-about' : ''}">
  <h2>${maskLines(['Experience'])}</h2>
  <div class="exp-list">${site.experience.map(e => `
    <article class="rv">
      <h3>${amp(e.company)}</h3>
      <div><p>${amp(about && e.roleAbout || e.role)}</p><time>${e.dates}</time></div>${about ? `
      <p class="exp-text">${amp(e.text)}</p>` : ''}
    </article>`).join('')}
  </div>
</section>`

const zoom = (root, src, cls = '') => `
<section class="zoom ${cls}"><div>${img(root, src)}</div></section>`

// ---------- page shell ----------
function page(file, { id, title = site.name, description = site.description, share = 'media/share/home.webp', body, notFound }) {
  const root = file.includes('/') ? '../' : ''
  const path = file.replace(/(index)?\.html$/, '')
  const desc = attr(description), head = attr(title)
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${notFound ? `<script>document.write('<base href="' + (location.hostname.endsWith('github.io') ? '/' + location.pathname.split('/')[1] + '/' : '/') + '">')</script>
<meta name="robots" content="noindex">` : `<link rel="canonical" href="${site.url}/${path}">
<meta property="og:url" content="${site.url}/${path}">`}
<title>${head}</title>
<meta name="description" content="${desc}">
<meta property="og:type" content="website">
<meta property="og:title" content="${head}">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="${site.url}/${share}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0a0a0a">
<link rel="icon" href="${root}media/favicon.png">
<link rel="preload" href="${root}assets/fonts/dm-sans-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}assets/styles.css?v=${VERSION}">
<script>document.documentElement.className = 'js'${id === 'home' ? `
// The greeting plays when Home is the first page opened or is refreshed, not when coming from another page of the site
;(() => {
  const type = performance.getEntriesByType('navigation')[0]?.type, inside = document.referrer.startsWith(location.origin + '/')
  let seen = false
  try { seen = sessionStorage.greeted; sessionStorage.greeted = 1 } catch {}
  if (type === 'reload' || (type !== 'back_forward' && !inside && !seen)) document.documentElement.className += ' greet'
})()` : ''}</script>
<script src="${root}assets/lenis.min.js" defer></script>
${id === 'home' ? `<script src="${root}assets/hero.js?v=${VERSION}" defer></script>
` : ''}<script src="${root}assets/main.js?v=${VERSION}" defer></script>
</head>
<body class="page-${id}">
<a class="skip" href="#main">Skip to content</a>${nav(root, id)}
<main id="main">${body(root)}
</main>${footer()}
</body>
</html>
`
  mkdirSync(dirname(OUT + file), { recursive: true })
  writeFileSync(OUT + file, html)
}

// ---------- pages ----------
const home = root => {
  const h = site.home
  return `
<div class="preloader" aria-hidden="true" data-words="${attr(JSON.stringify(site.greetings))}"><p>${site.greetings[0]}</p><i></i></div>
<section class="hero">
  <h1 class="vh">${site.name}, UX/UI &amp; Brand Designer</h1>
  <p class="hero-intro rv">${amp(h.intro)}</p>
  <div class="hero-title rv" aria-hidden="true"><div class="hero-word">${h.words.map((w, i) => `<span data-scene="${['ux', 'web', 'brand', 'graphic'][i]}"${i ? '' : ' class="on"'}>${w}</span>`).join('')}</div><p class="hero-role">${h.role}</p></div>
  <div class="hero-foot"><p class="rv">${h.left}</p><p class="rv">${amp(h.right)}</p></div>
</section>
<section class="hero-video rv"><div class="frame">${video(root, 'media/home/hero.mp4', { cls: 'wide' })}${video(root, 'media/home/hero-mobile.mp4', { cls: 'narrow' })}</div></section>${logos(root)}
<section class="latest">
  <div class="latest-head"><h2>${maskLines(['Latest', 'Projects'])}</h2><p class="rv">${amp(h.projectsText)}</p></div>${ride(root, h.projects)}
</section>
<section class="other rv"><a href="${root}work" aria-label="Other Work"><span class="line">${roll('Other Work')}</span>${arrowUpRight}</a></section>${experience(false)}${zoom(root, 'media/home/posters.webp')}${cta(root)}`
}

const work = root => `
<section class="work-head"><p class="rv">${site.work.years}</p><h1>${maskLines(site.work.title)}</h1></section>
<section class="projects">${site.work.projects.map((p, i) => project(root, p, i)).join('')}
</section>`

const about = root => {
  const a = site.about
  return `
<section class="about-head"><h1>${maskLines(a.title)}</h1></section>
<section class="about-intro">
  <div class="portrait rv">${img(root, 'media/about/portrait.webp', { alt: 'Portrait of Rob Rodriguez', eager: true })}</div>
  <p class="lead rv">${amp(a.lead)}</p>
  <p class="rv">${amp(a.text)}</p>
</section>${logos(root)}
<section class="expertise">
  <h2>${maskLines(['My', 'Expertise'])}</h2>
  <div class="exp-cards">${a.expertise.map((e, i) => `
    <article class="rv"><p>(${i + 1})</p><h3>${amp(e.title)}</h3>${e.short
      ? `<p class="not-sm">${amp(e.text)}</p><p class="sm-only">${amp(e.short)}</p>` : `<p>${amp(e.text)}</p>`}</article>`).join('')}
  </div>
</section>
<section class="split tools"><h2>${maskLines(['Favourite', 'Tools'])}</h2><ul>${a.tools.map(t => `<li class="rv"><img src="${root}media/tools/${t.toLowerCase().replace(' ', '-')}.webp" alt="${t}" loading="lazy"></li>`).join('')}</ul></section>
<section class="split playlist"><h2>${maskLines(['My', 'Playlist'])}</h2><iframe class="rv" src="${amp(a.playlist)}" title="Rob's Spotify playlist" height="352" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe></section>
<section class="split motivation"><h2>${maskLines(['Motivation'])}</h2><div>${a.motivation.map(t => `<p class="rv">${amp(t)}</p>`).join('')}</div></section>${zoom(root, 'media/about/web-layouts.webp', 'zoom-web')}${experience(true)}${zoom(root, 'media/home/posters.webp')}${cta(root)}`
}

const contact = root => {
  const c = site.contact
  return `
<section class="contact">
  <div class="contact-form">
    <h1>${maskLines([c.title])}</h1><p class="rv">${amp(c.text)}</p><h2 class="rv">${c.formTitle}</h2>
    <form action="${site.formEndpoint}" method="post">
      <input class="rv" name="name" type="text" placeholder="Name" aria-label="Name" autocomplete="name" required>
      <input class="rv" name="email" type="email" placeholder="E-Mail" aria-label="E-mail" autocomplete="email" required>
      <textarea class="rv" name="message" placeholder="Message" aria-label="Message" required></textarea>
      <button class="rv" type="submit" aria-label="Send Email">${roll('Send Email')}</button>
      <p class="form-note" role="status"></p>
    </form>
  </div>
  <div class="contact-img rv">${img(root, 'media/contact/say-hello.webp', { cls: 'not-sm', eager: true })}${img(root, 'media/contact/say-hello-mobile.webp', { cls: 'sm-only' })}</div>
</section>
<section class="info rv">
  <div><h2>Follow me</h2><a class="ul" href="${site.linkedin}" target="_blank" rel="noopener" aria-label="LinkedIn">${roll('LinkedIn')}</a></div>
  <div><h2>Current location</h2><p>${site.location}</p></div>${site.email ? `
  <div><h2>Email me</h2><p class="email">${site.email}</p></div>` : ''}
</section>`
}

// ---------- case studies ----------
const more = (root, list) => `
<section class="more">
  <div class="marquee works rv" aria-hidden="true"><div class="track">${'<span>More Works</span><span class="dim">More Works</span>'.repeat(8)}</div></div>
  <h2 class="vh">More works</h2>
  <div class="cards">${list.map(c => card(root, c)).join('')}</div>
</section>`

const SIZES = { inset: '(min-width:1920px) 1440px, (min-width:1280px) 1080px, 100vw', half: '(min-width:810px) 50vw, 100vw' }
const figure = (root, m, size) => `<figure class="rv"${m.id ? ` id="${m.id}"` : ''}><div class="frame" ${ratios(m.ratio, m.wideHeight)}>${media(root, m.src, { alt: m.caption, sizes: SIZES[size] })}</div>${m.caption ? `<figcaption>${amp(m.caption)}</figcaption>` : ''}</figure>`
// Links and images inside text are written from the site root, e.g. "./project-megaverse-web"
const rich = (root, s) => amp(s).replace(/(src|href)="(?:\.\/)?(?=project|media)/g, `$1="${root}`)

const BLOCKS = {
  rule: () => '<hr class="b-rule rv">',
  heading: b => `<section class="b-heading"><h2>${maskLines([b.text])}</h2></section>`,
  text: (b, root) => `<section class="b-text${b.label ? ' has-label' : b.body[0].startsWith('<h3') ? ' sub' : ''}">${b.label ? `<h3 class="label rv">${amp(b.label).replace(/\s*<br>/g, ' <br>')}</h3>` : ''}<div class="prose rv">${b.body.map(p => rich(root, p)).join('')}</div></section>`,
  media: (b, root) => `<section class="b-media ${b.size}${b.caption ? ' cap' : ''}"${b.wideWidth ? ` style="--w:${b.wideWidth}px"` : ''}>${figure(root, b, b.size)}</section>`,
  pair: (b, root) => `<section class="b-media pair">${b.items.map(m => figure(root, m, 'half')).join('')}</section>`,
  stagger: (b, root) => `<section class="b-media stagger cap">${b.items.map(m => figure(root, m, 'half')).join('')}</section>`,
  personas: (b, root) => `<section class="b-media personas cap">${b.items.map(m => figure(root, m, 'inset')).join('')}</section>`,
  stats: (b, root) => `<section class="b-stats">${b.items.map(s => `<div class="rv"><img src="${root}${s.icon}" alt="" loading="lazy"><p>${amp(s.text)}</p></div>`).join('')}</section>`,
  // Thumbnails that grow into a large view when clicked (main.js). Without scripts they open the image file.
  gallery: (b, root) => `<section class="b-media gallery cap"><ul>${b.items.map((s, i) => `<li class="rv"><a class="thumb" href="${root}${s}" aria-label="Enlarge image ${i + 1} of ${b.items.length}">${img(root, s, { alt: `${b.caption}, ${i + 1} of ${b.items.length}`, sizes: '(min-width:1280px) 480px, 50vw' })}</a></li>`).join('')}</ul>
  <p class="caption rv">${amp(b.caption)}</p></section>`,
}

const caseStudy = (d, kind) => root => `
<article class="case ${kind}">
<section class="case-head">
  <div><h1>${maskLines([d.title])}</h1><p class="rv">${rich(root, d.intro)}</p></div>
  <dl>${d.meta.map(([k, v, href]) => `<div class="rv"><dt>${amp(k)}</dt><dd>${href ? `<a class="ul" href="${amp(href)}" target="_blank" rel="noopener" aria-label="${attr(k)}: ${attr(v)}">${roll(v)}${arrowUpRight}</a>` : amp(v)}</dd></div>`).join('')}</dl>
</section>
<section class="case-hero rv"><div class="frame" ${ratios(d.hero.ratio)}>${media(root, d.hero.src, { alt: `${d.title} project cover`, eager: true })}</div></section>${d.summary ? `
<section class="summary">
  <h2>${maskLines(['Quick Summary'])}</h2>
  <div class="s-resp rv"><h3>Key responsibilities</h3><ul>${d.summary.responsibilities.map(r => `<li>${amp(r)}</li>`).join('')}</ul></div>
  <div class="s-dur rv"><h3>Duration</h3><p>${d.summary.duration}</p></div>
  <div class="s-role rv"><h3>Role</h3>${d.summary.role.map(r => `<p>${amp(r)}</p>`).join('')}</div>
  <div class="s-team rv"><h3>Team</h3><ul>${d.summary.team.map(t => t.split('|')).map(([n, r]) => `<li><span>${n.replace(/\s*x/, ' x')}</span>${amp(r)}</li>`).join('')}</ul></div>
</section>` : ''}
${d.blocks.map(b => BLOCKS[b.type](b, root)).join('\n')}${more(root, d.more)}
</article>`

const missing = () => `
<section class="missing"><h1>${maskLines(['Page not found'])}</h1>${pill('./', 'Go Home')}</section>`

// ---------- write everything ----------
rmSync(OUT, { recursive: true, force: true })
for (const dir of ['media', 'assets']) cpSync(SRC + dir, OUT + dir, { recursive: true })
const css = expandCss(read(SRC + 'styles.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')).replace(/\n\s*\n+/g, '\n')
const js = read(SRC + 'main.js', 'utf8'), heroJs = read(SRC + 'hero.js', 'utf8')
writeFileSync(OUT + 'assets/styles.css', css)
writeFileSync(OUT + 'assets/main.js', js)
writeFileSync(OUT + 'assets/hero.js', heroJs)
const VERSION = createHash('sha1').update(css + js + heroJs).digest('hex').slice(0, 8)

page('index.html', { id: 'home', body: home })
page('work.html', { id: 'work', body: work })
page('about.html', { id: 'about', body: about })
page('contact.html', { id: 'contact', body: contact })
const share = n => ['webp', 'jpg'].map(x => `media/share/${n}.${x}`).find(f => existsSync(SRC + f))
for (const n of CASES) page(`project-${n}.html`, { id: 'case', body: caseStudy(json(n), 'case-long'), share: share(n) })
for (const n of PROJECTS) page(`projects/${n}.html`, { id: 'case', body: caseStudy(json(n), 'case-short') })
page('404.html', { id: 'missing', title: `Page not found | ${site.name}`, body: missing, notFound: true })

const urls = ['', 'work', 'about', 'contact', ...CASES.map(n => `project-${n}`), ...PROJECTS.map(n => `projects/${n}`)]
writeFileSync(OUT + 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `<url><loc>${site.url}/${u}</loc></url>`).join('\n')}
</urlset>
`)
writeFileSync(OUT + 'robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`)
writeFileSync(OUT + '.nojekyll', '')
if (existsSync('CNAME')) cpSync('CNAME', OUT + 'CNAME') // the custom domain, added when the site goes live
console.log(`Built ${urls.length + 1} pages into ${OUT}`)
