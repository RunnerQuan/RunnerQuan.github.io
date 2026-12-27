'use strict';

(() => {
  const state = window.__RQ_TACTICAL_V8__ || {
    bound: false,
    frame: 0,
    modules: [],
    clockTimer: 0
  };

  window.__RQ_TACTICAL_V8__ = state;

  const zh = document.documentElement.lang === 'zh-CN';
  const moduleNames = zh
    ? { home: '首页', projects: '项目', blog: '博客', about: '关于我', footer: '联系我' }
    : { home: 'HOME', projects: 'PROJECTS', blog: 'TRANSMISSION', about: 'OPERATOR', footer: 'CONTACT' };
  const ready = zh ? '系统就绪' : 'SYSTEM / READY';
  const routeNames = { archives: '归档', about: '关于我', projects: '项目', tags: '标签', categories: '分类' };

  function makeElement(tag, className, attributes = {}) {
    const element = document.createElement(tag);
    element.className = className;

    Object.entries(attributes).forEach(([name, value]) => {
      element.setAttribute(name, value);
    });

    return element;
  }

  function ensureSystemChrome() {
    if (!document.querySelector('.rq-system-grid')) {
      document.body.append(makeElement('div', 'rq-system-grid', { 'aria-hidden': 'true' }));
    }

    let hud = document.querySelector('.rq-tactical-hud');
    if (!hud) {
      hud = makeElement('aside', 'rq-tactical-hud', { 'aria-hidden': 'true' });
      hud.innerHTML = `
        <div class="rq-hud-status">
          <i></i>
          <b>${zh ? '系统' : 'SYS'}</b>
          <em data-rq-hud-module>${zh ? '在线' : 'ONLINE'}</em>
        </div>
        <div class="rq-hud-track"></div>
        <div class="rq-hud-data">
          <span><b>${zh ? '路径' : 'ROUTE'}</b><em data-rq-hud-route>/</em></span>
          <span><b>${zh ? '视口' : 'VIEW'}</b><em data-rq-hud-view>0000×0000</em></span>
          <span><b>UTC</b><em data-rq-hud-clock>00:00:00</em></span>
          <span><b>${zh ? '进度' : 'POS'}</b><em data-rq-hud-scroll>000%</em></span>
        </div>`;
      document.body.append(hud);
    }

    // The shared runtime owns the immediate pointer reticle.
  }

  function addCorners(panel) {
    if (panel.querySelector(':scope > .rq-panel-corners')) return;

    const corners = makeElement('span', 'rq-panel-corners', { 'aria-hidden': 'true' });
    corners.innerHTML = '<i></i><i></i><i></i><i></i>';
    panel.append(corners);
  }

  function addPanelCode(panel, label) {
    let code = panel.querySelector(':scope > .rq-panel-code');
    if (!code) {
      code = makeElement('span', 'rq-panel-code', { 'aria-hidden': 'true' });
      panel.append(code);
    }
    code.textContent = label;
  }

  function decoratePanel(panel, label, { showCode = true } = {}) {
    if (!panel) return;
    panel.classList.add('rq-tactical-panel');
    panel.dataset.rqModule = label;
    addCorners(panel);
    if (showCode) addPanelCode(panel, label);
  }

  function decorateHomepagePanels() {
    document.querySelectorAll('[data-orbit-section]').forEach((panel, index) => {
      const key = panel.dataset.orbitSection || `module-${index}`;
      const label = panel.dataset.studyName || moduleNames[key] || key;
      decoratePanel(panel, `${label} / ${String(index).padStart(2, '0')}`, { showCode: false });
    });
  }

  function decorateInnerPages() {
    const innerHero = document.querySelector('.rq-inner-hero');
    if (innerHero) {
      let label = zh ? '系统 / 页面' : 'SYSTEM / PAGE';
      if (document.body.classList.contains('rq-blog-page')) label = zh ? '博客 / 索引' : 'TRANSMISSION / INDEX';
      if (document.body.classList.contains('rq-about-page')) label = zh ? '关于 / 个人简介' : 'OPERATOR / PROFILE';
      decoratePanel(innerHero, label);
    }

    const projectsHero = document.querySelector('.rq-projects-hero');
    if (projectsHero) decoratePanel(projectsHero, zh ? '项目档案 / 00' : 'PROJECT ARCHIVE / 00');

    document.querySelectorAll('.rq-project-showcase').forEach((project, index) => {
      const label = `${zh ? '案例' : 'CASEFILE'} / ${String(index + 1).padStart(2, '0')}`;
      decoratePanel(project, label);

      const shot = project.querySelector('.rq-project-shot');
      if (shot && !shot.querySelector('.rq-media-scan')) {
        shot.append(makeElement('span', 'rq-media-scan', { 'aria-hidden': 'true' }));
      }
    });

    const archive = document.querySelector('.archives-timeline');
    if (archive) decoratePanel(archive, zh ? '博客 / 文章' : 'TRANSMISSION / LOG');

    document.querySelectorAll('.rq-about-grid section, .rq-about-panel').forEach((panel, index) => {
      decoratePanel(panel, `${zh ? '个人档案' : 'OPERATOR MODULE'} / ${String(index + 1).padStart(2, '0')}`);
    });
  }

  function decorateTilesAndLogs() {
    document.querySelectorAll('.rq-project-card').forEach((card) => {
      card.classList.add('rq-tactical-tile');
      if (!card.querySelector(':scope > .rq-tile-scan')) {
        card.append(makeElement('span', 'rq-tile-scan', { 'aria-hidden': 'true' }));
      }
    });

    document.querySelectorAll('.post-item').forEach((item, index) => {
      if (item.querySelector(':scope > .rq-log-code')) return;
      const code = makeElement('span', 'rq-log-code', { 'aria-hidden': 'true' });
      code.textContent = `TX-${String(index + 1).padStart(2, '0')}`;
      item.append(code);
    });
  }

  function routeLabel() {
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    if (path === '/' || path === '/zh') return zh ? '首页' : 'HOME//ROOT';
    return path
      .replace(/^\/(?:zh\/)?/, '')
      .split('/')
      .filter(Boolean)
      .map(segment => zh && Object.hasOwn(routeNames, segment) ? routeNames[segment] : segment)
      .join('//')
      .toUpperCase();
  }

  function collectModules() {
    state.modules = [...document.querySelectorAll('[data-rq-module]')];
  }

  function currentModule() {
    if (!state.modules.length) return ready;

    const probe = window.innerHeight * 0.52;
    const candidates = state.modules.filter((module) => {
      const rect = module.getBoundingClientRect();
      return rect.top <= probe && rect.bottom >= probe;
    });

    if (!candidates.length) {
      return state.modules[0].dataset.rqModule || ready;
    }

    candidates.sort((a, b) => {
      const aRect = a.getBoundingClientRect();
      const bRect = b.getBoundingClientRect();
      return aRect.height - bRect.height;
    });

    return candidates[0].dataset.rqModule || ready;
  }

  function updateTelemetry() {
    state.frame = 0;

    const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const percent = Math.max(0, Math.min(100, (window.scrollY / scrollable) * 100));
    const percentText = `${String(Math.round(percent)).padStart(3, '0')}%`;
    const viewportText = `${window.innerWidth}×${window.innerHeight}`;
    const activeLabel = currentModule();

    document.querySelector('.rq-hud-track')?.style.setProperty('--rq-scroll', `${percent.toFixed(2)}%`);

    const activePanel = state.modules.find((panel) => panel.dataset.rqModule === activeLabel);
    if (activePanel !== state.activePanel) {
      state.activePanel?.classList.remove('is-rq-current');
      activePanel?.classList.add('is-rq-current');
      state.activePanel = activePanel;
    }

    const moduleNode = document.querySelector('[data-rq-hud-module]');
    const viewNode = document.querySelector('[data-rq-hud-view]');
    const scrollNode = document.querySelector('[data-rq-hud-scroll]');
    const setText = (node, text) => { if (node && node.textContent !== text) node.textContent = text; };
    setText(moduleNode, activeLabel);
    setText(viewNode, viewportText);
    setText(scrollNode, percentText);
  }

  function queueTelemetry() {
    if (state.frame || document.hidden) return;
    state.frame = window.requestAnimationFrame(updateTelemetry);
  }

  function updateClock() {
    const clock = document.querySelector('[data-rq-hud-clock]');
    if (clock) clock.textContent = new Date().toISOString().slice(11, 19);
  }

  function handleCrossShellNavigation(event) {
    if (
      !window.pjax ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) return;

    const link = event.target instanceof Element
      ? event.target.closest('a[href]')
      : null;

    if (
      !link ||
      link.hasAttribute('download') ||
      (link.target && link.target !== '_self')
    ) return;

    const target = new URL(link.href, window.location.href);
    if (target.origin !== window.location.origin) return;

    const path = target.pathname.replace(/^\/zh(?=\/)/, '');
    const entersCustomShell = path === '/' || path.startsWith('/projects/');
    if (!entersCustomShell) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    window.location.assign(target.href);
  }

  function bindGlobalEvents() {
    if (!state.crossShellBound) {
      state.crossShellBound = true;
      document.addEventListener('click', handleCrossShellNavigation, true);
    }

    if (state.bound) return;
    state.bound = true;

    window.addEventListener('scroll', queueTelemetry, { passive: true });
    window.addEventListener('resize', queueTelemetry, { passive: true });
    document.addEventListener('pjax:complete', initTacticalInterface);
    document.addEventListener('pjax:success', initTacticalInterface);

    window.clearInterval(state.clockTimer);
    state.clockTimer = window.setInterval(updateClock, 1000);
  }

  function initTacticalInterface() {
    document.documentElement.classList.add('rq-interface-v8');
    ensureSystemChrome();
    const routeNode = document.querySelector('[data-rq-hud-route]');
    if (routeNode) routeNode.textContent = routeLabel();
    decorateHomepagePanels();
    decorateInnerPages();
    decorateTilesAndLogs();
    collectModules();
    bindGlobalEvents();
    updateClock();
    queueTelemetry();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTacticalInterface, { once: true });
  } else {
    initTacticalInterface();
  }
})();

