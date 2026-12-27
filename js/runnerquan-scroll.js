/* One owner for wheel, keyboard and section links. Geometry changes only on
   resize/content changes; wheel momentum cannot start a second transition. */
(function (scope) {
  'use strict';
  function createController(win, doc, restored = false) {
    const desktop = win.matchMedia('(min-width: 981px) and (hover: hover) and (pointer: fine)');
    const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
    const root = doc.documentElement;
    const home = doc.body.classList.contains('rq-home-page');
    const projects = doc.body.classList.contains('rq-projects-page');
    if (!home && !projects) return null;
    const nodes = [...doc.querySelectorAll(home ? 'main [data-orbit-section]' : '.rq-projects-hero, .rq-project-showcase[id], .rq-project-atlas')];
    if (!nodes.length) return null;
    let entries = [], active = -1, frame = 0, syncFrame = 0, measureFrame = 0;
    let lastWheel = -Infinity, consumed = false, accumulated = 0, direction = 0;
    let running = false, measuredWidth = win.innerWidth;
    const cleanups = [];
    const on = (target, name, callback, options) => {
      target.addEventListener(name, callback, options);
      cleanups.push(() => target.removeEventListener(name, callback, options));
    };
    const topOf = node => {
      let top = 0;
      for (let current = node; current; current = current.offsetParent) top += current.offsetTop;
      return top;
    };
    const maxScroll = () => Math.max(0, root.scrollHeight - win.innerHeight);
    const setActive = index => {
      if (index === active) return;
      active = index;
      const id = entries[index]?.node.id;
      // Wheel and touch navigation can leave the URL fragment on a previous panel.
      if (root.dataset) root.dataset.rqPanel = id || '';
      nodes.forEach((node, i) => { if (home) node.classList.toggle('is-active-panel', i === index); });
      doc.querySelectorAll('.rq-orbit-progress a, .rq-project-index a').forEach(link => {
        const current = link.getAttribute('href') === `#${id}`;
        link.classList.toggle(home ? 'is-active' : 'is-current', current);
        if (!current) {
          link.removeAttribute('aria-current');
          return;
        }
        link.setAttribute('aria-current', 'true');
        // Scroll the horizontal project index only, leaving the page to go().
        const rail = link.parentElement;
        if (projects && rail && rail.scrollWidth > rail.clientWidth + 1) {
          rail.scrollTo({
            left: link.offsetLeft - (rail.clientWidth - link.offsetWidth) / 2,
            behavior: reduced.matches ? 'instant' : 'smooth'
          });
        }
      });
    };
    function currentIndex(y = win.scrollY) {
      // On touch screens a long grid stays active until the next section
      // occupies half the viewport, even when scrolling back from a study.
      if (!desktop.matches) return entries.findIndex((entry, i) =>
        i === entries.length - 1 || y < (entry.end + entries[i + 1].top) / 2);
      // Keep oversized panels readable before considering the next heading.
      const inside = entries.findIndex(e => y >= e.top - 2 && y <= e.end + 2);
      if (inside >= 0) return inside;
      let nearest = 0;
      entries.forEach((entry, i) => { if (Math.abs(entry.top - y) < Math.abs(entries[nearest].top - y)) nearest = i; });
      return nearest;
    }
    function sync() { syncFrame = 0; if (!running) setActive(currentIndex()); }
    function queueSync() { if (!syncFrame && !doc.hidden) syncFrame = win.requestAnimationFrame(sync); }
    function measure() {
      measureFrame = 0;
      measuredWidth = win.innerWidth;
      // Fonts or content above a case can settle after a direct fragment jump.
      const aligned = projects && desktop.matches && !running && active > 0 &&
        Math.abs(win.scrollY - entries[active].top) < 2;
      entries = nodes.map(node => {
        const offset = home ? 0 : parseFloat(win.getComputedStyle(node).scrollMarginTop) || 104;
        const top = Math.max(0, Math.min(maxScroll(), topOf(node) - offset));
        return { node, top, end: Math.max(top, Math.min(maxScroll(), topOf(node) + node.offsetHeight - win.innerHeight + (home ? 0 : 48))) };
      });
      root.classList.toggle('rq-section-scroll', desktop.matches);
      if (aligned && Math.abs(win.scrollY - entries[active].top) >= 2) go(active, true);
      sync();
    }
    function requestMeasure() {
      if (!measureFrame && !doc.hidden) measureFrame = win.requestAnimationFrame(measure);
    }
    function cancel() {
      win.cancelAnimationFrame(frame); frame = 0; running = false;
      root.classList.remove('rq-scroll-moving');
    }
    function go(index, instant = false) {
      if (!entries[index]) return;
      cancel();
      const from = win.scrollY, to = entries[index].top;
      setActive(index);
      if (instant || reduced.matches || Math.abs(to - from) < 2) {
        win.scrollTo({ top: to, behavior: 'instant' }); return;
      }
      const start = win.performance.now();
      const duration = Math.min(680, Math.max(420, Math.abs(to - from) * .39));
      running = true;
      root.classList.add('rq-scroll-moving');
      function animate(now) {
        // Keep the acceleration continuous through the midpoint of a page turn.
        const progress = Math.max(0, Math.min(1, (now - start) / duration));
        const eased = progress * progress * (3 - 2 * progress);
        win.scrollTo({ top: from + (entries[index].top - from) * eased, behavior: 'instant' });
        if (progress < 1) frame = win.requestAnimationFrame(animate);
        else { frame = 0; running = false; root.classList.remove('rq-scroll-moving'); sync(); }
      }
      frame = win.requestAnimationFrame(animate);
    }
    function blocked(event) {
      return event.defaultPrevented || event.ctrlKey || event.metaKey || doc.hidden ||
        doc.querySelector('dialog[open]') ||
        event.target?.closest?.('input, textarea, select, [contenteditable="true"], [role="slider"]');
    }
    function nestedScroll(event, delta) {
      for (let node = event.target; node && node !== doc.body; node = node.parentElement) {
        if (node.scrollHeight <= node.clientHeight + 2) continue;
        if (!/auto|scroll/.test(win.getComputedStyle(node).overflowY)) continue;
        if (delta > 0 ? node.scrollTop + node.clientHeight < node.scrollHeight - 2 : node.scrollTop > 2) return true;
      }
      return false;
    }
    function next(delta) {
      const index = currentIndex(), entry = entries[index], y = win.scrollY;
      if (delta > 0 && y < entry.top - 2) return index;
      if (delta > 0 && y < entry.end - 2) return null;
      if (delta < 0 && y > entry.top + 2 && y <= entry.end + 2) return null;
      const target = index + Math.sign(delta);
      return target >= 0 && target < entries.length ? target : null;
    }
    function wheel(event) {
      if (!desktop.matches || blocked(event) || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? win.innerHeight : 1);
      if (nestedScroll(event, delta)) return;
      const now = win.performance.now();
      if (now - lastWheel > 170) { consumed = false; accumulated = 0; }
      lastWheel = now;
      if (running || consumed) { event.preventDefault(); return; }
      const target = next(delta);
      if (target === null) return;
      event.preventDefault();
      if (direction !== Math.sign(delta)) accumulated = 0;
      direction = Math.sign(delta); accumulated += Math.abs(delta);
      if (accumulated < 18) return;
      consumed = true; accumulated = 0; go(target);
    }
    function click(event) {
      // Native fragment links retain the exact position of the originating
      // card in mobile history and allow a swipe to interrupt smooth scrolling.
      if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target?.closest?.('a[href^="#"]');
      if (!link) return;
      const returning = home && event.detail === 0 && link.closest('.rq-return');
      const toStart = home && event.detail === 0 && link.closest('.rq-to-start');
      if (!desktop.matches && !returning && !toStart) return;
      const index = entries.findIndex(e => `#${e.node.id}` === link.getAttribute('href'));
      if (index < 0) return;
      event.preventDefault();
      let target = link.getAttribute('href');
      if (home && win.location.search) {
        const url = new URL(win.location.href);
        url.searchParams.delete('step');
        url.hash = target;
        target = url.href;
      }
      win.history.pushState(null, '', target);
      if (returning) {
        const study = link.closest('.rq-study');
        const origin = entries[index].node.querySelector(`.rq-demo-link[href="#${study.id}"]`);
        origin?.focus({ preventScroll: true });
        // On a tall, single-column list, the originating card may be far
        // below the section heading. Keep the keyboard focus in view.
        if (!desktop.matches && origin) {
          origin.scrollIntoView({ block: 'center', behavior: 'instant' });
          return;
        }
      }
      go(index);
      // Replace native fragment focus for keyboard users without overriding the deck's step focus.
      if (event.detail === 0 && (projects || toStart || link.closest('.rq-actions'))) {
        const section = entries[index].node;
        // Focus the whole case so Tab still reaches the screenshot before the links.
        const destination = projects ? section : section.querySelector(toStart ? 'h1' : 'h2');
        if (destination) {
          destination.tabIndex = -1;
          destination.focus({ preventScroll: true });
        }
      }
    }
    function key(event) {
      if (!desktop.matches || blocked(event) || event.altKey || event.shiftKey || event.target?.closest?.('button, a, [role="button"]')) return;
      const delta = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }[event.key];
      if (delta) {
        if (running) { event.preventDefault(); return; }
        const index = next(delta);
        if (index !== null) { event.preventDefault(); go(index); }
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault(); go(event.key === 'Home' ? 0 : entries.length - 1);
      }
    }
    on(win, 'wheel', wheel, { passive: false });
    on(doc, 'click', click);
    on(doc, 'keydown', key);
    on(win, 'scroll', queueSync, { passive: true });
    on(win, 'resize', () => {
      // Keep an aligned example or project below the nav on rotation.
      // Toolbar height changes must leave native scrolling alone.
      const entry = entries[active];
      const rotated = measuredWidth !== win.innerWidth &&
        (projects ? active > 0 : entry?.node.dataset?.studyName);
      const aligned = (desktop.matches || rotated) && !running && entry && Math.abs(win.scrollY - entry.top) < 2;
      const index = active;
      const initialY = win.scrollY;
      cancel();
      if (!aligned) { requestMeasure(); return; }
      win.cancelAnimationFrame(measureFrame);
      measureFrame = win.requestAnimationFrame(() => {
        measure();
        if ((desktop.matches || win.scrollY === initialY) && win.scrollY !== entries[index].top) go(index, true);
      });
    }, { passive: true });
    function interrupt() {
      if (!running) return;
      cancel();
      queueSync();
    }
    on(win, 'touchstart', interrupt, { passive: true });
    on(win, 'popstate', interrupt);
    on(win, 'hashchange', event => {
      interrupt();
      // A native fragment jump on touch screens inherits the old query.
      // Drop that step without changing the previous entry or scroll position.
      if (!home || !win.location.search || !event.oldURL) return;
      const url = new URL(win.location.href);
      if (!url.searchParams.has('step')) return;
      const previous = new URL(event.oldURL);
      if (previous.hash !== url.hash && previous.search === url.search) {
        url.searchParams.delete('step');
        win.history.replaceState(win.history.state, '', url);
      }
    });
    on(doc, 'visibilitychange', () => {
      if (doc.hidden) { cancel(); win.cancelAnimationFrame(syncFrame); syncFrame = 0; win.cancelAnimationFrame(measureFrame); measureFrame = 0; }
      else requestMeasure();
    });
    on(doc, 'rq:themechange', requestMeasure);
    if (doc.fonts?.addEventListener) on(doc.fonts, 'loadingdone', requestMeasure);
    if (win.ResizeObserver) {
      const observer = new win.ResizeObserver(requestMeasure);
      nodes.forEach(node => observer.observe(node));
      cleanups.push(() => observer.disconnect());
    }
    measure();
    const hashIndex = entries.findIndex(e => `#${e.node.id}` === win.location.hash);
    if (desktop.matches && !restored && hashIndex >= 0) go(hashIndex, true);
    return { go, measure, destroy() {
      cancel();
      win.cancelAnimationFrame(syncFrame);
      win.cancelAnimationFrame(measureFrame);
      cleanups.forEach(clean => clean());
      root.classList.remove('rq-section-scroll');
      if (root.dataset) delete root.dataset.rqPanel;
    } };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { createController };
  if (!scope.document) return;
  function initialize(event) {
    scope.__RQ_SCROLL__?.destroy();
    scope.__RQ_SCROLL__ = createController(scope, scope.document, event?.persisted);
  }
  if (scope.document.readyState === 'loading') scope.document.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();
  scope.document.addEventListener('pjax:complete', initialize);
  scope.addEventListener('pagehide', () => scope.__RQ_SCROLL__?.destroy());
  scope.addEventListener('pageshow', event => { if (event.persisted) initialize(event); });
})(typeof window !== 'undefined' ? window : {});
