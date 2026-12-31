(() => {
  'use strict';
  const section = document.querySelector('.rq-example[data-example]');
  if (!section) return;
  const rpc = section.dataset.example === 'rpc';
  const slider = section.querySelector('input[type="range"]');
  const choices = [...section.querySelectorAll('input[type="radio"][data-demo]')];
  const fallback = rpc ? 'call' : slider?.defaultValue || choices.find(item => item.defaultChecked)?.dataset.demo;
  if (!fallback) return;
  let restoreTimer, pending;
  const walkthrough = document.querySelector('[data-walkthrough]');
  const firstStep = walkthrough?.href;
  const links = [...section.querySelectorAll('[data-walk-back]')];
  let currentLink;
  function syncWalkthrough() {
    if (!walkthrough) return;
    const link = section.dataset.restored === 'true' ? links.find(item => {
      const match = item.dataset.walkBack;
      return match === '*' || match.split(' ').includes(section.dataset.selection);
    }) : undefined;
    if (link === currentLink) return;
    if (currentLink) currentLink.hidden = true;
    if (link) link.hidden = false;
    walkthrough.href = link?.href || firstStep;
    currentLink = link;
  }

  function valid(value) {
    if (rpc) return ['lookup', 'address', 'call'].includes(value);
    if (slider) return /^(0|-?[1-9]\d?)$/.test(value) && +value >= +slider.min && +value <= +slider.max;
    return choices.some(item => item.dataset.demo === value);
  }

  function replace(url) {
    if (url.href === document.URL) return;
    try {
      window.history.replaceState(window.history.state, '', url);
    } catch { /* The controls and sharing still work if history is unavailable. */ }
  }

  function commit() {
    clearTimeout(pending);
    pending = null;
    const url = new URL(document.URL);
    url.searchParams.set('demo', section.dataset.selection);
    replace(url);
  }

  function select(value) {
    if (!valid(value)) return;
    clearTimeout(restoreTimer);
    section.dataset.selection = value;
    section.dataset.restored = 'true';
    syncWalkthrough();
    // Keep the first and last positions of a drag without exhausting browser
    // history quotas. Sharing always reads the latest value above.
    if (!pending) commit();
    if (slider) {
      clearTimeout(pending);
      pending = setTimeout(commit, 350);
    }
  }

  function restore(redraw) {
    const url = new URL(document.URL);
    const values = url.searchParams.getAll('demo');
    const requested = values.length === 1 && valid(values[0]);
    if (values.length && !requested) {
      url.searchParams.delete('demo');
      replace(url);
    }
    // A plain RPC visit starts idle and shares a completed path by default.
    const value = requested ? values[0] : fallback;
    section.dataset.selection = value;
    section.dataset.restored = String(requested);
    syncWalkthrough();
    const choice = choices.find(item => item.dataset.demo === value);
    if (slider) slider.value = value;
    if (choice) choice.checked = true;
    if (redraw) {
      // Notify the sample's own listeners without bubbling back into select().
      if (slider) slider.dispatchEvent(new Event('input'));
      if (choice) section.querySelector('fieldset').dispatchEvent(new Event('change'));
      section.dispatchEvent(new Event('rq:restore'));
    }
  }

  // The deferred sample scripts will read these controls on their first render.
  restore(false);
  if (rpc) section.addEventListener('rq:call', event => select(event.detail || 'call'));
  else if (slider) {
    section.addEventListener('input', event => {
      if (event.target === slider) select(slider.value);
    });
    // Flush before the site's language switch reads document.URL or an
    // in-page link creates a new history entry.
    document.addEventListener('click', () => { if (pending) commit(); }, true);
  } else section.addEventListener('change', event => {
    if (choices.includes(event.target) && event.target.checked) select(event.target.dataset.demo);
  });

  // The browser may restore its own form values just after popstate.
  function scheduleRestore() {
    clearTimeout(pending);
    pending = null;
    clearTimeout(restoreTimer);
    restoreTimer = setTimeout(() => restore(true), 0);
  }
  window.addEventListener('popstate', scheduleRestore);
  window.addEventListener('pageshow', event => { if (event.persisted) scheduleRestore(); });
})();
