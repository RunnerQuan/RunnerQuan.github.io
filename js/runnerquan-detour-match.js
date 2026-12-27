(function (root) {
  'use strict';

  const key = text => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

  // Accept only a local pathname. Never turn a visitor's URL into a link.
  function slug(path) {
    if (typeof path !== 'string' || path.length > 512 || /%2f/i.test(path)) return '';
    try { path = decodeURIComponent(path); } catch { return ''; }
    path = path.replace(/\/(?:index\.html?)?$/i, '').replace(/\.html?$/i, '');
    if (!/^(?:\/[\p{L}\p{N}_ -]+)+$/u.test(path)) return '';
    return key(path.slice(path.lastIndexOf('/') + 1));
  }

  // Allow one insertion, substitution, deletion or adjacent transposition.
  function near(a, b) {
    if (a.length > b.length) [a, b] = [b, a];
    if (a.length < 5 || b.length - a.length > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    if (a.length !== b.length) return a.slice(i) === b.slice(i + 1);
    return a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }

  function match(pathname, items) {
    const term = slug(pathname);
    if (!Array.isArray(items) || !/\p{L}/u.test(term) ||
        (term.length < 4 && !/^\p{Script=Han}{2,}$/u.test(term))) return null;
    let best = null, score = 0;
    for (const item of items) {
      if (!['project', 'post', 'page'].includes(item?.kind) ||
          typeof item.href !== 'string' || typeof item.title !== 'string') continue;
      const id = slug(item.href.replace('/#', '/'));
      if (!id && item.href !== '/') continue;
      const title = key(item.title);
      const rank = term === id || term === title ? 2 : near(term, id) || near(term, title) ? 1 : 0;
      if (rank > score) {
        best = item;
        score = rank;
      } else if (rank === score) best = null;
    }
    return best;
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = match;
  else root.rqDetourMatch = match;
})(globalThis);
