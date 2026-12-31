// Only restore headings still present in the rendered, localized article.
(function (win, doc) {
  'use strict';
  if (win.rqResume) return;

  const home = doc.body?.classList?.contains('rq-home-page');
  win.rqResume = function (signal) {
    const entries = doc.querySelectorAll(home ? '.rq-blog-row[data-post]' : '.rq-entry[data-post]');
    if (!entries.length) return;
    function restore(event) {
      for (const entry of entries) {
        const { post, chapters } = entry.dataset;
        const key = 'rq-bookmark:' + post;
        if (event?.key != null && event.key !== key) continue;
        const resume = entry.querySelector('.rq-resume');
        if (!resume) continue;
        let id, label;
        try {
          id = win.localStorage.getItem(key);
          if (id) label = new Map(JSON.parse(chapters)).get(id);
        } catch { /* Storage unavailable or chapter index out of date. */ }
        resume.hidden = !label;
        resume.querySelector('b').textContent = label || '';
        entry.href = post + (label ? '#' + encodeURIComponent(id) : '');
      }
    }
    restore();
    win.addEventListener('storage', restore, { signal });
    // The reader handles page restoration itself on archive pages.
    if (home) win.addEventListener('pageshow', event => {
      if (event.persisted) restore();
    }, { signal });
  };
  if (home) win.rqResume();
})(window, document);
