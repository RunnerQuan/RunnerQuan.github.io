// A print is a still of our local pixel art, not a screen capture. Sample a
// private copy of the reel. Seeking it cannot disturb playback or shared URLs.
function negative(svg, signal) {
  const studio = element('div');
  studio.setAttribute('aria-hidden', 'true');
  studio.style.cssText = 'position:fixed;left:-1000px;top:0;width:480px;height:300px;visibility:hidden;pointer-events:none';
  const copy = svg.cloneNode(true);
  studio.attachShadow({mode:'closed'}).append(copy);
  document.body.append(studio);
  signal.addEventListener('abort', () => studio.remove(), {once:true});
  const animations = copy.getAnimations({subtree:true});
  for (const animation of animations) animation.pause();

  return time => {
    for (const animation of animations) animation.currentTime = time;
    // Only bake animated properties. For example a runner has both an SVG
    // translate and a CSS visibility track, and both must survive the print.
    const states = animations.map(({effect}) => {
      const computed = getComputedStyle(effect.target);
      const keys = effect.getKeyframes();
      const props = ['opacity','transform','visibility'].filter(key => keys.some(k => key in k));
      return [effect.target, props.map(key => [key, computed[key]])];
    });
    const still = copy.cloneNode(true);
    const sources = [...copy.querySelectorAll('*')];
    const targets = still.querySelectorAll('*');
    for (const [target, props] of states) {
      const node = targets[sources.indexOf(target)];
      node.style.setProperty('animation', 'none', 'important');
      for (const [name, value] of props) node.style.setProperty(name, value, 'important');
    }
    still.style.width = '1440px';
    still.style.height = '900px';
    still.setAttribute('width', 1440);
    still.setAttribute('height', 900);
    return new Blob([new XMLSerializer().serializeToString(still)], {type:'image/svg+xml'});
  };
}

const notes = {
  running: [
    t('珠江边的早晨', 'Morning by the Pearl River'),
    t(['这张卡片寄自珠江边。','天还没完全亮，','先让跑鞋醒一醒。'], ['A postcard from the Pearl River.','The city is still waking up.','My running shoes got a head start.'])
  ],
  badminton: [
    t('天黑前，再来一球', 'One more rally at dusk'),
    t(['本来只想再打一球。','后来灯亮了，','这一局还没打完。'], ['Just one more rally, I said.','Then the lights came on.','We were still playing.'])
  ],
  gym: [
    t('晚上的最后一组', 'Last set of the night'),
    t(['举起来，慢慢放下。','组间休息的这点时间，','够我寄出一张明信片了。'], ['Up, then slowly back down.','Just enough time between sets','to send you a postcard.'])
  ]
};

async function develop(blob) {
  const url = URL.createObjectURL(blob);
  const image = new Image();
  try {
    image.src = url;
    await Promise.all([image.decode(), document.fonts.ready]);
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function print(canvas, image, id, label, number, back) {
  const ctx = canvas.getContext('2d');
  const ink = '#30233b';
  const coral = '#b74026';
  const paper = '#fff2d4';
  const type = '"Share Tech Mono", "RQ Display SC", sans-serif';
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  function text(value, x, y, size, color = ink, max = 1350) {
    ctx.fillStyle = color;
    ctx.font = size + 'px ' + type;
    ctx.fillText(value, x, y, max);
  }
  function line(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }
  function stripe(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.transform(1,0,-.3,1,0,0);
    ['#f46148','#36aa9c','#eda628'].forEach((color, i) => line(i * 32, 0, 22, 55, color));
    ctx.restore();
  }

  if (!back) {
    ctx.drawImage(image, 48, 48, 1440, 900);
    stripe(70, 1006);
    text(label, 188, 1054, 62, ink, 785);
    ctx.textAlign = 'right';
    text('RUNNERQUAN  /  ' + number, 1485, 1050, 43, coral, 455);
    return;
  }

  for (let x = 30; x < 1500; x += 60) {
    line(x, 24, 35, 12, x % 120 === 30 ? coral : '#465475');
    line(x, 1080, 35, 12, x % 120 === 30 ? '#465475' : coral);
  }
  stripe(100, 130);
  text('POSTCARD', 220, 183, 74);
  text('RQ  /  ' + id.toUpperCase() + '   ' + number, 80, 272, 42, coral);
  line(932, 130, 3, 848, '#ba9b79');
  notes[id][1].forEach((row, i) => text(row, 81, 440 + 108 * i, 58, ink, 802));
  text('— RunnerQuan', 418, 877, 60, coral);
  // Perforated stamp from the same frame and a circular postmark.
  ctx.setLineDash([12, 10]);
  ctx.strokeStyle = '#9a7855';
  ctx.lineWidth = 5;
  ctx.strokeRect(1150, 104, 308, 220);
  ctx.drawImage(image, 1170, 124, 268, 168);
  ctx.setLineDash([]);
  ctx.save();
  ctx.translate(1154, 288);
  ctx.rotate(-.24);
  ctx.strokeStyle = '#713726c4';
  for (const r of [132, 116]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  text('RQ', -41, -12, 72, '#713726');
  text(number, -48, 58, 58, '#713726');
  ctx.restore();
  text(t('致', 'TO'), 1008, 575, 43, coral);
  text(t('路过这里的你', 'A passing visitor'), 1008, 690, 56, ink, 440);
  for (const y of [727, 835, 943]) line(1008, y, 450, 3, '#ba9b79');
}

function mount({body, title, modal, frame, signal}) {
  const [panel, svg, captured, instant] = frame;
  const {frames, duration, continuous} = JSON.parse(panel.dataset.reel);
  const id = panel.id;
  const label = notes[id][0];
  title.textContent = t('运动明信片', 'Postcards in motion');
  modal.className = 'rq-postcard';
  const expose = negative(svg, signal);
  let index = captured, back = false, generation = 0, url, prints;
  body.innerHTML = '<div class="rq-card-space"><button type="button" class="rq-print rq-swipe"></button></div>' +
    '<div class="rq-frame-pick"><button type="button" class="rq-arrow">←</button>' +
    '<output aria-live="polite"></output><button type="button" class="rq-arrow">→</button></div>' +
    '<div class="rq-actions-row"><button type="button" class="rq-press"></button><a class="rq-press rq-primary"></a></div>';
  const card = find(body, '.rq-print');
  const flip = find(body, '.rq-press');
  const link = find(body, 'a');
  const prev = find(body, '.rq-arrow');
  const next = find(body, '.rq-arrow:last-child');
  prev.setAttribute('aria-label', t('上一帧', 'Previous frame'));
  next.setAttribute('aria-label', t('下一帧', 'Next frame'));
  const side = () => back ? t('背面','back') : t('正面','front');
  const revoke = () => { if (url) URL.revokeObjectURL(url); };
  signal.addEventListener('abort', revoke, {once:true});

  async function redraw(newFrame = true) {
    const token = ++generation;
    const number = '#' + two(index + 1);
    const stamp = index === captured ? instant : (index + (continuous ? 0 : .5)) * duration / frames;
    const alt = back ? notes[id][1].join(' ') : find(panel, 'img').alt;
    const pending = () => signal.aborted || generation !== token;
    link.removeAttribute('href');
    link.setAttribute('aria-disabled', 'true');
    link.textContent = t('冲印中…', 'Printing…');
    flip.textContent = back ? t('翻回正面', 'Show front') : t('翻到背面', 'Read the back');
    card.setAttribute('aria-label', label + ' · ' + alt + ' · ' + flip.textContent);
    find(body, 'output').textContent = t('第 ' + (index + 1) + ' 帧 / 共 ' + frames + ' 帧', 'Frame ' + two(index + 1) + ' of ' + frames);
    try {
      if (newFrame || !prints) {
        prints = null;
        const image = await develop(expose(stamp));
        if (pending()) return;
        prints = [false, true].map(reverse => {
          const canvas = element('canvas');
          canvas.width = 1536;
          canvas.height = 1116;
          print(canvas, image, id, label, number, reverse);
          return canvas;
        });
        card.replaceChildren(...prints);
      }
      card.dataset.back = String(back);
      const blob = await new Promise(resolve => prints[Number(back)].toBlob(resolve));
      if (pending()) return;
      if (!blob) throw new Error('Cannot encode postcard');
      revoke();
      url = URL.createObjectURL(blob);
      link.download = 'RunnerQuan-' + id + '-' + two(index + 1) + '-' + (back ? 'back' : 'front') + '.png';
      link.href = url;
      link.removeAttribute('aria-disabled');
      link.textContent = t('保存' + side() + ' PNG ↓', 'Save ' + side() + ' PNG ↓');
    } catch {
      if (!pending()) link.textContent = t('冲印失败，试试另一帧', 'Print failed. Try another frame.');
    }
  }

  const step = direction => {
    index = wrap(index + direction, frames);
    redraw();
  };
  prev.onclick = () => step(-1);
  next.onclick = () => step(1);
  card.onclick = flip.onclick = () => {
    back = !back;
    redraw(false);
  };
  tilt(find(body, '.rq-card-space'), signal);
  stepOnSwipe(card, step);
  arrows(modal, step);
  redraw();
}
