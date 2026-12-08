/**
 * modules/dataAudit.js — [Owner] Аудит і «здоров’я» даних платформи з виправленням одним кліком.
 * 12 перевірок: невалідні бали, відвідуваність поза 0–100, підсумки не за формулою, дублікати студентів,
 * порожні модулі, «осиротілі» здачі LMS, відмітки журналу без заняття / студента, значення видалених граф,
 * графи без дисципліни, некоректні події календаря, порожні документи Word, заповненість сховища.
 * Безпечні виправлення — «Виправити все» (зі скасуванням); зміна підсумкових оцінок — лише окремою кнопкою.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const LMS_KEY = 'studyplanner.lms';
  const norm = (t) => String(t || '').toLowerCase().replace(/[’'`ʼ]/g, '').replace(/\s+/g, ' ').trim();
  const isNum = (v) => typeof v === 'number' && isFinite(v);

  function run(storage) {
    const td = SP.TeacherView.getTeacherStore(storage);
    const courses = SP.TeacherView.DISCIPLINES || [];
    const studs = td.students || [];
    let db = null; try { db = SP.TeacherLms ? SP.TeacherLms.load() : null; } catch (e) {}
    const checks = [];
    const add = (c) => checks.push(Object.assign({ sev: c.count ? (c.level || 'warn') : 'ok', details: [] }, c));

    // 1. Невалідні бали
    const badScores = [];
    studs.forEach((s) => courses.forEach((c) => { const g = s.grades && s.grades[c.id]; if (!g) return; ['m1', 'lab', 'm2', 'final'].forEach((f) => { const v = g[f]; if (v !== null && v !== undefined && v !== '' && (!isNum(Number(v)) || Number(v) < 0 || Number(v) > 100 || typeof v !== 'number')) badScores.push({ s: s, c: c, f: f, v: v }); }); }));
    add({ id: 'scores', ico: '🔢', title: 'Бали поза межами 0–100 або не числа', count: badScores.length, level: 'err', details: badScores.slice(0, 8).map((x) => x.s.name + ' • ' + x.c.code + ' • ' + x.f + ' = «' + x.v + '»'),
      fix: () => badScores.forEach((x) => { const n = Number(String(x.v).replace(',', '.')); x.s.grades[x.c.id][x.f] = isNum(n) ? Math.max(0, Math.min(100, Math.round(n))) : null; }), fixLabel: 'Обмежити 0–100' });
    // 2. Відвідуваність
    const badAtt = studs.filter((s) => !isNum(Number(s.attendance)) || s.attendance < 0 || s.attendance > 100 || typeof s.attendance !== 'number');
    add({ id: 'att', ico: '📅', title: 'Відвідуваність поза 0–100%', count: badAtt.length, level: 'err', details: badAtt.map((s) => s.name + ': «' + s.attendance + '»'),
      fix: () => badAtt.forEach((s) => { const n = Number(s.attendance); s.attendance = isNum(n) ? Math.max(0, Math.min(100, Math.round(n))) : 100; }), fixLabel: 'Виправити' });
    // 3. Підсумок не за формулою (без ручних)
    const offFormula = [];
    if (SP.TeacherLms && SP.TeacherLms.computeFinal) studs.forEach((s) => courses.forEach((c) => { const g = s.grades && s.grades[c.id]; if (!g || g.manualFinal) return; const f = SP.TeacherLms.computeFinal(g, td); if (f !== null && g.final !== null && g.final !== undefined && Math.abs(f - g.final) >= 2) offFormula.push({ s: s, c: c, from: g.final, to: f }); }));
    add({ id: 'formula', ico: '🧮', title: 'Підсумок відрізняється від формули М1 / Лаб / М2 (≥ 2 б.)', count: offFormula.length, level: 'info', manualOnly: true,
      details: offFormula.slice(0, 8).map((x) => x.s.name + ' • ' + x.c.code + ': ' + x.from + ' → за формулою ' + x.to), fix: () => offFormula.forEach((x) => { x.s.grades[x.c.id].final = x.to; }), fixLabel: 'Перерахувати підсумки' });
    // 4. Дублікати студентів
    const seen = {}; const dups = [];
    studs.forEach((s) => { const k = norm(s.name) + '|' + s.group; if (seen[k]) dups.push(s); else seen[k] = s; });
    add({ id: 'dups', ico: '👥', title: 'Дублікати студентів (той самий ПІБ і група)', count: dups.length, level: 'warn', details: dups.map((s) => s.name + ' (' + s.group + ')'),
      fix: () => { const ids = dups.map((d) => d.id); td.students = td.students.filter((s) => ids.indexOf(s.id) === -1); }, fixLabel: 'Прибрати дублікати' });
    // 5. Порожні модулі
    const empty = []; studs.forEach((s) => courses.forEach((c) => { const g = s.grades && s.grades[c.id]; if (!g) { empty.push(s.name + ' • ' + c.code + ': немає запису'); return; } ['m1', 'lab', 'm2'].forEach((f) => { if (g[f] === null || g[f] === undefined || g[f] === '') empty.push(s.name + ' • ' + c.code + ' • ' + f); }); }));
    add({ id: 'empty', ico: '⬜', title: 'Порожні оцінки модулів (М1 / Лаб / М2)', count: empty.length, level: 'info', details: empty.slice(0, 8), noFix: true, hint: 'Заповніть через «Швидке оцінювання» у журналі' });
    // 6. Осиротілі здачі LMS
    let orphans = [];
    if (db) { const itemIds = new Set(db.items.map((x) => x.id)); const stIds = new Set(studs.map((s) => s.id)); orphans = db.submissions.filter((x) => !itemIds.has(x.itemId) || !stIds.has(x.studentId)); }
    add({ id: 'orphans', ico: '📎', title: 'Здачі LMS без завдання або студента', count: orphans.length, level: 'warn', details: orphans.slice(0, 6).map((x) => 'здача ' + x.id + ' • завдання ' + x.itemId + ' • студент ' + x.studentId),
      fixLms: (d) => { const ids = new Set(orphans.map((o) => o.id)); d.submissions = d.submissions.filter((x) => !ids.has(x.id)); }, fixLabel: 'Видалити' });
    // 7. Журнал відвідуваності
    let jBad = 0; const jDet = [];
    if (td.attendanceJournal) { const j = td.attendanceJournal; const lids = new Set((j.lessons || []).map((l) => l.id)); const sids = new Set(studs.map((s) => s.id));
      Object.keys(j.marks || {}).forEach((lid) => { if (!lids.has(lid)) { jBad++; jDet.push('відмітки заняття, якого немає: ' + lid); } else Object.keys(j.marks[lid]).forEach((sid) => { if (!sids.has(sid)) { jBad++; jDet.push('відмітка видаленого студента ' + sid); } }); }); }
    add({ id: 'journal', ico: '🗓', title: 'Відмітки журналу без заняття або студента', count: jBad, level: 'warn', details: jDet.slice(0, 6),
      fix: () => { const j = td.attendanceJournal; const lids = new Set(j.lessons.map((l) => l.id)); const sids = new Set(td.students.map((s) => s.id)); Object.keys(j.marks).forEach((lid) => { if (!lids.has(lid)) delete j.marks[lid]; else Object.keys(j.marks[lid]).forEach((sid) => { if (!sids.has(sid)) delete j.marks[lid][sid]; }); }); }, fixLabel: 'Очистити' });
    // 8–9. Окремі графи
    const cols = td.gradeCols || []; const colIds = new Set(cols.map((c) => c.id)); const courseIds = new Set(courses.map((c) => c.id));
    const strayVals = []; studs.forEach((s) => courses.forEach((c) => { const g = s.grades && s.grades[c.id]; if (g && g.extra) Object.keys(g.extra).forEach((k) => { if (!colIds.has(k)) strayVals.push({ s: s, c: c, k: k }); }); }));
    add({ id: 'colvals', ico: '📑', title: 'Значення видалених окремих граф', count: strayVals.length, level: 'info', details: strayVals.slice(0, 6).map((x) => x.s.name + ' • ' + x.c.code + ' • ' + x.k), fix: () => strayVals.forEach((x) => { delete x.s.grades[x.c.id].extra[x.k]; }), fixLabel: 'Очистити' });
    const badCols = cols.filter((c) => !courseIds.has(c.courseId));
    add({ id: 'cols', ico: '🧩', title: 'Окремі графи без дисципліни', count: badCols.length, level: 'warn', details: badCols.map((c) => c.title), fix: () => { td.gradeCols = (td.gradeCols || []).filter((c) => courseIds.has(c.courseId)); }, fixLabel: 'Видалити графи' });
    // 10. Календар
    const badEv = (td.calendarEvents || []).filter((e) => !e || !String(e.title || '').trim() || !/^\d{4}-\d{2}-\d{2}$/.test(String(e.date || '')));
    add({ id: 'calendar', ico: '📌', title: 'Події календаря без назви або дати', count: badEv.length, level: 'warn', details: badEv.map((e) => (e && e.title) || '(без назви)'), fix: () => { td.calendarEvents = (td.calendarEvents || []).filter((e) => badEv.indexOf(e) === -1); }, fixLabel: 'Видалити' });
    // 11. Порожні документи Word
    let emptyDocs = [];
    try { const docs = JSON.parse(global.localStorage.getItem('studyplanner.wordDocs') || '[]'); emptyDocs = docs.filter((d) => !String(d.html || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, '').trim() && !/<img|<table/i.test(d.html || '')); } catch (e) {}
    add({ id: 'docs', ico: '📘', title: 'Порожні документи Word', count: emptyDocs.length, level: 'info', details: emptyDocs.slice(0, 6).map((d) => d.title),
      fixStore: () => { const ids = new Set(emptyDocs.map((d) => d.id)); const docs = JSON.parse(global.localStorage.getItem('studyplanner.wordDocs') || '[]').filter((d) => !ids.has(d.id)); global.localStorage.setItem('studyplanner.wordDocs', JSON.stringify(docs)); }, fixLabel: 'Видалити порожні' });
    // 12. Сховище
    let used = 0; try { for (let i = 0; i < global.localStorage.length; i++) { const k = global.localStorage.key(i); used += (k.length + (global.localStorage.getItem(k) || '').length) * 2; } } catch (e) {}
    const pct = Math.round(used / (5 * 1024 * 1024) * 100);
    add({ id: 'storage', ico: '💽', title: 'Заповненість сховища браузера: ' + pct + '%', count: pct >= 80 ? 1 : 0, level: pct >= 92 ? 'err' : 'warn', details: [Math.round(used / 1024) + ' КБ з ~5 МБ'], noFix: true, hint: 'Зробіть повну резервну копію й видаліть зайві файли / документи' });

    const weights = { err: 3, warn: 2, info: 1 };
    const maxPenalty = checks.reduce((a, c) => a + weights[c.level || 'warn'], 0);
    const penalty = checks.filter((c) => c.count).reduce((a, c) => a + weights[c.level || 'warn'], 0);
    return { td: td, db: db, checks: checks, health: Math.round((1 - penalty / maxPenalty) * 100) };
  }

  function apply(storage, res, list) {
    const snapTd = JSON.stringify(res.td);
    const snapLms = global.localStorage.getItem(LMS_KEY);
    const snapDocs = global.localStorage.getItem('studyplanner.wordDocs');
    let lmsTouched = false;
    list.forEach((c) => {
      if (c.fix) c.fix();
      if (c.fixLms && res.db) { c.fixLms(res.db); lmsTouched = true; }
      if (c.fixStore) c.fixStore();
    });
    if (SP.TeacherLms && SP.TeacherLms.computeFinal && list.some((c) => c.id === 'scores')) {
      (res.td.students || []).forEach((s) => Object.keys(s.grades || {}).forEach((cid) => { const g = s.grades[cid]; if (g && !g.manualFinal) { const f = SP.TeacherLms.computeFinal(g, res.td); if (f !== null) g.final = f; } }));
    }
    storage.setTeacherData(res.td);
    if (lmsTouched) SP.TeacherLms.save(res.db);
    return () => {
      storage.setTeacherData(JSON.parse(snapTd));
      if (snapLms !== null) global.localStorage.setItem(LMS_KEY, snapLms);
      if (snapDocs !== null) global.localStorage.setItem('studyplanner.wordDocs', snapDocs);
    };
  }

  function buildPanel(storage, opts) {
    const h = SP.DOM.h;
    const res = run(storage);
    const fixable = res.checks.filter((c) => c.count && !c.noFix && !c.manualOnly && (c.fix || c.fixLms || c.fixStore));
    const doFix = (list, label) => {
      const undo = apply(storage, res, list);
      SP.DOM.toast(label + ' ✅', false);
      if (SP.TeacherLms && SP.TeacherLms.undoSnack) SP.TeacherLms.undoSnack(label, () => { undo(); SP.DOM.toast('Зміни аудиту скасовано ↩', false); if (opts && opts.onRefresh) opts.onRefresh(); });
      if (opts && opts.onRefresh) opts.onRefresh();
    };
    const tone = res.health >= 90 ? 'good' : res.health >= 70 ? 'mid' : 'bad';
    const r = 34; const C = 2 * Math.PI * r;
    const ring = h('div', { class: 'au-ring is-' + tone });
    ring.innerHTML = '<svg viewBox="0 0 84 84" width="96" height="96"><circle cx="42" cy="42" r="' + r + '" fill="none" stroke="currentColor" stroke-opacity=".14" stroke-width="9"/><circle cx="42" cy="42" r="' + r + '" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - res.health / 100)).toFixed(1) + '" transform="rotate(-90 42 42)"/></svg>';
    ring.appendChild(h('b', { text: res.health + '%' }));
    const issues = res.checks.filter((c) => c.count).length;
    return h('section', { class: 'panel au-root' }, [
      h('div', { class: 'au-head' }, [ring, h('div', { class: 'au-head-text' }, [
        h('h3', { text: '🩺 Здоров’я даних платформи' }),
        h('span', { text: res.checks.length + ' перевірок • ' + (issues ? 'знайдено проблем: ' + issues : 'усе гаразд — проблем не знайдено ✨') + ' • ' + new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }) })
      ]), h('div', { class: 'au-actions' }, [
        h('button', { type: 'button', class: 'btn btn-small', text: '↻ Перевірити знову', onclick: () => { if (opts && opts.onRefresh) opts.onRefresh(); SP.DOM.toast('Аудит виконано', false); } }),
        fixable.length ? h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '🛠 Виправити все безпечне (' + fixable.length + ')', onclick: () => doFix(fixable, 'Виправлено проблем: ' + fixable.length) }) : null
      ])]),
      h('div', { class: 'au-list' }, res.checks.map((c) => h('div', { class: 'au-item is-' + c.sev }, [
        h('span', { class: 'au-ico', text: c.ico }),
        h('div', { class: 'au-body' }, [
          h('strong', { text: c.title }),
          h('small', { text: c.count ? (c.id === 'storage' ? c.details[0] : 'Знайдено: ' + c.count + (c.hint ? ' • ' + c.hint : '') + (c.manualOnly ? ' • змінює оцінки — лише вручну' : '')) : 'Гаразд' }),
          c.count && c.details.length && c.id !== 'storage' ? h('details', { class: 'au-det' }, [h('summary', { text: 'Показати' }), h('ul', {}, c.details.map((d) => h('li', { text: d })).concat(c.count > c.details.length ? [h('li', { text: '… та ще ' + (c.count - c.details.length) })] : []))]) : null
        ]),
        h('span', { class: 'au-badge', text: c.sev === 'ok' ? '✓' : c.level === 'err' ? 'Помилка' : c.level === 'info' ? 'Порада' : 'Увага' }),
        c.count && !c.noFix && (c.fix || c.fixLms || c.fixStore) ? h('button', { type: 'button', class: 'btn btn-small', text: c.fixLabel || 'Виправити', onclick: () => doFix([c], c.fixLabel + ': ' + c.title) }) : null
      ])))
    ]);
  }
  SP.DataAudit = { run: run, apply: apply, buildPanel: buildPanel };
})(window);
