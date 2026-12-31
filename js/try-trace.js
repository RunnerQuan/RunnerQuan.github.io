(function () {
  'use strict';
  const sample = document.querySelector('.rq-try-trace');
  if (!sample) return;
  const options = sample.querySelector('fieldset');
  const rows = sample.querySelectorAll('li');
  const status = sample.querySelector('[role="status"]');

  function sync() {
    const { line, note } = options.querySelector(':checked').dataset;
    let quote = '';
    for (const row of rows) {
      if (row.dataset.line === line) {
        row.setAttribute('aria-current', 'true');
        quote = ' ' + row.querySelector('span').textContent;
      } else {
        row.removeAttribute('aria-current');
      }
    }
    status.firstElementChild.textContent = note;
    // Announce the original sentence without moving focus out of the radio group.
    status.lastElementChild.textContent = quote;
  }

  options.addEventListener('change', sync);
  sync();
  options.hidden = false;
})();
