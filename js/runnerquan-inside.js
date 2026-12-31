// Compiled with one page-specific mount() per lazy module. These dialogs don't
// own history, scroll position or the normal links to projects and articles.
const zh = document.documentElement.lang.startsWith('zh');
const t = (cn, en) => zh ? cn : en;
const two = n => String(n).padStart(2, '0');
const wrap = (n, length) => (n % length + length) % length;
const find = (root, selector) => root.querySelector(selector);

function element(tag, name, label) {
  const node = document.createElement(tag);
  if (name) node.className = name;
  if (label != null) node.textContent = label;
  return node;
}

// Sample a stationary area rather than measuring the tilted surface again on
// each move. The three objects keep their controls on the same hit targets.
function tilt(surface, signal) {
  const fine = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  let area, request;
  function reset() {
    cancelAnimationFrame(request);
    surface.style.removeProperty('--turn');
    surface.style.removeProperty('--pitch');
    area = null;
  }
  surface.addEventListener('pointermove', event => {
    if (!fine.matches || event.pointerType !== 'mouse') return;
    area ||= surface.getBoundingClientRect();
    cancelAnimationFrame(request);
    request = requestAnimationFrame(() => {
      surface.style.setProperty('--turn', ((event.clientX - area.left) / area.width - .5) * 12 + 'deg');
      surface.style.setProperty('--pitch', (.5 - (event.clientY - area.top) / area.height) * 9 + 'deg');
    });
  }, {passive:true, signal});
  surface.addEventListener('pointerleave', reset, {signal});
  fine.addEventListener('change', reset, {signal});
  window.addEventListener('resize', reset, {signal});
  signal.addEventListener('abort', reset, {once:true});
}

function stepOnSwipe(target, step) {
  let start;
  target.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.target.closest('a')) return;
    start = e.isPrimary && !e.button ? e : null;
  });
  target.addEventListener('pointercancel', () => { start = null; });
  target.addEventListener('pointerup', e => {
    const first = start;
    start = null;
    if (!first || first.pointerId !== e.pointerId) return;
    const dx = e.clientX - first.clientX;
    if (Math.abs(dx) < Math.max(36, Math.abs(e.clientY - first.clientY) * 1.5)) return;
    // Swiping on the cover must not also open it.
    const block = click => {
      if (click.detail && click.timeStamp - e.timeStamp < 250) {
        click.preventDefault();
        click.stopPropagation();
      }
    };
    target.addEventListener('click', block, {capture:true, once:true});
    setTimeout(() => target.removeEventListener('click', block, true), 250);
    step(dx < 0 ? 1 : -1);
  });
}

function arrows(root, step) {
  root.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
}

let skin;
function loadStyles(href) {
  if (!skin) skin = new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.onload = resolve;
    link.onerror = () => { link.remove(); skin = null; reject(new Error('Style unavailable')); };
    document.head.append(link);
  });
  return skin;
}

export async function show(button, frame) {
  await loadStyles(button.dataset.skin);
  if (!button.isConnected || document.querySelector('dialog[open]')) return;
  const modal = element('dialog');
  modal.id = 'rq-inside';
  modal.setAttribute('aria-labelledby', 'rq-inside-title');
  const stage = element('div', 'rq-stage');
  const head = element('header', 'rq-stage-head');
  const title = element('h2');
  title.id = 'rq-inside-title';
  const close = element('button', 'rq-stage-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', t('关闭', 'Close'));
  close.onclick = () => modal.close();
  head.append(title, close);
  const body = element('div', 'rq-stage-body');
  stage.append(head, body);
  modal.append(stage);
  modal.addEventListener('click', event => {
    if (event.target === modal) modal.close();
  });
  const controller = new AbortController();
  const signal = controller.signal;
  const notify = () => document.dispatchEvent(new CustomEvent('rq:inside', {detail:modal.open}));
  const cleanup = () => {
    controller.abort();
    modal.remove();
    notify();
    if (button.isConnected) button.focus({preventScroll:true});
  };
  modal.addEventListener('close', cleanup, {once:true});
  document.addEventListener('pjax:send', () => modal.close(), {once:true, signal});
  document.body.append(modal);
  try {
    mount({modal, body, title, frame, signal});
    modal.showModal();
    notify();
  } catch (error) {
    cleanup();
    throw error;
  }
}
