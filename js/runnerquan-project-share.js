(() => {
  'use strict';
  const dialog = document.getElementById('rq-project-share');
  if (!dialog?.showModal) return;

  const find = selector => dialog.querySelector(selector);
  const image = find('img');
  const input = find('input[readonly]');
  const include = find('[data-include-example]');
  const section = document.querySelector('.rq-example[data-example]');
  const shortcut = section?.querySelector('[data-share-example]');
  const share = find('[data-share]');
  const status = find('[role=status]');
  const zh = document.documentElement.lang.startsWith('zh');
  let trigger, project, payload, action = 0;

  function updateLink() {
    start();
    // Use the canonical project path, never unrelated query fields from the visit.
    const url = new URL(project.href, location.origin);
    if (include?.checked && section?.dataset.selection) {
      url.searchParams.set('demo', section.dataset.selection);
      url.hash = 'example-heading';
    }
    payload = { title:project.dataset.title, url:url.href };
    input.value = find('[data-visit]').href = url.href;
    share.hidden = true;
    try {
      if (navigator.share && (!navigator.canShare || navigator.canShare(payload))) share.hidden = false;
    } catch { /* Sharing may be disabled by the host. Copy still works. */ }
  }
  if (shortcut && include && section.dataset.selection) {
    shortcut.hidden = include.parentElement.hidden = false;
    include.addEventListener('change', updateLink);
  }

  // A delayed clipboard or share result can arrive after another project opens.
  function start() {
    status.textContent = '';
    return ++action;
  }
  function manual() {
    input.focus({ preventScroll:true });
    input.select();
    status.textContent = zh ? '请手动复制链接' : 'Please copy the link manually';
  }
  find('[data-copy]').addEventListener('click', async () => {
    const current = start();
    try {
      await navigator.clipboard.writeText(payload.url);
      if (dialog.open && current === action) status.textContent = zh ? '链接已复制' : 'Link copied';
    } catch {
      if (dialog.open && current === action) manual();
    }
  });
  share.addEventListener('click', async () => {
    const current = start();
    try {
      await navigator.share(payload);
    } catch (error) {
      if (dialog.open && current === action && error?.name !== 'AbortError') manual();
    }
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    if (trigger?.isConnected && !document.querySelector('dialog[open]')) trigger.focus({ preventScroll:true });
  });
  if (section) {
    // A shared URL can differ only by its fragment, leaving the dialog alive.
    const dismiss = () => {
      if (!dialog.open) return;
      start();
      trigger = null;
      dialog.close();
      if (document.querySelector('dialog[open]')) return;
      const id = location.hash === '#example-heading' ? 'example-heading' : 'rq-main';
      document.getElementById(id)?.focus({ preventScroll:true });
    };
    window.addEventListener('popstate', dismiss);
    window.addEventListener('hashchange', dismiss);
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const quick = event.target.closest?.('[data-share-example]');
    const link = quick ? document.querySelector('a.rq-share-project') : event.target.closest?.('a.rq-share-project');
    if (!link || document.querySelector('dialog[open]')) return;
    const { title, cover, alt } = link.dataset;
    const url = new URL(link.href, location.origin);
    if (!title || !cover || url.origin !== location.origin) return;
    event.preventDefault();
    project = link;
    trigger = quick || link;
    image.alt = alt || title;
    image.src = find('[data-download]').href = cover;
    if (include && section?.dataset.selection) {
      include.checked = !!quick || section.dataset.restored === 'true';
      const caption = section.dataset.example === 'rpc'
        ? section.querySelector(`[data-rpc-stage="${section.dataset.selection}"]`)?.dataset.caption
        : section.querySelector('input:checked')?.dataset.caption || section.querySelector('output')?.textContent;
      if (caption) find('[data-selection]').textContent = caption;
    }
    updateLink();
    dialog.showModal();
  });
})();
