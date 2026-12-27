(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const zh = document.documentElement.lang === 'zh-CN';

  function setupSiteIcon() {
    const iconHref = '/images/runnerquan-logo.svg';
    const applyIcon = () => {
      const links = [...document.querySelectorAll('link[rel~="icon"]')];

      if (!links.length) {
        const link = document.createElement('link');
        link.rel = 'icon';
        link.type = 'image/svg+xml';
        link.href = iconHref;
        link.dataset.rqSiteIcon = 'true';
        document.head.append(link);
        return;
      }

      links.forEach((link) => {
        if (link.getAttribute('href') === iconHref && link.type === 'image/svg+xml') return;
        link.type = 'image/svg+xml';
        link.href = iconHref;
        link.dataset.rqSiteIcon = 'true';
      });
    };

    applyIcon();

    const observer = new MutationObserver(() => applyIcon());
    observer.observe(document.head, { childList: true });
    window.addEventListener('pagehide', () => observer.disconnect(), { once: true });
  }

  function setupNav() {
    const nav = document.querySelector('.rq-nav');
    if (!nav) return;

    if (!nav.querySelector('.rq-menu-button')) {
      const button = document.createElement('button');
      button.className = 'rq-menu-button';
      button.type = 'button';
      button.setAttribute('aria-label', zh ? '展开或收起导航' : 'Toggle navigation');
      button.setAttribute('aria-expanded', 'false');
      button.innerHTML = '<span></span><span></span>';
      nav.append(button);

      button.addEventListener('click', () => {
        const isOpen = nav.classList.toggle('rq-menu-open');
        button.setAttribute('aria-expanded', String(isOpen));
      });

      nav.querySelectorAll('nav a').forEach((link) => {
        link.addEventListener('click', () => {
          nav.classList.remove('rq-menu-open');
          button.setAttribute('aria-expanded', 'false');
        });
      });
    }

    let ticking = false;
    const sync = () => {
      nav.classList.toggle('rq-nav-scrolled', window.scrollY > 24);
      ticking = false;
    };

    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(sync);
      },
      { passive: true }
    );

    sync();
  }

  function setupHomePanels() {
    if (!document.body.classList.contains('rq-home-page')) return;

    document.documentElement.classList.add('rq-home-orbit');

    const panels = [...document.querySelectorAll('main [data-orbit-section]')];

    panels.forEach((panel, index) => {
      panel.classList.add('rq-orbit-panel');
      panel.id = panel.id || `rq-orbit-panel-${index + 1}`;
    });

    document.querySelector('.rq-orbit-progress')?.remove();
    const progress = document.createElement('aside');
    progress.className = 'rq-orbit-progress';
    progress.setAttribute('aria-label', zh ? '首页章节导航' : 'Homepage sections');
    progress.innerHTML =
      `<b>${zh ? '轨道' : 'ORBIT'}</b>` +
      panels.map((panel, index) => `<a href="#${panel.id}" data-panel="${index}" aria-label="${zh ? '章节' : 'Section'} ${index + 1}"></a>`).join('');
    document.body.append(progress);

    // Active dots and panels are updated by the shared scroll controller.
  }

  function setupReveal() {
    const items = document.querySelectorAll(
      '.rq-orbit-reveal, .rq-reveal, .rq-project-card, .rq-blog-row, .rq-about-tags span, .rq-build-flow li'
    );

    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach((item) => item.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -8%' }
    );

    items.forEach((item, index) => {
      item.style.setProperty('--rq-delay', `${(index % 7) * 45}ms`);
      observer.observe(item);
    });
  }

  function setupPointerMotion() {
    const hero = document.querySelector('.rq-hero');
    const view = hero?.querySelector('.rq-window');
    if (!view) return;
    const motion = matchMedia('(min-width:981px) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
    let frame = 0, x, y;
    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      view.style.translate = '';
    }
    // Keep the window and the orbital markers on one composited layer.
    hero.addEventListener('pointermove', event => {
      if (document.documentElement.dataset.scene !== 'orbit' || !motion.matches || document.hidden || event.pointerType === 'touch') return;
      x = event.clientX;
      y = event.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        view.style.translate = `${(0.5 - x / innerWidth) * 18}px ${(0.5 - y / innerHeight) * 14}px`;
      });
    }, { passive: true });
    hero.addEventListener('pointerleave', reset);
    motion.addEventListener('change', reset);
    document.addEventListener('visibilitychange', reset);
  }

  function setupCoreMap() {
    const targets = document.querySelectorAll('.rq-footer-signal');
    if (!targets.length) return;

    if (reduceMotion || !('IntersectionObserver' in window)) {
      targets.forEach((target) => target.classList.remove('is-running'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle('is-running', entry.isIntersecting);
        });
      },
      { threshold: 0.28 }
    );

    targets.forEach((target) => observer.observe(target));
  }

  function setupTypewriters() {
    document.querySelectorAll('[data-typewriter]').forEach((element, index) => {
      const text = element.dataset.typewriter || element.textContent || '';
      if (reduceMotion) {
        element.classList.add('is-typed');
        return;
      }

      window.setTimeout(() => {
        element.textContent = '';
        element.classList.add('is-typing');
        let cursor = 0;

        const tick = () => {
          element.textContent = text.slice(0, cursor++);
          if (cursor <= text.length) {
            window.setTimeout(tick, index ? 12 : 34);
          } else {
            element.classList.remove('is-typing');
            element.classList.add('is-typed');
          }
        };

        tick();
      }, index * 500 + 160);
    });
  }

  function init() {
    document.body.classList.add('rq-motion-ready');
    setupSiteIcon();
    setupNav();
    setupHomePanels();
    setupReveal();
    setupPointerMotion();
    setupCoreMap();
    // The shared runtime owns the article progress bar.
    setupTypewriters();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
