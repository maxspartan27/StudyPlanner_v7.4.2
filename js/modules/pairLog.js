/**
 * modules/pairLog.js — [RS8] «Вичитка пар»: журнал проведених занять і облік навантаження викладача.
 *  • кожна пара — запис: дата, № пари, час, дисципліна, група, вид, тема, години, статус
 *    (проведено / заміна / відпрацювання / перенесено / скасовано), примітка;
 *  • автозаповнення з розкладу (чисельник / знаменник) з попереднім переглядом; «Сьогодні» — зарахування в 1 клік;
 *  • вичитано = години до ведення журналу + години з журналу → синхронізується з coursesProgress.readHours;
 *  • прогрес за видами занять (лекції / лабораторні й практичні), прогноз виконання плану до кінця семестру;
 *  • борг перенесених пар і відпрацювання, календар місяця, звіти у Word / .docx та Excel (.xlsx).
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41, власник проєкту StudyPlanner).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const h = (t, a, k) => SP.DOM.h(t, a, k);
  const toast = (m, e) => SP.DOM && SP.DOM.toast(m, e);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const uid = () => 'pl-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const DAYS = ['Неділя', 'Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П’ятниця', 'Субота'];
  const DAY_SHORT = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const MONTHS = ['січень', 'лютий', 'березень', 'квітень', 'травень', 'червень', 'липень', 'серпень', 'вересень', 'жовтень', 'листопад', 'грудень'];
  const MONTHS_GEN = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];

  const KINDS = {
    lecture: { label: 'Лекція', short: 'Лек', ico: '📖' },
    practical: { label: 'Практична', short: 'Пр', ico: '🛠️' },
    lab: { label: 'Лабораторна', short: 'Лаб', ico: '🧪' },
    consult: { label: 'Консультація', short: 'Конс', ico: '💬' },
    control: { label: 'Контрольна / залік', short: 'КР', ico: '📝' }
  };
  const STATUS = {
    done: { label: 'Проведено', ico: '✅', counted: true },
    sub: { label: 'Заміна (провела я)', ico: '🔁', counted: true },
    makeup: { label: 'Відпрацювання', ico: '♻️', counted: true },
    moved: { label: 'Перенесено', ico: '↪️', counted: false },
    cancelled: { label: 'Скасовано', ico: '✖️', counted: false }
  };

  /* ---------- Дата й тиждень ---------- */
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const parseIso = (s) => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12) : new Date(); };
  const todayIso = () => iso(new Date());
  function weekInfo(d) {
    d = d || new Date();
    const start = new Date(d.getFullYear() - (d.getMonth() < 8 ? 1 : 0), 8, 1);
    const wk = Math.max(1, Math.ceil((((d - start) / 86400000) + 1) / 7));
    return { wk: wk, parity: wk % 2 === 1 ? 'odd' : 'even', label: wk % 2 === 1 ? 'чисельник' : 'знаменник' };
  }
  const toMin = (t) => { const m = String(t || '').match(/(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : 0; };
  const fmtDate = (s, withDay) => { const d = parseIso(s); return (withDay ? DAY_SHORT[d.getDay()] + ', ' : '') + d.getDate() + ' ' + MONTHS_GEN[d.getMonth()]; };

  /* ---------- Дані ---------- */
  const disciplines = () => (SP.TeacherView && SP.TeacherView.DISCIPLINES) || [];
  const courseById = (id) => disciplines().find((d) => d.id === id) || null;
  const courseByTitle = (t) => disciplines().find((d) => d.title === t) || null;
  const kindOf = (type) => (/лаб/i.test(type) ? 'lab' : /практ/i.test(type) ? 'practical' : /консульт/i.test(type) ? 'consult' : /контр|екзам|залік|тест/i.test(type) ? 'control' : 'lecture');
  function schedule() { try { return (SP.TeacherPowerTools.getPowerStore(SP.appStorage).schedule || []).slice(); } catch (e) { return []; } }
  function pairsOn(dateIsoStr) {
    const d = parseIso(dateIsoStr); const w = weekInfo(d);
    return schedule().filter((x) => x.parity === w.parity && x.day === DAYS[d.getDay()] && courseByTitle(x.course)).sort((a, b) => a.pairNum - b.pairNum)
      .map((x) => { const c = courseByTitle(x.course); return { date: dateIsoStr, pairNum: x.pairNum, time: x.time, courseId: c.id, group: x.group, kind: kindOf(x.type), room: x.room || '' }; });
  }
  function semesterDefault() {
    const n = new Date(); const y = n.getFullYear();
    if (n.getMonth() >= 7) return { start: y + '-09-01', end: y + '-12-27', name: 'І семестр ' + y + '/' + (y + 1) };
    return { start: y + '-01-20', end: y + '-06-20', name: 'ІІ семестр ' + (y - 1) + '/' + y };
  }
  function getStore() { try { return SP.TeacherView.getTeacherStore(SP.appStorage); } catch (e) { return null; } }
  function persist(data) { try { SP.appStorage.setTeacherData(data); } catch (e) { toast('Не вдалося зберегти вичитку', true); } }

  /** Ініціалізація журналу: семестр, історія з розкладу (у межах уже вичитаних годин), «години до журналу» */
  function ensure(data) {
    if (!data) return null;
    data.coursesProgress = data.coursesProgress || {};
    if (data.pairLog && Array.isArray(data.pairLog.entries)) { sync(data); return data.pairLog; }
    const sem = semesterDefault();
    const log = { entries: [], semester: sem, createdAt: new Date().toISOString(), v: 1 };
    data.pairLog = log;
    // Історія: проходимо дні від учора назад до початку семестру, доки не наберемо вже вичитані години
    const need = {}; disciplines().forEach((d) => { const cp = data.coursesProgress[d.id] || {}; need[d.id] = Math.floor((Number(cp.readHours) || 0) / 2); });
    const topicsFor = (cid) => { const cp = data.coursesProgress[cid]; return cp && Array.isArray(cp.sequence) ? cp.sequence.filter((s) => s.status !== 'PLANNED').map((s) => s.title) : []; };
    const startD = parseIso(sem.start); const day = new Date(); day.setHours(12, 0, 0, 0); day.setDate(day.getDate() - 1);
    const hist = [];
    for (let guard = 0; day >= startD && guard < 400; guard++, day.setDate(day.getDate() - 1)) {
      pairsOn(iso(day)).slice().reverse().forEach((p) => { if (need[p.courseId] > 0) { need[p.courseId]--; hist.push(p); } });
      if (Object.keys(need).every((k) => need[k] <= 0)) break;
    }
    hist.reverse();
    const counters = {};
    hist.forEach((p) => {
      const tl = topicsFor(p.courseId); counters[p.courseId] = (counters[p.courseId] || 0) + 1;
      const total = hist.filter((x) => x.courseId === p.courseId).length;
      const ti = tl.length ? Math.min(tl.length - 1, Math.floor((counters[p.courseId] - 1) / Math.max(1, total) * tl.length)) : -1;
      log.entries.push({ id: uid(), date: p.date, pairNum: p.pairNum, time: p.time, courseId: p.courseId, group: p.group, kind: p.kind, room: p.room, topic: ti >= 0 ? tl[ti].replace(/^Модуль \d+\.\s*/, '') : '', hours: 2, status: 'done', note: '', source: 'history', createdAt: new Date().toISOString() });
    });
    // години до ведення журналу (те, що не вдалося відновити з розкладу)
    disciplines().forEach((d) => {
      const cp = data.coursesProgress[d.id] || (data.coursesProgress[d.id] = { readHours: 0, plannedHours: d.plannedHours });
      cp.baseHours = Math.max(0, (Number(cp.readHours) || 0) - loggedHours(log, d.id));
    });
    sync(data);
    try { if (SP.appStorage && SP.appStorage.setTeacherData) SP.appStorage.setTeacherData(data); } catch (e) { /* збережемо пізніше */ }
    return log;
  }
  function loggedHours(log, courseId, filter) {
    return log.entries.filter((e) => (!courseId || e.courseId === courseId) && STATUS[e.status] && STATUS[e.status].counted && (!filter || filter(e))).reduce((a, e) => a + (Number(e.hours) || 0), 0);
  }
  /** readHours = baseHours + години з журналу */
  function sync(data) {
    const log = data.pairLog; if (!log) return;
    disciplines().forEach((d) => {
      const cp = data.coursesProgress[d.id] || (data.coursesProgress[d.id] = { readHours: 0, plannedHours: d.plannedHours });
      if (cp.baseHours === undefined) cp.baseHours = Math.max(0, (Number(cp.readHours) || 0) - loggedHours(log, d.id));
      cp.readHours = Math.max(0, Number(cp.baseHours) || 0) + loggedHours(log, d.id);
    });
  }
  /** Ручне коригування «Вичитано» з таблиці навантаження: змінюємо лише години до журналу */
  function setReadHours(data, courseId, hours) {
    const log = ensure(data); const cp = data.coursesProgress[courseId]; if (!cp) return;
    cp.baseHours = Math.max(0, hours - loggedHours(log, courseId)); sync(data);
  }
  const findDup = (log, e) => log.entries.find((x) => x.id !== e.id && x.date === e.date && x.courseId === e.courseId && x.group === e.group && (x.pairNum === e.pairNum || (x.time && x.time === e.time)));
  function addEntry(data, e, opts) {
    const log = ensure(data);
    const entry = Object.assign({ id: uid(), date: todayIso(), pairNum: 1, time: '', courseId: (disciplines()[0] || {}).id, group: 'К-41', kind: 'lecture', room: '', topic: '', hours: 2, status: 'done', note: '', source: 'manual', createdAt: new Date().toISOString() }, e);
    if (!(opts && opts.allowDup)) { const dup = findDup(log, entry); if (dup) return { dup: dup }; }
    log.entries.push(entry); sortLog(log); sync(data);
    return { entry: entry };
  }
  const sortLog = (log) => log.entries.sort((a, b) => (a.date + String(a.pairNum).padStart(2, '0')).localeCompare(b.date + String(b.pairNum).padStart(2, '0')));
  function removeEntry(data, id) { const log = ensure(data); const i = log.entries.findIndex((x) => x.id === id); if (i === -1) return null; const [r] = log.entries.splice(i, 1); sync(data); return r; }

  /** Пари розкладу без записів у журналі (від дати from до вчора або сьогодні, якщо пара вже минула) */
  function missing(data, fromIso, toIso) {
    const log = ensure(data); const out = [];
    const from = parseIso(fromIso || log.semester.start); const now = new Date(); const nowMin = now.getHours() * 60 + now.getMinutes();
    const to = parseIso(toIso || todayIso());
    const d = new Date(from);
    for (let g = 0; d <= to && g < 400; g++, d.setDate(d.getDate() + 1)) {
      const di = iso(d);
      pairsOn(di).forEach((p) => {
        if (di === todayIso() && toMin(String(p.time).split(/[–-]/)[1]) > nowMin) return; // ще не завершилась
        if (!findDup(log, Object.assign({ id: '' }, p))) out.push(p);
      });
    }
    return out;
  }
  /** Перенесені пари без відпрацювання */
  function debts(data) {
    const log = ensure(data);
    return log.entries.filter((e) => e.status === 'moved' && !log.entries.some((x) => x.status === 'makeup' && x.makeupOf === e.id));
  }

  /* ---------- Аналітика й прогноз ---------- */
  function weeklyHours(courseId) {
    // пари на 2 тижні (чисельник + знаменник) / 2 × 2 години
    const c = courseById(courseId); if (!c) return 0;
    const n = schedule().filter((x) => x.course === c.title).length;
    return n; // n пар за 2 тижні → n/2 пари на тиждень → n/2 × 2 год = n год на тиждень
  }
  function courseStats(data, courseId) {
    const log = ensure(data); const c = courseById(courseId); const cp = data.coursesProgress[courseId] || { readHours: 0, plannedHours: c ? c.plannedHours : 0 };
    const planned = Number(cp.plannedHours) || (c ? c.plannedHours : 0); const read = Number(cp.readHours) || 0;
    const lec = loggedHours(log, courseId, (e) => e.kind === 'lecture'); const lab = loggedHours(log, courseId, (e) => e.kind === 'lab' || e.kind === 'practical');
    const other = loggedHours(log, courseId, (e) => e.kind === 'consult' || e.kind === 'control');
    const pairs = log.entries.filter((e) => e.courseId === courseId && STATUS[e.status].counted).length;
    const subs = log.entries.filter((e) => e.courseId === courseId && e.status === 'sub').length;
    const remain = Math.max(0, planned - read);
    const perWeek = weeklyHours(courseId);
    const semEnd = parseIso(log.semester.end); const now = new Date(); now.setHours(12, 0, 0, 0);
    const weeksLeft = Math.max(0, (semEnd - now) / (7 * 86400000));
    const canRead = Math.round(perWeek * weeksLeft);
    const gap = remain - canRead; // >0 — відставання
    let finish = null;
    if (remain === 0) finish = 'done';
    else if (perWeek > 0) { const f = new Date(now); f.setDate(f.getDate() + Math.ceil(remain / perWeek * 7)); finish = iso(f); }
    return { c: c, planned: planned, read: read, base: Number(cp.baseHours) || 0, pct: planned ? Math.min(100, Math.round(read / planned * 100)) : 0, lec: lec, lab: lab, other: other, pairs: pairs, subs: subs, remain: remain, perWeek: perWeek, weeksLeft: weeksLeft, canRead: canRead, gap: gap, finish: finish, lecPlan: c ? c.lectureHours : 0, labPlan: c ? c.labHours : 0 };
  }
  function summary(data) {
    data = data || getStore(); if (!data) return null;
    const log = ensure(data);
    const all = disciplines().map((d) => courseStats(data, d.id));
    const planned = all.reduce((a, s) => a + s.planned, 0); const read = all.reduce((a, s) => a + s.read, 0);
    const today = pairsOn(todayIso()); const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
    const todayRows = today.map((p) => { const e = findDup(log, Object.assign({ id: '' }, p)); return { p: p, e: e || null, ended: toMin(String(p.time).split(/[–-]/)[1]) <= nowMin }; });
    return { planned: planned, read: read, pct: planned ? Math.round(read / planned * 100) : 0, courses: all, today: todayRows, unmarkedToday: todayRows.filter((r) => r.ended && !r.e).length, missing: missing(data).length, debts: debts(data).length, behind: all.filter((s) => s.gap > 0) };
  }

  /* ---------- Звіти ---------- */
  function monthEntries(log, ym, courseId) { return log.entries.filter((e) => e.date.slice(0, 7) === ym && (!courseId || e.courseId === courseId)); }
  function reportHtml(data, ym, courseId) {
    const log = ensure(data); const list = monthEntries(log, ym, courseId);
    const [y, m] = ym.split('-').map(Number);
    const title = 'Облік вичитки годин за ' + MONTHS[m - 1] + ' ' + y + ' р.';
    const byCourse = disciplines().filter((d) => !courseId || d.id === courseId).map((d) => {
      const es = list.filter((e) => e.courseId === d.id); const st = courseStats(data, d.id);
      const hrs = (f) => es.filter((e) => STATUS[e.status].counted && f(e)).reduce((a, e) => a + e.hours, 0);
      return { d: d, lec: hrs((e) => e.kind === 'lecture'), lab: hrs((e) => e.kind === 'lab' || e.kind === 'practical'), oth: hrs((e) => e.kind === 'consult' || e.kind === 'control'), tot: hrs(() => true), st: st };
    });
    let n = 0;
    return '<h1 style="text-align:center">' + title + '</h1>' +
      '<p><b>Викладач:</b> Солонинко Наталія Миколаївна, ЦК F3 «Комп’ютерні науки», кабінет № 55<br><b>Семестр:</b> ' + esc(log.semester.name) + ' (' + fmtDate(log.semester.start) + ' – ' + fmtDate(log.semester.end) + ')</p>' +
      '<h2>Зведення за місяць</h2><table><tr><th>Дисципліна</th><th>Лекції, год</th><th>Лаб./практ., год</th><th>Інше, год</th><th>Разом за місяць</th><th>Вичитано з початку семестру</th><th>План</th><th>%</th></tr>' +
      byCourse.map((r) => '<tr><td>' + esc(r.d.title) + '</td><td>' + r.lec + '</td><td>' + r.lab + '</td><td>' + r.oth + '</td><td><b>' + r.tot + '</b></td><td>' + r.st.read + '</td><td>' + r.st.planned + '</td><td>' + r.st.pct + '%</td></tr>').join('') +
      '<tr><td><b>Усього</b></td><td>' + byCourse.reduce((a, r) => a + r.lec, 0) + '</td><td>' + byCourse.reduce((a, r) => a + r.lab, 0) + '</td><td>' + byCourse.reduce((a, r) => a + r.oth, 0) + '</td><td><b>' + byCourse.reduce((a, r) => a + r.tot, 0) + '</b></td><td>' + byCourse.reduce((a, r) => a + r.st.read, 0) + '</td><td>' + byCourse.reduce((a, r) => a + r.st.planned, 0) + '</td><td></td></tr></table>' +
      '<h2>Журнал проведених занять</h2><table><tr><th>№</th><th>Дата</th><th>Пара</th><th>Дисципліна</th><th>Група</th><th>Вид</th><th>Тема</th><th>Год</th><th>Статус</th></tr>' +
      (list.length ? list.map((e) => { const c = courseById(e.courseId) || { code: e.courseId }; return '<tr><td>' + (++n) + '</td><td>' + fmtDate(e.date, true) + '</td><td>' + e.pairNum + (e.time ? ' (' + esc(e.time) + ')' : '') + '</td><td>' + esc(c.code) + '</td><td>' + esc(e.group) + '</td><td>' + esc(KINDS[e.kind] ? KINDS[e.kind].label : e.kind) + '</td><td>' + esc(e.topic || '—') + '</td><td>' + (STATUS[e.status].counted ? e.hours : 0) + '</td><td>' + esc(STATUS[e.status].label) + (e.note ? ' — ' + esc(e.note) : '') + '</td></tr>'; }).join('') : '<tr><td colspan="9">Записів за місяць немає</td></tr>') +
      '</table><p><br>Викладач ____________ Н. М. Солонинко &nbsp;&nbsp;&nbsp; Голова ЦК F3 ____________ &nbsp;&nbsp;&nbsp; Заступник директора з НР ____________</p>';
  }
  function xlsxBook(data, ym, courseId) {
    const log = ensure(data); const list = monthEntries(log, ym, courseId);
    const [y, m] = ym.split('-').map(Number);
    const head = ['№', 'Дата', 'День', 'Пара', 'Час', 'Дисципліна', 'Група', 'Вид', 'Тема', 'Години', 'Статус', 'Примітка'].map((v) => ({ v: v, s: 'head' }));
    const rows = [[{ v: 'Облік вичитки годин — ' + MONTHS[m - 1] + ' ' + y, s: 'title' }], [{ v: 'Н. М. Солонинко • ЦК F3 • ' + log.semester.name, s: 'muted' }], [], head];
    list.forEach((e, i) => { const c = courseById(e.courseId) || { title: e.courseId }; rows.push([{ v: i + 1, s: 'center' }, e.date, DAY_SHORT[parseIso(e.date).getDay()], { v: e.pairNum, s: 'center' }, e.time, c.title, { v: e.group, s: 'center' }, KINDS[e.kind] ? KINDS[e.kind].label : e.kind, e.topic || '', { v: STATUS[e.status].counted ? e.hours : 0, s: 'center' }, { v: STATUS[e.status].label, s: e.status === 'moved' || e.status === 'cancelled' ? 'bad' : 'good' }, e.note || '']); });
    if (list.length) rows.push([null, null, null, null, null, null, null, null, { v: 'Разом годин', s: 'bold' }, { v: '', f: 'SUM(J5:J' + (4 + list.length) + ')', s: 'bold' }]);
    const sum = [[{ v: 'Виконання навантаження на ' + new Date().toLocaleDateString('uk-UA'), s: 'title' }], [], ['Дисципліна', 'План, год', 'Вичитано', 'Залишок', '%', 'Лекції (журнал)', 'Лаб./практ. (журнал)', 'Год/тиждень за розкладом', 'Прогноз'].map((v) => ({ v: v, s: 'head' }))];
    disciplines().forEach((d) => { const s = courseStats(data, d.id); sum.push([d.title, s.planned, s.read, s.remain, { v: s.pct, s: s.pct >= 80 ? 'good' : s.pct >= 50 ? 'mid' : 'bad' }, s.lec, s.lab, s.perWeek, s.remain === 0 ? 'План виконано' : s.gap > 0 ? 'Відставання ' + s.gap + ' год' : 'Встигаєте (запас ' + (-s.gap) + ' год)']); });
    return { title: 'Вичитка ' + ym, sheets: [{ name: 'Журнал ' + ym, rows: rows, widths: [5, 11, 6, 6, 12, 34, 8, 14, 40, 8, 18, 24], freeze: 4 }, { name: 'Виконання плану', rows: sum, widths: [44, 10, 10, 10, 8, 14, 18, 14, 26] }] };
  }

  /* ---------- Редактор запису ---------- */
  function editEntry(data, entry, onDone, preset) {
    const isNew = !entry; const e = Object.assign({ date: todayIso(), pairNum: 1, time: '', courseId: (disciplines()[0] || {}).id, group: 'К-41', kind: 'lecture', room: 'Каб. № 55', topic: '', hours: 2, status: 'done', note: '' }, preset || {}, entry || {});
    const fld = (lbl, el) => h('label', { class: 'pl-f' }, [h('span', { text: lbl }), el]);
    const date = h('input', { type: 'date', value: e.date }); const pairN = h('input', { type: 'number', min: '1', max: '8', value: e.pairNum });
    const time = h('input', { type: 'text', value: e.time, placeholder: '08:30–09:50' });
    const course = h('select', {}, disciplines().map((d) => h('option', { value: d.id, text: d.icon + ' ' + d.code + ' — ' + d.title, selected: d.id === e.courseId })));
    const group = h('input', { type: 'text', value: e.group, list: 'pl-groups' });
    const groups = Array.from(new Set(schedule().map((x) => x.group).concat(((data.students || []).map((s) => s.group))))).sort();
    const kind = h('select', {}, Object.keys(KINDS).map((k) => h('option', { value: k, text: KINDS[k].ico + ' ' + KINDS[k].label, selected: k === e.kind })));
    const status = h('select', {}, Object.keys(STATUS).map((k) => h('option', { value: k, text: STATUS[k].ico + ' ' + STATUS[k].label, selected: k === e.status })));
    const hours = h('input', { type: 'number', min: '1', max: '8', value: e.hours });
    const topic = h('input', { type: 'text', value: e.topic, placeholder: 'Тема заняття', list: 'pl-topics' });
    const note = h('input', { type: 'text', value: e.note, placeholder: 'Напр.: заміна за Петренко І. В. / причина перенесення' });
    const dbt = debts(data);
    const makeupOf = h('select', {}, [h('option', { value: '', text: '— не прив’язано —' })].concat(dbt.map((x) => h('option', { value: x.id, text: fmtDate(x.date) + ' • ' + (courseById(x.courseId) || {}).code + ' • ' + x.group, selected: x.id === e.makeupOf }))));
    const mkWrap = fld('Відпрацювання якої пари', makeupOf);
    const syncMk = () => { mkWrap.style.display = status.value === 'makeup' ? '' : 'none'; };
    status.addEventListener('change', syncMk); syncMk();
    const topicsList = () => { const cp = data.coursesProgress[course.value]; return cp && cp.sequence ? cp.sequence.map((s) => s.title.replace(/^Модуль \d+\.\s*/, '')) : []; };
    const dl = h('datalist', { id: 'pl-topics' }, topicsList().map((t) => h('option', { value: t })));
    course.addEventListener('change', () => { dl.textContent = ''; topicsList().forEach((t) => dl.appendChild(h('option', { value: t }))); });
    const fromSched = h('button', { type: 'button', class: 'btn btn-small', text: '📅 Підставити з розкладу', onclick: () => {
      const ps = pairsOn(date.value); if (!ps.length) { toast('У розкладі на цю дату пар немає', true); return; }
      const p = ps.find((x) => x.courseId === course.value) || ps[0];
      pairN.value = p.pairNum; time.value = p.time; course.value = p.courseId; group.value = p.group; kind.value = p.kind; course.dispatchEvent(new Event('change'));
    } });
    const body = [h('div', { class: 'pl-form' }, [fld('Дата', date), fld('№ пари', pairN), fld('Час', time), fld('Години', hours), fld('Дисципліна', course), fld('Група', group), fld('Вид заняття', kind), fld('Статус', status), fld('Тема', topic), fld('Примітка', note), mkWrap]), fromSched, dl, h('datalist', { id: 'pl-groups' }, groups.map((g) => h('option', { value: g })))];
    SP.TeacherLms.modal(isNew ? '➕ Запис у вичитку' : '✏️ Редагування запису', body, [
      { label: 'Скасувати' },
      { label: isNew ? 'Додати' : 'Зберегти', primary: true, onClick: () => {
        const v = { date: date.value || todayIso(), pairNum: Math.max(1, Number(pairN.value) || 1), time: time.value.trim(), courseId: course.value, group: group.value.trim() || 'К-41', kind: kind.value, topic: topic.value.trim(), hours: Math.max(1, Math.min(8, Number(hours.value) || 2)), status: status.value, note: note.value.trim(), makeupOf: status.value === 'makeup' ? (makeupOf.value || undefined) : undefined };
        if (isNew) { const r = addEntry(data, v); if (r.dup) { toast('Така пара вже є у вичитці (' + fmtDate(r.dup.date) + ', ' + r.dup.pairNum + ' пара)', true); return false; } }
        else { Object.assign(entry, v); const log = ensure(data); sortLog(log); sync(data); }
        persist(data); toast(isNew ? 'Пару додано у вичитку ✅' : 'Запис оновлено ✅', false); if (onDone) onDone(); return undefined;
      } }
    ]);
  }

  /** Попередній перегляд автозаповнення з розкладу */
  function openFill(data, onDone, fromIso) {
    const list = missing(data, fromIso);
    if (!list.length) { toast('Усі пари з розкладу вже є у вичитці 👍', false); return; }
    const checks = list.map(() => true);
    const host = h('div', { class: 'pl-fill' });
    const byDate = {}; list.forEach((p, i) => { (byDate[p.date] = byDate[p.date] || []).push(i); });
    const counter = h('b');
    const upd = () => { const n = checks.filter(Boolean).length; counter.textContent = n + ' пар • ' + (n * 2) + ' год'; };
    Object.keys(byDate).forEach((d) => {
      host.appendChild(h('div', { class: 'pl-fill-day', text: fmtDate(d, true) + ' • ' + weekInfo(parseIso(d)).label }));
      byDate[d].forEach((i) => {
        const p = list[i]; const c = courseById(p.courseId);
        const cb = h('input', { type: 'checkbox', checked: true }); cb.addEventListener('change', () => { checks[i] = cb.checked; upd(); });
        host.appendChild(h('label', { class: 'pl-fill-row' }, [cb, h('span', { class: 'pl-fill-n', text: p.pairNum }), h('span', { class: 'pl-fill-t' }, [h('b', { text: c.icon + ' ' + c.title }), h('small', { text: p.time + ' • ' + p.group + ' • ' + KINDS[p.kind].label })])]));
      });
    });
    upd();
    SP.TeacherLms.modal('📅 Заповнити вичитку з розкладу', [
      h('p', { class: 'pl-lead' }, [h('span', { text: 'Знайдено пари з розкладу (чисельник / знаменник), яких ще немає в журналі. Зніміть позначку з тих, що не відбулися, — їх можна пізніше позначити як перенесені. Буде додано: ' }), counter]),
      h('div', { class: 'pl-fill-acts' }, [h('button', { type: 'button', class: 'btn btn-small', text: '☑ Усі', onclick: () => { host.querySelectorAll('input').forEach((x, i) => { x.checked = true; checks[i] = true; }); upd(); } }), h('button', { type: 'button', class: 'btn btn-small', text: '☐ Жодної', onclick: () => { host.querySelectorAll('input').forEach((x, i) => { x.checked = false; checks[i] = false; }); upd(); } })]),
      host
    ], [
      { label: 'Скасувати' },
      { label: '✅ Додати у вичитку', primary: true, onClick: () => {
        let n = 0; list.forEach((p, i) => { if (checks[i]) { const cp = data.coursesProgress[p.courseId]; const cur = cp && cp.sequence ? cp.sequence.find((s) => s.status === 'CURRENT') : null; if (!addEntry(data, Object.assign({}, p, { topic: cur ? cur.title.replace(/^Модуль \d+\.\s*/, '') : '', source: 'schedule' })).dup) n++; } });
        persist(data); toast('Додано у вичитку: ' + n + ' пар (' + n * 2 + ' год) ✅', false); if (onDone) onDone(); return undefined;
      } }
    ], { wide: true });
  }

  /* ---------- Вкладка «Вичитка пар» ---------- */
  const ui = { month: '', status: '', q: '', all: true, day: '' };
  function buildTab(storage, data, opts) {
    opts = opts || {};
    const log = ensure(data);
    const save = () => storage.setTeacherData(data);
    const refresh = () => { save(); if (opts.onRefresh) opts.onRefresh(); };
    if (opts.activeCourse && ui.lastCourse !== undefined && ui.lastCourse !== opts.activeCourse.id) ui.all = false;
    ui.lastCourse = opts.activeCourse ? opts.activeCourse.id : null;
    const cid = !ui.all && opts.activeCourse ? opts.activeCourse.id : '';
    if (!ui.month) ui.month = todayIso().slice(0, 7);
    const S = summary(data);
    const wrap = h('div', { class: 'pl-wrap' });

    /* 1. KPI */
    const behind = S.behind.reduce((a, s) => a + s.gap, 0);
    wrap.appendChild(h('div', { class: 'pl-kpis' }, [
      h('div', { class: 'pl-kpi is-main' }, [h('div', { class: 'pl-ring', style: '--p:' + S.pct }, [h('b', { text: S.pct + '%' })]), h('span', {}, [h('strong', { text: S.read + ' / ' + S.planned + ' год' }), h('small', { text: 'вичитано за семестр • ' + log.semester.name })])]),
      h('div', { class: 'pl-kpi' }, [h('strong', { text: String(log.entries.filter((e) => STATUS[e.status].counted).length) }), h('small', { text: 'пар у журналі' })]),
      h('div', { class: 'pl-kpi' + (S.missing ? ' is-warn' : '') }, [h('strong', { text: String(S.missing) }), h('small', { text: 'пар з розкладу не внесено' })]),
      h('div', { class: 'pl-kpi' + (S.debts ? ' is-bad' : '') }, [h('strong', { text: String(S.debts) }), h('small', { text: 'перенесених без відпрацювання' })]),
      h('div', { class: 'pl-kpi' + (behind > 0 ? ' is-bad' : ' is-ok') }, [h('strong', { text: behind > 0 ? '−' + behind + ' год' : '✓' }), h('small', { text: behind > 0 ? 'відставання від плану' : 'план встигаєте виконати' })])
    ]));

    /* 2. Панель дій */
    wrap.appendChild(h('div', { class: 'pl-actions' }, [
      h('button', { type: 'button', class: 'btn btn-primary', text: '➕ Додати пару', onclick: () => editEntry(data, null, refresh) }),
      h('button', { type: 'button', class: 'btn' + (S.missing ? ' pl-pulse' : ''), text: '📅 Заповнити з розкладу' + (S.missing ? ' (' + S.missing + ')' : ''), onclick: () => openFill(data, refresh) }),
      h('button', { type: 'button', class: 'btn', text: '📘 Звіт у Word', onclick: () => { if (!SP.WordProcessor) return; SP.WordProcessor.createDocument('Вичитка — ' + MONTHS[Number(ui.month.slice(5)) - 1] + ' ' + ui.month.slice(0, 4), reportHtml(data, ui.month, cid), true, { pageWidthMm: 297, marginLeft: 20, marginRight: 15, marginTop: 15, marginBottom: 15 }); if (global.location.hash === '#/docs' && SP.appRoute) SP.appRoute(); } }),
      h('button', { type: 'button', class: 'btn', text: '⬇️ .docx', onclick: () => { if (!SP.DocxExport) return; const r = SP.DocxExport.download({ title: 'Вичитка ' + ui.month, html: reportHtml(data, ui.month, cid), settings: { landscape: true, fontSizePt: 12, lineHeight: 1.15, marginLeft: 20, marginRight: 15, marginTop: 15, marginBottom: 15 } }); toast('Збережено ' + r.name, false); } }),
      h('button', { type: 'button', class: 'btn', text: '📊 Excel', onclick: () => { if (!SP.XlsxExport) return; const r = SP.XlsxExport.download(xlsxBook(data, ui.month, cid), 'Вичитка ' + ui.month); toast('Збережено ' + r.name, false); } }),
      h('button', { type: 'button', class: 'btn btn-small pl-sem', title: 'Межі семестру для прогнозу', text: '⚙️ Семестр: ' + fmtDate(log.semester.start) + ' – ' + fmtDate(log.semester.end), onclick: () => {
        const s = h('input', { type: 'date', value: log.semester.start }); const en = h('input', { type: 'date', value: log.semester.end }); const nm = h('input', { type: 'text', value: log.semester.name });
        SP.TeacherLms.modal('⚙️ Семестр', [h('div', { class: 'pl-form' }, [h('label', { class: 'pl-f' }, [h('span', { text: 'Назва' }), nm]), h('label', { class: 'pl-f' }, [h('span', { text: 'Початок' }), s]), h('label', { class: 'pl-f' }, [h('span', { text: 'Кінець (для прогнозу)' }), en])])], [{ label: 'Скасувати' }, { label: 'Зберегти', primary: true, onClick: () => { if (!s.value || !en.value || en.value <= s.value) { toast('Перевірте дати семестру', true); return false; } log.semester = { start: s.value, end: en.value, name: nm.value.trim() || log.semester.name }; refresh(); return undefined; } }]);
      } })
    ]));

    /* 3. Сьогодні */
    const todayCard = h('section', { class: 'pl-card pl-today' }, [h('header', { class: 'pl-card-h' }, [h('b', { text: '🕒 Сьогодні — ' + fmtDate(todayIso(), true) + ' (' + weekInfo().label + ')' }), S.today.some((r) => r.ended && !r.e) ? h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '✅ Вичитати всі завершені', onclick: () => { let n = 0; S.today.forEach((r) => { if (r.ended && !r.e) { addEntry(data, Object.assign({}, r.p, { source: 'today' })); n++; } }); refresh(); toast('Зараховано ' + n + ' пар за сьогодні ✅', false); } }) : null])]);
    if (!S.today.length) todayCard.appendChild(h('p', { class: 'pl-muted', text: 'За розкладом сьогодні пар немає. Позапланову пару, консультацію чи заміну можна додати кнопкою «➕ Додати пару».' }));
    else todayCard.appendChild(h('div', { class: 'pl-today-list' }, S.today.map((r) => {
      const c = courseById(r.p.courseId);
      const mark = (status) => { const res = addEntry(data, Object.assign({}, r.p, { status: status, source: 'today' })); if (res.dup) { res.dup.status = status; sync(data); } refresh(); toast(STATUS[status].ico + ' ' + c.code + ', ' + r.p.pairNum + ' пара: ' + STATUS[status].label.toLowerCase(), false); };
      return h('div', { class: 'pl-today-row' + (r.e ? ' is-' + r.e.status : r.ended ? ' is-wait' : '') }, [
        h('span', { class: 'pl-n', text: String(r.p.pairNum) }),
        h('span', { class: 'pl-today-t' }, [h('b', { text: c.icon + ' ' + c.title }), h('small', { text: r.p.time + ' • ' + r.p.group + ' • ' + KINDS[r.p.kind].label + (r.p.room ? ' • ' + r.p.room : '') })]),
        r.e ? h('span', { class: 'pl-chip is-' + r.e.status, text: STATUS[r.e.status].ico + ' ' + STATUS[r.e.status].label }) : h('span', { class: 'pl-chip' + (r.ended ? ' is-wait' : ''), text: r.ended ? '⏳ Не внесено' : '🕘 Ще не завершилась' }),
        h('span', { class: 'pl-today-acts' }, r.e ? [h('button', { type: 'button', class: 'btn btn-small', text: '✏️', title: 'Редагувати', onclick: () => editEntry(data, r.e, refresh) })] : [
          h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '✅ Проведено', onclick: () => mark('done') }),
          h('button', { type: 'button', class: 'btn btn-small', text: '↪️', title: 'Перенесено', onclick: () => mark('moved') }),
          h('button', { type: 'button', class: 'btn btn-small', text: '✖️', title: 'Скасовано', onclick: () => mark('cancelled') })
        ])
      ]);
    })));
    wrap.appendChild(todayCard);

    /* 4. Дисципліни */
    wrap.appendChild(h('div', { class: 'pl-courses' }, S.courses.map((s) => {
      const bar = (label, val, plan, cls) => h('div', { class: 'pl-bar-row' }, [h('span', { text: label }), h('div', { class: 'pl-bar' }, [h('i', { class: cls, style: 'width:' + (plan ? Math.min(100, val / plan * 100) : 0).toFixed(1) + '%' })]), h('small', { text: val + (plan ? ' / ' + plan : '') + ' год' })]);
      const fc = s.remain === 0 ? h('div', { class: 'pl-fc is-ok', text: '🏁 План виконано' })
        : s.perWeek === 0 ? h('div', { class: 'pl-fc is-warn', text: 'У розкладі немає пар — прогноз недоступний' })
          : s.gap > 0 ? h('div', { class: 'pl-fc is-bad', text: '⚠️ Відставання ' + s.gap + ' год: за розкладом до ' + fmtDate(log.semester.end) + ' вийде ' + s.canRead + ' з ' + s.remain + ' год — потрібно ще ~' + Math.ceil(s.gap / 2) + ' пар' })
            : h('div', { class: 'pl-fc is-ok', text: '✓ Встигаєте: залишилось ' + s.remain + ' год (' + Math.ceil(s.remain / 2) + ' пар), завершення ≈ ' + fmtDate(s.finish) + (s.gap < 0 ? ', запас ' + (-s.gap) + ' год' : '') });
      return h('section', { class: 'pl-card pl-course' + (cid === s.c.id ? ' is-active' : '') }, [
        h('header', { class: 'pl-card-h' }, [h('b', { text: s.c.icon + ' ' + s.c.title }), h('span', { class: 'pl-pct', text: s.pct + '%' })]),
        h('div', { class: 'pl-big-bar' }, [h('i', { style: 'width:' + s.pct + '%' })]),
        h('div', { class: 'pl-nums' }, [h('span', { text: 'Вичитано ' + s.read + ' з ' + s.planned + ' год' }), h('span', { text: 'залишок ' + s.remain }), h('span', { text: s.perWeek + ' год/тиж' })]),
        bar('Лекції', s.lec, s.lecPlan, 'k-lec'), bar('Лаб. / практ.', s.lab, s.labPlan, 'k-lab'),
        s.base ? h('small', { class: 'pl-muted', text: '+ ' + s.base + ' год вичитано до ведення журналу' }) : null,
        fc,
        h('div', { class: 'pl-course-acts' }, [
          h('button', { type: 'button', class: 'btn btn-small', text: '➕ Пара', onclick: () => { const ps = pairsOn(todayIso()).find((p) => p.courseId === s.c.id); editEntry(data, null, refresh, Object.assign({ courseId: s.c.id }, ps || {})); } }),
          SP.LessonPlanner ? h('button', { type: 'button', class: 'btn btn-small', text: '🗓️ План заняття', onclick: () => SP.LessonPlanner.open(null, { courseId: s.c.id }) }) : null
        ])
      ]);
    })));

    /* 5. Календар місяця + журнал */
    const months = Array.from(new Set(log.entries.map((e) => e.date.slice(0, 7)).concat([todayIso().slice(0, 7)]))).sort().reverse();
    const monthSel = h('select', { 'aria-label': 'Місяць' }, months.map((m) => h('option', { value: m, text: MONTHS[Number(m.slice(5)) - 1] + ' ' + m.slice(0, 4), selected: m === ui.month })));
    monthSel.addEventListener('change', () => { ui.month = monthSel.value; ui.day = ''; if (opts.onRefresh) opts.onRefresh(); });
    const stSel = h('select', { 'aria-label': 'Статус' }, [h('option', { value: '', text: 'Усі статуси' })].concat(Object.keys(STATUS).map((k) => h('option', { value: k, text: STATUS[k].ico + ' ' + STATUS[k].label, selected: ui.status === k }))));
    stSel.addEventListener('change', () => { ui.status = stSel.value; paintTable(); });
    const q = h('input', { type: 'search', placeholder: 'Пошук теми, групи, примітки…', value: ui.q }); q.addEventListener('input', () => { ui.q = q.value; paintTable(); });
    const allBtn = h('button', { type: 'button', class: 'btn btn-small' + (ui.all ? ' btn-primary' : ''), text: ui.all ? 'Усі дисципліни' : 'Лише ' + (opts.activeCourse ? opts.activeCourse.code : ''), title: 'Перемкнути: усі дисципліни / вибрана кнопкою вгорі', onclick: () => { ui.all = !ui.all; if (opts.onRefresh) opts.onRefresh(); } });

    const [yy, mm] = ui.month.split('-').map(Number);
    const first = new Date(yy, mm - 1, 1, 12); const daysIn = new Date(yy, mm, 0).getDate();
    const cal = h('div', { class: 'pl-cal' }, ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map((d) => h('span', { class: 'pl-cal-h', text: d })));
    for (let i = 0; i < (first.getDay() + 6) % 7; i++) cal.appendChild(h('span', { class: 'pl-cal-e' }));
    for (let d = 1; d <= daysIn; d++) {
      const di = ui.month + '-' + String(d).padStart(2, '0');
      const es = log.entries.filter((e) => e.date === di && (!cid || e.courseId === cid));
      const cnt = es.filter((e) => STATUS[e.status].counted).length; const bad = es.some((e) => !STATUS[e.status].counted);
      const sched = pairsOn(di).filter((p) => !cid || p.courseId === cid).length;
      cal.appendChild(h('button', { type: 'button', class: 'pl-cal-d lvl-' + Math.min(4, cnt) + (di === todayIso() ? ' is-today' : '') + (ui.day === di ? ' is-sel' : '') + (bad ? ' has-bad' : '') + (!cnt && sched && di < todayIso() ? ' is-miss' : ''), title: fmtDate(di, true) + ': вичитано ' + cnt + ' пар' + (sched ? ' • за розкладом ' + sched : ''), onclick: (ev) => { ui.day = ui.day === di ? '' : di; paintTable(); cal.querySelectorAll('.pl-cal-d').forEach((x) => x.classList.remove('is-sel')); if (ui.day) ev.currentTarget.classList.add('is-sel'); } }, [h('b', { text: String(d) }), cnt ? h('small', { text: cnt * 2 + ' г' }) : null]));
    }
    const monthHours = log.entries.filter((e) => e.date.slice(0, 7) === ui.month && (!cid || e.courseId === cid) && STATUS[e.status].counted).reduce((a, e) => a + e.hours, 0);

    const tbody = h('tbody');
    const tInfo = h('span', { class: 'pl-muted' });
    function paintTable() {
      tbody.textContent = '';
      const ql = ui.q.trim().toLowerCase();
      const rows = log.entries.filter((e) => e.date.slice(0, 7) === ui.month && (!cid || e.courseId === cid) && (!ui.status || e.status === ui.status) && (!ui.day || e.date === ui.day) && (!ql || ((e.topic || '') + ' ' + e.group + ' ' + (e.note || '') + ' ' + ((courseById(e.courseId) || {}).title || '')).toLowerCase().indexOf(ql) !== -1)).slice().reverse();
      tInfo.textContent = (ui.day ? fmtDate(ui.day, true) + ' • ' : '') + rows.length + ' записів • ' + rows.filter((e) => STATUS[e.status].counted).reduce((a, e) => a + e.hours, 0) + ' год';
      if (!rows.length) { tbody.appendChild(h('tr', {}, [h('td', { colspan: '8', class: 'pl-empty', text: 'Записів немає. Натисніть «📅 Заповнити з розкладу» або «➕ Додати пару».' })])); return; }
      rows.forEach((e) => {
        const c = courseById(e.courseId) || { code: e.courseId, icon: '' };
        const topic = h('input', { type: 'text', class: 'pl-topic', value: e.topic || '', placeholder: 'Тема…', 'aria-label': 'Тема' });
        topic.addEventListener('change', () => { e.topic = topic.value.trim(); save(); toast('Тему збережено', false); });
        const st = h('select', { class: 'pl-st is-' + e.status, 'aria-label': 'Статус' }, Object.keys(STATUS).map((k) => h('option', { value: k, text: STATUS[k].ico + ' ' + STATUS[k].label, selected: k === e.status })));
        st.addEventListener('change', () => { e.status = st.value; sync(data); refresh(); });
        tbody.appendChild(h('tr', { class: 'pl-tr is-' + e.status }, [
          h('td', { 'data-label': 'Дата' }, [h('b', { text: fmtDate(e.date, true) }), e.source === 'history' ? h('small', { class: 'pl-src', text: 'з розкладу' }) : null]),
          h('td', { 'data-label': 'Пара', class: 'pl-td-pair' }, [h('b', { text: e.pairNum + ' пара' }), e.time ? h('small', { text: e.time }) : null]),
          h('td', { 'data-label': 'Дисципліна', title: c.title, text: c.icon + ' ' + c.code }),
          h('td', { 'data-label': 'Група', text: e.group }),
          h('td', { 'data-label': 'Вид', text: KINDS[e.kind] ? KINDS[e.kind].ico + ' ' + KINDS[e.kind].short : e.kind }),
          h('td', { 'data-label': 'Тема', class: 'pl-td-topic' }, [topic, e.note ? h('small', { class: 'pl-note', text: e.note }) : null]),
          h('td', { 'data-label': 'Статус' }, [st, h('small', { class: 'pl-h', text: (STATUS[e.status].counted ? e.hours : 0) + ' год' })]),
          h('td', { class: 'pl-td-acts' }, [
            h('button', { type: 'button', class: 'pl-ib', title: 'Редагувати', text: '✏️', onclick: () => editEntry(data, e, refresh) }),
            h('button', { type: 'button', class: 'pl-ib is-del', title: 'Видалити', text: '🗑', onclick: () => {
              const removed = removeEntry(data, e.id); refresh();
              if (SP.TeacherLms && SP.TeacherLms.undoSnack) SP.TeacherLms.undoSnack('Запис ' + fmtDate(removed.date) + ' (' + c.code + ') видалено', () => { const d2 = getStore() || data; const l2 = ensure(d2); l2.entries.push(removed); sortLog(l2); sync(d2); SP.appStorage.setTeacherData(d2); if (opts.onRefresh) opts.onRefresh(); });
            } })
          ])
        ]));
      });
    }
    paintTable();
    wrap.appendChild(h('div', { class: 'pl-bottom' }, [
      h('section', { class: 'pl-card pl-cal-card' }, [h('header', { class: 'pl-card-h' }, [h('b', { text: '📆 ' + MONTHS[mm - 1] + ' ' + yy }), h('span', { class: 'pl-pct', text: monthHours + ' год' })]), cal,
        h('div', { class: 'pl-legend' }, [h('span', { class: 'lvl-1' }), h('small', { text: '1 пара' }), h('span', { class: 'lvl-3' }), h('small', { text: '3+' }), h('span', { class: 'is-miss' }), h('small', { text: 'не внесено' })])]),
      h('section', { class: 'pl-card pl-journal' }, [
        h('header', { class: 'pl-card-h pl-filters' }, [h('b', { text: '📋 Журнал вичитки' }), monthSel, stSel, q, opts.activeCourse ? allBtn : null, tInfo]),
        h('div', { class: 'pl-table-wrap' }, [h('table', { class: 'pl-table' }, [h('thead', {}, [h('tr', {}, ['Дата', 'Пара', 'Дисц.', 'Група', 'Вид', 'Тема', 'Статус', ''].map((t) => h('th', { text: t })))]), tbody])])
      ])
    ]));
    return wrap;
  }
  /* ---------- Зовнішні дії (віджет, план заняття, кнопки +2 / −2) ---------- */
  function quickAdd(courseId, extra) {
    const data = getStore(); if (!data) return null;
    const ps = pairsOn(todayIso()).find((p) => p.courseId === courseId);
    const base = ps ? Object.assign({}, ps) : { date: todayIso(), pairNum: (ensure(data).entries.filter((e) => e.date === todayIso()).length || 0) + 1, time: '', courseId: courseId, group: 'К-41', kind: 'lecture' };
    const r = addEntry(data, Object.assign(base, { source: 'quick' }, extra || {}), { allowDup: !ps });
    if (r.dup) return r;
    persist(data); return r;
  }
  function removeLast(courseId) {
    const data = getStore(); if (!data) return null;
    const log = ensure(data); const list = log.entries.filter((e) => e.courseId === courseId && STATUS[e.status].counted);
    const last = list[list.length - 1]; if (!last) { const cp = data.coursesProgress[courseId]; if (cp && cp.baseHours >= 2) { cp.baseHours -= 2; sync(data); persist(data); return { base: true }; } return null; }
    removeEntry(data, last.id); persist(data); return { entry: last };
  }
  function markToday() {
    const data = getStore(); if (!data) return 0; const S = summary(data); let n = 0;
    S.today.forEach((r) => { if (r.ended && !r.e) { addEntry(data, Object.assign({}, r.p, { source: 'today' })); n++; } });
    if (n) persist(data); return n;
  }
  /** Нагадування раз на день: після завершення пар, якщо вони не внесені */
  function remind() {
    try {
      if (!/^#\/teacher/.test(global.location.hash || '')) return;
      const key = 'studyplanner.pairLogReminded'; if (global.localStorage.getItem(key) === todayIso()) return;
      const S = summary(); if (!S || !S.unmarkedToday) return;
      global.localStorage.setItem(key, todayIso());
      toast('🕒 Вичитка: ' + S.unmarkedToday + ' завершених пар сьогодні ще не внесено. Відкрийте «Вичитка пар» або віджети (Alt+W).', false);
    } catch (e) { /* без нагадування */ }
  }
  if (doc) global.setTimeout(() => { remind(); global.setInterval(remind, 5 * 60000); }, 4000);

  SP.PairLog = { ensure: ensure, sync: sync, summary: summary, courseStats: courseStats, buildTab: buildTab, addEntry: addEntry, removeEntry: removeEntry, quickAdd: quickAdd, removeLast: removeLast, markToday: markToday, setReadHours: setReadHours, missing: missing, pairsOn: pairsOn, reportHtml: reportHtml, xlsxBook: xlsxBook, openFill: openFill, KINDS: KINDS, STATUS: STATUS, weekInfo: weekInfo };
})(window);
