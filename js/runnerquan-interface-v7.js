'use strict';

(() => {
  const zh = document.documentElement.lang === 'zh-CN';
  const orbitLabels = zh
    ? { home: '首页', projects: '项目', mission: '任务', system: '系统', agent: '智能体', blog: '博客', about: '关于我', footer: '联系我' }
    : { home: 'Home', projects: 'Projects', mission: 'Mission', system: 'Systems', agent: 'Agent', blog: 'Blog', about: 'About', footer: 'Contact me' };

  function bindOrbitLabels() {
    document.querySelectorAll('.rq-orbit-progress a').forEach((link, index) => {
      const panel = document.getElementById(link.getAttribute('href').slice(1));
      const label = panel?.dataset.studyName || orbitLabels[panel?.dataset.orbitSection] || `${zh ? '轨道' : 'Orbit'} ${index + 1}`;
      link.dataset.label = label;
      link.setAttribute('aria-label', label);
    });
  }

  function initInterface() {
    document.documentElement.classList.add('rq-interface-v7');
    bindOrbitLabels();
    // Dynamics owns the shared, frame-coalesced spotlight and tilt handler.
    // The shared scroll controller owns the project index.
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initInterface, { once: true });
  } else {
    initInterface();
  }

  document.addEventListener('pjax:complete', initInterface);
  document.addEventListener('pjax:success', initInterface);
})();
