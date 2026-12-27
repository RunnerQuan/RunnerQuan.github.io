// Preserve the picture links as the no-script experience.
(function (win, doc) {
  'use strict';
  if (win.__RQ_PROFILE__) return;
  win.__RQ_PROFILE__ = true;
  let controller;

  function album(figure, zh, signal) {
    const photos = figure.querySelector('.rq-photos');
    const list = figure.querySelector('.rq-photo-links');
    if (!photos || !list) return;
    const tabs = [...list.querySelectorAll('a[href^="#"]')];
    const images = [...photos.querySelectorAll('.rq-photo')];
    const panels = tabs.map(tab => images.find(panel => '#' + panel.id === tab.hash));
    if (!tabs.length || tabs.length !== images.length || panels.includes(undefined) ||
        new Set(panels).size !== tabs.length) return;

    list.setAttribute('role', 'tablist');
    if (!list.hasAttribute('aria-label')) list.setAttribute('aria-label', zh ? '兴趣爱好' : 'Hobbies');
    tabs.forEach((tab, i) => {
      tab.id = 'rq-tab-' + panels[i].id;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panels[i].id);
      panels[i].setAttribute('role', 'tabpanel');
      panels[i].setAttribute('aria-labelledby', tab.id);
      panels[i].tabIndex = 0;
    });

    let active;
    const language = doc.querySelector('.rq-language-button');
    function select(index, update = true) {
      active = (index + tabs.length) % tabs.length;
      tabs.forEach((tab, i) => {
        tab.tabIndex = i === active ? 0 : -1;
        tab.setAttribute('aria-selected', String(i === active));
        panels[i].hidden = i !== active;
      });
      const hash = tabs[active].hash;
      if (update && win.location.hash !== hash) win.history.replaceState(win.history.state, '', hash);
      if (language) language.hash = win.location.hash;
    }
    const fromHash = () => tabs.findIndex(tab => tab.hash === win.location.hash);
    const initial = fromHash();
    select(Math.max(0, initial), false);
    figure.setAttribute('data-ready', '');
    if (initial >= 0) {
      // The intro and album share a row on desktop. On a short phone, keep
      // the selected picture and its tabs in view even below a long bio.
      const reveal = () => win.requestAnimationFrame(() => {
        if (signal.aborted || fromHash() !== initial) return;
        const main = doc.getElementById('rq-main');
        if (!main) return;
        const end = figure.getBoundingClientRect().bottom - main.getBoundingClientRect().top;
        const head = doc.querySelector('.rq-nav')?.getBoundingClientRect().height || 0;
        const target = end + head > win.innerHeight ? panels[initial] : main;
        target.scrollIntoView({ block:'start', behavior:'instant' });
      });
      if (doc.readyState === 'complete') reveal();
      else win.addEventListener('load', reveal, { once:true, signal });
    }
    win.addEventListener('hashchange', () => {
      const index = fromHash();
      if (index >= 0 || !win.location.hash) select(Math.max(0, index), false);
    }, { signal });
    list.addEventListener('click', event => {
      const index = tabs.indexOf(event.target.closest('a'));
      if (index < 0 || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey ||
          event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(index);
    }, { signal });
    list.addEventListener('keydown', event => {
      const i = tabs.indexOf(event.target);
      if (i < 0 || event.altKey || event.metaKey || event.ctrlKey) return;
      const index = { ArrowLeft:i - 1, ArrowRight:i + 1, Home:0, End:tabs.length - 1, ' ':i }[event.key];
      if (typeof index !== 'number') return;
      event.preventDefault();
      select(index);
      tabs[active].focus({ preventScroll:true });
    }, { signal });

    let start;
    const passive = { passive:true, signal };
    photos.addEventListener('touchstart', event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, passive);
    photos.addEventListener('touchcancel', () => { start = null; }, passive);
    photos.addEventListener('touchend', event => {
      const end = event.changedTouches[0], first = start;
      start = null;
      if (!first || !end || end.identifier !== first.identifier || event.touches.length) return;
      const dx = end.clientX - first.clientX;
      if (Math.abs(dx) > Math.max(40, Math.abs(end.clientY - first.clientY) * 1.5))
        select(active + (dx < 0 ? 1 : -1));
    }, passive);
  }

  function initialize() {
    controller?.abort();
    controller = new AbortController();
    const zh = doc.documentElement.lang.startsWith('zh');
    const figure = doc.querySelector('.rq-album');
    if (figure) album(figure, zh, controller.signal);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', initialize, { once:true });
  else initialize();
  doc.addEventListener('pjax:complete', initialize);
})(window, document);
