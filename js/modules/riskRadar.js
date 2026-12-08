/**
 * modules/riskRadar.js — [RS8] «Ризик-радар» студентів (раннє попередження неуспішності).
 * Аналізує журнал оцінок (М1 / Лаб / М2 / Підсумок), відвідуваність (журнал Н / ✓ або картку студента)
 * та прострочені призначення LMS без зданих робіт. Для кожного студента рахує індекс ризику 0–100,
 * пояснює причини й пропонує дії: лист студенту, індивідуальний план у Word, звіт .docx.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41, власник проєкту StudyPlanner).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const h = (t, a, k) => SP.DOM.h(t, a, k);
  const toast = (m, e) => SP.DOM && SP.DOM.toast(m, e);

  const disciplines = () => (SP.TeacherView && SP.TeacherView.DISCIPLINES) || [];
  const store = () => { try { return SP.TeacherView.getTeacherStore(SP.appStorage); } catch (e) { return null; } };
  const lmsDb = () => { try { return SP.TeacherLms && SP.TeacherLms.load ? SP.TeacherLms.load() : null; } catch (e) { return null; } };
  const num = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? null : Number(v));
  const ects = (v) => (v >= 90 ? 'A' : v >= 82 ? 'B' : v >= 74 ? 'C' : v >= 64 ? 'D' : v >= 60 ? 'E' : v >= 35 ? 'FX' : 'F');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- Розрахунок ризику ---------- */
  function analyzeStudent(st, data, db, courseId) {
    const today = new Date().toISOString().slice(0, 10);
    const ds = disciplines().filter((d) => !courseId || d.id === courseId);
    const factors = []; let risk = 0;
    // 1. Оцінки
    const finals = []; const weakMods = [];
    ds.forEach((d) => {
      const g = (st.grades || {})[d.id] || {};
      const f = num(g.final);
      if (f !== null) finals.push(f);
      if (f !== null && f < 60) { factors.push({ k: 'grade', sev: 3, text: d.code + ': підсумок ' + f + ' (' + ects(f) + ')' }); risk += f < 35 ? 30 : 22; }
      else if (f !== null && f < 74) { factors.push({ k: 'grade', sev: 1, text: d.code + ': ' + f + ' (' + ects(f) + ') — межа' }); risk += 8; }
      ['m1', 'lab', 'm2'].forEach((m) => { const v = num(g[m]); if (v !== null && v < 60) weakMods.push(d.code + ' ' + ({ m1: 'М1', lab: 'Лаб', m2: 'М2' }[m]) + ' = ' + v); });
    });
    if (weakMods.length) { factors.push({ k: 'mods', sev: 2, text: 'Слабкі модулі: ' + weakMods.slice(0, 3).join(', ') + (weakMods.length > 3 ? '…' : '') }); risk += Math.min(18, weakMods.length * 6); }
    const avg = finals.length ? Math.round(finals.reduce((a, b) => a + b, 0) / finals.length) : null;
    // 2. Відвідуваність
    let att = num(st.attendance);
    try {
      if (SP.AttendanceJournal && data) { const s = SP.AttendanceJournal.studentStats(data, st, courseId || null); if (s && s.total > 0 && s.pct !== null) att = s.pct; }
    } catch (e) { /* лишаємо значення з картки */ }
    if (att !== null && att < 60) { factors.push({ k: 'att', sev: 3, text: 'Відвідуваність ' + att + '%' }); risk += 28; }
    else if (att !== null && att < 80) { factors.push({ k: 'att', sev: 2, text: 'Відвідуваність ' + att + '%' }); risk += 14; }
    else if (att !== null && att < 88) { factors.push({ k: 'att', sev: 1, text: 'Відвідуваність ' + att + '%' }); risk += 5; }
    // 3. Прострочені завдання LMS
    const overdue = [];
    if (db && Array.isArray(db.items)) {
      db.items.forEach((it) => {
        if (it.status !== 'published' || !it.dueDate || it.dueDate >= today) return;
        if (it.kind === 'lecture') return;
        if (courseId && it.courseId !== courseId) return;
        const forMe = (it.students || []).indexOf(st.id) !== -1 || (it.groups || []).indexOf(st.group) !== -1;
        if (!forMe) return;
        const done = (db.submissions || []).some((sb) => sb.itemId === it.id && sb.studentId === st.id);
        if (!done) overdue.push(it);
      });
    }
    if (overdue.length) { factors.push({ k: 'lms', sev: overdue.length > 1 ? 3 : 2, text: 'Не здано: ' + overdue.map((x) => x.title).slice(0, 2).join('; ') + (overdue.length > 2 ? ' +' + (overdue.length - 2) : '') }); risk += Math.min(30, overdue.length * 12); }
    risk = Math.min(100, risk);
    const level = risk >= 50 ? 'high' : risk >= 20 ? 'mid' : 'ok';
    return { st: st, avg: avg, att: att, overdue: overdue, factors: factors, risk: risk, level: level };
  }

  function compute(opts) {
    opts = opts || {};
    const data = store(); const db = lmsDb();
    if (!data || !Array.isArray(data.students)) return [];
    return data.students
      .filter((s) => !opts.group || s.group === opts.group)
      .map((s) => analyzeStudent(s, data, db, opts.courseId || null))
      .sort((a, b) => b.risk - a.risk || String(a.st.name).localeCompare(String(b.st.name), 'uk'));
  }
  function summary(opts) {
    const rows = compute(opts);
    return { total: rows.length, high: rows.filter((r) => r.level === 'high').length, mid: rows.filter((r) => r.level === 'mid').length, ok: rows.filter((r) => r.level === 'ok').length, top: rows.filter((r) => r.level !== 'ok').slice(0, 3) };
  }

  /* ---------- Дії ---------- */
  function planHtml(r, courseTitle) {
    const st = r.st; const d = new Date();
    const plus = (n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toLocaleDateString('uk-UA'); };
    const steps = [];
    r.factors.forEach((f) => {
      if (f.k === 'grade' || f.k === 'mods') steps.push(['Відпрацювати модульні роботи / лабораторні з низьким балом', 'Консультація у кабінеті № 55, перездача', plus(7)]);
      if (f.k === 'att') steps.push(['Відпрацювати пропущені заняття', 'Конспект пропущених тем + усна співбесіда', plus(10)]);
      if (f.k === 'lms') r.overdue.forEach((it) => steps.push(['Здати: ' + it.title, 'Через LMS «Призначення студентам»', plus(5)]));
    });
    if (!steps.length) steps.push(['Підтримувати поточний рівень', 'Самостійна робота за планом', plus(14)]);
    const uniq = []; steps.forEach((s) => { if (!uniq.some((u) => u[0] === s[0])) uniq.push(s); });
    return '<h1 style="text-align:center">Індивідуальний план ліквідації академічної заборгованості</h1>' +
      '<p><b>Студент:</b> ' + esc(st.name) + ', група ' + esc(st.group) + '<br><b>Дисципліна:</b> ' + esc(courseTitle || 'усі дисципліни') + '<br><b>Викладач:</b> Солонинко Н. М., ЦК F3<br><b>Дата складання:</b> ' + d.toLocaleDateString('uk-UA') + '</p>' +
      '<h2>Стан успішності</h2><table><tr><th>Показник</th><th>Значення</th></tr>' +
      '<tr><td>Середній бал</td><td>' + (r.avg === null ? '—' : r.avg + ' (' + ects(r.avg) + ')') + '</td></tr>' +
      '<tr><td>Відвідуваність</td><td>' + (r.att === null ? '—' : r.att + '%') + '</td></tr>' +
      '<tr><td>Індекс ризику</td><td>' + r.risk + ' / 100</td></tr></table>' +
      '<h2>Виявлені проблеми</h2><ul>' + (r.factors.length ? r.factors.map((f) => '<li>' + esc(f.text) + '</li>').join('') : '<li>Суттєвих проблем не виявлено</li>') + '</ul>' +
      '<h2>План дій</h2><table><tr><th>№</th><th>Захід</th><th>Форма</th><th>Термін</th><th>Відмітка</th></tr>' +
      uniq.map((s, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(s[0]) + '</td><td>' + esc(s[1]) + '</td><td>' + s[2] + '</td><td></td></tr>').join('') + '</table>' +
      '<p><br>Викладач ____________ Н. М. Солонинко &nbsp;&nbsp;&nbsp;&nbsp; Студент ____________ ' + esc(st.name.split(' ')[0]) + '</p>';
  }
  function openPlanInWord(r, courseTitle) {
    if (!SP.WordProcessor || !SP.WordProcessor.createDocument) { toast('Word недоступний', true); return; }
    SP.WordProcessor.createDocument('Індивідуальний план — ' + r.st.name, planHtml(r, courseTitle), true);
    if (global.location.hash === '#/docs' && SP.appRoute) SP.appRoute();
    toast('Створено індивідуальний план для «' + r.st.name + '» 📘', false);
  }
  function mailto(r, courseTitle) {
    const subj = 'StudyPlanner: академічна успішність' + (courseTitle ? ' — ' + courseTitle : '');
    const body = 'Доброго дня, ' + r.st.name.split(' ').slice(-1)[0] + '!\n\n' +
      'За даними журналу StudyPlanner є питання, які варто вирішити найближчим часом:\n' +
      r.factors.map((f) => '• ' + f.text).join('\n') + '\n\n' +
      'Запрошую на консультацію в кабінет № 55 (ЦК F3). Разом складемо план відпрацювання.\n\nЗ повагою,\nНаталія Миколаївна Солонинко';
    return 'mailto:' + encodeURIComponent(r.st.email || '') + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
  }
  function reportHtml(rows, courseTitle, group) {
    const lv = { high: 'Високий', mid: 'Середній', ok: 'Низький' };
    return '<h1 style="text-align:center">Звіт «Ризик-радар»: студенти під ризиком неуспішності</h1>' +
      '<p><b>Дисципліна:</b> ' + esc(courseTitle || 'усі') + ' &nbsp; <b>Група:</b> ' + esc(group || 'усі') + ' &nbsp; <b>Дата:</b> ' + new Date().toLocaleDateString('uk-UA') + '</p>' +
      '<table><tr><th>№</th><th>Студент</th><th>Група</th><th>Сер. бал</th><th>Відвід.</th><th>Ризик</th><th>Причини</th></tr>' +
      rows.map((r, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(r.st.name) + '</td><td>' + esc(r.st.group) + '</td><td>' + (r.avg === null ? '—' : r.avg) + '</td><td>' + (r.att === null ? '—' : r.att + '%') + '</td><td>' + lv[r.level] + ' (' + r.risk + ')</td><td>' + esc(r.factors.map((f) => f.text).join('; ') || '—') + '</td></tr>').join('') +
      '</table><p>Високий ризик: ' + rows.filter((r) => r.level === 'high').length + ', середній: ' + rows.filter((r) => r.level === 'mid').length + ', без ризику: ' + rows.filter((r) => r.level === 'ok').length + '.</p>';
  }

  /* ---------- Вікно ---------- */
  const ui = { courseId: '', group: '', onlyRisk: false };
  function open(opts) {
    if (!SP.TeacherLms || !SP.TeacherLms.modal) return;
    opts = opts || {};
    if (opts.courseId !== undefined) ui.courseId = opts.courseId;
    const data = store();
    const groups = data ? Array.from(new Set(data.students.map((s) => s.group))).sort() : [];
    const host = h('div', { class: 'rr-wrap' });
    const courseTitle = () => { const d = disciplines().find((x) => x.id === ui.courseId); return d ? d.title : ''; };
    const paint = () => {
      host.textContent = '';
      const rows = compute({ courseId: ui.courseId, group: ui.group });
      const shown = ui.onlyRisk ? rows.filter((r) => r.level !== 'ok') : rows;
      const cnt = (l) => rows.filter((r) => r.level === l).length;
      const sel = (val, list, on) => { const s = h('select', { class: 'rr-sel' }, list.map((o) => h('option', { value: o[0], text: o[1], selected: o[0] === val }))); s.addEventListener('change', () => { on(s.value); paint(); }); return s; };
      host.appendChild(h('div', { class: 'rr-kpis' }, [
        h('div', { class: 'rr-kpi is-high' }, [h('b', { text: String(cnt('high')) }), h('span', { text: 'високий ризик' })]),
        h('div', { class: 'rr-kpi is-mid' }, [h('b', { text: String(cnt('mid')) }), h('span', { text: 'середній' })]),
        h('div', { class: 'rr-kpi is-ok' }, [h('b', { text: String(cnt('ok')) }), h('span', { text: 'без ризику' })]),
        h('div', { class: 'rr-kpi' }, [h('b', { text: rows.length ? Math.round(rows.reduce((a, r) => a + (r.avg || 0), 0) / rows.length) : '—' }), h('span', { text: 'середній бал' })])
      ]));
      const only = h('input', { type: 'checkbox', checked: ui.onlyRisk }); only.addEventListener('change', () => { ui.onlyRisk = only.checked; paint(); });
      host.appendChild(h('div', { class: 'rr-filters' }, [
        sel(ui.courseId, [['', 'Усі дисципліни']].concat(disciplines().map((d) => [d.id, d.icon + ' ' + d.code + ' — ' + d.title])), (v) => { ui.courseId = v; }),
        sel(ui.group, [['', 'Усі групи']].concat(groups.map((g) => [g, 'Група ' + g])), (v) => { ui.group = v; }),
        h('label', { class: 'rr-only' }, [only, h('span', { text: 'Лише під ризиком' })])
      ]));
      if (!shown.length) { host.appendChild(h('p', { class: 'rr-empty', text: ui.onlyRisk ? '🎉 Студентів під ризиком немає — чудова робота!' : 'Немає студентів за цим фільтром' })); return; }
      host.appendChild(h('div', { class: 'rr-list' }, shown.map((r) => h('div', { class: 'rr-row is-' + r.level }, [
        h('div', { class: 'rr-gauge', style: '--p:' + r.risk, title: 'Індекс ризику ' + r.risk + ' / 100' }, [h('span', { text: String(r.risk) })]),
        h('div', { class: 'rr-main' }, [
          h('div', { class: 'rr-name' }, [h('strong', { text: r.st.name }), h('small', { text: 'Група ' + r.st.group + ' • бал ' + (r.avg === null ? '—' : r.avg + ' ' + ects(r.avg)) + ' • відвідуваність ' + (r.att === null ? '—' : r.att + '%') })]),
          h('div', { class: 'rr-factors' }, r.factors.length ? r.factors.map((f) => h('span', { class: 'rr-f sev-' + f.sev, text: f.text })) : [h('span', { class: 'rr-f sev-0', text: '✓ Усе гаразд' })])
        ]),
        h('div', { class: 'rr-acts' }, [
          h('a', { class: 'btn btn-small', href: mailto(r, courseTitle()), title: 'Лист студенту з переліком проблем', text: '✉️ Лист' }),
          h('button', { type: 'button', class: 'btn btn-small', title: 'Індивідуальний план у Word', text: '📄 План', onclick: () => { closeFn(); openPlanInWord(r, courseTitle()); } }),
          h('button', { type: 'button', class: 'btn btn-small', title: 'Відкрити журнал оцінок', text: '📊', onclick: () => { closeFn(); if (SP.TeacherView) SP.TeacherView.openTab('gradebook'); } })
        ])
      ]))));
    };
    paint();
    const closeFn = SP.TeacherLms.modal('🎯 Ризик-радар студентів', [
      h('p', { class: 'rr-lead', text: 'Індекс ризику 0–100 рахується з підсумкових балів, слабких модулів, відвідуваності та прострочених завдань LMS. Дані оновлюються з журналу автоматично.' }),
      host
    ], [
      { label: '⬇️ Звіт .docx', keepOpen: true, onClick: () => { const rows = compute({ courseId: ui.courseId, group: ui.group }); if (!SP.DocxExport) return; const r = SP.DocxExport.download({ title: 'Ризик-радар ' + new Date().toISOString().slice(0, 10), html: reportHtml(rows, courseTitle(), ui.group), settings: { landscape: true, fontSizePt: 12, lineHeight: 1.15 } }); toast('Звіт збережено: ' + r.name + ' 💾', false); } },
      { label: '📘 Звіт у Word', onClick: () => { const rows = compute({ courseId: ui.courseId, group: ui.group }); if (SP.WordProcessor) { SP.WordProcessor.createDocument('Ризик-радар ' + new Date().toLocaleDateString('uk-UA'), reportHtml(rows, courseTitle(), ui.group), true); if (global.location.hash === '#/docs' && SP.appRoute) SP.appRoute(); } } },
      { label: 'Закрити', primary: true }
    ], { wide: true });
  }

  SP.RiskRadar = { compute: compute, summary: summary, analyzeStudent: analyzeStudent, open: open, planHtml: planHtml, ects: ects };
})(window);
