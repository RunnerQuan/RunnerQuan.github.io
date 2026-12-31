// Each turn maps to a real, shareable state in the corresponding case study.
// Data for the workout clips and template files is bundled from those examples.
const ink = '#11172f';
const ivory = '#fff0c6';
function pixels(view, art) {
  return '<svg viewBox="0 0 ' + view + '" aria-hidden="true" fill="currentColor" shape-rendering="crispEdges">' + art + '</svg>';
}

function shoulder(rise) {
  const y = 65 - rise / 2;
  return pixels('152 96',
    '<path d="M8 20V7h16m104 0h16v13M8 76v13h16m104 0h16V76" stroke="currentColor" stroke-width="3" fill="none"/>' +
    '<path d="M28 96V77h4v-8h8v-7h15v-5h20V96z"/>' +
    '<g transform="translate(77 60) skewY(' + (-rise * .8) + ') translate(-77 -60)"><path d="M75 116V57h21v5h15v7h8v8h4v39z"/><path fill="#aa3955" d="M104 77h4v36h-4z"/></g>' +
    '<path fill="#ffe5c2" d="M54 57h44v6H54zM59 63h34v4H59z"/>' +
    '<path fill="#e99168" d="M66 41h20v20h-5v3H70v-3h-4z"/>' +
    '<path fill="#ffca91" d="M54 25h44v16h-5v8h-6v5H65v-5h-6v-8h-5z"/>' +
    '<path fill="' + ivory + '" d="M54 32V17h6v-6h10V7h16v4h8v6h5v15h-5V20H59v12z"/>' +
    '<path fill="' + ink + '" d="M59 34V18h5v-5h22v4h7v17h-4v-9h-6v-5h-4v5H65v9zM66 33h4v6h-4zM82 33h4v6h-4z"/>' +
    '<path d="M4 65h144" stroke="#fff5d8" stroke-width="2" stroke-dasharray="5 4"/>' +
    '<path d="M40 65L112 ' + y + '" stroke="' + ink + '" stroke-width="5"/>' +
    '<path d="M40 65L112 ' + y + '" stroke="' + ivory + '" stroke-width="2"/>' +
    [40,112].map((x,i) => '<g transform="translate(' + x + ' ' + (i ? y : 65) + ')">' +
      '<rect x="-6" y="-6" width="12" height="12" fill="' + ink + '" stroke="#fff" stroke-width="2"/>' +
      '<path d="M-3-3h6v6h-6z" fill="' + (rise ? '#ff9671' : '#7af5b1') + '"/></g>').join(''));
}

function callPath(i) {
  const pc = (x,y,on) => '<g transform="translate(' + x + ' ' + y + ')">' +
    '<path d="M2 2h28v20H2zM12 21h8v5h6v3H6v-3h6z" fill="' + (on ? ivory : '#909dbc') + '"/>' +
    '<path fill="' + ink + '" d="M5 5h22v14H5z"/>' +
    '<path fill="' + (on ? '#76ebbd' : '#9ca9d7') + '" d="M8 8h9v3H8zm0 5h15v3H8z"/></g>';
  const d = ['M29 60V25H62','M62 25H29V60','M42 71H111'][i];
  return pixels('152 96','<path d="M29 60V25H62M42 71H111" fill="none" stroke="#787e9c" stroke-width="2" stroke-dasharray="4 4"/>' +
    '<path class="rq-packets" d="' + d + '" fill="none" stroke="currentColor" stroke-width="5" stroke-dasharray="5 6"/>' +
    pc(11,57,i === 1) + pc(59,10,i === 0) + pc(109,57,i === 2) +
    '<path fill="#fff0ce" d="' + ['M51 16v18l10-9z','M20 46h18l-9 10z','M98 62v18l10-9z'][i] + '"/>');
}

function documentArt(row, valid) {
  const y = 21 + row * 16;
  return pixels('152 96', '<path fill="#a59096" d="M33 11h75v81H33z"/>' +
    '<path fill="#fff0c9" d="M28 5h58v6h10v9h7v66H28z"/><path fill="#de985c" d="M85 5v17h18v-6H92V5z"/>' +
    '<path fill="' + ink + '" d="M39 18h29v6H39zM39 35h48v4H39zm0 16h38v4H39zm0 16h39v4H39z"/>' +
    '<rect x="35" y="' + (y - 6) + '" width="62" height="12" fill="currentColor" opacity=".7"/>' +
    '<g transform="translate(98 ' + (y - 5) + ')"><path fill="' + ink + '" d="M0-12h24v6h5v22h-5v5H0v-5h-5V-6h5z"/>' +
    '<path d="' + (valid ? 'M1 2h5v5h5V2h5v-6h7V3h-5v5h-5v6H7V9H1z' : 'M8-5h9V6H8zm0 15h9v6H8z') + '"/></g>');
}

const demos = {
  pose: {
    action:t('调肩线', 'Adjust tilt'),
    states:[-16,-8,0,8,16].map(n => [String(n), n === 0 ? t('两肩等高 · 0 px','Level · 0 px') :
      t('图右' + (n > 0 ? '高 ' : '低 ') + Math.abs(n) + ' px', 'Right side ' + Math.abs(n) + ' px ' + (n > 0 ? 'higher' : 'lower'))]),
    art:i => shoulder(Number(demos.pose.states[i][0]))
  },
  gym: {
    action:t('换握法', 'Switch grip'),
    states:cartridgeData.clips.map(clip => [clip.id, clip[zh ? 'zh' : 'en'] + ' · ' + clip.time]),
    art:() => cartridgeData.grips
  },
  resume: {
    action:t('换主题', 'Pick topic'),
    states:[
      ['unknown',t('问卷和访谈，研究了什么？','What were the surveys about?')],
      ['returns',t('调查网购退货体验','Survey on online returns')],
      ['commutes',t('调查日常通勤习惯','Survey on commuting habits')]
    ],
    art:i => documentArt(i + 1, i !== 0)
  },
  rpc: {
    action:t('走一步', 'Next step'),
    states:[
      ['lookup',t('向注册中心查地址','Look up the service')],
      ['address',t('拿到服务端地址','Get the server address')],
      ['call',t('直连服务端 · 2 + 3 = 5','Call server · 2 + 3 = 5')]
    ],
    art:callPath
  },
  trace: {
    action:t('查技能', 'Check skill'),
    states:[
      ['typescript',t('TypeScript · 第 1 行','TypeScript · Line 1')],
      ['sql',t('SQL · 第 3 行','SQL · Line 3')],
      ['docker',t('简历未提及 Docker','Docker not mentioned')]
    ],
    art:i => documentArt([1,3,2][i], i !== 2)
  },
  kit: {
    action:t('换文件', 'Next file'),
    states:cartridgeData.files.map(f => [f.id, f.path]),
    art:i => pixels('50 40', cartridgeData.files[i].art)
  }
};

function mount({body, title, modal, signal}) {
  const projects = [...document.querySelectorAll('.rq-collection a[data-cart]')];
  const positions = projects.map(() => 0);
  const colors = ['#ff8767','#75e0ce','#ffce5e'];
  let current = 0;
  const name = item => find(item, 'strong').textContent;
  title.textContent = t('项目掌机', 'Project arcade');
  modal.className = 'rq-handheld';
  body.innerHTML =
    '<div class="rq-machine">' +
      '<div class="rq-slot" aria-hidden="true"><div></div></div>' +
      '<div class="rq-console">' +
        '<div class="rq-pad"><div class="rq-rocker"><button type="button">◀</button><button type="button">▶</button></div>' +
          '<span>' + t('换卡带', 'Swap cart') + '</span></div>' +
        '<div class="rq-bezel"><div class="rq-lcd rq-swipe" aria-live="polite" aria-atomic="true">' +
          '<div class="rq-cart-title"></div><div class="rq-game-art" aria-hidden="true"></div>' +
          '<output></output><div class="rq-meter" aria-hidden="true"></div>' +
        '</div><div class="rq-model" aria-hidden="true">RQ • POCKET</div></div>' +
        '<div class="rq-keys"><div><button type="button">B</button><button type="button">A</button></div><span></span></div>' +
      '</div>' +
    '</div>' +
    '<div class="rq-game-guide"><span></span><a></a></div>' +
    '<div class="rq-cartridges" role="group"></div>';
  const machine = find(body, '.rq-machine');
  const rack = find(body, '.rq-cartridges');
  const screen = find(body, '.rq-lcd');
  const picture = find(screen, '.rq-game-art');
  const guide = find(body, '.rq-game-guide span');
  const link = find(body, 'a');
  const [prev, next, b, a] = body.querySelectorAll('button');
  prev.setAttribute('aria-label', t('上一张卡带', 'Previous cartridge'));
  next.setAttribute('aria-label', t('下一张卡带', 'Next cartridge'));
  rack.setAttribute('aria-label', t('项目卡带', 'Project cartridges'));
  b.setAttribute('aria-label', t('B 上一步', 'B Go back one step'));
  const carts = projects.map((item, i) => {
    const cart = element('button', 'rq-cart');
    cart.type = 'button';
    cart.title = name(item);
    cart.setAttribute('aria-label', name(item));
    cart.style.setProperty('--print', colors[i % colors.length]);
    const sticker = element('div', 'rq-sticker');
    sticker.append(element('span', '', two(i + 1)), find(item, 'svg').cloneNode(true));
    cart.append(sticker, element('div', 'rq-cart-label', name(item)));
    cart.onclick = () => select(i);
    rack.append(cart);
    return cart;
  });

  function render(swap) {
    const item = projects[current];
    const demo = demos[item.dataset.cart];
    const pos = positions[current];
    const state = demo?.states[pos];
    const action = demo ? demo.action : t('项目详情','Case study');
    const url = new URL(item.dataset.try, document.baseURI);
    if (state) url.searchParams.set('demo', state[0]);
    link.href = url.href;
    link.textContent = (demo ? t('打开完整示例', 'Open full demo') : action) + ' ↗';
    find(body, '.rq-keys span').textContent = action;
    a.setAttribute('aria-label', 'A ' + action);
    b.disabled = !demo;
    guide.textContent = demo ? t('A 下一步 · B 上一步', 'A next · B back') : name(item);
    find(screen, '.rq-cart-title').textContent = name(item);
    if (demo) {
      picture.innerHTML = demo.art(pos);
      picture.querySelectorAll('[data-grip]').forEach((g, i) => {
        g.style.display = pos === i ? 'inline' : 'none';
      });
    } else {
      // New projects get a working cartridge even without a custom demo.
      picture.replaceChildren(find(item, 'svg').cloneNode(true));
    }
    find(screen, 'output').textContent = state ? state[1] : find(item, 'em').textContent;
    const meter = find(screen, '.rq-meter');
    meter.replaceChildren(...(demo?.states || []).map((_,i) => element('i', i === pos ? 'is-lit' : '')));
    if (swap) {
      const slot = find(body, '.rq-slot div');
      slot.textContent = 'RQ  /  ' + two(current + 1);
      machine.style.setProperty('--print', colors[current % colors.length]);
      carts.forEach((cart, i) => cart.setAttribute('aria-pressed', String(i === current)));
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        slot.animate([{transform:'translateY(-9px)'},{transform:'translateY(3px)'},{transform:'none'}], {duration:290});
        screen.animate([{opacity:.35,transform:'scaleY(.1)'},{opacity:1,transform:'scaleY(1)'}], {duration:230});
      }
    }
  }
  function select(index) {
    const fromRack = carts.includes(document.activeElement);
    current = wrap(index, carts.length);
    render(true);
    if (fromRack) carts[current].focus({preventScroll:true});
  }
  function play(direction) {
    const demo = demos[projects[current].dataset.cart];
    if (!demo) {
      if (direction > 0) link.click();
      return;
    }
    positions[current] = wrap(positions[current] + direction, demo.states.length);
    render(false);
  }
  const step = dir => select(current + dir);
  next.onclick = () => step(1);
  prev.onclick = () => step(-1);
  a.onclick = () => play(1);
  b.onclick = () => play(-1);
  arrows(modal, step);
  stepOnSwipe(screen, step);
  tilt(screen, signal);
  modal.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat || e.defaultPrevented) return;
    if (/^[ab]$/i.test(e.key)) {
      e.preventDefault();
      play(e.key.toLowerCase() === 'a' ? 1 : -1);
    }
  });
  render(true);
}
