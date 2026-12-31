// Use the edition already on the page, including its current filter, covers,
// translated titles and any restored bookmark. No second article index.
function mount({modal, body, title, signal}) {
  title.textContent = t('我的随笔书架', 'My notebook shelf');
  modal.className = 'rq-shelf';
  const entries = [...document.querySelectorAll('.rq-entries .rq-entry')];
  let current = Math.max(0, entries.findIndex(entry => entry.hash));
  let open = false;

  body.innerHTML = '<div class="rq-books rq-swipe"><div class="rq-plank"></div></div>' +
    '<div class="rq-books-nav"><button class="rq-arrow" type="button">←</button>' +
    '<div aria-live="polite" aria-atomic="true"><div class="rq-catalog-id"></div><h3></h3></div>' +
    '<button class="rq-arrow" type="button">→</button></div>' +
    '<div class="rq-actions-row"><button type="button" class="rq-press" aria-controls="rq-flyleaf"></button>' +
    '<a class="rq-press rq-primary"></a></div>';
  const shelf = find(body, '.rq-books');
  tilt(shelf, signal);
  const details = element('div', 'rq-pages');
  details.id = 'rq-flyleaf';
  details.hidden = true;
  shelf.append(details);
  const prev = find(body, '.rq-arrow');
  const next = find(body, '.rq-arrow:last-child');
  const flip = find(body, '.rq-press');
  const read = find(body, 'a');
  const name = i => find(entries[i], 'h2').textContent;
  const meta = i => find(entries[i], '.rq-entry-meta').textContent;
  prev.setAttribute('aria-label', t('上一本', 'Previous notebook'));
  next.setAttribute('aria-label', t('下一本', 'Next notebook'));
  prev.hidden = next.hidden = entries.length < 2;
  const books = entries.map((entry, i) => {
    const book = element('button', 'rq-book');
    book.type = 'button';
    const cover = find(entry, '.rq-notebook svg').cloneNode(true);
    // Keep SVG pattern and gradient references local to each copy.
    for (const node of cover.querySelectorAll('[id]')) {
      const old = node.id;
      node.id = 'shelf-' + old;
      for (const part of cover.querySelectorAll('[fill="url(#' + old + ')"]'))
        part.setAttribute('fill', 'url(#' + node.id + ')');
    }
    book.append(cover);
    book.onclick = () => {
      if (current === i) toggle();
      else select(i);
    };
    shelf.append(book);
    return book;
  });

  function contents(entry) {
    const summary = element('div', 'rq-page-left');
    const ribbon = element('div', 'rq-volume', 'RUNNERQUAN  /  ' + two(current + 1));
    summary.append(ribbon, element('h3', '', name(current)), element('p', '', find(entry, 'p').textContent));
    const toc = element('div', 'rq-page-right');
    const chapters = JSON.parse(entry.dataset.chapters || '[]');
    toc.append(element('div', 'rq-volume', t('目录', 'Contents')));
    // A short post without subheadings has just its opening page.
    if (!chapters.length) chapters.push(['', name(current)]);
    chapters.forEach(([id, label], i) => {
      const link = element('a');
      link.href = id ? entry.dataset.post + '#' + encodeURIComponent(id) : entry.href;
      const marked = id && entry.href === link.href;
      if (marked) link.setAttribute('aria-current', 'location');
      link.append(element('span', '', two(i + 1)), element('span', '', label), element('span', '', marked ? t('书签', 'Saved') : '↗'));
      toc.append(link);
    });
    details.replaceChildren(summary, toc);
  }

  function paint() {
    const entry = entries[current];
    const focused = books.includes(document.activeElement);
    const reading = details.contains(document.activeElement);
    books.forEach((book, i) => {
      const active = current === i;
      const right = i === wrap(current + 1, books.length);
      const left = i === wrap(current - 1, books.length);
      book.dataset.position = active ? 'center' : right ? 'right' : 'left';
      book.hidden = !active && !(left || right);
      book.inert = open;
      book.classList.toggle('rq-marked', !!entries[i].hash);
      book.setAttribute('aria-label', (active ? t('翻开', 'Open ') : t('选中', 'Select ')) + name(i));
    });
    shelf.classList.toggle('is-open', open);
    if (open) contents(entry);
    details.hidden = !open;
    flip.setAttribute('aria-expanded', String(open));
    flip.textContent = open ? t('合上书', 'Close book') : t('翻开看看', 'Peek inside');
    find(body, '.rq-catalog-id').textContent = two(current + 1) + ' / ' + two(entries.length) + ' · ' + meta(current);
    find(body, '.rq-books-nav h3').textContent = name(current);
    read.href = entry.href;
    read.textContent = (entry.hash ? t('继续阅读', 'Resume') : t('读全文', 'Read post')) + ' ↗';
    if (focused) (open ? flip : books[current]).focus({preventScroll:true});
    if (reading) (find(details, '[aria-current]') || find(details, 'a')).focus({preventScroll:true});
  }
  function select(index) {
    current = wrap(index, entries.length);
    paint();
  }
  function toggle() {
    open = !open;
    paint();
  }

  flip.onclick = toggle;
  prev.onclick = () => select(current - 1);
  next.onclick = () => select(current + 1);
  if (books.length > 1) {
    const step = direction => select(current + direction);
    arrows(modal, step);
    stepOnSwipe(shelf, step);
  }
  // The existing reader restores bookmarks after Back and on storage changes.
  // Follow the validated links, including while a different tab is reading.
  const observer = new MutationObserver(paint);
  for (const entry of entries) observer.observe(entry, {attributes:true, attributeFilter:['href']});
  signal.addEventListener('abort', () => observer.disconnect(), {once:true});
  paint();
}
