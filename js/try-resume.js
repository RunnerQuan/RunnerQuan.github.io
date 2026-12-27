(function () {
  'use strict';
  const sample = document.querySelector('.rq-try-resume');
  if (!sample) return;
  const options = sample.querySelector('fieldset');
  const edit = sample.querySelector('ins');
  function sync() {
    edit.textContent = options.querySelector(':checked').value;
  }
  options.addEventListener('change', sync);
  sync();
  options.hidden = false;
})();
