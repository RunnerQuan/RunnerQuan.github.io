// A compact disclosure on phones, a permanently visible strip on wide screens.
(() => {
  'use strict';
  const picker = document.querySelector('.rq-file-picker');
  if (!picker) return;
  const wide = window.matchMedia('(min-width:981px) and (hover:hover) and (pointer:fine)');
  const summary = picker.querySelector('summary');
  const links = [...picker.querySelectorAll('a')];

  function layout() {
    const focused = document.activeElement;
    picker.toggleAttribute('data-wide', wide.matches);
    picker.open = wide.matches;
    if (!wide.matches && links.includes(focused)) summary.focus({preventScroll:true});
    if (wide.matches && focused === summary) picker.querySelector('[aria-current]').focus({preventScroll:true});
  }
  layout();
  wide.addEventListener('change', layout);

  function dismiss() {
    if (!wide.matches && picker.open) picker.open = false;
  }
  function outside(event) {
    if (!picker.contains(event.target)) dismiss();
  }
  document.addEventListener('click', outside);
  document.addEventListener('focusin', outside);
  picker.addEventListener('click', event => {
    if (event.target.closest('a') && !event.ctrlKey && !event.metaKey && !event.shiftKey) dismiss();
  });
  picker.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !picker.open) return;
    if (event.key === 'Escape' && !wide.matches) {
      dismiss();
      summary.focus({preventScroll:true});
      return;
    }
    const current = links.indexOf(event.target);
    const next = {ArrowDown:current + 1, ArrowRight:current + 1, ArrowUp:current - 1,
      ArrowLeft:current - 1, Home:0, End:links.length - 1}[event.key];
    if (typeof next !== 'number' || (current < 0 && event.key !== 'ArrowDown')) return;
    event.preventDefault();
    links[(next + links.length) % links.length].focus();
  });
})();
