/**
 * modules/teacherLms.js — [UI Subsystem] Призначення студентам (LMS), інструменти журналу оцінок та статистика.
 * - Викладач: тести з конструктором питань, ДЗ, лекції, практичні, лабораторні, контрольні; файли та посилання;
 *   адресати — групи або окремі студенти; дедлайни; перевірка здач, коментарі, повернення, запис у журнал.
 * - Студент: «Мої завдання», завантаження матеріалів, здача тексту й файлів, проходження тесту з автооцінкою.
 * - Журнал: налаштування ваг М1/Лаб/М2, редагування з причиною, видалення окремої оцінки, історія змін зі скасуванням.
 * - Статистика: SVG-графіки та інфографіка (розподіл ECTS, середні бали, відвідуваність, виконання завдань, активність).
 * Версія 7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const KEY = 'studyplanner.lms';
  const SVGNS = 'http://www.w3.org/2000/svg';

  const KINDS = {
    test: { ico: '🧪', name: 'Тест', color: '#7c3aed', col: 'm1' },
    control: { ico: '📝', name: 'Контрольна', color: '#dc2626', col: 'm2' },
    homework: { ico: '🏠', name: 'Домашнє завдання', color: '#0284c7', col: 'lab' },
    lecture: { ico: '📖', name: 'Лекція', color: '#059669', col: null },
    practical: { ico: '🛠️', name: 'Практична', color: '#d97706', col: 'lab' },
    lab: { ico: '🔬', name: 'Лабораторна', color: '#db2777', col: 'lab' }
  };
  const KIND_ORDER = ['test', 'homework', 'lecture', 'practical', 'lab', 'control'];
  const KIND_APP = { test: 'test', homework: 'homework', lecture: 'lecture', practical: 'practical', lab: 'lab', control: 'control' };
  const kindTile = (k, size) => (SP.AppIcons ? SP.DOM.h('span', { class: 'lms-tile is-app' }, [SP.AppIcons.el(KIND_APP[k], size || 44)]) : SP.DOM.h('span', { class: 'lms-tile', text: KINDS[k].ico }));
  const MAX_FILE = 1.5 * 1024 * 1024;

  const ui = { filter: 'all', course: 'all', q: '', reviewId: null, studentId: null, studentFilter: 'active' };

  /* ---------------- Сховище ---------------- */
  function seed() {
    const today = SP.todayISO();
    const now = new Date().toISOString();
    return {
      items: [
        { id: 'lms-1', kind: 'lecture', title: 'Лекція 5. Стек протоколів TCP/IP', courseId: 'cn', topic: 'Модуль 2. Мережева модель', description: 'Опрацюйте конспект лекції та презентацію. Зверніть увагу на інкапсуляцію даних між рівнями.', dueDate: SP.shiftIsoDate(today, 2), dueTime: '18:00', durationMin: 0, maxScore: 0, attempts: 1, groups: ['К-41'], students: [], files: [], links: [{ label: 'RFC 791 — Internet Protocol', url: 'https://datatracker.ietf.org/doc/html/rfc791' }], questions: [], status: 'published', createdAt: now },
        { id: 'lms-2', kind: 'test', title: 'Тест: Моделі OSI та TCP/IP', courseId: 'cn', topic: 'Модуль 2', description: 'Онлайн-тест із 4 питань. Одна спроба, 10 хвилин.', dueDate: SP.shiftIsoDate(today, 3), dueTime: '23:59', durationMin: 10, maxScore: 100, attempts: 1, groups: ['К-41', 'КН-31'], students: [], files: [], links: [],
          questions: [
            { q: 'Скільки рівнів має модель ISO/OSI?', opts: ['4', '5', '7', '8'], correct: 2 },
            { q: 'Який протокол гарантує надійну доставку?', opts: ['UDP', 'TCP', 'ICMP', 'ARP'], correct: 1 },
            { q: 'Скільки хостів у підмережі /24?', opts: ['256', '254', '126', '510'], correct: 1 },
            { q: 'На якому рівні працює маршрутизатор?', opts: ['Фізичному', 'Канальному', 'Мережевому', 'Прикладному'], correct: 2 }
          ], status: 'published', createdAt: now },
        { id: 'lms-3', kind: 'homework', title: 'ДЗ: Розрахунок підмереж VLSM', courseId: 'cn', topic: 'Адресація IPv4', description: 'Розподіліть мережу 192.168.55.0/24 для 60, 28, 12 і 6 хостів. Здайте таблицю з адресами мереж, масками й діапазонами (файл або текст).', dueDate: SP.shiftIsoDate(today, 5), dueTime: '20:00', durationMin: 0, maxScore: 100, attempts: 2, groups: ['К-41'], students: [], files: [], links: [], questions: [], status: 'published', createdAt: now },
        { id: 'lms-4', kind: 'practical', title: 'Практична: Планувальники процесів', courseId: 'os', topic: 'Модуль 3', description: 'Змоделюйте FCFS, SJF і Round Robin для 5 процесів, порівняйте середній час очікування.', dueDate: SP.shiftIsoDate(today, 7), dueTime: '14:45', durationMin: 80, maxScore: 100, attempts: 1, groups: ['КН-31', 'К-41'], students: [], files: [], links: [], questions: [], status: 'published', createdAt: now }
      ],
      submissions: [
        { id: 'sub-1', itemId: 'lms-3', studentId: 'st-2', text: 'Таблицю розрахунків додано у файлі.', files: [], answers: null, score: 92, autoScore: null, comment: 'Акуратно, але перевірте широкомовну адресу 3-ї підмережі.', status: 'graded', submittedAt: now, gradedAt: now, attempt: 1 }
      ],
      gradeLog: []
    };
  }
  function load() {
    try {
      const r = JSON.parse(global.localStorage.getItem(KEY) || 'null');
      if (r && Array.isArray(r.items)) { r.submissions = r.submissions || []; r.gradeLog = r.gradeLog || []; if (!r.quiz2) { r.items.push(quiz2Demo()); r.quiz2 = true; save(r); } return r; }
    } catch (e) {}
    const s = seed(); s.items.push(quiz2Demo()); s.quiz2 = true; save(s); return s;
  }
  /** v7.3.8: демо-тест з усіма типами питань Конструктора тестів 2.0 */
  function quiz2Demo() {
    const today = SP.todayISO();
    return { id: 'lms-quiz2', kind: 'test', title: 'Тест 2.0: Мережі — усі типи питань', courseId: 'cn', topic: 'Модуль 2', description: 'Демонстраційний тест: одна й кілька відповідей, так / ні, коротка відповідь, відповідність. Питання й варіанти перемішуються.', dueDate: SP.shiftIsoDate(today, 9), dueTime: '20:00', durationMin: 15, maxScore: 100, attempts: 2, groups: ['К-41'], students: [], files: [], links: [], shuffle: true, status: 'draft', createdAt: new Date().toISOString(),
      questions: [
        { type: 'single', q: 'Яка маска відповідає префіксу /26?', opts: ['255.255.255.0', '255.255.255.192', '255.255.255.224', '255.255.255.128'], correct: 1, points: 1 },
        { type: 'multi', q: 'Які протоколи працюють на транспортному рівні?', opts: ['TCP', 'IP', 'UDP', 'HTTP', 'SCTP'], correctMulti: [0, 2, 4], points: 3 },
        { type: 'tf', q: 'Комутатор (switch) працює на канальному рівні моделі OSI.', opts: ['Правда', 'Неправда'], correct: 0, points: 1 },
        { type: 'short', q: 'Який порт за замовчуванням використовує HTTPS?', answers: ['443', 'порт 443'], points: 2 },
        { type: 'match', q: 'Установіть відповідність між протоколом і портом', pairs: [['SSH', '22'], ['DNS', '53'], ['SMTP', '25'], ['HTTP', '80']], points: 4 }
      ] };
  }
  function save(db) {
    try { global.localStorage.setItem(KEY, JSON.stringify(db)); return true; }
    catch (e) { if (SP.DOM) SP.DOM.toast('Сховище браузера переповнене — прикріплюйте великі файли посиланням (Google Диск)', true); return false; }
  }

  /* ---------------- Утиліти ---------------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmtSize = (n) => n > 1048576 ? (n / 1048576).toFixed(1) + ' МБ' : Math.max(1, Math.round(n / 1024)) + ' КБ';
  function dueInfo(item) {
    if (!item.dueDate) return { text: 'Без терміну', cls: '' };
    const due = new Date(item.dueDate + 'T' + (item.dueTime || '23:59') + ':00');
    const ms = due - new Date();
    const d = Math.floor(Math.abs(ms) / 86400000);
    const hh = Math.floor((Math.abs(ms) % 86400000) / 3600000);
    const when = due.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' }) + ', ' + (item.dueTime || '23:59');
    if (ms < 0) return { text: 'Термін минув • ' + when, cls: 'is-over', over: true };
    if (ms < 86400000) return { text: 'Сьогодні до ' + (item.dueTime || '23:59') + ' • залишилось ' + hh + ' год', cls: 'is-soon' };
    return { text: 'До ' + when + ' • ще ' + d + ' дн.', cls: d <= 2 ? 'is-soon' : '' };
  }
  function targetStudents(item, students) {
    return students.filter((s) => (item.students || []).indexOf(s.id) !== -1 || (item.groups || []).indexOf(s.group) !== -1);
  }
  function lastSub(db, itemId, studentId) {
    const list = db.submissions.filter((x) => x.itemId === itemId && x.studentId === studentId);
    return list.length ? list[list.length - 1] : null;
  }
  function getCourses() {
    return (SP.TeacherView && SP.TeacherView.DISCIPLINES) ? SP.TeacherView.DISCIPLINES : [{ id: 'cn', code: 'КМ', icon: '🌐', title: 'Комп’ютерні мережі' }];
  }
  function courseOf(id) { return getCourses().find((c) => c.id === id) || getCourses()[0]; }
  function readFiles(fileList, cb) {
    const files = Array.from(fileList || []);
    const out = [];
    let left = files.length;
    if (!left) { cb(out); return; }
    files.forEach((f) => {
      if (f.size > MAX_FILE) {
        SP.DOM.toast('«' + f.name + '» більший за 1,5 МБ — додайте його посиланням (Google Диск)', true);
        if (--left === 0) cb(out);
        return;
      }
      const r = new FileReader();
      r.onload = (ev) => { out.push({ id: SP.newId('f-'), name: f.name, size: f.size, mime: f.type || '', dataUrl: ev.target.result }); if (--left === 0) cb(out); };
      r.onerror = () => { if (--left === 0) cb(out); };
      r.readAsDataURL(f);
    });
  }
  function fileIco(name) {
    const ext = String(name || '').split('.').pop().toLowerCase();
    return ({ pdf: '📕', doc: '📘', docx: '📘', ppt: '📙', pptx: '📙', xls: '📗', xlsx: '📗', csv: '📗', png: '🖼️', jpg: '🖼️', jpeg: '🖼️', gif: '🖼️', zip: '🗜️', rar: '🗜️', txt: '📄', py: '🐍', js: '🟨', html: '🌐' })[ext] || '📎';
  }
  function fileChip(f, onRemove) {
    const h = SP.DOM.h;
    return h('span', { class: 'lms-file' }, [
      h('span', { text: fileIco(f.name) }),
      f.dataUrl ? h('a', { href: f.dataUrl, download: f.name, text: f.name, title: 'Завантажити' }) : h('a', { href: f.url, target: '_blank', rel: 'noopener noreferrer', text: f.name || f.label || f.url }),
      f.size ? h('small', { text: fmtSize(f.size) }) : null,
      onRemove ? h('button', { type: 'button', class: 'lms-x', title: 'Прибрати', text: '✕', onclick: onRemove }) : null
    ]);
  }

  /* ---------------- Модальне вікно ---------------- */
  function modal(title, body, actions, opts) {
    const h = SP.DOM.h;
    opts = opts || {};
    const close = () => { doc.removeEventListener('keydown', onKey, true); if (ov.parentNode) ov.parentNode.removeChild(ov); if (opts.onClose) opts.onClose(); };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    const ov = h('div', { class: 'lms-modal-ov', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, [
      h('div', { class: 'lms-modal' + (opts.wide ? ' is-wide' : '') }, [
        h('div', { class: 'lms-modal-head' }, [h('h3', { text: title }), h('button', { type: 'button', class: 'lms-x lms-x-lg', title: 'Закрити (Esc)', text: '✕', onclick: close })]),
        h('div', { class: 'lms-modal-body' }, body),
        actions && actions.length ? h('div', { class: 'lms-modal-foot' }, actions.map((a) => h('button', {
          type: 'button', class: 'btn' + (a.primary ? ' btn-primary' : '') + (a.danger ? ' btn-danger' : ''), text: a.label,
          onclick: () => { if (a.onClick && a.onClick(close) === false) return; if (!a.keepOpen) close(); }
        }))) : null
      ])
    ]);
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
    doc.addEventListener('keydown', onKey, true);
    doc.body.appendChild(ov);
    const f = ov.querySelector('input:not([type=checkbox]):not([type=radio]):not([type=file]),textarea,select');
    if (f) global.setTimeout(() => f.focus({ preventScroll: true }), 30);
    return close;
  }
  function confirmBox(title, text, okLabel, onOk) {
    modal(title, [SP.DOM.h('p', { style: 'margin:0;', text: text })], [{ label: 'Скасувати' }, { label: okLabel || 'Так', danger: true, onClick: onOk }]);
  }

  /* ==========================================================================
     ЖУРНАЛ ОЦІНОК: ваги, редагування з причиною, видалення, історія змін
     ========================================================================== */
  function getGradeSettings(data) {
    data.gradeSettings = Object.assign({ wM1: 30, wLab: 40, wM2: 30, pass: 60, round: 'round', autoFinal: true }, data.gradeSettings || {});
    return data.gradeSettings;
  }
  function computeFinal(g, data) {
    const s = getGradeSettings(data);
    const parts = [['m1', s.wM1], ['lab', s.wLab], ['m2', s.wM2]].filter((p) => g[p[0]] !== null && g[p[0]] !== '' && g[p[0]] !== undefined).map((p) => [Number(g[p[0]]), Number(p[1])]);
    /* v7.2.5: окремі графи з вагою в підсумку */
    if (g.extra && Array.isArray(data.gradeCols)) {
      data.gradeCols.forEach((c) => {
        if (!c.inFinal || !(Number(c.weight) > 0)) return;
        const n = colNorm(c, g.extra[c.id]);
        if (n !== null) parts.push([n, Number(c.weight)]);
      });
    }
    const wSum = parts.reduce((a, p) => a + p[1], 0);
    if (!parts.length || !wSum) return null;
    const v = parts.reduce((a, p) => a + p[0] * p[1], 0) / wSum;
    const fn = s.round === 'ceil' ? Math.ceil : s.round === 'floor' ? Math.floor : Math.round;
    return Math.max(0, Math.min(100, fn(v)));
  }
  /* ==========================================================================
     v7.2.5: ОКРЕМІ ГРАФИ ОЦІНОК (колоквіум, ПР-3, самостійна, присутність…)
     ========================================================================== */
  const COL_KINDS = {
    score100: { name: 'Бали 0–100', short: '100', max: 100 },
    score12: { name: '12-бальна шкала', short: '12', max: 12 },
    score5: { name: '5-бальна шкала', short: '5', max: 5 },
    pass: { name: 'Зараховано / не зараховано', short: 'зар.' },
    att: { name: 'Присутність (+ / н)', short: '+/н' }
  };
  const COL_COLORS = ['#2563eb', '#7c3aed', '#db2777', '#ea580c', '#16a34a', '#0891b2', '#ca8a04', '#475569'];
  function getCols(data, courseId) {
    data.gradeCols = Array.isArray(data.gradeCols) ? data.gradeCols : [];
    return data.gradeCols.filter((c) => !courseId || c.courseId === courseId);
  }
  function colNorm(col, v) {
    if (v === null || v === undefined || v === '') return null;
    const k = COL_KINDS[col.kind] || COL_KINDS.score100;
    if (col.kind === 'pass') return v === 'зар' ? 100 : 0;
    if (col.kind === 'att') return v === '+' ? 100 : 0;
    return Math.max(0, Math.min(100, Number(v) / k.max * 100));
  }
  /** css-тон комірки: good / mid / bad */
  function colTone(col, v) {
    const n = colNorm(col, v);
    if (n === null) return '';
    return n >= 82 ? 'is-good' : n >= 60 ? 'is-mid' : 'is-bad';
  }
  function colStats(data, col, students) {
    const vals = students.map((st) => { const g = st.grades && st.grades[col.courseId]; return g && g.extra ? g.extra[col.id] : null; }).filter((v) => v !== null && v !== undefined && v !== '');
    if (!vals.length) return { filled: 0, avg: '—' };
    if (col.kind === 'pass') return { filled: vals.length, avg: Math.round(vals.filter((v) => v === 'зар').length / vals.length * 100) + '% зар.' };
    if (col.kind === 'att') return { filled: vals.length, avg: Math.round(vals.filter((v) => v === '+').length / vals.length * 100) + '% прис.' };
    return { filled: vals.length, avg: (vals.reduce((a, b) => a + Number(b), 0) / vals.length).toFixed(1) };
  }
  function recalcAll(data, courseId) {
    (data.students || []).forEach((st) => {
      const g = st.grades && st.grades[courseId];
      if (g && !g.manualFinal) g.final = computeFinal(g, data);
    });
  }
  /** Діалог створення / зміни графи */
  function openColDialog(data, course, col, onSaved) {
    const h = SP.DOM.h;
    const isNew = !col;
    const cur = col || { title: '', kind: 'score100', date: new Date().toISOString().slice(0, 10), color: COL_COLORS[getCols(data, course.id).length % COL_COLORS.length], inFinal: false, weight: 10 };
    const tInp = h('input', { type: 'text', value: cur.title, maxlength: '24', placeholder: 'Напр.: Колоквіум, ПР-3, Самостійна' });
    const kSel = h('select', { disabled: !isNew }, Object.keys(COL_KINDS).map((k) => h('option', { value: k, text: COL_KINDS[k].name, selected: k === cur.kind })));
    const dInp = h('input', { type: 'date', value: cur.date || '' });
    let color = cur.color;
    const sw = h('div', { class: 'gc-swatches' });
    const drawSw = () => { sw.textContent = ''; COL_COLORS.forEach((c) => sw.appendChild(h('button', { type: 'button', class: 'gc-sw' + (c === color ? ' is-on' : ''), style: 'background:' + c, title: c, onclick: () => { color = c; drawSw(); } }))); };
    drawSw();
    const finChk = h('input', { type: 'checkbox', checked: !!cur.inFinal });
    const wInp = h('input', { type: 'number', min: '1', max: '100', value: String(cur.weight || 10), style: 'width:80px' });
    const finRow = h('div', { class: 'gc-final-row' }, [h('label', { class: 'gc-chk' }, [finChk, h('span', { text: 'Враховувати в підсумку з вагою' })]), wInp, h('span', { class: 'gc-hint', text: '% (поряд з М1 / Лаб / М2)' })]);
    const syncFin = () => { const sc = kSel.value.indexOf('score') === 0; finRow.style.display = sc ? '' : 'none'; wInp.disabled = !finChk.checked; };
    kSel.addEventListener('change', syncFin); finChk.addEventListener('change', syncFin); syncFin();
    modal((isNew ? '➕ Нова графа оцінок' : '✏️ Графа «' + cur.title + '»') + ' • ' + course.code, [
      h('label', { class: 'lms-field' }, [h('span', { text: 'Назва графи' }), tInp]),
      h('div', { class: 'lms-grid2' }, [
        h('label', { class: 'lms-field' }, [h('span', { text: 'Шкала' + (isNew ? '' : ' (не змінюється)') }), kSel]),
        h('label', { class: 'lms-field' }, [h('span', { text: 'Дата заняття' }), dInp])
      ]),
      h('div', { class: 'lms-field' }, [h('span', { text: 'Колір графи' }), sw]),
      finRow
    ], [
      { label: 'Скасувати' },
      { label: isNew ? 'Створити графу' : 'Зберегти', primary: true, onClick: () => {
        const title = tInp.value.trim();
        if (!title) { SP.DOM.toast('Вкажіть назву графи', true); tInp.focus(); return false; }
        const inFinal = kSel.value.indexOf('score') === 0 && finChk.checked;
        if (isNew) {
          getCols(data);
          data.gradeCols.push({ id: SP.newId('gc-'), courseId: course.id, title: title, kind: kSel.value, date: dInp.value, color: color, inFinal: inFinal, weight: Math.max(1, Math.min(100, Number(wInp.value) || 10)), createdAt: new Date().toISOString() });
        } else {
          Object.assign(col, { title: title, date: dInp.value, color: color, inFinal: inFinal, weight: Math.max(1, Math.min(100, Number(wInp.value) || 10)) });
        }
        recalcAll(data, course.id);
        if (onSaved) onSaved(isNew ? 'Графу «' + title + '» додано ✅' : 'Графу «' + title + '» оновлено');
        return true;
      } }
    ]);
  }
  function deleteCol(data, col, onSaved) {
    const backup = { col: Object.assign({}, col), idx: data.gradeCols.indexOf(col), vals: {} };
    (data.students || []).forEach((st) => { const g = st.grades && st.grades[col.courseId]; if (g && g.extra && col.id in g.extra) { backup.vals[st.id] = g.extra[col.id]; delete g.extra[col.id]; } });
    data.gradeCols = data.gradeCols.filter((c) => c.id !== col.id);
    recalcAll(data, col.courseId);
    if (onSaved) onSaved('Графу «' + col.title + '» видалено');
    undoSnack('Графу «' + col.title + '» видалено', () => {
      data.gradeCols.splice(Math.max(0, backup.idx), 0, backup.col);
      (data.students || []).forEach((st) => { if (st.id in backup.vals) { const g = st.grades[col.courseId]; g.extra = g.extra || {}; g.extra[col.id] = backup.vals[st.id]; } });
      recalcAll(data, col.courseId);
      if (onSaved) onSaved('Графу відновлено ↩');
    });
  }
  /** Комірка графи для рядка студента */
  function colCell(data, st, col, onSaved) {
    const h = SP.DOM.h;
    const g = st.grades[col.courseId];
    g.extra = g.extra || {};
    const v = g.extra[col.id];
    const commit = (nv) => {
      const prev = g.extra[col.id] === undefined ? null : g.extra[col.id];
      if (nv === prev) return;
      if (nv === null) delete g.extra[col.id]; else g.extra[col.id] = nv;
      logGrade(data, { studentId: st.id, student: st.name, courseId: col.courseId, field: 'col:' + col.id, from: prev, to: nv, reason: 'Окрема графа' });
      const prevFinal = g.final;
      if (col.inFinal && !g.manualFinal) g.final = computeFinal(g, data);
      if (nv === null && prev !== null) {
        onSaved(null);
        undoSnack('«' + col.title + '»: оцінку видалено — ' + st.name, () => { g.extra[col.id] = prev; g.final = prevFinal; onSaved('Оцінку відновлено ↩'); });
      } else onSaved(null);
    };
    if (col.kind === 'pass' || col.kind === 'att') {
      const opts = col.kind === 'pass' ? [['', '—'], ['зар', 'зар.'], ['н/з', 'н/з']] : [['', '—'], ['+', '+'], ['н', 'н']];
      const sel = h('select', { class: 'gc-cell gc-sel ' + colTone(col, v), title: col.title + ' • ' + st.name }, opts.map((o) => h('option', { value: o[0], text: o[1], selected: (v || '') === o[0] })));
      sel.addEventListener('change', () => commit(sel.value || null));
      return sel;
    }
    const max = (COL_KINDS[col.kind] || COL_KINDS.score100).max;
    const inp = h('input', { type: 'number', min: '0', max: String(max), class: 'gc-cell ' + colTone(col, v), value: v === null || v === undefined ? '' : String(v), placeholder: '—', title: col.title + ' (0–' + max + ') • ' + st.name });
    inp.addEventListener('change', () => commit(inp.value.trim() === '' ? null : Math.max(0, Math.min(max, Math.round(Number(inp.value) || 0)))));
    inp.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const all = Array.from(doc.querySelectorAll('.gc-cell[data-col="' + col.id + '"]'));
      const i = all.indexOf(inp); const nx = all[i + (e.key === 'ArrowUp' ? -1 : 1)];
      if (nx) { e.preventDefault(); inp.dispatchEvent(new Event('change')); global.setTimeout(() => { const again = doc.querySelectorAll('.gc-cell[data-col="' + col.id + '"]')[i + (e.key === 'ArrowUp' ? -1 : 1)]; if (again) { again.focus({ preventScroll: false }); if (again.select) again.select(); } }, 30); }
    });
    return inp;
  }
  /** Заголовок графи з меню дій */
  function colHeader(data, course, col, students, onSaved) {
    const h = SP.DOM.h;
    const st = colStats(data, col, students);
    const menu = () => {
      const fillInp = h('input', { type: col.kind === 'pass' || col.kind === 'att' ? 'text' : 'number', placeholder: col.kind === 'pass' ? 'зар' : col.kind === 'att' ? '+' : 'Бал', style: 'width:90px' });
      modal('Графа «' + col.title + '»', [
        h('p', { class: 'gc-hint', text: COL_KINDS[col.kind].name + (col.date ? ' • ' + col.date : '') + ' • заповнено ' + st.filled + ' з ' + students.length + ' • середнє ' + st.avg + (col.inFinal ? ' • у підсумку ' + col.weight + '%' : '') }),
        h('div', { class: 'gc-menu-row' }, [h('span', { text: 'Заповнити порожні значенням' }), fillInp])
      ], [
        { label: '🗑 Видалити графу', danger: true, onClick: () => { deleteCol(data, col, onSaved); return true; } },
        { label: '🧹 Очистити', onClick: () => {
          const bak = {}; students.forEach((s2) => { const g = s2.grades[col.courseId]; if (g.extra && col.id in g.extra) { bak[s2.id] = g.extra[col.id]; delete g.extra[col.id]; } });
          recalcAll(data, col.courseId); onSaved('Графу очищено');
          undoSnack('Графу «' + col.title + '» очищено', () => { students.forEach((s2) => { if (s2.id in bak) { const g = s2.grades[col.courseId]; g.extra = g.extra || {}; g.extra[col.id] = bak[s2.id]; } }); recalcAll(data, col.courseId); onSaved('Відновлено ↩'); });
          return true;
        } },
        { label: '✏️ Змінити', onClick: () => { global.setTimeout(() => openColDialog(data, course, col, onSaved), 0); return true; } },
        { label: 'Заповнити', primary: true, onClick: () => {
          let val = fillInp.value.trim(); if (!val) { SP.DOM.toast('Вкажіть значення', true); return false; }
          if (col.kind.indexOf('score') === 0) val = Math.max(0, Math.min(COL_KINDS[col.kind].max, Math.round(Number(val) || 0)));
          else if (col.kind === 'pass') val = /^н/i.test(val) ? 'н/з' : 'зар';
          else val = /^н/i.test(val) ? 'н' : '+';
          const changed = [];
          students.forEach((s2) => { const g = s2.grades[col.courseId]; g.extra = g.extra || {}; if (g.extra[col.id] === undefined || g.extra[col.id] === null || g.extra[col.id] === '') { g.extra[col.id] = val; changed.push(s2); } });
          recalcAll(data, col.courseId); onSaved('Заповнено: ' + changed.length);
          if (changed.length) undoSnack('Заповнено ' + changed.length + ' комірок', () => { changed.forEach((s2) => { delete s2.grades[col.courseId].extra[col.id]; }); recalcAll(data, col.courseId); onSaved('Скасовано ↩'); });
          return true;
        } }
      ]);
    };
    return h('th', { class: 'gc-th', style: '--gc:' + col.color }, [
      h('button', { type: 'button', class: 'gc-th-btn', title: 'Дії з графою «' + col.title + '»', onclick: menu }, [
        h('span', { class: 'gc-th-title', text: col.title }),
        h('span', { class: 'gc-th-sub', text: (col.date ? col.date.slice(8, 10) + '.' + col.date.slice(5, 7) + ' • ' : '') + COL_KINDS[col.kind].short + (col.inFinal ? ' • ' + col.weight + '%' : '') })
      ])
    ]);
  }

  function logGrade(data, e) {
    data.gradeLog = Array.isArray(data.gradeLog) ? data.gradeLog : [];
    data.gradeLog.unshift(Object.assign({ id: SP.newId('gl-'), at: new Date().toISOString() }, e));
    if (data.gradeLog.length > 200) data.gradeLog.length = 200;
  }
  const FIELD_NAMES = { m1: 'Модуль 1', lab: 'Лабораторні', m2: 'Модуль 2', final: 'Підсумок' };
  function fieldLabel(data, f) {
    if (FIELD_NAMES[f]) return FIELD_NAMES[f];
    if (String(f).indexOf('col:') === 0) { const c = (data.gradeCols || []).find((x) => x.id === f.slice(4)); return c ? 'Графа «' + c.title + '»' : 'Окрема графа'; }
    return String(f);
  }

  /** Діалог редагування оцінок студента з однієї дисципліни */
  function openGradeEditor(data, student, course, onSaved) {
    const h = SP.DOM.h;
    student.grades = student.grades || {};
    const g = student.grades[course.id] = student.grades[course.id] || { m1: null, lab: null, m2: null, final: null, note: '' };
    const draft = { m1: g.m1, lab: g.lab, m2: g.m2, final: g.final, note: g.note || '' };
    const s = getGradeSettings(data);
    let manualFinal = Boolean(g.manualFinal);
    const inputs = {};
    const preview = h('div', { class: 'lms-grade-preview' });
    const paintPreview = () => {
      const auto = computeFinal(draft, data);
      if (!manualFinal) { draft.final = auto; inputs.final.value = auto === null ? '' : String(auto); }
      const v = draft.final;
      const ects = v === null || v === '' ? null : (v >= 90 ? 'A' : v >= 82 ? 'B' : v >= 74 ? 'C' : v >= 64 ? 'D' : v >= s.pass ? 'E' : 'FX');
      preview.textContent = '';
      preview.appendChild(h('strong', { text: v === null || v === '' ? '—' : String(v) }));
      preview.appendChild(h('span', { text: ects ? 'ECTS ' + ects + (v < s.pass ? ' • нижче порогу ' + s.pass : ' • зараховано') : 'Оцінки немає' }));
      preview.className = 'lms-grade-preview ' + (ects === null ? '' : (v < s.pass ? 'is-bad' : v >= 90 ? 'is-top' : 'is-ok'));
    };
    const row = (f) => {
      const inp = h('input', { type: 'number', min: '0', max: '100', step: '1', value: draft[f] === null || draft[f] === undefined ? '' : String(draft[f]), placeholder: '—', 'aria-label': FIELD_NAMES[f] });
      inputs[f] = inp;
      inp.addEventListener('input', () => {
        const v = inp.value.trim();
        draft[f] = v === '' ? null : Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
        if (f === 'final') { manualFinal = v !== ''; manualCb.checked = manualFinal; }
        paintPreview();
      });
      const weight = f === 'final' ? 'авто за вагами' : 'вага ' + (f === 'm1' ? s.wM1 : f === 'lab' ? s.wLab : s.wM2) + '%';
      return h('div', { class: 'lms-grade-row' }, [
        h('label', {}, [h('b', { text: FIELD_NAMES[f] }), h('small', { text: weight })]),
        h('div', { class: 'lms-stepper' }, [
          h('button', { type: 'button', text: '−5', onclick: () => { inp.value = String(Math.max(0, (Number(inp.value) || 0) - 5)); inp.dispatchEvent(new Event('input')); } }),
          inp,
          h('button', { type: 'button', text: '+5', onclick: () => { inp.value = String(Math.min(100, (Number(inp.value) || 0) + 5)); inp.dispatchEvent(new Event('input')); } }),
          h('button', { type: 'button', class: 'lms-del', title: 'Видалити цю оцінку', text: '🗑', onclick: () => { inp.value = ''; inp.dispatchEvent(new Event('input')); } })
        ])
      ]);
    };
    const manualCb = h('input', { type: 'checkbox', checked: manualFinal });
    manualCb.addEventListener('change', () => { manualFinal = manualCb.checked; paintPreview(); });
    const reason = h('select', {}, ['Виправлення помилки', 'Перескладання', 'Апеляція', 'Додаткові бали', 'Пропуск з поважної причини', 'Інше'].map((r) => h('option', { value: r, text: r })));
    const note = h('textarea', { placeholder: 'Коментар до оцінки (бачить студент)…', rows: '2' });
    note.value = draft.note;
    const body = [
      h('div', { class: 'lms-grade-head' }, [
        h('div', {}, [h('strong', { text: student.name }), h('span', { text: student.group + ' • ' + course.icon + ' ' + course.title })]),
        preview
      ]),
      row('m1'), row('lab'), row('m2'), row('final'),
      h('label', { class: 'lms-check' }, [manualCb, h('span', { text: 'Виставити підсумок вручну (не перераховувати за вагами)' })]),
      h('div', { class: 'lms-form-grid' }, [
        h('label', { class: 'lms-field' }, [h('span', { text: 'Причина зміни' }), reason]),
        h('label', { class: 'lms-field' }, [h('span', { text: 'Коментар' }), note])
      ])
    ];
    paintPreview();
    modal('Редагування оцінки', body, [
      { label: 'Видалити всі оцінки', danger: true, onClick: () => {
        ['m1', 'lab', 'm2', 'final'].forEach((f) => { if (g[f] !== null && g[f] !== undefined) logGrade(data, { studentId: student.id, student: student.name, courseId: course.id, field: f, from: g[f], to: null, reason: 'Видалення оцінки' }); g[f] = null; });
        g.manualFinal = false;
        if (onSaved) onSaved('Оцінки студента ' + student.name + ' видалено');
      } },
      { label: 'Скасувати' },
      { label: 'Зберегти', primary: true, onClick: () => {
        let changes = 0;
        ['m1', 'lab', 'm2', 'final'].forEach((f) => {
          const from = g[f] === undefined ? null : g[f];
          const to = draft[f] === undefined ? null : draft[f];
          if (from !== to) { logGrade(data, { studentId: student.id, student: student.name, courseId: course.id, field: f, from: from, to: to, reason: reason.value }); g[f] = to; changes++; }
        });
        g.manualFinal = manualFinal;
        g.note = note.value.trim();
        if (onSaved) onSaved(changes ? 'Оцінку оновлено (' + changes + ' змін) • ' + student.name : 'Коментар збережено');
      } }
    ]);
  }

  /** Панель «Налаштування оцінювання + Історія змін» під журналом */
  function buildGradeToolsPanel(data, ctx) {
    const h = SP.DOM.h;
    const s = getGradeSettings(data);
    const course = ctx.course;
    const num = (key, min, max) => {
      const i = h('input', { type: 'number', min: String(min), max: String(max), value: String(s[key]) });
      i.addEventListener('input', () => { s[key] = Math.max(min, Math.min(max, Number(i.value) || 0)); sumLbl.textContent = 'Сума ваг: ' + (s.wM1 + s.wLab + s.wM2) + '%'; sumLbl.classList.toggle('is-bad', s.wM1 + s.wLab + s.wM2 !== 100); });
      return i;
    };
    const sumLbl = h('span', { class: 'lms-sum' + (s.wM1 + s.wLab + s.wM2 !== 100 ? ' is-bad' : ''), text: 'Сума ваг: ' + (s.wM1 + s.wLab + s.wM2) + '%' });
    const roundSel = h('select', {}, [['round', 'Математичне'], ['ceil', 'На користь студента'], ['floor', 'Донизу']].map((o) => h('option', { value: o[0], text: o[1], selected: s.round === o[0] })));
    roundSel.addEventListener('change', () => { s.round = roundSel.value; });
    const recompute = () => {
      let n = 0;
      data.students.forEach((st) => {
        const g = st.grades && st.grades[course.id];
        if (!g || g.manualFinal) return;
        const v = computeFinal(g, data);
        if (v !== g.final) { logGrade(data, { studentId: st.id, student: st.name, courseId: course.id, field: 'final', from: g.final, to: v, reason: 'Перерахунок за вагами' }); g.final = v; n++; }
      });
      return n;
    };
    const log = (data.gradeLog || []).filter((e) => !course || e.courseId === course.id).slice(0, 25);
    const undo = (e) => {
      const st = data.students.find((x) => x.id === e.studentId);
      if (!st || !st.grades[e.courseId]) { SP.DOM.toast('Студента вже немає в журналі', true); return; }
      gSet(st.grades[e.courseId], e.field, e.from);
      if (e.field !== 'final' && !st.grades[e.courseId].manualFinal) st.grades[e.courseId].final = computeFinal(st.grades[e.courseId], data);
      logGrade(data, { studentId: st.id, student: st.name, courseId: e.courseId, field: e.field, from: e.to, to: e.from, reason: 'Скасування зміни' });
      ctx.onSaved('Зміну скасовано: ' + st.name + ' • ' + fieldLabel(data, e.field));
    };
    const showV = (v) => (v === null || v === undefined || v === '' ? '—' : String(v));
    return h('section', { class: 'lms-panel-row' }, [
      h('div', { class: 'panel lms-panel' }, [
        h('h3', { text: '⚙️ Налаштування оцінювання' }),
        h('p', { class: 'lms-muted', text: 'Підсумок = зважене середнє наявних оцінок. Порожні (видалені) оцінки не враховуються.' }),
        h('div', { class: 'lms-form-grid is-4' }, [
          h('label', { class: 'lms-field' }, [h('span', { text: 'Вага М1, %' }), num('wM1', 0, 100)]),
          h('label', { class: 'lms-field' }, [h('span', { text: 'Вага Лаб., %' }), num('wLab', 0, 100)]),
          h('label', { class: 'lms-field' }, [h('span', { text: 'Вага М2, %' }), num('wM2', 0, 100)]),
          h('label', { class: 'lms-field' }, [h('span', { text: 'Поріг зарахування' }), num('pass', 0, 100)]),
          h('label', { class: 'lms-field' }, [h('span', { text: 'Округлення' }), roundSel])
        ]),
        h('div', { class: 'lms-actions' }, [
          sumLbl,
          h('button', { type: 'button', class: 'btn btn-small', text: 'Зберегти', onclick: () => { if (s.wM1 + s.wLab + s.wM2 !== 100) { SP.DOM.toast('Сума ваг має дорівнювати 100%', true); return; } ctx.onSaved('Налаштування оцінювання збережено'); } }),
          h('button', { type: 'button', class: 'btn btn-small btn-primary', text: 'Зберегти й перерахувати підсумки', onclick: () => { if (s.wM1 + s.wLab + s.wM2 !== 100) { SP.DOM.toast('Сума ваг має дорівнювати 100%', true); return; } const n = recompute(); ctx.onSaved('Перераховано підсумків: ' + n + ' (' + course.code + ')'); } })
        ])
      ]),
      h('div', { class: 'panel lms-panel' }, [
        h('h3', { text: '📜 Історія змін оцінок • ' + (course ? course.code : '') }),
        log.length ? h('div', { class: 'lms-log' }, log.map((e) => h('div', { class: 'lms-log-row' }, [
          h('div', {}, [
            h('strong', { text: e.student + ' • ' + fieldLabel(data, e.field) }),
            h('span', { text: showV(e.from) + ' → ' + showV(e.to) + ' • ' + (e.reason || '') + ' • ' + new Date(e.at).toLocaleString('uk-UA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) })
          ]),
          h('button', { type: 'button', class: 'btn btn-small', title: 'Повернути попереднє значення', text: '↩ Скасувати', onclick: () => undo(e) })
        ]))) : h('p', { class: 'lms-muted', text: 'Змін ще не було. Кожне редагування, видалення чи перерахунок з’являтиметься тут.' })
      ])
    ]);
  }


  /* ==========================================================================
     ШВИДКЕ ВИСТАВЛЕННЯ / ВИДАЛЕННЯ ОЦІНОК (v7.4.2 RS8) + плашка «Скасувати»
     ========================================================================== */
  const qg = { field: 'lab', preset: 90, multi: false, sel: {}, mode: 'chips' };
  let snackTimer = null;
  function undoSnack(text, onUndo) {
    const h = SP.DOM.h;
    let el = doc.getElementById('sp-undo-snack');
    if (el) el.remove();
    global.clearTimeout(snackTimer);
    el = h('div', { id: 'sp-undo-snack', class: 'sp-snack', role: 'status' }, [
      h('span', { text: text }),
      onUndo ? h('button', { type: 'button', text: '↩ Скасувати', onclick: () => { el.remove(); onUndo(); } }) : null,
      h('button', { type: 'button', class: 'sp-snack-x', title: 'Закрити', text: '✕', onclick: () => el.remove() })
    ]);
    doc.body.appendChild(el);
    snackTimer = global.setTimeout(() => { if (el.parentNode) { el.classList.add('is-out'); global.setTimeout(() => el.remove(), 260); } }, 9000);
  }
  /** Застосувати пакет змін; повертає функцію відкату */
  /* поле може бути 'm1' | 'lab' | 'm2' | 'final' | 'col:<id>' (окрема графа) */
  function gGet(g, f) {
    if (f.indexOf('col:') === 0) { const v = g.extra ? g.extra[f.slice(4)] : null; return v === undefined ? null : v; }
    return g[f] === undefined ? null : g[f];
  }
  function gSet(g, f, v) {
    if (f.indexOf('col:') === 0) { g.extra = g.extra || {}; if (v === null) delete g.extra[f.slice(4)]; else g.extra[f.slice(4)] = v; return; }
    g[f] = v;
  }
  function applyGrades(data, course, changes, reason) {
    const batch = [];
    changes.forEach((c) => {
      const st = c.st;
      st.grades = st.grades || {};
      const g = st.grades[course.id] = st.grades[course.id] || { m1: null, lab: null, m2: null, final: null, note: '' };
      const from = gGet(g, c.field);
      const fromFinal = g.final === undefined ? null : g.final;
      const fromManual = Boolean(g.manualFinal);
      if (from === c.value) return;
      gSet(g, c.field, c.value);
      if (c.field === 'final') g.manualFinal = c.value !== null;
      else if (!g.manualFinal) g.final = computeFinal(g, data);
      logGrade(data, { studentId: st.id, student: st.name, courseId: course.id, field: c.field, from: from, to: c.value, reason: reason });
      batch.push({ g: g, st: st, field: c.field, from: from, fromFinal: fromFinal, fromManual: fromManual });
    });
    return {
      count: batch.length,
      undo: () => {
        batch.forEach((b) => {
          logGrade(data, { studentId: b.st.id, student: b.st.name, courseId: course.id, field: b.field, from: b.g[b.field], to: b.from, reason: 'Скасування: ' + reason });
          gSet(b.g, b.field, b.from); b.g.final = b.fromFinal; b.g.manualFinal = b.fromManual;
        });
      }
    };
  }
  const PRESETS = [100, 95, 90, 85, 82, 78, 74, 70, 64, 60, 50];
  const presetColor = (v) => (v === null ? '#64748b' : v >= 90 ? '#16a34a' : v >= 82 ? '#0ea5e9' : v >= 74 ? '#6366f1' : v >= 60 ? '#f59e0b' : '#dc2626');

  function buildQuickGradePanel(data, ctx) {
    const h = SP.DOM.h;
    const course = ctx.course;
    const students = ctx.students;
    const commit = (changes, reason, label) => {
      const res = applyGrades(data, course, changes, reason);
      if (!res.count) { SP.DOM.toast('Без змін', false); return; }
      ctx.onSaved(null);
      undoSnack(label + ' • ' + res.count + ' зм.', () => { res.undo(); ctx.onSaved('Зміни скасовано ↩'); });
    };
    const qCols = getCols(data, course.id).filter((c) => c.kind === 'score100');
    if (qg.field.indexOf('col:') === 0 && !qCols.some((c) => 'col:' + c.id === qg.field)) qg.field = 'lab';
    const valOf = (st) => { const g = st.grades && st.grades[course.id]; return g ? gGet(g, qg.field) : null; };
    const setPreset = (v) => { qg.preset = v; ctx.onRefreshLocal ? ctx.onRefreshLocal() : ctx.onSaved(null); };

    const fieldSeg = h('div', { class: 'qg-seg' }, [['m1', 'Модуль 1'], ['lab', 'Лабораторні'], ['m2', 'Модуль 2']].concat(qCols.map((c) => ['col:' + c.id, '📑 ' + c.title, c.color])).concat([['final', 'Підсумок']]).map((f) => h('button', {
      type: 'button', class: 'qg-seg-btn' + (qg.field === f[0] ? ' active' : ''), text: f[1], style: f[2] ? '--gc:' + f[2] : null, onclick: () => { qg.field = f[0]; ctx.onSaved(null); }
    })));
    const customInp = h('input', { type: 'number', min: '0', max: '100', class: 'qg-custom', placeholder: 'свій', value: PRESETS.indexOf(qg.preset) === -1 && qg.preset !== null ? String(qg.preset) : '' });
    customInp.addEventListener('change', () => { const v = customInp.value.trim(); if (v !== '') { qg.preset = Math.max(0, Math.min(100, Math.round(Number(v) || 0))); ctx.onSaved(null); } });
    const presetBar = h('div', { class: 'qg-presets' }, PRESETS.map((v) => h('button', {
      type: 'button', class: 'qg-preset' + (qg.preset === v ? ' active' : ''), style: '--pc:' + presetColor(v), text: String(v), onclick: () => setPreset(v)
    })).concat([customInp, h('button', { type: 'button', class: 'qg-preset is-del' + (qg.preset === null ? ' active' : ''), style: '--pc:#dc2626', title: 'Режим видалення оцінки', text: '🗑 Видалити', onclick: () => setPreset(null) })]));

    const fieldName = fieldLabel(data, qg.field);
    const actionText = qg.preset === null ? 'Клік по студенту — видалити «' + fieldName + '»' : 'Клік по студенту — поставити ' + qg.preset + ' у «' + fieldName + '»';
    const selIds = Object.keys(qg.sel).filter((k) => qg.sel[k] && students.some((s) => s.id === k));
    const chips = h('div', { class: 'qg-chips' }, students.map((st) => {
      const v = valOf(st);
      const picked = Boolean(qg.sel[st.id]);
      return h('button', {
        type: 'button', class: 'qg-chip' + (picked ? ' is-picked' : '') + (v === null ? ' is-empty' : ''), style: '--pc:' + presetColor(v),
        title: qg.multi ? 'Обрати / зняти' : actionText,
        onclick: () => {
          if (qg.multi) { qg.sel[st.id] = !qg.sel[st.id]; ctx.onSaved(null); return; }
          commit([{ st: st, field: qg.field, value: qg.preset }], qg.preset === null ? 'Швидке видалення' : 'Швидке виставлення', st.name.split(' ')[0] + ': ' + fieldName + ' ' + (v === null ? '—' : v) + ' → ' + (qg.preset === null ? '—' : qg.preset));
        }
      }, [
        qg.multi ? h('span', { class: 'qg-check', text: picked ? '✓' : '' }) : null,
        h('span', { class: 'qg-name', text: st.name }),
        h('b', { class: 'qg-val', text: v === null ? '—' : String(v) })
      ]);
    }));

    // Режим послідовного введення з клавіатури
    const sheet = qg.mode === 'sheet' ? h('div', { class: 'qg-sheet' }, students.map((st, i) => {
      const v = valOf(st);
      const inp = h('input', { type: 'number', min: '0', max: '100', value: v === null ? '' : String(v), placeholder: '—', 'data-qg': String(i), 'aria-label': st.name });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); const n = sheet.querySelector('[data-qg="' + (i + 1) + '"]'); if (n) { n.focus({ preventScroll: false }); n.select(); } else saveSheet(); }
        if (e.key === 'ArrowUp') { e.preventDefault(); const n = sheet.querySelector('[data-qg="' + (i - 1) + '"]'); if (n) { n.focus(); n.select(); } }
        if (e.key === 'Delete') { inp.value = ''; }
      });
      inp.addEventListener('input', () => { const t = inp.value.trim(); inp.style.borderColor = presetColor(t === '' ? null : Number(t)); });
      return h('label', { class: 'qg-sheet-row' }, [h('span', { class: 'qg-sheet-n', text: String(i + 1) }), h('span', { class: 'qg-name', text: st.name + ' • ' + st.group }), inp]);
    })) : null;
    const saveSheet = () => {
      const changes = [];
      sheet.querySelectorAll('input[data-qg]').forEach((inp) => {
        const st = students[Number(inp.getAttribute('data-qg'))];
        const t = inp.value.trim();
        const val = t === '' ? null : Math.max(0, Math.min(100, Math.round(Number(t) || 0)));
        if (valOf(st) !== val) changes.push({ st: st, field: qg.field, value: val });
      });
      commit(changes, 'Введення колонки «' + fieldName + '»', 'Колонку «' + fieldName + '» збережено');
    };

    return h('section', { class: 'panel qg-panel' }, [
      h('div', { class: 'qg-head' }, [
        h('div', { class: 'qg-title' }, [SP.AppIcons ? SP.AppIcons.el('grades', 40) : null, h('div', {}, [h('h3', { text: 'Швидке виставлення оцінок • ' + course.code }), h('p', { class: 'lms-muted', text: qg.mode === 'sheet' ? 'Вводьте бали по черзі: Enter — наступний студент, порожньо — видалити оцінку' : (qg.multi ? 'Оберіть студентів, потім застосуйте бал до всіх обраних' : actionText) })])]),
        h('div', { class: 'qg-modes' }, [
          h('button', { type: 'button', class: 'qg-seg-btn' + (qg.mode === 'chips' && !qg.multi ? ' active' : ''), text: '👆 По кліку', onclick: () => { qg.mode = 'chips'; qg.multi = false; ctx.onSaved(null); } }),
          h('button', { type: 'button', class: 'qg-seg-btn' + (qg.mode === 'chips' && qg.multi ? ' active' : ''), text: '☑️ Масово', onclick: () => { qg.mode = 'chips'; qg.multi = true; ctx.onSaved(null); } }),
          h('button', { type: 'button', class: 'qg-seg-btn' + (qg.mode === 'sheet' ? ' active' : ''), text: '⌨️ Введення колонки', onclick: () => { qg.mode = 'sheet'; ctx.onSaved(null); } })
        ])
      ]),
      fieldSeg,
      qg.mode === 'chips' ? presetBar : null,
      qg.mode === 'chips' ? chips : sheet,
      qg.mode === 'chips' && qg.multi ? h('div', { class: 'lms-actions' }, [
        h('button', { type: 'button', class: 'btn btn-small', text: 'Обрати всіх (' + students.length + ')', onclick: () => { students.forEach((s) => { qg.sel[s.id] = true; }); ctx.onSaved(null); } }),
        h('button', { type: 'button', class: 'btn btn-small', text: 'Обрати без оцінки', onclick: () => { qg.sel = {}; students.forEach((s) => { if (valOf(s) === null) qg.sel[s.id] = true; }); ctx.onSaved(null); } }),
        h('button', { type: 'button', class: 'btn btn-small', text: 'Зняти вибір', onclick: () => { qg.sel = {}; ctx.onSaved(null); } }),
        h('button', { type: 'button', class: 'btn btn-small btn-primary', disabled: !selIds.length, text: (qg.preset === null ? '🗑 Видалити в обраних' : 'Поставити ' + qg.preset + ' обраним') + ' (' + selIds.length + ')', onclick: () => {
          const ch = students.filter((s) => qg.sel[s.id]).map((s) => ({ st: s, field: qg.field, value: qg.preset }));
          qg.sel = {};
          commit(ch, qg.preset === null ? 'Масове видалення' : 'Масове виставлення', (qg.preset === null ? 'Видалено «' : 'Виставлено ' + qg.preset + ' у «') + fieldName + '»');
        } }),
        h('button', { type: 'button', class: 'btn btn-small btn-danger', disabled: !selIds.length, text: '🗑 Очистити всі оцінки обраних', onclick: () => {
          const ch = [];
          students.filter((s) => qg.sel[s.id]).forEach((s) => ['m1', 'lab', 'm2', 'final'].forEach((f) => ch.push({ st: s, field: f, value: null })));
          qg.sel = {};
          commit(ch, 'Масове очищення', 'Оцінки обраних студентів очищено');
        } })
      ]) : null,
      qg.mode === 'sheet' ? h('div', { class: 'lms-actions' }, [
        h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '💾 Зберегти колонку «' + fieldName + '»', onclick: saveSheet }),
        h('button', { type: 'button', class: 'btn btn-small', text: 'Заповнити порожні: ' + (qg.preset === null ? '—' : qg.preset), onclick: () => { sheet.querySelectorAll('input[data-qg]').forEach((i) => { if (!i.value.trim() && qg.preset !== null) i.value = String(qg.preset); }); } })
      ]) : null
    ]);
  }

  /* ==========================================================================
     SVG-ГРАФІКИ (без бібліотек)
     ========================================================================== */
  function svg(tag, attrs, kids) {
    const el = doc.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach((k) => el.setAttribute(k, attrs[k]));
    (kids || []).forEach((c) => { if (c) el.appendChild(typeof c === 'string' ? doc.createTextNode(c) : c); });
    return el;
  }
  function barChart(rows, opts) {
    opts = opts || {};
    const W = 520; const H = opts.h || 220; const padL = 36; const padB = 34; const padT = 16;
    const max = opts.max || Math.max(1, ...rows.map((r) => r.v));
    const bw = (W - padL - 10) / rows.length;
    const g = [];
    [0, 0.25, 0.5, 0.75, 1].forEach((t) => {
      const y = padT + (H - padT - padB) * (1 - t);
      g.push(svg('line', { x1: padL, x2: W - 6, y1: y, y2: y, class: 'ch-grid' }));
      g.push(svg('text', { x: padL - 6, y: y + 4, 'text-anchor': 'end', class: 'ch-axis' }, [String(Math.round(max * t))]));
    });
    rows.forEach((r, i) => {
      const bh = (H - padT - padB) * (r.v / max);
      const x = padL + i * bw + bw * 0.18;
      const y = H - padB - bh;
      const rect = svg('rect', { x: x, y: y, width: bw * 0.64, height: Math.max(0, bh), rx: 5, fill: r.color || 'var(--primary)', class: 'ch-bar' }, [svg('title', {}, [r.l + ': ' + r.v + (opts.unit || '')])]);
      rect.style.animationDelay = (i * 0.05) + 's';
      g.push(rect);
      g.push(svg('text', { x: x + bw * 0.32, y: y - 5, 'text-anchor': 'middle', class: 'ch-val' }, [String(r.v) + (opts.unit || '')]));
      g.push(svg('text', { x: x + bw * 0.32, y: H - padB + 16, 'text-anchor': 'middle', class: 'ch-axis' }, [r.l]));
    });
    return svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'lms-chart', role: 'img', 'aria-label': opts.label || 'Діаграма' }, g);
  }
  function donut(parts, center, sub) {
    const R = 70; const C = 2 * Math.PI * R;
    const total = Math.max(1, parts.reduce((a, p) => a + p.v, 0));
    let off = 0;
    const kids = [svg('circle', { cx: 100, cy: 100, r: R, class: 'ch-track' })];
    parts.forEach((p) => {
      const len = C * (p.v / total);
      const c = svg('circle', { cx: 100, cy: 100, r: R, fill: 'none', stroke: p.color, 'stroke-width': 26, 'stroke-dasharray': len + ' ' + (C - len), 'stroke-dashoffset': -off, transform: 'rotate(-90 100 100)', class: 'ch-arc' }, [svg('title', {}, [p.l + ': ' + p.v])]);
      kids.push(c);
      off += len;
    });
    kids.push(svg('text', { x: 100, y: 98, 'text-anchor': 'middle', class: 'ch-center' }, [center]));
    kids.push(svg('text', { x: 100, y: 120, 'text-anchor': 'middle', class: 'ch-axis' }, [sub || '']));
    return svg('svg', { viewBox: '0 0 200 200', class: 'lms-donut', role: 'img', 'aria-label': sub || 'Кругова діаграма' }, kids);
  }
  function lineChart(points, opts) {
    opts = opts || {};
    const W = 520; const H = 200; const padL = 30; const padB = 28; const padT = 14;
    const max = Math.max(1, ...points.map((p) => p.v));
    const step = (W - padL - 10) / Math.max(1, points.length - 1);
    const xy = points.map((p, i) => [padL + i * step, padT + (H - padT - padB) * (1 - p.v / max)]);
    const d = xy.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = d + ' L' + xy[xy.length - 1][0] + ' ' + (H - padB) + ' L' + padL + ' ' + (H - padB) + ' Z';
    const kids = [svg('path', { d: area, class: 'ch-area' }), svg('path', { d: d, class: 'ch-line' })];
    xy.forEach((p, i) => {
      kids.push(svg('circle', { cx: p[0], cy: p[1], r: 3.5, class: 'ch-dot' }, [svg('title', {}, [points[i].l + ': ' + points[i].v])]));
      if (i % Math.ceil(points.length / 7) === 0 || i === points.length - 1) kids.push(svg('text', { x: p[0], y: H - 8, 'text-anchor': 'middle', class: 'ch-axis' }, [points[i].l]));
    });
    return svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'lms-chart', role: 'img', 'aria-label': opts.label || 'Графік' }, kids);
  }
  const ECTS = [['A', 90, '#16a34a'], ['B', 82, '#0ea5e9'], ['C', 74, '#6366f1'], ['D', 64, '#f59e0b'], ['E', 60, '#f97316'], ['FX', 0, '#dc2626']];
  const ectsOf = (v) => (ECTS.find((e) => v >= e[1]) || ECTS[5])[0];

  /** Вкладка «Статистика та інфографіка» для викладача */
  function buildStatsTab(storage, data, ctx) {
    const h = SP.DOM.h;
    const db = load();
    const courses = getCourses();
    const course = ctx.course || courses[0];
    const finals = data.students.map((s) => (s.grades && s.grades[course.id] ? s.grades[course.id].final : null)).filter((v) => v !== null && v !== undefined && v !== '');
    const avg = finals.length ? (finals.reduce((a, b) => a + Number(b), 0) / finals.length) : 0;
    const quality = finals.length ? Math.round(finals.filter((v) => v >= 74).length / finals.length * 100) : 0;
    const pass = getGradeSettings(data).pass;
    const success = finals.length ? Math.round(finals.filter((v) => v >= pass).length / finals.length * 100) : 0;
    const attAvg = data.students.length ? Math.round(data.students.reduce((a, s) => a + (Number(s.attendance) || 0), 0) / data.students.length) : 0;
    const items = db.items.filter((i) => i.status === 'published');
    let need = 0; let done = 0; let graded = 0;
    items.forEach((it) => targetStudents(it, data.students).forEach((st) => { need++; const sb = lastSub(db, it.id, st.id); if (sb) { done++; if (sb.status === 'graded') graded++; } }));
    const kpi = (ico, val, lbl, sub, color) => h('div', { class: 'lms-kpi', style: '--kpi:' + color }, [
      h('span', { class: 'lms-kpi-ico', text: ico }), h('div', {}, [h('strong', { text: val }), h('span', { text: lbl }), sub ? h('small', { text: sub }) : null])
    ]);
    const ectsCounts = ECTS.map((e) => ({ l: e[0], v: finals.filter((v) => ectsOf(v) === e[0]).length, color: e[2] }));
    const courseAvgs = courses.map((c) => {
      const f = data.students.map((s) => (s.grades && s.grades[c.id] ? Number(s.grades[c.id].final) : NaN)).filter((v) => !isNaN(v));
      return { l: c.code, v: f.length ? Math.round(f.reduce((a, b) => a + b, 0) / f.length) : 0, color: c.id === course.id ? 'var(--primary)' : '#94a3b8' };
    });
    const attBuckets = [['<70', 0, 70], ['70–79', 70, 80], ['80–89', 80, 90], ['90–95', 90, 96], ['96–100', 96, 101]].map((b) => ({ l: b[0], v: data.students.filter((s) => s.attendance >= b[1] && s.attendance < b[2]).length, color: b[1] < 80 ? '#f97316' : '#10b981' }));
    // Активність здач за 14 днів
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const iso = SP.todayISO(d);
      days.push({ l: d.getDate() + '.' + String(d.getMonth() + 1).padStart(2, '0'), v: db.submissions.filter((sb) => String(sb.submittedAt || '').slice(0, 10) === iso).length });
    }
    const byKind = KIND_ORDER.map((k) => ({ l: KINDS[k].name.split(' ')[0], v: items.filter((i) => i.kind === k).length, color: KINDS[k].color })).filter((x) => x.v);
    const ranking = data.students.map((s) => {
      const vals = courses.map((c) => (s.grades && s.grades[c.id] ? Number(s.grades[c.id].final) : NaN)).filter((v) => !isNaN(v));
      return { s: s, gpa: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0 };
    }).sort((a, b) => b.gpa - a.gpa);

    return h('div', { class: 'lms-stats' }, [
      h('div', { class: 'lms-kpis' }, [
        kpi('📈', avg.toFixed(1), 'Середній бал', course.code + ' • ' + finals.length + ' оцінок', '#2563eb'),
        kpi('🏅', quality + '%', 'Якість знань', 'A–C (≥ 74)', '#16a34a'),
        kpi('✅', success + '%', 'Успішність', 'поріг ' + pass, '#0d9488'),
        kpi('🙋', attAvg + '%', 'Відвідуваність', data.students.length + ' студентів', '#d97706'),
        kpi('📬', need ? Math.round(done / need * 100) + '%' : '—', 'Здано завдань', done + ' з ' + need + ' • перевірено ' + graded, '#7c3aed')
      ]),
      h('div', { class: 'lms-chart-grid' }, [
        h('div', { class: 'panel lms-chart-card' }, [h('h3', { text: 'Розподіл ECTS • ' + course.title }), h('div', { class: 'lms-donut-wrap' }, [
          donut(ectsCounts.filter((x) => x.v), String(finals.length), 'оцінок'),
          h('div', { class: 'lms-legend' }, ectsCounts.map((x) => h('span', {}, [h('i', { style: 'background:' + x.color }), x.l + ' — ' + x.v])))
        ])]),
        h('div', { class: 'panel lms-chart-card' }, [h('h3', { text: 'Середній бал за дисциплінами' }), barChart(courseAvgs, { max: 100, label: 'Середній бал' })]),
        h('div', { class: 'panel lms-chart-card' }, [h('h3', { text: 'Активність здачі робіт (14 днів)' }), lineChart(days, { label: 'Здачі за днями' })]),
        h('div', { class: 'panel lms-chart-card' }, [h('h3', { text: 'Відвідуваність студентів' }), barChart(attBuckets, { label: 'Відвідуваність' })]),
        h('div', { class: 'panel lms-chart-card' }, [h('h3', { text: 'Призначення за типами' }), byKind.length ? barChart(byKind, { label: 'Типи завдань' }) : h('p', { class: 'lms-muted', text: 'Ще немає призначень' })]),
        h('div', { class: 'panel lms-chart-card' }, [h('h3', { text: 'Рейтинг студентів (середнє за 5 дисциплін)' }), h('div', { class: 'lms-rank' }, ranking.map((r, i) => h('div', { class: 'lms-rank-row' }, [
          h('span', { class: 'lms-rank-n', text: String(i + 1) }),
          h('span', { class: 'lms-rank-name', text: r.s.name + ' • ' + r.s.group }),
          h('span', { class: 'lms-rank-bar' }, [h('i', { style: 'width:' + Math.round(r.gpa) + '%;background:' + (r.gpa >= 90 ? '#16a34a' : r.gpa >= 74 ? '#0ea5e9' : r.gpa >= pass ? '#f59e0b' : '#dc2626') })]),
          h('b', { text: r.gpa.toFixed(1) })
        ])))])
      ])
    ]);
  }

  /* ==========================================================================
     ВИКЛАДАЧ: ЦЕНТР ПРИЗНАЧЕНЬ
     ========================================================================== */
  function openItemEditor(data, item, onSaved) {
    const h = SP.DOM.h;
    const db = load();
    const base = (item && typeof item === 'object') ? item : null;
    const isNew = !base;
    const courses = getCourses();
    const it = JSON.parse(JSON.stringify(base || {
      id: SP.newId('lms-'), kind: 'homework', title: '', courseId: courses[0].id, topic: '', description: '',
      dueDate: SP.shiftIsoDate(SP.todayISO(), 7), dueTime: '23:59', durationMin: 0, maxScore: 100, attempts: 1,
      groups: [], students: [], files: [], links: [], questions: [], status: 'published', createdAt: new Date().toISOString()
    }));
    if (typeof item === 'string' && KINDS[item]) { it.kind = item; if (item === 'test' || item === 'control') { it.durationMin = 20; it.questions = [{ q: '', opts: ['', '', '', ''], correct: 0 }]; } if (item === 'lecture') it.maxScore = 0; }
    const groups = Array.from(new Set(data.students.map((s) => s.group)));
    if (isNew && !it.groups.length && groups.length) it.groups = [groups[0]];

    const kindBar = h('div', { class: 'lms-seg', role: 'radiogroup' });
    const paintKind = () => {
      kindBar.textContent = '';
      KIND_ORDER.forEach((k) => kindBar.appendChild(h('button', {
        type: 'button', class: 'lms-seg-btn' + (it.kind === k ? ' active' : ''), style: '--k:' + KINDS[k].color, role: 'radio', 'aria-checked': it.kind === k ? 'true' : 'false',
        onclick: () => { it.kind = k; paintKind(); paintTest(); }
      }, [h('span', { text: KINDS[k].ico }), h('span', { text: KINDS[k].name })])));
    };
    const title = h('input', { type: 'text', value: it.title, placeholder: 'Напр.: Лабораторна № 6. Налаштування VLAN', maxlength: '140' });
    const courseSel = h('select', {}, courses.map((c) => h('option', { value: c.id, text: c.icon + ' ' + c.title, selected: c.id === it.courseId })));
    const topic = h('input', { type: 'text', value: it.topic || '', placeholder: 'Тема / модуль' });
    const desc = h('textarea', { rows: '4', placeholder: 'Опис, інструкції, критерії оцінювання…' }); desc.value = it.description || '';
    const dDate = h('input', { type: 'date', value: it.dueDate || '' });
    const dTime = h('input', { type: 'time', value: it.dueTime || '23:59' });
    const dur = h('input', { type: 'number', min: '0', max: '300', value: String(it.durationMin || 0) });
    const maxS = h('input', { type: 'number', min: '0', max: '1000', value: String(it.maxScore || 0) });
    const att = h('input', { type: 'number', min: '1', max: '10', value: String(it.attempts || 1) });
    const statusSel = h('select', {}, [['published', 'Опубліковано (студенти бачать)'], ['draft', 'Чернетка (приховано)']].map((o) => h('option', { value: o[0], text: o[1], selected: it.status === o[0] })));

    // Адресати
    const grpBox = h('div', { class: 'lms-chips' }, groups.map((g) => {
      const cb = h('input', { type: 'checkbox', checked: it.groups.indexOf(g) !== -1 });
      cb.addEventListener('change', () => { it.groups = cb.checked ? it.groups.concat([g]) : it.groups.filter((x) => x !== g); });
      return h('label', { class: 'lms-chip' }, [cb, h('span', { text: '👥 ' + g })]);
    }));
    const stBox = h('div', { class: 'lms-chips is-scroll' }, data.students.map((s) => {
      const cb = h('input', { type: 'checkbox', checked: it.students.indexOf(s.id) !== -1 });
      cb.addEventListener('change', () => { it.students = cb.checked ? it.students.concat([s.id]) : it.students.filter((x) => x !== s.id); });
      return h('label', { class: 'lms-chip' }, [cb, h('span', { text: s.name + ' (' + s.group + ')' })]);
    }));

    // Файли та посилання
    const filesBox = h('div', { class: 'lms-files' });
    const paintFiles = () => {
      filesBox.textContent = '';
      it.files.forEach((f, i) => filesBox.appendChild(fileChip(f, () => { it.files.splice(i, 1); paintFiles(); })));
      it.links.forEach((l, i) => filesBox.appendChild(fileChip({ name: '🔗 ' + l.label, url: l.url }, () => { it.links.splice(i, 1); paintFiles(); })));
      if (!it.files.length && !it.links.length) filesBox.appendChild(h('span', { class: 'lms-muted', text: 'Файлів ще немає' }));
    };
    const fileInp = h('input', { type: 'file', multiple: true, style: 'display:none' });
    fileInp.addEventListener('change', () => readFiles(fileInp.files, (arr) => { it.files = it.files.concat(arr); fileInp.value = ''; paintFiles(); }));
    const dropZone = h('div', { class: 'lms-drop', tabindex: '0', role: 'button', onclick: () => fileInp.click(), onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInp.click(); } } }, [
      h('span', { text: '📎' }), h('span', { text: 'Перетягніть файли сюди або натисніть, щоб вибрати (до 1,5 МБ кожен)' })
    ]);
    ['dragenter', 'dragover'].forEach((ev) => dropZone.addEventListener(ev, (e) => { e.preventDefault(); dropZone.classList.add('is-over'); }));
    ['dragleave', 'drop'].forEach((ev) => dropZone.addEventListener(ev, (e) => { e.preventDefault(); dropZone.classList.remove('is-over'); }));
    dropZone.addEventListener('drop', (e) => readFiles(e.dataTransfer.files, (arr) => { it.files = it.files.concat(arr); paintFiles(); }));
    const linkLbl = h('input', { type: 'text', placeholder: 'Назва (Google Форма, Диск…)' });
    const linkUrl = h('input', { type: 'url', placeholder: 'https://…' });
    const addLink = () => {
      const u = linkUrl.value.trim();
      if (!/^https?:\/\/.+/i.test(u)) { SP.DOM.toast('Введіть посилання, що починається з https://', true); return; }
      it.links.push({ label: linkLbl.value.trim() || u, url: u }); linkLbl.value = ''; linkUrl.value = ''; paintFiles();
    };

    // Конструктор тесту
    const testBox = h('div', { class: 'lms-test-builder' });
    const paintTest = () => {
      testBox.textContent = '';
      const isTest = it.kind === 'test' || it.kind === 'control';
      testBox.style.display = isTest ? '' : 'none';
      dur.parentNode && (dur.parentNode.style.opacity = isTest || it.kind === 'practical' || it.kind === 'lab' ? '1' : '0.55');
      if (!isTest) return;
      const Q = SP.Quiz;
      const totalPts = Q ? it.questions.reduce((a, q) => a + Q.points(q), 0) : it.questions.length;
      const shufChk = h('input', { type: 'checkbox', checked: Boolean(it.shuffle) }); shufChk.addEventListener('change', () => { it.shuffle = shufChk.checked; });
      testBox.appendChild(h('div', { class: 'lms-tb-head' }, [h('strong', { text: '❓ Питання тесту (' + it.questions.length + ') • ' + totalPts + ' б.' }),
        h('label', { class: 'qz-shuffle' }, [shufChk, h('span', { text: '🔀 Перемішувати питання й варіанти для кожного студента' })])]));
      it.questions.forEach((qq, qi) => {
        if (Q) {
          testBox.appendChild(Q.editor(qq, { index: qi, uid: it.id, onChange: paintTest,
            onUp: () => { if (qi > 0) { it.questions.splice(qi - 1, 0, it.questions.splice(qi, 1)[0]); paintTest(); } },
            onDup: () => { it.questions.splice(qi + 1, 0, JSON.parse(JSON.stringify(qq))); paintTest(); },
            onDel: () => { it.questions.splice(qi, 1); paintTest(); } }));
        }
      });
      testBox.appendChild(h('div', { class: 'lms-actions' }, [
        SP.Quiz ? h('div', { class: 'qz-add' }, [h('span', { text: '+ Питання:' })].concat(Object.keys(SP.Quiz.TYPES).map((tk) => h('button', { type: 'button', class: 'btn btn-small' + (tk === 'single' ? ' btn-primary' : ''), text: SP.Quiz.TYPES[tk].ico + ' ' + SP.Quiz.TYPES[tk].name, onclick: () => { it.questions.push(SP.Quiz.blank(tk)); paintTest(); const ins = testBox.querySelectorAll('.lms-q-top input[type=text]'); if (ins.length) ins[ins.length - 1].focus({ preventScroll: false }); } })))) : null,
        SP.Quiz ? null : h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '+ Додати питання', onclick: () => { it.questions.push({ q: '', opts: ['', '', '', ''], correct: 0 }); paintTest(); const ins = testBox.querySelectorAll('.lms-q-top input'); if (ins.length) ins[ins.length - 1].focus({ preventScroll: false }); } }),
        h('button', { type: 'button', class: 'btn btn-small', text: '📋 Вставити списком', onclick: () => {
          const ta = h('textarea', { rows: '10', placeholder: 'Питання 1?\n*Правильна відповідь\nНеправильна\nНеправильна\n\nПитання 2?\n…' });
          modal('Імпорт питань текстом', [h('p', { class: 'lms-muted', text: 'Кожне питання — блок рядків: перший рядок — питання, далі варіанти. Правильний варіант позначте зірочкою *. Блоки розділяйте порожнім рядком.' }), ta], [{ label: 'Скасувати' }, { label: 'Додати', primary: true, onClick: () => {
            const blocks = ta.value.split(/\n\s*\n/).map((b) => b.split('\n').map((l) => l.trim()).filter(Boolean)).filter((b) => b.length >= 3);
            blocks.forEach((b) => { const opts = b.slice(1, 7); let correct = opts.findIndex((o) => o.charAt(0) === '*'); it.questions.push({ q: b[0], opts: opts.map((o) => o.replace(/^\*\s*/, '')), correct: correct < 0 ? 0 : correct }); });
            SP.DOM.toast('Додано питань: ' + blocks.length, false); paintTest();
          } }]);
        } })
      ]));
    };

    const field = (lbl, el, cls) => h('label', { class: 'lms-field' + (cls ? ' ' + cls : '') }, [h('span', { text: lbl }), el]);
    paintKind(); paintFiles();
    const body = [
      kindBar,
      h('div', { class: 'lms-form-grid' }, [field('Назва *', title, 'is-wide'), field('Дисципліна', courseSel), field('Тема / модуль', topic)]),
      field('Опис та інструкції', desc),
      h('div', { class: 'lms-form-grid is-4' }, [field('Термін (дата)', dDate), field('Час', dTime), field('Тривалість, хв', dur), field('Макс. бал', maxS), field('Спроб', att), field('Статус', statusSel)]),
      h('div', { class: 'lms-sub' }, [h('strong', { text: '👥 Кому призначити' }), h('span', { class: 'lms-muted', text: 'Групи повністю та/або окремі студенти' })]),
      grpBox, stBox,
      h('div', { class: 'lms-sub' }, [h('strong', { text: '📎 Файли та посилання' })]),
      dropZone, fileInp,
      h('div', { class: 'lms-link-row' }, [linkLbl, linkUrl, h('button', { type: 'button', class: 'btn btn-small', text: '+ Посилання', onclick: addLink })]),
      filesBox,
      testBox
    ];
    paintTest();
    modal(isNew ? 'Нове призначення' : 'Редагувати призначення', body, [
      { label: 'Скасувати' },
      { label: isNew ? 'Призначити' : 'Зберегти', primary: true, onClick: () => {
        it.title = title.value.trim();
        if (!it.title) { SP.DOM.toast('Вкажіть назву', true); title.focus({ preventScroll: true }); return false; }
        if (!it.groups.length && !it.students.length) { SP.DOM.toast('Оберіть групу або студентів', true); return false; }
        if ((it.kind === 'test' || it.kind === 'control') && SP.Quiz) { const err = it.questions.map((q, qi) => SP.Quiz.validate(q, qi)).find(Boolean); if (err) { SP.DOM.toast(err, true); return false; } }
        else if ((it.kind === 'test' || it.kind === 'control') && it.questions.some((q) => !q.q.trim() || q.opts.some((o) => !String(o).trim()))) { SP.DOM.toast('Заповніть усі питання та варіанти тесту (або видаліть порожні)', true); return false; }
        it.courseId = courseSel.value; it.topic = topic.value.trim(); it.description = desc.value.trim();
        it.dueDate = dDate.value; it.dueTime = dTime.value || '23:59';
        it.durationMin = Math.max(0, Number(dur.value) || 0); it.maxScore = Math.max(0, Number(maxS.value) || 0); it.attempts = Math.max(1, Number(att.value) || 1);
        it.status = statusSel.value;
        const idx = db.items.findIndex((x) => x.id === it.id);
        if (idx === -1) db.items.unshift(it); else db.items[idx] = it;
        if (!save(db)) return false;
        if (onSaved) onSaved((isNew ? 'Призначено: ' : 'Збережено: ') + KINDS[it.kind].ico + ' ' + it.title);
        return true;
      } }
    ], { wide: true });
  }

  function openReview(data, itemId, onChanged) {
    const h = SP.DOM.h;
    const db = load();
    const it = db.items.find((x) => x.id === itemId);
    if (!it) return;
    const course = courseOf(it.courseId);
    const targets = targetStudents(it, data.students);
    const col = KINDS[it.kind].col;
    const rows = targets.map((st) => {
      const sb = lastSub(db, it.id, st.id);
      const score = h('input', { type: 'number', min: '0', max: String(it.maxScore || 100), value: sb && sb.score !== null && sb.score !== undefined ? String(sb.score) : '', placeholder: sb ? (sb.autoScore !== null && sb.autoScore !== undefined ? String(sb.autoScore) : '—') : '—', disabled: !sb });
      const cmt = h('input', { type: 'text', value: sb ? (sb.comment || '') : '', placeholder: 'Коментар студенту', disabled: !sb });
      const toJournal = h('input', { type: 'checkbox', checked: Boolean(col), disabled: !col || !sb });
      const status = !sb ? ['Не здано', 'is-none'] : sb.status === 'graded' ? ['Оцінено', 'is-ok'] : sb.status === 'returned' ? ['Повернуто', 'is-warn'] : sb.status === 'read' ? ['Ознайомлений', 'is-ok'] : ['На перевірці', 'is-new'];
      const saveOne = (ret) => {
        if (!sb) return;
        const v = score.value.trim();
        sb.score = v === '' ? null : Math.max(0, Math.min(Number(it.maxScore || 100), Number(v)));
        sb.comment = cmt.value.trim();
        sb.status = ret ? 'returned' : (sb.score === null ? sb.status : 'graded');
        sb.gradedAt = new Date().toISOString();
        if (!ret && toJournal.checked && col && sb.score !== null && it.maxScore) {
          st.grades = st.grades || {};
          const g = st.grades[it.courseId] = st.grades[it.courseId] || { m1: null, lab: null, m2: null, final: null, note: '' };
          const pct = Math.round(sb.score / it.maxScore * 100);
          logGrade(data, { studentId: st.id, student: st.name, courseId: it.courseId, field: col, from: g[col], to: pct, reason: 'Оцінка за «' + it.title + '»' });
          g[col] = pct;
          if (!g.manualFinal) { const f = computeFinal(g, data); logGrade(data, { studentId: st.id, student: st.name, courseId: it.courseId, field: 'final', from: g.final, to: f, reason: 'Перерахунок після «' + it.title + '»' }); g.final = f; }
        }
        save(db);
        if (onChanged) onChanged(ret ? 'Роботу повернуто на доопрацювання: ' + st.name : 'Оцінку збережено: ' + st.name + (sb.score !== null ? ' — ' + sb.score + '/' + it.maxScore : ''), true);
        close();
        openReview(data, itemId, onChanged);
      };
      return h('div', { class: 'lms-rev-row' }, [
        h('div', { class: 'lms-rev-who' }, [h('strong', { text: st.name }), h('span', { text: st.group + (sb ? ' • ' + new Date(sb.submittedAt).toLocaleString('uk-UA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + (sb.attempt > 1 ? ' • спроба ' + sb.attempt : '') : '') }), h('em', { class: 'lms-status ' + status[1], text: status[0] })]),
        h('div', { class: 'lms-rev-work' }, sb ? [
          sb.text ? h('p', { text: sb.text }) : null,
          sb.answers && it.questions.length && SP.Quiz ? h('p', { class: 'lms-muted', text: (() => { const r = SP.Quiz.score(it.questions, sb.answers, it.maxScore); return 'Тест: ' + r.right + ' з ' + r.count + ' повністю правильних • ' + r.earned + ' з ' + r.total + ' б. • автооцінка ' + sb.autoScore; })() }) : null,
          sb.answers && it.questions.length && !SP.Quiz ? h('p', { class: 'lms-muted', text: 'Тест: ' + sb.answers.filter((a, i) => it.questions[i] && a === it.questions[i].correct).length + ' з ' + it.questions.length + ' правильних • автооцінка ' + sb.autoScore }) : null,
          (sb.files || []).length ? h('div', { class: 'lms-files' }, sb.files.map((f) => fileChip(f))) : null,
          !sb.text && !(sb.files || []).length && !sb.answers ? h('span', { class: 'lms-muted', text: sb.status === 'read' ? 'Підтвердив ознайомлення' : 'Без вкладень' }) : null
        ] : [h('span', { class: 'lms-muted', text: dueInfo(it).over ? 'Термін минув' : 'Очікується' })]),
        it.kind === 'lecture' ? h('div') : h('div', { class: 'lms-rev-grade' }, [
          h('div', { class: 'lms-rev-score' }, [score, h('span', { text: '/ ' + (it.maxScore || 100) })]),
          cmt,
          col ? h('label', { class: 'lms-check', title: 'Записати відсоток у журнал (' + FIELD_NAMES[col] + ')' }, [toJournal, h('span', { text: 'у журнал: ' + FIELD_NAMES[col] })]) : null,
          h('div', { class: 'lms-actions' }, [
            h('button', { type: 'button', class: 'btn btn-small btn-primary', text: 'Оцінити', disabled: !sb, onclick: () => saveOne(false) }),
            h('button', { type: 'button', class: 'btn btn-small', text: 'Повернути', disabled: !sb, title: 'Повернути на доопрацювання з коментарем', onclick: () => saveOne(true) }),
            sb ? h('button', { type: 'button', class: 'btn btn-small btn-danger', text: '🗑', title: 'Видалити здачу', onclick: () => confirmBox('Видалити здачу?', 'Роботу студента ' + st.name + ' буде видалено.', 'Видалити', () => { db.submissions = db.submissions.filter((x) => x.id !== sb.id); save(db); if (onChanged) onChanged('Здачу видалено', true); close(); openReview(data, itemId, onChanged); }) }) : null
          ])
        ])
      ]);
    });
    const subCount = targets.filter((st) => lastSub(db, it.id, st.id)).length;
    const close = modal(KINDS[it.kind].ico + ' ' + it.title, [
      h('div', { class: 'lms-rev-meta' }, [
        h('span', { text: course.icon + ' ' + course.title }), h('span', { text: dueInfo(it).text }),
        h('span', { text: 'Здано: ' + subCount + ' з ' + targets.length }),
        h('span', { class: 'lms-progress' }, [h('i', { style: 'width:' + (targets.length ? Math.round(subCount / targets.length * 100) : 0) + '%' })])
      ]),
      targets.length ? h('div', { class: 'lms-rev-list' }, rows) : h('p', { class: 'lms-muted', text: 'Немає адресатів — додайте групу чи студентів у редакторі.' })
    ], [{ label: 'Закрити' }], { wide: true });
  }

  function buildTeacherCenter(storage, data, ctx) {
    const h = SP.DOM.h;
    const db = load();
    const courses = getCourses();
    const rerender = (msg) => { if (msg) SP.DOM.toast(msg, false); ctx.onRefresh(); };
    const afterGrade = (msg, persistTeacher) => { if (persistTeacher && ctx.saveTeacher) ctx.saveTeacher(); if (msg) SP.DOM.toast(msg, false); ctx.onRefresh(); };
    const items = db.items.filter((it) => (ui.filter === 'all' || it.kind === ui.filter) && (ui.course === 'all' || it.courseId === ui.course) &&
      (!ui.q || (it.title + ' ' + (it.topic || '') + ' ' + (it.description || '')).toLowerCase().indexOf(ui.q.toLowerCase()) !== -1));
    let toReview = 0;
    db.items.forEach((it) => targetStudents(it, data.students).forEach((st) => { const sb = lastSub(db, it.id, st.id); if (sb && sb.status === 'submitted') toReview++; }));
    const active = db.items.filter((it) => it.status === 'published' && !dueInfo(it).over).length;
    const scored = db.submissions.filter((s) => s.score !== null && s.score !== undefined);
    const avgPct = scored.length ? Math.round(scored.reduce((a, s) => { const it = db.items.find((x) => x.id === s.itemId); return a + (it && it.maxScore ? s.score / it.maxScore * 100 : 0); }, 0) / scored.length) : 0;

    const search = h('input', { type: 'search', value: ui.q, placeholder: '🔍 Пошук призначень…' });
    search.addEventListener('input', SP.DOM.debounce(() => { ui.q = search.value; ctx.onRefresh(); }, 200));
    const cSel = h('select', {}, [h('option', { value: 'all', text: 'Усі дисципліни' })].concat(courses.map((c) => h('option', { value: c.id, text: c.icon + ' ' + c.code, selected: ui.course === c.id }))));
    cSel.addEventListener('change', () => { ui.course = cSel.value; ctx.onRefresh(); });

    const card = (it) => {
      const k = KINDS[it.kind];
      const c = courseOf(it.courseId);
      const targets = targetStudents(it, data.students);
      const subs = targets.map((st) => lastSub(db, it.id, st.id)).filter(Boolean);
      const pending = subs.filter((s) => s.status === 'submitted').length;
      const di = dueInfo(it);
      return h('article', { class: 'lms-card' + (it.status === 'draft' ? ' is-draft' : ''), style: '--k:' + k.color }, [
        h('div', { class: 'lms-card-top' }, [
          kindTile(it.kind),
          h('div', { class: 'lms-card-title' }, [
            h('span', { class: 'lms-kind', text: k.name + (it.status === 'draft' ? ' • чернетка' : '') }),
            h('strong', { text: it.title }),
            h('span', { class: 'lms-muted', text: c.icon + ' ' + c.code + (it.topic ? ' • ' + it.topic : '') })
          ])
        ]),
        it.description ? h('p', { class: 'lms-desc', text: it.description }) : null,
        h('div', { class: 'lms-meta' }, [
          h('span', { class: 'lms-due ' + di.cls, text: '⏰ ' + di.text }),
          h('span', { text: '👥 ' + ((it.groups || []).join(', ') || '') + ((it.students || []).length ? ' +' + it.students.length + ' студ.' : '') }),
          (it.files.length + it.links.length) ? h('span', { text: '📎 ' + (it.files.length + it.links.length) }) : null,
          it.questions && it.questions.length ? h('span', { text: '❓ ' + it.questions.length + ' пит.' }) : null,
          it.durationMin ? h('span', { text: '⏱ ' + it.durationMin + ' хв' }) : null
        ]),
        h('div', { class: 'lms-prog-row' }, [
          h('span', { class: 'lms-progress' }, [h('i', { style: 'width:' + (targets.length ? Math.round(subs.length / targets.length * 100) : 0) + '%' })]),
          h('small', { text: (it.kind === 'lecture' ? 'Ознайомились: ' : 'Здано: ') + subs.length + '/' + targets.length + (pending ? ' • нових: ' + pending : '') })
        ]),
        h('div', { class: 'lms-card-actions' }, [
          h('button', { type: 'button', class: 'btn btn-small btn-primary', text: pending ? '✔ Перевірити (' + pending + ')' : '📋 Здачі', onclick: () => openReview(data, it.id, afterGrade) }),
          h('button', { type: 'button', class: 'btn btn-small', text: '✏️', title: 'Редагувати', onclick: () => openItemEditor(data, it, rerender) }),
          h('button', { type: 'button', class: 'btn btn-small', text: '⧉', title: 'Дублювати', onclick: () => { const c2 = JSON.parse(JSON.stringify(it)); c2.id = SP.newId('lms-'); c2.title += ' (копія)'; c2.status = 'draft'; c2.createdAt = new Date().toISOString(); db.items.unshift(c2); save(db); rerender('Створено копію (чернетка)'); } }),
          (it.kind === 'test' || it.kind === 'control') && it.questions.length ? h('button', { type: 'button', class: 'btn btn-small', text: '▶', title: 'Переглянути тест як студент (без збереження)', onclick: () => runTest(it, null, null) }) : null,
          (it.kind === 'test' || it.kind === 'control') && it.questions.length ? h('button', { type: 'button', class: 'btn btn-small', text: '📊', title: 'Аналітика тесту по питаннях', onclick: () => openTestAnalytics(it) }) : null,
          h('button', { type: 'button', class: 'btn btn-small', text: it.status === 'draft' ? '📢' : '🙈', title: it.status === 'draft' ? 'Опублікувати' : 'Сховати (у чернетки)', onclick: () => { it.status = it.status === 'draft' ? 'published' : 'draft'; save(db); rerender(it.status === 'published' ? 'Опубліковано' : 'Приховано від студентів'); } }),
          h('button', { type: 'button', class: 'btn btn-small btn-danger', text: '🗑', title: 'Видалити', onclick: () => confirmBox('Видалити призначення?', '«' + it.title + '» і всі здачі студентів буде видалено.', 'Видалити', () => { db.items = db.items.filter((x) => x.id !== it.id); db.submissions = db.submissions.filter((s) => s.itemId !== it.id); save(db); rerender('Призначення видалено'); }) })
        ])
      ]);
    };

    return h('div', { class: 'lms-center' }, [
      h('div', { class: 'lms-kpis' }, [
        h('div', { class: 'lms-kpi', style: '--kpi:#2563eb' }, [h('span', { class: 'lms-kpi-ico', text: '📚' }), h('div', {}, [h('strong', { text: String(db.items.length) }), h('span', { text: 'Усього призначень' })])]),
        h('div', { class: 'lms-kpi', style: '--kpi:#16a34a' }, [h('span', { class: 'lms-kpi-ico', text: '🟢' }), h('div', {}, [h('strong', { text: String(active) }), h('span', { text: 'Активних зараз' })])]),
        h('div', { class: 'lms-kpi', style: '--kpi:#f59e0b' }, [h('span', { class: 'lms-kpi-ico', text: '📥' }), h('div', {}, [h('strong', { text: String(toReview) }), h('span', { text: 'Чекають перевірки' })])]),
        h('div', { class: 'lms-kpi', style: '--kpi:#7c3aed' }, [h('span', { class: 'lms-kpi-ico', text: '🎯' }), h('div', {}, [h('strong', { text: avgPct ? avgPct + '%' : '—' }), h('span', { text: 'Середній результат' })])])
      ]),
      h('div', { class: 'tc-section-title' }, [h('h2', { text: 'Створити' })]),
      h('div', { class: 'lms-create' }, KIND_ORDER.map((k) => h('button', {
        type: 'button', class: 'lms-create-tile', style: '--k:' + KINDS[k].color, onclick: () => openItemEditor(data, k, rerender)
      }, [kindTile(k), h('strong', { text: KINDS[k].name }), h('small', { text: ({ test: 'Питання з автоперевіркою', homework: 'Здача тексту й файлів', lecture: 'Матеріали для ознайомлення', practical: 'Завдання на парі', lab: 'Звіт із лабораторної', control: 'Тест-контроль модуля' })[k] })]))),
      h('div', { class: 'lms-toolbar' }, [
        h('div', { class: 'lms-filter' }, [['all', 'Усі']].concat(KIND_ORDER.map((k) => [k, KINDS[k].ico + ' ' + KINDS[k].name])).map((f) => h('button', {
          type: 'button', class: 'lms-filter-btn' + (ui.filter === f[0] ? ' active' : ''), text: f[1] + (f[0] === 'all' ? ' (' + db.items.length + ')' : ''), onclick: () => { ui.filter = f[0]; ctx.onRefresh(); }
        }))),
        h('div', { class: 'lms-filter' }, [cSel, search])
      ]),
      items.length ? h('div', { class: 'lms-grid' }, items.map(card)) : h('div', { class: 'lms-empty' }, [h('span', { text: '🗂️' }), h('p', { text: 'Нічого не знайдено. Створіть перше призначення плитками вище.' })])
    ]);
  }

  /* ==========================================================================
     СТУДЕНТ: МОЇ ЗАВДАННЯ
     ========================================================================== */
  function runTest(it, onFinish, prevAttempts) {
    const h = SP.DOM.h;
    const Q = SP.Quiz;
    const qs = it.questions || [];
    if (!qs.length || !Q) return;
    const answers = qs.map(() => null);
    const seed = Date.now() % 2147483646 + 1;
    const order = it.shuffle ? Q.shuffled(qs.length, seed) : qs.map((_, i) => i);
    const optOrders = qs.map((q, i) => (it.shuffle && (Q.typeOf(q) === 'single' || Q.typeOf(q) === 'multi') ? Q.shuffled((q.opts || []).length, seed + i * 7919) : null));
    const matchOrders = qs.map((q, i) => (Q.typeOf(q) === 'match' ? Q.shuffled((q.pairs || []).length, seed + i * 104729) : null));
    let idx = 0;
    let remain = it.durationMin ? it.durationMin * 60 : 0;
    let tid = null;
    const timerEl = h('span', { class: 'lms-timer' });
    const box = h('div', { class: 'lms-test' });
    const fmt = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    const finish = () => {
      if (tid) global.clearInterval(tid);
      const r = Q.score(qs, answers, it.maxScore || 100);
      const ok = r.total ? r.earned / r.total : 0;
      box.textContent = '';
      box.appendChild(h('div', { class: 'lms-test-result' }, [
        h('span', { text: ok >= 0.74 ? '🎉' : '📘' }),
        h('h2', { text: r.auto + ' / ' + (it.maxScore || 100) }),
        h('p', { text: 'Набрано ' + r.earned + ' з ' + r.total + ' б. • повністю правильних: ' + r.right + ' з ' + r.count + (onFinish ? ' • результат надіслано викладачу' : ' • режим перегляду (без збереження)') })
      ]));
      box.appendChild(h('div', { class: 'lms-review-q' }, qs.map((q, i) => {
        const g = Q.gradeQ(q, answers[i]); const cls = g >= 0.999 ? 'ok' : g > 0 ? 'part' : 'bad';
        return h('div', { class: cls }, [
          h('b', { text: (cls === 'ok' ? '✅ ' : cls === 'part' ? '🟡 ' : '❌ ') + (i + 1) + '. ' + q.q + ' • ' + Math.round(g * Q.points(q) * 10) / 10 + ' / ' + Q.points(q) + ' б.' }),
          h('span', { text: 'Ваша відповідь: ' + Q.answerText(q, answers[i]) + (cls === 'ok' ? '' : ' • правильна: ' + Q.correctText(q)) })
        ]);
      })));
      if (ok >= 0.74 && SP.DOM.fireConfetti) SP.DOM.fireConfetti(1200);
      if (onFinish) onFinish(answers, r.auto);
    };
    let dotsEl = null;
    const paintDots = () => { if (!dotsEl) return; Array.from(dotsEl.children).forEach((b, k) => { b.className = (k === idx ? 'cur ' : '') + (Q.isAnswered(qs[order[k]], answers[order[k]]) ? 'done' : ''); }); };
    const paint = () => {
      const qi = order[idx]; const q = qs[qi];
      box.textContent = '';
      dotsEl = h('div', { class: 'lms-test-dots' }, order.map((oi, k) => h('button', { type: 'button', title: 'Питання ' + (k + 1), text: String(k + 1), onclick: () => { idx = k; paint(); } })));
      box.appendChild(h('div', { class: 'lms-test-top' }, [h('span', { text: 'Питання ' + (idx + 1) + ' з ' + qs.length + ' • ' + Q.TYPES[Q.typeOf(q)].name + ' • ' + Q.points(q) + ' б.' }), dotsEl, remain ? timerEl : null]));
      paintDots();
      box.appendChild(h('h3', { text: q.q }));
      box.appendChild(Q.answerUI(q, answers[qi], (v, quiet) => { answers[qi] = v; if (quiet) paintDots(); else paint(); }, { optOrder: optOrders[qi], matchOrder: matchOrders[qi] }));
      box.appendChild(h('div', { class: 'lms-actions', style: 'justify-content:space-between;' }, [
        h('button', { type: 'button', class: 'btn', text: '← Назад', disabled: idx === 0, onclick: () => { idx--; paint(); } }),
        idx < qs.length - 1 ? h('button', { type: 'button', class: 'btn btn-primary', text: 'Далі →', onclick: () => { idx++; paint(); } })
          : h('button', { type: 'button', class: 'btn btn-primary', text: '✅ Завершити тест', onclick: () => {
            const empty = qs.filter((q, i) => !Q.isAnswered(q, answers[i])).length;
            if (empty) { confirmBox('Завершити тест?', 'Без відповіді: ' + empty + ' пит. Після завершення змінити відповіді не можна.', 'Завершити', finish); } else finish();
          } })
      ]));
    };
    if (remain) {
      timerEl.textContent = '⏱ ' + fmt(remain);
      tid = global.setInterval(() => { remain--; timerEl.textContent = '⏱ ' + fmt(Math.max(0, remain)); timerEl.classList.toggle('is-low', remain < 60); if (remain <= 0) finish(); }, 1000);
    }
    paint();
    modal(KINDS[it.kind].ico + ' ' + it.title + (prevAttempts ? ' • спроба ' + (prevAttempts + 1) : ''), [box], [], { wide: true, onClose: () => { if (tid) global.clearInterval(tid); } });
  }

  /** Аналітика тесту (останні спроби кожного студента) */
  function openTestAnalytics(it) {
    if (!SP.Quiz) return;
    const db = load();
    const latest = {};
    db.submissions.filter((x) => x.itemId === it.id && Array.isArray(x.answers)).forEach((x) => { if (!latest[x.studentId] || String(x.submittedAt) > String(latest[x.studentId].submittedAt)) latest[x.studentId] = x; });
    modal('📊 Аналітика тесту • ' + it.title, [SP.Quiz.analyticsView(it, Object.keys(latest).map((k) => latest[k]))], [{ label: 'Закрити' }], { wide: true });
  }

  function buildStudentPanel(storage, ctx) {
    const h = SP.DOM.h;
    const db = load();
    const tData = SP.TeacherView && SP.TeacherView.getTeacherStore ? SP.TeacherView.getTeacherStore(storage) : { students: [] };
    const students = tData.students || [];
    const prefs = storage.getUiPrefs ? storage.getUiPrefs() : {};
    const me = students.find((s) => s.id === (ui.studentId || prefs.studentIdentity)) || students.find((s) => /Ковалишин/.test(s.name)) || students[0];
    if (!me) return h('div');
    const refresh = (msg) => { if (msg) SP.DOM.toast(msg, false); if (ctx && ctx.onRefresh) ctx.onRefresh(); };
    const mine = db.items.filter((it) => it.status === 'published' && targetStudents(it, [me]).length);
    const withState = mine.map((it) => {
      const subs = db.submissions.filter((s) => s.itemId === it.id && s.studentId === me.id);
      const sb = subs[subs.length - 1] || null;
      const di = dueInfo(it);
      const state = !sb ? (di.over ? 'overdue' : 'todo') : sb.status === 'returned' ? 'returned' : (sb.status === 'graded' || sb.status === 'read') ? 'done' : 'sent';
      return { it: it, sb: sb, subs: subs, di: di, state: state };
    }).sort((a, b) => String(a.it.dueDate).localeCompare(String(b.it.dueDate)));
    const counts = { todo: 0, returned: 0, sent: 0, done: 0, overdue: 0 };
    withState.forEach((x) => { counts[x.state]++; });
    const flt = ui.studentFilter;
    const shown = withState.filter((x) => flt === 'all' || (flt === 'active' ? ['todo', 'returned', 'overdue'].indexOf(x.state) !== -1 : x.state === flt || (flt === 'done' && x.state === 'sent')));
    const meSel = h('select', { title: 'Хто ви?' }, students.map((s) => h('option', { value: s.id, text: s.name + ' (' + s.group + ')', selected: s.id === me.id })));
    meSel.addEventListener('change', () => { ui.studentId = meSel.value; if (storage.setUiPrefs) storage.setUiPrefs({ studentIdentity: meSel.value }); refresh(); });

    const submitDlg = (x) => {
      const it = x.it;
      if (it.kind === 'lecture') {
        db.submissions.push({ id: SP.newId('sub-'), itemId: it.id, studentId: me.id, text: '', files: [], answers: null, score: null, autoScore: null, comment: '', status: 'read', submittedAt: new Date().toISOString(), attempt: 1 });
        save(db); refresh('Позначено як опрацьоване 📖'); return;
      }
      if ((it.kind === 'test' || it.kind === 'control') && it.questions.length) {
        const used = x.subs.length;
        if (used >= (it.attempts || 1) && x.state !== 'returned') { SP.DOM.toast('Спроби вичерпано', true); return; }
        runTest(it, (answers, auto) => {
          db.submissions.push({ id: SP.newId('sub-'), itemId: it.id, studentId: me.id, text: '', files: [], answers: answers, score: auto, autoScore: auto, comment: '', status: 'graded', submittedAt: new Date().toISOString(), attempt: used + 1 });
          save(db);
          global.setTimeout(() => { if (ctx && ctx.onRefresh) ctx.onRefresh(); }, 50);
        }, used);
        return;
      }
      const ta = h('textarea', { rows: '6', placeholder: 'Відповідь, коментар або посилання на роботу…' });
      if (x.sb && x.state === 'returned') ta.value = x.sb.text || '';
      let files = [];
      const list = h('div', { class: 'lms-files' });
      const paint = () => { list.textContent = ''; files.forEach((f, i) => list.appendChild(fileChip(f, () => { files.splice(i, 1); paint(); }))); };
      const inp = h('input', { type: 'file', multiple: true, style: 'display:none' });
      inp.addEventListener('change', () => readFiles(inp.files, (arr) => { files = files.concat(arr); inp.value = ''; paint(); }));
      modal('Здати: ' + it.title, [
        x.sb && x.sb.comment ? h('div', { class: 'lms-note' }, [h('b', { text: 'Коментар викладача: ' }), x.sb.comment]) : null,
        ta,
        h('div', { class: 'lms-drop', role: 'button', tabindex: '0', onclick: () => inp.click() }, [h('span', { text: '📎' }), h('span', { text: 'Додати файли (звіт, код, фото) — до 1,5 МБ' })]), inp, list
      ], [{ label: 'Скасувати' }, { label: 'Надіслати викладачу', primary: true, onClick: () => {
        if (!ta.value.trim() && !files.length) { SP.DOM.toast('Додайте текст відповіді або файл', true); return false; }
        db.submissions.push({ id: SP.newId('sub-'), itemId: it.id, studentId: me.id, text: ta.value.trim(), files: files, answers: null, score: null, autoScore: null, comment: '', status: 'submitted', submittedAt: new Date().toISOString(), attempt: x.subs.length + 1 });
        if (!save(db)) return false;
        refresh('Роботу надіслано викладачу ✅');
        return true;
      } }]);
    };

    const stateBadge = { todo: ['До виконання', 'is-new'], returned: ['На доопрацюванні', 'is-warn'], sent: ['Надіслано', 'is-info'], done: ['Виконано', 'is-ok'], overdue: ['Прострочено', 'is-bad'] };
    const card = (x) => {
      const it = x.it; const k = KINDS[it.kind]; const c = courseOf(it.courseId);
      const isTest = (it.kind === 'test' || it.kind === 'control') && it.questions.length;
      const canDo = x.state === 'todo' || x.state === 'returned' || x.state === 'overdue' || (isTest && x.subs.length < (it.attempts || 1));
      const label = it.kind === 'lecture' ? '📖 Опрацьовано' : isTest ? (x.subs.length ? '🔁 Ще спроба' : '▶ Почати тест') : x.state === 'returned' ? '🔁 Здати повторно' : '📤 Здати роботу';
      return h('article', { class: 'lms-card is-student', style: '--k:' + k.color }, [
        h('div', { class: 'lms-card-top' }, [
          kindTile(it.kind),
          h('div', { class: 'lms-card-title' }, [h('span', { class: 'lms-kind', text: k.name + ' • ' + c.code }), h('strong', { text: it.title }), h('em', { class: 'lms-status ' + stateBadge[x.state][1], text: stateBadge[x.state][0] })])
        ]),
        it.description ? h('p', { class: 'lms-desc', text: it.description }) : null,
        (it.files.length || it.links.length) ? h('div', { class: 'lms-files' }, it.files.map((f) => fileChip(f)).concat(it.links.map((l) => fileChip({ name: '🔗 ' + l.label, url: l.url })))) : null,
        h('div', { class: 'lms-meta' }, [
          h('span', { class: 'lms-due ' + x.di.cls, text: '⏰ ' + x.di.text }),
          isTest ? h('span', { text: '❓ ' + it.questions.length + ' пит. • спроб ' + x.subs.length + '/' + (it.attempts || 1) }) : null,
          it.durationMin ? h('span', { text: '⏱ ' + it.durationMin + ' хв' }) : null
        ]),
        x.sb && (x.sb.score !== null && x.sb.score !== undefined) ? h('div', { class: 'lms-score' }, [h('b', { text: x.sb.score + ' / ' + (it.maxScore || 100) }), x.sb.comment ? h('span', { text: '💬 ' + x.sb.comment }) : null]) :
          x.sb && x.sb.comment ? h('div', { class: 'lms-note' }, [h('b', { text: '💬 ' }), x.sb.comment]) : null,
        h('div', { class: 'lms-card-actions' }, [canDo ? h('button', { type: 'button', class: 'btn btn-small btn-primary', text: label, onclick: () => submitDlg(x) }) : h('span', { class: 'lms-muted', text: x.state === 'sent' ? 'Очікує перевірки викладачем' : '✔ Готово' })])
      ]);
    };

    return h('section', { class: 'lms-student panel', 'aria-label': 'Мої завдання від викладача' }, [
      h('div', { class: 'lms-student-head' }, [
        h('div', {}, [h('h2', { text: '📚 Мої завдання від викладача' }), h('p', { class: 'lms-muted', text: 'Тести, домашні, лекції та практичні, які призначила Солонинко Н. М.' })]),
        h('label', { class: 'lms-me' }, [h('span', { text: 'Я —' }), meSel])
      ]),
      h('div', { class: 'lms-kpis is-compact' }, [
        ['📌', counts.todo + counts.overdue + counts.returned, 'Потрібно зробити', '#2563eb'], ['⏳', counts.sent, 'На перевірці', '#0ea5e9'], ['✅', counts.done, 'Виконано', '#16a34a'], ['⚠️', counts.overdue, 'Прострочено', '#dc2626']
      ].map((k) => h('div', { class: 'lms-kpi', style: '--kpi:' + k[3] }, [h('span', { class: 'lms-kpi-ico', text: k[0] }), h('div', {}, [h('strong', { text: String(k[1]) }), h('span', { text: k[2] })])]))),
      h('div', { class: 'lms-filter' }, [['active', 'Активні'], ['done', 'Здані'], ['all', 'Усі']].map((f) => h('button', { type: 'button', class: 'lms-filter-btn' + (flt === f[0] ? ' active' : ''), text: f[1], onclick: () => { ui.studentFilter = f[0]; refresh(); } }))),
      shown.length ? h('div', { class: 'lms-grid' }, shown.map(card)) : h('div', { class: 'lms-empty' }, [h('span', { text: '🎉' }), h('p', { text: flt === 'active' ? 'Активних завдань немає — усе виконано!' : 'Тут поки порожньо' })])
    ]);
  }

  function countPendingFor(storage) {
    try {
      const db = load();
      let n = 0;
      db.items.forEach((it) => { db.submissions.forEach((s) => { if (s.itemId === it.id && s.status === 'submitted') n++; }); });
      return n;
    } catch (e) { return 0; }
  }

  SP.TeacherLms = {
    KINDS: KINDS, load: load, save: save,
    buildTeacherCenter: buildTeacherCenter, buildStudentPanel: buildStudentPanel, buildStatsTab: buildStatsTab,
    openItemEditor: openItemEditor, openGradeEditor: openGradeEditor, buildGradeToolsPanel: buildGradeToolsPanel,
    buildQuickGradePanel: buildQuickGradePanel, applyGrades: applyGrades, undoSnack: undoSnack,
    computeFinal: computeFinal, getGradeSettings: getGradeSettings, logGrade: logGrade, countPending: countPendingFor,
    charts: { bar: barChart, donut: donut, line: lineChart }, modal: modal,
    openTestAnalytics: openTestAnalytics, runTest: runTest, gradeCols: { KINDS: COL_KINDS, get: getCols, norm: colNorm, stats: colStats, openDialog: openColDialog, remove: deleteCol, cell: colCell, header: colHeader, recalc: recalcAll }
  };
})(window);
