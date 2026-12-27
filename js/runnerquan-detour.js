(() => {
  'use strict';
  const routes = JSON.parse(document.getElementById('rq-routes').textContent);
  const { pathname, search } = window.location;
  const translated = document.querySelector('.rq-language-button');
  const pathKey = item => item.href.replace(/^\/zh\//, '/');
  const isPreview = /^\/(?:zh\/)?404\.html$/.test(pathname);
  // When switching languages keep only an existing, known route. Never
  // interpolate an arbitrary missing path or pass its query or hash along.
  const requested = isPreview && new URLSearchParams(search).get('for');
  const match = isPreview ? routes.find(item => pathKey(item) === requested)
    : window.rqDetourMatch(pathname, routes);
  if (match) {
    const suggestion = document.querySelector('.rq-suggest');
    const link = suggestion.querySelector('a');
    link.href = match.href;
    link.querySelector('span').textContent = match.title;
    document.querySelector('.rq-no-route').hidden = true;
    suggestion.hidden = false;
    translated.href += '?for=' + encodeURIComponent(pathKey(match));
  }

  const button = document.querySelector('.rq-actions-lost button');
  button.hidden = false;
  button.addEventListener('click', () => document.querySelector('.rq-search-button').click());
})();
