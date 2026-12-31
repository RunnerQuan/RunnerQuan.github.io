// Preserve the picture links as the no-script experience.
(function (win, doc) {
  'use strict';
  if (win.__RQ_PROFILE__) return;
  win.__RQ_PROFILE__ = true;
  let controller;

  // A shadow tree keeps the artwork's IDs and keyframes private. Until a
  // local illustration is ready, the original accessible image stays visible.
  async function scene(panel, signal) {
    const img = panel.querySelector('img');
    const path = img.getAttribute('src');
    if (!/^\/images\/about\/[a-z]+\.[a-f0-9]{12}\.svg$/.test(path)) return;
    const response = await win.fetch(path, { signal, mode:'same-origin', redirect:'error' });
    if (!response.ok || signal.aborted) return;
    // Only import our exact build output. A fallback HTML document or a stale
    // response should never replace the ordinary image.
    const bytes = await response.arrayBuffer();
    const hash = await win.crypto.subtle.digest('SHA-256', bytes);
    const stamp = Array.from(new Uint8Array(hash, 0, 6), b => b.toString(16).padStart(2, '0')).join('');
    if (signal.aborted || !path.endsWith('.' + stamp + '.svg')) return;
    const svg = new win.DOMParser().parseFromString(new TextDecoder().decode(bytes), 'image/svg+xml').documentElement;
    if (svg.localName !== 'svg') return;
    // Manual seeks work under reduced motion too, without starting playback.
    for (const style of svg.querySelectorAll('style')) {
      style.textContent = style.textContent.replace(/@media\s*\(prefers-reduced-motion:\s*no-preference\)/g, '@media all');
    }
    const host = doc.createElement('div');
    host.setAttribute('role', 'img');
    host.setAttribute('aria-label', img.alt);
    svg.style.display = 'block';
    svg.style.width = '100%';
    host.attachShadow({ mode:'closed' }).append(svg);
    panel.append(host);
    img.hidden = true;
    function release() {
      img.hidden = false;
      host.remove();
    }
    signal.addEventListener('abort', release, {once:true});
    return {svg, release};
  }

  function replay(figure, zh, signal, locate) {
    const bar = figure.querySelector('.rq-reel');
    if (!bar || !win.Element?.prototype.getAnimations || !win.fetch || !win.crypto?.subtle) return;
    const range = bar.querySelector('input');
    const toggle = bar.querySelector('button');
    const count = bar.querySelector('.rq-reel-count');
    const cues = bar.querySelector('.rq-cues');
    const motion = win.matchMedia('(prefers-reduced-motion: reduce)');
    const two = n => String(n).padStart(2, '0');
    const scenes = new Map();
    let animations = [], frames, duration, marks, continuous, raf, previous, activePanel, current = 0;
    let paused = false, visible = true, covered = false;
    const stoppedAt = new Map();
    function paint(frame) {
      if (previous === frame) return;
      previous = frame;
      range.value = frame;
      range.style.setProperty('--progress', 100 * frame / (frames - 1) + '%');
      count.textContent = two(frame + 1) + ' / ' + frames;
      range.setAttribute('aria-valuetext', zh ? '第 ' + (frame + 1) + ' 帧，共 ' + frames + ' 帧' : 'Frame ' + (frame + 1) + ' of ' + frames);
    }
    function frameAtPlayhead() {
      // Round away sub-microsecond noise at exact keyframes.
      return Math.floor((animations[0].currentTime + 1e-6) % duration / duration * frames);
    }
    function tick() {
      paint(frameAtPlayhead());
      raf = win.requestAnimationFrame(tick);
    }
    function sync(frame) {
      win.cancelAnimationFrame(raf);
      if (!animations.length) return;
      const still = paused || motion.matches;
      const playing = !still && visible && !covered;
      toggle.hidden = motion.matches;
      toggle.setAttribute('aria-label', paused ? (zh ? '播放动画' : 'Play animation') : (zh ? '暂停动画' : 'Pause animation'));
      bar.toggleAttribute('data-still', still);
      for (const animation of animations) {
        if (frame != null) animation.currentTime = (frame + (continuous ? 0 : .5)) * duration / frames;
        if (playing) animation.play();
        else animation.pause();
      }
      paint(frame ?? frameAtPlayhead());
      if (still) stoppedAt.set(activePanel, previous);
      marks.forEach(([index], i) => cues.children[i].setAttribute('aria-pressed', String(still && index === previous)));
      if (playing) raf = win.requestAnimationFrame(tick);
    }
    function stop(frame) {
      paused = true;
      sync(frame);
      locate(activePanel, previous);
    }
    toggle.addEventListener('click', () => {
      paused = !paused;
      if (!paused) stoppedAt.clear();
      sync();
      locate(activePanel, paused ? previous : null);
    }, {signal});
    // Avoid writing history for every pixel of a drag.
    range.addEventListener('input', () => {
      paused = true;
      sync(+range.value);
    }, {signal});
    range.addEventListener('change', () => locate(activePanel, previous), {signal});
    motion.addEventListener('change', () => sync(), {signal});
    doc.addEventListener('rq:inside', e => { covered = e.detail; sync(); }, {signal});
    if (win.IntersectionObserver) {
      const observer = new win.IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      });
      observer.observe(figure);
      signal.addEventListener('abort', () => observer.disconnect());
    }
    signal.addEventListener('abort', () => {
      win.cancelAnimationFrame(raf);
      figure.capture = null;
      bar.hidden = true;
    });
    return async (panel, requested) => {
      const request = ++current;
      win.cancelAnimationFrame(raf);
      activePanel = panel;
      figure.capture = null;
      animations = [];
      bar.hidden = false;
      bar.setAttribute('aria-busy', 'true');
      if (!scenes.has(panel)) scenes.set(panel, scene(panel, signal).catch(() => null));
      const art = await scenes.get(panel);
      if (request !== current || signal.aborted) return;
      bar.removeAttribute('aria-busy');
      animations = art?.svg.getAnimations({subtree:true}) || [];
      if (!animations.length) {
        art?.release();
        scenes.delete(panel);
        bar.hidden = true;
        return;
      }
      ({ frames, duration, marks, continuous } = JSON.parse(panel.dataset.reel));
      // Sample the clock on the click, before loading the print view.
      figure.capture = () => [panel, art.svg, frameAtPlayhead(), animations[0].currentTime];
      previous = -1;
      range.max = frames - 1;
      cues.replaceChildren(...marks.map(([frame, label]) => {
        const button = doc.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.addEventListener('click', () => stop(frame));
        return button;
      }));
      if (requested > 0 && requested <= frames) return stop(requested - 1);
      sync(paused || motion.matches ? stoppedAt.get(panel) ?? marks[0][0] : 0);
      if (paused) locate(panel, previous);
    };
  }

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
    function locate(panel, frame) {
      const url = new URL(win.location.href);
      url.hash = panel.id;
      if (frame == null) url.searchParams.delete('frame');
      else url.searchParams.set('frame', frame + 1);
      if (url.href !== win.location.href) win.history.replaceState(win.history.state, '', url);
      if (language) language.hash = url.hash;
    }
    const show = replay(figure, zh, signal, locate);
    function select(index, update = true) {
      const prior = active;
      active = (index + tabs.length) % tabs.length;
      tabs.forEach((tab, i) => {
        tab.tabIndex = i === active ? 0 : -1;
        tab.setAttribute('aria-selected', String(i === active));
        panels[i].hidden = i !== active;
      });
      const panel = panels[active];
      const params = new URL(win.location.href).searchParams;
      const frame = params.get('frame');
      const linked = prior == null && tabs[active].hash === win.location.hash &&
        params.getAll('frame').length === 1 && /^[1-9]\d*$/.test(frame) &&
        panel.dataset?.reel && Number(frame) <= JSON.parse(panel.dataset.reel).frames;
      if (prior !== active) {
        if (update || (frame != null && !linked && tabs[active].hash === win.location.hash)) locate(panel);
        show?.(panel, linked ? Number(frame) : 0);
      }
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
      if (index >= 0) panels[index].scrollIntoView({block:'nearest', behavior:'instant'});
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
