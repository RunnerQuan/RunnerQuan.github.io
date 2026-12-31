(function (root) {
  'use strict';

  const fold = text => text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '');
  const compact = text => text.replace(/[^\p{L}\p{N}+#]/gu, '');
  const terms = query => [...new Set(fold(query.trim()).split(/[\s,，、/]+/).map(compact).filter(Boolean))];
  const word = /[\p{Script=Latin}\p{N}]/u;

  // Keep original offsets, including across dots and dashes, so a match for
  // "nextjs" can highlight "Next.js" verbatim without compiling user regexes.
  function field(text) {
    const normalized = fold(text), key = compact(normalized);
    const offsets = new Uint32Array(key.length);
    let n = 0;
    if (normalized.length === text.length) {
      for (let i = 0; i < normalized.length; i++) {
        if (normalized[i] === key[n]) offsets[n++] = i;
      }
    } else {
      // Rare length changes such as ligatures and combining accents.
      let i = 0;
      for (const char of text) {
        const length = compact(fold(char)).length;
        offsets.fill(i, n, n + length);
        n += length;
        i += char.length;
      }
    }
    return { text, key, offsets };
  }

  function* matches({ text, key, offsets }, term) {
    for (let i = key.indexOf(term); i >= 0; i = key.indexOf(term, i + 1)) {
      const start = offsets[i], last = offsets[i + term.length - 1];
      let end = last + 1;
      while (end < text.length && /[\p{M}\uDC00-\uDFFF]/u.test(text[end])) end++;
      const whole = !word.test(text[start - 1] || '') && !word.test(text[end] || '');
      // Allow "Quan RPC", but don't match "AI" across "data input".
      if (!whole && end - start > term.length && /\s/.test(text.slice(start, end))) continue;
      yield { start, end, whole };
    }
  }

  function parts(text, query) {
    const indexed = field(text);
    const ranges = terms(query).flatMap(term => [...matches(indexed, term)]);
    if (!ranges.length) return [{ text, hit:false }];
    ranges.sort((a, b) => a.start - b.start);
    const result = [];
    let cursor = 0;
    for (const { start, end } of ranges) {
      if (end <= cursor) continue;
      if (start > cursor) result.push({ text:text.slice(cursor, start), hit:false });
      if (start <= cursor && cursor) result[result.length - 1].text += text.slice(cursor, end);
      else result.push({ text:text.slice(start, end), hit:true });
      cursor = end;
    }
    if (cursor < text.length) result.push({ text:text.slice(cursor), hit:false });
    return result;
  }

  function snippet(text, hit) {
    const pos = hit?.start || 0;
    const size = /[\u3400-\u9fff]/.test(text.slice(pos, pos + 80)) ? 50 : 80;
    if (text.length <= size) return text;
    let start = Math.max(0, Math.min(pos - Math.floor(size / 3), text.length - size));
    let end = Math.min(text.length, start + size);
    // Cut at a nearby word edge, keeping the hit and its surrounding context.
    const split = i => word.test(text[i - 1] || '') && word.test(text[i] || '');
    let left = start, right = end;
    while (left < pos && split(left)) left++;
    while (right > (hit?.end || 0) && split(right)) right--;
    if (left - start <= 12) start = left;
    if (end - right <= 12) end = right;
    if (/[\uDC00-\uDFFF]/.test(text[start])) start--;
    if (/[\uDC00-\uDFFF]/.test(text[end])) end++;
    return (start ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '');
  }

  // Chapter starts refer to the original plain text, including literal code
  // examples such as <mark>. Ignore stale offsets instead of guessing an ID.
  function hasOutline({ kind, chapters, body }) {
    return kind === 'post' && typeof body === 'string' && Array.isArray(chapters) && chapters.length &&
      chapters.every((c, i) => typeof c?.id === 'string' && c.id && typeof c.label === 'string' && c.label &&
        Number.isSafeInteger(c.start) && c.start >= 0 && body.startsWith(c.label, c.start) &&
        (!i || c.start >= chapters[i - 1].start + chapters[i - 1].label.length));
  }

  function chapterMatch(chapters, body, words) {
    // Reuse the normalized body and its UTF-16 offsets. Each word contributes
    // once per section, regardless of how many times it appears in a paragraph.
    const scores = new Map();
    for (const term of words) {
      let i = 0, counted = -1;
      for (const hit of matches(body, term)) {
        while (chapters[i + 1]?.start <= hit.start) i++;
        const { start, label } = chapters[i];
        if (hit.start < start || hit.end > chapters[i + 1]?.start) continue;
        const score = scores.get(i) || { index:i, count:0, headings:0 };
        if (counted !== i) {
          score.count++;
          if (hit.end <= start + label.length) score.headings++;
          counted = i;
        }
        if (hit.start >= start + label.length && (!score.hit || hit.whole && !score.hit.whole)) score.hit = hit;
        scores.set(i, score);
      }
    }
    // Prefer coverage, then headings, whole words and finally reading order.
    const [best] = [...scores.values()].sort((a, b) =>
      b.count - a.count || b.headings - a.headings ||
      Number(!!b.hit?.whole) - Number(!!a.hit?.whole) || a.index - b.index);
    if (!best) return;
    const { id, label, start } = chapters[best.index];
    const offset = start + label.length;
    const text = body.text.slice(offset, chapters[best.index + 1]?.start);
    const hit = best.hit && { start:best.hit.start - offset, end:best.hit.end - offset };
    return { chapter:{ id, label }, snippet:snippet(text, hit).trim() || label };
  }

  // Normalize the index only once, not on every keystroke. The build already
  // supplies plain text; remove tags in excerpts from older indexes too.
  function prepare(records) {
    const plain = text => (text || '').replace(/<\/?[a-z][^>]*>/gi, ' ').replace(/\s+/g, ' ').trim();
    const index = records.map(record => {
      const chapters = hasOutline(record) ? record.chapters : null;
      const fields = [record.title, record.keywords, record.summary].map(text => field(plain(text)));
      let sceneNames, poses;
      if (record.kind === 'page' && record.reel) {
        const { names, moves } = record.reel;
        // Favor an exact translated title too. A broad category (e.g.
        // "gym" for "Dumbbell curls") should not outrank a project.
        if (names.includes(record.title)) sceneNames = names.map(name => compact(fold(name)));
        poses = moves.map(move => ({move, keys:move.slice(1).map(text => compact(fold(text)))}));
        // Also recognize unspaced Chinese queries like 羽毛球击球. Keep the
        // extra combinations local to this small set of scene keywords.
        const labels = moves.flatMap(([, label, alias]) => [label, alias]);
        const joined = labels.filter(label => /\p{Script=Han}/u.test(label)).map(label => names[0] + label);
        fields[1] = field([fields[1].text, ...names, ...labels, ...joined].join(' '));
      }
      fields.push(field(chapters ? record.body : plain(record.body)));
      return { record, fields, chapters, sceneNames, poses };
    });
    return function find(query = '', kind = 'all') {
      const words = terms(query);
      if (!words.length && query.trim()) return [];
      const phrase = words.join('');
      const results = [], weights = [16, 8, 4, 2];
      outer: for (const { record, fields, chapters, sceneNames, poses } of index) {
        if (kind !== 'all' && record.kind !== kind) continue;
        const [title, , summary, body] = fields;
        // A project's walkthrough titles start with its name. Prefer the
        // project itself when both otherwise match equally well.
        let score = phrase && title.key === phrase ? 100 : 0;
        if (phrase && record.kind === 'project') score++;
        if (sceneNames?.includes(phrase)) score += 12;
        let summaryHit, bodyHit;
        const sectionTerms = chapters && phrase.length > 1 ? [] : null;
        for (const word of words) {
          let best = 0, metadata = false;
          for (const [i, value] of fields.entries()) {
            for (const hit of matches(value, word)) {
              if (i < 2) metadata = true;
              best = Math.max(best, weights[i] * (hit.whole ? 3 : 1));
              if (value === body && (!bodyHit || hit.whole && !bodyHit.whole)) bodyHit = hit;
              if (value === summary && (!summaryHit || hit.whole && !summaryHit.whole)) summaryHit = hit;
              if (hit.whole || best > weights[i] * 3) break;
            }
          }
          if (!best) continue outer;
          if (!metadata && sectionTerms) sectionTerms.push(word);
          score += best;
        }
        // A specific pose is a destination. Do not freeze a scene while
        // browsing the album or typing a partial keyword such as "land".
        if (phrase && poses) {
          const move = poses.find(({keys}) => keys.some(key =>
            words.includes(key) || phrase.endsWith(key)))?.move;
          if (move) {
            results.push({ record, move, snippet:summary.text, score });
            continue;
          }
        }
        // A query satisfied entirely by the title or tags should open the
        // article itself, even if the same words also occur in the text.
        if (sectionTerms?.length && bodyHit) {
          const section = chapterMatch(chapters, body, sectionTerms);
          if (section) {
            results.push({ record, ...section, score });
            continue;
          }
        }
        // Project bodies also contain lists of technologies and process steps.
        // The hand-written summary reads better if it already includes the hit.
        const useBody = !summary.text || (bodyHit && !(record.kind === 'project' && summaryHit?.whole));
        const excerpt = useBody ? snippet(body.text, bodyHit) : snippet(summary.text, summaryHit);
        results.push({ record, snippet:excerpt, score });
      }
      return results.sort((a, b) => b.score - a.score).map(({ score, ...result }) => result);
    };
  }

  const api = { prepare, parts };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RQSearchMatch = api;
})(globalThis);
