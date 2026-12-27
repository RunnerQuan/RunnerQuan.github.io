(function () {
  'use strict';
  const demo = document.querySelector('.rq-try-rpc');
  if (!demo) return;
  const run = demo.querySelector('button');
  const status = demo.querySelector('[role="status"]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 1100;
  const route = ['lookup', 'address', 'call', 'done'];
  let timer;
  function show(index) {
    const phase = reduce.matches ? 'done' : route[index];
    demo.dataset.phase = phase;
    status.textContent = status.dataset[phase];
    if (phase !== 'done') timer = setTimeout(() => show(index + 1), duration);
  }
  demo.style.setProperty('--leg-duration', duration + 'ms');
  run.addEventListener('click', () => {
    if (demo.dataset.phase === 'lookup') return;
    clearTimeout(timer);
    run.querySelector('span').textContent = run.dataset.replay;
    show(0);
  });
  run.hidden = false;
})();
