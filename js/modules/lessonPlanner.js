/**
 * modules/lessonPlanner.js — [RS8] Конструктор плану заняття + режим «Провести заняття».
 *  • шаблони етапів для лекції, практичної, лабораторної та контрольної (80 хв пара);
 *  • редагування етапів (назва, хвилини, метод, примітка), перевірка суми, автопідгонка під тривалість;
 *  • «Наступна пара» з розкладу підставляє дисципліну, групу, дату й аудиторію;
 *  • експорт у Word (StudyPlanner) та .docx; список збережених планів;
 *  • повноекранний режим проведення: таймер етапу, загальний прогрес, сигнал, перевищення часу, підсумок.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41, власник проєкту StudyPlanner).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const h = (t, a, k) => SP.DOM.h(t, a, k);
  const toast = (m, e) => SP.DOM && SP.DOM.toast(m, e);
  const KEY = 'studyplanner.lessonPlans';
  const uid = () => 'lp-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const disciplines = () => (SP.TeacherView && SP.TeacherView.DISCIPLINES) || [];

  const TYPES = {
    lecture: { label: 'Лекція', ico: '📖', stages: [['Організаційний момент', 3, 'Перевірка присутності'], ['Актуалізація опорних знань', 7, 'Фронтальне опитування'], ['Мотивація, тема і мета', 5, 'Проблемне питання'], ['Виклад нового матеріалу', 45, 'Лекція з презентацією'], ['Закріплення', 12, 'Бліц-тест / запитання'], ['Підсумок і домашнє завдання', 8, 'Рефлексія']] },
    practical: { label: 'Практична', ico: '🛠️', stages: [['Організаційний момент', 3, 'Перевірка присутності'], ['Інструктаж і техніка безпеки', 7, 'Пояснення'], ['Розбір зразка розв’язання', 15, 'Демонстрація'], ['Самостійне виконання завдань', 40, 'Індивідуальна робота'], ['Перевірка й обговорення', 10, 'Взаємоперевірка'], ['Підсумок і домашнє завдання', 5, 'Рефлексія']] },
    lab: { label: 'Лабораторна', ico: '🧪', stages: [['Організаційний момент', 3, 'Перевірка присутності'], ['Допуск до роботи', 10, 'Усне опитування'], ['Інструктаж і ТБ', 5, 'Пояснення'], ['Виконання лабораторної роботи', 45, 'Робота за ПК'], ['Захист результатів', 12, 'Співбесіда'], ['Підсумок', 5, 'Оцінювання']] },
    control: { label: 'Контрольна', ico: '📝', stages: [['Організаційний момент', 3, 'Розсадка, інструкція'], ['Роздавання білетів / доступ до тесту', 4, 'Варіанти'], ['Виконання контрольної роботи', 65, 'Письмово / онлайн'], ['Збір робіт і підсумок', 8, 'Перевірка']] }
  };
  const METHODS = ['Пояснення', 'Лекція з презентацією', 'Демонстрація', 'Фронтальне опитування', 'Індивідуальна робота', 'Робота в парах', 'Групова робота', 'Робота за ПК', 'Бліц-тест / запитання', 'Кейс-метод', 'Мозковий штурм', 'Взаємоперевірка', 'Співбесіда', 'Рефлексія', 'Оцінювання', 'Перевірка присутності', 'Проблемне питання', 'Усне опитування', 'Письмово / онлайн', 'Варіанти', 'Перевірка', 'Розсадка, інструкція'];
  const TOPICS = {
    cn: ['Модель OSI та стек TCP/IP', 'IPv4-адресація і розрахунок підмереж VLSM', 'Комутація: VLAN і STP', 'Маршрутизація: статична та OSPF', 'Протоколи DNS, DHCP, NAT', 'Бездротові мережі Wi-Fi 6'],
    os: ['Процеси і потоки', 'Планування процесора: FCFS, SJF, Round Robin', 'Синхронізація: м’ютекси й семафори', 'Віртуальна пам’ять і сторінкова організація', 'Файлові системи NTFS / ext4', 'Командний рядок PowerShell і Bash'],
    inf: ['Системи числення й кодування', 'Алгоритми та блок-схеми', 'Електронні таблиці: формули й діаграми', 'Бази даних і SQL-запити', 'Основи Python: умови та цикли', 'Інформаційна безпека'],
    tspp: ['Життєвий цикл ПЗ і моделі розробки', 'Вимоги та User Stories', 'UML: діаграми класів і послідовностей', 'Git і командна робота', 'Тестування: модульні та інтеграційні тести', 'CI/CD і розгортання веб-застосунку'],
    mzkit: ['Хмарні технології та SaaS', 'Мультимедійні технології', 'Системи підтримки прийняття рішень', 'Технології штучного інтелекту', 'Веб-технології HTML/CSS/JS', 'Технології Big Data']
  };

  function load() { try { const r = JSON.parse(global.localStorage.getItem(KEY) || '[]'); return Array.isArray(r) ? r : []; } catch (e) { return []; } }
  function save(list) { try { global.localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { toast('Не вдалося зберегти план (переповнене сховище)', true); } }
  function upsert(plan) { const list = load(); const i = list.findIndex((p) => p.id === plan.id); plan.updatedAt = new Date().toISOString(); if (i === -1) list.unshift(plan); else list[i] = plan; save(list); return plan; }

  function nextPairFor(courseId) {
    try {
      const ps = SP.TeacherPowerTools.getPowerStore(SP.appStorage); const d = disciplines().find((x) => x.id === courseId);
      const dayNames = ['Неділя', 'Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П’ятниця', 'Субота'];
      const now = new Date();
      for (let add = 0; add < 14; add++) {
        const day = new Date(now); day.setDate(now.getDate() + add);
        const wk = Math.max(1, Math.ceil((((day - new Date(day.getFullYear() - (day.getMonth() < 8 ? 1 : 0), 8, 1)) / 86400000) + 1) / 7));
        const parity = wk % 2 === 1 ? 'odd' : 'even';
        const list = (ps.schedule || []).filter((x) => x.parity === parity && x.day === dayNames[day.getDay()] && (!d || x.course === d.title)).sort((a, b) => a.pairNum - b.pairNum);
        const nm = now.getHours() * 60 + now.getMinutes();
        const pick = list.find((x) => { if (add > 0) return true; const m = String(x.time).match(/(\d{1,2}):(\d{2})/); return m && Number(m[1]) * 60 + Number(m[2]) >= nm; });
        if (pick) return Object.assign({ date: day.toISOString().slice(0, 10) }, pick);
      }
    } catch (e) { /* немає розкладу */ }
    return null;
  }
  function blank(courseId, type) {
    const c = courseId || (disciplines()[0] || {}).id || 'cn';
    const t = TYPES[type] ? type : 'lecture';
    return { id: uid(), courseId: c, group: 'К-41', type: t, topic: (TOPICS[c] || [''])[0], date: new Date().toISOString().slice(0, 10), time: '', room: 'Каб. № 55', duration: 80,
      goals: 'Навчальна: сформувати знання з теми.\nРозвивальна: розвивати алгоритмічне мислення.\nВиховна: виховувати відповідальність і культуру праці.',
      equipment: 'ПК, проєктор, презентація, методичні вказівки', homework: 'Опрацювати конспект, виконати завдання в LMS.',
      stages: TYPES[t].stages.map((s) => ({ name: s[0], min: s[1], method: s[2], note: '' })), runs: [], createdAt: new Date().toISOString() };
  }
  const total = (p) => p.stages.reduce((a, s) => a + (Number(s.min) || 0), 0);
  function fit(p) {
    const sum = total(p); if (!sum) return;
    let acc = 0;
    p.stages.forEach((s, i) => { if (i === p.stages.length - 1) s.min = Math.max(1, p.duration - acc); else { s.min = Math.max(1, Math.round((Number(s.min) || 0) * p.duration / sum)); acc += s.min; } });
  }
  function planHtml(p) {
    const d = disciplines().find((x) => x.id === p.courseId) || { title: p.courseId };
    let t = 0;
    return '<h1 style="text-align:center">План-конспект заняття</h1>' +
      '<p><b>Дисципліна:</b> ' + esc(d.title) + '<br><b>Тема:</b> ' + esc(p.topic) + '<br><b>Вид заняття:</b> ' + esc(TYPES[p.type].label) + ' (' + p.duration + ' хв)<br><b>Група:</b> ' + esc(p.group) +
      ' &nbsp; <b>Дата:</b> ' + new Date(p.date + 'T12:00').toLocaleDateString('uk-UA') + (p.time ? ' &nbsp; <b>Час:</b> ' + esc(p.time) : '') + ' &nbsp; <b>Аудиторія:</b> ' + esc(p.room) + '<br><b>Викладач:</b> Солонинко Наталія Миколаївна, ЦК F3</p>' +
      '<h2>Мета заняття</h2>' + String(p.goals || '').split('\n').filter(Boolean).map((g) => '<p>' + esc(g) + '</p>').join('') +
      '<p><b>Обладнання:</b> ' + esc(p.equipment) + '</p>' +
      '<h2>Хід заняття</h2><table><tr><th>№</th><th>Етап</th><th>Час</th><th>Хв</th><th>Метод</th><th>Зміст / примітки</th></tr>' +
      p.stages.map((s, i) => { const a = t; t += Number(s.min) || 0; return '<tr><td>' + (i + 1) + '</td><td>' + esc(s.name) + '</td><td>' + a + '–' + t + '</td><td>' + s.min + '</td><td>' + esc(s.method) + '</td><td>' + esc(s.note || '') + '</td></tr>'; }).join('') +
      '</table><h2>Домашнє завдання</h2><p>' + esc(p.homework) + '</p><p><br>Викладач ____________ Н. М. Солонинко</p>';
  }

  /* ---------- Редактор ---------- */
  function open(planId, opts) {
    if (!SP.TeacherLms || !SP.TeacherLms.modal) return;
    opts = opts || {};
    let plan = planId ? load().find((p) => p.id === planId) : null;
    if (!plan) { plan = blank(opts.courseId, opts.type); const np = nextPairFor(plan.courseId); if (np) applyPair(plan, np); }
    plan = JSON.parse(JSON.stringify(plan));
    const host = h('div', { class: 'lp-wrap' });
    function applyPair(p, np) { p.date = np.date; p.time = np.time; p.room = np.room || p.room; p.group = np.group || p.group; const t = /лаб/i.test(np.type) ? 'lab' : /практ/i.test(np.type) ? 'practical' : /лекц/i.test(np.type) ? 'lecture' : p.type; if (t !== p.type) { p.type = t; p.stages = TYPES[t].stages.map((s) => ({ name: s[0], min: s[1], method: s[2], note: '' })); } }
    const field = (label, el, cls) => h('label', { class: 'lp-field' + (cls ? ' ' + cls : '') }, [h('span', { text: label }), el]);
    const inp = (key, type, extra) => { const e = h('input', Object.assign({ type: type || 'text', value: plan[key] == null ? '' : plan[key] }, extra || {})); e.addEventListener('input', () => { plan[key] = type === 'number' ? Number(e.value) || 0 : e.value; if (key === 'duration') paintTotals(); }); return e; };
    const ta = (key, rows) => { const e = h('textarea', { rows: rows || 3 }); e.value = plan[key] || ''; e.addEventListener('input', () => { plan[key] = e.value; }); return e; };
    const totals = h('div', { class: 'lp-totals' });
    function paintTotals() {
      const sum = total(plan); const ok = sum === Number(plan.duration);
      totals.textContent = '';
      totals.className = 'lp-totals ' + (ok ? 'is-ok' : sum > plan.duration ? 'is-over' : 'is-under');
      const bar = h('div', { class: 'lp-bar' });
      const palette = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#ef4444', '#84cc16'];
      plan.stages.forEach((s, i) => bar.appendChild(h('span', { title: s.name + ' — ' + s.min + ' хв', style: 'flex:' + Math.max(0.5, Number(s.min) || 0) + ';background:' + palette[i % palette.length] })));
      totals.appendChild(bar);
      totals.appendChild(h('div', { class: 'lp-sum' }, [
        h('span', { text: (ok ? '✅ ' : '⚠️ ') + 'Разом ' + sum + ' хв із ' + plan.duration + (ok ? '' : sum > plan.duration ? ' — перевищення на ' + (sum - plan.duration) + ' хв' : ' — лишилось ' + (plan.duration - sum) + ' хв') }),
        ok ? null : h('button', { type: 'button', class: 'btn btn-small', text: '⚖️ Підігнати під ' + plan.duration + ' хв', onclick: () => { fit(plan); paintStages(); } })
      ]));
    }
    const stagesHost = h('div', { class: 'lp-stages' });
    function paintStages() {
      stagesHost.textContent = '';
      plan.stages.forEach((s, i) => {
        const name = h('input', { type: 'text', class: 'lp-s-name', value: s.name, 'aria-label': 'Назва етапу' }); name.addEventListener('input', () => { s.name = name.value; paintTotals(); });
        const min = h('input', { type: 'number', class: 'lp-s-min', min: '1', max: '240', value: s.min, 'aria-label': 'Хвилин' }); min.addEventListener('input', () => { s.min = Math.max(0, Number(min.value) || 0); paintTotals(); });
        const dl = 'lp-methods';
        const method = h('input', { type: 'text', class: 'lp-s-method', value: s.method, list: dl, 'aria-label': 'Метод' }); method.addEventListener('input', () => { s.method = method.value; });
        const note = h('input', { type: 'text', class: 'lp-s-note', value: s.note || '', placeholder: 'Зміст, запитання, слайди…', 'aria-label': 'Примітка' }); note.addEventListener('input', () => { s.note = note.value; });
        const mv = (d) => { const j = i + d; if (j < 0 || j >= plan.stages.length) return; const t = plan.stages[i]; plan.stages[i] = plan.stages[j]; plan.stages[j] = t; paintStages(); };
        stagesHost.appendChild(h('div', { class: 'lp-stage' }, [
          h('span', { class: 'lp-s-n', text: String(i + 1) }), name, h('span', { class: 'lp-s-minw' }, [min, h('small', { text: 'хв' })]), method, note,
          h('span', { class: 'lp-s-acts' }, [
            h('button', { type: 'button', class: 'lp-ib', title: 'Вище', text: '↑', disabled: i === 0, onclick: () => mv(-1) }),
            h('button', { type: 'button', class: 'lp-ib', title: 'Нижче', text: '↓', disabled: i === plan.stages.length - 1, onclick: () => mv(1) }),
            h('button', { type: 'button', class: 'lp-ib is-del', title: 'Видалити етап', text: '✕', disabled: plan.stages.length < 2, onclick: () => { plan.stages.splice(i, 1); paintStages(); } })
          ])
        ]));
      });
      stagesHost.appendChild(h('button', { type: 'button', class: 'btn btn-small lp-add', text: '＋ Додати етап', onclick: () => { plan.stages.push({ name: 'Новий етап', min: 5, method: 'Пояснення', note: '' }); paintStages(); const all = stagesHost.querySelectorAll('.lp-s-name'); const last = all[all.length - 1]; if (last) { last.focus(); last.select(); } } }));
      paintTotals();
    }
    function paint() {
      host.textContent = '';
      const saved = load();
      const courseSel = h('select', {}, disciplines().map((d) => h('option', { value: d.id, text: d.icon + ' ' + d.code + ' — ' + d.title, selected: d.id === plan.courseId })));
      const topicList = h('datalist', { id: 'lp-topics' }, (TOPICS[plan.courseId] || []).map((t) => h('option', { value: t })));
      const topic = inp('topic', 'text', { list: 'lp-topics', placeholder: 'Тема заняття' });
      courseSel.addEventListener('change', () => { plan.courseId = courseSel.value; if (!plan.topic || Object.keys(TOPICS).some((k) => (TOPICS[k] || []).indexOf(plan.topic) !== -1)) plan.topic = (TOPICS[plan.courseId] || [''])[0]; paint(); });
      const typeBar = h('div', { class: 'lp-types', role: 'radiogroup', 'aria-label': 'Вид заняття' }, Object.keys(TYPES).map((k) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(plan.type === k), class: 'lp-type' + (plan.type === k ? ' is-on' : ''), text: TYPES[k].ico + ' ' + TYPES[k].label, onclick: () => {
        if (plan.type === k) return;
        plan.type = k; plan.stages = TYPES[k].stages.map((s) => ({ name: s[0], min: s[1], method: s[2], note: '' })); if (plan.duration !== 80) fit(plan); paint();
      } })));
      const loadSel = h('select', { class: 'lp-load', 'aria-label': 'Збережені плани' }, [h('option', { value: '', text: '📂 Мої плани (' + saved.length + ')' })].concat(saved.map((p) => { const d = disciplines().find((x) => x.id === p.courseId); return h('option', { value: p.id, text: (d ? d.code : '') + ' • ' + p.date + ' • ' + p.topic }); })));
      loadSel.addEventListener('change', () => { const p = load().find((x) => x.id === loadSel.value); if (p) { plan = JSON.parse(JSON.stringify(p)); paint(); } });
      host.appendChild(h('div', { class: 'lp-toolbar' }, [
        loadSel,
        h('button', { type: 'button', class: 'btn btn-small', text: '🆕 Новий', onclick: () => { plan = blank(plan.courseId, plan.type); paint(); } }),
        h('button', { type: 'button', class: 'btn btn-small', title: 'Підставити дату, час, групу й аудиторію з розкладу', text: '📅 Наступна пара', onclick: () => { const np = nextPairFor(plan.courseId); if (!np) { toast('У розкладі немає найближчої пари з цієї дисципліни', true); return; } applyPair(plan, np); paint(); toast('Підставлено: ' + np.day + ', ' + np.pairNum + ' пара, ' + np.time + ' • ' + np.group, false); } }),
        plan.runs && plan.runs.length ? h('span', { class: 'lp-runs', text: '▶ Проведено: ' + plan.runs.length }) : null
      ]));
      host.appendChild(typeBar);
      host.appendChild(h('div', { class: 'lp-grid' }, [
        field('Дисципліна', courseSel, 'is-wide'), field('Тема', h('span', { class: 'lp-topicw' }, [topic, topicList]), 'is-wide'),
        field('Група', inp('group')), field('Дата', inp('date', 'date')), field('Час', inp('time', 'text', { placeholder: '08:30–09:50' })), field('Аудиторія', inp('room')), field('Тривалість, хв', inp('duration', 'number', { min: '10', max: '240' }))
      ]));
      host.appendChild(h('h4', { class: 'lp-h', text: 'Хід заняття' }));
      host.appendChild(totals);
      host.appendChild(stagesHost);
      host.appendChild(h('datalist', { id: 'lp-methods' }, METHODS.map((m) => h('option', { value: m }))));
      host.appendChild(h('div', { class: 'lp-grid2' }, [field('Мета заняття', ta('goals', 3)), field('Обладнання', ta('equipment', 3)), field('Домашнє завдання', ta('homework', 3))]));
      paintStages();
    }
    paint();
    const validate = () => { if (!String(plan.topic || '').trim()) { toast('Вкажіть тему заняття', true); return false; } return true; };
    SP.TeacherLms.modal('🗓️ План заняття', [host], [
      { label: '💾 Зберегти', keepOpen: true, onClick: () => { if (!validate()) return false; upsert(plan); toast('План «' + plan.topic + '» збережено 💾', false); return undefined; } },
      { label: '📘 У Word', onClick: () => { if (!validate()) return false; upsert(plan); if (SP.WordProcessor) { SP.WordProcessor.createDocument('План заняття — ' + plan.topic, planHtml(plan), true); if (global.location.hash === '#/docs' && SP.appRoute) SP.appRoute(); } return undefined; } },
      { label: '⬇️ .docx', keepOpen: true, onClick: () => { if (!validate()) return false; upsert(plan); if (SP.DocxExport) { const r = SP.DocxExport.download({ title: 'План заняття — ' + plan.topic, html: planHtml(plan) }); toast('Збережено ' + r.name, false); } return undefined; } },
      { label: '▶ Провести заняття', primary: true, onClick: () => { if (!validate()) return false; upsert(plan); global.setTimeout(() => run(plan.id), 60); return undefined; } }
    ], { wide: true });
  }

  /* ---------- Режим проведення ---------- */
  let runEl = null;
  function beep(freq, dur) {
    try {
      const AC = global.AudioContext || global.webkitAudioContext; if (!AC) return;
      const ac = beep.ac || (beep.ac = new AC()); const o = ac.createOscillator(); const g = ac.createGain();
      o.frequency.value = freq || 880; o.type = 'sine'; g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.18, ac.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + (dur || 0.35));
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + (dur || 0.35) + 0.05);
    } catch (e) { /* звук недоступний */ }
  }
  const mmss = (s) => { const neg = s < 0; s = Math.abs(Math.round(s)); return (neg ? '+' : '') + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  function run(planId) {
    const plan = load().find((p) => p.id === planId); if (!plan || runEl) return;
    const d = disciplines().find((x) => x.id === plan.courseId) || { title: '', icon: '📘' };
    const st = { i: 0, stageStart: Date.now(), pausedAt: 0, pausedTotal: 0, extra: 0, actual: plan.stages.map(() => 0), alerted: false, startedAt: Date.now() };
    const elapsed = () => ((st.pausedAt || Date.now()) - st.stageStart - st.pausedTotal) / 1000;
    const big = h('div', { class: 'lr-time' }); const name = h('div', { class: 'lr-stage' }); const meta = h('div', { class: 'lr-meta' });
    const ring = h('div', { class: 'lr-ring' }, [big]);
    const list = h('ol', { class: 'lr-list' }); const overall = h('div', { class: 'lr-overall' }, [h('span')]); const overallTxt = h('div', { class: 'lr-overall-txt' });
    const pauseBtn = h('button', { type: 'button', class: 'lr-btn', text: '⏸ Пауза' });
    const nextBtn = h('button', { type: 'button', class: 'lr-btn is-primary', text: '⏭ Наступний етап' });
    const plusBtn = h('button', { type: 'button', class: 'lr-btn', text: '＋1 хв' });
    const endBtn = h('button', { type: 'button', class: 'lr-btn is-end', text: '⏹ Завершити' });
    const paintList = () => {
      list.textContent = '';
      plan.stages.forEach((s, i) => list.appendChild(h('li', { class: i < st.i ? 'is-done' : i === st.i ? 'is-now' : '' }, [h('span', { text: s.name }), h('small', { text: i < st.i ? mmss(st.actual[i]) + ' / ' + s.min + ' хв' : s.min + ' хв' })])));
    };
    const tick = () => {
      if (!runEl) return;
      const s = plan.stages[st.i]; const plannedSec = (Number(s.min) || 0) * 60 + st.extra;
      const left = plannedSec - elapsed();
      big.textContent = mmss(left);
      ring.style.setProperty('--p', Math.max(0, Math.min(100, (elapsed() / Math.max(1, plannedSec)) * 100)).toFixed(1));
      runEl.classList.toggle('is-over', left < 0); runEl.classList.toggle('is-warn', left >= 0 && left < 60); runEl.classList.toggle('is-paused', !!st.pausedAt);
      if (left < 0 && !st.alerted) { st.alerted = true; beep(660, 0.25); global.setTimeout(() => beep(880, 0.35), 280); }
      const doneSec = st.actual.slice(0, st.i).reduce((a, b) => a + b, 0) + Math.max(0, elapsed());
      const plannedAll = total(plan) * 60;
      overall.firstChild.style.width = Math.min(100, doneSec / Math.max(1, plannedAll) * 100).toFixed(1) + '%';
      overallTxt.textContent = 'Минуло ' + mmss(doneSec) + ' з ' + total(plan) + ':00 • етап ' + (st.i + 1) + ' з ' + plan.stages.length;
    };
    const paintStage = () => {
      const s = plan.stages[st.i];
      name.textContent = s.name;
      meta.textContent = [s.method, s.note].filter(Boolean).join(' • ') || ' ';
      nextBtn.textContent = st.i === plan.stages.length - 1 ? '🏁 Завершити заняття' : '⏭ ' + plan.stages[st.i + 1].name;
      paintList(); tick();
    };
    const next = () => {
      st.actual[st.i] = Math.max(0, elapsed());
      if (st.i >= plan.stages.length - 1) { finish(); return; }
      st.i++; st.stageStart = Date.now(); st.pausedTotal = 0; st.extra = 0; st.alerted = false; if (st.pausedAt) st.pausedAt = Date.now();
      beep(988, 0.18); paintStage();
    };
    const togglePause = () => { if (st.pausedAt) { st.pausedTotal += Date.now() - st.pausedAt; st.pausedAt = 0; pauseBtn.textContent = '⏸ Пауза'; } else { st.pausedAt = Date.now(); pauseBtn.textContent = '▶ Продовжити'; } tick(); };
    const close = () => { if (!runEl) return; global.clearInterval(timer); doc.removeEventListener('keydown', onKey, true); runEl.remove(); runEl = null; };
    function finish() {
      if (st.i < plan.stages.length && !st.actual[st.i]) st.actual[st.i] = Math.max(0, elapsed());
      const totalAct = st.actual.reduce((a, b) => a + b, 0);
      const list2 = load(); const p = list2.find((x) => x.id === plan.id);
      if (p) { p.runs = (p.runs || []).concat([{ at: new Date().toISOString(), actualSec: st.actual.map(Math.round), totalSec: Math.round(totalAct) }]); save(list2); }
      close();
      const rows = plan.stages.map((s, i) => { const a = Math.round(st.actual[i] / 60 * 10) / 10; const diff = Math.round((st.actual[i] - s.min * 60) / 60); return h('tr', {}, [h('td', { text: s.name }), h('td', { text: s.min + ' хв' }), h('td', { text: a + ' хв' }), h('td', { class: diff > 1 ? 'lr-bad' : diff < -1 ? 'lr-good' : '', text: diff === 0 ? '≈' : (diff > 0 ? '+' : '') + diff + ' хв' })]); });
      SP.TeacherLms.modal('🏁 Заняття завершено', [
        h('p', { text: d.icon + ' ' + d.title + ' — «' + plan.topic + '». Фактична тривалість: ' + mmss(totalAct) + ' із ' + total(plan) + ':00 запланованих.' }),
        h('table', { class: 'lr-sum' }, [h('tr', {}, ['Етап', 'План', 'Факт', 'Різниця'].map((t) => h('th', { text: t })))].concat(rows))
      ], [{ label: '🗓️ Відкрити план', onClick: () => { global.setTimeout(() => open(plan.id), 50); } }].concat(SP.PairLog ? [{ label: '⏱️ Зарахувати у вичитку', onClick: () => {
        const kind = plan.type === 'control' ? 'control' : plan.type;
        const r = SP.PairLog.quickAdd(plan.courseId, { date: plan.date || new Date().toISOString().slice(0, 10), time: plan.time || '', group: plan.group, kind: kind, topic: plan.topic, source: 'lesson', note: 'Проведено за планом заняття' });
        toast(r && r.dup ? 'Ця пара вже є у вичитці' : 'Пару «' + plan.topic + '» зараховано у вичитку ✅', !!(r && r.dup));
      } }] : []).concat([{ label: 'Готово', primary: true }]));
      toast('Заняття завершено: ' + mmss(totalAct) + ' 🏁', false);
    }
    const onKey = (e) => {
      if (!runEl) return;
      if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); e.stopPropagation(); togglePause(); }
      else if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); e.stopPropagation(); next(); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); st.extra += 60; st.alerted = false; tick(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); }
    };
    pauseBtn.addEventListener('click', togglePause); nextBtn.addEventListener('click', next);
    plusBtn.addEventListener('click', () => { st.extra += 60; st.alerted = false; tick(); }); endBtn.addEventListener('click', finish);
    runEl = h('div', { class: 'lr-overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Проведення заняття' }, [
      h('div', { class: 'lr-head' }, [h('span', { class: 'lr-course', text: d.icon + ' ' + d.title + ' • ' + plan.group + ' • ' + TYPES[plan.type].label }), h('strong', { class: 'lr-topic', text: plan.topic }), h('button', { type: 'button', class: 'lr-x', title: 'Завершити (Esc)', text: '✕', onclick: finish })]),
      h('div', { class: 'lr-body' }, [
        h('div', { class: 'lr-center' }, [name, ring, meta, h('div', { class: 'lr-ctrls' }, [pauseBtn, plusBtn, nextBtn, endBtn]), h('div', { class: 'lr-keys', text: 'Пробіл — пауза • → — наступний етап • + — додати хвилину • Esc — завершити' })]),
        h('div', { class: 'lr-side' }, [h('b', { text: 'Етапи заняття' }), list])
      ]),
      h('div', { class: 'lr-foot' }, [overall, overallTxt])
    ]);
    doc.body.appendChild(runEl);
    doc.addEventListener('keydown', onKey, true);
    const timer = global.setInterval(tick, 250);
    paintStage();
    global.requestAnimationFrame(() => runEl && runEl.classList.add('is-open'));
  }

  SP.LessonPlanner = { open: open, run: run, load: load, TYPES: TYPES, planHtml: planHtml, nextPairFor: nextPairFor, isRunning: () => !!runEl };
})(window);
