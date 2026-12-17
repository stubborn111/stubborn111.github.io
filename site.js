'use strict';
const root = document.documentElement;
const cover = document.querySelector('#cover');
const about = document.querySelector('#about');
const portrait = document.querySelector('.portrait img');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const dark = matchMedia('(prefers-color-scheme: dark)');
const themes = document.querySelectorAll('.theme');
let followSystem = true;
try {
  followSystem = !['day', 'night'].includes(localStorage.getItem('zs-color'));
} catch {}
function setTheme(theme) {
  root.dataset.theme = theme;
  for (const button of themes) {
    const label = theme === 'day' ? 'Switch to night mode' : 'Switch to day mode';
    button.title = label;
    button.setAttribute('aria-label', label);
  }
}
function systemTheme() {
  return dark.matches ? 'night' : 'day';
}
setTheme(root.dataset.theme || systemTheme());
dark.addEventListener('change', () => {
  if (followSystem) setTheme(systemTheme());
});
for (const button of themes)
  button.addEventListener('click', () => {
    followSystem = false;
    setTheme(root.dataset.theme === 'day' ? 'night' : 'day');
    try {
      localStorage.setItem('zs-color', root.dataset.theme);
    } catch {}
  });

// Keep all entries available to search engines and to visitors without JavaScript.
const filters = document.querySelector('.filters');
const entries = [...document.querySelectorAll('.work')];
function filterWorks(mode) {
  for (const item of entries) item.hidden = mode === 'selected' && !item.classList.contains('selected');
  for (const button of filters.children)
    button.setAttribute('aria-pressed', String(button.dataset.filter === mode));
}
for (const button of filters.children)
  button.addEventListener('click', () => filterWorks(button.dataset.filter));
function openDeepLink() {
  const entry = entries.find((el) => '#' + el.id === location.hash);
  if (entry) {
    if (entry.hidden) filterWorks('all');
    entry.scrollIntoView();
  }
}
filterWorks('all');
filters.hidden = false;
window.addEventListener('hashchange', openDeepLink);
const sections = [...document.querySelectorAll('nav a')].map((link) => [
  link,
  document.querySelector(link.hash),
]);
function markSection() {
  let current = sections[0][0];
  for (const [link, section] of sections) {
    if (section.getBoundingClientRect().top <= 125) current = link;
  }
  if (scrollY + innerHeight >= root.scrollHeight - 3) {
    // On tall screens the last two sections can share the same scroll position.
    const education = sections.find(([link]) => link.hash === '#education');
    const educationVisible = education && education[1].getBoundingClientRect().top > 0;
    current = location.hash === '#education' && educationVisible ? education[0] : sections.at(-1)[0];
  }
  for (const [link] of sections) {
    if (link === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
addEventListener('scroll', markSection, { passive: true });
addEventListener('resize', markSection);
addEventListener('hashchange', markSection);
markSection();

document.querySelector('.portrait').onclick = () => {
  if (reduced.matches) return;
  portrait.animate(
    ['rotate(0)', 'rotate(-12deg)', 'rotate(7deg)', 'rotate(0)'].map((transform) => ({ transform })),
    { duration: 720, easing: 'ease-in-out' },
  );
};

// Move the illustrated face to the final portrait position while revealing the journal.
const replay = initializeInk();
let entering = false;
function enter() {
  if (entering) return;
  entering = true;
  const remaining = cover.offsetHeight - scrollY;
  const animate = !reduced.matches && remaining > innerHeight * 0.4 && scrollY < cover.offsetHeight * 0.45;
  const start = document.querySelector('#dog').getBoundingClientRect();
  const end = portrait.getBoundingClientRect();
  const duration = 780;
  if (animate && !cover.getAnimations({ subtree: true }).length) {
    const face = document.createElement('img');
    face.src = 'assets/dog.svg';
    face.alt = '';
    const w = start.width * 1.08;
    Object.assign(face.style, {
      position: 'fixed',
      left: start.x + (start.width - w) / 2 + 'px',
      top: start.y - w * 0.04 + 'px',
      width: w + 'px',
      zIndex: 7,
      pointerEvents: 'none',
    });
    document.body.append(face);
    const x = end.x + end.width / 2 - start.x - start.width / 2;
    const y = end.y - remaining + end.height / 2 - start.y - w * 0.45;
    const dest = 'translate(' + x + 'px,' + y + 'px) scale(' + end.width / w + ')';
    const timing = { duration, easing: 'cubic-bezier(.3,.05,.2,1)' };
    const flight = face.animate(
      [
        { opacity: 0 },
        { opacity: 1, offset: 0.15 },
        { transform: dest, opacity: 1, offset: 0.8 },
        { transform: dest, opacity: 0 },
      ],
      timing,
    );
    flight.finished.then(
      () => face.remove(),
      () => face.remove(),
    );
    portrait.animate([{ opacity: 0 }, { opacity: 0, offset: 0.62 }, { opacity: 1 }], timing);
  }
  window.scrollTo({ top: cover.offsetHeight, behavior: animate ? 'smooth' : 'instant' });
  about.focus({ preventScroll: true });
  setTimeout(
    () => {
      entering = false;
    },
    animate ? duration : 0,
  );
}
for (const link of cover.querySelectorAll('a'))
  link.addEventListener('click', (e) => {
    e.preventDefault();
    enter();
  });
document.querySelector('.again').onclick = replay;
for (const link of document.querySelectorAll('a[href="#cover"]')) {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    if (location.hash) {
      try {
        history.replaceState(null, '', location.href.split('#')[0]);
      } catch {
        location.hash = 'cover';
      }
    }
    scrollTo({ top: 0, behavior: 'instant' });
    document.querySelector('.again').focus({ preventScroll: true });
    replay();
  });
}
// Native scrolling remains available throughout the content.
let startY;
cover.addEventListener(
  'touchstart',
  (event) => {
    startY = scrollY < 2 && event.touches.length === 1 ? event.touches[0].clientY : null;
  },
  { passive: true },
);
cover.addEventListener(
  'touchmove',
  (event) => {
    if (event.touches.length !== 1) {
      startY = null;
      return;
    }
    if (startY != null && event.cancelable && event.touches[0].clientY < startY) event.preventDefault();
  },
  { passive: false },
);
cover.addEventListener('touchcancel', () => {
  startY = null;
});
cover.addEventListener(
  'touchend',
  (event) => {
    if (startY != null && startY - event.changedTouches[0].clientY > 38 && scrollY < cover.offsetHeight) {
      if (event.cancelable) event.preventDefault();
      enter();
    }
    startY = null;
  },
  { passive: false },
);
let distance = 0,
  lastWheel = 0;
cover.addEventListener(
  'wheel',
  (event) => {
    if (event.ctrlKey || event.deltaY <= 0 || scrollY > 1 || !event.cancelable) return;
    if (performance.now() - lastWheel > 220) distance = 0;
    lastWheel = performance.now();
    distance += event.deltaY * (event.deltaMode ? 16 : 1);
    event.preventDefault();
    if (distance >= 8) {
      distance = 0;
      enter();
    }
  },
  { passive: false },
);
window.addEventListener('keydown', (event) => {
  if (scrollY < 2 && ['ArrowDown', 'PageDown', ' '].includes(event.key) && event.target === document.body) {
    event.preventDefault();
    enter();
  }
});
if (!location.hash || location.hash === '#cover') replay();

async function requestViews(action) {
  const key = '716299ac-f87c-4c13-8db2-fb6fa505b1a9';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), action === 'hit' ? 12000 : 6000);
  try {
    const response = await fetch('https://countapi.mileshilliard.com/api/v1/' + action + '/' + key, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const { value } = await response.json();
    if (typeof value !== 'number' && !(typeof value === 'string' && /^\d+$/.test(value))) return null;
    const count = Number(value);
    return Number.isSafeInteger(count) && count >= 0 ? count : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

// Count document loads, independently of the intro, navigation and work filters.
async function showPageViews() {
  const counter = document.querySelector('.view-count');
  const host = location.hostname;
  const preview = !/^https?:$/.test(location.protocol) || !host.includes('.') ||
    /\.(localhost|local|test|invalid)$/.test(host) ||
    /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.)/.test(host);
  const total = counter.querySelector('strong');
  let count;
  if (preview) {
    counter.querySelector('.view-label').textContent = 'Local views';
    counter.title = 'Preview only. Counts page loads in this browser.';
    try {
      const key = 'zs-local-page-views';
      count = Number(localStorage.getItem(key) || 0) + 1;
      if (!Number.isSafeInteger(count) || count < 1) count = 1;
      localStorage.setItem(key, String(count));
    } catch {
      counter.title = 'Local storage is unavailable.';
      return;
    }
  } else {
    total.textContent = '…';
    // A lost response may still have incremented the counter. Only retry with a read.
    count = await requestViews('hit') ?? await requestViews('get');
    if (count === null) {
      total.textContent = '—';
      counter.title = 'Page view count temporarily unavailable.';
      return;
    }
    counter.title = 'Total page loads, including repeat visits. Powered by Count API.';
  }
  total.textContent = count.toLocaleString('en-US');
}
if (document.prerendering) {
  document.addEventListener('prerenderingchange', showPageViews, { once: true });
} else {
  showPageViews();
}
