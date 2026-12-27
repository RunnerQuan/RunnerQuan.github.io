(function (win, doc) {
  'use strict';
  if (win.__RQ_CONTACT__) return;
  win.__RQ_CONTACT__ = true;
  const bound = new WeakSet();

  function bind(group) {
    const button = group.querySelector('.rq-copy-email');
    const address = group.querySelector('.rq-address');
    const status = group.querySelector('.rq-copy-status');
    if (!button || !address || !status || bound.has(button)) return;
    bound.add(button);
    const zh = doc.documentElement.lang.startsWith('zh');
    let timer, attempt = 0;
    function clear() {
      button.classList.remove('is-copied');
      status.textContent = '';
    }
    button.hidden = false;
    button.addEventListener('click', async () => {
      const current = ++attempt;
      win.clearTimeout(timer);
      clear();
      let copied = false;
      try {
        if (win.navigator.clipboard?.writeText) {
          await win.navigator.clipboard.writeText(address.textContent.trim());
          copied = true;
        }
      } catch { /* Clipboard access may be blocked by browser permissions. */ }
      if (current !== attempt || !button.isConnected) return;
      if (copied) {
        button.classList.add('is-copied');
        status.textContent = zh ? '邮箱已复制' : 'Email copied';
      } else {
        win.getSelection()?.selectAllChildren(address);
        status.textContent = zh ? '请手动复制邮箱地址' : 'Please copy the address manually';
      }
      timer = win.setTimeout(clear, 2500);
    });
  }
  function initialize() {
    doc.querySelectorAll('[data-rq-contact]').forEach(bind);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', initialize, { once:true });
  else initialize();
  doc.addEventListener('pjax:complete', initialize);

  doc.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a.rq-contact-link');
    if (!link) return;
    const dialog = doc.getElementById('rq-contact-dialog');
    if (!dialog?.showModal || doc.querySelector('dialog[open]')) return;
    const restore = link.closest('.rq-menu-open')?.querySelector('.rq-menu-button') || link;
    event.preventDefault();
    if (!bound.has(dialog)) {
      bound.add(dialog);
      dialog.addEventListener('click', e => {
        if (e.target === dialog || e.target.closest('.rq-contact-close')) dialog.close();
      });
    }
    // Native Escape and the close button share a single return-focus path.
    dialog.showModal();
    dialog.addEventListener('close', () => {
      if (restore.isConnected && !doc.querySelector('dialog[open]')) restore.focus({ preventScroll:true });
    }, { once:true });
  });
})(window, document);
