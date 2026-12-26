/* Data-driven project cockpit. */
(function () {
  'use strict';
  // Leave vertical scrolling and pinch zoom to the browser. A canceled gesture
  // (including a second finger) never advances a step or follows an image link.
  function onSwipe(surface, move) {
    let start, swiped = false;
    surface.addEventListener('pointerdown', event => {
      swiped = false;
      start = event.pointerType === 'touch' && event.isPrimary ? event : null;
    });
    surface.addEventListener('pointercancel', () => { start = null; });
    surface.addEventListener('pointerup', event => {
      if (!start || event.pointerId !== start.pointerId) return;
      const dx = event.clientX - start.clientX, dy = event.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      swiped = true;
      move(dx < 0 ? 1 : -1);
    });
    surface.addEventListener('click', event => {
      if (swiped && event.detail) event.preventDefault();
      swiped = false;
    });
  }

  function bindGallery() {
    const dialog = document.getElementById('rq-gallery');
    if (!dialog?.showModal || dialog.dataset.bound) return;
    dialog.dataset.bound = 'true';
    const previews = [...document.querySelectorAll('.rq-project-card-visual')];
    const original = dialog.querySelector('a');
    const title = dialog.querySelector('#rq-gallery-title');
    let current = 0;
    function show(index) {
      current = (index + previews.length) % previews.length;
      const source = previews[current];
      const image = source.querySelector('img').cloneNode();
      image.loading = 'eager';
      original.href = source.href;
      original.replaceChildren(image);
      const name = source.closest('article').querySelector('.rq-case-link').textContent;
      title.textContent = (current + 1) + ' / ' + previews.length + ' · ' + name;
    }
    onSwipe(original, delta => show(current + delta));
    previews.forEach((link, index) => link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(index);
      dialog.showModal();
    }));
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
      if (event.target.matches('button[data-move]')) show(current + Number(event.target.dataset.move));
      else if (event.target.matches('button')) dialog.close();
    });
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      show(current + (event.key === 'ArrowLeft' ? -1 : 1));
    });
  }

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

  function bindStudies() {
    document.querySelectorAll('.rq-study').forEach(study => {
      if (study.dataset.bound) return;
      study.dataset.bound = 'true';
      const steps = [...study.querySelectorAll('.rq-steps button')];
      const notes = study.querySelectorAll('.rq-note span');
      steps.forEach((step, i) => step.addEventListener('click', () => {
        study.dataset.step = String(i);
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
    bindGallery();
    bindStudies();
    const terminal = document.querySelector('#rq-flight-deck');
    const trigger = document.querySelector('.rq-deck-trigger');
    if (!terminal || !trigger || terminal.dataset.bound) return;
    terminal.dataset.bound = 'true';
    const pins = [...document.querySelectorAll('.rq-map button')];
    const buttons = [...terminal.querySelectorAll('[data-deck-select]')];
    function highlight(index) {
      pins.forEach((pin, i) => pin.classList.toggle('is-selected', i === index));
      trigger.querySelector('b').textContent = String(index + 1).padStart(2, '0');
      trigger.querySelector('small').textContent = buttons[index].querySelector('span').textContent;
      trigger.dataset.openDeck = buttons[index].dataset.deckSelect;
    }
    pins.forEach((pin, i) => {
      pin.addEventListener('pointerenter', () => highlight(i));
      pin.addEventListener('focus', () => highlight(i));
    });
    highlight(0);
    for (const source of [trigger, ...pins]) {
      source.addEventListener('click', () => {
        const selected = buttons.find(button => button.dataset.deckSelect === source.dataset.openDeck);
        selected.click();
        terminal.showModal();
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
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      terminal.querySelectorAll('[data-deck-panel]').forEach(panel => { panel.hidden = panel.dataset.deckPanel !== button.dataset.deckSelect; });
    }));
    navigate(terminal.querySelector('.rq-deck-switch'), buttons);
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
