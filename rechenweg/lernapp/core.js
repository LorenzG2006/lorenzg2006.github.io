/* Beweis und Bit – Kern: Rendering, Navigation, Quiz.
   Werkzeuge registrieren sich mit BB.tool(id, {title, blurb, sections, mount(root, api)}). */
(function () {
  'use strict';
  const C = window.BB_CONTENT;
  const store = {
    get(k, d) { try { const v = localStorage.getItem('bb:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('bb:' + k, JSON.stringify(v)); } catch (e) { /* ohne Speicher weiter */ } },
  };

  // ---------- Hilfen ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) el.append(k instanceof Node ? k : document.createTextNode(String(k)));
    return el;
  }
  function tex(src, display) {
    if (!window.katex) return `<code>${esc(src)}</code>`;
    try {
      return katex.renderToString(src, { displayMode: !!display, output: 'mathml', throwOnError: false, strict: 'ignore' });
    } catch (e) { return `<code>${esc(src)}</code>`; }
  }

  // Markdown mit Formeln. mode 'kramdown': $$…$$ inline, abgesetzt wenn allein im Absatz.
  // mode 'tex' (Standard für Quiz, Werkzeuge): $…$ inline, $$…$$ abgesetzt.
  function md(src, mode = 'tex', opts = {}) {
    const maths = [];
    const keep = (t, d) => { maths.push([t, d]); return `\u0000M${maths.length - 1}\u0000`; };
    let s = String(src);
    // Code-Spans/-Blöcke vor Formel-Erkennung schützen
    const codes = [];
    s = s.replace(/```[\s\S]*?```|`[^`\n]+`/g, (m) => { codes.push(m); return `\u0000C${codes.length - 1}\u0000`; });
    if (mode === 'kramdown') {
      s = s.replace(/\$\$([\s\S]+?)\$\$/g, (m, t) => keep(t.trim(), null));
    } else {
      s = s.replace(/\$\$([\s\S]+?)\$\$/g, (m, t) => keep(t.trim(), true))
        .replace(/\\\[([\s\S]+?)\\\]/g, (m, t) => keep(t.trim(), true))
        .replace(/\\\(([\s\S]+?)\\\)/g, (m, t) => keep(t.trim(), false))
        .replace(/(^|[^\\$])\$([^$\n]+?)\$/g, (m, pre, t) => pre + keep(t.trim(), false));
    }
    if (opts.escapeHtml) s = s.replace(/</g, '&lt;');
    s = s.replace(/\u0000C(\d+)\u0000/g, (m, i) => codes[+i]);
    let html = window.marked ? marked.parse(s, { gfm: true, breaks: !!opts.breaks }) : `<p>${esc(s)}</p>`;
    // allein stehende Formel-Absätze werden abgesetzt
    html = html.replace(/<p>\s*\u0000M(\d+)\u0000\s*<\/p>/g, (m, i) => {
      const [t, d] = maths[+i];
      return d === false ? m : `<div class="mdisp">${tex(t, true)}</div>`;
    });
    html = html.replace(/\u0000M(\d+)\u0000/g, (m, i) => {
      const [t, d] = maths[+i];
      return d ? `<div class="mdisp">${tex(t, true)}</div>` : tex(t, false);
    });
    html = html.replace(/<table>/g, '<div class="tablewrap"><table>').replace(/<\/table>/g, '</table></div>');
    return html;
  }

  // ---------- Register ----------
  const BB = (window.BB = {
    tools: {}, quiz: {}, esc, h, tex, md, store,
    tool(id, def) { this.tools[id] = Object.assign({ id }, def); },
    addQuiz(sectionId, items) { (this.quiz[sectionId] ||= []).push(...items); },
  });
  const api = { h, tex, md, esc, store };

  // ---------- Zustand & Navigation ----------
  const COURSE_IDS = Object.keys(C);
  const state = { course: COURSE_IDS[0], section: null, tab: 'text' };
  const allSections = () => COURSE_IDS.flatMap((k) => C[k].sections);
  const byId = (id) => allSections().find((s) => s.id === id);
  const courseOf = (id) => (C[id.split('-')[0]] ? id.split('-')[0] : COURSE_IDS[0]);
  const firstStoff = (c) => (C[c].sections.find((s) => s.kind === 'stoff') || C[c].sections[0]).id;
  const toolsFor = (id) => Object.values(BB.tools).filter((t) => (t.sections || []).includes(id));
  const quizFor = (id) => BB.quiz[id] || [];
  const read = store.get('read', {});

  function shortNum(s) {
    const m = s.id.match(/-(\d+(?:\.\d+)?)$/);
    if (m) return m[1];
    return { ueberblick: '◦', quellen: 'A1', lernplan: 'A2', werkzeug: 'B0', checkliste: '✓', selbsttest: '?', offen: '…' }[s.id.split('-')[1]] || '·';
  }
  function navTitle(s) { return s.title.replace(/^\d+(?:\.\d+)?\s+/, '').replace(/^Teil A\d – /, ''); }

  function renderNav() {
    const c = C[state.course];
    document.body.dataset.course = state.course;
    document.getElementById('courseLong').textContent = c.long;
    for (const b of document.querySelectorAll('.course-switch button')) b.setAttribute('aria-pressed', String(b.dataset.course === state.course));
    const groups = [
      ['Organisation', c.sections.filter((s) => s.kind === 'orga' && !['checkliste', 'selbsttest', 'offen'].some((k) => s.id.endsWith(k)))],
      ['Stoff', c.sections.filter((s) => s.kind === 'stoff')],
      ['Prüfen', c.sections.filter((s) => ['checkliste', 'selbsttest', 'offen'].some((k) => s.id.endsWith(k)))],
    ];
    const nav = document.getElementById('nav');
    nav.replaceChildren(...groups.map(([name, list]) => h('div', { class: 'nav-group' }, h('h3', null, name),
      list.map((s) => {
        const nt = toolsFor(s.id).length, nq = quizFor(s.id).length;
        const meta = [nt ? `${nt}W` : '', nq ? `${nq}Q` : ''].filter(Boolean).join(' ');
        return h('button', {
          type: 'button', class: 'nav-item' + (read[s.id] ? ' done' : ''), 'aria-current': s.id === state.section ? 'page' : null,
          title: `${s.title}${nt ? ` · ${nt} Werkzeuge` : ''}${nq ? ` · ${nq} Quizfragen` : ''}`,
          onclick: () => go(s.id),
        }, h('span', { class: 'num' }, shortNum(s)), h('span', null, navTitle(s)), h('span', { class: 'meta' }, meta));
      }))));
  }

  function go(id, tab) {
    const s = byId(id) || byId(firstStoff(COURSE_IDS[0]));
    state.course = courseOf(s.id);
    state.section = s.id;
    state.tab = tab || 'text';
    store.set('last', s.id);
    store.set('last-' + state.course, s.id);
    if (location.hash !== '#' + s.id) history.replaceState(null, '', '#' + s.id);
    document.getElementById('rail').classList.remove('open');
    renderNav();
    renderSection();
    document.getElementById('main').scrollIntoView({ block: 'start' });
    window.scrollTo(0, 0);
  }

  function renderSection() {
    const s = byId(state.section);
    const c = C[state.course];
    const tools = toolsFor(s.id), quiz = quizFor(s.id);
    document.getElementById('mobileTitle').textContent = `${c.title} · ${navTitle(s)}`;
    const tabs = [['text', 'Erklärung', null], ['tools', 'Werkzeuge', tools.length], ['quiz', 'Quiz', quiz.length]].filter(([k, , n]) => k === 'text' || n || k === 'quiz' && s.kind === 'stoff');
    if (!tabs.find(([k]) => k === state.tab)) state.tab = 'text';
    const head = h('div', { class: 'chapter-head' },
      h('div', { class: 'eyebrow' }, `${c.title} · ${s.kind === 'stoff' ? 'Stoff ' + shortNum(s) : navTitle(s)}`),
      h('h1', null, navTitle(s)),
      s.kind === 'stoff' ? h('p', null, [tools.length ? `${tools.length} Werkzeug${tools.length > 1 ? 'e' : ''}` : '', quiz.length ? `${quiz.length} Quizfragen` : ''].filter(Boolean).join(' · ') || c.long) : null);
    const tabBar = h('div', { class: 'tabs', role: 'tablist' }, tabs.map(([k, label, n]) => h('button', {
      type: 'button', role: 'tab', 'aria-selected': String(state.tab === k), onclick: () => { state.tab = k; renderSection(); },
    }, label, n ? h('span', { class: 'count' }, n) : null)));
    let body;
    if (state.tab === 'tools') body = renderTools(tools);
    else if (state.tab === 'quiz') body = renderQuiz(s, quiz);
    else body = renderText(s, tools, quiz);
    const list = c.sections, i = list.indexOf(s);
    const pager = h('div', { class: 'pager' },
      i > 0 ? h('button', { class: 'btn ghost', type: 'button', onclick: () => go(list[i - 1].id) }, '← ' + navTitle(list[i - 1])) : h('span'),
      i < list.length - 1 ? h('button', { class: 'btn ghost', type: 'button', onclick: () => { markRead(s.id); go(list[i + 1].id); } }, navTitle(list[i + 1]) + ' →') : h('span'));
    document.getElementById('sheet').replaceChildren(head, tabBar, body, pager);
  }

  function markRead(id) { read[id] = true; store.set('read', read); }

  function renderText(s, tools, quiz) {
    const prose = h('div', { class: 'prose', html: md(s.md, 'kramdown') });
    // Interne Anker auf andere Kapitel
    for (const a of prose.querySelectorAll('a[href^="#"]')) a.addEventListener('click', (e) => { const id = a.getAttribute('href').slice(1); if (byId(id)) { e.preventDefault(); go(id); } });
    for (const a of prose.querySelectorAll('a[href^="http"]')) { a.target = '_blank'; a.rel = 'noopener'; }
    const actions = h('div', { class: 'row' },
      tools.length ? h('button', { class: 'btn', type: 'button', onclick: () => { state.tab = 'tools'; renderSection(); } }, `Werkzeuge öffnen (${tools.length})`) : null,
      quiz.length ? h('button', { class: 'btn secondary', type: 'button', onclick: () => { markRead(s.id); state.tab = 'quiz'; renderSection(); } }, `Quiz starten (${quiz.length})`) : null,
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { markRead(s.id); renderNav(); } }, read[s.id] ? 'Gelesen ✓' : 'Als gelesen markieren'));
    return h('div', { class: 'panel' }, prose, h('hr', { style: { border: 0, borderTop: '1px solid var(--line)', margin: '24px 0 16px' } }), actions);
  }

  function renderTools(tools) {
    return h('div', { style: { display: 'flex', flexDirection: 'column', gap: '18px' } }, tools.map((t) => {
      const root = h('div', { class: 'tool' });
      const card = h('section', { class: 'tool-card' },
        h('header', null, h('div', null, h('h2', null, t.title), t.blurb ? h('p', null, t.blurb) : null)), root);
      try { t.mount(root, api); } catch (e) { root.append(h('p', { class: 'bad' }, 'Werkzeug konnte nicht starten: ' + e.message)); console.error(e); }
      return card;
    }));
  }

  // ---------- Quiz ----------
  function renderQuiz(s, items) {
    const scores = store.get('quiz', {});
    const wrap = h('div', { class: 'quiz' });
    const bar = h('div', { class: 'scorebar' });
    let right = 0, answered = 0;
    const updateBar = () => {
      bar.replaceChildren(h('span', null, `${answered} von ${wrap.querySelectorAll('.q').length} beantwortet, ${right} richtig`),
        scores[s.id] ? h('span', { class: 'muted' }, `Bestwert bisher: ${scores[s.id].best} %`) : null);
    };
    const addQ = (q0, src) => {
      // Antworten mischen, damit die richtige nicht immer an derselben Stelle steht
      const order = q0.a.map((_, i) => i).sort(() => Math.random() - 0.5);
      const q = { ...q0, a: order.map((i) => q0.a[i]), c: order.indexOf(q0.c) };
      const qEl = h('div', { class: 'q' }, h('div', { class: 'qtext', html: md(q.q) }));
      const why = h('div', { class: 'why', hidden: true, html: md(q.why || '') });
      const opts = h('div', { class: 'opts' }, q.a.map((txt, i) => h('button', {
        type: 'button', class: 'opt', html: md(txt).replace(/^<p>|<\/p>\s*$/g, ''),
        onclick: (e) => {
          const btns = opts.querySelectorAll('.opt');
          btns.forEach((b, j) => { b.disabled = true; if (j === q.c) b.classList.add('right'); });
          if (i !== q.c) e.currentTarget.classList.add('wrong'); else right++;
          answered++; why.hidden = false;
          const total = wrap.querySelectorAll('.q').length;
          if (answered === total) {
            const pct = Math.round((100 * right) / total);
            scores[s.id] = { best: Math.max(pct, scores[s.id]?.best || 0) }; store.set('quiz', scores);
          }
          updateBar();
        },
      })));
      qEl.append(opts, why, src ? h('div', { class: 'src' }, src) : null);
      wrap.append(qEl);
    };
    items.forEach((q) => addQ(q));
    updateBar();
    if (!items.length) wrap.append(h('p', { class: 'tool-empty' }, 'Für dieses Kapitel gibt es noch keine festen Fragen.'));
    return h('div', { class: 'quiz' }, bar, wrap);
  }


  BB.start = function () {
    const sw = document.querySelector('.course-switch');
    sw.replaceChildren(...COURSE_IDS.map((c) => h('button', {
      type: 'button', 'data-course': c, 'aria-pressed': 'false', title: C[c].long + (C[c].nr ? ` (${C[c].nr})` : ''),
      onclick: () => { const last = store.get('last-' + c, null); go(last && byId(last) ? last : firstStoff(c)); },
    }, C[c].title)));
    document.getElementById('menuBtn').onclick = () => document.getElementById('rail').classList.toggle('open');
    window.addEventListener('hashchange', () => { const id = location.hash.slice(1); if (byId(id) && id !== state.section) go(id); });
    const hashId = location.hash.slice(1);
    const start = byId(hashId) ? hashId : store.get('last', null);
    go(start && byId(start) ? start : firstStoff(COURSE_IDS[0]));
  };
})();
