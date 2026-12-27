(() => {
  'use strict';
  const dialog = document.getElementById('rq-project-share');
  if (!dialog?.showModal) return;

  const find = selector => dialog.querySelector(selector);
  const image = find('img');
  const input = find('input');
  const share = find('[data-share]');
  const status = find('[role=status]');
  const zh = document.documentElement.lang.startsWith('zh');
  let trigger, payload, action = 0;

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

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a.rq-share-project');
    if (!link || document.querySelector('dialog[open]')) return;
    const { title, cover, alt } = link.dataset;
    const url = new URL(link.href, location.origin);
    if (!title || !cover || url.origin !== location.origin) return;
    event.preventDefault();
    start();
    trigger = link;
    payload = { title, url:url.href };
    image.alt = alt || title;
    image.src = find('[data-download]').href = cover;
    input.value = find('[data-visit]').href = url.href;
    share.hidden = true;
    try {
      if (navigator.share && (!navigator.canShare || navigator.canShare(payload))) share.hidden = false;
    } catch { /* Sharing may be disabled by the host. Copy still works. */ }
    dialog.showModal();
  });
})();
