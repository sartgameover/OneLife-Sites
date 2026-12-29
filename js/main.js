
/* OneLife — слой данных для GitHub Pages: файлы ищутся только в самом репозитории (data/manifest.json), сервер не нужен. */
(function () {
  'use strict';
  const IMG = /\.(png|jpe?g|webp|gif|avif|bmp)$/i;
  const nat = new Intl.Collator('ru', { numeric: true, sensitivity: 'base' }).compare;
  const enc = (p) => p.split('/').map(encodeURIComponent).join('/');
  const visible = (n) => n && n[0] !== '.' && n[0] !== '_';
  const safeUrl = (u) => { u = String(u || '').trim(); return /^(https?:\/\/|mailto:)/i.test(u) ? u : ''; };
  const httpUrl = (u) => { u = safeUrl(u); return /^https?:/i.test(u) ? u : ''; };
  const first = (t) => String(t || '').split(/\r?\n/)[0].trim();

  const CATEGORY_TITLES = {
    general: 'Общая информация', history: 'История сервера', states: 'Государства', factions: 'Фракции',
    politics: 'Политика', diplomacy: 'Дипломатия', economy: 'Экономика', trade: 'Торговля',
    territories: 'Территории', rules: 'Правила', technology: 'Технологии', transport: 'Транспорт',
    create: 'Create', 'create-aeronautics': 'Create Aeronautics',
  };
  const CATEGORY_ORDER = Object.keys(CATEGORY_TITLES);

  const fail = (status, msg) => { const e = new Error(msg); e.status = status; return e; };

  async function fetchText(path) {
    try {
      const r = await fetch(enc(path), { cache: 'no-cache' });
      if (!r.ok) return null;
      return (await r.text()).replace(/^\uFEFF/, '');
    } catch (e) { return null; }
  }

  /* ---------- конфиг ---------- */
  let cfgP = null;
  const rawConfig = () => cfgP || (cfgP = fetchText('data/config.json').then((t) => { try { return JSON.parse(t || '{}') || {}; } catch (e) { return {}; } }));

  /* ---------- список файлов репозитория ----------
     Берётся ТОЛЬКО из data/manifest.json на этом же сайте (его создаёт .github/workflows/manifest.yml).
     Никаких запросов к GitHub API и другим сайтам. */
  let pathsP = null;
  function getPaths() {
    if (pathsP) return pathsP;
    pathsP = (async () => {
      const t = await fetchText('data/manifest.json');
      let paths = null;
      try { const j = JSON.parse(t); if (j && Array.isArray(j.files)) paths = j.files; } catch (e) { /* нет манифеста */ }
      if (!paths) throw fail(0, 'Не найден файл data/manifest.json. Откройте вкладку Actions в репозитории, запустите «Update manifest» (Run workflow) и подождите 1–2 минуты.');
      return paths;
    })();
    pathsP.catch(() => { pathsP = null; });
    return pathsP;
  }

  function dirInfo(paths, prefix) {
    const dirs = new Map(), files = [];
    for (const p of paths) {
      if (!p.startsWith(prefix)) continue;
      const rest = p.slice(prefix.length), i = rest.indexOf('/');
      if (i === -1) files.push(rest);
      else { const d = rest.slice(0, i); if (!dirs.has(d)) dirs.set(d, []); dirs.get(d).push(rest.slice(i + 1)); }
    }
    return { dirs, files };
  }
  const flat = (list) => list.filter((f) => f.indexOf('/') === -1);
  const findFile = (files, name) => files.find((f) => f.toLowerCase() === name);
  function findImage(files, base) {
    const imgs = flat(files).filter((f) => visible(f) && IMG.test(f)).sort(nat);
    return imgs.find((f) => f.replace(/\.[^.]+$/, '').toLowerCase() === base) || imgs[0] || null;
  }
  const textOf = async (dir, files, name) => { const f = findFile(files, name); return f ? first(await fetchText(dir + f)) : ''; };

  /* info.txt: строки «Название: …», «Дата: …», «Описание: …». Строки с # — комментарии. */
  const INFO_KEYS = { 'название': 'title', 'заголовок': 'title', 'title': 'title', 'дата': 'date', 'date': 'date', 'описание': 'description', 'подпись': 'description', 'description': 'description' };
  async function readInfo(dir, files) {
    const f = findFile(files, 'info.txt'); if (!f) return {};
    const t = await fetchText(dir + f); if (!t) return {};
    const out = {}; let cur = null;
    for (const line of t.split(/\r?\n/)) {
      if (/^\s*#/.test(line)) continue;
      const m = line.match(/^\s*([^:：=]{1,20}?)\s*[:：=]\s*(.*)$/);
      const k = m && INFO_KEYS[m[1].trim().toLowerCase()];
      if (k) { cur = k; out[k] = m[2].trim(); }
      else if (cur === 'description' && line.trim()) out[cur] = (out[cur] ? out[cur] + ' ' : '') + line.trim();
    }
    return out;
  }

  /* ---------- Markdown (HTML из текста никогда не пропускается) ---------- */
  const escH = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const slug = (t) => t.replace(/<[^>]+>/g, '').toLowerCase().replace(/&[a-z#0-9]+;/gi, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'section';
  const unent = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

  function cleanUrl(u, catId, isImg) {
    u = unent(u).trim();
    const probe = u.replace(/[\u0000-\u0020]/g, '');
    if (/^wiki:/i.test(probe)) return isImg ? '' : '#wiki/' + probe.slice(5).replace(/\.md$/i, '');
    if (/^(https?:)/i.test(probe)) return u;
    if (/^mailto:/i.test(probe)) return isImg ? '' : u;
    if (/^[a-z][a-z0-9+.\-]*:/i.test(probe) || probe.startsWith('//')) return '';
    if (probe.startsWith('#')) return isImg ? '' : u;
    if (!isImg && /\.md$/i.test(probe)) {
      const parts = (catId + '/' + probe).split('/'), out = [];
      for (const s of parts) { if (s === '..') out.pop(); else if (s && s !== '.') out.push(s); }
      return out.length === 2 ? '#wiki/' + out.join('/').replace(/\.md$/i, '') : '';
    }
    if (!isImg) return '';
    const parts = (catId + '/' + probe).split('/'), out = [];
    for (const s of parts) { if (s === '..') { if (!out.length) return ''; out.pop(); } else if (s && s !== '.') out.push(s); }
    return 'data/wiki/' + out.map(encodeURIComponent).join('/');
  }

  function inline(src, catId) {
    const codes = [];
    let s = src.replace(/`([^`\n]+)`/g, (m, c) => { codes.push(c); return '\u0001' + (codes.length - 1) + '\u0001'; });
    s = escH(s);
    s = s.replace(/!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+&quot;(.*?)&quot;)?\s*\)/g, (m, alt, u, t) => {
      const url = cleanUrl(u, catId, true);
      return url ? '<img src="' + escH(url) + '" alt="' + alt + '"' + (t ? ' title="' + t + '"' : '') + ' loading="lazy">' : alt;
    });
    s = s.replace(/\[([^\]]+)\]\(\s*([^)\s]+)(?:\s+&quot;(.*?)&quot;)?\s*\)/g, (m, text, u, t) => {
      const url = cleanUrl(u, catId, false);
      if (!url) return text;
      const ext = /^https?:/i.test(url);
      return '<a href="' + escH(url) + '"' + (t ? ' title="' + t + '"' : '') + (ext ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + text + '</a>';
    });
    s = s.replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^\w])__(?=\S)([\s\S]*?\S)__(?!\w)/g, '$1<strong>$2</strong>')
      .replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>')
      .replace(/(^|[^*\w])\*(?=[^\s*])([^*\n]*?[^\s*])\*(?!\*)/g, '$1<em>$2</em>')
      .replace(/(^|[^\w])_(?=[^\s_])([^_\n]*?[^\s_])_(?!\w)/g, '$1<em>$2</em>')
      .replace(/ {2,}\n/g, '<br>\n');
    return s.replace(/\u0001(\d+)\u0001/g, (m, i) => '<code>' + escH(codes[+i]) + '</code>');
  }

  function mdToHtml(md, catId) {
    const toc = [], used = {};
    const lines = md.replace(/\r\n?/g, '\n').split('\n');
    const ctx = { toc, used };
    const html = blocks(lines, catId, ctx);
    return { html, toc };
  }
  const isRule = (l) => /^ {0,3}([-*_])( *\1){2,} *$/.test(l);
  const isTableSep = (l) => /^ *\|?( *:?-{1,}:? *\|)+( *:?-{1,}:? *)?\|? *$/.test(l) && l.indexOf('-') !== -1;
  const itemRe = /^( *)([-*+]|\d{1,9}[.)])\s+(.*)$/;
  const splitRow = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());

  function blocks(lines, catId, ctx) {
    let out = '', i = 0;
    const startsBlock = (l, nxt) => /^ {0,3}(#{1,6})\s/.test(l) || /^ {0,3}```/.test(l) || isRule(l) || /^ {0,3}>/.test(l) || itemRe.test(l) || (l.indexOf('|') !== -1 && nxt != null && isTableSep(nxt));
    while (i < lines.length) {
      const l = lines[i];
      if (!l.trim()) { i++; continue; }
      let m;
      if ((m = l.match(/^ {0,3}```(.*)$/))) {
        const buf = []; i++;
        while (i < lines.length && !/^ {0,3}```/.test(lines[i])) buf.push(lines[i++]);
        i++;
        out += '<pre><code>' + escH(buf.join('\n')) + '</code></pre>\n';
        continue;
      }
      if ((m = l.match(/^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/))) {
        const lvl = m[1].length, inner = inline(m[2], catId);
        let id = 'h-' + slug(inner); const n = ctx.used[id] || 0; ctx.used[id] = n + 1; if (n) id += '-' + n;
        if (lvl === 2 || lvl === 3) ctx.toc.push({ level: lvl, id, text: unent(inner.replace(/<[^>]+>/g, '')).trim() });
        out += '<h' + lvl + ' id="' + id + '">' + inner + '</h' + lvl + '>\n'; i++; continue;
      }
      if (isRule(l)) { out += '<hr>\n'; i++; continue; }
      if (/^ {0,3}>/.test(l)) {
        const buf = [];
        while (i < lines.length && /^ {0,3}>/.test(lines[i])) buf.push(lines[i++].replace(/^ {0,3}> ?/, ''));
        let cls = '';
        const nm = buf[0] && buf[0].match(/^\[!(NOTE|TIP|WARNING|IMPORTANT)\]\s*(.*)$/i);
        if (nm) { cls = ' class="note note--' + nm[1].toLowerCase() + '"'; buf[0] = nm[2]; }
        out += '<blockquote' + cls + '>' + blocks(buf, catId, ctx) + '</blockquote>\n';
        continue;
      }
      if (l.indexOf('|') !== -1 && i + 1 < lines.length && isTableSep(lines[i + 1])) {
        const head = splitRow(l), aligns = splitRow(lines[i + 1]).map((c) => (/^:-+:$/.test(c) ? 'center' : /-:$/.test(c) ? 'right' : /^:-/.test(c) ? 'left' : ''));
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim() && lines[i].indexOf('|') !== -1) rows.push(splitRow(lines[i++]));
        const cell = (tag, c, k) => '<' + tag + (aligns[k] ? ' align="' + aligns[k] + '"' : '') + '>' + inline(c, catId) + '</' + tag + '>';
        out += '<table><thead><tr>' + head.map((c, k) => cell('th', c, k)).join('') + '</tr></thead><tbody>' +
          rows.map((r) => '<tr>' + head.map((c, k) => cell('td', r[k] || '', k)).join('') + '</tr>').join('') + '</tbody></table>\n';
        continue;
      }
      if (itemRe.test(l)) {
        const res = list(lines, i, catId, ctx); out += res.html; i = res.next; continue;
      }
      const buf = [];
      while (i < lines.length && lines[i].trim() && !(buf.length && startsBlock(lines[i], lines[i + 1]))) buf.push(lines[i++]);
      out += '<p>' + inline(buf.join('\n'), catId) + '</p>\n';
    }
    return out;
  }

  function list(lines, i, catId, ctx) {
    const base = lines[i].match(itemRe)[1].length;
    const ordered = /^\d/.test(lines[i].match(itemRe)[2]);
    let html = '<' + (ordered ? 'ol' : 'ul') + '>';
    while (i < lines.length) {
      const m = lines[i].match(itemRe);
      if (!m || m[1].length !== base || /^\d/.test(m[2]) !== ordered) break;
      let text = m[3]; i++;
      let sub = '';
      while (i < lines.length) {
        const l = lines[i];
        if (!l.trim()) { if (i + 1 < lines.length && /^ +\S/.test(lines[i + 1]) && lines[i + 1].match(/^ */)[0].length > base) { i++; continue; } break; }
        const m2 = l.match(itemRe);
        if (m2 && m2[1].length > base) { const r = list(lines, i, catId, ctx); sub += r.html; i = r.next; continue; }
        if (m2) break;
        if (l.match(/^ */)[0].length > base) { text += '\n' + l.trim(); i++; continue; }
        break;
      }
      html += '<li>' + inline(text, catId) + sub + '</li>';
    }
    return { html: html + '</' + (ordered ? 'ol' : 'ul') + '>\n', next: i };
  }

  /* ---------- Wiki ---------- */
  function parseFM(raw) {
    const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    if (!m) return { meta: {}, body: raw };
    const meta = {};
    m[1].split(/\r?\n/).forEach((l) => { const i = l.indexOf(':'); if (i > 0) meta[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim(); });
    return { meta, body: raw.slice(m[0].length) };
  }
  let wikiP = null;
  function loadWiki() {
    if (wikiP) return wikiP;
    wikiP = (async () => {
      const paths = await getPaths();
      const { dirs } = dirInfo(paths, 'data/wiki/');
      const cids = [...dirs.keys()].filter(visible).sort((a, b) => {
        const ia = CATEGORY_ORDER.indexOf(a), ib = CATEGORY_ORDER.indexOf(b);
        if (ia !== -1 || ib !== -1) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
        return nat(a, b);
      });
      const store = {};
      const categories = await Promise.all(cids.map(async (cid) => {
        const files = flat(dirs.get(cid));
        const ctitle = (await textOf('data/wiki/' + cid + '/', files, '_category.txt')) || CATEGORY_TITLES[cid] || cid;
        const mds = files.filter((f) => visible(f) && /\.md$/i.test(f));
        const articles = await Promise.all(mds.map(async (f) => {
          const raw = (await fetchText('data/wiki/' + cid + '/' + f)) || '';
          const { meta, body } = parseFM(raw);
          const name = f.replace(/\.md$/i, ''), h1 = body.match(/^\s*#\s+(.+)$/m);
          const id = cid + '/' + name;
          const order = Number.isFinite(parseFloat(meta.order)) ? parseFloat(meta.order) : null;
          const title = meta.title || (h1 && h1[1].trim()) || name;
          store[id] = { id, cid, name, title, body, raw };
          return { id, title, order };
        }));
        articles.sort((a, b) => (a.order == null ? 1e9 : a.order) - (b.order == null ? 1e9 : b.order) || nat(a.title, b.title));
        return { id: cid, title: ctitle, articles };
      }));
      return { categories, store };
    })();
    wikiP.catch(() => { wikiP = null; });
    return wikiP;
  }

  /* ---------- маршруты (те же «адреса», что были у сервера) ---------- */
  const routes = {
    async config() {
      const c = await rawConfig();
      return {
        accessUrl: safeUrl(c.accessUrl),
        contacts: (Array.isArray(c.contacts) ? c.contacts : []).map((x) => ({ label: String(x && x.label || '').slice(0, 60), url: safeUrl(x && x.url) })).filter((x) => x.label && x.url),
      };
    },
    async factions() {
      const paths = await getPaths();
      const { dirs } = dirInfo(paths, 'assets/factions/');
      return Promise.all([...dirs.keys()].filter(visible).sort(nat).map(async (id) => {
        const files = dirs.get(id), dir = 'assets/factions/' + id + '/';
        // все картинки из папки фракции — это её баннеры; banner.* или image.* всегда первый
        const isMain = (f) => (/^(banner|image)\.[^.]+$/i.test(f) ? 0 : 1);
        const imgs = flat(files).filter((f) => visible(f) && IMG.test(f)).sort((a, b) => isMain(a) - isMain(b) || nat(a, b));
        let wiki = (await textOf(dir, files, 'wiki.txt')).replace(/\\/g, '/').replace(/^\/+|\/+$/g, '').replace(/\.md$/i, '');
        if (wiki.split('/').length !== 2) wiki = '';
        return { id, title: (await textOf(dir, files, 'title.txt')) || id, banners: imgs.map((f) => enc(dir + f)), wiki: wiki || null };
      }));
    },
    async gallery() {
      const paths = await getPaths();
      const { dirs, files: loose } = dirInfo(paths, 'data/gallery/');
      const out = await Promise.all([...dirs.keys()].filter(visible).map(async (id) => {
        const files = dirs.get(id), dir = 'data/gallery/' + id + '/';
        const img = findImage(files, 'image');
        const info = await readInfo(dir, files);
        return {
          key: id, id, image: img ? enc(dir + img) : null,
          title: await textOf(dir, files, 'title.txt') || info.title || id, date: await textOf(dir, files, 'date.txt') || info.date,
          description: info.description || (await textOf(dir, files, 'description.txt')) || '',
        };
      }));
      loose.filter((f) => visible(f) && IMG.test(f)).forEach((f) => {
        out.push({ key: f, id: f, image: enc('data/gallery/' + f), title: f.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '), date: '', description: '' });
      });
      return out.sort((a, b) => nat(a.key, b.key)).map(({ key, ...r }) => r);
    },
    async wiki(rest, q) {
      const w = await loadWiki();
      if (!rest) return { categories: w.categories, total: w.categories.reduce((n, c) => n + c.articles.length, 0) };
      if (rest === 'search') {
        const s = String(q.get('q') || '').trim().toLowerCase().slice(0, 100);
        if (s.length < 2) return [];
        const res = [];
        for (const c of w.categories) for (const a of c.articles) {
          const art = w.store[a.id], text = art.body, pos = text.toLowerCase().indexOf(s), inTitle = a.title.toLowerCase().includes(s);
          if (!inTitle && pos === -1) continue;
          const snippet = pos === -1 ? '' : text.slice(Math.max(0, pos - 50), pos + 110).replace(/[#>*_`|\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
          res.push({ id: a.id, title: a.title, category: c.title, snippet, score: inTitle ? 0 : 1 });
        }
        res.sort((a, b) => a.score - b.score);
        return res.slice(0, 30).map(({ score, ...r }) => r);
      }
      const id = rest.replace(/\.md$/i, '');
      const art = w.store[id];
      if (!art) throw fail(404, 'Статья пока не добавлена');
      const { html, toc } = mdToHtml(art.body.replace(/^\s*#\s+.+\n?/, ''), art.cid);
      const all = w.categories.flatMap((c) => c.articles), i = all.findIndex((a) => a.id === id);
      const cat = w.categories.find((c) => c.id === art.cid);
      return { id, title: art.title, html, toc, category: { id: art.cid, title: cat ? cat.title : art.cid }, prev: i > 0 ? all[i - 1] : null, next: i !== -1 && i < all.length - 1 ? all[i + 1] : null };
    },
    async mods() {
      const t = await fetchText('data/mods/mods.json');
      if (!t || !t.trim()) return [];
      let data;
      try { data = JSON.parse(t); } catch (e) { throw fail(500, 'Файл data/mods/mods.json содержит ошибку: ' + e.message); }
      if (!Array.isArray(data)) throw fail(500, 'mods.json должен быть списком [ { ... }, { ... } ]');
      return data.filter((m) => m && typeof m.name === 'string' && m.name.trim()).map((m) => {
        let icon = String(m.icon || '').replace(/^\/+/, '');
        if (!/^assets\/mods\//.test(icon) || icon.includes('..') || !IMG.test(icon)) icon = '';
        return {
          name: m.name.trim().slice(0, 120), description: String(m.description || '').slice(0, 600),
          version: String(m.version || '').slice(0, 40), category: String(m.category || 'Другие').slice(0, 60),
          icon: icon ? enc(icon) : '', curseforge: httpUrl(m.curseforge), modrinth: httpUrl(m.modrinth),
        };
      });
    },
  };

  window.OneLifeData = {
    mdToHtml,
    async route(url) {
      const u = new URL(url, 'http://x');
      const rest = decodeURIComponent(u.pathname.replace(/^\/api\//, ''));
      const name = rest.split('/')[0];
      if (!routes[name]) throw fail(404, 'Метод не найден');
      return routes[name](rest.split('/').slice(1).join('/'), u.searchParams);
    },
  };
})();

/* OneLife — общие утилиты, футер, заглушки изображений, переходы между страницами */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const api = (url) => window.OneLifeData.route(url);

  const OneLife = window.OneLife = { esc, api, reduced, config: { accessUrl: '', contacts: [] } };
  OneLife.configReady = api('/api/config').then((c) => { OneLife.config = c; return c; }).catch(() => OneLife.config);

  /* заглушки: если изображение не загрузилось */
  function markMissing(img) {
    img.classList.add('is-missing');
    if (img.parentElement) img.parentElement.classList.add('has-missing-img');
  }
  document.addEventListener('error', (e) => {
    const t = e.target;
    if (t instanceof HTMLImageElement && t.hasAttribute('data-fallback')) markMissing(t);
  }, true);
  OneLife.checkImages = (root) => (root || document).querySelectorAll('img[data-fallback]').forEach((img) => {
    if (img.complete && img.naturalWidth === 0) markMissing(img);
  });
  OneLife.checkImages();

  /* уведомление */
  let toastTimer;
  OneLife.toast = (text) => {
    let el = document.querySelector('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = text;
    requestAnimationFrame(() => el.classList.add('is-shown'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-shown'), 4200);
  };

  /* футер */
  function renderFooter(cfg) {
    const host = document.getElementById('site-footer');
    if (!host) return;
    const contacts = (cfg.contacts || []).map((c) =>
      `<li><a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${esc(c.label)}</a></li>`).join('');
    host.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer__rule" aria-hidden="true"></div>
          <div class="footer__grid">
            <div class="footer__brand">
              <a class="brand" href="#home">
                <span class="brand__icon media" data-ph="O"><img src="assets/logo/server-icon.png" alt="" data-fallback="logo"></span>
                <span class="brand__name">OneLife</span>
              </a>
              <p>Приватный политический Minecraft-сервер: государства, дипломатия, экономика и технологии Create.</p>
              <div class="footer__tags"><span>Minecraft 1.21.1</span><span>NeoForge</span></div>
            </div>
            <div>
              <h4>Разделы</h4>
              <ul>
                <li><a href="#home">Главная</a></li>
                <li><a href="#news">Новости</a></li><li><a href="#factions">Фракции</a></li><li><a href="#rules">Правила</a></li><li><a href="#map">Карта</a></li><li><a href="#forum">Форум</a></li><li><a href="#contacts">Контакты</a></li>
                <li><a href="#wiki">Wiki</a></li>
                <li><a href="#gallery">Фотоальбом</a></li>
                <li><a href="#mods">Модификации</a></li>
              </ul>
            </div>
            <div>
              <h4>Контакты администрации</h4>
              <ul>${contacts || '<li class="muted">Контакты выдаются администрацией сервера.</li>'}</ul>
            </div>
          </div>
          <div class="footer__bottom">
            <span>© ${new Date().getFullYear()} OneLife · Minecraft 1.21.1 · NeoForge</span>
            <span>Неофициальный проект, не связан с Mojang и Microsoft.</span>
          </div>
        </div>
      </footer>`;
    OneLife.checkImages(host);
  }
  OneLife.configReady.then(renderFooter);

  /* кнопка «Получить доступ» */
  OneLife.configReady.then((cfg) => {
    document.querySelectorAll('[data-access]').forEach((btn) => {
      if (cfg.accessUrl) { btn.href = cfg.accessUrl; btn.target = '_blank'; btn.rel = 'noopener noreferrer'; return; }
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        OneLife.toast('Обратитесь к администрации сервера, чтобы получить доступ.');
      });
    });
  });

})();

/* OneLife — шапка сайта */
(function () {
  'use strict';
  const host = document.getElementById('site-header');
  if (!host) return;
  const page = document.body.dataset.page;
  const LINKS = [
    { href: '#home', label: 'Главная', key: 'home' },{ href: '#news', label: 'Новости', key: 'news' },{ href: '#factions', label: 'Фракции', key: 'factions' },
    { href: '#wiki', label: 'Wiki', key: 'wiki' },{ href: '#gallery', label: 'Альбом', key: 'gallery' },{ href: '#mods', label: 'Моды', key: 'mods' },
    { href: '#rules', label: 'Правила', key: 'rules' },{ href: '#map', label: 'Карта', key: 'map' },{ href: '#forum', label: 'Форум', key: 'forum' },{ href: '#contacts', label: 'Контакты', key: 'contacts' },
  ];
  host.innerHTML = `
    <header class="site-header" id="siteHeader">
      <div class="site-header__inner">
        <a class="brand" href="#home" aria-label="OneLife — на главную">
          <span class="brand__icon media" data-ph="O"><img src="assets/logo/server-icon.png" alt="" data-fallback="logo"></span>
          <span class="brand__name">OneLife</span>
        </a>
        <nav class="nav" id="mainNav" aria-label="Основная навигация">
          ${LINKS.map((l) => `<a href="${l.href}" data-key="${l.key}">${l.label}</a>`).join('')}
        </nav>
        <a class="btn btn--dc hdr-dc" data-discord href="#contacts" target="_blank" rel="noopener noreferrer"><img src="assets/icons/discord.svg" alt="">Discord</a>
        <button class="nav-toggle" id="navToggle" type="button" aria-expanded="false" aria-controls="mainNav" aria-label="Открыть меню"><span></span><span></span><span></span></button>
      </div>
    </header>`;
  if (window.OneLife) window.OneLife.checkImages(host);

  const header = document.getElementById('siteHeader');
  const nav = document.getElementById('mainNav');
  const toggle = document.getElementById('navToggle');
  const links = [...nav.querySelectorAll('a')];
  const setActive = (key) => links.forEach((a) => a.classList.toggle('is-active', a.dataset.key === key));
  window.OneLife.setNav = setActive;
  setActive(page);

  const setOpen = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  };
  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
  document.addEventListener('click', (e) => { if (!header.contains(e.target)) setOpen(false); });

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { header.classList.toggle('is-scrolled', window.scrollY > 24); ticking = false; });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* на главной подсвечиваем «Фракции», когда раздел в зоне видимости */
  const factions = document.getElementById('factions');
  if (page === 'home' && factions && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (document.body.dataset.page !== 'home') return; if (en.isIntersecting) setActive('factions'); else if (window.scrollY < 200) setActive('home'); });
    }, { rootMargin: '-45% 0px -45% 0px' }).observe(factions);
  }
})();

/* OneLife — появление при прокрутке и параллакс */
(function () {
  'use strict';
  document.documentElement.classList.add('js');
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let io = null;
  if ('IntersectionObserver' in window && !reduced) {
    io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  }
  function reveal(root, stagger) {
    const items = (root || document).querySelectorAll('.reveal:not(.is-visible)');
    items.forEach((el, i) => {
      if (stagger) el.style.setProperty('--d', Math.min(i, 8) * 70 + 'ms');
      if (io) io.observe(el); else el.classList.add('is-visible');
    });
  }
  window.OneLife = window.OneLife || {};
  window.OneLife.reveal = reveal;
  reveal(document, false);

  const layer = document.querySelector('[data-parallax]');
  if (layer && !reduced) {
    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      if (y < window.innerHeight * 1.2) layer.style.transform = 'translate3d(0,' + (y * 0.28).toFixed(1) + 'px,0)';
      ticking = false;
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  }
})();

/* OneLife — фракции (данные приходят из /api/factions, папка assets/factions) */
(function () {
  'use strict';
  const { esc, api } = window.OneLife;
  const grid = document.getElementById('factionsGrid');
  if (!grid) return;

  function card(f) {
    const many = f.banners.length > 1;
    const href = f.wiki ? '#wiki/' + f.wiki.split('/').map(encodeURIComponent).join('/') : '';
    const imgs = f.banners.map((src, i) =>
      `<img src="${esc(src)}" alt="Баннер ${i + 1}: ${esc(f.title)}"${i ? '' : ' class="is-current"'} loading="lazy" data-fallback="banner">`).join('');
    const controls = many ? `
        <button type="button" class="faction-card__arrow faction-card__arrow--prev" data-step="-1" aria-label="Предыдущий баннер">‹</button>
        <button type="button" class="faction-card__arrow faction-card__arrow--next" data-step="1" aria-label="Следующий баннер">›</button>
        <div class="faction-card__dots">${f.banners.map((_, i) =>
          `<button type="button" data-index="${i}" aria-label="Баннер ${i + 1}"${i ? '' : ' aria-current="true"'}></button>`).join('')}</div>` : '';
    return `<div class="faction-card reveal">
      <div class="faction-card__gallery">
        <div class="faction-card__banner media${many ? ' is-gallery' : ''}" data-ph="Нет баннера">${imgs}</div>
        ${href ? `<a class="faction-card__link" href="${href}" aria-label="${esc(f.title)}: читать в Wiki"></a>` : ''}${controls}
      </div>
      <h3 class="faction-card__title">${href ? `<a href="${href}">${esc(f.title)}</a>` : esc(f.title)}</h3>
    </div>`;
  }

  /* перелистывание баннеров: стрелки, точки, свайп */
  function show(box, index) {
    const imgs = box.querySelectorAll('.faction-card__banner img');
    const i = (index + imgs.length) % imgs.length;
    imgs.forEach((img, k) => img.classList.toggle('is-current', k === i));
    box.querySelectorAll('.faction-card__dots button').forEach((d, k) => d.toggleAttribute('aria-current', k === i));
  }
  const current = (box) => [...box.querySelectorAll('.faction-card__banner img')].findIndex((img) => img.classList.contains('is-current'));

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('.faction-card__gallery button');
    if (!btn) return;
    const box = btn.closest('.faction-card__gallery');
    show(box, btn.dataset.step ? current(box) + Number(btn.dataset.step) : Number(btn.dataset.index));
  });
  let start = null;
  grid.addEventListener('touchstart', (e) => {
    const box = e.target.closest('.faction-card__gallery');
    start = box && { box, x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  grid.addEventListener('touchend', (e) => {
    if (!start || !start.box.querySelector('.faction-card__dots')) return;
    const dx = e.changedTouches[0].clientX - start.x, dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      show(start.box, current(start.box) + (dx < 0 ? 1 : -1));
      e.preventDefault(); // свайп не должен открывать статью
    }
    start = null;
  });

  api('/api/factions').then((list) => {
    if (!list.length) {
      grid.innerHTML = '<div class="state"><strong>Фракции пока не добавлены</strong>Создайте папку в <code>assets/factions/</code> с баннером и файлом <code>title.txt</code>.</div>';
      return;
    }
    grid.innerHTML = list.map(card).join('');
    // у карточек без баннера заглушка должна показываться сразу
    grid.querySelectorAll('.faction-card__banner').forEach((b) => { if (!b.querySelector('img')) b.classList.add('has-missing-img'); });
    window.OneLife.checkImages(grid);
    window.OneLife.reveal(grid, true);
  }).catch((e) => {
    grid.innerHTML = `<div class="state"><strong>Не удалось загрузить фракции</strong>${esc(e.message)}</div>`;
  });
})();

/* OneLife — каталог модов (data/mods/mods.json через /api/mods) */
(function () {
  'use strict';
  const { esc, api } = window.OneLife;
  const FIXED = ['Create', 'Create Addons', 'Транспорт', 'Технологии', 'Оптимизация', 'Библиотеки', 'Декоративные моды', 'Другие'];
  const grid = document.getElementById('modsGrid');
  const chipsEl = document.getElementById('modsChips');
  const countEl = document.getElementById('modsCount');
  const search = document.getElementById('modsSearch');
  const sortEl = document.getElementById('modsSort');
  const cmp = new Intl.Collator('ru', { numeric: true, sensitivity: 'base' }).compare;
  let mods = [], category = 'all';

  const catOf = (m) => m.category || 'Другие';

  function renderChips() {
    const present = new Set(mods.map(catOf));
    const extra = [...present].filter((c) => !FIXED.includes(c)).sort(cmp);
    const cats = [...FIXED.filter((c) => present.has(c)), ...extra];
    chipsEl.innerHTML = ['all', ...cats].map((c) =>
      `<button type="button" class="chip" data-cat="${esc(c)}" aria-pressed="${c === category}">${c === 'all' ? 'Все' : esc(c)}</button>`).join('');
  }

  function card(m) {
    const links = [
      m.curseforge ? `<a class="btn btn--small btn--cf" href="${esc(m.curseforge)}" target="_blank" rel="noopener noreferrer"><img src="assets/icons/curseforge.svg" alt="">CurseForge</a>` : '',
      m.modrinth ? `<a class="btn btn--small btn--mr" href="${esc(m.modrinth)}" target="_blank" rel="noopener noreferrer"><img src="assets/icons/modrinth.svg" alt="">Modrinth</a>` : '',
    ].join('');
    return `<article class="mod-card reveal">
      <div class="mod-card__top">
        <div class="mod-card__icon media${m.icon ? '' : ' has-missing-img'}" data-ph="MOD">${m.icon ? `<img src="${esc(m.icon)}" alt="" loading="lazy" data-fallback="mod">` : ''}</div>
        <div><h3>${esc(m.name)}</h3>
          <div class="mod-card__meta"><span class="tag">${esc(catOf(m))}</span>${m.version ? `<span class="tag tag--ver">${esc(m.version)}</span>` : ''}</div>
        </div>
      </div>
      ${m.description ? `<p>${esc(m.description)}</p>` : '<p></p>'}
      ${links ? `<div class="mod-card__links">${links}</div>` : ''}
    </article>`;
  }

  function render() {
    const q = search.value.trim().toLowerCase();
    let list = mods.filter((m) => (category === 'all' || catOf(m) === category) && (!q || m.name.toLowerCase().includes(q)));
    const s = sortEl.value;
    list.sort((a, b) => s === 'name-desc' ? cmp(b.name, a.name) : s === 'category' ? (cmp(catOf(a), catOf(b)) || cmp(a.name, b.name)) : cmp(a.name, b.name));
    countEl.textContent = mods.length ? `Найдено модов: ${list.length} из ${mods.length}` : '';
    if (!mods.length) {
      grid.innerHTML = '<div class="state"><strong>Список модов пока пуст</strong>Добавьте моды в файл <code>data/mods/mods.json</code>.</div>';
    } else if (!list.length) {
      grid.innerHTML = '<div class="state"><strong>Ничего не найдено</strong>Попробуйте изменить запрос или выбрать другую категорию.</div>';
    } else {
      grid.innerHTML = list.map(card).join('');
      window.OneLife.checkImages(grid);
      window.OneLife.reveal(grid, true);
    }
  }

  chipsEl.addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    category = b.dataset.cat;
    chipsEl.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
    render();
  });
  search.addEventListener('input', render);
  sortEl.addEventListener('change', render);

  api('/api/mods').then((data) => { mods = data; renderChips(); render(); })
    .catch((e) => { grid.innerHTML = `<div class="state"><strong>Не удалось загрузить моды</strong>${esc(e.message)}</div>`; countEl.textContent = ''; });
})();

/* OneLife — Wiki: категории, статьи, поиск. Маршрут хранится в location.hash: #категория/статья */
(function () {
  'use strict';
  const { esc, api, reduced } = window.OneLife;
  const $ = (id) => document.getElementById(id);
  const tree = $('wikiTree'), content = $('wikiContent'), crumbs = $('crumbs');
  const input = $('wikiSearch'), results = $('wikiResults'), sidebar = $('wikiSidebar'), toggle = $('wikiToggle');
  let index = null;

  const href = (id) => '#wiki/' + id.split('/').map(encodeURIComponent).join('/');
  const currentId = () => { try { return decodeURIComponent(location.hash.replace(/^#wiki\/?/, '')).replace(/^\/+|\/+$/g, ''); } catch (e) { return ''; } };
  const plural = (n) => { const m = n % 10, h = n % 100; return (m === 1 && h !== 11) ? 'статья' : (m >= 2 && m <= 4 && (h < 10 || h >= 20)) ? 'статьи' : 'статей'; };

  function renderTree(activeId) {
    const activeCat = activeId.split('/')[0];
    tree.innerHTML = index.categories.map((c) => `
      <details class="tree__cat"${c.id === activeCat ? ' open' : ''}>
        <summary>${esc(c.title)} <span>${c.articles.length}</span></summary>
        <ul>${c.articles.map((a) => `<li><a href="${href(a.id)}" class="${a.id === activeId ? 'is-active' : ''}">${esc(a.title)}</a></li>`).join('') || '<li class="tree__empty">Статей пока нет</li>'}</ul>
      </details>`).join('');
  }

  function setCrumbs(parts) {
    crumbs.innerHTML = [`<a href="#wiki">Wiki</a>`].concat(parts.map((p, i) =>
      i === parts.length - 1 ? `<span aria-current="page">${esc(p.label)}</span>` : `<a href="${p.href}">${esc(p.label)}</a>`))
      .join('<span class="sep">›</span>');
  }

  function empty(title, text) { return `<div class="state"><strong>${esc(title)}</strong>${text}</div>`; }

  function home() {
    setCrumbs([]);
    if (!index.categories.length) { content.innerHTML = empty('Wiki пока пуста', 'Добавьте файлы <code>.md</code> в папку <code>data/wiki/&lt;категория&gt;/</code>.'); return; }
    content.innerHTML = `<div class="cat-grid">${index.categories.map((c) => `
      <a class="cat-card" href="${href(c.id)}"><h3>${esc(c.title)}</h3><p>${c.articles.length} ${plural(c.articles.length)}</p></a>`).join('')}</div>
      ${index.total ? '' : '<div style="margin-top:1.2rem">' + empty('Статьи пока не добавлены', 'Положите файл <code>.md</code> в папку нужной категории, например <code>data/wiki/general/introduction.md</code>.') + '</div>'}`;
  }

  function category(id) {
    const c = index.categories.find((x) => x.id === id);
    if (!c) { setCrumbs([{ label: 'Не найдено' }]); content.innerHTML = empty('Категория не найдена', '<a href="#wiki">Вернуться на главную Wiki</a>'); return; }
    setCrumbs([{ label: c.title }]);
    content.innerHTML = `<h2 class="section__title" style="font-size:2.2rem">${esc(c.title)}</h2>` + (c.articles.length
      ? `<div class="cat-grid">${c.articles.map((a) => `<a class="cat-card" href="${href(a.id)}"><h3>${esc(a.title)}</h3></a>`).join('')}</div>`
      : empty('В этой категории пока нет статей', 'Добавьте файл <code>.md</code> в папку <code>data/wiki/' + esc(c.id) + '/</code>.'));
  }

  async function article(id) {
    content.innerHTML = '<div class="skeleton"></div>';
    let a;
    try { a = await api('/api/wiki/' + id.split('/').map(encodeURIComponent).join('/')); }
    catch (e) {
      if (id !== currentId()) return;
      const cat = index.categories.find((c) => c.id === id.split('/')[0]);
      setCrumbs([cat ? { label: cat.title, href: href(cat.id) } : { label: 'Wiki' }, { label: 'Статья не найдена' }]);
      content.innerHTML = empty(e.status === 404 ? 'Статья пока не добавлена' : 'Не удалось загрузить статью', e.status === 404 ? 'Её ещё не написали. <a href="#wiki">К списку категорий</a>' : esc(e.message));
      return;
    }
    if (id !== currentId()) return;
    setCrumbs([{ label: a.category.title, href: href(a.category.id) }, { label: a.title }]);
    document.title = a.title + ' — Wiki OneLife';
    const toc = a.toc.length > 1 ? `<aside class="toc" aria-label="Содержание"><h4>Содержание</h4><ul>${a.toc.map((t) => `<li class="lvl${t.level}"><a href="#${esc(t.id)}" data-scroll="${esc(t.id)}">${esc(t.text)}</a></li>`).join('')}</ul></aside>` : '';
    const pager = (a.prev || a.next) ? `<nav class="pager" aria-label="Соседние статьи">
      ${a.prev ? `<a class="prev" href="${href(a.prev.id)}"><small>← Предыдущая</small>${esc(a.prev.title)}</a>` : ''}
      ${a.next ? `<a class="next" href="${href(a.next.id)}"><small>Следующая →</small>${esc(a.next.title)}</a>` : ''}</nav>` : '';
    content.innerHTML = `<div class="article-wrap"><article class="article"><h1>${esc(a.title)}</h1><div class="prose">${a.html}</div>${pager}</article>${toc}</div>`;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  async function route() {
    const id = currentId();
    if (id.startsWith('h-')) return; // якорь внутри статьи
    document.title = 'Wiki — OneLife';
    renderTree(id);
    sidebar.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false');
    if (!id) return home();
    if (!id.includes('/')) return category(id);
    return article(id);
  }

  /* содержание и якоря: прокрутка без смены hash */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#h-"]');
    if (!a) return;
    e.preventDefault();
    const el = document.getElementById(a.getAttribute('href').slice(1));
    if (el) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  });

  /* поиск */
  let timer, seq = 0;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) { results.hidden = true; tree.hidden = false; return; }
    timer = setTimeout(async () => {
      const mine = ++seq;
      try {
        const list = await api('/api/wiki/search?q=' + encodeURIComponent(q));
        if (mine !== seq) return;
        const re = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
        results.innerHTML = list.length ? list.map((r) => `<li><a href="${href(r.id)}">${esc(r.title)}<small>${esc(r.category)}${r.snippet ? ' · ' + esc(r.snippet).replace(re, '<b>$1</b>') : ''}</small></a></li>`).join('')
          : '<li class="tree__empty">Ничего не найдено</li>';
      } catch (e) { results.innerHTML = `<li class="tree__empty">${esc(e.message)}</li>`; }
      results.hidden = false; tree.hidden = true;
    }, 250);
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { input.value = ''; results.hidden = true; tree.hidden = false; } });
  results.addEventListener('click', (e) => { if (e.target.closest('a')) { input.value = ''; results.hidden = true; tree.hidden = false; } });

  toggle.addEventListener('click', () => {
    const open = sidebar.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  let loading = false;
  window.OneLife.wikiRoute = () => {
    if (index) return route();
    if (loading) return;
    loading = true;
    api('/api/wiki').then((data) => { index = data; route(); })
      .catch((e) => { loading = false; content.innerHTML = empty('Не удалось загрузить Wiki', esc(e.message)); });
  };
})();

/* Альбом — обычная лента */
(function(){const {esc,api,toast}=window.OneLife,box=document.getElementById('feed'),lb=document.getElementById('lightbox'),img=document.getElementById('lbImg'),cap=document.getElementById('lbCap');
api('/api/gallery').then((list)=>{box.innerHTML=list.map((e)=>`<article class="shot">${e.image?`<img src="${esc(e.image)}" alt="${esc(e.title||'')}" loading="lazy">`:''}<div><h3>${esc(e.title||'')}</h3>${e.date?`<time>${esc(e.date)}</time>`:''}<p>${esc(e.description||'')}</p></div></article>`).join('')||'<p>Пока пусто</p>';}).catch((e)=>toast(e.message));
box.addEventListener('click',(e)=>{if(e.target.tagName!=='IMG')return;img.src=e.target.src;cap.textContent=e.target.alt;lb.hidden=false;});
lb.addEventListener('click',()=>{lb.hidden=true;});addEventListener('keydown',(e)=>{if(e.key==='Escape')lb.hidden=true;});
})();
/* OneLife — маршрутизатор разделов: #home, #factions, #wiki[/категория/статья], #gallery, #mods */
(function () {
  'use strict';
  const TITLES = { home: 'OneLife — политический Minecraft-сервер', wiki: 'Wiki — OneLife', gallery: 'Фотоальбом — OneLife', mods: 'Модификации — OneLife', news: 'Новости — OneLife', factions: 'Фракции — OneLife', rules: 'Правила — OneLife', contacts: 'Контакты — OneLife', map: 'Карта — OneLife', forum: 'Форум — OneLife' };
  let current = null;
  function parse() {
    const first = location.hash.replace(/^#\/?/, '').split('/')[0];
    if (['wiki','gallery','mods','news','factions','rules','contacts','map','forum'].includes(first)) return { view: first };
    if (first === 'connect') return { view: 'home', anchor: first };
    if (first.indexOf('h-') === 0) return null; // якорь внутри статьи
    return { view: 'home' };
  }
  function show() {
    const r = parse(); if (!r) return;
    const changed = r.view !== current;
    if (changed) {
      current = r.view;
      document.querySelectorAll('[data-view]').forEach((el) => { el.hidden = el.dataset.view !== current; });
      document.body.dataset.page = current;
      window.OneLife.view = current;
      document.title = TITLES[current];
      if (window.OneLife.setNav) window.OneLife.setNav(current);
    }
    if (current === 'wiki' && window.OneLife.wikiRoute) window.OneLife.wikiRoute();
    if (r.anchor) { const el = document.getElementById(r.anchor); if (el) el.scrollIntoView(); }
    else if (changed || current === 'home') window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', show);
  show();
})();

  
/* OneLife — страницы из txt-файлов (data/*.txt). Строки с # не показываются. */
(function(){'use strict';
const esc=(t)=>String(t).replace(/[&<>"]/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const safe=(u)=>/^(https?:\/\/|mailto:)/i.test(u||'')?u:'';
const get=(p)=>fetch(p).then((r)=>r.ok?r.text():'').catch(()=>'');
const lines=(t)=>t.replace(/^\uFEFF/,'').split(/\r?\n/).map((l)=>l.trim()).filter((l)=>l&&l[0]!=='#');
const $=(id)=>document.getElementById(id);
const empty=(m)=>`<div class="empty">${m}</div>`;
const parseNews=(t)=>t.replace(/^\uFEFF/,'').split(/^---\s*$/m).map((b)=>{const l=b.split(/\r?\n/).filter((x)=>x.trim()&&x.trim()[0]!=='#');if(!l.length)return null;const [d,...h]=l[0].split('|');return h.length?{d:d.trim(),h:h.join('|').trim(),p:l.slice(1).join('\n')}:{d:'',h:l[0],p:l.slice(1).join('\n')};}).filter(Boolean);
const newsCard=(n)=>`<article class="card"><time>${esc(n.d)}</time><h3>${esc(n.h)}</h3><p>${esc(n.p)}</p></article>`;
const ol=(a)=>a.map((x)=>`<li>${esc(x)}</li>`).join('');
Promise.all(['news','courts','rules','radmin','socials','contacts','vote','map','forum'].map((n)=>get('data/'+n+'.txt'))).then(([nw,cr,ru,rd,so,co,vo,mp,fo])=>{
  const news=parseNews(nw);
  $('homeNews').innerHTML=news.length?news.slice(0,3).map(newsCard).join(''):empty('Новостей пока нет. Добавьте их в data/news.txt.');
  $('newsList').innerHTML=news.length?news.map(newsCard).join(''):empty('Новостей пока нет.');
  const c=lines(cr).map((l)=>l.split('|').map((x)=>x.trim()));
  $('courts').innerHTML=c.length?c.map((x)=>`<p><b>${esc(x[0])}</b><br><span style="color:var(--c-muted)">${esc(x[1]||'')}</span></p>`).join(''):'<p style="color:var(--c-muted)">Сейчас судебных дел нет.</p>';
  const r=lines(ru);
  $('rulesList').innerHTML=r.length?ol(r):empty('Правила пока не добавлены (data/rules.txt).');
  $('homeRules').innerHTML=ol(r.slice(0,5));
  const g=lines(rd);
  $('radmin').innerHTML=g.length?ol(g):empty('Инструкция пока пустая (data/radmin.txt).');
  const s=lines(so).map((l)=>{const i=l.indexOf('=');return i>0?[l.slice(0,i).trim(),l.slice(i+1).trim()]:null;}).filter(Boolean);
  document.querySelectorAll('[data-socials]').forEach((h)=>{h.innerHTML=s.length?s.map(([n,u])=>`<a ${/discord/i.test(n)?'class="btn btn--dc"':''} href="${esc(safe(u)||'#')}" target="_blank" rel="noopener noreferrer"><img src="assets/icons/${/discord/i.test(n)?'discord.svg':encodeURIComponent(n)+'.png'}" alt="" onerror="this.remove()">${esc(n)}</a>`).join(''):empty('Добавьте ссылки в data/socials.txt.');});
  const dc=s.find(([n])=>/discord|^dc$/i.test(n));
  document.querySelectorAll('[data-discord]').forEach((a)=>{if(dc&&safe(dc[1]))a.href=dc[1];else a.addEventListener('click',(e)=>{e.preventDefault();location.hash='#contacts';});});
  const ct=lines(co).map((l)=>l.split('|').map((x)=>x.trim()));
  $('contactsList').innerHTML=ct.length?ct.map(([role,nick,u])=>`<div class="card"><h3>${esc(nick||role)}</h3><p>${esc(role)}</p>${safe(u)?`<p><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">Написать</a></p>`:''}</div>`).join(''):empty('Контакты пока не добавлены (data/contacts.txt).');
  const v=lines(vo);
  if(v.length){const q=$('vote');q.hidden=false;q.innerHTML=`<h3>Голосование</h3><p>${esc(v[0])}</p>${v.length>2?`<ul>${v.slice(2).map((x)=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${safe(v[1])?`<a class="btn" href="${esc(v[1])}" target="_blank" rel="noopener noreferrer">Проголосовать</a>`:''}`;}
  const m=lines(mp)[0];
  const f=lines(fo);
  $('forumBox').innerHTML=f.length&&safe(f[0])?`<p style="color:var(--c-muted)">${esc(f.slice(1).join(' ')||'Обсуждения, предложения и жалобы.')}</p><a class="btn" href="${esc(f[0])}" target="_blank" rel="noopener noreferrer">Перейти на форум</a>`:empty('Укажите ссылку на форум в data/forum.txt (GitHub Discussions или канал-форум в Discord).');
});
})();
