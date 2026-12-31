/* Data-driven project cockpit. */
(function () {
  'use strict';
  // Leave vertical scrolling and pinch zoom to the browser. A canceled gesture
  // (including a second finger) never advances a step or follows an image link.
  function onSwipe(surface, move, panning) {
    let start, drag, swiped = false;
    surface.addEventListener('pointerdown', event => {
      swiped = false;
      const pan = panning?.();
      start = event.isPrimary && !event.button && !modified(event) && (pan || event.pointerType === 'touch') ? event : null;
      drag = null;
      if (start && pan && event.pointerType !== 'touch') {
        surface.setPointerCapture(event.pointerId);
        drag = { left:surface.scrollLeft, top:surface.scrollTop };
      }
    });
    // Touch uses native two-axis scrolling. Mouse drags pan instead of
    // starting a browser link drag, while a simple click opens the original.
    if (panning) {
      surface.addEventListener('dragstart', event => {
        if (drag && start) event.preventDefault();
      });
      surface.addEventListener('pointermove', event => {
        if (!start || start.pointerId !== event.pointerId || !panning()) return;
        const dx = event.clientX - start.clientX, dy = event.clientY - start.clientY;
        if (Math.hypot(dx, dy) < 6 && !swiped) return;
        swiped = true;
        if (!drag) return;
        surface.scrollLeft = drag.left - dx;
        surface.scrollTop = drag.top - dy;
      });
    }
    surface.addEventListener('pointercancel', () => {
      if (panning?.()) swiped = true;
      start = null;
    });
    surface.addEventListener('pointerup', event => {
      if (!start || event.pointerId !== start.pointerId) return;
      const dx = event.clientX - start.clientX, dy = event.clientY - start.clientY;
      start = null;
      if (drag || panning?.()) {
        swiped ||= Math.hypot(dx, dy) >= 6;
        return;
      }
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      swiped = true;
      move(dx < 0 ? 1 : -1);
    });
    surface.addEventListener('click', event => {
      if (swiped && event.detail) event.preventDefault();
      swiped = false;
    });
  }

  const previewSelector = '.rq-project-card-visual, .rq-project-shot a[data-preview], .rq-file-image';
  const modified = event => event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;

  function bindGallery(dialog) {
    const original = dialog.querySelector('.rq-original');
    const example = dialog.querySelector('.rq-frame-try');
    const title = dialog.querySelector('#rq-gallery-title');
    const zoom = dialog.querySelector('[data-zoom]');
    const map = dialog.querySelector('[data-overview]');
    const film = dialog.querySelector('.rq-film');
    const detail = dialog.querySelector('.rq-gallery-case');
    let current, previews, zoomed = false, frames = [];
    // Scroll only the strip. scrollIntoView could move the page behind the dialog.
    function centerFrame() {
      const frame = frames[current];
      if (!dialog.open || !frame || film.hidden) return;
      const left = frame.offsetLeft - (film.clientWidth - frame.offsetWidth) / 2;
      film.scrollLeft = Math.max(0, Math.min(left, film.scrollWidth - film.clientWidth));
    }
    if (film && window.ResizeObserver) new window.ResizeObserver(centerFrame).observe(film);
    // The inset and the image share the same aspect ratio. Use the actual
    // scrollport so scrollbars, rotation and one-axis images all work.
    function locate() {
      if (!map || !zoomed) return;
      const { scrollWidth:w, scrollHeight:h, clientWidth:x, clientHeight:y, scrollLeft:l, scrollTop:t } = original;
      map.lastChild.style.cssText = `left:${100*l/w}%;top:${100*t/h}%;width:${100*x/w}%;height:${100*y/h}%`;
    }
    original.addEventListener('scroll', locate);
    if (map && window.ResizeObserver) new window.ResizeObserver(locate).observe(original);
    function setZoom(active) {
      if (active === zoomed) return;
      zoomed = active;
      dialog.classList.toggle('is-zoomed', active);
      zoom.setAttribute('aria-pressed', String(active));
      zoom.textContent = active ? '−' : '+';
      if (active && map) map.firstChild.src = original.href;
      original.scrollLeft = active ? (original.scrollWidth - original.clientWidth) / 2 : 0;
      original.scrollTop = active ? (original.scrollHeight - original.clientHeight) / 2 : 0;
      locate();
    }
    function show(index) {
      setZoom(false);
      current = (index + previews.length) % previews.length;
      const source = previews[current];
      const image = source.querySelector('img').cloneNode();
      image.loading = 'eager';
      original.href = source.href;
      original.replaceChildren(image);
      const article = source.closest('article');
      const name = (article?.querySelector('.rq-case-link') || article?.querySelector('h3') || article?.querySelector('h1'))?.textContent.trim() || image.alt;
      title.textContent = (current + 1) + ' / ' + previews.length + ' · ' + name;
      if (detail) detail.href = source.dataset.case;
      if (example) {
        const { tryHref, prompt, action } = frames[current]?.dataset || {};
        example.hidden = !tryHref;
        if (tryHref) example.href = tryHref;
        else example.removeAttribute('href');
        example.firstChild.textContent = prompt || '';
        example.lastChild.textContent = action || '';
      }
      frames.forEach((frame, i) => {
        if (!frame) return;
        frame.setAttribute('aria-current', String(i === current));
        frame.tabIndex = i === current ? 0 : -1;
      });
      centerFrame();
    }
    onSwipe(original, delta => previews.length > 1 && show(current + delta), () => zoomed);
    dialog.addEventListener('close', () => setZoom(false));
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
      const button = event.target.closest('button');
      if (button && button === zoom) setZoom(!zoomed);
      else if (button && button === map) {
        // Keyboard activation returns to the center.
        original.scrollLeft = (event.detail ? event.offsetX / map.clientWidth : .5) * original.scrollWidth - original.clientWidth / 2;
        original.scrollTop = (event.detail ? event.offsetY / map.clientHeight : .5) * original.scrollHeight - original.clientHeight / 2;
      } else if (button?.dataset.move) show(current + Number(button.dataset.move));
      else if (button?.dataset.frame) {
        const index = frames.indexOf(button);
        if (index >= 0) show(index);
      } else if (button) dialog.close();
    });
    dialog.addEventListener('keydown', event => {
      if (modified(event)) return;
      if (zoomed && (event.target === zoom || event.target === map)) {
        const i = ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(event.key);
        if (i < 0) return;
        event.preventDefault();
        original[i < 2 ? 'scrollLeft' : 'scrollTop'] += i % 2 ? 64 : -64;
        return;
      }
      if (previews.length < 2 || (zoomed && event.target === original)) return;
      const onFrame = frames.includes(event.target);
      let next;
      if (event.key === 'ArrowLeft') next = current - 1;
      else if (event.key === 'ArrowRight') next = current + 1;
      else if (onFrame && event.key === 'Home') next = 0;
      else if (onFrame && event.key === 'End') next = previews.length - 1;
      else return;
      event.preventDefault();
      show(next);
      if (onFrame) frames[current]?.focus({ preventScroll:true });
    });
    return (links, index) => {
      previews = links;
      if (film) {
        // Reconcile by slug on each open. Skipping a broken source must never
        // shift the remaining thumbnails or their project destinations.
        const bySlug = new Map();
        for (const frame of film.querySelectorAll('[data-frame]')) {
          frame.hidden = true;
          frame.setAttribute('aria-current', 'false');
          frame.tabIndex = -1;
          bySlug.set(frame.dataset.frame, frame);
        }
        frames = links.map(link => {
          const frame = bySlug.get(link.dataset.slug);
          if (frame) frame.hidden = false;
          return frame;
        });
        film.hidden = links.length < 2;
        for (const arrow of dialog.querySelectorAll('[data-move]')) arrow.hidden = film.hidden;
      }
      show(index);
      // Native dialog handles autofocus, Escape and restoring the opener.
      if (document.activeElement !== links[index]) links[index].focus({ preventScroll: true });
      dialog.showModal();
      centerFrame();
    };
  }

  // Resolve the current links on demand, including after a PJAX replacement.
  const galleries = new WeakMap();
  document.addEventListener('click', event => {
    if (modified(event) || event.button) return;
    const link = event.target.closest?.(previewSelector);
    if (!link) return;
    const dialog = document.getElementById('rq-gallery');
    if (!dialog?.showModal || dialog.open) return;
    const links = [...document.querySelectorAll(previewSelector)].filter(item => {
      const image = item.querySelector('img');
      return item.getAttribute('href')?.trim() && image?.getAttribute('src')?.trim() &&
        (!image.complete || image.naturalWidth > 0);
    });
    const index = links.indexOf(link);
    if (index < 0) return;
    event.preventDefault();
    if (!galleries.has(dialog)) galleries.set(dialog, bindGallery(dialog));
    galleries.get(dialog)(links, index);
  });

  function navigate(group, buttons) {
    group.addEventListener('keydown', event => {
      const index = buttons.indexOf(event.target);
      if (index < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
      buttons[next].focus();
      buttons[next].click();
    });
  }

  // Use a real link for the context menu and provide a keyboard fallback.
  function shareStep(study) {
    const link = study.querySelector('.rq-share-step');
    if (!link) return;
    const status = link.querySelector('span');
    const fallback = study.querySelector('.rq-step-url');
    const label = status.textContent;
    let timer, attempt = 0;
    function reset() {
      attempt++;
      clearTimeout(timer);
      fallback.hidden = true;
      status.textContent = label;
    }
    link.addEventListener('click', async event => {
      if (event.button || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
      event.preventDefault();
      reset();
      const token = attempt;
      try {
        await navigator.clipboard.writeText(link.href);
        if (token !== attempt) return;
        status.textContent = link.dataset.copied;
        timer = setTimeout(reset, 1800);
      } catch {
        if (token !== attempt) return;
        status.textContent = link.dataset.manual;
        fallback.value = link.href;
        fallback.hidden = false;
        fallback.focus({ preventScroll: true });
        fallback.select();
      }
    });
    return index => {
      reset();
      link.href = '?step=' + (index + 1) + '#' + study.id;
      // Update a deep link in place. A swipe must not add a history entry.
      const url = new URL(document.URL);
      if (url.hash !== '#' + study.id || url.searchParams.get('step') === String(index + 1)) return;
      url.searchParams.set('step', index + 1);
      window.history.replaceState(window.history.state, '', url);
    };
  }

  function bindStudies() {
    document.querySelectorAll('.rq-study').forEach(study => {
      if (study.dataset.bound) return;
      study.dataset.bound = 'true';
      const steps = [...study.querySelectorAll('.rq-steps button')];
      const notes = study.querySelectorAll('.rq-note span');
      const demos = study.querySelectorAll('[data-step-demo]');
      const updateLink = shareStep(study);
      const caseLink = study.querySelector('[data-case-link]');
      const base = caseLink?.href, label = caseLink?.textContent;
      steps.forEach((step, i) => step.addEventListener('click', () => {
        study.dataset.step = String(i);
        updateLink?.(i);
        if (caseLink) {
          caseLink.href = step.dataset.exampleHref || base;
          caseLink.textContent = step.dataset.exampleLabel || label;
        }
        demos.forEach((demo, j) => { demo.hidden = j !== i; });
        steps.forEach((other, j) => {
          other.setAttribute('aria-pressed', String(j === i));
          notes[j].hidden = j !== i;
        });
      }));
      navigate(study.querySelector('.rq-steps'), steps);
      onSwipe(study.querySelector('.rq-study-art'), delta => {
        steps[Number(study.dataset.step) + delta]?.click();
      });
    });
  }

  function initialize() {
    bindStudies();
    const terminal = document.querySelector('#rq-flight-deck');
    const trigger = document.querySelector('.rq-deck-trigger');
    if (!terminal?.showModal || !trigger || terminal.dataset.bound) return;
    const pins = [...document.querySelectorAll('.rq-map button')];
    const buttons = [...terminal.querySelectorAll('[data-deck-select]')];
    if (!buttons.length) return;
    terminal.dataset.bound = 'true';
    const panels = terminal.querySelectorAll('[data-deck-panel]');
    const count = terminal.querySelector('[data-deck-count]');
    const signpost = document.querySelector('.rq-signpost');
    const selection = source => buttons.find(button => button.dataset.deckSelect === source.dataset.openDeck);
    // Keep real project links until their corresponding preview is available.
    const signs = [...(signpost?.querySelectorAll('a[data-open-deck]') || [])].filter(selection);
    for (const sign of signs) {
      sign.setAttribute('aria-haspopup', 'dialog');
      sign.setAttribute('aria-controls', terminal.id);
    }
    const number = value => String(value).padStart(2, '0');
    function highlight(index) {
      pins.forEach((pin, i) => pin.classList.toggle('is-selected', i === index));
      trigger.querySelector('b').textContent = number(index + 1);
      trigger.querySelector('small').textContent = buttons[index].querySelector('span').textContent;
      trigger.dataset.openDeck = buttons[index].dataset.deckSelect;
    }
    pins.forEach((pin, i) => {
      pin.addEventListener('pointerenter', () => highlight(i));
      pin.addEventListener('focus', () => highlight(i));
    });
    highlight(0);
    for (const source of [trigger, ...pins, ...signs]) {
      source.addEventListener('click', event => {
        if (source.href && (modified(event) || event.button)) return;
        const selected = selection(source);
        if (!selected || terminal.open) return;
        if (document.activeElement !== source) source.focus({ preventScroll: true });
        selected.click();
        terminal.showModal();
        if (source.href) event.preventDefault();
        terminal.scrollTop = 0;
        selected.focus({ preventScroll: true });
      });
    }
    terminal.querySelector('[data-close-deck]').addEventListener('click', () => terminal.close());
    // Only an actual backdrop click dismisses the dialog; its padding is usable space.
    terminal.addEventListener('click', event => {
      if (event.target !== terminal) return;
      const rect = terminal.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) terminal.close();
    });
    buttons.forEach((button, index) => button.addEventListener('click', () => {
      highlight(index);
      if (count) count.textContent = number(index + 1) + ' / ' + number(buttons.length);
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      panels.forEach(panel => { panel.hidden = panel.dataset.deckPanel !== button.dataset.deckSelect; });
    }));
    navigate(terminal.querySelector('.rq-deck-switch'), buttons);
    panels.forEach((panel, index) => {
      const preview = panel.querySelector('.rq-deck-preview');
      if (!preview || buttons.length < 2) return;
      onSwipe(preview, delta => {
        if (!terminal.open || panel.hidden) return;
        const next = buttons[(index + delta + buttons.length) % buttons.length];
        next.click();
        next.focus({ preventScroll: true });
      });
    });
    document.querySelectorAll('.rq-flight-deck a, .rq-demo-link').forEach(link => link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      // Restore focus before the section controller animates the jump.
      if (terminal.open) terminal.close();
      if (link.getAttribute('href').startsWith('#')) {
        document.getElementById(link.hash.slice(1))?.querySelector('.rq-steps button[aria-pressed="true"]')?.focus({ preventScroll: true });
      }
    }));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();
  document.addEventListener('pjax:complete', initialize);
})();
