function initializeInk() {
  const $ = (id) => document.getElementById(id),
    lines = [],
    fades = [];
  const make = (name, attr, parent) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const k in attr) el.setAttribute(k, attr[k]);
    parent.appendChild(el);
    return el;
  };
  let seed = 1509;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function ribbon(d, delay, width, color, opacity, small = false) {
    const g = make('g', { fill: color, stroke: 'none', opacity }, $('trail'));
    g.setAttribute('class', small ? 'narrow' : 'broad');
    const guide = make('path', { d, fill: 'none' }, g),
      len = guide.getTotalLength();
    const samples = Array.from({ length: 321 }, (_, i) => {
      const t = i / 320,
        p = guide.getPointAtLength(t * len),
        q = guide.getPointAtLength(t * len + 0.3);
      const angle = Math.atan2(q.y - p.y, q.x - p.x);
      const thick =
        width *
        (0.07 + 0.74 * Math.sin(t * Math.PI) ** 0.7) *
        (0.6 + 0.36 * Math.cos(15 * t - 3) + 0.19 * Math.sin(29 * t));
      return { x: p.x, y: p.y, dx: -Math.sin(angle), dy: Math.cos(angle), r: Math.abs(thick) };
    });
    const mask = make(
      'mask',
      {
        id: 'brush' + Math.round(delay * 100),
        maskUnits: 'userSpaceOnUse',
        x: -2400,
        y: -200,
        width: 4800,
        height: 1000,
      },
      $('scene').querySelector('defs'),
    );
    const sweep = make('path', { d, fill: 'none', stroke: 'white', 'stroke-width': width * 2.9 + 5 }, mask);
    g.setAttribute('mask', 'url(#brush' + Math.round(delay * 100) + ')');
    lines.push([sweep, delay, 0.96, false]);
    const point = (p, v) => [p.x + p.dx * v, p.y + p.dy * v].map((x) => x.toFixed(2)).join(',');
    for (let j = -1; j < 10; j++) {
      const offset = rnd() * 2.8 - 1.4,
        a = rnd() * 6;
      const edge = (p, i, side) =>
        point(
          p,
          p.r *
            (j < 0
              ? side * (0.69 + rnd() * 0.09)
              : offset + 0.095 * Math.sin(i / 29 + a) + side * rnd() * 0.095),
        );
      const path =
        'M' +
        samples.map((p, i) => edge(p, i, -1)).join('L') +
        'L' +
        samples
          .map((p, i) => edge(p, i, 1))
          .reverse()
          .join('L') +
        'Z';
      make('path', { d: path, opacity: j < 0 ? 0.81 : 0.2 + rnd() * 0.61 }, g);
    }
    for (let j = 0; j < 125; j++) {
      const p = samples[Math.floor(rnd() * 312)],
        v = (rnd() - 0.5) * (p.r * 5 + 11);
      make(
        'circle',
        { cx: p.x + p.dx * v, cy: p.y + p.dy * v, r: 0.3 + rnd() ** 4 * 2, opacity: 0.15 + rnd() * 0.65 },
        g,
      );
    }
  }
  ribbon(
    'M-1110 253 C-909 116 -756 88 -624 223 S-479 452 -378 381 C-287 315 -425 300 -381 371 C-331 450 -280 241 -193 316',
    0,
    15,
    'var(--brush)',
    0.94,
  );
  ribbon(
    'M-1200 165 C-824 59 -751 189 -613 277 S-485 461 -362 405 S-263 276 -186 317',
    0.07,
    3.7,
    'var(--trail)',
    0.82,
  );
  ribbon(
    'M186 315 C313 387 348 211 466 269 C527 298 491 356 446 333 C414 308 474 244 586 256 S782 455 1112 228',
    1.18,
    8.6,
    'var(--brush)',
    0.86,
  );
  ribbon('M193 314 C342 385 406 167 629 267 S889 399 1160 191', 1.26, 3.4, 'var(--trail)', 0.87);
  ribbon(
    'M-520 140C-308 228 -236 -80 -116 19C-64 61 -143 83 -141 39C-141 18 -190 34 -217 114C-249 200 -229 274 -184 317',
    0.01,
    10,
    'var(--brush)',
    0.92,
    true,
  );
  ribbon(
    'M-420 171 C-320 161 -134 -113 -114 43 C-113 88 -212 5 -239 172 Q-252 285 -190 317',
    0.08,
    3,
    'var(--trail)',
    0.88,
    true,
  );
  ribbon('M186 319 C311 204 219 60 214 164 C211 238 330 231 516 34', 1.19, 8, 'var(--brush)', 0.87, true);
  ribbon('M184 317 C316 193 182 176 260 191 C366 206 396 41 583 63', 1.27, 3, 'var(--trail)', 0.88, true);
  for (const side of [1, -1]) {
    for (let j = 0; j < 4; j++) {
      let d = 'M' + side * 155 + ' 468 ';
      for (let x = 155; x <= 1700; x += 3) {
        const y =
          448 -
          55 * Math.sin(x * 0.009 + j * 1.1 + side) -
          12 * Math.sin(x * 0.048 + j * 5) -
          19 * Math.sin(x * 0.026 - j) -
          12 * rnd() +
          j * 31;
        d += 'L' + side * x + ' ' + (468 + (y - 468) * Math.min(1, (x - 155) / 340));
      }
      make(
        'path',
        { d: d + 'V650H' + side * 209 + 'Z', fill: 'var(--mountains)', opacity: 0.053 - j * 0.006 },
        $('drift'),
      );
    }
  }
  const gradient = make(
    'linearGradient',
    { id: 'mist', x1: 0, x2: 0, y1: 0, y2: 1 },
    $('scene').querySelector('defs'),
  );
  for (let [offset, opacity] of [
    [0, 1],
    [0.38, 1],
    [0.68, 0],
    [1, 0],
  ])
    make('stop', { offset, 'stop-color': 'white', 'stop-opacity': opacity }, gradient);
  const m = make('mask', { id: 'veil' }, $('scene').querySelector('defs'));
  make('rect', { x: -1700, y: 313, width: 3400, height: 312, fill: 'url(#mist)' }, m);
  $('drift').setAttribute('mask', 'url(#veil)');
  fades.push([$('drift'), 1]);
  const right = $('half').cloneNode(true);
  right.removeAttribute('id');
  right.setAttribute('transform', 'scale(-1 1)');
  $('half').setAttribute('data-line', '.82,.80');
  right.setAttribute('data-line', '1.02,.75');
  $('throne').querySelector('use').replaceWith(right);
  document.querySelectorAll('[data-line]').forEach((g) => {
    const [start, duration] = g.dataset.line.split(',').map(Number);
    const nodes = g.querySelectorAll(':scope > path,:scope > rect');
    nodes.forEach((el, i) => {
      const t = i / nodes.length;
      lines.push([el, start + t * 0.44 * duration, duration * (1 - t * 0.44), true]);
    });
  });
  document.querySelectorAll('[data-fade]').forEach((el) => fades.push([el, +el.dataset.fade]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function play() {
    $('cover')
      .getAnimations({ subtree: true })
      .forEach((a) => a.cancel());
    if (reduce.matches) return;
    for (const [el, start, duration, paint] of lines) {
      const n = el.getTotalLength() + 1;
      el.style.strokeDasharray = n + ' ' + n;
      const timing = {
        duration: duration * 1000,
        delay: start * 1000,
        fill: 'backwards',
        easing: paint ? 'ease-out' : 'cubic-bezier(.22,.4,.5,1)',
      };
      el.animate([{ strokeDashoffset: n }, { strokeDashoffset: 0 }], timing);
      if (paint)
        el.animate([{ fillOpacity: 0 }, { fillOpacity: 0, offset: 0.42 }, { fillOpacity: 1 }], timing);
    }
    for (const [el, t] of fades)
      el.animate([{ opacity: 0 }, { opacity: 1 }], {
        delay: t * 1000,
        duration: 600,
        fill: 'backwards',
        easing: 'ease-out',
      });
  }

  reduce.addEventListener('change', play);
  return play;
}
