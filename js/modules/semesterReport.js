/**
 * modules/semesterReport.js — [Teacher] Звіт про результати навчання за семестр одним кліком.
 * Створює документ StudyPlanner Word (і за бажанням — .docx): загальні показники, графіки (PNG — переносяться в .docx),
 * успішність по групах і дисциплінах, розподіл ECTS, рейтинг, відвідуваність, зона ризику, завдання LMS,
 * автоматичні висновки й рекомендації, підпис.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const E = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const ects = (v) => (v === null || v === undefined || v === '' ? '—' : v >= 90 ? 'A' : v >= 82 ? 'B' : v >= 74 ? 'C' : v >= 64 ? 'D' : v >= 60 ? 'E' : 'FX');
  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
  const f1 = (v) => (v === null || v === undefined ? '—' : (Math.round(v * 10) / 10).toFixed(1));
  const TD = 'border:1px solid #000;padding:3px 6px;';
  const table = (head, rows, widths) => '<table style="border-collapse:collapse;width:100%;margin:6px 0 10px;font-size:11pt;"><thead><tr>' +
    head.map((x, i) => '<th style="' + TD + 'background:#dbe5f1;' + (widths && widths[i] ? 'width:' + widths[i] + ';' : '') + '">' + E(x) + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map((r) => '<tr>' + r.map((c) => (c && typeof c === 'object' ? '<td style="' + TD + (c.bg ? 'background:' + c.bg + ';' : '') + (c.center ? 'text-align:center;' : '') + (c.b ? 'font-weight:bold;' : '') + '">' + E(c.v) + '</td>' : '<td style="' + TD + '">' + E(c) + '</td>')).join('') + '</tr>').join('') + '</tbody></table>';
  const toneBg = (v) => (v === null || v === undefined ? '' : v >= 82 ? '#dcfce7' : v >= 60 ? '#fef9c3' : '#fee2e2');

  /** Стовпчикова діаграма → PNG data URL */
  function barChart(title, labels, values, opts) {
    const o = opts || {};
    const W = 900, H = 380, padL = 56, padB = 70, padT = 54, padR = 20;
    const c = doc.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#1f3864'; g.font = 'bold 22px Segoe UI, Arial'; g.fillText(title, padL, 32);
    const max = o.max || Math.max(1, ...values.map((v) => v || 0)) * 1.15;
    const plotH = H - padT - padB; const plotW = W - padL - padR;
    g.strokeStyle = '#e2e8f0'; g.fillStyle = '#64748b'; g.font = '14px Segoe UI, Arial'; g.lineWidth = 1;
    for (let i = 0; i <= 5; i++) { const y = padT + plotH - plotH * i / 5; g.beginPath(); g.moveTo(padL, y); g.lineTo(W - padR, y); g.stroke(); g.fillText(String(Math.round(max * i / 5)), 12, y + 5); }
    const bw = plotW / labels.length;
    labels.forEach((lb, i) => {
      const v = values[i] || 0; const bh = plotH * v / max; const x = padL + i * bw + bw * 0.18; const w = bw * 0.64; const y = padT + plotH - bh;
      const col = o.colors ? o.colors[i % o.colors.length] : (v >= 82 ? '#16a34a' : v >= 74 ? '#65a30d' : v >= 60 ? '#f59e0b' : '#dc2626');
      g.fillStyle = col; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, bh, [8, 8, 0, 0]); else g.rect(x, y, w, bh); g.fill();
      g.fillStyle = '#0f172a'; g.font = 'bold 16px Segoe UI, Arial'; g.textAlign = 'center'; g.fillText(o.fmt ? o.fmt(v) : String(Math.round(v * 10) / 10), x + w / 2, y - 8);
      g.fillStyle = '#334155'; g.font = '14px Segoe UI, Arial';
      String(lb).split('\n').forEach((line, li) => g.fillText(line.length > 18 ? line.slice(0, 17) + '…' : line, x + w / 2, padT + plotH + 22 + li * 17));
      g.textAlign = 'left';
    });
    if (o.ref) { const y = padT + plotH - plotH * o.ref.v / max; g.strokeStyle = '#1e3a8a'; g.setLineDash([8, 6]); g.lineWidth = 2; g.beginPath(); g.moveTo(padL, y); g.lineTo(W - padR, y); g.stroke(); g.setLineDash([]); g.fillStyle = '#1e3a8a'; g.font = 'bold 13px Segoe UI'; g.fillText(o.ref.label, W - padR - g.measureText(o.ref.label).width - 4, y - 6); }
    return c.toDataURL('image/png');
  }

  function build(storage) {
    const td = SP.TeacherView.getTeacherStore(storage);
    const courses = SP.TeacherView.DISCIPLINES || [];
    const studs = (td.students || []).slice();
    const groups = Array.from(new Set(studs.map((s) => s.group))).sort();
    const fin = (s, cid) => { const g = s.grades && s.grades[cid]; return g && g.final !== null && g.final !== undefined && g.final !== '' ? Number(g.final) : null; };
    const stAvg = (s) => avg(courses.map((c) => fin(s, c.id)).filter((v) => v !== null));
    const all = []; studs.forEach((s) => courses.forEach((c) => { const v = fin(s, c.id); if (v !== null) all.push(v); }));
    const overall = avg(all); const quality = all.length ? Math.round(all.filter((v) => v >= 74).length / all.length * 100) : 0; const success = all.length ? Math.round(all.filter((v) => v >= 60).length / all.length * 100) : 0;
    const attAvg = avg(studs.map((s) => Number(s.attendance)).filter((v) => isFinite(v)));
    const now = new Date(); const ay = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1; const sem = now.getMonth() >= 8 || now.getMonth() === 0 ? 'I' : 'II';
    const prof = td.teacherProfile || {};
    // LMS
    let lms = { items: [], subs: [] }; try { const db = SP.TeacherLms.load(); lms = { items: db.items.filter((x) => x.status === 'published'), subs: db.submissions }; } catch (e) {}
    const courseRows = courses.map((c) => { const v = studs.map((s) => fin(s, c.id)).filter((x) => x !== null); const a = avg(v); return { c: c, a: a, q: v.length ? Math.round(v.filter((x) => x >= 74).length / v.length * 100) : 0, n: v.length, fx: v.filter((x) => x < 60).length }; });
    const ectsCnt = { A: 0, B: 0, C: 0, D: 0, E: 0, FX: 0 }; all.forEach((v) => { ectsCnt[ects(v)]++; });
    const ranked = studs.map((s) => ({ s: s, a: stAvg(s) })).filter((x) => x.a !== null).sort((a, b) => b.a - a.a);
    const risk = studs.map((s) => {
      const reasons = []; courses.forEach((c) => { const v = fin(s, c.id); if (v !== null && v < 60) reasons.push(c.code + ': ' + v + ' (FX)'); });
      if (Number(s.attendance) < 75) reasons.push('відвідуваність ' + s.attendance + '%');
      return { s: s, reasons: reasons };
    }).filter((x) => x.reasons.length);
    let journal = null; if (SP.AttendanceJournal) { const j = SP.AttendanceJournal.journal(td); if (j.lessons.length) journal = j; }

    // графіки
    const ch1 = barChart('Середній бал з дисциплін', courseRows.map((r) => r.c.code), courseRows.map((r) => r.a || 0), { max: 100, ref: { v: 74, label: 'межа якості (74)' } });
    const ch2 = barChart('Розподіл оцінок ECTS', Object.keys(ectsCnt), Object.keys(ectsCnt).map((k) => ectsCnt[k]), { colors: ['#15803d', '#22c55e', '#84cc16', '#eab308', '#f59e0b', '#dc2626'], fmt: (v) => String(v) });
    const grpAvg = groups.map((g) => avg(studs.filter((s) => s.group === g).map(stAvg).filter((v) => v !== null)) || 0);
    const ch3 = barChart('Середній бал по групах', groups, grpAvg, { max: 100, ref: overall !== null ? { v: overall, label: 'середнє ЦК ' + f1(overall) } : null });

    // висновки
    const best = courseRows.filter((r) => r.a !== null).sort((a, b) => b.a - a.a)[0];
    const worst = courseRows.filter((r) => r.a !== null).sort((a, b) => a.a - b.a)[0];
    const bestGroup = groups.map((g, i) => ({ g: g, a: grpAvg[i] })).sort((a, b) => b.a - a.a)[0];
    const conclusions = [
      'Загальна успішність становить ' + success + '%, якість знань — ' + quality + '% при середньому балі ' + f1(overall) + '.',
      best ? 'Найвищі результати — з дисципліни «' + best.c.title + '» (середній бал ' + f1(best.a) + ', якість ' + best.q + '%).' : '',
      worst && worst !== best ? 'Найбільше уваги потребує «' + worst.c.title + '» (середній бал ' + f1(worst.a) + (worst.fx ? ', незадовільних оцінок: ' + worst.fx : '') + ').' : '',
      bestGroup ? 'Найкращий середній бал має група ' + bestGroup.g + ' (' + f1(bestGroup.a) + ').' : '',
      attAvg !== null ? 'Середня відвідуваність — ' + Math.round(attAvg) + '%' + (attAvg < 85 ? '; рекомендовано посилити контроль відвідування.' : '.') : '',
      risk.length ? 'У зоні ризику ' + risk.length + ' студ.: рекомендовано індивідуальні консультації в каб. № 55 та повторне складання до кінця сесії.' : 'Студентів у зоні ризику немає.'
    ].filter(Boolean);

    const html =
      '<p style="text-align:center;font-size:12pt;color:#1e3a8a">ЦИКЛОВА КОМІСІЯ «КОМП’ЮТЕРНІ НАУКИ» (F3)</p>' +
      '<h1 style="text-align:center">Звіт про результати навчання</h1>' +
      '<p style="text-align:center;font-size:13pt">' + sem + ' семестр ' + ay + '/' + (ay + 1) + ' н. р. • станом на ' + now.toLocaleDateString('uk-UA') + '</p>' +
      '<p style="text-align:center">Викладач: <b>' + E(prof.fullName || 'Солонинко Наталія Миколаївна') + '</b>' + (prof.badgeRole ? ' • ' + E(String(prof.badgeRole).toLowerCase()) : '') + '</p>' +
      '<h2>1. Загальні показники</h2>' +
      table(['Показник', 'Значення'], [
        ['Кількість студентів', { v: studs.length, center: true }], ['Групи', { v: groups.join(', '), center: true }], ['Дисципліни', { v: courses.length, center: true }],
        ['Середній бал', { v: f1(overall), center: true, b: true, bg: toneBg(overall) }], ['Успішність (≥ 60)', { v: success + '%', center: true, b: true }], ['Якість знань (≥ 74)', { v: quality + '%', center: true, b: true }],
        ['Середня відвідуваність', { v: attAvg === null ? '—' : Math.round(attAvg) + '%', center: true }], ['Опубліковано завдань LMS', { v: lms.items.length, center: true }], ['Студентів у зоні ризику', { v: risk.length, center: true, bg: risk.length ? '#fee2e2' : '#dcfce7' }]
      ], ['65%', '35%']) +
      '<p style="text-align:center"><img src="' + ch1 + '" width="620" height="262" alt="Середній бал з дисциплін"></p>' +
      '<h2>2. Успішність за дисциплінами</h2>' +
      table(['Дисципліна', 'Код', 'Оцінок', 'Середній бал', 'Якість, %', 'FX'], courseRows.map((r) => [r.c.title, { v: r.c.code, center: true }, { v: r.n, center: true }, { v: f1(r.a), center: true, b: true, bg: toneBg(r.a) }, { v: r.q, center: true }, { v: r.fx, center: true, bg: r.fx ? '#fee2e2' : '' }])) +
      '<h2>3. Успішність по групах</h2>' +
      table(['Група', 'Студентів'].concat(courses.map((c) => c.code)).concat(['Середній']), groups.map((g, gi) => [{ v: g, b: true }, { v: studs.filter((s) => s.group === g).length, center: true }]
        .concat(courses.map((c) => { const a = avg(studs.filter((s) => s.group === g).map((s) => fin(s, c.id)).filter((v) => v !== null)); return { v: f1(a), center: true, bg: toneBg(a) }; }))
        .concat([{ v: f1(grpAvg[gi]), center: true, b: true }]))) +
      '<p style="text-align:center"><img src="' + ch3 + '" width="620" height="262" alt="Середній бал по групах"></p>' +
      '<h2>4. Розподіл оцінок за шкалою ECTS</h2>' +
      table(['A (90–100)', 'B (82–89)', 'C (74–81)', 'D (64–73)', 'E (60–63)', 'FX (< 60)'], [Object.keys(ectsCnt).map((k) => ({ v: ectsCnt[k] + ' (' + (all.length ? Math.round(ectsCnt[k] / all.length * 100) : 0) + '%)', center: true }))]) +
      '<p style="text-align:center"><img src="' + ch2 + '" width="620" height="262" alt="Розподіл ECTS"></p>' +
      '<h2>5. Рейтинг студентів</h2>' +
      table(['№', 'ПІБ студента', 'Група', 'Середній бал', 'ECTS', 'Відвідуваність'], ranked.map((x, i) => [{ v: i + 1, center: true, b: i < 3 }, (i < 3 ? ['🥇 ', '🥈 ', '🥉 '][i] : '') + x.s.name, { v: x.s.group, center: true }, { v: f1(x.a), center: true, b: true, bg: toneBg(x.a) }, { v: ects(Math.round(x.a)), center: true }, { v: x.s.attendance + '%', center: true, bg: x.s.attendance < 75 ? '#fee2e2' : '' }])) +
      '<h2>6. Відвідуваність</h2>' +
      table(['Група', 'Середня відвідуваність', 'Студентів < 75%'], groups.map((g) => { const gs = studs.filter((s) => s.group === g); const a = avg(gs.map((s) => Number(s.attendance))); return [{ v: g, b: true }, { v: Math.round(a) + '%', center: true, bg: a >= 90 ? '#dcfce7' : a >= 75 ? '#fef9c3' : '#fee2e2' }, { v: gs.filter((s) => s.attendance < 75).length, center: true }]; })) +
      (journal ? '<p>За журналом відвідуваності проведено занять: <b>' + journal.lessons.length + '</b>; пропусків «Н»: <b>' + Object.keys(journal.marks).reduce((a, k) => a + Object.values(journal.marks[k]).filter((m) => m === 'A').length, 0) + '</b>.</p>' : '<p>Журнал відвідуваності по датах ще не заповнювався — використано загальні показники відвідуваності.</p>') +
      '<h2>7. Зона ризику</h2>' +
      (risk.length ? table(['ПІБ студента', 'Група', 'Причини'], risk.map((r) => [r.s.name, { v: r.s.group, center: true }, r.reasons.join('; ')])) : '<p>Студентів із незадовільними оцінками або низькою відвідуваністю немає. ✅</p>') +
      '<h2>8. Навчальні завдання (LMS)</h2>' +
      (lms.items.length ? table(['Тип', 'Назва', 'Групи', 'Здали', 'Середній бал'], lms.items.map((it) => {
        const targets = studs.filter((s) => (it.students || []).indexOf(s.id) !== -1 || (it.groups || []).indexOf(s.group) !== -1);
        const subs = lms.subs.filter((x) => x.itemId === it.id); const done = targets.filter((s) => subs.some((x) => x.studentId === s.id)).length;
        const sc = subs.map((x) => (x.grade !== undefined && x.grade !== null ? Number(x.grade) : x.autoScore)).filter((v) => v !== null && v !== undefined && isFinite(v));
        return [(SP.TeacherLms.KINDS[it.kind] || {}).name || it.kind, it.title, { v: (it.groups || []).join(', '), center: true }, { v: done + ' / ' + targets.length, center: true }, { v: sc.length ? f1(avg(sc)) : '—', center: true }];
      })) : '<p>Опублікованих завдань немає.</p>') +
      '<h2>9. Висновки та рекомендації</h2>' +
      '<ol>' + conclusions.map((t) => '<li>' + E(t) + '</li>').join('') + '</ol>' +
      '<p><br></p><p>Голова циклової комісії «Комп’ютерні науки» _______________ ' + E(prof.fullName ? prof.fullName.split(' ').slice(1).map((w) => w[0] + '.').join(' ') + ' ' + prof.fullName.split(' ')[0] : 'Н. М. Солонинко') + '</p>' +
      '<p style="font-size:10pt;color:#64748b">Звіт сформовано автоматично в StudyPlanner v7.4.2 (build 754) RS8 на основі журналу оцінок, журналу відвідуваності та LMS.</p>';
    return { title: 'Звіт за ' + sem + ' семестр ' + ay + '-' + (ay + 1) + ' (ЦК F3)', html: html, stats: { students: studs.length, overall: overall, quality: quality, success: success, risk: risk.length } };
  }

  function generate(storage, opts) {
    const r = build(storage || SP.appStorage);
    if (opts && opts.docx && SP.DocxExport) {
      const res = SP.DocxExport.download({ title: r.title, html: r.html, settings: { font: 'Times New Roman', fontSizePt: 12, lineHeight: 1.15, marginTop: 20, marginRight: 15, marginBottom: 20, marginLeft: 25, pageNumbers: true, footerText: 'ЦК «Комп’ютерні науки» (F3) • StudyPlanner' } });
      SP.DOM.toast('Звіт за семестр збережено у Word (.docx): ' + res.name + ' 📘', false);
      return r;
    }
    SP.WordProcessor.createDocument(r.title, r.html, true);
    SP.DOM.toast('Звіт за семестр створено у Word: ' + r.stats.students + ' студ., якість ' + r.stats.quality + '% 📊', false);
    return r;
  }
  function openDialog(storage) {
    const h = SP.DOM.h;
    const r = build(storage || SP.appStorage);
    SP.TeacherLms.modal('📊 Звіт за семестр', [
      h('p', { text: 'Буде сформовано документ з 9 розділів: загальні показники, графіки, успішність за дисциплінами й групами, ECTS, рейтинг, відвідуваність, зона ризику, завдання LMS, висновки та рекомендації.' }),
      h('div', { class: 'srp-kpis' }, [
        h('div', {}, [h('b', { text: String(r.stats.students) }), h('small', { text: 'студентів' })]),
        h('div', {}, [h('b', { text: r.stats.overall === null ? '—' : (Math.round(r.stats.overall * 10) / 10).toFixed(1) }), h('small', { text: 'середній бал' })]),
        h('div', {}, [h('b', { text: r.stats.quality + '%' }), h('small', { text: 'якість знань' })]),
        h('div', {}, [h('b', { text: r.stats.success + '%' }), h('small', { text: 'успішність' })]),
        h('div', {}, [h('b', { text: String(r.stats.risk) }), h('small', { text: 'у зоні ризику' })])
      ])
    ], [
      { label: 'Скасувати' },
      { label: '📘 Завантажити .docx', onClick: () => { generate(storage, { docx: true }); return true; } },
      { label: '📝 Відкрити у Word', primary: true, onClick: () => { generate(storage); return true; } }
    ]);
  }
  SP.SemesterReport = { build: build, generate: generate, openDialog: openDialog, barChart: barChart };
})(window);
