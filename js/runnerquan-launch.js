(() => {
  function attach() {
    const button = document.querySelector('[data-launch]');
    if (!button) return;
    let retry = 0;
    const label = button.querySelector('span');
    const original = label.textContent;
    button.hidden = false;
    button.onclick = async () => {
      if (button.hasAttribute('aria-busy')) return;
      button.setAttribute('aria-busy', 'true');
      try {
        label.textContent = original;
        const frame = button.closest('figure')?.capture?.();
        const plugin = await import(button.dataset.launch + (retry ? '?' + retry : ''));
        if (button.isConnected) await plugin.show(button, frame);
      } catch {
        retry++;
        label.textContent = button.dataset.retry;
      } finally {
        button.removeAttribute('aria-busy');
      }
    };
  }
  attach();
  document.addEventListener('pjax:complete', attach);
})();
