// Loaded by the homepage only on the first visit to the river map.
(() => {
  const dialog = document.getElementById('rq-trip');
  const map = dialog.querySelector('.rq-trip-map');
  const ctx = map.querySelector('canvas').getContext('2d');
  const guide = dialog.querySelector('.rq-trip-nav span');
  const stops = Array.from(dialog.querySelectorAll('.rq-trip-stop'));
  const hint = dialog.querySelector('#rq-trip-hint span');
  const finishLink = dialog.querySelector('#rq-trip-hint a');
  const visited = new Set(stops.filter(stop => history.state?.rqVisited?.includes(stop.pathname)));
  const actor = map.querySelector('.rq-trip-athlete');
  const stride = document.querySelector('.rq-jump .rq-stride').cloneNode(true);
  // Reference the existing body parts. Never duplicate IDs in the document.
  stride.querySelector('defs').remove();
  actor.append(stride);
  const step = lap / stops.length;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduced.matches || document.querySelector('.rq-freeze').getAttribute('aria-pressed') === 'true';
  const count = n => String(n).padStart(2, '0');
  let current = 0, angle = 0, runner = 0, frame = 0, drag, light;
  const pins = stops.map((stop, i) => {
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.textContent = count(i + 1);
    pin.setAttribute('aria-label', pin.textContent + ' · ' + stop.querySelector('strong').textContent);
    pin.onclick = () => visit(i);
    map.querySelector('.rq-trip-pins').append(pin);
    return pin;
  });

  function position(node, [x,y]) {
    node.style.left = 'clamp(23px,' + x / 4 + '%,100% - 23px)';
    node.style.top = y / 2.9 + '%';
  }
  function paint() {
    if (ctx) paintCity(ctx, angle, light, stops.length, current);
    pins.forEach((pin, i) => {
      const theta = angle + step * i;
      // Keep the controls off the running lane. For larger catalogs,
      // show the nearby mileposts and leave every stop reachable by arrows.
      pin.hidden = stops.length > 8 && Math.cos(theta) < Math.cos(3.3 * step) && i !== current;
      // Raise the far station above the tower's antenna on all screen sizes.
      position(pin, [200 + 184 * Math.sin(theta), 143 + 113 * Math.cos(theta)]);
    });
    position(actor, riverPoint(angle + runner));
  }
  function stopFrame() {
    cancelAnimationFrame(frame);
    frame = 0;
    actor.classList.remove('moving');
  }
  function visit(index, instant = false) {
    stopFrame();
    current = (index % stops.length + stops.length) % stops.length;
    visited.add(stops[current]);
    hint.hidden = visited.size === stops.length;
    finishLink.hidden = !hint.hidden;
    stops.forEach((stop, i) => {
      stop.hidden = current !== i;
      if (visited.has(stop)) pins[i].setAttribute('data-visited', '');
      pins[i].tabIndex = current === i ? 0 : -1;
      pins[i].setAttribute('aria-pressed', String(i === current));
    });
    guide.textContent = count(current + 1) + ' / ' + count(stops.length);
    guide.setAttribute('aria-label', guide.textContent + ' · ' + stops[current].querySelector('strong').textContent);
    const shortest = delta => Math.atan2(Math.sin(delta), Math.cos(delta));
    const start = angle, turn = shortest(-step * current - start);
    const from = runner, run = shortest(step * current - from);
    function finish() {
      stopFrame();
      runner = current * step;
      angle = -runner;
      paint();
    }
    if (instant || still() || Math.abs(run) + Math.abs(turn) < .001) return finish();
    // The runner sets off slightly before the camera catches up to the new stop.
    if (Math.abs(run) > .01) {
      actor.classList.add('moving');
      actor.style.setProperty('--direction', run < 0 ? -1 : 1);
    }
    const began = performance.now(), duration = 310 + 210 * Math.max(Math.abs(turn), Math.abs(run));
    const tick = time => {
      const p = Math.max(0, (time - began) / duration);
      if (p >= 1 || still()) return finish();
      const ease = p * p * (3 - 2 * p);
      angle = start + turn * ease;
      runner = from + run * (ease + .12 * Math.sin(p * Math.PI));
      paint();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
  dialog.querySelectorAll('[data-shift]').forEach(button => {
    button.onclick = () => visit(current + Number(button.dataset.shift));
  });
  dialog.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || drag) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    visit(current + (event.key === 'ArrowLeft' ? -1 : 1));
    if (pins.includes(event.target)) pins[current].focus({ preventScroll:true });
    if (stops.includes(event.target)) stops[current].focus({ preventScroll:true });
  });
  map.onpointerdown = event => {
    if (event.button || !event.isPrimary || event.target.closest('button')) return;
    stopFrame();
    drag = { id:event.pointerId, x:event.clientX, angle, width:map.clientWidth };
    map.setPointerCapture(event.pointerId);
  };
  map.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    angle = drag.angle + (event.clientX - drag.x) * Math.PI / drag.width;
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; paint(); });
  };
  map.onlostpointercapture = event => {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    if (dialog.open) visit(Math.round(-angle / step));
  };
  map.onpointercancel = event => {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    visit(current, true);
  };
  // Save only the originating history entry. Back from a demo can then
  // restore this exact station, even when the page was evicted from cache.
  [...stops, finishLink].forEach(link => {
    link.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      history.replaceState({ ...history.state, rqRun:stops[current].pathname,
        rqVisited:Array.from(visited, stop => stop.pathname) }, '');
    };
  });
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
  dialog.onclose = () => {
    drag = null;
    stopFrame();
    if (history.state?.rqRun) {
      const { rqRun, rqVisited, ...state } = history.state;
      history.replaceState(state, '');
    }
  };
  window.rqRiverRun = () => {
    light = document.documentElement.dataset.rqTheme === 'light';
    if (history.state?.rqRun) {
      current = Math.max(0, stops.findIndex(stop => stop.pathname === history.state.rqRun));
      document.querySelector('.rq-trip-open').focus({ preventScroll:true });
    }
    visit(current, true);
    dialog.showModal();
    dialog.scrollTop = 0;
  };
})();
