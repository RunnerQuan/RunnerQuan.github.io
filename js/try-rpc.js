(function () {
  'use strict';
  const demo = document.querySelector('.rq-try-rpc');
  if (!demo) return;
  const run = demo.querySelector('[data-replay]');
  const stages = demo.querySelector('.rq-trace-stages');
  const buttons = [...stages.querySelectorAll('[data-rpc-stage]')];
  const status = demo.querySelector('[role="status"]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 1100;
  const route = buttons.map(button => button.dataset.rpcStage);
  const section = demo.closest('.rq-example');
  const label = run.querySelector('span');
  const initial = { label:label.textContent, status:status.textContent };
  let timer;
  function render(phase, playing = false) {
    clearTimeout(timer);
    const stage = phase === 'done' ? 'call' : phase;
    if (phase) demo.dataset.phase = phase;
    else delete demo.dataset.phase;
    demo.toggleAttribute('data-playing', playing);
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.rpcStage === stage)));
    label.textContent = playing || phase === 'done' ? run.dataset.replay : initial.label;
    status.textContent = phase ? status.dataset[phase] : initial.status;
  }
  // Shared links and direct selections show the same still frame.
  function inspect(stage) {
    render(stage === 'call' ? 'done' : stage);
  }
  function restore() {
    inspect(section.dataset.restored === 'true' ? section.dataset.selection : undefined);
  }
  section.addEventListener('rq:restore', restore);
  restore();
  function show(index) {
    if (reduce.matches || index === route.length) return render('done');
    render(route[index], true);
    timer = setTimeout(() => show(index + 1), duration);
  }
  demo.style.setProperty('--leg-duration', duration + 'ms');
  buttons.forEach(button => button.addEventListener('click', () => {
    const stage = button.dataset.rpcStage;
    inspect(stage);
    section.dispatchEvent(new CustomEvent('rq:call', { detail:stage }));
  }));
  run.addEventListener('click', () => {
    if (demo.hasAttribute('data-playing') && demo.dataset.phase === 'lookup') return;
    section.dispatchEvent(new Event('rq:call'));
    show(0);
  });
  stages.hidden = false;
  run.hidden = false;
})();
