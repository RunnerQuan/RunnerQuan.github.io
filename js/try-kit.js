(() => {
  const kit = document.querySelector('.rq-try-kit');
  if (!kit) return;
  const controls = kit.querySelector('fieldset');
  const panels = kit.querySelectorAll('.rq-kit-file');
  function showFile() {
    const index = Number(controls.querySelector(':checked').value);
    // Reserve the height of the longest file, but expose only the active
    // source link to keyboard and assistive technology.
    panels.forEach((panel, i) => panel.toggleAttribute('inert', i !== index));
  }
  controls.addEventListener('change', showFile);
  showFile();
  controls.hidden = false;
})();
