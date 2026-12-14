// All behaviour for the site lives here.
// Astro's ClientRouter swaps pages without a full reload, so each feature is
// (re)started on `astro:page-load` and must be safe to run more than once.

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

/* ---------------------------------------------------------------- clock */
function lagosTime() {
  try {
    return new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit' }).format(new Date());
  } catch {
    return '';
  }
}
function initClock() {
  const paint = () => $$('[data-clock]').forEach((el) => (el.textContent = lagosTime()));
  paint();
  if (!window.__clock) window.__clock = setInterval(paint, 20000);
}

/* --------------------------------------------------------- cursor light */
// Each [data-light] section tracks the pointer and exposes it as --mx / --my.
// The CSS decides what the light looks like there (glow, band, dot grid).
function initLight() {
  $$('[data-light]').forEach((el) => {
    if (el.dataset.lightReady) return;
    el.dataset.lightReady = 'true';
    el.addEventListener(
      'pointermove',
      (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
        el.classList.add('is-lit');
      },
      { passive: true }
    );
    el.addEventListener('pointerleave', () => el.classList.remove('is-lit'));
  });
}

/* --------------------------------------------------------------- reveal */
let revealer;
function initReveal() {
  revealer?.disconnect();
  const items = $$('[data-reveal]:not(.is-in)');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }
  revealer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        revealer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
  );
  items.forEach((el) => revealer.observe(el));
}

/* ------------------------------------------------------------------ nav */
// Full at the very top and once the footer arrives. Small in between,
// so it stays out of the way of the work. Hover or focus opens it again.
function paintNav() {
  const nav = $('[data-nav]');
  if (!nav) return;
  const foot = $('#foot');
  const atFoot = foot ? foot.getBoundingClientRect().top < window.innerHeight * 0.75 : false;
  nav.classList.toggle('is-small', window.scrollY > 80 && !atFoot);
}
function initNav() {
  const nav = $('[data-nav]');
  if (!nav) return;
  // The nav element persists between pages, so refresh which link is current.
  const path = location.pathname;
  $$('.nav__link', nav).forEach((a) => {
    const href = a.getAttribute('href');
    const here = href && href !== '#' && path.startsWith(href);
    if (here) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (!window.__navBound) {
    window.__navBound = true;
    window.addEventListener('scroll', paintNav, { passive: true });
    window.addEventListener('resize', paintNav, { passive: true });
  }
  paintNav();
}

/* -------------------------------------------------------- selected work */
function initWork() {
  const section = $('[data-work]');
  if (!section || section.dataset.ready) return;
  section.dataset.ready = 'true';

  const picks = $$('button.pick', section);
  const cards = $$('.card', section);
  const list = $('[data-work-list]', section);
  const stack = $('[data-stack]', section);
  const line = $('[data-work-line]', section);
  const tag = $('[data-work-tag]', section);
  const caseLink = $('[data-work-case]', section);
  const siteLink = $('[data-work-site]', section);
  const n = picks.length;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canHover = window.matchMedia('(hover: hover)');
  const chips = window.matchMedia('(max-width: 720px)');
  let sel = 0;
  let swapTimer;
  let alive = true;

  /* ---- choosing a project ---- */
  const show = (i) => {
    i = ((i % n) + n) % n;
    if (i === sel) return;
    sel = i;
    picks.forEach((b, k) => b.setAttribute('aria-pressed', String(k === sel)));
    cards.forEach((c, k) => (c.dataset.pos = String((k - sel + n) % n)));

    // Let the old words leave before the new ones arrive.
    section.classList.add('is-swapping');
    clearTimeout(swapTimer);
    swapTimer = setTimeout(() => {
      const d = picks[sel].dataset;
      line.textContent = d.line;
      tag.textContent = d.tag;
      caseLink.href = d.href;
      siteLink.href = d.url;
      siteLink.textContent = d.domain;
      section.classList.remove('is-swapping');
    }, 180);

    // On phones the names are a row of chips: keep the active one in view.
    if (list.scrollWidth > list.clientWidth) {
      list.scrollTo({ left: Math.max(0, picks[sel].parentElement.offsetLeft - 20), behavior: 'smooth' });
    }
    wake();
  };

  /* ---- the names grow under the cursor ----
     Each name has a size s from 0 to 1. Its target comes from how many rows
     away the cursor is; the chosen project never drops below REST. Every frame
     s moves part of the way to its target, which gives the soft, springy feel. */
  const REST = 0.4; // size of the chosen project when the cursor is elsewhere
  const SPREAD = 0.85; // how many rows the growth spreads over
  const EASE = 0.16; // share of the remaining distance covered each frame
  const size = picks.map((_, i) => (i === 0 ? REST : 0));
  let pointerY = null;
  let focused = -1;
  let running = false;
  let intent;

  const targets = () => {
    const r = list.getBoundingClientRect();
    const rowH = r.height / n;
    return picks.map((_, i) => {
      if (chips.matches) return 0;
      let t = i === sel ? REST : 0;
      if (pointerY !== null) {
        const d = (pointerY - (r.top + (i + 0.5) * rowH)) / rowH;
        t = Math.max(t, Math.exp(-(d * d) / (2 * SPREAD * SPREAD)));
      }
      if (i === focused) t = 1;
      return t;
    });
  };

  /* ---- the covers respond to scroll ----
     p is 0 when the stack enters at the bottom of the screen, 0.5 when it is
     centred and 1 when it leaves at the top. The CSS turns p into a small tilt,
     a drift and a band of light. p is eased so it glides instead of jumping. */
  let p = 0.5;
  let pTarget = 0.5;
  const readScroll = () => {
    const r = stack.getBoundingClientRect();
    pTarget = clamp((window.innerHeight - r.top) / (window.innerHeight + r.height), 0, 1);
  };
  const moveStack = () => {
    if (calm.matches) return false;
    p += (pTarget - p) * 0.12;
    if (Math.abs(pTarget - p) < 0.0005) p = pTarget;
    stack.style.setProperty('--p', p.toFixed(4));
    return p !== pTarget;
  };

  const frame = () => {
    if (!alive) return;
    const t = targets();
    let moving = false;
    picks.forEach((b, i) => {
      const next = calm.matches ? t[i] : size[i] + (t[i] - size[i]) * EASE;
      size[i] = Math.abs(t[i] - next) < 0.002 ? t[i] : next;
      if (size[i] !== t[i]) moving = true;
      b.style.setProperty('--s', size[i].toFixed(4));
    });
    running = moveStack() || moving;
    if (running) requestAnimationFrame(frame);
  };
  function wake() {
    if (!running) {
      running = true;
      requestAnimationFrame(frame);
    }
  }

  list.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !canHover.matches) return;
    pointerY = e.clientY;
    wake();
    // Resting on a name for a moment chooses it. Sweeping past does not.
    const row = e.target.closest('button.pick');
    clearTimeout(intent);
    if (row) intent = setTimeout(() => show(picks.indexOf(row)), 110);
  });
  list.addEventListener('pointerleave', () => {
    pointerY = null;
    clearTimeout(intent);
    wake();
  });
  picks.forEach((b, i) => {
    b.addEventListener('click', () => show(i));
    b.addEventListener('focus', () => {
      if (!b.matches(':focus-visible')) return;
      focused = i;
      show(i);
      wake();
    });
    b.addEventListener('blur', () => {
      focused = -1;
      wake();
    });
  });

  /* ---- swipe the covers on touch ---- */
  let startX = null;
  stack.addEventListener('pointerdown', (e) => (startX = e.pointerType === 'mouse' ? null : e.clientX));
  stack.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) >= 40) show(sel + (dx < 0 ? 1 : -1));
  });
  stack.addEventListener('pointercancel', () => (startX = null));

  const onScroll = () => {
    readScroll();
    wake();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  readScroll();
  p = pTarget;
  wake();
  document.addEventListener(
    'astro:before-swap',
    () => {
      alive = false;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    },
    { once: true }
  );
}

/* --------------------------------------------------- testimonial player */
function initPlayer() {
  const section = $('[data-player]');
  if (!section || section.dataset.ready) return;
  section.dataset.ready = 'true';

  const video = $('[data-video]', section);
  const captions = $$('[data-caption]', section);
  const ticks = $$('.tick', section);
  const progress = $('[data-progress]', section);
  const starts = ticks.map((t) => Number(t.dataset.at));
  const restIndex = Math.max(0, captions.findIndex((c) => c.dataset.rest));
  let live = false;

  const paint = () => {
    let now = restIndex;
    if (live) {
      now = 0;
      starts.forEach((s, i) => {
        if (video.currentTime >= s) now = i;
      });
    }
    captions.forEach((c, i) => c.classList.toggle('is-on', i === now));
    ticks.forEach((t, i) => t.setAttribute('aria-pressed', String(live && i === now)));
    progress.style.width = live && video.duration ? `${(video.currentTime / video.duration) * 100}%` : '0%';
  };

  const setLive = (on) => {
    live = on;
    section.dataset.state = on ? 'live' : 'ringing';
    paint();
  };

  const playFrom = (seconds) => {
    setLive(true);
    try {
      video.currentTime = seconds;
    } catch {}
    const started = video.play();
    if (started?.catch) started.catch(() => setLive(false));
  };

  const hangUp = () => {
    video.pause();
    try {
      video.currentTime = 0;
    } catch {}
    setLive(false);
  };

  $('[data-answer]', section).addEventListener('click', () => playFrom(0));
  $('[data-end]', section).addEventListener('click', hangUp);
  ticks.forEach((t, i) => t.addEventListener('click', () => playFrom(starts[i])));
  video.addEventListener('timeupdate', paint);
  video.addEventListener('ended', hangUp);

  // Be polite: stop talking when the visitor has scrolled away or left the page.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && live) hangUp();
    }).observe(section);
  }
  document.addEventListener('astro:before-swap', () => video.pause(), { once: true });

  paint();
}

/* -------------------------------------------------------- /work filter */
function initFilter() {
  const root = $('[data-filter]');
  if (!root || root.dataset.ready) return;
  root.dataset.ready = 'true';

  const buttons = $$('[data-filter-value]', root);
  const items = $$('[data-filter-item]', root);
  const count = $('[data-filter-count]', root);

  const apply = (value) => {
    let shown = 0;
    items.forEach((el) => {
      const hide = value !== 'All' && el.dataset.filterItem !== value;
      el.hidden = hide;
      if (!hide) {
        shown += 1;
        el.classList.add('is-in');
      }
    });
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filterValue === value)));
    count.textContent = `${shown} ${shown === 1 ? 'project' : 'projects'}`;
  };

  buttons.forEach((b) =>
    b.addEventListener('click', () => {
      const value = b.dataset.filterValue;
      // Where the browser supports it, the tiles glide to their new places.
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (document.startViewTransition && !reduced) document.startViewTransition(() => apply(value));
      else apply(value);
    })
  );
}

/* ------------------------------------------------------ spotify embeds */
// Eleven players are heavy, so each one loads only when it is about to be seen.
function initSpotify() {
  const slots = $$('[data-spotify]:not([data-loaded])');
  if (!slots.length) return;
  const load = (el) => {
    el.dataset.loaded = 'true';
    const frame = document.createElement('iframe');
    frame.src = `https://open.spotify.com/embed/track/${el.dataset.spotify}?utm_source=generator&theme=0`;
    frame.title = el.dataset.title;
    frame.loading = 'lazy';
    frame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    el.append(frame);
  };
  if (!('IntersectionObserver' in window)) return slots.forEach(load);
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        load(entry.target);
        io.unobserve(entry.target);
      });
    },
    { rootMargin: '300px' }
  );
  slots.forEach((el) => io.observe(el));
}

/* -------------------------------------------------------- explore rooms */
// A room "wakes up" (colour, width, its description) under the pointer or keyboard
// focus. On touch screens there is no hover, so the room nearest the middle of
// the screen wakes instead.
function initRooms() {
  const wrap = $('[data-rooms]');
  if (!wrap || wrap.dataset.ready) return;
  wrap.dataset.ready = 'true';
  const rooms = $$('.room', wrap);
  const wake = (room) => rooms.forEach((r) => r.classList.toggle('is-awake', r === room));

  if (matchMedia('(hover: hover)').matches) {
    rooms.forEach((r) => {
      r.addEventListener('pointerenter', () => wake(r));
      r.addEventListener('focus', () => wake(r));
    });
    wrap.addEventListener('pointerleave', () => wake(null));
    wrap.addEventListener('focusout', (e) => {
      if (!wrap.contains(e.relatedTarget)) wake(null);
    });
    return;
  }

  const onScroll = () => {
    if (!wrap.isConnected) return;
    const mid = window.innerHeight / 2;
    const box = wrap.getBoundingClientRect();
    if (box.bottom < 0 || box.top > window.innerHeight) return wake(null);
    let best = null;
    let bestGap = Infinity;
    rooms.forEach((r) => {
      const b = r.getBoundingClientRect();
      const gap = Math.abs((b.top + b.bottom) / 2 - mid);
      if (gap < bestGap) {
        bestGap = gap;
        best = r;
      }
    });
    wake(best);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('astro:before-swap', () => window.removeEventListener('scroll', onScroll), { once: true });
  onScroll();
}

/* ------------------------------------------- project images: the glide */
// Any .tilts element. The picture drifts so the spot under the cursor moves
// toward the middle. The glide is eased slowly on purpose: it should feel
// led, not chased. Styles are in global.css.
function initGlide() {
  if (!window.matchMedia('(hover: hover)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const REACH = 3.6; // most the picture glides, in % of its size
  const EASE = { on: 0.07, px: 0.055, py: 0.055, lx: 0.1, ly: 0.1 };
  $$('.tilts').forEach((root) => {
    if (root.dataset.glide) return;
    root.dataset.glide = 'true';
    const el = $('[data-tilt]', root);
    const now = { on: 0, px: 0, py: 0, lx: 50, ly: 50 };
    const to = { ...now };
    let running = false;
    const frame = () => {
      let moving = false;
      for (const k in now) {
        now[k] += (to[k] - now[k]) * EASE[k];
        if (Math.abs(to[k] - now[k]) < 0.002) now[k] = to[k];
        else moving = true;
        el.style.setProperty('--' + k, now[k].toFixed(3));
      }
      running = moving && el.isConnected;
      if (running) requestAnimationFrame(frame);
    };
    const wake = () => {
      if (!running) {
        running = true;
        requestAnimationFrame(frame);
      }
    };
    root.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      const x = clamp((e.clientX - r.left) / r.width, 0, 1);
      const y = clamp((e.clientY - r.top) / r.height, 0, 1);
      to.on = 1;
      to.px = (0.5 - x) * 2 * REACH;
      to.py = (0.5 - y) * 2 * REACH;
      to.lx = x * 100;
      to.ly = y * 100;
      wake();
    });
    root.addEventListener('pointerleave', () => {
      to.on = 0;
      to.px = 0;
      to.py = 0;
      wake();
    });
  });
}

/* --------------------------------------------- headings that breathe */
// Each letter of every h1 and h2 grows a little when the cursor is near it
// and eases back after. The heading keeps its full text for screen readers.
// Add data-still to a heading to leave it alone.
function initBreathe() {
  if (!window.matchMedia('(hover: hover)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const REACH = 1.7; // how many letters the growth spreads over
  const EASE = 0.14; // share of the remaining distance covered each frame
  $$('h1, h2').forEach((h) => {
    if (h.dataset.breathe || 'still' in h.dataset) return;
    h.dataset.breathe = 'true';
    h.setAttribute('aria-label', h.innerText.replace(/\s+/g, ' ').trim()); // innerText reads a <br> as a space
    const chars = [];
    // Wrap the letters of each text node, leaving <br> and other tags in place.
    const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach((node) => {
      if (!node.nodeValue.trim()) return;
      const frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) return frag.appendChild(document.createTextNode(' '));
        const word = document.createElement('span');
        word.className = 'word';
        word.setAttribute('aria-hidden', 'true');
        [...part].forEach((c) => {
          const s = document.createElement('span');
          s.className = 'ch';
          s.textContent = c;
          word.appendChild(s);
          chars.push({ el: s, g: 0 });
        });
        frag.appendChild(word);
      });
      node.replaceWith(frag);
    });

    let running = false;
    let mx = null;
    let my = null;
    const frame = () => {
      let moving = false;
      const unit = parseFloat(getComputedStyle(h).fontSize) * 0.62; // about one letter wide
      chars.forEach((c) => {
        let t = 0;
        if (mx !== null) {
          // The letter scales about its own middle, so its centre stays put.
          const r = c.el.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          const d = Math.hypot((mx - cx) / unit, (my - cy) / (unit * 2.2));
          t = Math.exp(-(d * d) / (2 * REACH * REACH));
        }
        c.g += (t - c.g) * EASE;
        if (Math.abs(t - c.g) < 0.003) c.g = t;
        else moving = true;
        c.el.style.setProperty('--g', c.g.toFixed(4));
      });
      running = moving && h.isConnected;
      if (running) requestAnimationFrame(frame);
    };
    const wake = () => {
      if (!running) {
        running = true;
        requestAnimationFrame(frame);
      }
    };
    h.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX;
      my = e.clientY;
      wake();
    });
    h.addEventListener('pointerleave', () => {
      mx = my = null;
      wake();
    });
  });
}

/* ------------------------------------------------- about: short version */
// With a mouse the rows open on hover (CSS). On touch screens one row is
// always open: the first to begin with, then whichever was tapped last.
function initTimeline() {
  const list = $('[data-timeline]');
  if (!list || list.dataset.ready) return;
  list.dataset.ready = 'true';
  if (window.matchMedia('(hover: hover)').matches) return;
  const rows = $$('.tl', list);
  const open = (row) => rows.forEach((r) => r.classList.toggle('is-on', r === row));
  open(rows[0]);
  rows.forEach((r) => r.addEventListener('click', () => open(r)));
}

/* --------------------------------------------------- about: in pictures */
// Wide screens: CSS drifts the photos; this lights the one under the cursor,
// keeps the counter and label in step, and opens a photo large on click.
// Phones: a deck of prints. Swipe or tap the top one to send it to the back.
function initPics() {
  const reel = $('[data-pics]');
  if (!reel || reel.dataset.ready) return;
  reel.dataset.ready = 'true';

  const ring = $('[data-pics-ring]', reel);
  const cards = $$('.pic', ring);
  const box = $('[data-pics-box]', reel);
  const boxImg = $('img', box);
  const countEl = $('[data-pics-count]');
  const capEl = $('[data-pics-caption]');
  const n = cards.length;
  const phone = window.matchMedia('(max-width: 760px)');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let top = 0;
  let inView = true;
  let touched = false;
  let hover = false;

  const place = () => {
    cards.forEach((c, i) => {
      c.dataset.pos = String((i - top + n) % n);
      c.classList.toggle('is-open', i === top);
    });
    countEl.textContent = String(top + 1).padStart(2, '0');
    capEl.textContent = cards[top].dataset.label;
  };
  const open = (i) => {
    top = (i + n) % n;
    place();
  };

  // The large view
  const show = (card) => {
    const im = $('img', card);
    boxImg.src = im.currentSrc || im.src;
    boxImg.alt = im.alt;
    box.dataset.on = 'true';
  };
  const hide = () => (box.dataset.on = 'false');
  ring.addEventListener('click', (e) => {
    if (phone.matches) return;
    const card = e.target.closest('.pic');
    if (card) show(card);
  });
  box.addEventListener('click', hide);
  const onKey = (e) => {
    if (e.key === 'Escape') hide();
  };
  document.addEventListener('keydown', onKey);

  // The deck
  const fling = (side) => {
    const card = cards[top];
    card.classList.remove('is-held');
    card.classList.add('is-gone');
    card.style.transform = `translate(${side * 130}%, 6%) rotate(${side * 18}deg)`;
    open(top + 1);
    setTimeout(() => {
      card.classList.remove('is-gone');
      card.style.transform = '';
    }, 400);
  };
  const io = new IntersectionObserver(([e]) => (inView = e.isIntersecting), { threshold: 0.1 });
  io.observe(reel);
  const auto = setInterval(() => {
    if (calm.matches || !phone.matches || !inView || touched || hover) return;
    fling(-1);
  }, 3600);

  // Mouse: the photo under the cursor becomes the current one.
  reel.addEventListener('pointermove', (e) => {
    if (phone.matches || e.pointerType === 'touch') return;
    const card = e.target.closest('.pic');
    const i = card ? cards.indexOf(card) : -1;
    if (i >= 0 && i !== top) open(i);
  });
  reel.addEventListener('pointerenter', () => (hover = true));
  reel.addEventListener('pointerleave', () => (hover = false));

  reel.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !phone.matches) return show(cards[top]);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      touched = true;
      open(top + (e.key === 'ArrowRight' ? 1 : -1));
      if (box.dataset.on === 'true') show(cards[top]);
    }
  });

  // Touch: drag the top print.
  let startX = 0;
  let startY = 0;
  let moved = 0;
  let active = false;
  reel.addEventListener('pointerdown', (e) => {
    if (!phone.matches) return;
    active = true;
    touched = true;
    startX = e.clientX;
    startY = e.clientY;
    moved = 0;
    cards[top].classList.add('is-held');
  });
  reel.addEventListener('pointermove', (e) => {
    if (!active) return;
    const dx = e.clientX - startX;
    moved = Math.max(moved, Math.abs(dx));
    if (Math.abs(dx) > 6) cards[top].style.transform = `translate(${dx}px, ${(e.clientY - startY) * 0.15}px) rotate(${dx * 0.05}deg)`;
  });
  const release = (e) => {
    if (!active) return;
    active = false;
    const dx = e.clientX - startX;
    const card = cards[top];
    if (Math.abs(dx) > 64) fling(Math.sign(dx));
    else if (moved < 6 && e.type === 'pointerup') fling(-1);
    else {
      card.classList.remove('is-held');
      card.style.transform = '';
    }
  };
  reel.addEventListener('pointerup', release);
  reel.addEventListener('pointercancel', release);

  const reset = () => {
    active = false;
    touched = false;
    hide();
    cards.forEach((c) => {
      c.style.transform = '';
      c.classList.remove('is-held', 'is-gone');
    });
    place();
  };
  phone.addEventListener('change', reset);
  place();

  document.addEventListener(
    'astro:before-swap',
    () => {
      clearInterval(auto);
      io.disconnect();
      document.removeEventListener('keydown', onKey);
      phone.removeEventListener('change', reset);
    },
    { once: true }
  );
}

/* ----------------------------------------------------------------- boot */
function boot() {
  initClock();
  initLight();
  initReveal();
  initNav();
  initWork();
  initPlayer();
  initFilter();
  initSpotify();
  initRooms();
  initTimeline();
  initPics();
  initGlide();
  initBreathe();
}

document.addEventListener('astro:page-load', boot);
