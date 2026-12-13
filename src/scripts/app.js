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

  const picks = $$('.pick', section);
  const cards = $$('.card', section);
  const list = $('[data-work-list]', section);
  const stack = $('[data-stack]', section);
  const line = $('[data-work-line]', section);
  const tag = $('[data-work-tag]', section);
  const caseLink = $('[data-work-case]', section);
  const siteLink = $('[data-work-site]', section);
  const n = picks.length;
  let sel = 0;
  let manual = false; // once the visitor picks, scrolling stops choosing for them
  let swapTimer;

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
      const li = picks[sel].parentElement;
      list.scrollTo({ left: Math.max(0, li.offsetLeft - 20), behavior: 'smooth' });
    }
  };

  picks.forEach((b, i) =>
    b.addEventListener('click', () => {
      manual = true;
      show(i);
    })
  );

  // Swipe the stack left or right.
  let startX = null;
  stack.addEventListener('pointerdown', (e) => (startX = e.pointerType === 'mouse' ? null : e.clientX));
  stack.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) < 40) return;
    manual = true;
    show(sel + (dx < 0 ? 1 : -1));
  });
  stack.addEventListener('pointercancel', () => (startX = null));

  // Scrolling through the section walks through the projects.
  const onScroll = () => {
    if (manual || !section.isConnected) return;
    const r = section.getBoundingClientRect();
    const vh = window.innerHeight;
    if (r.bottom < 0 || r.top > vh) return;
    show(clamp(Math.floor(((vh * 0.7 - r.top) / (r.height * 0.9)) * n), 0, n - 1));
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('astro:before-swap', () => window.removeEventListener('scroll', onScroll), { once: true });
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
}

document.addEventListener('astro:page-load', boot);
