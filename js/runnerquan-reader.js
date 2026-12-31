// The outline links are also the source of truth for the sections to track.
(function (win, doc) {
  'use strict';
  if (win.__RQ_READER__) return;
  let dispose;
  function enableTools(body, signal) {
    const zh = doc.documentElement.lang === 'zh-CN';
    function button(tool, label) {
      tool.tabIndex = 0;
      tool.setAttribute('role', 'button');
      if (label) tool.setAttribute('aria-label', label);
      tool.addEventListener('keydown', event => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (event.repeat) return;
        tool.click();
        // Keep's clipboard helper blurs both its temporary textarea and the tool.
        if (doc.activeElement !== tool) tool.focus({ preventScroll:true });
      }, { signal });
    }
    for (const [name, cn, en] of [
      ['font-adjust-plus', '放大字号', 'Increase text size'],
      ['font-adjust-minus', '缩小字号', 'Decrease text size'],
      ['toggle-show', '阅读工具', 'Reading tools'],
      ['scroll-to-bottom', '前往页尾', 'Go to bottom'],
      ['scroll-to-top', '回到顶部', 'Back to top']
    ]) {
      const tool = doc.querySelector('.side-tools .tool-' + name);
      if (tool) button(tool, zh ? cn : en);
    }
    if (!body) return;
    for (const fold of body.querySelectorAll('.code-tools-box .tool.fold')) {
      const box = fold.closest('.code-tools-box');
      const sync = () => {
        const folded = box.classList.contains('folded');
        fold.setAttribute('aria-expanded', String(!folded));
        fold.setAttribute('aria-label', folded ? (zh ? '展开代码块' : 'Expand code block')
          : (zh ? '折叠代码块' : 'Collapse code block'));
      };
      button(fold);
      sync();
      fold.addEventListener('click', sync, { signal });
    }
    for (const copy of body.querySelectorAll('.code-tools-box .tool.copy')) {
      const label = zh ? '复制代码' : 'Copy code';
      button(copy, label);
      copy.addEventListener('click', () => {
        const success = copy.querySelector('.fa-check');
        copy.setAttribute('aria-label', success ? (zh ? '代码已复制' : 'Code copied') : (zh ? '复制失败' : 'Copy failed'));
      }, { signal });
      copy.addEventListener('mouseleave', () => copy.setAttribute('aria-label', label), { signal });
      copy.addEventListener('blur', () => copy.setAttribute('aria-label', label), { signal });
    }
    const note = doc.querySelector('.rq-endnote');
    if (note) {
      const manual = note.querySelector('textarea');
      const status = note.querySelector('[role=status]');
      let attempt = 0;
      for (const copy of note.querySelectorAll('[data-copy-post]')) {
        copy.hidden = false;
        copy.addEventListener('click', async () => {
          const current = ++attempt;
          const value = copy.dataset.copyPost;
          manual.hidden = true;
          status.textContent = '';
          try {
            await win.navigator.clipboard.writeText(value);
            if (!signal.aborted && current === attempt) status.textContent = copy.dataset.success;
          } catch {
            if (signal.aborted || current !== attempt) return;
            manual.value = value;
            manual.hidden = false;
            manual.focus();
            manual.select();
            status.textContent = manual.dataset.hint;
          }
        }, { signal });
      }
    }
    const screen = doc.querySelector('.post-tools .full-screen');
    if (screen) {
      button(screen, zh ? '全屏阅读' : 'Full screen');
      const sync = () => screen.setAttribute('aria-pressed', String(!!(doc.fullscreenElement || doc.webkitFullscreenElement)));
      sync();
      doc.addEventListener('fullscreenchange', sync, { signal });
      doc.addEventListener('webkitfullscreenchange', sync, { signal });
    }
  }
  function initialize() {
    dispose?.();
    const reader = doc.querySelector('.rq-reader');
    const controller = new AbortController();
    const bookmark = win.rqBookmark?.(reader, controller.signal);
    const body = reader?.querySelector('.keep-markdown-body');
    if (!body) {
      if (doc.querySelector('.rq-library')) enableTools(null, controller.signal);
      dispose = () => controller.abort();
      return;
    }
    const chapter = reader.querySelector('.rq-chapter');
    const progress = reader.querySelector('.rq-read-progress i');
    const outline = reader.querySelector('.rq-outline');
    const wide = win.matchMedia('(min-width: 1161px)');
    const sections = [];
    for (const link of outline?.querySelectorAll('nav a[href^="#"]') || []) {
      const hash = link.getAttribute('href').slice(1);
      let id = hash;
      try { id = decodeURIComponent(hash); } catch { /* A literal percent sign. */ }
      const heading = doc.getElementById(id);
      if (heading && body.contains(heading)) sections.push({ link, heading });
    }

    // A phone's outline starts under the title and later sticks to the header.
    // Fit the expanded menu to the space actually left below its summary.
    function fitMenu() {
      if (!wide.matches && outline?.open) {
        const top = Math.ceil(outline.getBoundingClientRect().bottom);
        outline.style.setProperty('--rq-menu-top', top + 'px');
      }
    }
    let frame, active, end, bottom, dirty = true;
    function render() {
      frame = 0;
      const y = Math.max(0, win.scrollY);
      if (dirty) {
        dirty = false;
        bottom = doc.documentElement.scrollHeight - win.innerHeight;
        // Finish at the last line of the article, before adjacent links and footer.
        end = Math.min(bottom, body.getBoundingClientRect().bottom + y - win.innerHeight);
        for (const s of sections) s.top = s.heading.getBoundingClientRect().top + y;
      }
      fitMenu();
      if (progress) progress.style.transform = 'scaleX(' + (end > 0 ? Math.min(1, y / end) : 1) + ')';
      if (!sections.length) return;
      // Allow one pixel for rounding at the 128px sticky header offset.
      let current = sections.findLast(s => s.top <= y + 129) || sections[0];
      if (y >= bottom - 1) {
        // Several last headings can share the same clamped scroll position.
        current = sections.find(s => s.top >= y + 128 && s.link.hash === win.location.hash)
          || (bottom > 1 ? sections.at(-1) : current);
      }
      if (current === active) return;
      active?.link.removeAttribute('aria-current');
      active = current;
      active.link.setAttribute('aria-current', 'location');
      if (chapter) {
        chapter.textContent = active.link.textContent;
        chapter.dataset.position = (sections.indexOf(active) + 1) + ' / ' + sections.length;
      }
      bookmark?.(active.link);
    }
    function schedule() {
      if (!frame) frame = win.requestAnimationFrame(render);
    }
    function measure() { dirty = true; schedule(); }
    enableTools(body, controller.signal);
    const on = (target, type, handler) => target.addEventListener(type, handler, { signal: controller.signal, passive: true });
    if (outline) {
      const layout = () => { outline.open = wide.matches; };
      layout();
      on(wide, 'change', layout);
      on(outline, 'toggle', () => {
        fitMenu();
        if (wide.matches || !outline.open || !active) return;
        // Only scroll the list, never the article behind it.
        const list = active.link.parentElement;
        const box = list.getBoundingClientRect();
        const row = active.link.getBoundingClientRect();
        if (row.top < box.top) list.scrollTop += row.top - box.top;
        else if (row.bottom > box.bottom) list.scrollTop += row.bottom - box.bottom;
      });
      on(doc, 'click', event => {
        if (!wide.matches && outline.open && (!outline.contains(event.target) || event.target.closest('a[href]'))) {
          outline.open = false;
        }
      });
      on(doc, 'keydown', event => {
        if (!wide.matches && outline.open && event.key === 'Escape') {
          outline.open = false;
          outline.querySelector('summary')?.focus({ preventScroll: true });
        }
      });
      on(win, 'hashchange', schedule);
    }
    on(win, 'scroll', schedule);
    on(win, 'resize', measure);
    if (doc.fonts) on(doc.fonts, 'loadingdone', measure);
    const observer = win.ResizeObserver && new win.ResizeObserver(measure);
    observer?.observe(body);
    observer?.observe(doc.body);
    dispose = () => {
      controller.abort();
      observer?.disconnect();
      win.cancelAnimationFrame(frame);
      active?.link.removeAttribute('aria-current');
      dispose = null;
    };
    render();
  }
  win.__RQ_READER__ = true;
  // Keep injects the code tools on window's DOMContentLoaded, after deferred
  // scripts have run with readyState="interactive". Bind after its handlers.
  if (doc.readyState === 'complete') initialize();
  else win.addEventListener('DOMContentLoaded', initialize, { once:true });
  doc.addEventListener('pjax:complete', initialize);
  win.addEventListener('pagehide', () => dispose?.());
  win.addEventListener('pageshow', event => { if (event.persisted) initialize(); });
})(window, document);
