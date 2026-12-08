/**
 * modules/settingsCenter.js — [Settings Subsystem] Єдині налаштування платформи (SP.Prefs) і Центр налаштувань у стилі Windows 11.
 * Розділи: Персоналізація • Зима і свята • Анімації й переходи • Сповіщення і звуки • Запуск і кабінети • Дані • Про систему.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41, власник проєкту StudyPlanner).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const KEY = 'studyplanner.prefs';

  /* ---------- Сезон: зимовий режим вмикається сам з 1 грудня до 20 січня ---------- */
  function isWinterSeason(d) {
    const now = d || new Date();
    const m = now.getMonth(); const day = now.getDate();
    return m === 11 || (m === 0 && day <= 20);
  }

  const DEFAULTS = {
    winter: { enabled: null, snow: true, intensity: 'medium', garland: true, hat: true, greeting: 'daily', interactive: true, sound: true, frost: true },
    motion: { transitions: 'cinematic', reduce: false },
    ui: { fontScale: 100, density: 'comfortable', corners: 'rounded', clickSound: false, toastSec: 4, startPage: '', glass: true, autoLock: 0, dnd: false, contrast: false, easyRead: false, bigFocus: false }
  };

  function deepMerge(base, over) {
    const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    Object.keys(over || {}).forEach((k) => {
      if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && base[k] && typeof base[k] === 'object') out[k] = deepMerge(base[k], over[k]);
      else out[k] = over[k];
    });
    return out;
  }
  let cache = null;
  function load() {
    if (cache) return cache;
    let saved = {};
    try { saved = JSON.parse(global.localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }
    cache = deepMerge(DEFAULTS, saved);
    return cache;
  }
  function persist() { try { global.localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) {} }
  function get(path) {
    const parts = String(path).split('.');
    let cur = load();
    for (let i = 0; i < parts.length; i++) { if (cur == null) return undefined; cur = cur[parts[i]]; }
    return cur;
  }
  function set(path, value) {
    const parts = String(path).split('.');
    let cur = load();
    for (let i = 0; i < parts.length - 1; i++) { if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {}; cur = cur[parts[i]]; }
    cur[parts[parts.length - 1]] = value;
    persist();
    applyUi();
    try { global.dispatchEvent(new CustomEvent('sp:prefs', { detail: { path: path, value: value } })); } catch (e) {}
  }
  function winterOn() {
    const v = get('winter.enabled');
    return v === null || v === undefined ? isWinterSeason() : Boolean(v);
  }
  function reset() { cache = deepMerge(DEFAULTS, {}); persist(); applyUi(); try { global.dispatchEvent(new CustomEvent('sp:prefs', { detail: { path: '*' } })); } catch (e) {} }

  /** Застосовує налаштування інтерфейсу до <html> */
  function applyUi() {
    if (!doc) return;
    const root = doc.documentElement;
    const p = load();
    root.style.setProperty('--sp-font-scale', String((Number(p.ui.fontScale) || 100) / 100));
    root.style.fontSize = (Number(p.ui.fontScale) || 100) === 100 ? '' : (Number(p.ui.fontScale) || 100) + '%';
    root.setAttribute('data-density', p.ui.density === 'compact' ? 'compact' : 'comfortable');
    root.setAttribute('data-corners', p.ui.corners || 'rounded');
    root.setAttribute('data-transitions', p.motion.reduce ? 'off' : (p.motion.transitions || 'cinematic'));
    root.setAttribute('data-glass', p.ui.glass === false ? 'off' : 'on');
    root.toggleAttribute('data-contrast', Boolean(p.ui.contrast));
    root.toggleAttribute('data-easyread', Boolean(p.ui.easyRead));
    root.toggleAttribute('data-bigfocus', Boolean(p.ui.bigFocus));
    root.toggleAttribute('data-winter', winterOn());
    root.toggleAttribute('data-frost', winterOn() && p.winter.frost !== false);
  }

  /* ---------- Звук кліку (тихий, WebAudio) ---------- */
  let actx = null;
  function audio() { if (!actx) { const AC = global.AudioContext || global.webkitAudioContext; if (AC) actx = new AC(); } return actx; }
  function tick() {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(); const g = a.createGain();
    o.type = 'triangle'; o.frequency.value = 1320;
    g.gain.setValueAtTime(0.035, a.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.06);
    o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + 0.07);
  }
  if (doc) {
    doc.addEventListener('click', (e) => {
      if (!get('ui.clickSound')) return;
      if (e.target.closest && e.target.closest('button, .btn, a[href], [role="tab"], [role="switch"]')) tick();
    }, true);
  }

  /* ==========================================================================
     Центр налаштувань (модальне вікно в стилі Windows 11)
     ========================================================================== */
  const SECTIONS = [
    { id: 'personal', ico: 'paint', title: 'Персоналізація', sub: 'Тема, шрифт, щільність, кути' },
    { id: 'winter', ico: 'snowflake', title: 'Зима і свята', sub: 'Сніг, гірлянда, привітання, салют' },
    { id: 'motion', ico: 'fireworks', title: 'Анімації й переходи', sub: 'Кінематографічні переходи, швидкодія' },
    { id: 'notify', ico: 'bell', title: 'Сповіщення і звуки', sub: 'Звук кліку, тривалість повідомлень' },
    { id: 'start', ico: 'home', title: 'Запуск і кабінети', sub: 'Блокування, стартова сторінка, OOBE' },
    { id: 'data', ico: 'files', title: 'Дані й пам’ять', sub: 'Сховище, експорт, скидання' },
    { id: 'about', ico: 'settings', title: 'Про систему', sub: 'Версія v7.4.2 (build 754) RS8' }
  ];
  let activeSection = 'personal';

  function h(tag, attrs, kids) { return SP.DOM.h(tag, attrs, kids); }
  function icon(id, size) { return SP.AppIcons && SP.AppIcons.has(id) ? SP.AppIcons.el(id, size) : h('span', { text: '⚙️' }); }

  function toggle(path, label, desc, onChange) {
    const on = path === 'winter.enabled' ? winterOn() : Boolean(get(path));
    const btn = h('button', { type: 'button', class: 'sc-switch' + (on ? ' is-on' : ''), role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-label': label });
    btn.appendChild(h('span', { class: 'sc-switch-knob' }));
    btn.addEventListener('click', () => {
      const nv = !(btn.getAttribute('aria-checked') === 'true');
      set(path, nv);
      btn.classList.toggle('is-on', nv); btn.setAttribute('aria-checked', nv ? 'true' : 'false');
      if (onChange) onChange(nv);
    });
    return h('div', { class: 'sc-row' }, [h('div', { class: 'sc-row-text' }, [h('strong', { text: label }), desc ? h('span', { text: desc }) : null]), btn]);
  }
  function choice(path, label, desc, options, onChange) {
    const cur = String(get(path));
    const seg = h('div', { class: 'sc-seg', role: 'radiogroup', 'aria-label': label }, options.map((o) => h('button', {
      type: 'button', class: 'sc-seg-btn' + (String(o[0]) === cur ? ' is-on' : ''), role: 'radio', 'aria-checked': String(o[0]) === cur ? 'true' : 'false', text: o[1],
      onclick: (e) => {
        set(path, typeof o[0] === 'number' ? o[0] : o[0]);
        seg.querySelectorAll('.sc-seg-btn').forEach((b) => { b.classList.remove('is-on'); b.setAttribute('aria-checked', 'false'); });
        e.currentTarget.classList.add('is-on'); e.currentTarget.setAttribute('aria-checked', 'true');
        if (onChange) onChange(o[0]);
      }
    })));
    return h('div', { class: 'sc-row sc-row-col' }, [h('div', { class: 'sc-row-text' }, [h('strong', { text: label }), desc ? h('span', { text: desc }) : null]), seg]);
  }
  function card(title, kids) { return h('section', { class: 'sc-card' }, [title ? h('h3', { text: title }) : null].concat(kids)); }

  function buildSection(id, opts) {
    const W = SP.Winter;
    if (id === 'personal') {
      const themes = SP.THEME_GALLERY || [];
      const curTheme = SP.ThemeEngine ? SP.ThemeEngine.getThemeId() : '';
      return [
        card('Тема оформлення', [h('div', { class: 'sc-theme-grid' }, themes.slice(0, 12).map((t) => h('button', {
          type: 'button', class: 'sc-theme' + (t.id === curTheme ? ' is-on' : ''), title: t.name || t.id,
          onclick: (e) => { if (SP.ThemeEngine) SP.ThemeEngine.selectTheme(t.id); e.currentTarget.parentNode.querySelectorAll('.sc-theme').forEach((b) => b.classList.remove('is-on')); e.currentTarget.classList.add('is-on'); }
        }, [h('span', { class: 'sc-theme-img', style: 'background-image:url("' + (t.thumb || t.photo || '') + '")' }), h('span', { class: 'sc-theme-name', text: t.name || t.id })])))]),
        card('Текст і розміщення', [
          choice('ui.fontScale', 'Розмір тексту', 'Масштаб шрифтів усієї платформи', [[90, 'Менший'], [100, 'Стандарт'], [110, 'Більший'], [120, 'Великий']]),
          choice('ui.density', 'Щільність', 'Компактний режим вміщує більше даних у таблицях', [['comfortable', 'Комфортна'], ['compact', 'Компактна']]),
          choice('ui.corners', 'Форма кутів', '', [['rounded', 'Заокруглені'], ['soft', 'М’які'], ['sharp', 'Прямі']]),
          toggle('ui.glass', 'Ефект «скла» (Mica / Acrylic)', 'Напівпрозорі панелі з розмиттям фону')
        ]),
        card('♿ Доступність', [
          toggle('ui.contrast', 'Висока контрастність', 'Чорний текст на білому, чіткі рамки, без прозорості й фото-шпалер — для слабкого зору та проєктора'),
          toggle('ui.easyRead', 'Легке читання', 'Збільшені інтервали між літерами, словами й рядками, підкреслені посилання — зручніше при дислексії'),
          toggle('ui.bigFocus', 'Помітний фокус клавіатури', 'Товста кольорова рамка навколо елемента, вибраного клавішею Tab')
        ])
      ];
    }
    if (id === 'winter') {
      const st = W ? W.status() : {};
      return [
        h('div', { class: 'sc-winter-hero' }, [
          h('div', { class: 'sc-winter-icons' }, ['xmas_tree', 'star', 'gift', 'bells', 'snowflake', 'didukh'].map((i) => icon(i, 44))),
          h('div', {}, [h('strong', { text: 'Христос Народився! 🎄' }), h('span', { text: st.countdown || 'Веселих свят і щасливого Нового року!' })])
        ]),
        card('Зимовий режим', [
          toggle('winter.enabled', 'Зимовий святковий режим', 'Сніг, гірлянда, шапочка на логотипі та іній на картках. Сам вмикається з 1 грудня до 20 січня', () => { if (W) W.sync(); }),
          toggle('winter.snow', 'Сніжна анімація', 'Падаючі сніжинки з вітром і паралаксом', () => { if (W) W.sync(); }),
          choice('winter.intensity', 'Сила снігопаду', '', [['light', '🌨 Легкий'], ['medium', '❄️ Помірний'], ['blizzard', '🌬 Хуртовина']], () => { if (W) W.sync(); }),
          toggle('winter.interactive', 'Сніг реагує на курсор', 'Сніжинки розлітаються від миші'),
          toggle('winter.garland', 'Гірлянда під заголовком', 'Мерехтливі вогники різних кольорів', () => { if (W) W.sync(); }),
          toggle('winter.hat', 'Святкова шапочка на логотипі', '', () => { if (W) W.sync(); }),
          toggle('winter.frost', 'Іній на картках', 'Легкий сніговий кант на панелях кабінетів', () => { applyUi(); }),
          choice('winter.greeting', 'Святкове привітання', 'Коли показувати вітальну листівку', [['daily', 'Раз на день'], ['session', 'Кожен вхід'], ['never', 'Не показувати']]),
          toggle('winter.sound', 'Святкові звуки', 'Дзвіночок при вмиканні снігу, «Щедрик» у листівці')
        ]),
        h('div', { class: 'sc-actions' }, [
          h('button', { type: 'button', class: 'btn btn-primary', text: '🎄 Показати привітання', onclick: () => { close(); if (W) W.showGreeting(true); } }),
          h('button', { type: 'button', class: 'btn', text: '🎆 Салют', onclick: () => { if (W) W.fireworks(4500); } }),
          h('button', { type: 'button', class: 'btn', text: '🎵 Щедрик', onclick: () => { if (W) W.playShchedryk(); } })
        ])
      ];
    }
    if (id === 'motion') {
      const perfTurbo = SP.ThemeEngine && SP.ThemeEngine.getConfig() && SP.ThemeEngine.getConfig().perfMode === 'turbo';
      return [
        card('Переходи між розділами', [
          choice('motion.transitions', 'Стиль переходів', 'Як змінюються сторінки й вкладки кабінетів', [['cinematic', '🎬 Кінематографічні'], ['soft', '🌫 М’які'], ['slide', '➡️ Ковзання'], ['off', '⏹ Без анімації']]),
          h('div', { class: 'sc-preview', 'aria-hidden': 'true' }, [h('div', { class: 'sc-preview-page' }, [h('i'), h('i'), h('i')])]),
          h('button', { type: 'button', class: 'btn btn-small', text: '▶ Переглянути перехід', onclick: (e) => { const pv = e.currentTarget.previousSibling; pv.classList.remove('is-play'); void pv.offsetWidth; pv.classList.add('is-play'); } }),
          toggle('motion.reduce', 'Зменшити рух', 'Вимикає переходи та сніг для чутливих до анімації')
        ]),
        card('Швидкодія', [
          h('div', { class: 'sc-row' }, [h('div', { class: 'sc-row-text' }, [h('strong', { text: 'Турбо-режим' }), h('span', { text: 'Вимикає важкі ефекти фону для слабких ПК' })]),
            h('button', { type: 'button', class: 'sc-switch' + (perfTurbo ? ' is-on' : ''), role: 'switch', 'aria-checked': perfTurbo ? 'true' : 'false', 'aria-label': 'Турбо-режим', onclick: (e) => { if (SP.ThemeEngine) SP.ThemeEngine.togglePerfMode(); const on = SP.ThemeEngine.getConfig().perfMode === 'turbo'; e.currentTarget.classList.toggle('is-on', on); e.currentTarget.setAttribute('aria-checked', on ? 'true' : 'false'); } }, [h('span', { class: 'sc-switch-knob' })])])
        ])
      ];
    }
    if (id === 'notify') {
      return [card('Звуки й повідомлення', [
        toggle('ui.dnd', '🌙 Не турбувати', 'Спливаючі повідомлення не показуються (крім помилок) — усе зберігається в Центрі сповіщень', () => { if (SP.Shell && SP.Shell.refreshBadge) SP.Shell.refreshBadge(); }),
        toggle('ui.clickSound', 'Тихий звук кліку', 'Легке «тік» при натисканні кнопок'),
        choice('ui.toastSec', 'Тривалість спливаючих повідомлень', '', [[3, '3 с'], [4, '4 с'], [6, '6 с'], [9, '9 с']]),
        h('div', { class: 'sc-actions' }, [h('button', { type: 'button', class: 'btn btn-small', text: '🔔 Тестове повідомлення', onclick: () => SP.DOM.toast('Так виглядає сповіщення StudyPlanner ✨', false) })])
      ])];
    }
    if (id === 'start') {
      const roles = [['teacher', '👩‍🏫 Викладач'], ['owner', '👑 Власник'], ['student', '🎓 Студент']];
      return [
        card('Екран блокування', [choice('ui.autoLock', 'Автоматичне блокування', 'Показувати екран блокування з годинником після бездіяльності. Вручну — Alt+L або 🔒 у меню «Пуск»', [[0, 'Ніколи'], [5, '5 хв'], [15, '15 хв'], [30, '30 хв']]), h('div', { class: 'sc-actions' }, [h('button', { type: 'button', class: 'btn btn-small', text: '🔒 Заблокувати зараз', onclick: () => { close(); if (SP.Shell) SP.Shell.lock(); } })])]),
        card('Стартова сторінка', [choice('ui.startPage', 'Що відкривати при запуску', '', [['', '🎓 Кабінет студента'], ['teacher', '👩‍🏫 Кабінет викладача'], ['owner', '👑 Кабінет власника'], ['docs', '📘 Word']])]),
        card('Майстер першого запуску (OOBE)', [h('p', { class: 'sc-muted', text: 'Пройдіть налаштування заново для потрібної ролі — з вибором теми, зимового режиму та переходів.' }),
          h('div', { class: 'sc-actions' }, roles.map((r) => h('button', { type: 'button', class: 'btn btn-small', text: '▶ ' + r[1], onclick: () => { close(); const target = r[0] === 'student' ? '#/' : '#/' + r[0]; if (global.location.hash !== target) global.location.hash = target; setTimeout(() => { if (SP.WelcomeSplash && SP.WelcomeSplash.openWizard) SP.WelcomeSplash.openWizard(r[0]); }, 450); } })))])
      ];
    }
    if (id === 'data') {
      let used = 0; const rows = [];
      try { for (let i = 0; i < global.localStorage.length; i++) { const k = global.localStorage.key(i); const v = global.localStorage.getItem(k) || ''; used += (k.length + v.length) * 2; if (k.indexOf('studyplanner') === 0) rows.push([k, (k.length + v.length) * 2]); } } catch (e) {}
      rows.sort((a, b) => b[1] - a[1]);
      const pct = Math.min(100, used / (5 * 1024 * 1024) * 100);
      const kb = (n) => (n / 1024).toFixed(n > 10240 ? 0 : 1) + ' КБ';
      return [
        card('Сховище браузера', [
          h('div', { class: 'sc-storage' }, [h('div', { class: 'sc-storage-bar' }, [h('span', { style: 'width:' + pct.toFixed(1) + '%' })]), h('span', { text: kb(used) + ' з ~5 МБ (' + pct.toFixed(1) + '%)' })]),
          h('div', { class: 'sc-storage-list' }, rows.slice(0, 6).map((r) => h('div', {}, [h('code', { text: r[0].replace('studyplanner.', '') }), h('span', { text: kb(r[1]) })])))
        ]),
        card('Повна резервна копія платформи', [
          h('p', { class: 'sc-muted', text: 'Усі дані StudyPlanner в одному файлі: журнал оцінок і відвідуваності, призначення, документи Word, презентації, розклад, календар, налаштування. Відновлення — з вибором, що саме повернути.' }),
          h('div', { class: 'sc-actions' }, [
            h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '💾 Завантажити повну копію', onclick: () => { const r = fullBackupDownload(); SP.DOM.toast('Резервну копію збережено: ' + r.count + ' розділів, ' + kb(r.bytes) + ' 💾', false); } }),
            h('button', { type: 'button', class: 'btn btn-small', text: '♻️ Відновити з копії…', onclick: () => fullBackupRestore() })
          ])
        ]),
        card('Налаштування', [h('div', { class: 'sc-actions' }, [
          h('button', { type: 'button', class: 'btn btn-small', text: '⬇ Експорт налаштувань', onclick: () => { const blob = new Blob([JSON.stringify(load(), null, 2)], { type: 'application/json' }); const a = doc.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'studyplanner-settings.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); } }),
          h('button', { type: 'button', class: 'btn btn-small', text: '⬆ Імпорт…', onclick: () => { const inp = doc.createElement('input'); inp.type = 'file'; inp.accept = '.json'; inp.onchange = () => { const f = inp.files[0]; if (!f) return; f.text().then((t) => { try { cache = deepMerge(DEFAULTS, JSON.parse(t)); persist(); applyUi(); if (SP.Winter) SP.Winter.sync(); SP.DOM.toast('Налаштування імпортовано ✅', false); render(); } catch (e) { SP.DOM.toast('Файл не схожий на налаштування StudyPlanner', true); } }); }; inp.click(); } }),
          h('button', { type: 'button', class: 'btn btn-small btn-danger', text: '↺ Скинути налаштування', onclick: () => { reset(); if (SP.Winter) SP.Winter.sync(); SP.DOM.toast('Налаштування скинуто до стандартних', false); render(); } })
        ])])
      ];
    }
    return [card('', [
      h('div', { class: 'sc-about' }, [icon('home', 64), h('div', {}, [h('strong', { text: 'StudyPlanner v7.4.2 (build 754) RS8' }), h('span', { text: 'Release 8 • Кабінети викладача, власника і студента • Word • PowerPoint • Paint • LMS' }), h('span', { text: 'Автор: Максим Ковалишин (К-41) • © 2026' })])]),
      h('ul', { class: 'sc-list' }, [
        'v7.4.2: Вичитка пар — журнал проведених пар, автозаповнення з розкладу, заміни й перенесення, прогноз виконання плану, звіти Word / .docx / Excel',
        'v7.4.2: Зарахування пари з режиму «Провести заняття», віджет «Вичитка», нагадування про невнесені пари; альбомна орієнтація .docx',
        'v7.4.0: Віджети (Alt+W) — наступна пара з відліком, розклад, терміни, ризик-радар, група, фокус-таймер, нотатка, свята',
        'v7.4.0: План заняття — етапи, шаблони, експорт у Word / .docx та режим «Провести заняття» з таймером етапів',
        'v7.4.0: Ризик-радар студентів — індекс ризику, причини, лист студенту, індивідуальний план, звіт .docx',
        'v7.3.8: Тести 2.0 — 5 типів питань, бали, перемішування, аналітика по питаннях',
        'v7.3.8: Звіт за семестр у Word / .docx з графіками; аудит і здоров’я даних у кабінеті власника',
        'v7.3.8: Кабінет студента — «Мій тиждень»; доступність: контраст, легке читання, помітний фокус',
        'v7.3.7: Календар викладача — пари, терміни, заняття, заходи, свята і власні події, експорт .ics',
        'v7.3.7: Імпорт студентів і оцінок з Excel (.xlsx) / CSV з переглядом і скасуванням',
        'v7.3.7: Повна резервна копія платформи з вибірковим відновленням; довідка гарячих клавіш «?»',
        'v7.3.4: Журнал відвідуваності (✓ / Н / З / П) з автоматичним оновленням «Зони ризику»',
        'v7.3.4: Справжній Excel (.xlsx) — журнал оцінок і відвідуваності з кольорами та формулами',
        'v7.3.4: Word — вкладка «Розсилки»: листи батькам, грамоти, запрошення для кожного студента',
        'v7.3.4: Кабінет студента — панель «Мій прогрес»',
        'v7.3.2: Paint — «Ефекти» з живим переглядом (12 фільтрів, яскравість, контраст, розмиття, віньєтка, сніг)',
        'v7.3.2: PowerPoint — вікно для глядачів на другому екрані, синхронізоване з доповідачем',
        'v7.3.2: Word — колонтитули і «Сторінка X з Y» у .docx і друці, вкладені списки при відкритті .docx',
        'v7.3.2: «Пуск» — закріплення, перетягування, «Усі програми»; режим «Не турбувати»',
        'RS8: меню «Пуск» (Alt+S) з пошуком програм, файлів і студентів',
        'RS8: Центр сповіщень (Alt+N) зі швидкими налаштуваннями та календарем',
        'RS8: Екран блокування (Alt+L) і автоблокування',
        'RS8: Word зберігає і відкриває справжні файли .docx',
        'RS8: PowerPoint — режим доповідача та репетиція часу',
        'Зимовий святковий режим: сніг, гірлянда, листівка «Христос Народився!», салют і «Щедрик»',
        'Кінематографічні переходи між розділами (View Transitions)',
        'Новий Центр налаштувань і крок «Святковий настрій» в OOBE',
        'Святкові шаблони Word, теми PowerPoint і штампи Paint',
        'Окремі графи оцінок, повна група К-41, «Потребує уваги»'
      ].map((t) => h('li', { text: t })))
    ])];
  }

  /* ---------- Повна резервна копія (усі ключі studyplanner.*) ---------- */
  const KEY_NAMES = {
    'studyplanner.teacherData': '👩‍🏫 Кабінет викладача: студенти, оцінки, графи, відвідуваність, календар',
    'studyplanner.lms': '📚 Призначення, здачі, історія оцінок', 'studyplanner.wordDocs': '📘 Документи Word', 'studyplanner.presentations': '📽️ Презентації',
    'studyplanner.portfolio': '💼 Портфоліо та резюме', 'studyplanner.activityLog': '📈 Журнал активності', 'studyplanner.multiNotes': '📝 Нотатки', 'studyplanner.greetSeen': '🎄 Показ святкової листівки',
    'studyplanner.prefs': '⚙️ Налаштування платформи', 'studyplanner.oobe': '🪄 Стан OOBE', 'studyplanner.notifications': '🔔 Історія сповіщень'
  };
  const keyName = (k) => KEY_NAMES[k] || (/power/i.test(k) ? '📅 Розклад, перекличка, білети' : /task/i.test(k) ? '✅ Завдання студента' : /owner/i.test(k) ? '👑 Кабінет власника' : /studio|paint/i.test(k) ? '🎨 Студія, Paint, документи A4' : '🗂 ' + k.replace('studyplanner.', ''));
  function collectKeys() { const out = {}; for (let i = 0; i < global.localStorage.length; i++) { const k = global.localStorage.key(i); if (k && k.indexOf('studyplanner') === 0) out[k] = global.localStorage.getItem(k); } return out; }
  function fullBackupDownload(suffix) {
    const keys = collectKeys();
    const payload = { app: 'StudyPlanner', format: 'full-backup', version: 'v7.4.2 (build 754) RS8', created: new Date().toISOString(), keys: keys };
    const txt = JSON.stringify(payload);
    const a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' }));
    a.download = 'StudyPlanner-backup-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + (suffix || '') + '.json'; doc.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    return { count: Object.keys(keys).length, bytes: txt.length * 2 };
  }
  function fullBackupRestore() {
    const inp = doc.createElement('input'); inp.type = 'file'; inp.accept = '.json';
    inp.onchange = () => {
      const f = inp.files[0]; if (!f) return;
      f.text().then((t) => {
        let p = null; try { p = JSON.parse(t); } catch (e) {}
        if (!p || p.app !== 'StudyPlanner' || !p.keys || typeof p.keys !== 'object') { SP.DOM.toast('Це не повна резервна копія StudyPlanner', true); return; }
        const keys = Object.keys(p.keys).filter((k) => k.indexOf('studyplanner') === 0);
        const checks = {};
        const list = h('div', { class: 'sc-restore-list' }, keys.map((k) => { const c = h('input', { type: 'checkbox', checked: true }); checks[k] = c; return h('label', { class: 'sc-restore-row' }, [c, h('span', { text: keyName(k) }), h('small', { text: kb((k.length + String(p.keys[k]).length) * 2) })]); }));
        SP.TeacherLms.modal('♻️ Відновлення з копії від ' + new Date(p.created).toLocaleString('uk-UA'), [
          h('p', { class: 'sc-muted', text: 'Версія копії: ' + (p.version || '—') + '. Позначте, що відновити. Перед відновленням поточні дані буде автоматично збережено у файл «…-before-restore.json».' }), list
        ], [
          { label: 'Скасувати' },
          { label: '♻️ Відновити вибране', primary: true, onClick: () => {
            const pick = keys.filter((k) => checks[k].checked);
            if (!pick.length) { SP.DOM.toast('Нічого не вибрано', true); return false; }
            fullBackupDownload('-before-restore');
            try { pick.forEach((k) => global.localStorage.setItem(k, p.keys[k])); } catch (e) { SP.DOM.toast('Не вистачило місця у сховищі: ' + e.message, true); return false; }
            SP.DOM.toast('Відновлено розділів: ' + pick.length + '. Перезавантаження…', false);
            setTimeout(() => global.location.reload(), 900);
            return true;
          } }
        ]);
      });
    };
    inp.click();
  }
  const kb = (n) => (n / 1024).toFixed(n > 10240 ? 0 : 1) + ' КБ';

  let overlay = null;
  function render() {
    if (!overlay) return;
    const nav = overlay.querySelector('.sc-nav'); const body = overlay.querySelector('.sc-body');
    nav.textContent = '';
    SECTIONS.forEach((s) => nav.appendChild(h('button', { type: 'button', class: 'sc-nav-item' + (s.id === activeSection ? ' is-on' : ''), onclick: () => { activeSection = s.id; render(); } }, [icon(s.ico, 30), h('span', {}, [h('strong', { text: s.title }), h('small', { text: s.sub })])])));
    body.textContent = '';
    const sec = SECTIONS.find((s) => s.id === activeSection) || SECTIONS[0];
    body.appendChild(h('header', { class: 'sc-body-head' }, [icon(sec.ico, 40), h('div', {}, [h('h2', { text: sec.title }), h('span', { text: sec.sub })])]));
    const wrap = h('div', { class: 'sc-body-inner' }, buildSection(sec.id));
    body.appendChild(wrap);
    body.scrollTop = 0;
  }
  function open(section) {
    if (section) activeSection = section;
    if (overlay) { render(); return; }
    overlay = h('div', { class: 'sc-overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Центр налаштувань StudyPlanner' }, [
      h('div', { class: 'sc-window' }, [
        h('div', { class: 'sc-titlebar' }, [icon('settings', 22), h('span', { text: 'Налаштування • StudyPlanner v7.4.2' }), h('button', { type: 'button', class: 'sc-close', 'aria-label': 'Закрити', text: '✕', onclick: close })]),
        h('div', { class: 'sc-main' }, [h('nav', { class: 'sc-nav', 'aria-label': 'Розділи налаштувань' }), h('div', { class: 'sc-body' })])
      ])
    ]);
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
    doc.body.appendChild(overlay);
    doc.addEventListener('keydown', escClose);
    render();
    requestAnimationFrame(() => overlay && overlay.classList.add('is-open'));
  }
  function escClose(e) { if (e.key === 'Escape') close(); }
  function close() {
    if (!overlay) return;
    const o = overlay; overlay = null;
    doc.removeEventListener('keydown', escClose);
    o.classList.remove('is-open');
    setTimeout(() => o.remove(), 220);
  }

  /* ---------- Переходи: View Transitions API з м'яким запасним варіантом ---------- */
  let vtBusy = false;
  function runTransition(fn, kind) {
    const style = doc.documentElement.getAttribute('data-transitions') || 'cinematic';
    const reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (style === 'off' || reduce || vtBusy || !doc.startViewTransition || doc.hidden) { fn(); return; }
    doc.documentElement.setAttribute('data-vt', kind || 'page');
    vtBusy = true;
    try {
      const vt = doc.startViewTransition(() => { fn(); });
      const done = () => { vtBusy = false; doc.documentElement.removeAttribute('data-vt'); };
      vt.finished.then(done, done);
    } catch (e) { vtBusy = false; doc.documentElement.removeAttribute('data-vt'); fn(); }
  }
  SP.Transition = { run: runTransition };

  SP.Prefs = { get: get, set: set, load: load, reset: reset, winterOn: winterOn, isWinterSeason: isWinterSeason, applyUi: applyUi, DEFAULTS: DEFAULTS };
  SP.Settings = { open: open, close: close, SECTIONS: SECTIONS, backup: fullBackupDownload, restore: fullBackupRestore };
  if (doc) { if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', applyUi); else applyUi(); }
})(window);
