/**
 * modules/studentProgress.js — [Student] Панель «Мій прогрес» у кабінеті студента:
 * кільця середнього балу та відвідуваності, ECTS, місце в групі, бали з дисциплін порівняно із середнім по групі,
 * поради «що підтягнути», виконання завдань LMS. Дані — з журналу викладача (оцінки, окремі графи, відвідуваність).
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const ects = (v) => (v === null || v === undefined || v === '' ? ['—', '—'] : v >= 90 ? ['A', 'відмінно'] : v >= 82 ? ['B', 'добре'] : v >= 74 ? ['C', 'добре'] : v >= 64 ? ['D', 'задовільно'] : v >= 60 ? ['E', 'задовільно'] : ['FX', 'незадовільно']);
  const tone = (v) => (v >= 82 ? 'good' : v >= 60 ? 'mid' : 'bad');

  function ring(pct, label, sub, color) {
    const h = SP.DOM.h;
    const r = 34; const c = 2 * Math.PI * r; const p = Math.max(0, Math.min(100, Number(pct) || 0));
    const wrap = h('div', { class: 'spg-ring' });
    wrap.innerHTML = '<svg viewBox="0 0 84 84" width="92" height="92" aria-hidden="true"><circle cx="42" cy="42" r="' + r + '" fill="none" stroke="currentColor" stroke-opacity=".12" stroke-width="9"/>' +
      '<circle class="spg-ring-val" cx="42" cy="42" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + c.toFixed(1) + '" style="--to:' + (c * (1 - p / 100)).toFixed(1) + '" transform="rotate(-90 42 42)"/></svg>';
    wrap.appendChild(h('div', { class: 'spg-ring-txt' }, [h('b', { text: label }), h('small', { text: sub })]));
    return wrap;
  }

  function build(storage, opts) {
    const h = SP.DOM.h;
    const AI = (id, s) => (SP.AppIcons ? SP.AppIcons.el(id, s) : h('span'));
    const td = SP.TeacherView && SP.TeacherView.getTeacherStore ? SP.TeacherView.getTeacherStore(storage) : null;
    const students = (td && td.students) || [];
    const courses = (SP.TeacherView && SP.TeacherView.DISCIPLINES) || [];
    if (!students.length || !courses.length) return h('div');
    const prefs = storage.getUiPrefs ? storage.getUiPrefs() : {};
    const me = students.find((s) => s.id === prefs.studentIdentity) || students.find((s) => /Ковалишин/.test(s.name)) || students[0];
    const group = students.filter((s) => s.group === me.group);
    const finalOf = (s, cid) => { const g = s.grades && s.grades[cid]; return g && g.final !== null && g.final !== undefined && g.final !== '' ? Number(g.final) : null; };
    const avgOf = (s) => { const v = courses.map((c) => finalOf(s, c.id)).filter((x) => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const myAvg = avgOf(me);
    const ranked = group.map((s) => ({ s: s, a: avgOf(s) || 0 })).sort((a, b) => b.a - a.a);
    const place = ranked.findIndex((x) => x.s.id === me.id) + 1;
    let attPct = me.attendance; let attSub = 'відвідуваність';
    if (SP.AttendanceJournal) { const st = SP.AttendanceJournal.studentStats(td, me, null); if (st.total) { attPct = st.pct; attSub = st.total + ' занять • Н: ' + st.a; } }
    // LMS
    let lmsDone = 0, lmsAll = 0;
    if (SP.TeacherLms && SP.TeacherLms.load) {
      try {
        const db = SP.TeacherLms.load();
        db.items.filter((it) => it.status === 'published' && ((it.students || []).indexOf(me.id) !== -1 || (it.groups || []).indexOf(me.group) !== -1)).forEach((it) => {
          lmsAll++; if (db.submissions.some((x) => x.itemId === it.id && x.studentId === me.id)) lmsDone++;
        });
      } catch (e) {}
    }
    const e = ects(myAvg === null ? null : Math.round(myAvg));
    // дисципліни
    const rows = courses.map((c) => {
      const mine = finalOf(me, c.id);
      const gv = group.map((s) => finalOf(s, c.id)).filter((x) => x !== null);
      const gAvg = gv.length ? gv.reduce((a, b) => a + b, 0) / gv.length : null;
      const g = (me.grades && me.grades[c.id]) || {};
      return { c: c, mine: mine, gAvg: gAvg, g: g };
    });
    const tips = [];
    rows.forEach((r) => {
      if (r.mine === null) return;
      ['m1', 'lab', 'm2'].forEach((f) => { if (r.g[f] === null || r.g[f] === undefined || r.g[f] === '') tips.push({ ico: 'homework', t: r.c.title + ': ще немає оцінки за ' + ({ m1: 'Модуль 1', lab: 'лабораторні', m2: 'Модуль 2' })[f] }); });
      if (r.gAvg !== null && r.mine < r.gAvg - 3) tips.push({ ico: 'stats', t: r.c.title + ': ' + r.mine + ' — нижче середнього по групі (' + r.gAvg.toFixed(1) + ')' });
      const nextE = r.mine < 60 ? 60 : r.mine < 64 ? 64 : r.mine < 74 ? 74 : r.mine < 82 ? 82 : r.mine < 90 ? 90 : null;
      if (nextE !== null && nextE - r.mine <= 4) tips.push({ ico: 'grades', t: r.c.title + ': до оцінки ' + ects(nextE)[0] + ' бракує лише ' + (nextE - r.mine) + ' б.' });
    });
    if (attPct !== null && attPct < 85) tips.push({ ico: 'calendar', t: 'Відвідуваність ' + attPct + '% — постарайтеся не пропускати пари' });
    if (lmsAll > lmsDone) tips.push({ ico: 'lms', t: 'Не здано завдань: ' + (lmsAll - lmsDone) + ' з ' + lmsAll });
    if (!tips.length) tips.push({ ico: 'star', t: 'Чудово! Усі оцінки є, відставань немає — так тримати ✨' });

    const bars = h('div', { class: 'spg-bars' }, rows.map((r, i) => h('div', { class: 'spg-bar-row', style: 'animation-delay:' + (i * 0.06) + 's' }, [
      h('span', { class: 'spg-bar-lbl', title: r.c.title, text: r.c.icon + ' ' + r.c.code }),
      h('div', { class: 'spg-bar-track' }, [
        h('span', { class: 'spg-bar-fill is-' + (r.mine === null ? 'none' : tone(r.mine)), style: '--w:' + (r.mine || 0) + '%' }),
        r.gAvg !== null ? h('i', { class: 'spg-bar-avg', style: 'left:' + r.gAvg.toFixed(1) + '%', title: 'Середнє по групі ' + me.group + ': ' + r.gAvg.toFixed(1) }) : null
      ]),
      h('b', { class: 'spg-bar-val', text: r.mine === null ? '—' : String(r.mine) }),
      h('span', { class: 'spg-bar-ects', text: ects(r.mine)[0] })
    ])));

    return h('section', { class: 'panel spg-root', 'aria-label': 'Мій прогрес' }, [
      h('div', { class: 'spg-head' }, [
        AI('stats', 40),
        h('div', {}, [h('h3', { text: '📈 Мій прогрес — ' + me.name }), h('span', { text: 'Група ' + me.group + ' • дані з журналу викладача • ' + new Date().toLocaleDateString('uk-UA') })])
      ]),
      h('div', { class: 'spg-kpis' }, [
        ring(myAvg || 0, myAvg === null ? '—' : myAvg.toFixed(1), 'середній бал', myAvg >= 82 ? '#16a34a' : myAvg >= 60 ? '#f59e0b' : '#dc2626'),
        ring(attPct || 0, attPct === null ? '—' : attPct + '%', attSub, attPct >= 90 ? '#2563eb' : attPct >= 75 ? '#f59e0b' : '#dc2626'),
        h('div', { class: 'spg-kpi' }, [h('b', { class: 'spg-ects is-' + (myAvg === null ? 'none' : tone(myAvg)), text: e[0] }), h('small', { text: 'ECTS • ' + e[1] })]),
        h('div', { class: 'spg-kpi' }, [h('b', { text: place ? place + ' / ' + group.length : '—' }), h('small', { text: 'місце в групі ' + me.group })]),
        h('div', { class: 'spg-kpi' }, [h('b', { text: lmsAll ? lmsDone + ' / ' + lmsAll : '—' }), h('small', { text: 'завдань здано' })])
      ]),
      h('div', { class: 'spg-grid' }, [
        h('div', { class: 'spg-card' }, [h('div', { class: 'spg-card-head' }, [h('strong', { text: 'Бали з дисциплін' }), h('span', { class: 'spg-legend' }, [h('i', { class: 'spg-bar-avg is-legend' }), 'середнє по групі'])]), bars]),
        h('div', { class: 'spg-card' }, [h('div', { class: 'spg-card-head' }, [h('strong', { text: 'Що підтягнути' })]), h('ul', { class: 'spg-tips' }, tips.slice(0, 6).map((t) => h('li', {}, [AI(t.ico, 24), h('span', { text: t.t })])))])
      ])
    ]);
  }
  /* ==========================================================================
     v7.3.8: «Мій тиждень» — розклад групи студента + найближчі терміни
     ========================================================================== */
  function buildWeek(storage) {
    const h = SP.DOM.h;
    const AI = (id, s) => (SP.AppIcons ? SP.AppIcons.el(id, s) : h('span'));
    const td = SP.TeacherView && SP.TeacherView.getTeacherStore ? SP.TeacherView.getTeacherStore(storage) : null;
    const students = (td && td.students) || [];
    if (!students.length) return h('div');
    const prefs = storage.getUiPrefs ? storage.getUiPrefs() : {};
    const me = students.find((s) => s.id === prefs.studentIdentity) || students.find((s) => /Ковалишин/.test(s.name)) || students[0];
    let ps = null; try { ps = SP.TeacherPowerTools && SP.TeacherPowerTools.getPowerStore ? SP.TeacherPowerTools.getPowerStore(storage) : null; } catch (e) {}
    const now = new Date();
    const parity = SP.TeacherCalendar ? SP.TeacherCalendar.parityOf(now) : 'odd';
    const DAYS = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П’ятниця'];
    const SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт'];
    const mine = (x) => String(x.group || '').split(/[,;]\s*/).map((g) => g.trim()).indexOf(me.group) !== -1;
    const list = ps && Array.isArray(ps.schedule) ? ps.schedule.filter((x) => x.parity === parity && mine(x)) : [];
    const todayIdx = (now.getDay() + 6) % 7;
    const monday = new Date(now); monday.setDate(now.getDate() - todayIdx);
    const nm = now.getHours() * 60 + now.getMinutes();
    const toMin = (t) => { const m = String(t || '').match(/(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : 0; };
    const cols = DAYS.map((d, di) => {
      const date = new Date(monday); date.setDate(monday.getDate() + di);
      const pairs = list.filter((x) => x.day === d).sort((a, b) => a.pairNum - b.pairNum);
      return h('div', { class: 'swk-day' + (di === todayIdx ? ' is-today' : '') + (di < todayIdx ? ' is-past' : '') }, [
        h('div', { class: 'swk-day-head' }, [h('b', { text: SHORT[di] }), h('span', { text: String(date.getDate()).padStart(2, '0') + '.' + String(date.getMonth() + 1).padStart(2, '0') })]),
        pairs.length ? h('div', { class: 'swk-pairs' }, pairs.map((x) => {
          const t = String(x.time || '').split(/[–-]/); const live = di === todayIdx && nm >= toMin(t[0]) && nm <= toMin(t[1]);
          return h('div', { class: 'swk-pair' + (live ? ' is-live' : '') + (/лаб/i.test(x.type) ? ' is-lab' : /практ/i.test(x.type) ? ' is-prac' : '') }, [
            h('small', { text: x.pairNum + ' пара • ' + (t[0] || '') }),
            h('strong', { text: x.course }),
            h('span', { text: (x.type || '') + (x.room ? ' • ' + x.room : '') }),
            live ? h('em', { text: '● зараз' }) : null
          ]);
        })) : h('p', { class: 'swk-free', text: di > todayIdx || di === todayIdx ? 'Пар немає 🎉' : '—' })
      ]);
    });
    // терміни
    let dls = [];
    try {
      if (SP.TeacherLms && SP.TeacherLms.load) {
        const db = SP.TeacherLms.load(); const today = SP.todayISO();
        dls = db.items.filter((it) => it.status === 'published' && it.dueDate && it.dueDate >= today && ((it.groups || []).indexOf(me.group) !== -1 || (it.students || []).indexOf(me.id) !== -1))
          .map((it) => ({ it: it, done: db.submissions.some((x) => x.itemId === it.id && x.studentId === me.id), days: Math.round((new Date(it.dueDate + 'T00:00') - new Date(today + 'T00:00')) / 86400000) }))
          .sort((a, b) => (a.it.dueDate + (a.it.dueTime || '')).localeCompare(b.it.dueDate + (b.it.dueTime || ''))).slice(0, 6);
      }
    } catch (e) {}
    const KINDS = (SP.TeacherLms && SP.TeacherLms.KINDS) || {};
    const total = list.length;
    return h('section', { class: 'panel swk-root', 'aria-label': 'Мій тиждень' }, [
      h('div', { class: 'spg-head' }, [AI('schedule', 40), h('div', {}, [h('h3', { text: '🗓 Мій тиждень — група ' + me.group }), h('span', { text: (parity === 'odd' ? 'Чисельник' : 'Знаменник') + ' • пар цього тижня: ' + total + ' • розклад від викладача' })])]),
      h('div', { class: 'swk-grid' }, cols),
      h('div', { class: 'spg-card' }, [
        h('div', { class: 'spg-card-head' }, [h('strong', { text: '⏰ Найближчі терміни' }), h('span', { class: 'spg-legend', text: dls.filter((d) => !d.done).length + ' не здано' })]),
        dls.length ? h('div', { class: 'swk-dl' }, dls.map((d) => h('div', { class: 'swk-dl-row' + (d.done ? ' is-done' : d.days <= 1 ? ' is-hot' : '') }, [
          h('span', { class: 'swk-dl-ico', text: (KINDS[d.it.kind] || {}).ico || '📌' }),
          h('div', {}, [h('strong', { text: d.it.title }), h('small', { text: ((KINDS[d.it.kind] || {}).name || '') + ' • ' + new Date(d.it.dueDate + 'T00:00').toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' }) + (d.it.dueTime ? ' о ' + d.it.dueTime : '') })]),
          h('b', { text: d.done ? '✅ здано' : d.days === 0 ? 'сьогодні!' : d.days === 1 ? 'завтра' : 'за ' + d.days + ' дн.' })
        ]))) : h('p', { class: 'swk-free', text: 'Найближчих термінів немає — можна відпочити ✨' })
      ])
    ]);
  }
  SP.StudentProgress = { build: build, buildWeek: buildWeek };
})(window);
