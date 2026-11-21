// Cadre commun : navigation entre les 4 écrans, thème clair/sombre, petites interactions.
(function () {
  // Icônes au trait, comme dans Routine et Collection (24 × 24, trait 2)
  const P = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    basket: '<path d="M4 9h16l-1.6 10.2a1 1 0 0 1-1 .8H6.6a1 1 0 0 1-1-.8z"/><path d="m9 9 3-5 3 5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    back: '<path d="m15 5-7 7 7 7"/>',
    next: '<path d="m9 5 7 7-7 7"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c1.9.8 3 2.8 3 5.7"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    upload: '<path d="M12 15V4M7 9l5-5 5 5M5 15v4h14v-4"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-9 8"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    star: '<path d="m12 4 2.4 5 5.4.6-4 3.8 1.1 5.4L12 16l-4.9 2.8 1.1-5.4-4-3.8 5.4-.6z"/>',
    flame: '<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.6 1.6-3.8 2-5.6 1.3 1 1.8 2.1 1.9 3.1C12 8.5 12.4 5.8 12 3z"/>',
    pan: '<circle cx="10" cy="13" r="6"/><path d="M16 13h6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    clip: '<rect x="6" y="4.5" width="12" height="16" rx="2"/><path d="M9 4h6v3H9z"/>',
    leaf: '<path d="M5 19C5 10 11 5 20 4c-1 9-6 15-15 15zM5 19l8-8"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    timer: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 1.5M10 2.5h4"/>',
    bowl: '<path d="M3 11h18a9 9 0 0 1-18 0zM8 21h8"/><path d="M9 7c0-1.5 1-2 1-3.5M13 7c0-1.5 1-2 1-3.5"/>',
    more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  };
  document.body.insertAdjacentHTML('afterbegin', '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' +
    Object.entries(P).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${v}</symbol>`).join('') + '</svg>');

  const params = new URLSearchParams(location.search);
  if (params.has('embed')) document.body.classList.add('embed');
  const app = document.querySelector('.app');
  const screens = [...document.querySelectorAll('.screen')];
  const bar = document.querySelector('.mock-bar');
  const names = { library: 'Bibliothèque', recipe: 'Fiche recette', cook: 'Mode cuisine', import: 'Import / ajout' };

  // Thème : suit le système, ou ?theme=light|dark
  const sys = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  let theme = params.get('theme') || sys;
  const setTheme = t => { theme = t; app.dataset.theme = t; const b = bar.querySelector('[data-theme-btn]'); if (b) b.textContent = t === 'dark' ? 'Thème : sombre' : 'Thème : clair'; };

  function go(id) {
    screens.forEach(s => s.classList.toggle('on', s.id === id));
    bar.querySelectorAll('[data-go]').forEach(b => b.setAttribute('aria-pressed', b.dataset.go === id));
    app.scrollTop = 0;
    document.body.dataset.screen = id;
    if (location.hash.slice(1) !== id) history.replaceState(null, '', location.pathname + location.search + '#' + id);
  }

  bar.insertAdjacentHTML('beforeend', Object.entries(names).map(([id, n]) => `<button data-go="${id}">${n}</button>`).join('') + '<button data-theme-btn></button>');
  bar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.go) go(b.dataset.go);
    if (b.hasAttribute('data-theme-btn')) setTheme(theme === 'dark' ? 'light' : 'dark');
  });

  // Liens internes de la maquette : data-go="recipe" sur n'importe quel élément
  app.addEventListener('click', e => {
    const t = e.target.closest('[data-go]');
    if (t) { e.preventDefault(); go(t.dataset.go); return; }
    const chk = e.target.closest('[data-check]');
    if (chk) chk.classList.toggle('done');
    const chip = e.target.closest('[data-toggle]');
    if (chip) chip.classList.toggle('on');
    const step = e.target.closest('[data-step]');
    if (step) cookStep(+step.dataset.step);
  });

  // Portions : recalcul des quantités (attribut data-q = quantité pour 4)
  app.querySelectorAll('[data-serv]').forEach(btn => btn.addEventListener('click', () => {
    const out = app.querySelector('[data-serv-val]');
    const n = Math.max(1, Math.min(12, +out.textContent + +btn.dataset.serv));
    out.textContent = n;
    app.querySelectorAll('[data-q]').forEach(el => {
      const v = +el.dataset.q * n / 4;
      el.textContent = (Math.round(v * 10) / 10).toString().replace('.', ',');
    });
  }));

  // Mode cuisine : étape courante
  let cur = 0;
  function cookStep(delta) {
    const steps = [...app.querySelectorAll('.cook-step')];
    if (!steps.length) return;
    cur = Math.max(0, Math.min(steps.length - 1, cur + delta));
    steps.forEach((s, i) => s.classList.toggle('on', i === cur));
    app.querySelectorAll('[data-cook-n]').forEach(el => el.textContent = cur + 1);
    app.querySelectorAll('.cook-dots i').forEach((d, i) => d.classList.toggle('on', i <= cur));
  }

  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (names[h]) go(h); });
  setTheme(theme);
  const start = location.hash.slice(1);
  go(names[start] ? start : 'library');
})();
