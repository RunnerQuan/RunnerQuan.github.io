(function () {
  'use strict';
  const scene = document.querySelector('.rq-try-pose');
  if (!scene) return;
  const zh = document.documentElement.lang.startsWith('zh');
  const slider = scene.querySelector('input');
  const level = scene.querySelector('button');
  const readout = scene.querySelector('output');
  const sleeve = scene.querySelector('[data-pose-sleeve]');
  const marker = scene.querySelector('[data-pose-level]');
  const lines = scene.querySelectorAll('[data-pose-link]');

  function redraw() {
    const rise = Number(slider.value);
    const delta = Math.abs(rise);
    const label = zh
      ? rise ? '图右' + (rise > 0 ? '高 ' : '低 ') + delta + ' px' : '两肩等高 · 0 px'
      : rise ? 'Right side ' + delta + ' px ' + (rise > 0 ? 'higher' : 'lower') : 'Level · 0 px';
    // Keep the centre seam (x=210) fixed. Only the shoulder at x=302 moves.
    const slope = -rise / (302 - 210);
    sleeve.setAttribute('transform', 'matrix(1 ' + slope + ' 0 1 0 ' + (-210 * slope) + ')');
    marker.setAttribute('transform', 'translate(0 ' + -rise + ')');
    lines.forEach(line => line.setAttribute('d', 'M118 158L302 ' + (158 - rise)));
    readout.textContent = label;
    slider.setAttribute('aria-valuetext', label);
  }
  slider.addEventListener('input', redraw);
  level.addEventListener('click', () => {
    slider.value = '0';
    slider.dispatchEvent(new Event('input', { bubbles:true }));
  });
  level.hidden = slider.hidden = false;
  redraw();
})();
