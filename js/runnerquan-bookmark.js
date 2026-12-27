// Save only an explicitly chosen heading ID. Paths and titles always come
// from the current language's rendered page, never from stored text.
window.rqBookmark = function (reader, signal) {
  'use strict';
  const key = path => 'rq-bookmark:' + path;
  const read = path => {
    try { return window.localStorage.getItem(key(path)); }
    catch { return null; }
  };
  const fragment = id => '#' + encodeURIComponent(id);
  const box = reader?.querySelector('.rq-bookmark[data-post]');
  if (!box) {
    const entries = document.querySelectorAll('.rq-entry[data-post]');
    function restore(event) {
      for (const entry of entries) {
        const { post, chapters } = entry.dataset;
        if (event?.key != null && event.key !== key(post)) continue;
        const resume = entry.querySelector('.rq-resume');
        if (!resume) continue;
        const id = read(post);
        let label;
        try { if (id) label = new Map(JSON.parse(chapters)).get(id); }
        catch { /* An old or incomplete index still links to the article. */ }
        resume.hidden = !label;
        resume.querySelector('b').textContent = label || '';
        entry.href = post + (label ? fragment(id) : '');
      }
    }
    restore();
    if (entries.length) window.addEventListener('storage', restore, { signal });
    return () => {};
  }

  const { post, savedMessage, clearedMessage, error } = box.dataset;
  const button = box.querySelector('[data-save]');
  const saved = box.querySelector('[data-saved]');
  const status = box.querySelector('[role=status]');
  const sections = new Map();
  for (const link of reader.querySelectorAll('.rq-outline nav a')) {
    const hash = link.getAttribute('href').slice(1);
    try { sections.set(decodeURIComponent(hash), link); }
    catch { sections.set(hash, link); }
    link.removeAttribute('data-bookmarked');
  }
  let current, marked;
  function update(link) {
    current = link;
    const same = current === marked;
    button.setAttribute('aria-pressed', String(same));
    button.querySelector('span').textContent = same ? button.dataset.remove : marked ? button.dataset.move : button.dataset.add;
    status.textContent = '';
    status.removeAttribute('data-error');
    box.hidden = false;
  }
  function select(id) {
    marked?.removeAttribute('data-bookmarked');
    marked = sections.get(id);
    marked?.setAttribute('data-bookmarked', 'true');
    saved.hidden = !marked;
    saved.href = marked ? fragment(id) : '#';
    saved.title = saved.textContent = marked?.textContent.trim() || '';
    if (current) update(current);
  }
  select(read(post));
  window.addEventListener('storage', event => {
    if (event.key == null || event.key === key(post)) select(read(post));
  }, { signal });
  button.addEventListener('click', () => {
    if (!current) return;
    const remove = current === marked;
    const id = remove ? null : [...sections].find(([, link]) => link === current)?.[0];
    if (!remove && !id) return;
    try {
      if (remove) window.localStorage.removeItem(key(post));
      else window.localStorage.setItem(key(post), id);
    } catch {
      status.setAttribute('data-error', '');
      status.textContent = error;
      return;
    }
    select(id);
    status.textContent = remove ? clearedMessage : savedMessage;
  }, { signal });
  return update;
};
