/**
 * modules/attendanceJournal.js — [Teacher] Журнал відвідуваності: студенти × заняття (дата, пара, дисципліна, група, тема).
 * Відмітки як у перекличці: P — присутній ✓, L — спізнився, E — поважна причина, A — відсутній (Н).
 * Відсоток = (P + L) / (усі заняття без поважних); від 3 занять автоматично оновлює загальну відвідуваність студента
 * (а з нею — «Зону ризику», статистику та Excel). Експорт у справжній Excel (.xlsx). Перекличка зберігає заняття сюди.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const MARKS = {
    P: { lbl: '✓', name: 'Присутній', cls: 'aj-p' },
    L: { lbl: 'З', name: 'Спізнився', cls: 'aj-l' },
    E: { lbl: 'П', name: 'Поважна причина', cls: 'aj-e' },
    A: { lbl: 'Н', name: 'Відсутній', cls: 'aj-a' }
  };
  const CYCLE = ['P', 'A', 'L', 'E'];
  const PAIRS = ['1 пара 08:30', '2 пара 10:05', '3 пара 11:55', '4 пара 13:25', '5 пара 14:55'];
  const MIN_LESSONS_FOR_SYNC = 3;
  const ui = { course: null, group: 'all' };

  function journal(data) {
    if (!data.attendanceJournal || typeof data.attendanceJournal !== 'object') data.attendanceJournal = { lessons: [], marks: {} };
    const j = data.attendanceJournal;
    if (!Array.isArray(j.lessons)) j.lessons = [];
    if (!j.marks || typeof j.marks !== 'object') j.marks = {};
    return j;
  }
  function addLesson(data, lesson, marks) {
    const j = journal(data);
    const l = Object.assign({ id: SP.newId('ls-'), date: SP.todayISO(), pair: 1, courseId: '', group: 'all', topic: '' }, lesson);
    j.lessons.push(l);
    j.lessons.sort((a, b) => (a.date + a.pair).localeCompare(b.date + b.pair));
    j.marks[l.id] = Object.assign({}, marks || {});
    recompute(data);
    return l;
  }
  function lessonStudents(data, l) { return (data.students || []).filter((s) => l.group === 'all' || s.group === l.group); }
  /** Статистика студента по журналу (усі дисципліни або одна) */
  function studentStats(data, st, courseId) {
    const j = journal(data);
    let p = 0, late = 0, e = 0, a = 0;
    j.lessons.forEach((l) => {
      if (courseId && l.courseId !== courseId) return;
      if (l.group !== 'all' && l.group !== st.group) return;
      const m = (j.marks[l.id] || {})[st.id] || 'P';
      if (m === 'P') p++; else if (m === 'L') late++; else if (m === 'E') e++; else a++;
    });
    const counted = p + late + a;
    return { p: p, l: late, e: e, a: a, total: p + late + e + a, pct: counted ? Math.round((p + late) / counted * 100) : null };
  }
  function recompute(data) {
    (data.students || []).forEach((st) => {
      const s = studentStats(data, st, null);
      if (s.total >= MIN_LESSONS_FOR_SYNC && s.pct !== null) st.attendance = s.pct;
    });
  }

  /* ==========================================================================
     Вкладка «Журнал відвідуваності»
     ========================================================================== */
  function buildTab(storage, data, opts) {
    const h = SP.DOM.h;
    const AI = (id, s) => (SP.AppIcons ? SP.AppIcons.el(id, s) : h('span', { text: '📅' }));
    const courses = opts.disciplines || [];
    ui.course = (opts.activeCourse && opts.activeCourse.id) || ui.course || (courses[0] && courses[0].id);
    const j = journal(data);
    const save = (msg) => { recompute(data); storage.setTeacherData(data); if (msg) SP.DOM.toast(msg, false); opts.onRefresh(); };
    const groups = Array.from(new Set((data.students || []).map((s) => s.group)));
    const course = courses.find((c) => c.id === ui.course) || courses[0];
    const lessons = j.lessons.filter((l) => l.courseId === course.id && (ui.group === 'all' || l.group === 'all' || l.group === ui.group));
    const studs = (data.students || []).filter((s) => ui.group === 'all' || s.group === ui.group).sort((a, b) => (a.group + a.name).localeCompare(b.group + b.name, 'uk'));
    const fmtD = (iso) => { const p = String(iso).split('-'); return p.length === 3 ? p[2] + '.' + p[1] : iso; };
    const dayName = (iso) => ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][new Date(iso + 'T00:00').getDay()] || '';

    const openLessonDialog = (lesson) => {
      const isNew = !lesson;
      const L = lesson || { date: SP.todayISO(), pair: guessPair(), courseId: course.id, group: ui.group, topic: '' };
      const dInp = h('input', { type: 'date', value: L.date });
      const pSel = h('select', {}, PAIRS.map((p, i) => h('option', { value: String(i + 1), text: p, selected: Number(L.pair) === i + 1 })));
      const cSel = h('select', {}, courses.map((c) => h('option', { value: c.id, text: c.icon + ' ' + c.title, selected: c.id === L.courseId })));
      const gSel = h('select', {}, [h('option', { value: 'all', text: 'Усі групи (потік)', selected: L.group === 'all' })].concat(groups.map((g) => h('option', { value: g, text: g, selected: L.group === g }))));
      const tInp = h('input', { type: 'text', value: L.topic || '', placeholder: 'Тема заняття (необов’язково)', maxlength: '120' });
      const allP = h('input', { type: 'checkbox', checked: true });
      SP.TeacherLms.modal(isNew ? '➕ Нове заняття' : '✏️ Заняття ' + fmtD(L.date), [
        h('div', { class: 'lms-grid2' }, [h('label', { class: 'lms-field' }, [h('span', { text: 'Дата' }), dInp]), h('label', { class: 'lms-field' }, [h('span', { text: 'Пара' }), pSel])]),
        h('div', { class: 'lms-grid2' }, [h('label', { class: 'lms-field' }, [h('span', { text: 'Дисципліна' }), cSel]), h('label', { class: 'lms-field' }, [h('span', { text: 'Група' }), gSel])]),
        h('label', { class: 'lms-field' }, [h('span', { text: 'Тема' }), tInp]),
        isNew ? h('label', { class: 'gc-chk' }, [allP, h('span', { text: 'Позначити всіх присутніми (далі клік по клітинці змінює відмітку)' })]) : null
      ], [
        isNew ? null : { label: '🗑 Видалити заняття', danger: true, onClick: () => {
          const bak = { l: lesson, m: j.marks[lesson.id] };
          j.lessons = j.lessons.filter((x) => x.id !== lesson.id); delete j.marks[lesson.id];
          save('Заняття ' + fmtD(lesson.date) + ' видалено');
          if (SP.TeacherLms.undoSnack) SP.TeacherLms.undoSnack('Заняття ' + fmtD(lesson.date) + ' видалено', () => { j.lessons.push(bak.l); j.lessons.sort((a, b) => (a.date + a.pair).localeCompare(b.date + b.pair)); j.marks[bak.l.id] = bak.m || {}; save('Заняття відновлено ↩'); });
          return true;
        } },
        { label: 'Скасувати' },
        { label: isNew ? 'Додати заняття' : 'Зберегти', primary: true, onClick: () => {
          const vals = { date: dInp.value || SP.todayISO(), pair: Number(pSel.value), courseId: cSel.value, group: gSel.value, topic: tInp.value.trim() };
          const dup = j.lessons.find((x) => x !== lesson && x.date === vals.date && x.pair === vals.pair && x.courseId === vals.courseId && x.group === vals.group);
          if (dup) { SP.DOM.toast('Таке заняття вже є в журналі (' + fmtD(vals.date) + ', ' + vals.pair + ' пара)', true); return false; }
          if (isNew) { const m = {}; if (!allP.checked) { /* без відміток = присутні за замовчуванням */ } addLesson(data, vals, m); ui.course = vals.courseId; save('Заняття ' + fmtD(vals.date) + ' додано ✅'); }
          else { Object.assign(lesson, vals); j.lessons.sort((a, b) => (a.date + a.pair).localeCompare(b.date + b.pair)); save('Заняття оновлено'); }
          return true;
        } }
      ].filter(Boolean));
    };
    function guessPair() {
      const m = new Date().getHours() * 60 + new Date().getMinutes();
      const starts = [510, 605, 715, 805, 895];
      let best = 1; starts.forEach((s, i) => { if (m >= s - 10) best = i + 1; });
      return best;
    }
    const setMark = (l, st, mark) => {
      j.marks[l.id] = j.marks[l.id] || {};
      if (mark === 'P') delete j.marks[l.id][st.id]; else j.marks[l.id][st.id] = mark;
      recompute(data); storage.setTeacherData(data);
    };

    /* --- статистика --- */
    let sumPct = 0, cntPct = 0, totalA = 0;
    const rowStats = studs.map((st) => { const s = studentStats(data, st, course.id); if (s.pct !== null) { sumPct += s.pct; cntPct++; } totalA += s.a; return s; });
    const avgPct = cntPct ? Math.round(sumPct / cntPct) : null;
    const chip = (ico, label, val, tone, key) => h('div', { class: 'aj-chip is-' + (tone || 'info'), 'data-k': key || '' }, [h('span', { class: 'aj-chip-ico', text: ico }), h('div', {}, [h('b', { text: String(val) }), h('small', { text: label })])]);
    let chipsEl = null;
    const updateChips = () => {
      if (!chipsEl) return;
      let sp = 0, cp = 0, ta = 0, low = 0;
      studs.forEach((st) => { const s2 = studentStats(data, st, course.id); if (s2.pct !== null) { sp += s2.pct; cp++; if (s2.pct < 75) low++; } ta += s2.a; });
      const av = cp ? Math.round(sp / cp) : null;
      const set = (k, v, tone) => { const c = chipsEl.querySelector('[data-k="' + k + '"]'); if (!c) return; c.querySelector('b').textContent = String(v); c.className = 'aj-chip is-' + tone; };
      set('avg', av === null ? '—' : av + '%', av === null ? 'info' : av >= 90 ? 'good' : av >= 75 ? 'mid' : 'bad');
      set('a', ta, ta ? 'bad' : 'good'); set('low', low, low ? 'bad' : 'good');
    };

    const exportXlsx = () => {
      if (!SP.XlsxExport) return;
      const sheets = courses.map((c) => {
        const ls = j.lessons.filter((l) => l.courseId === c.id);
        if (!ls.length) return null;
        const head = ['№', 'ПІБ студента', 'Група'].concat(ls.map((l) => fmtD(l.date) + ' (' + l.pair + ')')).concat(['Присутн.', 'Спізн.', 'Поважн.', 'Н', '%']);
        const rows = [[{ v: 'Журнал відвідуваності • ' + c.title, s: 'title' }], [{ v: 'Н. М. Солонинко • ✓ присутній, З спізнився, П поважна, Н відсутній', s: 'muted' }], [], head.map((x) => ({ v: x, s: 'head' }))];
        (data.students || []).slice().sort((a, b) => (a.group + a.name).localeCompare(b.group + b.name, 'uk')).forEach((st, i) => {
          const stLs = ls.filter((l) => l.group === 'all' || l.group === st.group);
          if (!stLs.length) return;
          const s = studentStats(data, st, c.id);
          rows.push([{ v: i + 1, s: 'center' }, st.name, { v: st.group, s: 'center' }].concat(ls.map((l) => {
            if (l.group !== 'all' && l.group !== st.group) return { v: '—', s: 'muted' };
            const m = (j.marks[l.id] || {})[st.id] || 'P';
            return { v: MARKS[m].lbl, s: m === 'P' ? 'good' : m === 'A' ? 'bad' : 'mid' };
          })).concat([{ v: s.p, s: 'center' }, { v: s.l, s: 'center' }, { v: s.e, s: 'center' }, { v: s.a, s: s.a ? 'bad' : 'center' }, { v: s.pct, s: s.pct === null ? 'center' : s.pct >= 90 ? 'good' : s.pct >= 75 ? 'mid' : 'bad' }]));
        });
        return { name: c.code || c.title, rows: rows, widths: [5, 28, 9].concat(ls.map(() => 9)).concat([10, 8, 9, 6, 7]), freeze: 4, landscape: true };
      }).filter(Boolean);
      if (!sheets.length) { SP.DOM.toast('У журналі ще немає занять', true); return; }
      const r = SP.XlsxExport.download({ title: 'Журнал відвідуваності', sheets: sheets }, 'Журнал відвідуваності ' + SP.todayISO());
      SP.DOM.toast('Журнал відвідуваності збережено: ' + r.name + ' 📗', false);
    };

    /* --- таблиця --- */
    const table = h('table', { class: 'aj-table' });
    const thead = h('thead', {}, [h('tr', {}, [h('th', { class: 'aj-sticky', text: 'Студент' })].concat(lessons.map((l) => h('th', { class: 'aj-lesson-th', title: (l.topic ? l.topic + '\n' : '') + 'Клік — змінити або видалити' }, [
      h('button', { type: 'button', class: 'aj-lesson-btn', onclick: () => openLessonDialog(l) }, [h('b', { text: fmtD(l.date) }), h('small', { text: dayName(l.date) + ' • ' + l.pair + ' п.' }), l.group !== 'all' ? h('small', { class: 'aj-grp', text: l.group }) : null]),
      h('button', { type: 'button', class: 'aj-allp', title: 'Позначити всіх присутніми на цьому занятті', text: '✓ усі', onclick: () => { j.marks[l.id] = {}; save('Усі присутні на занятті ' + fmtD(l.date)); } })
    ]))).concat([h('th', { text: 'Н' }), h('th', { text: 'Відвідуваність' })]))]);
    const tbody = h('tbody', {}, studs.map((st, ri) => {
      const s = rowStats[ri];
      const pctCell = h('td', { class: 'aj-pct' }, [h('div', { class: 'aj-bar' }, [h('span', { style: 'width:' + (s.pct === null ? 0 : s.pct) + '%', class: s.pct === null ? '' : s.pct >= 90 ? 'is-good' : s.pct >= 75 ? 'is-mid' : 'is-bad' })]), h('b', { text: s.pct === null ? '—' : s.pct + '%' })]);
      const aCell = h('td', { class: 'aj-a-count' + (s.a ? ' has' : ''), text: String(s.a) });
      return h('tr', {}, [h('td', { class: 'aj-sticky' }, [h('strong', { text: st.name }), h('small', { text: st.group + (s.total >= MIN_LESSONS_FOR_SYNC ? '' : ' • загальна ' + st.attendance + '%') })])].concat(lessons.map((l) => {
        if (l.group !== 'all' && l.group !== st.group) return h('td', { class: 'aj-na', text: '—' });
        const cur = (j.marks[l.id] || {})[st.id] || 'P';
        const btn = h('button', { type: 'button', class: 'aj-mark ' + MARKS[cur].cls, title: st.name + ' • ' + fmtD(l.date) + ': ' + MARKS[cur].name + ' (клік — наступна відмітка, правий клік — вибір)', text: MARKS[cur].lbl });
        const apply = (nx) => {
          setMark(l, st, nx);
          btn.className = 'aj-mark ' + MARKS[nx].cls + ' is-pop'; btn.textContent = MARKS[nx].lbl; btn.title = st.name + ' • ' + fmtD(l.date) + ': ' + MARKS[nx].name;
          const ns = studentStats(data, st, course.id);
          pctCell.querySelector('b').textContent = ns.pct === null ? '—' : ns.pct + '%';
          const bar = pctCell.querySelector('.aj-bar span'); bar.style.width = (ns.pct || 0) + '%'; bar.className = ns.pct === null ? '' : ns.pct >= 90 ? 'is-good' : ns.pct >= 75 ? 'is-mid' : 'is-bad';
          aCell.textContent = String(ns.a); aCell.classList.toggle('has', ns.a > 0);
          updateChips();
        };
        btn.addEventListener('click', () => { const c0 = (j.marks[l.id] || {})[st.id] || 'P'; apply(CYCLE[(CYCLE.indexOf(c0) + 1) % CYCLE.length]); });
        btn.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          const old = doc.querySelector('.aj-pop'); if (old) old.remove();
          const pop = h('div', { class: 'aj-pop' }, CYCLE.map((k) => h('button', { type: 'button', class: 'aj-mark ' + MARKS[k].cls, title: MARKS[k].name, text: MARKS[k].lbl, onclick: () => { apply(k); pop.remove(); } })));
          doc.body.appendChild(pop);
          const r = btn.getBoundingClientRect(); pop.style.left = Math.round(r.left + r.width / 2 - 78) + 'px'; pop.style.top = Math.round(r.bottom + 6) + 'px';
          global.setTimeout(() => doc.addEventListener('mousedown', function rm(ev) { if (!pop.contains(ev.target)) { pop.remove(); doc.removeEventListener('mousedown', rm); } }), 0);
        });
        return h('td', { class: 'aj-cell' }, [btn]);
      })).concat([aCell, pctCell]));
    }));
    table.appendChild(thead); table.appendChild(tbody);

    const wrap = h('div', { class: 'aj-root' }, [
      h('div', { class: 'aj-head' }, [
        AI('calendar', 44),
        h('div', { class: 'aj-head-text' }, [h('h2', { text: 'Журнал відвідуваності' }), h('span', { text: 'Клік по клітинці: ✓ → Н → З → П • правий клік — вибір • від ' + MIN_LESSONS_FOR_SYNC + ' занять відсоток оновлює загальну відвідуваність і «Зону ризику»' })]),
        h('div', { class: 'aj-actions' }, [
          h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '➕ Заняття сьогодні', onclick: () => openLessonDialog(null) }),
          SP.XlsxExport ? h('button', { type: 'button', class: 'btn btn-small xl-btn', text: '📗 Excel', onclick: exportXlsx }) : null
        ])
      ]),
      h('div', { class: 'aj-filters' }, [
        h('span', { class: 'aj-course', text: course.icon + ' ' + course.title + ' — дисципліну змінюйте кнопками вгорі праворуч' }),
        h('select', { class: 'aj-group-sel', onchange: (e) => { ui.group = e.target.value; opts.onRefresh(); } }, [h('option', { value: 'all', text: '🎓 Усі групи', selected: ui.group === 'all' })].concat(groups.map((g) => h('option', { value: g, text: '🎓 ' + g + ' (' + data.students.filter((x) => x.group === g).length + ')', selected: ui.group === g }))))
      ]),
      (chipsEl = h('div', { class: 'aj-chips' }, [
        chip('📅', 'занять з «' + course.code + '»', lessons.length),
        chip('✅', 'середня відвідуваність', avgPct === null ? '—' : avgPct + '%', avgPct === null ? 'info' : avgPct >= 90 ? 'good' : avgPct >= 75 ? 'mid' : 'bad', 'avg'),
        chip('❌', 'пропусків «Н»', totalA, totalA ? 'bad' : 'good', 'a'),
        chip('⚠️', 'нижче 75%', rowStats.filter((s) => s.pct !== null && s.pct < 75).length, rowStats.some((s) => s.pct !== null && s.pct < 75) ? 'bad' : 'good', 'low')
      ])),
      lessons.length ? h('div', { class: 'aj-scroll' }, [table]) : h('div', { class: 'aj-empty' }, [
        AI('calendar', 64),
        h('strong', { text: 'Занять з «' + course.title + '» ще немає' }),
        h('span', { text: 'Додайте заняття кнопкою «➕ Заняття сьогодні» або збережіть перекличку на вкладці «Перекличка й опитування» — вона потрапить сюди автоматично.' }),
        h('button', { type: 'button', class: 'btn btn-primary', text: '➕ Додати перше заняття', onclick: () => openLessonDialog(null) })
      ]),
      h('div', { class: 'aj-legend' }, CYCLE.map((k) => h('span', {}, [h('i', { class: 'aj-mark ' + MARKS[k].cls, text: MARKS[k].lbl }), MARKS[k].name])))
    ]);
    return wrap;
  }

  SP.AttendanceJournal = { MARKS: MARKS, journal: journal, addLesson: addLesson, studentStats: studentStats, recompute: recompute, buildTab: buildTab };
})(window);
