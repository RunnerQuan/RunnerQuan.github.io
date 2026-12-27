(function () {
  'use strict';
  const sample = document.querySelector('.rq-try-gym');
  if (!sample) return;
  const controls = sample.querySelector('fieldset');
  const grips = sample.querySelectorAll('[data-grip]');
  const clips = sample.querySelectorAll('.gym-clips a');
  const description = sample.querySelector('[role="status"]');
  function selectGrip() {
    const option = controls.querySelector(':checked');
    const selected = Number(option.value);
    grips.forEach((grip, i) => grip.toggleAttribute('hidden', i !== selected));
    clips.forEach((clip, i) => { clip.hidden = i !== selected; });
    controls.style.setProperty('--played', option.nextElementSibling.style.left);
    description.textContent = option.dataset.note;
  }
  controls.addEventListener('change', selectGrip);
  selectGrip();
  sample.querySelector('.gym-player').hidden = false;
})();
