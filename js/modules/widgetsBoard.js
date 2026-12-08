/**
 * modules/widgetsBoard.js — [RS8] Панель «Віджети» у стилі Windows 11 (Alt+W, кнопка на панелі заголовка).
 * Віджети: сьогодні й тиждень (чисельник/знаменник), наступна пара з живим відліком, розклад на сьогодні,
 * терміни LMS і роботи на перевірку, ризик-радар, група К-41, фокус-таймер (продовжує йти між сторінками),
 * швидка нотатка (автозбереження), свята. Кожен віджет можна сховати / повернути, порядок — перетягуванням.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41, власник проєкту StudyPlanner).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const h = (t, a, k) => SP.DOM.h(t, a, k);
  const AI = (id, s) => (SP.AppIcons && SP.AppIcons.has(id) ? SP.AppIcons.el(id, s) : h('span', { text: '▫️' }));
  const toast = (m, e) => SP.DOM && SP.DOM.toast(m, e);
  const LS = { note: 'studyplanner.widgetNote', focus: 'studyplanner.widgetFocus' };
  const readJ = (k, d) => { try { const v = JSON.parse(global.localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const writeJ = (k, v) => { try { global.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* сховище недоступне */ } };
  const pref = (k, d) => { const v = SP.Prefs ? SP.Prefs.get(k) : undefined; return v === undefined ? d : v; };
  const setPref = (k, v) => { if (SP.Prefs) SP.Prefs.set(k, v); };
  const DAYS = ['Неділя', 'Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П’ятниця', 'Субота'];
  const toMin = (t) => { const m = String(t || '').match(/(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : 0; };
  const mmss = (s) => { s = Math.max(0, Math.round(s)); const hh = Math.floor(s / 3600); const mm = Math.floor((s % 3600) / 60); const ss = s % 60; return (hh ? hh + ':' + String(mm).padStart(2, '0') : String(mm).padStart(2, '0')) + ':' + String(ss).padStart(2, '0'); };
  const tab = (id, tool) => () => { close(); if (SP.TeacherView && SP.TeacherView.openTab) SP.TeacherView.openTab(id, tool); };

  function weekInfo(d) {
    d = d || new Date();
    const start = new Date(d.getFullYear() - (d.getMonth() < 8 ? 1 : 0), 8, 1);
    const wk = Math.max(1, Math.ceil((((d - start) / 86400000) + 1) / 7));
    return { wk: wk, parity: wk % 2 === 1 ? 'odd' : 'even', label: wk % 2 === 1 ? 'Чисельник' : 'Знаменник' };
  }
  function todayPairs() {
    try {
      const ps = SP.TeacherPowerTools.getPowerStore(SP.appStorage); const now = new Date(); const w = weekInfo(now);
      return (ps.schedule || []).filter((x) => x.parity === w.parity && x.day === DAYS[now.getDay()]).sort((a, b) => a.pairNum - b.pairNum);
    } catch (e) { return []; }
  }
  function lms() { try { return SP.TeacherLms.load(); } catch (e) { return null; } }
  function students() { try { return SP.TeacherView.getTeacherStore(SP.appStorage).students || []; } catch (e) { return []; } }

  /* ---------- Фокус-таймер (стан у localStorage, щоб тривав між сторінками) ---------- */
  const FOCUS_MODES = { focus: { label: 'Фокус', min: 25 }, short: { label: 'Перерва', min: 5 }, long: { label: 'Довга перерва', min: 15 } };
  function focusState() { return readJ(LS.focus, { mode: 'focus', endAt: 0, leftSec: 25 * 60, running: false, done: 0 }); }
  function focusLeft(s) { return s.running ? Math.max(0, (s.endAt - Date.now()) / 1000) : s.leftSec; }
  let focusWatch = 0;
  function armFocusWatch() {
    global.clearInterval(focusWatch);
    const s = focusState(); if (!s.running) return;
    focusWatch = global.setInterval(() => {
      const st = focusState(); if (!st.running) { global.clearInterval(focusWatch); return; }
      if (Date.now() >= st.endAt) {
        st.running = false; if (st.mode === 'focus') st.done = (st.done || 0) + 1;
        const nextMode = st.mode === 'focus' ? ((st.done % 4 === 0) ? 'long' : 'short') : 'focus';
        st.mode = nextMode; st.leftSec = FOCUS_MODES[nextMode].min * 60; writeJ(LS.focus, st);
        global.clearInterval(focusWatch);
        toast(nextMode === 'focus' ? '⏰ Перерва завершилась — час до роботи!' : '✅ Фокус-сесію завершено! Час на ' + FOCUS_MODES[nextMode].label.toLowerCase() + ' ☕', false);
        try { const AC = global.AudioContext || global.webkitAudioContext; if (AC) { const ac = new AC(); [0, 0.25].forEach((t, i) => { const o = ac.createOscillator(); const g = ac.createGain(); o.frequency.value = i ? 990 : 740; g.gain.setValueAtTime(0.0001, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(0.15, ac.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t + 0.3); o.connect(g); g.connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 0.35); }); } } catch (e) { /* без звуку */ }
        if (panel) repaint();
      }
    }, 1000);
  }

  /* ---------- Визначення віджетів ---------- */
  const WIDGETS = [
    { id: 'today', title: 'Сьогодні', ico: 'calendar', size: 's', build: () => {
      const n = new Date(); const w = weekInfo(n);
      const t = h('div', { class: 'wd-clock', 'data-live': 'clock' });
      return [t, h('div', { class: 'wd-date', text: n.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' }) }),
        h('div', { class: 'wd-pill-row' }, [h('span', { class: 'wd-pill', text: w.wk + '-й тиждень' }), h('span', { class: 'wd-pill is-acc', text: w.label })])];
    } },
    { id: 'next', title: 'Наступна пара', ico: 'clock', size: 's', build: () => {
      const pairs = todayPairs(); const nm = new Date().getHours() * 60 + new Date().getMinutes();
      const cur = pairs.find((p) => { const [a, b] = String(p.time).split(/[–-]/); return toMin(a) <= nm && toMin(b) > nm; });
      const nxt = pairs.find((p) => toMin(String(p.time).split(/[–-]/)[0]) > nm);
      const p = cur || nxt;
      if (!p) {
        const plural = (n) => n % 10 === 1 && n % 100 !== 11 ? 'пару' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 'пари' : 'пар';
        const fut = SP.LessonPlanner && SP.LessonPlanner.nextPairFor ? SP.LessonPlanner.nextPairFor(null) : null;
        const out = [h('div', { class: 'wd-np-state', text: pairs.length ? 'Сьогодні проведено ' + pairs.length + ' ' + plural(pairs.length) + ' 🎉' : 'Сьогодні пар немає' })];
        if (fut) {
          const dd = Math.round((new Date(fut.date + 'T00:00') - new Date(new Date().toDateString())) / 86400000);
          out.push(h('strong', { class: 'wd-np-course', text: fut.course }));
          out.push(h('div', { class: 'wd-np-meta', text: (dd === 1 ? 'Завтра' : fut.day + ', ' + new Date(fut.date + 'T12:00').toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' })) + ' • ' + fut.pairNum + ' пара • ' + fut.time + ' • ' + fut.group + ' • ' + fut.room }));
          if (SP.LessonPlanner) out.push(h('button', { type: 'button', class: 'wd-link', text: '🗓️ Підготувати план →', onclick: () => { close(); const d = ((SP.TeacherView && SP.TeacherView.DISCIPLINES) || []).find((x) => x.title === fut.course); SP.LessonPlanner.open(null, { courseId: d ? d.id : undefined }); } }));
        }
        return out;
      }
      const [a, b] = String(p.time).split(/[–-]/);
      return [
        h('div', { class: 'wd-np-state' + (cur ? ' is-live' : ''), text: cur ? '● Зараз іде' : 'Далі' }),
        h('strong', { class: 'wd-np-course', text: p.course }),
        h('div', { class: 'wd-np-meta', text: p.pairNum + ' пара • ' + p.time + ' • ' + p.group + ' • ' + p.room + ' • ' + p.type }),
        h('div', { class: 'wd-np-count', 'data-live': 'count', 'data-target': String(cur ? toMin(b) : toMin(a)), 'data-kind': cur ? 'end' : 'start' }),
        cur ? h('div', { class: 'wd-np-bar' }, [h('span', { 'data-live': 'pbar', 'data-a': String(toMin(a)), 'data-b': String(toMin(b)) })]) : null,
        SP.LessonPlanner ? h('button', { type: 'button', class: 'wd-link', text: '🗓️ План до цієї пари →', onclick: () => { close(); const d = ((SP.TeacherView && SP.TeacherView.DISCIPLINES) || []).find((x) => x.title === p.course); SP.LessonPlanner.open(null, { courseId: d ? d.id : undefined }); } }) : null
      ];
    } },
    { id: 'schedule', title: 'Розклад на сьогодні', ico: 'schedule', size: 'm', build: () => {
      const pairs = todayPairs(); const nm = new Date().getHours() * 60 + new Date().getMinutes();
      if (!pairs.length) return [h('div', { class: 'wd-empty' }, [h('b', { text: 'Сьогодні пар немає' }), h('span', { text: DAYS[new Date().getDay()] + ', ' + weekInfo().label.toLowerCase() })])];
      return [h('ul', { class: 'wd-sched' }, pairs.map((p) => { const [a, b] = String(p.time).split(/[–-]/); const st = toMin(b) <= nm ? 'is-past' : toMin(a) <= nm ? 'is-now' : ''; return h('li', { class: st }, [h('span', { class: 'wd-sn', text: String(p.pairNum) }), h('span', { class: 'wd-st' }, [h('b', { text: p.course }), h('small', { text: p.time + ' • ' + p.group + ' • ' + p.type })])]); })),
        h('button', { type: 'button', class: 'wd-link', text: 'Увесь розклад →', onclick: tab('governance') })];
    } },
    { id: 'pairlog', title: 'Вичитка пар', ico: 'pairlog', size: 's', build: () => {
      if (!SP.PairLog) return [];
      const S = SP.PairLog.summary(); if (!S) return [h('div', { class: 'wd-muted', text: 'Немає даних кабінету викладача' })];
      const out = [
        h('div', { class: 'wd-pl-top' }, [h('div', { class: 'wd-pl-ring', style: '--p:' + S.pct }, [h('b', { text: S.pct + '%' })]), h('span', {}, [h('b', { text: S.read + ' / ' + S.planned + ' год' }), h('small', { text: 'вичитано за семестр' })])])
      ];
      if (S.unmarkedToday) out.push(h('button', { type: 'button', class: 'wd-alert', onclick: () => { const n = SP.PairLog.markToday(); toast('Зараховано ' + n + ' пар за сьогодні ✅', false); repaint(); } }, [h('b', { text: String(S.unmarkedToday) }), h('span', { text: 'завершених пар не внесено — ✅ зарахувати' })]));
      else if (S.today.length) out.push(h('div', { class: 'wd-okline', text: '✓ Сьогоднішні пари: ' + S.today.filter((r) => r.e).length + ' з ' + S.today.length + ' внесено' }));
      if (S.missing) out.push(h('div', { class: 'wd-muted', text: '📅 З розкладу не внесено: ' + S.missing + ' пар' }));
      if (S.behind.length) out.push(h('div', { class: 'wd-pl-bad', text: '⚠️ Відставання: ' + S.behind.map((x) => x.c.code + ' ' + x.gap + ' год').join(', ') }));
      out.push(h('button', { type: 'button', class: 'wd-link', text: 'Журнал вичитки →', onclick: tab('pairlog') }));
      return out;
    } },
    { id: 'deadlines', title: 'Терміни й перевірка', ico: 'homework', size: 'm', build: () => {
      const db = lms(); if (!db) return [h('div', { class: 'wd-empty' }, [h('b', { text: 'LMS недоступна' })])];
      const today = new Date(); today.setHours(0, 0, 0, 0); const iso = today.toISOString().slice(0, 10);
      const up = db.items.filter((it) => it.status === 'published' && it.dueDate && it.dueDate >= iso).sort((a, b) => (a.dueDate + (a.dueTime || '')).localeCompare(b.dueDate + (b.dueTime || ''))).slice(0, 4);
      const toCheck = (db.submissions || []).filter((s) => s.score === null || s.score === undefined || s.score === '').length;
      const days = (d) => Math.round((new Date(d + 'T00:00') - today) / 86400000);
      return [
        toCheck ? h('button', { type: 'button', class: 'wd-alert', onclick: tab('lms') }, [h('b', { text: String(toCheck) }), h('span', { text: toCheck === 1 ? 'робота чекає на перевірку' : 'робіт чекають на перевірку' })]) : h('div', { class: 'wd-okline', text: '✓ Усі здані роботи перевірено' }),
        up.length ? h('ul', { class: 'wd-dl' }, up.map((it) => { const n = days(it.dueDate); return h('li', {}, [h('span', { class: 'wd-dl-d' + (n <= 1 ? ' is-hot' : ''), text: n === 0 ? 'сьогодні' : n === 1 ? 'завтра' : n + ' дн.' }), h('span', { class: 'wd-dl-t', text: it.title })]); })) : h('div', { class: 'wd-muted', text: 'Найближчих термінів немає' }),
        h('button', { type: 'button', class: 'wd-link', text: 'Призначення →', onclick: tab('lms') })
      ];
    } },
    { id: 'risk', title: 'Ризик-радар', ico: 'radar', size: 's', build: () => {
      if (!SP.RiskRadar) return [];
      const s = SP.RiskRadar.summary();
      return [
        h('div', { class: 'wd-risk' }, [h('span', { class: 'is-high' }, [h('b', { text: String(s.high) }), h('small', { text: 'високий' })]), h('span', { class: 'is-mid' }, [h('b', { text: String(s.mid) }), h('small', { text: 'середній' })]), h('span', { class: 'is-ok' }, [h('b', { text: String(s.ok) }), h('small', { text: 'норма' })])]),
        s.top.length ? h('ul', { class: 'wd-risk-top' }, s.top.map((r) => h('li', {}, [h('span', { text: r.st.name }), h('b', { class: 'is-' + r.level, text: String(r.risk) })]))) : h('div', { class: 'wd-okline', text: '🎉 Усі студенти без ризику' }),
        h('button', { type: 'button', class: 'wd-link', text: 'Відкрити радар →', onclick: () => { close(); SP.RiskRadar.open(); } })
      ];
    } },
    { id: 'group', title: 'Група К-41', ico: 'students', size: 's', build: () => {
      const list = students().filter((s) => s.group === 'К-41');
      if (!list.length) return [h('div', { class: 'wd-empty' }, [h('b', { text: 'Немає студентів К-41' })])];
      const ds = (SP.TeacherView && SP.TeacherView.DISCIPLINES) || [];
      const avgOf = (s) => { const v = ds.map((d) => s.grades && s.grades[d.id] && Number(s.grades[d.id].final)).filter((x) => x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
      const avg = Math.round(list.reduce((a, s) => a + avgOf(s), 0) / list.length);
      const att = Math.round(list.reduce((a, s) => a + (Number(s.attendance) || 0), 0) / list.length);
      const best = list.slice().sort((a, b) => avgOf(b) - avgOf(a))[0];
      return [
        h('div', { class: 'wd-duo' }, [h('span', {}, [h('b', { text: String(avg) }), h('small', { text: 'сер. бал' })]), h('span', {}, [h('b', { text: att + '%' }), h('small', { text: 'відвідуваність' })]), h('span', {}, [h('b', { text: String(list.length) }), h('small', { text: 'студентів' })])]),
        h('div', { class: 'wd-best' }, [h('span', { text: '🏆' }), h('span', {}, [h('b', { text: best.name }), h('small', { text: 'найвищий середній бал: ' + Math.round(avgOf(best)) })])]),
        h('button', { type: 'button', class: 'wd-link', text: 'Журнал оцінок →', onclick: tab('gradebook') })
      ];
    } },
    { id: 'focus', title: 'Фокус-таймер', ico: 'clock', size: 's', build: () => {
      const s = focusState(); const m = FOCUS_MODES[s.mode] || FOCUS_MODES.focus;
      const setMode = (k) => { writeJ(LS.focus, { mode: k, endAt: 0, leftSec: FOCUS_MODES[k].min * 60, running: false, done: s.done || 0 }); armFocusWatch(); repaint(); };
      const toggle = () => { const st = focusState(); if (st.running) { st.leftSec = focusLeft(st); st.running = false; } else { st.endAt = Date.now() + st.leftSec * 1000; st.running = true; } writeJ(LS.focus, st); armFocusWatch(); repaint(); };
      return [
        h('div', { class: 'wd-fmodes' }, Object.keys(FOCUS_MODES).map((k) => h('button', { type: 'button', class: 'wd-fm' + (s.mode === k ? ' is-on' : ''), text: FOCUS_MODES[k].label, onclick: () => setMode(k) }))),
        h('div', { class: 'wd-ftime' + (s.running ? ' is-run' : ''), 'data-live': 'focus' }),
        h('div', { class: 'wd-fctrl' }, [
          h('button', { type: 'button', class: 'wd-fbtn is-main', text: s.running ? '⏸ Пауза' : '▶ Старт', onclick: toggle }),
          h('button', { type: 'button', class: 'wd-fbtn', title: 'Скинути', text: '↺', onclick: () => setMode(s.mode) })
        ]),
        h('div', { class: 'wd-muted', text: m.label + ' ' + m.min + ' хв • сесій сьогодні: ' + (s.done || 0) })
      ];
    } },
    { id: 'note', title: 'Швидка нотатка', ico: 'notepad', size: 'm', build: () => {
      const ta = h('textarea', { class: 'wd-note', rows: 5, placeholder: 'Ідеї, нагадування, домашнє завдання… Зберігається автоматично', 'aria-label': 'Швидка нотатка' });
      ta.value = readJ(LS.note, '');
      const info = h('small', { class: 'wd-muted' });
      const upd = () => { info.textContent = ta.value.length + ' симв. • збережено'; };
      let t = 0; ta.addEventListener('input', () => { global.clearTimeout(t); info.textContent = 'зберігаю…'; t = global.setTimeout(() => { writeJ(LS.note, ta.value); upd(); }, 350); });
      upd();
      return [ta, h('div', { class: 'wd-note-foot' }, [info,
        h('button', { type: 'button', class: 'wd-link', text: '📘 У Word', onclick: () => { if (!ta.value.trim()) { toast('Нотатка порожня', true); return; } writeJ(LS.note, ta.value); close(); if (SP.WordProcessor) { SP.WordProcessor.createDocument('Нотатка ' + new Date().toLocaleDateString('uk-UA'), ta.value.split('\n').map((l) => '<p>' + l.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])) + '</p>').join(''), true); if (global.location.hash === '#/docs' && SP.appRoute) SP.appRoute(); } } })])];
    } },
    { id: 'holiday', title: 'Свята', ico: 'xmas_tree', size: 's', build: () => {
      const n = new Date(); n.setHours(0, 0, 0, 0);
      const mk = (m, d, name, ico) => { let x = new Date(n.getFullYear(), m, d); if (x < n) x = new Date(n.getFullYear() + 1, m, d); return { name: name, ico: ico, days: Math.round((x - n) / 86400000) }; };
      const list = [mk(11, 25, 'Різдво Христове', '🎄'), mk(0, 1, 'Новий рік', '🎆'), mk(0, 6, 'Святвечір (за старим стилем)', '⭐'), mk(0, 19, 'Водохреще', '💧')].sort((a, b) => a.days - b.days).slice(0, 3);
      return [h('ul', { class: 'wd-hol' }, list.map((x) => h('li', {}, [h('span', { class: 'wd-hol-i', text: x.ico }), h('span', { class: 'wd-hol-n', text: x.name }), h('b', { text: x.days === 0 ? 'сьогодні!' : x.days + ' дн.' })])))];
    } }
  ];
  const DEFAULT_ORDER = WIDGETS.map((w) => w.id);
  const order = () => { const o = pref('widgets.order', null); const ids = Array.isArray(o) ? o.filter((id) => DEFAULT_ORDER.indexOf(id) !== -1) : []; DEFAULT_ORDER.forEach((id) => { if (ids.indexOf(id) === -1) ids.push(id); }); return ids; };
  const hidden = () => { const v = pref('widgets.hidden', []); return Array.isArray(v) ? v : []; };

  /* ---------- Панель ---------- */
  let panel = null; let grid = null; let liveTimer = 0; let editMode = false;
  function liveTick() {
    if (!panel) return;
    const n = new Date(); const nowSec = n.getHours() * 3600 + n.getMinutes() * 60 + n.getSeconds();
    panel.querySelectorAll('[data-live]').forEach((el) => {
      const k = el.getAttribute('data-live');
      if (k === 'clock') el.textContent = n.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      else if (k === 'count') { const left = Number(el.getAttribute('data-target')) * 60 - nowSec; el.textContent = (el.getAttribute('data-kind') === 'end' ? 'До дзвінка ' : 'Почнеться через ') + mmss(left); if (left <= 0) repaint(); }
      else if (k === 'pbar') { const a = Number(el.getAttribute('data-a')) * 60; const b = Number(el.getAttribute('data-b')) * 60; el.style.width = Math.max(0, Math.min(100, (nowSec - a) / (b - a) * 100)).toFixed(1) + '%'; }
      else if (k === 'focus') el.textContent = mmss(focusLeft(focusState()));
    });
  }
  function repaint() {
    if (!grid) return;
    const sc = grid.scrollTop;
    grid.textContent = '';
    const hid = hidden(); let dragId = null;
    order().forEach((id) => {
      const w = WIDGETS.find((x) => x.id === id); if (!w) return;
      const isHidden = hid.indexOf(id) !== -1;
      if (isHidden && !editMode) return;
      let body;
      try { body = w.build(); } catch (e) { body = [h('div', { class: 'wd-muted', text: 'Не вдалося завантажити віджет' })]; }
      const card = h('section', { class: 'wd-card size-' + w.size + (isHidden ? ' is-hidden' : ''), 'data-id': id, draggable: editMode ? 'true' : 'false' }, [
        h('header', { class: 'wd-head' }, [AI(w.ico, 20), h('span', { text: w.title }),
          editMode ? h('button', { type: 'button', class: 'wd-vis', title: isHidden ? 'Показати' : 'Сховати', text: isHidden ? '👁 Показати' : '🙈 Сховати', onclick: () => { const cur = hidden(); setPref('widgets.hidden', isHidden ? cur.filter((x) => x !== id) : cur.concat(id)); repaint(); } }) : null]),
        h('div', { class: 'wd-body' }, body)
      ]);
      if (editMode) {
        card.addEventListener('dragstart', (e) => { dragId = id; card.classList.add('is-drag'); try { e.dataTransfer.setData('text/plain', id); } catch (er) { /* */ } });
        card.addEventListener('dragend', () => card.classList.remove('is-drag'));
        card.addEventListener('dragover', (e) => { e.preventDefault(); card.classList.add('is-over'); });
        card.addEventListener('dragleave', () => card.classList.remove('is-over'));
        card.addEventListener('drop', (e) => { e.preventDefault(); card.classList.remove('is-over'); if (!dragId || dragId === id) return; const o = order().filter((x) => x !== dragId); o.splice(o.indexOf(id), 0, dragId); setPref('widgets.order', o); repaint(); });
      }
      grid.appendChild(card);
    });
    if (!grid.children.length) grid.appendChild(h('p', { class: 'wd-muted', text: 'Усі віджети сховано — натисніть «Налаштувати», щоб повернути.' }));
    grid.scrollTop = sc;
    liveTick();
  }
  function open() {
    if (panel) { close(); return; }
    if (SP.Shell && SP.Shell.close) SP.Shell.close();
    editMode = false;
    grid = h('div', { class: 'wd-grid' });
    const editBtn = h('button', { type: 'button', class: 'wd-hbtn', text: '⚙ Налаштувати', title: 'Сховати / показати віджети, змінити порядок перетягуванням' });
    editBtn.addEventListener('click', () => { editMode = !editMode; editBtn.textContent = editMode ? '✓ Готово' : '⚙ Налаштувати'; editBtn.classList.toggle('is-on', editMode); panel.classList.toggle('is-edit', editMode); repaint(); });
    const n = new Date(); const hr = n.getHours();
    panel = h('aside', { class: 'wd-panel', role: 'dialog', 'aria-label': 'Віджети' }, [
      h('div', { class: 'wd-top' }, [
        h('div', {}, [h('strong', { class: 'wd-hello', text: (hr < 6 ? 'Доброї ночі' : hr < 12 ? 'Доброго ранку' : hr < 18 ? 'Доброго дня' : 'Доброго вечора') + ', Наталіє Миколаївно!' }), h('small', { class: 'wd-sub', text: 'Віджети StudyPlanner • Alt+W' })]),
        h('div', { class: 'wd-top-acts' }, [
          editBtn,
          h('button', { type: 'button', class: 'wd-hbtn', title: 'Оновити дані', text: '⟳', onclick: () => repaint() }),
          h('button', { type: 'button', class: 'wd-hbtn', title: 'Закрити (Esc)', text: '✕', onclick: close })
        ])
      ]),
      grid
    ]);
    const shade = h('div', { class: 'wd-shade', onclick: close });
    doc.body.appendChild(shade); doc.body.appendChild(panel);
    repaint();
    liveTimer = global.setInterval(liveTick, 1000);
    global.requestAnimationFrame(() => { if (panel) { panel.classList.add('is-open'); shade.classList.add('is-open'); } });
    const b = doc.getElementById('btn-widgets'); if (b) b.classList.add('is-active');
  }
  function close() {
    if (!panel) return;
    const el = panel; const sh = doc.querySelector('.wd-shade'); panel = null; grid = null;
    global.clearInterval(liveTimer);
    el.classList.remove('is-open'); if (sh) sh.classList.remove('is-open');
    global.setTimeout(() => { el.remove(); if (sh) sh.remove(); }, 260);
    const b = doc.getElementById('btn-widgets'); if (b) b.classList.remove('is-active');
  }
  const WG_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="3" width="8" height="10" rx="2.2" fill="#60a5fa"/><rect x="13" y="3" width="8" height="6" rx="2.2" fill="#f472b6"/><rect x="13" y="11" width="8" height="10" rx="2.2" fill="#34d399"/><rect x="3" y="15" width="8" height="6" rx="2.2" fill="#fbbf24"/></svg>';
  function init() {
    if (!doc || !SP.DOM) return;
    const place = () => {
      if (doc.getElementById('btn-widgets')) return true;
      const sb = doc.getElementById('btn-start'); if (!sb) return false;
      const b = h('button', { type: 'button', class: 'icon-btn wd-btn', id: 'btn-widgets', title: 'Віджети (Alt+W): пари, терміни, ризик-радар, фокус-таймер, нотатка', 'aria-label': 'Віджети' });
      b.innerHTML = WG_SVG; b.addEventListener('click', (e) => { e.stopPropagation(); open(); });
      sb.parentNode.insertBefore(b, sb.nextSibling); return true;
    };
    if (!place()) { let n = 0; const t = global.setInterval(() => { if (place() || ++n > 40) global.clearInterval(t); }, 100); }
    doc.addEventListener('keydown', (e) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyW')) { e.preventDefault(); e.stopPropagation(); open(); return; }
      if (e.key === 'Escape' && panel && !doc.querySelector('.lms-modal-ov')) { close(); }
    }, true);
    global.addEventListener('hashchange', close);
    armFocusWatch();
  }
  SP.Widgets = { open: open, close: close, isOpen: () => !!panel, WIDGETS: WIDGETS };
  if (doc) { if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', () => global.setTimeout(init, 30)); else global.setTimeout(init, 30); }
})(window);
