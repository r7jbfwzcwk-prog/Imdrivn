/* News feed and article. Markdown is escaped first, then a small safe subset is marked up.
   image_urls is a text[] of https URLs or news-images paths. A JSON string may add
   an optional caption and credit: {"url":"...","caption":"...","credit":"..."}. */
const NEWS_TITLE = "IM DRIVN. More than a Marketplace … It's a Community";
const NEWS_DESC = "Buy, sell and talk cars. Free listings, a scroll-first feed and a real car community.";
const EVENT_POSTERS = [
  {
    src: 'assets/events/ooft-27-feb.webp?v=2',
    title: 'Save the Date - 27th Feb (OOFT Crew)',
    alt: 'Save the Date: Something Huge Coming 27th Feb, OOFT Crew car meet poster',
    url: ''
  }
];

function newsCatLabel(id) {
  const hit = News.cats.find(row => row[0] === id);
  return hit ? hit[1] : 'News';
}
function newsDate(iso) {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
}
function newsHttp(url) {
  const raw = String(url || '').trim().replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  if (!/^https?:\/\//i.test(raw) || /[\s"'<>\\]/.test(raw)) return '';
  return raw;
}
/* News photos: WebP copy beside the JPG, same name and pixel size. Known photos are shown
   from the WebP. The original JPG stays in the repo unused, as a fallback.
   width/height are the file's own pixels, so space is kept before the photo loads. */
const NEWS_WEBP = {
  'img/news/296-gtb/cover-ig-post-rc2.jpg': [1080, 1350],
  'img/news/296-gtb/gallery-front-dsc-7010-rc2.jpg': [1600, 1069],
  'img/news/296-gtb/gallery-interior-gts-rc2.jpg': [1600, 1069],
  'img/news/296-gtb/gallery-rear-1X7A6379-rc2.jpg': [1600, 691],
  'img/news/jlr-loss/cover-ig-post.jpg': [1080, 1350],
  'img/news/jlr-loss/gallery-defender-110.jpg': [1600, 1068],
  'img/news/jlr-loss/gallery-jaguar-type-00.jpg': [1600, 1200],
  'img/news/jlr-loss/gallery-range-rover-sv.jpg': [1600, 1066],
  'img/news/jlr-loss/hero-range-rover-front.jpg': [1600, 1028],
  'img/news/mclaren-abu-dhabi-owner/cover-ig-post.jpg': [1080, 1350],
  'img/news/mclaren-abu-dhabi-owner/gallery-mclaren-artura.jpg': [1600, 1070],
  'img/news/mclaren-abu-dhabi-owner/gallery-mclaren-technology-centre.jpg': [1600, 1200],
  'img/news/mclaren-abu-dhabi-owner/gallery-mclaren-w1.jpg': [1600, 1068],
  'img/news/mclaren-abu-dhabi-owner/hero-mclaren-750s-spider.jpg': [1600, 900],
  'img/news/mclaren-w1-coty/cover-ig-post.jpg': [1080, 1350],
  'img/news/mclaren-w1-coty/gallery-w1-goodwood.jpg': [1600, 796],
  'img/news/mclaren-w1-coty/gallery-w1-salon-prive.jpg': [1600, 837],
  'img/news/mclaren-w1-coty/hero-w1-toronto-doors.jpg': [1600, 1068],
  'img/news/omoda-recall/cover-ig-post.jpg': [1080, 1350],
  'img/news/omoda-recall/gallery-omoda5-230t-rear.jpg': [1600, 878],
  'img/news/omoda-recall/gallery-omoda5-interior.jpg': [1600, 960],
  'img/news/omoda-recall/gallery-omoda5-rear.jpg': [1600, 960],
  'img/news/omoda-recall/hero-omoda5-front.jpg': [1600, 900]
};
function newsWebpKey(src) {
  const raw = String(src || '').split(/[?#]/)[0];
  const m = raw.match(/(?:^|\/)(img\/news\/[^/]+\/[^/]+\.jpe?g)$/i);
  return m && NEWS_WEBP[m[1]] ? m[1] : '';
}
function newsWebpSrc(src) {
  const key = newsWebpKey(src);
  return key ? String(src).replace(/\.jpe?g(?=$|[?#])/i, '.webp') : src;
}
function newsPhoto(src, altHtml, load) {
  const key = newsWebpKey(src);
  const dims = key ? ` width="${NEWS_WEBP[key][0]}" height="${NEWS_WEBP[key][1]}"` : '';
  return `<img src="${esc(newsWebpSrc(src))}" alt="${altHtml}"${dims} decoding="async"${load || ''}>`;
}
function newsCover(url, alt, lazy) {
  const src = newsImageUrl(url);
  if (!src) return '<div class="news-ph"><img src="img/logo.svg" alt=""></div>';
  return newsPhoto(src, esc(alt || ''), lazy ? ' loading="lazy"' : '');
}
function newsZoom(href, altEscaped, capEscaped, lazy) {
  const label = altEscaped ? '' : ' aria-label="Enlarge photo"';
  const cap = capEscaped ? ` data-cap="${capEscaped}"` : '';
  const load = lazy === false ? '' : ' loading="lazy"';
  return `<button type="button" class="news-zoom"${label} data-full="${esc(newsWebpSrc(href))}" data-alt="${altEscaped}"${cap}>${newsPhoto(href, altEscaped, load)}</button>`;
}
function newsFigure(href, altRaw, captionRaw) {
  const alt = esc(altRaw || '');
  const capRaw = String(captionRaw || '').trim();
  const cap = capRaw ? esc(capRaw) : '';
  const caption = cap ? `<figcaption class="news-cap">${newsInline(cap)}</figcaption>` : '';
  return `<figure class="news-figure">${newsZoom(href, alt, cap)}${caption}</figure>`;
}
function newsHero(url) {
  const src = newsImageUrl(url);
  if (!src) return `<div class="news-hero">${newsCover(url)}</div>`;
  return `<div class="news-hero">${newsZoom(src, '', '', false)}</div>`;
}
function newsInline(escaped) {
  return escaped
    .replace(/!\[([^\]]*)\]\((javascript:[^\n]*)\)/gi, '')
    .replace(/\[([^\]]+)\]\((javascript:[^\n]*)\)/gi, '$1')
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, url) => {
      const href = newsHttp(url.replace(/&amp;/g, '&'));
      return href ? newsZoom(href, alt, '') : '';
    })
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, text, url) => {
      const href = newsHttp(url.replace(/&amp;/g, '&'));
      return href ? `<a href="${esc(href)}" target="_blank" rel="noopener">${text}</a>` : text;
    })
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>');
}
function newsBlockStart(line) {
  return /^(?:#{1,3}\s|[-*]\s|\d+\.\s|>\s?|```)/.test(line);
}
function newsAloneImage(text) {
  const m = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(String(text || '').trim());
  return m ? { alt: m[1], url: m[2] } : null;
}
function newsAloneCaption(text) {
  const m = /^\*([^*\n]+)\*$/.exec(String(text || '').trim());
  return m ? m[1].trim() : '';
}
function newsPeekCaption(lines, index) {
  let j = index;
  while (j < lines.length && !lines[j].trim()) j += 1;
  if (j >= lines.length) return null;
  const caption = newsAloneCaption(lines[j]);
  if (!caption) return null;
  const after = j + 1;
  if (after < lines.length && lines[after].trim() && !newsBlockStart(lines[after])) return null;
  return { caption, next: after };
}
function newsMarkdown(src) {
  const lines = String(src || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;
  const inline = text => newsInline(esc(text));
  while (i < lines.length) {
    const line = lines[i];
    if (/^```/.test(line)) {
      const buf = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i])) { buf.push(lines[i]); i += 1; }
      if (i < lines.length) i += 1;
      out.push('<pre><code>' + esc(buf.join('\n')) + '</code></pre>');
      continue;
    }
    if (!line.trim()) { i += 1; continue; }
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      const level = Math.min(4, heading[1].length + 1);
      out.push('<h' + level + '>' + inline(heading[2]) + '</h' + level + '>');
      i += 1;
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        items.push('<li>' + inline(lines[i].replace(/^[-*]\s+/, '')) + '</li>');
        i += 1;
      }
      out.push('<ul>' + items.join('') + '</ul>');
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push('<li>' + inline(lines[i].replace(/^\d+\.\s+/, '')) + '</li>');
        i += 1;
      }
      out.push('<ol>' + items.join('') + '</ol>');
      continue;
    }
    if (/^>\s?/.test(line)) {
      const bits = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        bits.push(lines[i].replace(/^>\s?/, ''));
        i += 1;
      }
      out.push('<blockquote><p>' + inline(bits.join(' ')) + '</p></blockquote>');
      continue;
    }
    const para = [line];
    i += 1;
    while (i < lines.length && lines[i].trim() && !newsBlockStart(lines[i])) {
      para.push(lines[i]);
      i += 1;
    }
    const flat = para.join(' ').trim();
    const shot = para.length === 1 ? newsAloneImage(para[0]) : null;
    const joined = !shot && /^!\[([^\]]*)\]\(([^)\s]+)\)\s+\*([^*\n]+)\*$/.exec(flat);
    if (shot || joined) {
      const alt = shot ? shot.alt : joined[1];
      const url = shot ? shot.url : joined[2];
      let caption = shot ? '' : joined[3].trim();
      if (shot) {
        const peeked = newsPeekCaption(lines, i);
        if (peeked) { caption = peeked.caption; i = peeked.next; }
      }
      const href = newsHttp(url);
      if (href) out.push(newsFigure(href, alt, caption));
      continue;
    }
    out.push('<p>' + inline(flat) + '</p>');
  }
  return out.join('');
}
function newsMeta(name) {
  let el = document.querySelector('meta[property="' + name + '"]');
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('property', name);
    document.head.appendChild(el);
  }
  return el;
}
function closeNewsLightbox() {
  const dlg = document.getElementById('news-lightbox');
  if (dlg && dlg.open && dlg.close) dlg.close();
}
function newsLightbox() {
  let dlg = document.getElementById('news-lightbox');
  if (dlg) return dlg;
  dlg = document.createElement('dialog');
  dlg.id = 'news-lightbox';
  dlg.className = 'news-lightbox';
  dlg.innerHTML = '<button type="button" class="news-lightbox-x" aria-label="Close">×</button><figure><img alt=""><figcaption class="news-cap" hidden></figcaption></figure>';
  document.body.appendChild(dlg);
  const shut = () => { if (dlg.open && dlg.close) dlg.close(); };
  dlg.querySelector('.news-lightbox-x').onclick = shut;
  dlg.addEventListener('click', e => {
    const box = dlg.getBoundingClientRect();
    const inside = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
    if (!inside || e.target === dlg) shut();
  });
  dlg.addEventListener('close', () => {
    const img = dlg.querySelector('img');
    if (img) img.removeAttribute('src');
  });
  return dlg;
}
function newsOpenUrl(src) {
  const raw = String(src || '').trim();
  if (!raw || /[\s"'<>\\]/.test(raw) || /^javascript:/i.test(raw) || /^data:/i.test(raw)) return '';
  try {
    const abs = new URL(raw, location.href);
    if (abs.protocol !== 'http:' && abs.protocol !== 'https:') return '';
    return abs.href;
  } catch (e) { return ''; }
}
function openNewsLightbox(src, alt, cap) {
  const safe = newsOpenUrl(src);
  if (!safe) return;
  const dlg = newsLightbox();
  const img = dlg.querySelector('img');
  const fig = dlg.querySelector('figcaption');
  img.src = safe;
  img.alt = alt || 'Enlarged photo';
  fig.textContent = cap || '';
  fig.hidden = !cap;
  if (dlg.showModal) dlg.showModal();
  else dlg.setAttribute('open', '');
}
function bindNewsZoom(root) {
  if (!root || root.dataset.newsZoom) return;
  root.dataset.newsZoom = '1';
  root.addEventListener('click', e => {
    const btn = e.target.closest && e.target.closest('.news-zoom');
    if (!btn || !root.contains(btn)) return;
    e.preventDefault();
    openNewsLightbox(btn.getAttribute('data-full'), btn.getAttribute('data-alt') || '', btn.getAttribute('data-cap') || '');
  });
}
function resetNewsMeta() {
  closeNewsLightbox();
  document.title = NEWS_TITLE;
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute('content', NEWS_DESC);
  newsMeta('og:title').setAttribute('content', 'IM DRIVN');
  newsMeta('og:description').setAttribute('content', NEWS_DESC);
  newsMeta('og:type').setAttribute('content', 'website');
  const image = document.querySelector('meta[property="og:image"]');
  if (image && image.dataset.news) {
    image.setAttribute('content', image.dataset.news);
    delete image.dataset.news;
  }
}
function setNewsMeta(article) {
  const title = (article.title || 'News') + '. IM DRIVN';
  const summary = article.summary || NEWS_DESC;
  document.title = title;
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute('content', summary);
  newsMeta('og:title').setAttribute('content', title);
  newsMeta('og:description').setAttribute('content', summary);
  newsMeta('og:type').setAttribute('content', 'article');
  newsMeta('og:url').setAttribute('content', newsLink(article.slug));
  const image = document.querySelector('meta[property="og:image"]');
  const cover = newsImageUrl(article.cover_image_url);
  if (image && cover) {
    if (!image.dataset.news) image.dataset.news = image.getAttribute('content') || '';
    image.setAttribute('content', cover);
  }
}
function newsLink(slug) {
  return location.origin + location.pathname + location.search + '#/news/' + encodeURIComponent(slug);
}
function newsCard(row) {
  const title = row.title || 'Untitled';
  const src = newsImageUrl(row.cover_image_url);
  const label = src ? '' : ` aria-label="${esc(title)}"`;
  return `<article class="news-card"><a href="#/news/${encodeURIComponent(row.slug)}"${label}><div class="news-cover">${newsCover(row.cover_image_url, src ? title : '', true)}</div></a></article>`;
}
function newsGalleryEntry(entry) {
  let url = '';
  let caption = '';
  let credit = '';
  if (entry && typeof entry === 'object') {
    url = entry.url || entry.src || entry.image || '';
    caption = entry.caption || entry.alt || '';
    credit = entry.credit || '';
  } else {
    const raw = String(entry || '').trim();
    if (raw.charAt(0) === '{') {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return newsGalleryEntry(parsed);
      } catch (e) {}
    }
    url = raw;
  }
  const src = newsImageUrl(typeof url === 'string' ? url : '');
  if (!src) return null;
  return { src, caption: String(caption || '').trim(), credit: String(credit || '').trim() };
}
function newsGallery(row) {
  const cover = newsImageUrl(row.cover_image_url);
  const items = (Array.isArray(row.image_urls) ? row.image_urls : []).map(newsGalleryEntry).filter(item => item && item.src && item.src !== cover);
  if (!items.length) return '';
  return `<div class="news-gallery">${items.map(item => {
    const capRaw = [item.caption, item.credit].filter(Boolean).join(' · ');
    const alt = item.caption || 'Photo';
    const cap = capRaw ? `<figcaption class="news-cap">${esc(capRaw)}</figcaption>` : '';
    return `<figure class="news-figure">${newsZoom(item.src, esc(alt), esc(capRaw))}${cap}</figure>`;
  }).join('')}</div>`;
}
function newsFilters(active) {
  const chips = [['','All']].concat(News.cats.filter(row => row[0] !== 'general'));
  return `<div class="news-filters" role="group" aria-label="News categories">${chips.map(([id, label]) => {
    const on = (active || '') === id;
    const href = id ? '#/news?cat=' + encodeURIComponent(id) : '#/news';
    return `<a class="news-filter" href="${href}" aria-pressed="${on ? 'true' : 'false'}">${label}</a>`;
  }).join('')}</div>`;
}
function clearEventsWallResize() {
  if (window._eventsWallResize) {
    window.removeEventListener('resize', window._eventsWallResize);
    window._eventsWallResize = null;
  }
}
function eventSrcKeys(src) {
  const raw = String(src || '').trim();
  const keys = [];
  if (!raw) return keys;
  keys.push(raw.split('?')[0]);
  try {
    const abs = new URL(raw, location.href);
    keys.push(abs.href.split('?')[0]);
    keys.push(abs.pathname);
  } catch (e) {}
  return keys;
}
function eventPosterItems(rows) {
  const items = [];
  const seen = new Set();
  const add = item => {
    const keys = eventSrcKeys(item.src);
    if (!keys.length || keys.some(key => seen.has(key))) return;
    keys.forEach(key => seen.add(key));
    items.push(item);
  };
  EVENT_POSTERS.forEach(poster => {
    const src = poster && String(poster.src || '').trim();
    if (!src) return;
    add({
      src: src,
      title: poster.title || '',
      alt: poster.alt || poster.title || 'Event poster',
      url: poster.url || '',
      slug: ''
    });
  });
  (rows || []).forEach(row => {
    const src = newsImageUrl(row && row.cover_image_url);
    if (!src) return;
    add({
      src: src,
      title: row.title || '',
      alt: row.title || 'Event poster',
      url: '',
      slug: row.slug || ''
    });
  });
  return items;
}
function eventItemMatchesRow(item, row) {
  if (!item || !row) return false;
  if (item.slug && row.slug && String(item.slug) === String(row.slug)) return true;
  const rowKeys = eventSrcKeys(newsImageUrl(row.cover_image_url));
  if (!rowKeys.length) return false;
  return eventSrcKeys(item.src).some(key => rowKeys.includes(key));
}
async function newestEventItem() {
  let rows = [];
  try {
    const res = await News.list('events', 0);
    rows = (res && res.rows) || [];
  } catch (e) {
    rows = [];
  }
  return eventPosterItems(rows)[0] || null;
}
function pinnedEventHtml(item) {
  if (!item) return '';
  return `<div class="news-pinned"><span class="news-pinned-tag">PINNED</span>${eventPosterHtml(item, 0)}</div>`;
}
function eventPosterHtml(item, index) {
  const tilt = 'ev-t' + (index % 4);
  const alt = esc(item.alt || item.title || 'Event poster');
  const img = `<img src="${esc(item.src)}" alt="${alt}">`;
  if (item.slug) return `<a class="ev-poster ${tilt}" href="#/news/${encodeURIComponent(item.slug)}">${img}</a>`;
  const href = newsHttp(item.url);
  if (href) return `<a class="ev-poster ${tilt}" href="${esc(href)}" target="_blank" rel="noopener">${img}</a>`;
  return `<button type="button" class="ev-poster ${tilt} news-zoom" data-full="${esc(item.src)}" data-alt="${alt}">${img}</button>`;
}
function paintEventsWall(grid, items) {
  const mobile = window.matchMedia('(max-width: 700px)').matches;
  const cols = mobile ? (items.length > 1 ? 2 : 1) : 3;
  const mode = (mobile ? 'm' : 'd') + cols + ':' + items.length;
  if (grid.dataset.wall === mode && grid.querySelector('.ev-poster')) return;
  grid.dataset.wall = mode;
  grid.classList.add('events-wall');
  grid.classList.toggle('is-single', mobile && items.length < 2);
  const buckets = Array.from({ length: cols }, () => []);
  items.forEach((item, index) => buckets[index % cols].push(eventPosterHtml(item, index)));
  grid.innerHTML = buckets.map(col => `<div class="evcol">${col.join('')}</div>`).join('');
}
async function newsFeed() {
  const token = ++viewToken;
  clearEventsWallResize();
  resetNewsMeta();
  document.title = 'News. IM DRIVN';
  const cat = (hashParts().params.get('cat') || '').toLowerCase();
  const known = News.cats.some(row => row[0] === cat && row[0] !== 'general');
  const category = known ? cat : '';
  main.innerHTML = `${pageClose()}<div class="wrap news"><div class="eyebrow">NEWS</div><h1>What's happening</h1><p class="muted">The builds, the drops, the weekends. No filler.</p>${newsFilters(category)}<div class="news-grid" id="news-grid"><p class="muted">Loading…</p></div><p class="news-more-row"><button type="button" class="btn" id="news-more" hidden>Load more</button></p></div>`;
  let offset = 0;
  const grid = document.getElementById('news-grid');
  bindPageClose();
  const more = document.getElementById('news-more');
  const liveRows = [];
  let wallItems = [];
  let pinnedEvent = null;
  async function pullEvents(replace) {
    let res = { rows: [] };
    try { res = await News.list('events', offset); }
    catch (e) { res = { failed: true, rows: [] }; }
    if (token !== viewToken || !grid.isConnected) return;
    const rows = res.rows || [];
    if (replace) liveRows.length = 0;
    rows.forEach(row => liveRows.push(row));
    wallItems = eventPosterItems(liveRows);
    if (!wallItems.length) {
      grid.classList.remove('events-wall', 'is-single');
      delete grid.dataset.wall;
      grid.innerHTML = res.failed
        ? '<p class="muted">Couldn\'t load the news just now. Give it another go in a minute.</p>'
        : '<p class="news-empty">Fresh news dropping soon.</p>';
      more.hidden = true;
      return;
    }
    paintEventsWall(grid, wallItems);
    offset += rows.length;
    more.hidden = rows.length < News.pageSize;
  }
  async function pull(replace) {
    if (category === 'events') return pullEvents(replace);
    if (category === '' && replace) {
      pinnedEvent = await newestEventItem();
      if (token !== viewToken || !grid.isConnected) return;
    }
    const res = await News.list(category, offset);
    if (token !== viewToken || !grid.isConnected) return;
    if (res.failed && replace) {
      if (category === '' && pinnedEvent) {
        grid.innerHTML = pinnedEventHtml(pinnedEvent) + '<p class="muted">Couldn\'t load the news just now. Give it another go in a minute.</p>';
      } else {
        grid.innerHTML = '<p class="muted">Couldn\'t load the news just now. Give it another go in a minute.</p>';
      }
      more.hidden = true;
      return;
    }
    const fetched = res.rows || [];
    const rows = (category === '' && pinnedEvent)
      ? fetched.filter(row => !eventItemMatchesRow(pinnedEvent, row))
      : fetched;
    if (replace && !rows.length && !(category === '' && pinnedEvent)) {
      grid.innerHTML = '<p class="news-empty">Fresh news dropping soon.</p>';
      more.hidden = true;
      return;
    }
    const pinHtml = (replace && category === '' && pinnedEvent) ? pinnedEventHtml(pinnedEvent) : '';
    const html = pinHtml + rows.map(newsCard).join('');
    if (replace) grid.innerHTML = html;
    else grid.insertAdjacentHTML('beforeend', html);
    offset += fetched.length;
    more.hidden = fetched.length < News.pageSize;
  }
  more.onclick = async () => {
    more.disabled = true;
    try { await pull(false); }
    catch (e) { if (token === viewToken) toast('Couldn\'t load more just now.'); }
    if (more.isConnected) more.disabled = false;
  };
  try { await pull(true); }
  catch (e) {
    if (token !== viewToken || !grid.isConnected) return;
    if (category === 'events' && EVENT_POSTERS.length) {
      wallItems = eventPosterItems([]);
      paintEventsWall(grid, wallItems);
      more.hidden = true;
    } else if (category === '' && (pinnedEvent || EVENT_POSTERS.length)) {
      if (!pinnedEvent) pinnedEvent = eventPosterItems([])[0] || null;
      grid.innerHTML = pinnedEvent ? pinnedEventHtml(pinnedEvent) : '<p class="news-empty">Fresh news dropping soon.</p>';
      more.hidden = true;
    } else grid.innerHTML = '<p class="news-empty">Fresh news dropping soon.</p>';
  }
  if (token !== viewToken || !grid.isConnected) return;
  if (category === 'events' || (category === '' && grid.querySelector('.news-zoom'))) bindNewsZoom(main);
  if (category !== 'events') return;
  window._eventsWallResize = () => {
    if (token !== viewToken || !grid.isConnected || !wallItems.length) return;
    paintEventsWall(grid, wallItems);
  };
  window.addEventListener('resize', window._eventsWallResize);
}
async function newsArticle(raw) {
  const token = ++viewToken;
  clearEventsWallResize();
  resetNewsMeta();
  let slug = raw || '';
  try { slug = decodeURIComponent(slug); } catch (e) {}
  main.innerHTML = `${pageClose()}<div class="wrap news"><p class="muted">Loading…</p></div>`;
  bindPageClose();
  let res = { row: null };
  try { res = await News.get(slug); } catch (e) { res = { failed: true }; }
  if (token !== viewToken) return;
  if (!res.row) {
    document.title = 'News. IM DRIVN';
    const line = res.failed ? 'Couldn\'t load that story just now.' : 'That story isn\'t up yet.';
    main.innerHTML = `${pageClose()}<div class="wrap news"><a class="eyebrow" href="#/news">← News</a><h1>${esc(line)}</h1><p class="news-empty">Fresh news dropping soon.</p></div>`;
    bindPageClose();
    return;
  }
  const row = res.row;
  setNewsMeta(row);
  const date = newsDate(row.published_at);
  const author = String(row.author || '').trim();
  const sourceUrl = newsHttp(row.source_url);
  const sourceName = String(row.source_name || '').trim();
  const source = sourceName && sourceUrl
    ? `<p class="news-source"><a href="${esc(sourceUrl)}" target="_blank" rel="noopener">Source: ${esc(sourceName)}</a></p>`
    : (sourceName ? `<p class="news-source">Source: ${esc(sourceName)}</p>` : '');
  const insta = newsHttp(row.instagram_post_url);
  const instaLink = insta ? `<p class="news-source"><a href="${esc(insta)}" target="_blank" rel="noopener">As seen on our Insta</a></p>` : '';
  const gallery = newsGallery(row);
  main.innerHTML = `${pageClose()}<div class="wrap news news-story"><a class="eyebrow" href="#/news">← News</a>${newsHero(row.cover_image_url)}<span class="news-chip">${esc(newsCatLabel(row.category))}</span><h1>${esc(row.title || 'Untitled')}</h1><p class="news-by">${[author, date].filter(Boolean).map(esc).join(' · ')}</p><div class="news-body">${newsMarkdown(row.body || '')}</div>${gallery}${source}${instaLink}<div class="news-share"><button type="button" class="btn" id="news-copy">Copy link</button><button type="button" class="btn" id="news-native">Share</button></div></div>`;
  bindPageClose();
  bindNewsZoom(main);
  const link = newsLink(row.slug);
  const copy = document.getElementById('news-copy');
  const native = document.getElementById('news-native');
  if (native && !navigator.share) native.hidden = true;
  if (copy) copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast('Link copied.');
    } catch (e) {
      toast('Couldn\'t copy that. The address is in the bar.');
    }
  };
  if (native) native.onclick = async () => {
    try { await navigator.share({ title: row.title || 'IM DRIVN', text: row.summary || '', url: link }); }
    catch (e) {}
  };
}
