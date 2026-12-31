// The city is the default. The same choice survives a language switch.
(() => {
  const scene = document.querySelector('.rq-scenes');
  if (!scene) return;
  const root = document.documentElement;
  const hero = document.querySelector('#home');
  const trip = hero.querySelector('.rq-trip-open');
  if (trip) {
    let ready;
    trip.onclick = async () => {
      trip.setAttribute('aria-busy', 'true');
      try {
        ready ??= Promise.all([import(trip.dataset.runtime), new Promise((resolve, reject) => {
          const sheet = document.createElement('link');
          sheet.rel = 'stylesheet';
          sheet.onload = resolve;
          sheet.onerror = reject;
          sheet.href = trip.dataset.css;
          document.head.append(sheet);
        })]);
        await ready;
        if (!document.querySelector('dialog[open]')) window.rqRiverRun();
      } catch {
        ready = null;
        document.querySelector('.rq-actions a[href="#projects"]').click();
      } finally {
        trip.removeAttribute('aria-busy');
      }
    };
    if (history.state?.rqRun) trip.click();
  }
  const controls = scene.querySelectorAll('[data-scenery]');
  const freeze = scene.querySelector('.rq-freeze');
  const runner = hero.querySelector('.rq-jump');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  // Desktop navigation selects the next chapter at the start of a scroll.
  // Keep the runner moving until the last of the river actually leaves view.
  if (typeof IntersectionObserver !== 'undefined') {
    const city = hero.querySelector('.rq-city');
    const visibility = new IntersectionObserver(([entry]) => {
      // Adjacent sections can share an edge with zero visible pixels.
      city.classList.toggle('in-view', entry.intersectionRatio >= .01);
    }, { threshold: .01 });
    visibility.observe(city);
  }
  const duration = 680;
  hero.style.setProperty('--jump-time', duration + 'ms');
  let jumping;
  function land() {
    delete runner.dataset.air;
    jumping = null;
  }
  function stopJump() {
    jumping?.cancel();
    land();
  }
  function select(name) {
    if (name === 'orbit') root.dataset.scene = name;
    else delete root.dataset.scene;
    for (const control of controls) {
      control.setAttribute('aria-pressed', String(control.dataset.scenery === name));
    }
    stopJump();
  }

  function setPaused(paused) {
    hero.style.setProperty('--rq-stride-state', paused ? 'paused' : 'running');
    freeze.setAttribute('aria-pressed', String(paused));
    syncMotion();
  }
  function syncMotion() {
    runner.disabled = reduce.matches || freeze.getAttribute('aria-pressed') === 'true';
    if (runner.disabled) stopJump();
  }
  for (const control of controls) {
    control.addEventListener('click', () => {
      select(control.dataset.scenery);
      try { localStorage.setItem('rq-scene', control.dataset.scenery); } catch {}
    });
  }
  freeze.addEventListener('click', () => {
    const paused = freeze.getAttribute('aria-pressed') !== 'true';
    setPaused(paused);
    try { localStorage.setItem('rq-run-paused', String(paused)); } catch {}
  });
  runner.addEventListener('click', () => {
    if (runner.disabled || jumping || root.dataset.scene === 'orbit') return;
    const flight = runner.querySelector('.rq-stride').animate([
      { transform: 'none' },
      { transform: 'scaleY(.91)', offset: .1, easing: 'ease-out' },
      { transform: 'translateY(-49%) rotate(-4deg)', offset: .5, easing: 'ease-in' },
      { transform: 'scaleY(.9)', offset: .9 },
      { transform: 'none' }
    ], { duration });
    jumping = flight;
    runner.dataset.air = '';
    flight.onfinish = flight.oncancel = () => { if (jumping === flight) land(); };
    runner.dataset.jumped = '';
    try { sessionStorage.setItem('rq-jumped', '1'); } catch {}
  });
  try { if (sessionStorage.getItem('rq-jumped')) runner.dataset.jumped = ''; } catch {}
  select(root.dataset.scene || 'city');
  try { setPaused(localStorage.getItem('rq-run-paused') === 'true'); } catch {}
  syncMotion();
  reduce.addEventListener('change', syncMotion);
  scene.hidden = false;
})();
