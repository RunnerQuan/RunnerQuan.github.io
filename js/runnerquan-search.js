'use strict';

(() => {
  function attach(dialog, records) {
    const find = window.RQSearchMatch.prepare(records);
    const zh = document.documentElement.lang.startsWith('zh');
    const select = selector => dialog.querySelector(selector);
    const input = select('input');
    const clear = select('.rq-clear');
    const results = select('.rq-results');
    const list = select('#rq-matches');
    const status = select('.rq-total');
    const empty = select('.rq-miss');
    empty.querySelector('use').setAttribute('href', dialog.dataset.icons + '#cat');
    const filters = [...dialog.querySelectorAll('[data-kind]')];
    const labels = Object.fromEntries(filters.map(button => [button.dataset.kind, button.textContent]));
    const svg = 'http://www.w3.org/2000/svg';
    let selected;
    let kind = 'all';

    function highlight(tag, text) {
      const node = document.createElement(tag);
      for (const { text: part, hit } of window.RQSearchMatch.parts(text, input.value)) {
        if (!hit) node.append(part);
        else {
          const mark = document.createElement('mark');
          mark.textContent = part;
          node.append(mark);
        }
      }
      return node;
    }

    function thumbnail(record, target) {
      if (record.kind === 'page' && /^\/images\/about\/[a-z]+\.[a-f0-9]{12}\.svg$/.test(record.reel?.image)) {
        const img = document.createElement('img');
        img.alt = '';
        img.loading = 'lazy';
        img.src = record.reel.image;
        return img;
      }
      const icon = document.createElementNS(svg, 'svg');
      icon.setAttribute('aria-hidden', 'true');
      const book = record.kind === 'post' && record.cover?.startsWith('note-');
      icon.setAttribute('viewBox', book ? '0 0 288 374' : '0 0 24 24');
      if (book) icon.setAttribute('class', 'rq-search-cover');
      const symbol = record.kind === 'project'
        ? 'p-' + target.pathname.split('/').filter(Boolean).at(-1)
        : book ? record.cover : record.kind;
      const use = document.createElementNS(svg, 'use');
      use.setAttribute('href', dialog.dataset.icons + '#' + symbol);
      icon.append(use);
      return icon;
    }

    function row({ record, snippet, chapter, move }) {
      const link = document.createElement('a');
      const target = new URL(record.href, document.baseURI);
      if (target.origin !== location.origin || !Object.hasOwn(labels, record.kind)) {
        throw new Error('Invalid search result');
      }
      if (chapter) target.hash = encodeURIComponent(chapter.id);
      if (move) target.searchParams.set('frame', move[0]);
      link.href = target.href;
      link.dataset.type = record.reel ? 'reel' : record.kind;
      const icon = thumbnail(record, target);
      const body = document.createElement('span');
      // For browsing, lead with a complete sentence. Keep matching context
      // around the search term when looking inside a long article.
      const preview = input.value.trim() ? snippet
        : record.summary.match(/^.{1,110}?(?:[。！？]|[.!?](?=\s|$))/u)?.[0] || snippet;
      body.append(highlight('strong', record.title));
      if (chapter || move) {
        const path = document.createElement('span');
        path.className = 'rq-hit-section';
        const index = move ? move[0] : 1 + record.chapters.findIndex(item => item.id === chapter.id);
        const number = String(index).padStart(2, '0');
        const badge = document.createElement('b');
        badge.textContent = move ? number + ' / ' + record.reel.frames : number;
        badge.setAttribute('aria-label', move ? (zh ? '第 ' + number + ' 帧' : 'Frame ' + number)
          : (zh ? '第 ' + number + ' 节' : 'Section ' + number));
        path.append(badge, highlight('em', move ? move[1] : chapter.label));
        body.append(path);
      }
      if (record.reel && !move) body.append(highlight('small', record.reel.moves.map(m => m[1]).join(' · ')));
      else if (!chapter || preview !== chapter.label) body.append(highlight('small', preview));
      const type = document.createElement('span');
      type.textContent = record.reel ? (zh ? '相册 ↗' : 'Album ↗') : chapter ? (zh ? '章节 ↗' : 'Section ↗') : labels[record.kind];
      link.append(icon, body, type);
      return link;
    }

    function choose(link) {
      selected?.removeAttribute('aria-current');
      selected = link;
      selected?.setAttribute('aria-current', 'true');
      if (link) input.setAttribute('aria-activedescendant', link.id);
      else input.removeAttribute('aria-activedescendant');
    }

    function render() {
      const query = input.value.trim();
      const suggested = !query && kind === 'all';
      let items = find(query, kind);
      if (suggested) {
        const first = (type, count) => items.filter(item => item.record.kind === type).slice(0, count);
        items = [...first('project', 3), ...first('post', 2)];
      }
      clear.hidden = !input.value;
      empty.hidden = items.length !== 0;
      list.replaceChildren(...items.map((item, i) => {
        const link = row(item);
        link.id = 'rq-choice-' + i;
        return link;
      }));
      status.textContent = suggested ? (zh ? '精选项目与近期文章' : 'Featured projects & recent posts')
        : zh ? items.length + ' 条结果' : items.length + (items.length === 1 ? ' result' : ' results');
      choose(list.firstElementChild);
      results.scrollTop = 0;
    }

    function filter(next) {
      kind = next;
      filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.kind === kind)));
      render();
      input.focus({ preventScroll: true });
    }

    filters.forEach(button => {
      button.disabled = false;
      button.addEventListener('click', () => filter(button.dataset.kind));
    });
    empty.addEventListener('click', event => {
      if (!event.target.dataset.try) return;
      input.value = event.target.dataset.try;
      filter('all');
    });
    clear.addEventListener('click', () => {
      input.value = '';
      filter(kind);
    });
    input.addEventListener('input', render);
    list.addEventListener('focusin', event => choose(event.target.closest('a')));
    dialog.addEventListener('keydown', event => {
      if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || !selected) return;
      if (event.target === input && event.key === 'Enter') {
        event.preventDefault();
        selected.click();
      }
      if (event.target !== input && !list.contains(event.target)) return;
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      const next = event.key === 'ArrowDown' ? selected.nextElementSibling || list.firstElementChild
        : selected.previousElementSibling || list.lastElementChild;
      choose(next);
      if (event.target !== input) next.focus({ preventScroll: true });
      next.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    });
    list.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button) return;
      dialog.close();
      // Let the browser update :target, focus and history for article chapters.
      // The home walkthrough still needs to re-select a step on a repeated URL.
      if (link.dataset.type === 'post' || link.dataset.type === 'reel') return;
      if (link.pathname === location.pathname && link.search === location.search && link.hash) {
        const destination = document.getElementById(link.hash.slice(1));
        if (!destination) return;
        event.preventDefault();
        if (link.href !== location.href) history.pushState(null, '', link.href);
        const step = Number(new URL(link.href).searchParams.get('step'));
        const focus = destination.querySelectorAll('.rq-steps button')[step - 1] || destination;
        if (focus === destination) destination.tabIndex = -1;
        else focus.click();
        focus.focus({ preventScroll: true });
        destination.scrollIntoView({ behavior: 'instant', block: 'start' });
      }
    });
    render();
  }

  window.RQSearch = { attach };
})();
