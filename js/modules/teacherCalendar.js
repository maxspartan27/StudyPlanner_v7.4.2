/**
 * modules/teacherCalendar.js — [Teacher] Календар викладача: місяць + панель дня.
 * Джерела: пари з розкладу (чисельник / знаменник), терміни призначень LMS, заняття з журналу відвідуваності,
 * олімпіади й конференції, державні та церковні свята, власні події (додати / змінити / видалити, колір, нагадування).
 * Експорт власних подій і термінів у .ics.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const DAYS = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П’ятниця', 'Субота', 'Неділя'];
  const MONTHS = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
  const COLORS = ['#2563eb', '#7c3aed', '#db2777', '#ea580c', '#16a34a', '#0891b2', '#ca8a04', '#475569'];
  const KIND = {
    pair: { ico: '🎓', name: 'Пара', color: '#2563eb' },
    deadline: { ico: '⏰', name: 'Термін', color: '#dc2626' },
    lesson: { ico: '📅', name: 'Заняття (журнал)', color: '#0891b2' },
    event: { ico: '🏆', name: 'Олімпіада / конференція', color: '#7c3aed' },
    holiday: { ico: '🎄', name: 'Свято', color: '#b45309' },
    mine: { ico: '📌', name: 'Моя подія', color: '#16a34a' }
  };
  const ui = { courseOnly: false, lastCourse: null, y: null, m: null, sel: null, filters: { pair: true, deadline: true, lesson: true, event: true, holiday: true, mine: true } };
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const parse = (s) => { const p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };

  function parityOf(d) {
    const y = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1;
    const wk = Math.max(1, Math.ceil((((d - new Date(y, 8, 1)) / 86400000) + 1) / 7));
    return wk % 2 === 1 ? 'odd' : 'even';
  }
  function holidays(y) {
    return [
      [y + '-01-01', 'Новий рік'], [y + '-01-06', 'Водохреще (Богоявлення)'], [y + '-03-08', 'Міжнародний жіночий день'],
      [y + '-06-28', 'День Конституції України'], [y + '-08-24', 'День Незалежності України'], [y + '-10-01', 'День захисників і захисниць України'],
      [y + '-10-05', 'День працівників освіти'], [y + '-11-09', 'День української писемності та мови'], [y + '-12-06', 'День святого Миколая'],
      [y + '-12-25', 'Різдво Христове'], [y + '-09-01', 'День знань'], [y + '-12-31', 'Переддень Нового року']
    ];
  }
  function shortCourse(t) {
    const c = ((SP.TeacherView && SP.TeacherView.DISCIPLINES) || []).find((x) => x.title === t);
    if (c) return c.code;
    return String(t).split(/[\s/]+/).filter((w) => w.length > 2).slice(0, 2).map((w) => w[0].toUpperCase() + (w.length > 6 ? w.slice(1, 4) + '.' : w.slice(1))).join(' ');
  }
  function store(data) { if (!Array.isArray(data.calendarEvents)) data.calendarEvents = []; return data.calendarEvents; }

  /** Усі події місяця (з невеликим запасом) → { 'YYYY-MM-DD': [ev…] } */
  function collect(storage, data, y, m) {
    const map = {};
    const add = (date, ev) => { (map[date] = map[date] || []).push(ev); };
    const from = new Date(y, m, 1 - 7); const to = new Date(y, m + 1, 7);
    // пари
    let ps = null; try { ps = SP.TeacherPowerTools && SP.TeacherPowerTools.getPowerStore ? SP.TeacherPowerTools.getPowerStore(storage) : null; } catch (e) {}
    const sched = ps && Array.isArray(ps.schedule) ? ps.schedule : [];
    for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
      const dn = DAYS[(d.getDay() + 6) % 7]; const par = parityOf(d);
      sched.filter((x) => x.day === dn && x.parity === par).sort((a, b) => a.pairNum - b.pairNum).forEach((x) => add(iso(d), { kind: 'pair', title: x.course, short: shortCourse(x.course), sub: x.pairNum + ' пара • ' + x.time + ' • ' + x.type + ' • ' + x.group + ' • ' + (x.room || ''), time: String(x.time).slice(0, 5) }));
    }
    // терміни LMS
    try {
      if (SP.TeacherLms && SP.TeacherLms.load) SP.TeacherLms.load().items.filter((it) => it.status === 'published' && it.dueDate).forEach((it) => add(it.dueDate, { kind: 'deadline', courseId: it.courseId, title: it.title, sub: ((SP.TeacherLms.KINDS[it.kind] || {}).name || 'Призначення') + ' • ' + (it.groups || []).join(', '), time: it.dueTime || '23:59' }));
    } catch (e) {}
    // журнал відвідуваності
    if (SP.AttendanceJournal) {
      const courses = (SP.TeacherView && SP.TeacherView.DISCIPLINES) || [];
      SP.AttendanceJournal.journal(data).lessons.forEach((l) => { const c = courses.find((x) => x.id === l.courseId); add(l.date, { kind: 'lesson', courseId: l.courseId, title: (c ? c.title : 'Заняття') + (l.topic ? ' — ' + l.topic : ''), sub: l.pair + ' пара • ' + (l.group === 'all' ? 'потік' : l.group) + ' • відмітки у журналі', time: ['08:30', '10:05', '11:55', '13:25', '14:55'][l.pair - 1] || '' }); });
    }
    // олімпіади / конференції
    (data.eventsAndOlympiads || []).forEach((e) => { if (e.date) add(e.date, { kind: 'event', title: e.title, sub: (e.category || '') + (e.location ? ' • ' + e.location : ''), time: e.time || '' }); });
    // свята
    [y - 1, y, y + 1].forEach((yy) => holidays(yy).forEach((hd) => add(hd[0], { kind: 'holiday', title: hd[1], sub: 'Свято', time: '' })));
    // власні
    store(data).forEach((e) => add(e.date, { kind: 'mine', id: e.id, title: e.title, sub: e.note || 'Моя подія', time: e.time || '', color: e.color, raw: e }));
    Object.keys(map).forEach((k) => map[k].sort((a, b) => String(a.time || '99').localeCompare(String(b.time || '99'))));
    return map;
  }

  function buildTab(storage, data, opts) {
    const h = SP.DOM.h;
    const AI = (id, s) => (SP.AppIcons ? SP.AppIcons.el(id, s) : h('span', { text: '📅' }));
    const now = new Date();
    if (ui.y === null) { ui.y = now.getFullYear(); ui.m = now.getMonth(); ui.sel = iso(now); }
    const map = collect(storage, data, ui.y, ui.m);
    // v7.3.8: вибір дисципліни кнопками в заголовку вмикає фільтр «лише ця дисципліна»
    const ac = opts.activeCourse || null;
    if (ac && ui.lastCourse !== null && ui.lastCourse !== ac.id) ui.courseOnly = true;
    if (ac) ui.lastCourse = ac.id;
    const ofCourse = (ev) => {
      if (!ui.courseOnly || !ac) return true;
      if (ev.kind === 'pair') return ev.title === ac.title;
      if (ev.kind === 'deadline' || ev.kind === 'lesson') return ev.courseId === ac.id;
      return true;
    };
    const visible = (ev) => ui.filters[ev.kind] !== false && ofCourse(ev);
    const save = (msg) => { storage.setTeacherData(data); if (msg) SP.DOM.toast(msg, false); opts.onRefresh(); };

    const openEventDialog = (raw, dateIso) => {
      const isNew = !raw;
      const E = raw || { title: '', date: dateIso || ui.sel || iso(now), time: '', note: '', color: COLORS[store(data).length % COLORS.length] };
      const tInp = h('input', { type: 'text', value: E.title, maxlength: '80', placeholder: 'Напр.: Засідання ЦК, консультація К-41' });
      const dInp = h('input', { type: 'date', value: E.date }); const tmInp = h('input', { type: 'time', value: E.time || '' });
      const nInp = h('input', { type: 'text', value: E.note || '', maxlength: '160', placeholder: 'Місце, примітка…' });
      let color = E.color;
      const sw = h('div', { class: 'gc-swatches' });
      const drawSw = () => { sw.textContent = ''; COLORS.forEach((c) => sw.appendChild(h('button', { type: 'button', class: 'gc-sw' + (c === color ? ' is-on' : ''), style: 'background:' + c, onclick: () => { color = c; drawSw(); } }))); };
      drawSw();
      SP.TeacherLms.modal(isNew ? '📌 Нова подія' : '✏️ Подія', [
        h('label', { class: 'lms-field' }, [h('span', { text: 'Назва' }), tInp]),
        h('div', { class: 'lms-grid2' }, [h('label', { class: 'lms-field' }, [h('span', { text: 'Дата' }), dInp]), h('label', { class: 'lms-field' }, [h('span', { text: 'Час' }), tmInp])]),
        h('label', { class: 'lms-field' }, [h('span', { text: 'Примітка' }), nInp]),
        h('div', { class: 'lms-field' }, [h('span', { text: 'Колір' }), sw])
      ], [
        isNew ? null : { label: '🗑 Видалити', danger: true, onClick: () => {
          const list = store(data); const idx = list.indexOf(raw); list.splice(idx, 1); save('Подію «' + raw.title + '» видалено');
          if (SP.TeacherLms.undoSnack) SP.TeacherLms.undoSnack('Подію видалено', () => { store(data).splice(idx, 0, raw); save('Подію відновлено ↩'); });
          return true;
        } },
        { label: 'Скасувати' },
        { label: isNew ? 'Додати' : 'Зберегти', primary: true, onClick: () => {
          const title = tInp.value.trim(); if (!title) { SP.DOM.toast('Вкажіть назву події', true); return false; }
          const vals = { title: title, date: dInp.value || iso(now), time: tmInp.value, note: nInp.value.trim(), color: color };
          if (isNew) store(data).push(Object.assign({ id: SP.newId('ce-') }, vals)); else Object.assign(raw, vals);
          const d = parse(vals.date); ui.y = d.getFullYear(); ui.m = d.getMonth(); ui.sel = vals.date;
          save(isNew ? 'Подію додано в календар 📌' : 'Подію оновлено'); return true;
        } }
      ].filter(Boolean));
    };
    const exportIcs = () => {
      const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//StudyPlanner//Teacher Calendar v7.4.2//UK', 'CALSCALE:GREGORIAN'];
      const esc = (t) => String(t).replace(/[\\,;]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
      const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
      const push = (uid, date, time, title, desc) => {
        const d = date.replace(/-/g, '');
        lines.push('BEGIN:VEVENT', 'UID:' + uid + '@studyplanner', 'DTSTAMP:' + stamp);
        if (time) { const t = time.replace(':', '') + '00'; lines.push('DTSTART:' + d + 'T' + t, 'DURATION:PT1H'); } else lines.push('DTSTART;VALUE=DATE:' + d);
        lines.push('SUMMARY:' + esc(title)); if (desc) lines.push('DESCRIPTION:' + esc(desc)); lines.push('END:VEVENT');
      };
      store(data).forEach((e) => push(e.id, e.date, e.time, e.title, e.note));
      try { if (SP.TeacherLms) SP.TeacherLms.load().items.filter((it) => it.status === 'published' && it.dueDate).forEach((it) => push('lms-' + it.id, it.dueDate, it.dueTime, '⏰ Термін: ' + it.title, (it.groups || []).join(', '))); } catch (e) {}
      (data.eventsAndOlympiads || []).forEach((e) => { if (e.date) push(e.id, e.date, e.time, '🏆 ' + e.title, e.location || ''); });
      lines.push('END:VCALENDAR');
      SP.DOM.downloadFile(lines.join('\r\n'), 'Календар викладача ' + iso(now) + '.ics', 'text/calendar;charset=utf-8');
      SP.DOM.toast('Календар (.ics) збережено — імпортуйте в Google / Outlook 📅', false);
    };

    /* --- сітка місяця --- */
    const first = new Date(ui.y, ui.m, 1); const lead = (first.getDay() + 6) % 7;
    const start = new Date(ui.y, ui.m, 1 - lead);
    const todayIso = iso(now);
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const key = iso(d); const evs = (map[key] || []).filter(visible);
      const inMonth = d.getMonth() === ui.m; const wknd = d.getDay() === 0 || d.getDay() === 6;
      const hol = (map[key] || []).some((e) => e.kind === 'holiday');
      const cell = h('button', { type: 'button', class: 'tcal-cell' + (inMonth ? '' : ' is-out') + (key === todayIso ? ' is-today' : '') + (key === ui.sel ? ' is-sel' : '') + (wknd ? ' is-wknd' : '') + (hol ? ' is-hol' : ''), 'aria-label': d.getDate() + ' ' + MONTHS[d.getMonth()] + ': ' + evs.length + ' подій', onclick: () => { ui.sel = key; opts.onRefresh(); }, ondblclick: () => openEventDialog(null, key) }, [
        h('span', { class: 'tcal-num', text: String(d.getDate()) }),
        h('div', { class: 'tcal-evs' }, evs.slice(0, 3).map((e) => h('span', { class: 'tcal-ev', style: '--c:' + (e.color || KIND[e.kind].color), title: (e.time ? e.time + ' • ' : '') + e.title + (e.sub ? ' — ' + e.sub : '') }, [h('i', { text: KIND[e.kind].ico }), e.short || e.title]))),
        evs.length > 3 ? h('span', { class: 'tcal-more', text: '+ ще ' + (evs.length - 3) }) : null
      ]);
      cells.push(cell);
    }
    if (ui.y === null) return h('div');
    const selEvs = (map[ui.sel] || []).filter(visible);
    const selD = parse(ui.sel);
    const nav = (dm) => { ui.m += dm; if (ui.m < 0) { ui.m = 11; ui.y--; } if (ui.m > 11) { ui.m = 0; ui.y++; } opts.onRefresh(); };
    // підсумок місяця
    const monthKeys = Object.keys(map).filter((k) => { const d = parse(k); return d.getMonth() === ui.m && d.getFullYear() === ui.y; });
    const cnt = (kind) => monthKeys.reduce((a, k) => a + map[k].filter((e) => e.kind === kind).length, 0);

    return h('div', { class: 'tcal-root' }, [
      h('div', { class: 'tcal-head' }, [
        AI('calendar', 44),
        h('div', { class: 'tcal-title' }, [h('h2', { text: MONTHS[ui.m] + ' ' + ui.y }), h('span', { text: cnt('pair') + ' пар • ' + cnt('deadline') + ' термінів • ' + cnt('event') + ' заходів • ' + cnt('mine') + ' моїх подій • ' + (parityOf(now) === 'odd' ? 'зараз чисельник' : 'зараз знаменник') })]),
        h('div', { class: 'tcal-nav' }, [
          h('button', { type: 'button', class: 'btn btn-small', text: '‹', title: 'Попередній місяць', onclick: () => nav(-1) }),
          h('button', { type: 'button', class: 'btn btn-small', text: 'Сьогодні', onclick: () => { ui.y = now.getFullYear(); ui.m = now.getMonth(); ui.sel = todayIso; opts.onRefresh(); } }),
          h('button', { type: 'button', class: 'btn btn-small', text: '›', title: 'Наступний місяць', onclick: () => nav(1) }),
          h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '📌 Подія', onclick: () => openEventDialog(null, ui.sel) }),
          h('button', { type: 'button', class: 'btn btn-small', text: '⬇ .ics', title: 'Експорт моїх подій, термінів і заходів у календар Google / Outlook', onclick: exportIcs })
        ])
      ]),
      h('div', { class: 'tcal-filters' }, (ac ? [h('button', { type: 'button', class: 'tcal-flt tcal-course' + (ui.courseOnly ? ' is-on' : ''), style: '--c:#0f766e', title: 'Показувати пари, терміни й заняття лише з «' + ac.title + '»', onclick: () => { ui.courseOnly = !ui.courseOnly; opts.onRefresh(); } }, [h('i', { text: ac.icon }), (ui.courseOnly ? 'Лише ' : 'Усі дисципліни • ') + ac.code])] : []).concat(Object.keys(KIND).map((k) => h('button', { type: 'button', class: 'tcal-flt' + (ui.filters[k] !== false ? ' is-on' : ''), style: '--c:' + KIND[k].color, onclick: () => { ui.filters[k] = ui.filters[k] === false; opts.onRefresh(); } }, [h('i', { text: KIND[k].ico }), KIND[k].name])))),
      h('div', { class: 'tcal-body' }, [
        h('div', { class: 'tcal-month' }, [h('div', { class: 'tcal-dow' }, ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map((d) => h('b', { text: d })))].concat([h('div', { class: 'tcal-grid' }, cells)])),
        h('aside', { class: 'tcal-day' }, [
          h('div', { class: 'tcal-day-head' }, [h('b', { text: selD.getDate() }), h('div', {}, [h('strong', { text: DAYS[(selD.getDay() + 6) % 7] }), h('span', { text: MONTHS[selD.getMonth()].toLowerCase() + ' ' + selD.getFullYear() + ' • ' + (parityOf(selD) === 'odd' ? 'чисельник' : 'знаменник') })])]),
          selEvs.length ? h('div', { class: 'tcal-agenda' }, selEvs.map((e) => h(e.kind === 'mine' ? 'button' : 'div', { type: e.kind === 'mine' ? 'button' : null, class: 'tcal-item' + (e.kind === 'mine' ? ' is-mine' : ''), style: '--c:' + (e.color || KIND[e.kind].color), onclick: e.kind === 'mine' ? () => openEventDialog(e.raw) : null }, [
            h('span', { class: 'tcal-item-time', text: e.time || '—' }),
            h('span', { class: 'tcal-item-body' }, [h('strong', { text: KIND[e.kind].ico + ' ' + e.title }), h('small', { text: e.sub || '' })])
          ]))) : h('p', { class: 'tcal-empty', text: 'Подій немає. Двічі клацніть на дні або натисніть «📌 Подія».' }),
          h('button', { type: 'button', class: 'btn btn-small', text: '➕ Подія на цей день', onclick: () => openEventDialog(null, ui.sel) })
        ])
      ])
    ]);
  }
  SP.TeacherCalendar = { buildTab: buildTab, collect: collect, parityOf: parityOf };
})(window);
