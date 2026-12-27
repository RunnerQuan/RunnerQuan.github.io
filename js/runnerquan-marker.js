(() => {
  'use strict';
  const zh = document.documentElement.lang.startsWith('zh');
  const inks = { mint:'#84edc2', rose:'#ffadc6' };

  for (const marker of document.querySelectorAll('[data-rq-marker]')) {
    const find = selector => marker.querySelector(selector);
    const input = find('[data-phrase]');
    const colors = marker.querySelectorAll('[data-ink]');
    const preview = find('[data-preview] mark');
    const code = find('[data-code]');
    const syntax = find('[data-syntax]');
    const html = find('[data-html]');
    const copy = find('[data-copy]');
    const status = find('[role=status]');
    let color = 'lemon', preferHtml = false, revision = 0;

    function render() {
      ++revision;
      const text = input.value.trim();
      marker.dataset.color = color;
      for (const button of colors) button.setAttribute('aria-pressed', String(button.dataset.ink === color));
      preview.textContent = text;
      copy.disabled = !text;
      status.textContent = text ? '' : (zh ? '输入要高亮的文字' : 'Enter text to highlight');

      // Markdown also parses inside <mark>. Keep both its formatting and
      // automatic conversions (quotes, URLs, emoji) out of literal examples.
      const special = /[^\p{L}\p{N}\p{M} ,.!?，。！？、-]|--|\.\S|,,|[!?]{4}/u.test(text);
      html.disabled = color !== 'lemon' || special;
      html.checked = html.disabled || preferHtml;
      syntax.textContent = html.checked ? 'HTML' : 'Markdown';
      if (!text) code.textContent = '';
      else if (!html.checked) code.textContent = '==' + text + '==';
      else {
        const literal = special ? text.replace(/[^a-zA-Z0-9 \u0080-\uffff]/g, ch => '&#' + ch.charCodeAt(0) + ';') : text;
        const style = color === 'lemon' ? '' : ' style="background-color: ' + inks[color] + '; color: #151823;"';
        code.textContent = '<mark' + style + '>' + literal + '</mark>';
      }
    }

    input.addEventListener('input', render);
    html.addEventListener('change', () => {
      preferHtml = html.checked;
      render();
    });
    for (const button of colors) button.addEventListener('click', () => {
      color = button.dataset.ink;
      render();
    });
    find('[data-reset]').addEventListener('click', () => {
      input.value = input.defaultValue;
      color = 'lemon';
      preferHtml = false;
      render();
    });
    copy.addEventListener('click', async () => {
      if (copy.disabled) return;
      const request = ++revision;
      status.textContent = '';
      try {
        await navigator.clipboard.writeText(code.textContent);
        if (request === revision) status.textContent = zh ? '代码已复制' : 'Code copied';
      } catch {
        if (request !== revision) return;
        status.textContent = zh ? '请手动复制代码' : 'Copy the code manually';
        const selection = document.getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(code);
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }
    });
    render();
    marker.dataset.ready = '';
  }
})();
