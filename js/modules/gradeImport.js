/**
 * modules/gradeImport.js — [Teacher] Імпорт студентів і оцінок з Excel (.xlsx) / CSV у журнал оцінок.
 * Автоматично знаходить рядок заголовків і зіставляє стовпці (ПІБ, Група, Email, М1, Лаб, М2, Підсумок, окремі графи),
 * шукає студентів за ПІБ (зокрема «Ім’я Прізвище»), показує перегляд змін, за бажанням додає нових студентів.
 * Усе застосовується одним кроком з історією змін і кнопкою «Скасувати».
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const norm = (t) => String(t == null ? '' : t).toLowerCase().replace(/[’'`ʼ]/g, '').replace(/\s+/g, ' ').trim();
  const FIELDS = [
    ['name', 'ПІБ студента', /^(пiб|піб|пib|студент|прізвище|прiзвище|фіо|фио|name|student)/],
    ['group', 'Група', /^(група|гр\.?|group)$/],
    ['email', 'Email', /(email|e-mail|пошта)/],
    ['m1', 'Модуль 1', /^(м1|m1|модуль 1|модуль1|кр1|мк1)$/],
    ['lab', 'Лабораторні', /^(лаб|лаб\.|лабораторні|лабораторна|lab)/],
    ['m2', 'Модуль 2', /^(м2|m2|модуль 2|модуль2|кр2|мк2)$/],
    ['final', 'Підсумок', /^(підсумок|підсумкова|бал|разом|сума|final|total|оцінка)$/]
  ];

  function detectHeader(rows) {
    for (let i = 0; i < Math.min(rows.length, 15); i++) {
      const r = rows[i] || [];
      if (r.some((c) => FIELDS[0][2].test(norm(c)))) return i;
    }
    return 0;
  }
  function autoMap(head, extraCols) {
    const map = {};
    head.forEach((h0, ci) => {
      const t = norm(h0);
      if (!t) return;
      FIELDS.forEach((f) => { if (map[f[0]] === undefined && f[2].test(t)) map[f[0]] = ci; });
      (extraCols || []).forEach((c) => { if (map['col:' + c.id] === undefined && norm(c.title) === t) map['col:' + c.id] = ci; });
    });
    return map;
  }
  function findStudent(students, name) {
    const t = norm(name); if (t.length < 3) return null;
    const parts = t.split(' ');
    return students.find((s) => norm(s.name) === t) ||
      students.find((s) => { const n = norm(s.name).split(' '); return n.length > 1 && parts.length > 1 && ((n[0] === parts[0] && n[1] === parts[1]) || (n[0] === parts[1] && n[1] === parts[0])); }) || null;
  }
  const toScore = (v, max) => {
    if (v === null || v === undefined || v === '') return undefined;
    const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'));
    if (!isFinite(n)) return undefined;
    return Math.max(0, Math.min(max || 100, Math.round(n)));
  };

  function open(data, course, onSaved) {
    const h = SP.DOM.h;
    const inp = h('input', { type: 'file', accept: '.xlsx,.csv,.txt', style: 'display:none' });
    doc.body.appendChild(inp);
    inp.addEventListener('change', async () => {
      const f = inp.files && inp.files[0]; inp.remove();
      if (!f) return;
      let sheets;
      try { sheets = await SP.XlsxExport.readFile(f); } catch (e) { SP.DOM.toast('Не вдалося прочитати файл: ' + e.message, true); return; }
      sheets = sheets.filter((s) => s.rows.some((r) => r && r.length));
      if (!sheets.length) { SP.DOM.toast('Файл порожній', true); return; }
      showDialog(data, course, f.name, sheets, onSaved);
    });
    inp.click();
  }

  function showDialog(data, course, fileName, sheets, onSaved) {
    const h = SP.DOM.h;
    const GC = SP.TeacherLms && SP.TeacherLms.gradeCols;
    const extraCols = GC ? GC.get(data, course.id).filter((c) => /^score/.test(c.kind)) : [];
    const groups = Array.from(new Set((data.students || []).map((s) => s.group)));
    // за замовчуванням — аркуш із назвою дисципліни, інакше перший
    let si = Math.max(0, sheets.findIndex((s) => norm(s.name) === norm(course.code) || norm(s.name) === norm(course.title)));
    const st = { addNew: true, defGroup: groups[0] || 'К-41', map: {}, headerRow: 0 };
    const body = h('div', { class: 'gi-body' });
    const allFields = FIELDS.map((f) => [f[0], f[1]]).concat(extraCols.map((c) => ['col:' + c.id, '📑 ' + c.title]));
    let plan = null;
    const buildPlan = () => {
      const rows = sheets[si].rows; const head = rows[st.headerRow] || [];
      const items = [];
      for (let r = st.headerRow + 1; r < rows.length; r++) {
        const row = rows[r] || [];
        const name = st.map.name !== undefined ? String(row[st.map.name] == null ? '' : row[st.map.name]).trim() : '';
        if (!name || name.length < 3 || /^(середн|якість|разом|всього|усього)/i.test(name)) continue;
        const stu = findStudent(data.students || [], name);
        const vals = {};
        ['m1', 'lab', 'm2', 'final'].forEach((k) => { if (st.map[k] !== undefined) { const v = toScore(row[st.map[k]], 100); if (v !== undefined) vals[k] = v; } });
        extraCols.forEach((c) => { const k = 'col:' + c.id; if (st.map[k] !== undefined) { const v = toScore(row[st.map[k]], (GC.KINDS[c.kind] || {}).max || 100); if (v !== undefined) vals[k] = v; } });
        const group = st.map.group !== undefined && row[st.map.group] ? String(row[st.map.group]).trim() : (stu ? stu.group : st.defGroup);
        const email = st.map.email !== undefined && row[st.map.email] ? String(row[st.map.email]).trim() : '';
        const changes = Object.keys(vals).filter((k) => { if (!stu) return true; const g = (stu.grades && stu.grades[course.id]) || {}; const cur = k.indexOf('col:') === 0 ? (g.extra ? g.extra[k.slice(4)] : undefined) : g[k]; return cur !== vals[k]; });
        items.push({ name: name, stu: stu, group: group, email: email, vals: vals, changes: changes, status: stu ? (changes.length ? 'update' : 'same') : (st.addNew ? 'new' : 'skip') });
      }
      return { head: head, items: items };
    };
    const paint = () => {
      body.textContent = '';
      const rows = sheets[si].rows;
      if (!Object.keys(st.map).length) { st.headerRow = detectHeader(rows); st.map = autoMap(rows[st.headerRow] || [], extraCols); }
      plan = buildPlan();
      const head = plan.head;
      const colOpts = [['', '— не імпортувати —']].concat(head.map((hh, i) => [String(i), (hh == null || hh === '' ? 'Стовпець ' + (i + 1) : String(hh))]));
      const mapSel = (key) => {
        const se = h('select', {}, colOpts.map((o) => h('option', { value: o[0], text: o[1], selected: st.map[key] !== undefined ? String(st.map[key]) === o[0] : o[0] === '' })));
        se.addEventListener('change', () => { if (se.value === '') delete st.map[key]; else st.map[key] = Number(se.value); paint(); });
        return se;
      };
      const cnt = { update: 0, new: 0, same: 0, skip: 0 }; let gradesN = 0;
      plan.items.forEach((it) => { cnt[it.status]++; if (it.status === 'update' || it.status === 'new') gradesN += it.changes.length; });
      body.appendChild(h('div', { class: 'gi-top' }, [
        sheets.length > 1 ? h('label', { class: 'lms-field' }, [h('span', { text: 'Аркуш' }), (() => { const se = h('select', {}, sheets.map((s, i) => h('option', { value: String(i), text: s.name + ' (' + s.rows.length + ' рядків)', selected: i === si }))); se.addEventListener('change', () => { si = Number(se.value); st.map = {}; paint(); }); return se; })()]) : null,
        h('label', { class: 'lms-field' }, [h('span', { text: 'Рядок заголовків' }), (() => { const se = h('select', {}, rows.slice(0, 15).map((r, i) => h('option', { value: String(i), text: (i + 1) + ': ' + (r || []).filter((x) => x !== null && x !== undefined && x !== '').slice(0, 4).join(' | ').slice(0, 60), selected: i === st.headerRow }))); se.addEventListener('change', () => { st.headerRow = Number(se.value); st.map = autoMap(rows[st.headerRow] || [], extraCols); paint(); }); return se; })()])
      ]));
      body.appendChild(h('div', { class: 'gi-lbl', text: 'Відповідність стовпців (визначено автоматично — можна змінити)' }));
      body.appendChild(h('div', { class: 'gi-map' }, allFields.map((f) => h('label', { class: 'gi-map-row' + (st.map[f[0]] !== undefined ? ' is-set' : '') }, [h('span', { text: f[1] + (f[0] === 'name' ? ' *' : '') }), mapSel(f[0])]))));
      body.appendChild(h('div', { class: 'gi-opts' }, [
        h('label', { class: 'gc-chk' }, [(() => { const c = h('input', { type: 'checkbox', checked: st.addNew }); c.addEventListener('change', () => { st.addNew = c.checked; paint(); }); return c; })(), h('span', { text: 'Додавати нових студентів, яких немає в журналі' })]),
        st.map.group === undefined ? h('label', { class: 'gi-defgrp' }, [h('span', { text: 'Група для нових:' }), (() => { const se = h('select', {}, groups.concat(groups.indexOf('К-41') === -1 ? ['К-41'] : []).map((g) => h('option', { value: g, text: g, selected: g === st.defGroup }))); se.addEventListener('change', () => { st.defGroup = se.value; paint(); }); return se; })()]) : null
      ]));
      if (st.map.name === undefined) { body.appendChild(h('p', { class: 'gi-warn', text: '⚠️ Оберіть стовпець з ПІБ студентів.' })); return; }
      body.appendChild(h('div', { class: 'gi-sum' }, [
        h('span', { class: 'gi-pill is-upd', text: '✏️ Оновити: ' + cnt.update }), h('span', { class: 'gi-pill is-new', text: '＋ Нових: ' + cnt.new }),
        h('span', { class: 'gi-pill', text: '＝ Без змін: ' + cnt.same }), cnt.skip ? h('span', { class: 'gi-pill is-skip', text: '⏭ Пропустити: ' + cnt.skip }) : null,
        h('span', { class: 'gi-pill is-total', text: 'Оцінок до запису: ' + gradesN })
      ]));
      const fieldKeys = ['m1', 'lab', 'm2', 'final'].concat(extraCols.map((c) => 'col:' + c.id)).filter((k) => st.map[k] !== undefined);
      const label = (k) => (allFields.find((f) => f[0] === k) || [k, k])[1].replace('📑 ', '');
      body.appendChild(h('div', { class: 'gi-preview' }, [h('table', {}, [
        h('thead', {}, [h('tr', {}, [h('th', { text: 'Стан' }), h('th', { text: 'ПІБ' }), h('th', { text: 'Група' })].concat(fieldKeys.map((k) => h('th', { text: label(k) }))))]),
        h('tbody', {}, plan.items.slice(0, 60).map((it) => h('tr', { class: 'gi-' + it.status }, [
          h('td', { text: ({ update: '✏️', new: '＋', same: '＝', skip: '⏭' })[it.status] }),
          h('td', { text: it.stu ? it.stu.name : it.name }), h('td', { text: it.group })
        ].concat(fieldKeys.map((k) => { const v = it.vals[k]; const chg = it.changes.indexOf(k) !== -1; return h('td', { class: chg ? 'is-chg' : '', text: v === undefined ? '' : String(v) }); })))))
      ])]));
    };
    paint();
    SP.TeacherLms.modal('📥 Імпорт з «' + fileName + '» → ' + course.title, [body], [
      { label: 'Скасувати' },
      { label: '📥 Імпортувати', primary: true, onClick: () => {
        if (!plan || st.map.name === undefined) { SP.DOM.toast('Оберіть стовпець з ПІБ', true); return false; }
        const added = []; const changes = [];
        const courses = (SP.TeacherView && SP.TeacherView.DISCIPLINES) || [];
        plan.items.forEach((it) => {
          let stu = it.stu;
          if (!stu) {
            if (it.status !== 'new') return;
            stu = { id: SP.newId('st-imp-'), name: it.name.replace(/\s+/g, ' '), group: it.group || st.defGroup, email: it.email, attendance: 100, grades: {} };
            courses.forEach((c) => { stu.grades[c.id] = { m1: null, lab: null, m2: null, final: null, note: '' }; });
            data.students.push(stu); added.push(stu);
          } else if (it.email && !stu.email) stu.email = it.email;
          it.changes.forEach((k) => changes.push({ st: stu, field: k, value: it.vals[k] }));
        });
        const res = changes.length ? SP.TeacherLms.applyGrades(data, course, changes, 'Імпорт з ' + fileName) : { count: 0, undo: () => {} };
        const msg = 'Імпортовано: ' + res.count + ' оцінок' + (added.length ? ', нових студентів: ' + added.length : '') + ' ✅';
        onSaved(msg);
        if (SP.TeacherLms.undoSnack) SP.TeacherLms.undoSnack(msg, () => { res.undo(); data.students = data.students.filter((x) => added.indexOf(x) === -1); onSaved('Імпорт скасовано ↩'); });
        return true;
      } }
    ]);
    const ovs = doc.querySelectorAll('.lms-modal-ov'); const ov = ovs[ovs.length - 1]; if (ov) ov.classList.add('gi-wide');
  }
  SP.GradeImport = { open: open, autoMap: autoMap, findStudent: findStudent };
})(window);
