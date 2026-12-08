/**
 * modules/shellRS8.js — [Shell RS8] Оболонка StudyPlanner у стилі Windows 11:
 *  • меню «Пуск» (Alt+S): пошук програм, документів, презентацій, студентів і команд; закріплені програми; рекомендовані файли; профіль і ролі;
 *  • Центр сповіщень (Alt+N): швидкі налаштування, календар, історія сповіщень і найближчі терміни;
 *  • Екран блокування (Alt+L, автоблокування з налаштувань): годинник, дата, шпалери, святкове привітання, наступна пара.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41, власник проєкту StudyPlanner).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const h = (t, a, k) => SP.DOM.h(t, a, k);
  const AI = (id, s) => (SP.AppIcons && SP.AppIcons.has(id) ? SP.AppIcons.el(id, s) : h('span', { text: '▫️' }));
  const NOTIF_KEY = 'studyplanner.notifications';

  /* ==========================================================================
     Дані: програми, документи, студенти
     ========================================================================== */
  const go = (hash) => { if ((global.location.hash || '#/') === hash) { if (SP.appRoute) SP.appRoute(); } else global.location.hash = hash; };
  const tab = (id, tool) => () => { if (SP.TeacherView && SP.TeacherView.openTab) SP.TeacherView.openTab(id, tool); else go('#/teacher'); };
  /* id — унікальний ідентифікатор програми; ico — назва піктограми в SP.AppIcons (за замовчуванням = id) */
  const APPS = [
    { id: 'word', name: 'Word', sub: 'Документи', kw: 'word ворд документ текст docx', run: () => go('#/docs') },
    { id: 'ppt', name: 'PowerPoint', sub: 'Презентації', kw: 'powerpoint слайди презентація pptx', run: () => go('#/slides') },
    { id: 'paint', name: 'Paint', sub: 'Малювання', kw: 'paint малювати схема', run: tab('studio', 'paint') },
    { id: 'docs', name: 'Документи A4', sub: 'Таблиці й друк', kw: 'документи a4 таблиці відомість', run: tab('studio', 'docs') },
    { id: 'notepad', name: 'Блокнот', sub: 'Швидкий текст', kw: 'блокнот notepad нотатка txt', run: tab('studio', 'notepad') },
    { id: 'gradebook', name: 'Журнал', sub: 'Оцінки ECTS', kw: 'журнал оцінки бали ects графа', run: tab('gradebook') },
    { id: 'lms', name: 'Призначення', sub: 'Тести, ДЗ, лекції', kw: 'призначення тест дз домашнє лекція практична lms', run: tab('lms') },
    { id: 'stats', name: 'Статистика', sub: 'Графіки', kw: 'статистика графіки рейтинг', run: tab('stats') },
    { id: 'schedule', name: 'Розклад', sub: 'Пари тижня', kw: 'розклад пари тиждень чисельник знаменник', run: tab('governance') },
    { id: 'clock', name: 'Годинник', sub: 'Таймер і дзвінки', kw: 'годинник таймер дзвінки секундомір', run: tab('chrono') },
    { id: 'classroom', name: 'Перекличка', sub: 'Присутність', kw: 'перекличка присутність опитування рулетка', run: tab('classroom') },
    { id: 'calendar', name: 'Календар', sub: 'Місяць і події', kw: 'календар місяць події терміни свята', run: tab('calendar') },
    { id: 'attendance', name: 'Відвідуваність', sub: 'Журнал Н / ✓', kw: 'відвідуваність журнал пропуски н присутність', run: tab('attendance') },
    { id: 'exams', name: 'Білети', sub: 'Курсові, грамоти', kw: 'білети екзамен курсові грамоти', run: tab('exams') },
    { id: 'pairlog', name: 'Вичитка пар', sub: 'Облік проведених пар', kw: 'вичитка пари години навантаження облік проведено журнал заміна перенесено', run: tab('pairlog') },
    { id: 'widgets', name: 'Віджети', sub: 'Пари, терміни, фокус', kw: 'віджети widgets панель таймер нотатка alt+w', run: () => { if (SP.Widgets) SP.Widgets.open(); } },
    { id: 'lessonplan', name: 'План заняття', sub: 'Етапи й таймер пари', kw: 'план заняття конспект урок етапи провести таймер', run: () => { if (SP.LessonPlanner) SP.LessonPlanner.open(); } },
    { id: 'radar', name: 'Ризик-радар', sub: 'Студенти під ризиком', kw: 'ризик радар неуспішність заборгованість боржники попередження', run: () => { if (SP.RiskRadar) SP.RiskRadar.open(); } },
    { id: 'files', name: 'Матеріали', sub: 'Лекції й КР (архів)', kw: 'матеріали файли архів лекції кр методички', run: tab('assignments') },
    { id: 'events', name: 'Конференції', sub: 'Конкурси й практика', kw: 'конференції практика конкурси олімпіади події', run: tab('events') },
    { id: 'grades', name: 'Мої оцінки', sub: 'Студент', kw: 'оцінки студент gpa', run: () => go('#/grades') },
    { id: 'notes', name: 'Картки', sub: 'Флеш-картки', kw: 'картки flashcards повторення', run: () => go('#/flashcards') },
    { id: 'analytics', name: 'Аналітика', sub: 'Мої завдання', kw: 'аналітика продуктивність завдання графіки', run: () => go('#/analytics') },
    { id: 'ecosystem', name: 'Портфоліо', sub: 'Проєкти автора', kw: 'портфоліо проєкти резюме', run: () => go('#/portfolio') },
    { id: 'themes', name: 'Теми', sub: '20 тем оформлення', kw: 'теми оформлення кольори вигляд', run: () => go('#/themes') },
    { id: 'console', name: 'Консоль', sub: 'Dev & логи', kw: 'консоль термінал dev логи', run: () => { if (SP.DevConsole) SP.DevConsole.openModal(/^#\/owner/.test(global.location.hash) ? 'owner' : 'teacher'); } },
    { id: 'settings', name: 'Налаштування', sub: 'Центр налаштувань', kw: 'налаштування settings тема шрифт', run: () => { if (SP.Settings) SP.Settings.open(); } },
    { id: 'xmas_tree', name: 'Листівка', sub: 'Христос Народився!', kw: 'різдво свята листівка привітання сніг', run: () => { if (SP.Winter) SP.Winter.showGreeting(true); } }
  ];
  /* закріплені програми (порядок і склад зберігаються в налаштуваннях) */
  /* Версія схеми закріплених програм зберігається окремим ключем (SP.Prefs зберігає лише відомі налаштування) */
  const PIN_V_KEY = 'studyplanner.shellPinnedV';
  const pinV = () => { try { return Number(global.localStorage.getItem(PIN_V_KEY)) || 0; } catch (e) { return 3; } };
  const setPinV = (v) => { try { global.localStorage.setItem(PIN_V_KEY, String(v)); } catch (e) { /* */ } };
  const getPinned = () => {
    let saved = SP.Prefs ? SP.Prefs.get('shell.pinned') : null;
    saved = Array.isArray(saved) ? saved.slice() : null;
    if (saved && pinV() < 3) {
      if (pinV() < 2) {
        /* міграція з ранніх збірок v7.3.8: id «schedule» було двічі (Розклад і Календар), а «calendar» означав Відвідуваність */
        let seenSched = false;
        saved = saved.map((id) => { if (id === 'schedule') { if (seenSched) return 'calendar'; seenSched = true; return id; } if (id === 'calendar') return 'attendance'; return id; });
        ['files', 'events', 'analytics', 'themes'].forEach((id) => { if (saved.indexOf(id) === -1) saved.push(id); });
      }
      /* v7.4.0: нові програми — одразу після Paint */
      const add = ['widgets', 'lessonplan', 'radar'].filter((id) => saved.indexOf(id) === -1);
      const at = Math.min(saved.length, Math.max(0, saved.indexOf('paint') + 1) || 3);
      saved.splice.apply(saved, [at, 0].concat(add));
      if (SP.Prefs) SP.Prefs.set('shell.pinned', saved);
      setPinV(3);
    } else if (!saved && pinV() < 3) setPinV(3);
    if (saved && pinV() < 4) {
      /* v7.4.2: «Вичитка пар» — поруч із «Журналом» */
      if (saved.indexOf('pairlog') === -1) { const j = saved.indexOf('gradebook'); saved.splice(j === -1 ? saved.length : j + 1, 0, 'pairlog'); }
      if (SP.Prefs) SP.Prefs.set('shell.pinned', saved);
      setPinV(4);
    } else if (!saved && pinV() < 4) setPinV(4);
    const ids = saved ? saved.filter((id, i) => saved.indexOf(id) === i && APPS.some((a) => a.id === id)) : APPS.map((a) => a.id);
    return ids.map((id) => APPS.find((a) => a.id === id));
  };
  const setPinned = (ids) => { setPinV(4); if (SP.Prefs) SP.Prefs.set('shell.pinned', ids); };
  const ROLES = [
    { id: 'student', ico: 'students', name: 'Студент К-41', sub: 'Кабінет студента', hash: '#/' },
    { id: 'teacher', ico: 'classroom', name: 'Солонинко Н. М.', sub: 'Кабінет викладача', hash: '#/teacher' },
    { id: 'owner', ico: 'governance', name: 'Максим Ковалишин', sub: 'Кабінет власника', hash: '#/owner' }
  ];
  const currentRole = () => (/^#\/teacher/.test(global.location.hash || '') ? 'teacher' : /^#\/owner/.test(global.location.hash || '') ? 'owner' : 'student');
  const readJson = (k, d) => { try { const v = JSON.parse(global.localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  function recentFiles() {
    const words = (SP.WordProcessor && SP.WordProcessor.load ? SP.WordProcessor.load() : readJson('studyplanner.wordDocs', [])) || [];
    const decks = (SP.PresentationsStudio && SP.PresentationsStudio.load ? SP.PresentationsStudio.load() : readJson('studyplanner.presentations', [])) || [];
    return words.map((d) => ({ kind: 'word', id: d.id, title: d.title, at: d.updatedAt, text: String(d.html || '').replace(/<[^>]+>/g, ' ') }))
      .concat(decks.map((d) => ({ kind: 'ppt', id: d.id, title: d.title, at: d.updatedAt || d.createdAt, text: (d.slides || []).map((s) => (s.title || '') + ' ' + (s.body || '')).join(' ') })))
      .sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  }
  function openFile(f) {
    if (f.kind === 'word' && SP.WordProcessor) { const was = global.location.hash === '#/docs'; SP.WordProcessor.openDocument(f.id); if (was && SP.appRoute) SP.appRoute(); }
    else if (f.kind === 'ppt' && SP.PresentationsStudio) { const was = global.location.hash === '#/slides'; SP.PresentationsStudio.openDeck(f.id); if (was && SP.appRoute) SP.appRoute(); }
  }
  function students() {
    try { const st = SP.TeacherView && SP.appStorage ? SP.TeacherView.getTeacherStore(SP.appStorage) : null; return (st && st.students) || []; } catch (e) { return []; }
  }
  const fmtAgo = (iso) => {
    if (!iso) return '';
    const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 1) return 'щойно'; if (m < 60) return m + ' хв тому'; if (m < 1440) return Math.round(m / 60) + ' год тому';
    return new Date(iso).toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' });
  };

  /* ==========================================================================
     Меню «Пуск»
     ========================================================================== */
  let startEl = null;
  function closeAll() { closeStart(); closeNotif(); }
  function openStart() {
    if (startEl) { closeStart(); return; }
    closeNotif();
    const search = h('input', { type: 'search', class: 'st-search', placeholder: 'Пошук програм, документів, студентів…', 'aria-label': 'Пошук у меню Пуск', autocomplete: 'off', spellcheck: 'false' });
    const body = h('div', { class: 'st-body' });
    const RQ_KEY = 'studyplanner.startRecentQ';
    const recentQ = () => { try { return JSON.parse(global.localStorage.getItem(RQ_KEY) || '[]').slice(0, 6); } catch (e) { return []; } };
    const pushQ = (q) => { q = (q || '').trim(); if (q.length < 2) return; try { global.localStorage.setItem(RQ_KEY, JSON.stringify([q].concat(recentQ().filter((x) => x.toLowerCase() !== q.toLowerCase())).slice(0, 6))); } catch (e) {} };
    let scope = 'all';
    const SCOPES = [['all', 'Усе'], ['apps', 'Програми'], ['files', 'Документи'], ['people', 'Студенти']];
    const svgIco = (html, cls) => { const sp = h('span', { class: cls, 'aria-hidden': 'true' }); sp.innerHTML = html; return sp; };
    const icoSearch = svgIco('<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>', 'st-search-ico');
    const clearBtn = h('button', { type: 'button', class: 'st-search-clear', title: 'Очистити (Esc)', 'aria-label': 'Очистити пошук', onclick: () => { search.value = ''; syncBox(); paintHome(); search.focus(); } });
    clearBtn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    const kbdHint = h('span', { class: 'st-search-kbd', title: 'Відкрити палітру команд', onclick: (e) => { e.preventDefault(); const q = search.value.trim(); closeStart(); if (SP.CommandPalette && SP.CommandPalette.open) SP.CommandPalette.open(q); } }, [h('kbd', { text: 'Ctrl' }), h('kbd', { text: 'K' })]);
    const scopeBar = h('div', { class: 'st-scopes', role: 'tablist', 'aria-label': 'Де шукати' });
    const paintScopes = () => {
      scopeBar.textContent = '';
      SCOPES.forEach(([id, label]) => scopeBar.appendChild(h('button', { type: 'button', role: 'tab', 'aria-selected': String(scope === id), class: 'st-scope' + (scope === id ? ' is-on' : ''), text: label, onclick: () => { scope = id; paintScopes(); const q = search.value.trim(); if (q) paintSearch(q); else paintHome(); search.focus(); } })));
    };
    const searchBox = h('label', { class: 'st-search-box' }, [icoSearch, search, clearBtn, kbdHint]);
    const syncBox = () => { const has = !!search.value; searchBox.classList.toggle('has-q', has); scopeBar.classList.toggle('is-shown', has); };
    const hl = (text, q) => {
      text = String(text == null ? '' : text); const i = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
      const frag = doc.createDocumentFragment();
      if (i === -1) { frag.appendChild(doc.createTextNode(text)); return frag; }
      frag.appendChild(doc.createTextNode(text.slice(0, i))); frag.appendChild(h('mark', { class: 'st-hl', text: text.slice(i, i + q.length) })); frag.appendChild(doc.createTextNode(text.slice(i + q.length)));
      return frag;
    };
    paintScopes();
    const role = currentRole();
    const R = ROLES.find((r) => r.id === role);
    let showAll = false;
    let ctxMenu = null;
    const closeCtx = () => { if (ctxMenu) { ctxMenu.remove(); ctxMenu = null; } };
    const openCtx = (e, a, idx) => {
      e.preventDefault(); closeCtx();
      const ids = getPinned().map((x) => x.id);
      const act = (label, fn) => h('button', { type: 'button', text: label, onclick: () => { fn(); closeCtx(); paintHome(); } });
      ctxMenu = h('div', { class: 'st-ctx' }, [
        act('▶ Відкрити', () => { closeStart(); a.run(); }),
        idx > 0 ? act('⇤ Перемістити на початок', () => { ids.splice(idx, 1); ids.unshift(a.id); setPinned(ids); }) : null,
        idx > 0 ? act('← Перемістити ліворуч', () => { ids.splice(idx, 1); ids.splice(idx - 1, 0, a.id); setPinned(ids); }) : null,
        idx < ids.length - 1 ? act('→ Перемістити праворуч', () => { ids.splice(idx, 1); ids.splice(idx + 1, 0, a.id); setPinned(ids); }) : null,
        act('📌 Відкріпити з «Пуску»', () => { setPinned(ids.filter((x) => x !== a.id)); if (SP.DOM) SP.DOM.toast('«' + a.name + '» відкріплено. Повернути — «Усі програми»', false); })
      ]);
      startEl.appendChild(ctxMenu);
      const r = startEl.getBoundingClientRect();
      ctxMenu.style.left = Math.min(r.width - 230, e.clientX - r.left) + 'px'; ctxMenu.style.top = (e.clientY - r.top) + 'px';
    };
    const paintHome = () => {
      body.textContent = '';
      closeCtx();
      if (showAll) {
        const ids = getPinned().map((x) => x.id);
        body.appendChild(h('div', { class: 'st-sec-head' }, [h('button', { type: 'button', class: 'st-link', text: '‹ Назад', onclick: () => { showAll = false; paintHome(); } }), h('b', { text: 'Усі програми' }), h('span', { text: APPS.length })]));
        body.appendChild(h('div', { class: 'st-results' }, APPS.slice().sort((x, y) => x.name.localeCompare(y.name, 'uk')).map((a) => {
          const pinned = ids.indexOf(a.id) !== -1;
          return h('div', { class: 'st-all-row' }, [
            h('button', { type: 'button', class: 'st-res', onclick: () => { closeStart(); a.run(); } }, [AI(a.id, 30), h('span', {}, [h('strong', { text: a.name }), h('small', { text: a.sub })])]),
            h('button', { type: 'button', class: 'st-pin' + (pinned ? ' is-on' : ''), title: pinned ? 'Відкріпити' : 'Закріпити в «Пуску»', text: pinned ? '📌' : '📍', onclick: () => { setPinned(pinned ? ids.filter((x) => x !== a.id) : ids.concat(a.id)); paintHome(); } })
          ]);
        })));
        return;
      }
      const pinnedApps = getPinned();
      const rq = recentQ();
      if (rq.length) {
        body.appendChild(h('div', { class: 'st-recentq' }, [h('span', { class: 'st-recentq-lbl', text: 'Нещодавні пошуки' })].concat(rq.map((q) => h('button', { type: 'button', class: 'st-recentq-chip', text: q, onclick: () => { search.value = q; syncBox(); paintSearch(q); search.focus(); } }))).concat([h('button', { type: 'button', class: 'st-recentq-x', title: 'Очистити історію пошуку', text: '×', onclick: () => { try { global.localStorage.removeItem(RQ_KEY); } catch (e) {} paintHome(); } })])));
      }
      body.appendChild(h('div', { class: 'st-sec-head' }, [h('b', { text: 'Закріплені' }), h('button', { type: 'button', class: 'st-link', text: 'Усі програми ›', onclick: () => { showAll = true; paintHome(); } })]));
      let dragId = null;
      const grid = h('div', { class: 'st-grid' }, pinnedApps.map((a, i) => {
        const b = h('button', { type: 'button', class: 'st-app', draggable: 'true', style: 'animation-delay:' + (i * 0.018).toFixed(3) + 's', title: a.sub + ' • правий клік — дії, перетягніть для зміни порядку', onclick: () => { closeStart(); a.run(); } }, [AI(a.id, 40), h('span', { text: a.name })]);
        b.addEventListener('contextmenu', (e) => openCtx(e, a, i));
        b.addEventListener('dragstart', (e) => { dragId = a.id; b.classList.add('is-drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', a.id); } catch (er) {} });
        b.addEventListener('dragend', () => b.classList.remove('is-drag'));
        b.addEventListener('dragover', (e) => { e.preventDefault(); b.classList.add('is-over'); });
        b.addEventListener('dragleave', () => b.classList.remove('is-over'));
        b.addEventListener('drop', (e) => { e.preventDefault(); b.classList.remove('is-over'); if (!dragId || dragId === a.id) return; const ids = getPinned().map((x) => x.id).filter((x) => x !== dragId); ids.splice(ids.indexOf(a.id), 0, dragId); setPinned(ids); paintHome(); });
        return b;
      }));
      body.appendChild(pinnedApps.length ? grid : h('p', { class: 'st-empty', text: 'Немає закріплених програм — відкрийте «Усі програми ›» і натисніть 📍' }));
      const rec = recentFiles().slice(0, 6);
      body.appendChild(h('div', { class: 'st-sec-head' }, [h('b', { text: 'Рекомендовані' }), h('span', { text: rec.length ? 'нещодавні файли' : '' })]));
      body.appendChild(rec.length ? h('div', { class: 'st-rec' }, rec.map((f) => h('button', { type: 'button', class: 'st-rec-item', onclick: () => { closeStart(); openFile(f); } }, [AI(f.kind, 32), h('span', {}, [h('strong', { text: f.title || 'Без назви' }), h('small', { text: (f.kind === 'word' ? 'Документ Word' : 'Презентація') + ' • ' + fmtAgo(f.at) })])]))) : h('p', { class: 'st-empty', text: 'Створіть документ або презентацію — вони з’являться тут.' }));
    };
    const paintSearch = (q) => {
      body.textContent = '';
      const ql = q.toLowerCase();
      const apps = APPS.filter((a) => (a.name + ' ' + a.sub + ' ' + a.kw).toLowerCase().indexOf(ql) !== -1);
      const files = recentFiles().filter((f) => ((f.title || '') + ' ' + f.text).toLowerCase().indexOf(ql) !== -1).slice(0, 6);
      const studs = students().filter((s) => (s.name + ' ' + s.group + ' ' + (s.email || '')).toLowerCase().indexOf(ql) !== -1).slice(0, 6);
      const discs = (SP.TeacherView && SP.TeacherView.DISCIPLINES) || [];
      const avgOf = (s) => { const v = discs.map((d) => s.grades && s.grades[d.id] && s.grades[d.id].final).filter((x) => x !== null && x !== undefined && x !== ''); return v.length ? Math.round(v.reduce((a, b) => a + Number(b), 0) / v.length) : '—'; };
      const sec = (title, items) => { if (!items.length) return; body.appendChild(h('div', { class: 'st-sec-head' }, [h('b', { text: title }), h('span', { text: String(items.length) })])); body.appendChild(h('div', { class: 'st-results' }, items)); };
      const row = (ico, title, sub, fn) => h('button', { type: 'button', class: 'st-res', onclick: () => { pushQ(q); closeStart(); fn(); } }, [ico, h('span', {}, [h('strong', {}, [hl(title, q)]), h('small', {}, [hl(sub, q)])]), h('i', { text: '↵' })]);
      const on = (k) => scope === 'all' || scope === k;
      if (on('apps')) sec('Програми', apps.map((a) => row(AI(a.id, 30), a.name, a.sub, a.run)));
      if (on('files')) sec('Документи й презентації', files.map((f) => row(AI(f.kind, 30), f.title || 'Без назви', (f.kind === 'word' ? 'Word' : 'PowerPoint') + ' • ' + fmtAgo(f.at), () => openFile(f))));
      if (on('people')) sec('Студенти', studs.map((s) => row(AI('students', 30), s.name, 'Група ' + s.group + ' • середній бал ' + avgOf(s) + ' • відвідуваність ' + s.attendance + '%', tab('gradebook'))));
      if (scope !== 'all') { if (!body.querySelector('.st-res')) body.appendChild(h('p', { class: 'st-empty', text: 'У цьому розділі нічого не знайдено — спробуйте «Усе»' })); const f0 = body.querySelector('.st-res'); if (f0) f0.classList.add('is-first'); return; }
      sec('Дії', [
        row(AI('settings', 30), 'Шукати «' + q + '» у командах', 'Палітра команд Ctrl+K', () => { if (SP.CommandPalette && SP.CommandPalette.open) SP.CommandPalette.open(q); }),
        row(AI('word', 30), 'Створити документ «' + q + '»', 'Новий документ Word', () => { if (SP.WordProcessor && SP.WordProcessor.createDocument) { const was = global.location.hash === '#/docs'; SP.WordProcessor.createDocument(q, null, true); if (was && SP.appRoute) SP.appRoute(); } })
      ]);
      if (!body.querySelector('.st-res')) body.appendChild(h('p', { class: 'st-empty', text: 'Нічого не знайдено' }));
      const first = body.querySelector('.st-res'); if (first) first.classList.add('is-first');
    };
    search.addEventListener('input', () => { syncBox(); const q = search.value.trim(); if (q) paintSearch(q); else paintHome(); });
    search.addEventListener('keydown', (e) => {
      const items = Array.from(body.querySelectorAll('.st-res, .st-app'));
      if (e.key === 'Enter') { const f = body.querySelector('.st-res.is-first') || items[0]; if (f) { e.preventDefault(); f.click(); } }
      else if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); items[0].focus(); }
      else if (e.key === 'Escape' && search.value) { e.preventDefault(); e.stopPropagation(); search.value = ''; syncBox(); paintHome(); }
      else if (e.key === 'Tab' && !e.shiftKey && search.value) { e.preventDefault(); const i = SCOPES.findIndex((x) => x[0] === scope); scope = SCOPES[(i + 1) % SCOPES.length][0]; paintScopes(); paintSearch(search.value.trim()); }
    });
    body.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const items = Array.from(body.querySelectorAll('.st-res, .st-app, .st-rec-item'));
      const i = items.indexOf(doc.activeElement); if (i === -1) return;
      e.preventDefault();
      if (e.key === 'ArrowUp' && i === 0) { search.focus(); return; }
      const n = items[Math.max(0, Math.min(items.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]; if (n) n.focus();
    });
    paintHome();
    const winOn = SP.Prefs && SP.Prefs.winterOn();
    startEl = h('div', { class: 'st-menu', role: 'dialog', 'aria-label': 'Меню Пуск' }, [
      h('div', { class: 'st-search-wrap' }, [searchBox, scopeBar]),
      body,
      h('div', { class: 'st-foot' }, [
        h('div', { class: 'st-user' }, [AI(R.ico, 34), h('span', {}, [h('strong', { text: R.name }), h('small', { text: R.sub })])]),
        h('div', { class: 'st-roles' }, ROLES.filter((r) => r.id !== role).map((r) => h('button', { type: 'button', class: 'st-ico-btn', title: 'Перейти: ' + r.sub, onclick: () => { closeStart(); go(r.hash); } }, [AI(r.ico, 26)]))),
        h('button', { type: 'button', class: 'st-ico-btn', title: (winOn ? 'Вимкнути' : 'Увімкнути') + ' зимовий режим', onclick: () => { if (SP.Winter) SP.Winter.toggle(); closeStart(); } }, [AI('snowflake', 26)]),
        h('button', { type: 'button', class: 'st-ico-btn', title: 'Налаштування', onclick: () => { closeStart(); if (SP.Settings) SP.Settings.open(); } }, [AI('settings', 26)]),
        h('button', { type: 'button', class: 'st-ico-btn st-power', title: 'Заблокувати екран (Alt+L)', onclick: () => { closeStart(); lock(); } }, [h('span', { text: '🔒' })])
      ])
    ]);
    doc.body.appendChild(startEl);
    positionUnder(startEl, doc.getElementById('btn-start'), 'left');
    global.requestAnimationFrame(() => { if (startEl) { startEl.classList.add('is-open'); search.focus({ preventScroll: true }); } });
    const btn = doc.getElementById('btn-start'); if (btn) btn.classList.add('is-active');
  }
  function closeStart() {
    if (!startEl) return;
    const el = startEl; startEl = null;
    el.classList.remove('is-open'); global.setTimeout(() => el.remove(), 200);
    const btn = doc.getElementById('btn-start'); if (btn) btn.classList.remove('is-active');
  }
  function positionUnder(el, anchor, align) {
    if (!anchor) return;
    const r = anchor.getBoundingClientRect();
    el.style.top = Math.round(r.bottom + 8) + 'px';
    const w = el.offsetWidth || 640;
    let left = align === 'left' ? r.left : r.right - w;
    left = Math.max(8, Math.min(global.innerWidth - w - 8, left));
    el.style.left = Math.round(left) + 'px';
  }

  /* ==========================================================================
     Сповіщення: історія toast-повідомлень + терміни
     ========================================================================== */
  let notifs = readJson(NOTIF_KEY, []);
  if (!Array.isArray(notifs)) notifs = [];
  let unread = notifs.filter((n) => !n.read).length;
  function saveNotifs() { try { global.localStorage.setItem(NOTIF_KEY, JSON.stringify(notifs.slice(0, 60))); } catch (e) {} }
  function pushNotif(text, isErr) {
    const t = String(text || '').trim(); if (!t) return;
    if (notifs[0] && notifs[0].text === t && Date.now() - new Date(notifs[0].at).getTime() < 4000) return;
    notifs.unshift({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 6), text: t, err: Boolean(isErr), at: new Date().toISOString(), read: Boolean(notifEl) });
    if (notifs.length > 60) notifs.length = 60;
    if (!notifEl) unread++;
    saveNotifs(); paintBadge();
    if (notifEl) paintNotifList();
  }
  function paintBadge() {
    const b = doc.getElementById('btn-notif'); if (!b) return;
    const dnd = SP.Prefs && SP.Prefs.get('ui.dnd');
    if (b.firstChild && b.firstChild.nodeType === 3) b.firstChild.nodeValue = dnd ? '🌙' : '🔔';
    b.title = dnd ? 'Режим «Не турбувати» увімкнено • Центр сповіщень (Alt+N)' : 'Центр сповіщень і швидкі налаштування (Alt+N)';
    let badge = b.querySelector('.nt-badge');
    if (unread > 0) { if (!badge) { badge = h('span', { class: 'nt-badge' }); b.appendChild(badge); } badge.textContent = unread > 9 ? '9+' : String(unread); }
    else if (badge) badge.remove();
  }
  function deadlines() {
    try {
      if (!SP.TeacherLms || !SP.TeacherLms.load) return [];
      const db = SP.TeacherLms.load(); const today = new Date().toISOString().slice(0, 10);
      return db.items.filter((it) => it.status === 'published' && it.dueDate && it.dueDate >= today).sort((a, b) => (a.dueDate + (a.dueTime || '')).localeCompare(b.dueDate + (b.dueTime || ''))).slice(0, 4);
    } catch (e) { return []; }
  }

  /* ==========================================================================
     Центр сповіщень і швидкі налаштування
     ========================================================================== */
  let notifEl = null; let listHost = null;
  function qsTile(ico, label, isOn, onClick, sub) {
    const b = h('button', { type: 'button', class: 'qs-tile' + (isOn ? ' is-on' : ''), 'aria-pressed': isOn ? 'true' : 'false', onclick: (e) => { const nv = onClick(e); if (typeof nv === 'boolean') { e.currentTarget.classList.toggle('is-on', nv); e.currentTarget.setAttribute('aria-pressed', nv ? 'true' : 'false'); } } }, [h('span', { class: 'qs-ico', text: ico }), h('span', { class: 'qs-lbl', text: label }), sub ? h('small', { text: sub }) : null]);
    return b;
  }
  function miniCalendar() {
    const now = new Date(); const y = now.getFullYear(); const m = now.getMonth();
    const first = (new Date(y, m, 1).getDay() + 6) % 7; const days = new Date(y, m + 1, 0).getDate();
    const hol = { '11-6': 'Миколай', '11-25': 'Різдво', '11-31': 'Переддень Нового року', '0-1': 'Новий рік', '0-6': 'Водохреще' };
    const cells = [];
    ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].forEach((d) => cells.push(h('b', { text: d })));
    for (let i = 0; i < first; i++) cells.push(h('i'));
    for (let d = 1; d <= days; d++) { const hk = hol[m + '-' + d]; cells.push(h('span', { class: (d === now.getDate() ? 'is-today' : '') + (hk ? ' is-hol' : ''), title: hk || '', text: String(d) })); }
    return h('div', { class: 'nt-cal' }, [h('div', { class: 'nt-cal-head', text: now.toLocaleDateString('uk-UA', { month: 'long', year: 'numeric' }) }), h('div', { class: 'nt-cal-grid' }, cells)]);
  }
  function paintNotifList() {
    if (!listHost) return;
    listHost.textContent = '';
    const dl = deadlines();
    if (dl.length) {
      listHost.appendChild(h('div', { class: 'nt-group', text: 'Найближчі терміни' }));
      dl.forEach((it) => listHost.appendChild(h('div', { class: 'nt-item is-deadline' }, [AI(({ test: 'test', homework: 'homework', lecture: 'lecture', practical: 'practical', lab: 'lab', control: 'control' })[it.kind] || 'calendar', 30), h('span', {}, [h('strong', { text: it.title }), h('small', { text: 'Термін: ' + new Date(it.dueDate + 'T00:00').toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' }) + (it.dueTime ? ' о ' + it.dueTime : '') + ' • групи: ' + (it.groups || []).join(', ') })])])));
    }
    listHost.appendChild(h('div', { class: 'nt-group' }, [h('span', { text: 'Сповіщення' }), notifs.length ? h('button', { type: 'button', class: 'nt-clear', text: 'Очистити все', onclick: () => { notifs = []; saveNotifs(); paintNotifList(); } }) : null]));
    if (!notifs.length) { listHost.appendChild(h('p', { class: 'nt-empty', text: 'Нових сповіщень немає ✨' })); return; }
    notifs.slice(0, 30).forEach((n) => listHost.appendChild(h('div', { class: 'nt-item' + (n.err ? ' is-err' : '') }, [
      h('span', { class: 'nt-dot', text: n.err ? '⚠️' : '✅' }),
      h('span', {}, [h('strong', { text: n.text.replace(/^(✅|⚠️)\s*/, '') }), h('small', { text: fmtAgo(n.at) })]),
      h('button', { type: 'button', class: 'nt-x', 'aria-label': 'Прибрати', text: '✕', onclick: () => { notifs = notifs.filter((x) => x.id !== n.id); saveNotifs(); paintNotifList(); } })
    ])));
  }
  function openNotif() {
    if (notifEl) { closeNotif(); return; }
    closeStart();
    notifs.forEach((n) => { n.read = true; }); unread = 0; saveNotifs(); paintBadge();
    const P = SP.Prefs;
    const tr = ['cinematic', 'soft', 'slide', 'off']; const trName = { cinematic: 'Кіно', soft: 'М’які', slide: 'Ковзання', off: 'Вимк.' };
    const turbo = () => SP.ThemeEngine && SP.ThemeEngine.getConfig() && SP.ThemeEngine.getConfig().perfMode === 'turbo';
    const fs = h('input', { type: 'range', min: '90', max: '120', step: '10', value: String(P ? P.get('ui.fontScale') : 100), 'aria-label': 'Розмір тексту' });
    fs.addEventListener('input', () => { if (P) P.set('ui.fontScale', Number(fs.value)); });
    listHost = h('div', { class: 'nt-list' });
    notifEl = h('div', { class: 'nt-panel', role: 'dialog', 'aria-label': 'Центр сповіщень' }, [
      h('div', { class: 'qs-grid' }, [
        qsTile('❄️', 'Сніг', P && P.winterOn() && P.get('winter.snow') !== false, () => { if (!P) return false; const on = !(P.winterOn() && P.get('winter.snow') !== false); if (on) { P.set('winter.snow', true); SP.Winter.toggle(true); } else { P.set('winter.snow', false); SP.Winter.sync(); } return on; }),
        qsTile('🎄', 'Свята', P && P.winterOn(), () => { SP.Winter.toggle(); return P.winterOn(); }),
        qsTile('⚡', 'Турбо', turbo(), () => { if (SP.ThemeEngine) SP.ThemeEngine.togglePerfMode(); return turbo(); }),
        qsTile('🌙', 'Не турбувати', P && P.get('ui.dnd'), () => { const nv = !P.get('ui.dnd'); P.set('ui.dnd', nv); paintBadge(); return nv; }),
        qsTile('🔔', 'Звук кліку', P && P.get('ui.clickSound'), () => { const nv = !P.get('ui.clickSound'); P.set('ui.clickSound', nv); return nv; }),
        qsTile('🎬', 'Переходи', P && P.get('motion.transitions') !== 'off', (e) => { const cur = P.get('motion.transitions'); const nx = tr[(tr.indexOf(cur) + 1) % tr.length]; P.set('motion.transitions', nx); e.currentTarget.querySelector('small').textContent = trName[nx]; return nx !== 'off'; }, P ? trName[P.get('motion.transitions')] : ''),
        qsTile('◐', 'Контраст', P && P.get('ui.contrast'), () => { const nv = !P.get('ui.contrast'); P.set('ui.contrast', nv); return nv; }),
        qsTile('▤', 'Компактно', P && P.get('ui.density') === 'compact', () => { const nv = P.get('ui.density') !== 'compact'; P.set('ui.density', nv ? 'compact' : 'comfortable'); return nv; }),
        qsTile('🌗', 'Тема', false, () => { if (SP.ThemeEngine) SP.ThemeEngine.cycleNextTheme(); return false; }, 'наступна'),
        qsTile('🔒', 'Блокування', false, () => { closeNotif(); lock(); return false; }, 'Alt+L')
      ]),
      h('div', { class: 'qs-slider' }, [h('span', { text: 'A' }), fs, h('span', { style: 'font-size:1.2em', text: 'A' })]),
      miniCalendar(),
      listHost,
      h('div', { class: 'nt-foot' }, [h('button', { type: 'button', class: 'btn btn-small', text: '⚙️ Усі налаштування', onclick: () => { closeNotif(); if (SP.Settings) SP.Settings.open(); } })])
    ]);
    paintNotifList();
    doc.body.appendChild(notifEl);
    positionUnder(notifEl, doc.getElementById('btn-notif'), 'right');
    global.requestAnimationFrame(() => notifEl && notifEl.classList.add('is-open'));
    const b = doc.getElementById('btn-notif'); if (b) b.classList.add('is-active');
  }
  function closeNotif() {
    if (!notifEl) return;
    const el = notifEl; notifEl = null; listHost = null;
    el.classList.remove('is-open'); global.setTimeout(() => el.remove(), 200);
    const b = doc.getElementById('btn-notif'); if (b) b.classList.remove('is-active');
  }

  /* ==========================================================================
     Екран блокування
     ========================================================================== */
  let lockEl = null; let lockTimer = 0;
  function nextPair() {
    try {
      const ps = SP.TeacherPowerTools && SP.TeacherPowerTools.getPowerStore ? SP.TeacherPowerTools.getPowerStore(SP.appStorage) : null;
      if (!ps || !Array.isArray(ps.schedule)) return null;
      const now = new Date();
      const wk = Math.max(1, Math.ceil((((now - new Date(now.getFullYear(), 8, 1)) / 86400000) + 1) / 7));
      const parity = wk % 2 === 1 ? 'odd' : 'even';
      const dn = ['Неділя', 'Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П’ятниця', 'Субота'][now.getDay()];
      const nm = now.getHours() * 60 + now.getMinutes();
      const toMin = (t) => { const m = String(t || '').match(/(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : 0; };
      return ps.schedule.filter((x) => x.parity === parity && x.day === dn && toMin(String(x.time).split(/[–-]/)[1]) >= nm).sort((a, b) => a.pairNum - b.pairNum)[0] || null;
    } catch (e) { return null; }
  }
  function lock() {
    if (lockEl) return;
    closeAll();
    const layer = doc.getElementById('site-wallpaper-layer');
    const wall = layer && layer.style.backgroundImage ? layer.style.backgroundImage : 'url("img/web/wall-alps.jpg")';
    const time = h('div', { class: 'lk-time' }); const date = h('div', { class: 'lk-date' });
    const tick = () => { const n = new Date(); time.textContent = n.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }); date.textContent = n.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' }); };
    tick();
    const np = nextPair(); const dl = deadlines()[0];
    const st = SP.Winter && SP.Prefs && SP.Prefs.winterOn() ? SP.Winter.status() : null;
    const widgets = [];
    if (st && st.next) widgets.push(h('div', { class: 'lk-w' }, [AI(st.next.ico, 30), h('span', {}, [h('strong', { text: st.next.days === 0 ? st.next.name + ' — сьогодні!' : st.next.name }), h('small', { text: st.next.days === 0 ? 'Христос Народився! 🎄' : 'через ' + st.next.days + ' дн.' })])]));
    if (np) widgets.push(h('div', { class: 'lk-w' }, [AI('schedule', 30), h('span', {}, [h('strong', { text: np.course }), h('small', { text: np.pairNum + ' пара • ' + np.time + ' • ' + np.group + ' • ' + np.room })])]));
    if (dl) widgets.push(h('div', { class: 'lk-w' }, [AI('homework', 30), h('span', {}, [h('strong', { text: dl.title }), h('small', { text: 'до ' + dl.dueDate + (dl.dueTime ? ' ' + dl.dueTime : '') })])]));
    const role = ROLES.find((r) => r.id === currentRole());
    const unlockBtn = h('button', { type: 'button', class: 'lk-unlock' }, [AI(role.ico, 64), h('strong', { text: role.name }), h('span', { text: 'Натисніть або Enter, щоб увійти' })]);
    lockEl = h('div', { class: 'lk-screen', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Екран блокування', style: 'background-image:' + wall }, [
      h('div', { class: 'lk-shade' }),
      h('div', { class: 'lk-top' }, [time, date, st ? h('div', { class: 'lk-greet', text: 'Христос Народився! Веселих свят ✨' }) : null]),
      h('div', { class: 'lk-widgets' }, widgets),
      h('div', { class: 'lk-bottom' }, [unlockBtn]),
      h('div', { class: 'lk-brand', text: 'StudyPlanner v7.4.2 RS8' })
    ]);
    const iv = global.setInterval(tick, 1000);
    const unlock = () => {
      if (!lockEl) return;
      global.clearInterval(iv);
      doc.removeEventListener('keydown', onKey, true);
      const el = lockEl; lockEl = null;
      el.classList.add('is-leaving'); global.setTimeout(() => el.remove(), 650);
      armAutoLock();
    };
    const onKey = (e) => { if (['Enter', ' ', 'Escape'].indexOf(e.key) !== -1 || e.key.length === 1) { e.preventDefault(); e.stopPropagation(); unlock(); } };
    lockEl.addEventListener('click', unlock);
    doc.addEventListener('keydown', onKey, true);
    doc.body.appendChild(lockEl);
    global.requestAnimationFrame(() => lockEl && lockEl.classList.add('is-in'));
  }
  /* ==========================================================================
     Довідка гарячих клавіш (Shift + / , тобто «?»)
     ========================================================================== */
  const SHORTCUTS = [
    ['🌐 Уся платформа', [['Ctrl+K', 'Палітра команд'], ['Alt+S', 'Меню «Пуск»'], ['Alt+N', 'Центр сповіщень'], ['Alt+W', 'Віджети'], ['Alt+L', 'Екран блокування'], ['?', 'Ця довідка'], ['Esc', 'Закрити вікно / меню']]],
    ['🔤 Одна клавіша (поза полями введення, не у Word / PowerPoint)', [['L', 'Кабінет викладача'], ['O', 'Кабінет власника'], ['G', 'Оцінки'], ['A', 'Статистика'], ['P', 'Портфоліо'], ['F', 'Флеш-картки'], ['N', 'Нове завдання'], ['D', 'Бічний центр керування'], ['Z', 'Zen-екран'], ['T', 'Наступна тема'], ['W', 'Візуальний режим'], ['V', 'Режим перегляду завдань'], ['/', 'Пошук завдань']]],
    ['📘 Word', [['Ctrl+S', 'Зберегти'], ['Ctrl+F', 'Знайти й замінити'], ['Ctrl+P', 'Друк'], ['Ctrl+L / E / R / J', 'Вирівнювання: ліворуч / центр / праворуч / за шириною'], ['Ctrl+] / Ctrl+[', 'Збільшити / зменшити шрифт'], ['Ctrl+Enter', 'Розрив сторінки'], ['Ctrl+F1', 'Згорнути стрічку'], ['Tab', 'Відступ']]],
    ['📽️ PowerPoint', [['F5', 'Показ з початку'], ['Shift+F5', 'Показ з поточного слайда'], ['Alt+F5', 'Режим доповідача'], ['→ / пробіл / ←', 'Наступний / попередній слайд'], ['B', 'Чорний екран'], ['L', 'Лазерна указка'], ['P / E', 'Перо / стерти'], ['N', 'Нотатки'], ['G', 'Усі слайди'], ['Номер + Enter', 'Перейти до слайда']]],
    ['🎨 Paint', [['Ctrl+Z', 'Скасувати'], ['Ctrl+Y', 'Повторити'], ['Shift + фігура', 'Рівні пропорції']]],
    ['👩‍🏫 Кабінет викладача', [['Enter / ↑ / ↓', 'Перехід між клітинками оцінок і окремих граф'], ['Delete', 'Видалити вибрану пару в розкладі'], ['Правий клік', 'Вибір відмітки в журналі відвідуваності, дії в «Пуску»'], ['Подвійний клік', 'Нова подія в календарі']]]
  ];
  let helpEl = null;
  function openShortcuts() {
    if (helpEl) { closeShortcuts(); return; }
    closeAll();
    helpEl = h('div', { class: 'kb-overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Гарячі клавіші' }, [
      h('div', { class: 'kb-card' }, [
        h('div', { class: 'kb-head' }, [h('h2', { text: '⌨️ Гарячі клавіші StudyPlanner' }), h('button', { type: 'button', class: 'sc-close', text: '✕', 'aria-label': 'Закрити', onclick: () => closeShortcuts() })]),
        h('div', { class: 'kb-grid' }, SHORTCUTS.map((g) => h('section', { class: 'kb-sec' }, [h('h3', { text: g[0] })].concat(g[1].map((r) => h('div', { class: 'kb-row' }, [h('span', { class: 'kb-keys' }, r[0].split(' / ').map((k, i) => [i ? h('em', { text: '/' }) : null].concat(k.split('+').map((part, j) => [j ? h('em', { text: '+' }) : null, h('kbd', { text: part.trim() })])))), h('span', { class: 'kb-desc', text: r[1] })])))))),
        h('p', { class: 'kb-foot', text: 'Натисніть «?» будь-де (поза полями введення), щоб відкрити цю довідку.' })
      ])
    ]);
    helpEl.addEventListener('mousedown', (e) => { if (e.target === helpEl) closeShortcuts(); });
    doc.body.appendChild(helpEl);
    global.requestAnimationFrame(() => helpEl && helpEl.classList.add('is-open'));
  }
  function closeShortcuts() { if (!helpEl) return; const el = helpEl; helpEl = null; el.classList.remove('is-open'); global.setTimeout(() => el.remove(), 200); }

  function armAutoLock() {
    global.clearTimeout(lockTimer);
    const min = SP.Prefs ? Number(SP.Prefs.get('ui.autoLock')) || 0 : 0;
    if (min > 0 && !lockEl) lockTimer = global.setTimeout(lock, min * 60000);
  }

  /* ==========================================================================
     Кнопки заголовка, гарячі клавіші
     ========================================================================== */
  const START_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><defs><linearGradient id="stg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#60a5fa"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs><rect x="2" y="2" width="9.2" height="9.2" rx="2" fill="url(#stg)"/><rect x="12.8" y="2" width="9.2" height="9.2" rx="2" fill="url(#stg)"/><rect x="2" y="12.8" width="9.2" height="9.2" rx="2" fill="url(#stg)"/><rect x="12.8" y="12.8" width="9.2" height="9.2" rx="2" fill="url(#stg)"/></svg>';
  function buildButtons() {
    const backup = doc.getElementById('btn-backup');
    if (!backup || doc.getElementById('btn-start')) return;
    const row = backup.parentNode;
    const sb = h('button', { type: 'button', class: 'icon-btn st-btn', id: 'btn-start', title: 'Пуск (Alt+S): програми, пошук, файли', 'aria-label': 'Меню Пуск' });
    sb.innerHTML = START_SVG;
    sb.addEventListener('click', (e) => { e.stopPropagation(); openStart(); });
    row.insertBefore(sb, row.firstChild);
    const nb = h('button', { type: 'button', class: 'icon-btn nt-btn', id: 'btn-notif', title: 'Центр сповіщень і швидкі налаштування (Alt+N)', 'aria-label': 'Центр сповіщень', text: '🔔' });
    nb.addEventListener('click', (e) => { e.stopPropagation(); openNotif(); });
    const settingsBtn = doc.getElementById('btn-settings');
    row.insertBefore(nb, settingsBtn || backup);
    paintBadge();
  }
  function init() {
    if (!doc || !doc.body || !SP.DOM) return;
    buildButtons();
    // Історія сповіщень: обгортаємо SP.DOM.toast
    if (!SP.DOM.__ntWrapped) {
      const orig = SP.DOM.toast;
      SP.DOM.toast = function (msg, isErr, opts) {
        try { pushNotif(msg, isErr); } catch (e) {}
        if (!isErr && SP.Prefs && SP.Prefs.get('ui.dnd')) return undefined; // «Не турбувати»: лише в історію сповіщень
        return orig.apply(this, arguments);
      };
      SP.DOM.__ntWrapped = true;
    }
    doc.addEventListener('mousedown', (e) => {
      if (startEl) { const cm = startEl.querySelector('.st-ctx'); if (cm && !cm.contains(e.target)) cm.remove(); }
      if (startEl && !startEl.contains(e.target) && !e.target.closest('#btn-start')) closeStart();
      if (notifEl && !notifEl.contains(e.target) && !e.target.closest('#btn-notif')) closeNotif();
    });
    doc.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && helpEl) { closeShortcuts(); return; }
      if (e.key === 'Escape' && (startEl || notifEl)) { closeAll(); return; }
      if (e.key === '?' && !e.ctrlKey && !e.altKey) {
        const t = e.target; const typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
        if (!typing && !doc.querySelector('.lms-modal-ov, .ppp-overlay, .ppv-overlay, .lk-screen')) { e.preventDefault(); openShortcuts(); return; }
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const k = (e.code || '').replace('Key', '');
        if (k === 'S') { e.preventDefault(); openStart(); }
        else if (k === 'N') { e.preventDefault(); openNotif(); }
        else if (k === 'L') { e.preventDefault(); lock(); }
      }
    });
    ['mousemove', 'keydown', 'pointerdown', 'wheel'].forEach((ev) => doc.addEventListener(ev, () => { if (!lockEl) armAutoLock(); }, { passive: true }));
    global.addEventListener('sp:prefs', (e) => { if (e.detail && (e.detail.path === 'ui.autoLock' || e.detail.path === '*')) armAutoLock(); });
    global.addEventListener('hashchange', closeAll);
    global.addEventListener('resize', closeAll);
    armAutoLock();
  }
  SP.Shell = { openShortcuts: openShortcuts, refreshBadge: () => paintBadge(), openStart: openStart, openNotifications: openNotif, lock: lock, close: closeAll, notify: pushNotif, APPS: APPS };
  if (doc) { if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', () => global.setTimeout(init, 0)); else global.setTimeout(init, 0); }
})(window);
