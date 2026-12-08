/**
 * modules/wordProcessor.js — [UI Subsystem] «StudyPlanner Word 365» (#/docs та Кабінет викладача).
 * Повноцінний інтерфейс у стилі Microsoft Word 365 (v7.4.2 build 754 RS8):
 * - Верхня панель: Автозбереження (перемикач), Зберегти, Undo/Redo, Назва, Пошук у документі, Спільний доступ (Gmail).
 * - Стрічка вкладок (локальне перемикання без стрибків угору): Файл (Backstage), Основне, Вставлення, Конструктор,
 *   Макет, Посилання, Рецензування (Читати вголос + Захист), Подання (Читання / Сітка / Фокус), Довідка.
 * - Модальне вікно «Параметри Word» із розділами для викладача та студента.
 * - Інтерактивні фігури з редагованим текстом всередині, водяний знак, межі сторінки, колонки, автозміст, рівняння.
 * Автор: Максим Ковалишин (студент групи К-41, власник проєкту StudyPlanner, CEO @MaxNT_Official).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const KEY = 'studyplanner.wordDocs';
  const PREFS_KEY = 'studyplanner.wordPrefs';

  const DEFAULT_PREFS = Object.freeze({
    userName: 'Максим Ковалишин',
    userInitials: 'МК',
    profile: 'teacher',
    showSidebar: true,
    showRuler: true,
    showGrid: false,
    showStatusBar: true,
    showMiniToolbar: true,
    showReadingTime: true,
    autosave: true,
    spellcheck: true,
    showHeaderFooter: true,
    defaultFont: 'Times New Roman',
    defaultFontSizePt: 14,
    defaultMarginPreset: 'dstu',
    viewMode: 'page' // 'page' | 'web' | 'read'
  });

  const DEFAULT_SETTINGS = Object.freeze({
    font: 'Times New Roman',
    fontSizePt: 14,
    lineHeight: 1.5,
    letterSpacingPx: 0,
    marginTop: 20,
    marginRight: 15,
    marginBottom: 20,
    marginLeft: 25,
    indentCm: 1.25,
    paraGapPx: 6,
    pageWidthMm: 210,
    columns: 1,
    paperBg: '#ffffff',
    pageBorder: 'none', // 'none' | 'solid' | 'double' | 'blue'
    watermark: '',
    headerText: '',
    footerText: '',
    locked: false
  });

  const FONTS = [
    'Times New Roman', 'Aptos', 'Calibri', 'Arial', 'Georgia', 'Verdana',
    'Tahoma', 'Trebuchet MS', 'Cambria', 'Courier New', 'Consolas', 'Inter'
  ];

  const SYMBOL_GROUPS = {
    arrows: { label: '➡️ Стрілки', items: ['→', '←', '↑', '↓', '↔', '↕', '⇒', '⇐', '⇔', '➜', '➤', '➔', '↗', '↘', '↺', '↻'] },
    office: { label: '🎓 Навчання', items: ['📘', '📄', '📊', '📋', '📌', '📎', '✏️', '🎓', '🏫', '💻', '🌐', '🧪', '⏱️', '📅', '✅', '⚠️', '💡', '🏆'] },
    pictograms: { label: '◆ Піктограми', items: ['■', '□', '●', '○', '◆', '◇', '▲', '▼', '★', '☆', '✓', '✔', '✕', '❖', '§', '№', '©', '±', '≤', '≥'] },
    emoji: { label: '😊 Emoji', items: ['😊', '😎', '👍', '👏', '🔥', '✨', '🚀', '💪', '🤝', '🎉', '💬', '📢', '✉️', '👩‍🏫', '👨‍💻', '🧠'] }
  };

  const RIBBON_TABS = [
    { id: 'file', label: 'Файл', isFile: true },
    { id: 'home', label: 'Основне' },
    { id: 'insert', label: 'Вставлення' },
    { id: 'design', label: 'Конструктор' },
    { id: 'layout', label: 'Макет' },
    { id: 'references', label: 'Посилання' },
    { id: 'mailings', label: 'Розсилки' },
    { id: 'review', label: 'Рецензування' },
    { id: 'view', label: 'Подання' },
    { id: 'help', label: 'Довідка' }
  ];

  const DOC_THEMES = [
    { id: 'dstu', name: 'Академічний ДСТУ', font: 'Times New Roman', size: 14, bg: '#ffffff', border: 'none', lh: 1.5 },
    { id: 'modern', name: 'Сучасний Синій', font: 'Calibri', size: 12, bg: '#ffffff', border: 'blue', lh: 1.3 },
    { id: 'emerald', name: 'Смарагд ЦК F3', font: 'Georgia', size: 13, bg: '#f0fdf4', border: 'solid', lh: 1.4 },
    { id: 'cream', name: 'Класика Крем', font: 'Cambria', size: 14, bg: '#fefce8', border: 'double', lh: 1.5 },
    { id: 'minimal', name: 'Мінімал Arial', font: 'Arial', size: 12, bg: '#ffffff', border: 'none', lh: 1.15 },
    { id: 'night', name: 'Нічний Режим', font: 'Inter', size: 13, bg: '#0f172a', border: 'blue', lh: 1.5 }
  ];

  const TEMPLATES = [
    { id: 'blank', icon: '📄', title: 'Новий документ', html: '<p><br></p>' },
    {
      id: 'protocol', icon: '🏛️', title: 'Протокол ЦК F3',
      html: '<p style="text-align:center"><b>ЦИКЛОВА КОМІСІЯ СПЕЦІАЛЬНОСТІ «КОМП’ЮТЕРНІ НАУКИ» (F3)</b></p>' +
        '<h2 style="text-align:center">ПРОТОКОЛ № ___</h2><p style="text-align:center">засідання циклової комісії від «___» ____________ 2026 р.</p>' +
        '<p><b>Голова комісії:</b> Солонинко Н. М.<br><b>Присутні:</b> ____ осіб.</p><h3>ПОРЯДОК ДЕННИЙ:</h3><ol><li>Про затвердження екзаменаційних матеріалів.</li><li>Про результати поточного контролю.</li><li>Різне.</li></ol>' +
        '<h3>СЛУХАЛИ:</h3><p>...</p><h3>УХВАЛИЛИ:</h3><p>...</p><p><br></p><p>Голова ЦК _______________ Н. М. Солонинко</p>'
    },
    {
      id: 'lab', icon: '🧪', title: 'Методичка лаб. роботи',
      html: '<h1 style="text-align:center">Лабораторна робота № __</h1><p style="text-align:center"><i>Дисципліна: «Комп’ютерні мережі»</i></p>' +
        '<h3>Мета роботи:</h3><p>...</p><h3>Хід роботи</h3><ol><li>...</li><li>...</li></ol><h3>Контрольні запитання</h3><ol><li>...</li></ol>'
    },
    {
      id: 'report', icon: '📑', title: 'Звіт з практики',
      html: '<p style="text-align:center"><b>ЗВІТ</b><br>про проходження технологічної практики</p><p>Студента групи К-41 ________________</p><p>Керівник: Солонинко Н. М.</p>' +
        '<h3>1. Характеристика бази практики</h3><p>...</p><h3>2. Індивідуальне завдання</h3><p>...</p><h3>Висновки</h3><p>...</p>'
    },
    {
      id: 'order', icon: '📢', title: 'Службова записка',
      html: '<p style="text-align:right">Директору коледжу<br>голови ЦК «Комп’ютерні науки»<br>Солонинко Н. М.</p><h2 style="text-align:center">СЛУЖБОВА ЗАПИСКА</h2>' +
        '<p style="text-indent:1.25cm">Прошу ...</p><p><br></p><p>«___» ____________ 2026 р. &nbsp;&nbsp;&nbsp;&nbsp; _______________ Н. М. Солонинко</p>'
    },
    {
      id: 'lecture', icon: '🎓', title: 'Конспект лекції',
      html: '<p style="text-align:center"><b>ЛЕКЦІЯ № __</b></p><h1 style="text-align:center">Тема лекції</h1><p style="text-align:center"><i>Дисципліна: «Комп’ютерні мережі» • Викладач: Солонинко Н. М.</i></p>' +
        '<h3>План лекції</h3><ol><li>Вступ та актуальність</li><li>Основні поняття</li><li>Практичне застосування</li></ol><h3>1. Вступ</h3><p>...</p><h3>2. Основні поняття</h3><p>...</p><h3>Контрольні запитання</h3><ol><li>...</li><li>...</li></ol><h3>Рекомендована література</h3><ol><li>...</li></ol>'
    },
    {
      id: 'testform', icon: '🧪', title: 'Бланк тесту / КР',
      html: '<p style="text-align:center"><b>ЦИКЛОВА КОМІСІЯ «КОМП’ЮТЕРНІ НАУКИ» (F3)</b></p><h2 style="text-align:center">КОНТРОЛЬНА РОБОТА № __</h2><p>Студент(ка): ____________________ Група: ______ Варіант: __ Дата: ___________</p>' +
        '<table style="border-collapse:collapse;width:100%;"><thead><tr><th style="border:1px solid #000;">№</th><th style="border:1px solid #000;">Питання</th><th style="border:1px solid #000;">A</th><th style="border:1px solid #000;">B</th><th style="border:1px solid #000;">C</th><th style="border:1px solid #000;">D</th></tr></thead><tbody>' +
        '<tr><td style="border:1px solid #000;">1</td><td style="border:1px solid #000;">...</td><td style="border:1px solid #000;"></td><td style="border:1px solid #000;"></td><td style="border:1px solid #000;"></td><td style="border:1px solid #000;"></td></tr>' +
        '<tr><td style="border:1px solid #000;">2</td><td style="border:1px solid #000;">...</td><td style="border:1px solid #000;"></td><td style="border:1px solid #000;"></td><td style="border:1px solid #000;"></td><td style="border:1px solid #000;"></td></tr></tbody></table>' +
        '<p><br></p><p>Оцінка: ______ (_____ балів) &nbsp;&nbsp; Викладач: _______________ Н. М. Солонинко</p>'
    },
    {
      id: 'practical', icon: '🛠️', title: 'План практичного заняття',
      html: '<h2 style="text-align:center">ПРАКТИЧНЕ ЗАНЯТТЯ № __</h2><p><b>Тема:</b> ...<br><b>Мета:</b> ...<br><b>Обладнання та ПЗ:</b> ...</p><h3>Хід заняття</h3>' +
        '<table style="border-collapse:collapse;width:100%;"><thead><tr><th style="border:1px solid #000;">Етап</th><th style="border:1px solid #000;">Зміст</th><th style="border:1px solid #000;">Час, хв</th></tr></thead><tbody>' +
        '<tr><td style="border:1px solid #000;">Організаційний момент</td><td style="border:1px solid #000;">Перекличка, мета заняття</td><td style="border:1px solid #000;">5</td></tr>' +
        '<tr><td style="border:1px solid #000;">Актуалізація знань</td><td style="border:1px solid #000;">Фронтальне опитування</td><td style="border:1px solid #000;">10</td></tr>' +
        '<tr><td style="border:1px solid #000;">Виконання завдання</td><td style="border:1px solid #000;">...</td><td style="border:1px solid #000;">50</td></tr>' +
        '<tr><td style="border:1px solid #000;">Підсумки та ДЗ</td><td style="border:1px solid #000;">Оцінювання, домашнє завдання</td><td style="border:1px solid #000;">15</td></tr></tbody></table>'
    },
    {
      id: 'characteristic', icon: '👤', title: 'Характеристика студента',
      html: '<h2 style="text-align:center">ХАРАКТЕРИСТИКА</h2><p style="text-align:center">студента групи ____ спеціальності «Комп’ютерні науки» (F3)<br>____________________________</p>' +
        '<p style="text-indent:1.25cm">За час навчання зарекомендував(ла) себе як ...</p><p style="text-indent:1.25cm">Має високий рівень знань із дисциплін ...</p><p style="text-indent:1.25cm">Бере активну участь у ...</p>' +
        '<p><br></p><p>Куратор групи _______________ Н. М. Солонинко<br>«___» ____________ 2026 р.</p>'
    },
    {
      id: 'xmas-card', icon: '🎄', title: 'Різдвяне привітання',
      html: '<p style="text-align:center;font-size:40pt;margin:0">🎄⭐🎁</p><h1 style="text-align:center;color:#b91c1c;font-size:30pt;margin:6pt 0">Христос Народився!</h1><p style="text-align:center;color:#1e3a8a;font-size:18pt;margin:0"><b>Славімо Його!</b></p><p style="text-align:center"><br></p>' +
        '<p style="text-align:center;font-size:14pt">Шановні студенти груп К-41, КН-31 та КН-21!</p><p style="text-indent:1.25cm;text-align:justify">Щиро вітаю вас із Різдвом Христовим та Новим роком! Нехай Різдвяна зоря освітлює ваш шлях до знань, а новий рік принесе мир, здоров’я, натхнення та відмінні результати на сесії.</p>' +
        '<p style="text-indent:1.25cm;text-align:justify">Бажаю, щоб у ваших домівках панували затишок і любов, а кожен день був сповнений світлих надій. Миру нашій Україні!</p><p><br></p><p style="text-align:right"><i>З повагою та найкращими побажаннями,<br>куратор, голова ЦК «Комп’ютерні науки» Н. М. Солонинко</i></p><p style="text-align:center;font-size:22pt">❄️ ✨ 🔔 ✨ ❄️</p>'
    },
    {
      id: 'ny-diploma', icon: '🏅', title: 'Новорічна грамота',
      html: '<p style="text-align:center;font-size:12pt;color:#1e3a8a">ЦИКЛОВА КОМІСІЯ «КОМП’ЮТЕРНІ НАУКИ» (F3)</p><p style="text-align:center;font-size:44pt;margin:0">🏆</p><h1 style="text-align:center;color:#b45309;font-size:36pt;letter-spacing:3pt;margin:4pt 0">ГРАМОТА</h1>' +
        '<p style="text-align:center;font-size:14pt">нагороджується</p><p style="text-align:center;font-size:22pt;color:#1e3a8a"><b>Ковалишин Максим</b></p><p style="text-align:center;font-size:13pt">студент групи К-41</p><p><br></p>' +
        '<p style="text-align:center;font-size:13pt">за відмінне навчання, активну участь у житті коледжу<br>та найкращий результат семестру</p><p style="text-align:center;font-size:20pt">🎄 ❄️ 🎆</p><p><br></p><p>Голова ЦК _______________ Н. М. Солонинко &nbsp;&nbsp;&nbsp;&nbsp; «___» грудня 2026 р.</p>'
    },
    {
      id: 'winter-break', icon: '❄️', title: 'Оголошення: зимові канікули',
      html: '<h1 style="text-align:center;color:#1d4ed8;">❄️ ЗИМОВІ КАНІКУЛИ ❄️</h1><p style="text-align:center"><b>До уваги студентів груп К-41, КН-31, КН-21!</b></p><table style="border-collapse:collapse;width:100%;margin:8px 0"><tbody>' +
        '<tr><td style="border:1px solid #000;padding:4px 8px;background:#dbeafe"><b>Останній день занять</b></td><td style="border:1px solid #000;padding:4px 8px">«___» грудня 2026 р.</td></tr>' +
        '<tr><td style="border:1px solid #000;padding:4px 8px;background:#dbeafe"><b>Зимова сесія</b></td><td style="border:1px solid #000;padding:4px 8px">з «___» по «___» 2026 р.</td></tr>' +
        '<tr><td style="border:1px solid #000;padding:4px 8px;background:#dbeafe"><b>Канікули</b></td><td style="border:1px solid #000;padding:4px 8px">з «___» по «___» 2027 р.</td></tr>' +
        '<tr><td style="border:1px solid #000;padding:4px 8px;background:#dbeafe"><b>Початок II семестру</b></td><td style="border:1px solid #000;padding:4px 8px">«___» січня 2027 р.</td></tr></tbody></table>' +
        '<p>Не забудьте здати всі лабораторні та ДЗ у StudyPlanner до початку сесії. Консультації — у каб. № 55.</p><p style="text-align:center;font-size:16pt">🎄 Веселих свят! 🎄</p><p style="text-align:right"><i>Голова ЦК «Комп’ютерні науки» Н. М. Солонинко</i></p>'
    },
    {
      id: 'announce', icon: '📣', title: 'Оголошення для групи',
      html: '<h1 style="text-align:center;color:#1d4ed8;">ОГОЛОШЕННЯ</h1><p style="text-align:center"><b>Для студентів груп К-41, КН-31</b></p><p style="text-align:center;font-size:16pt;">...</p>' +
        '<p style="text-align:center">📅 Дата: ________ &nbsp; ⏰ Час: ________ &nbsp; 📍 Кабінет № 55</p><p style="text-align:right"><i>Голова ЦК «Комп’ютерні науки» Н. М. Солонинко</i></p>'
    },
    {
      id: 'cv', icon: '💼', title: 'Сучасне резюме CV',
      html: '<h1 style="text-align:center;color:#1d4ed8;">МАКСИМ КОВАЛИШИН</h1><p style="text-align:center">Full-Stack Web & Python Developer • Група К-41 • @MaxNT_Official</p><hr/>' +
        '<h3>Професійний профіль</h3><p>Розробник сучасної освітньої екосистеми StudyPlanner RS6.</p><h3>Навички</h3><ul><li>HTML5, CSS3, JavaScript ES6+, Python 3</li><li>Мережі TCP/IP, ОС Linux/Windows, SQL</li></ul>'
    }
  ];

  const ui = {
    activeId: null,
    query: '',
    docSearch: '',
    zoom: 100,
    saveTimer: null,
    ribbonTab: 'home',
    backstageOpen: false,
    backstageTab: 'home',
    symbolTab: 'arrows',
    shapeFill: '#dbeafe',
    shapeBorder: '#2563eb',
    shapeTextColor: '#0f172a',
    focusMode: false,
    speaking: false,
    sidebarTab: 'docs',
    findCase: false
  };

  function loadPrefs() {
    try {
      const r = JSON.parse(global.localStorage.getItem(PREFS_KEY) || 'null');
      if (r && typeof r === 'object') return Object.assign({}, DEFAULT_PREFS, r);
    } catch (e) {}
    return Object.assign({}, DEFAULT_PREFS);
  }
  function savePrefs(p) {
    try { global.localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch (e) {}
  }

  function buildNewDocSettings(prefs) {
    const p = prefs || loadPrefs();
    const m = p.defaultMarginPreset === 'narrow'
      ? { marginTop: 12, marginRight: 12, marginBottom: 12, marginLeft: 12 }
      : p.defaultMarginPreset === 'wide'
        ? { marginTop: 30, marginRight: 30, marginBottom: 30, marginLeft: 30 }
        : { marginTop: 20, marginRight: 15, marginBottom: 20, marginLeft: 25 };
    return Object.assign({}, DEFAULT_SETTINGS, m, { font: p.defaultFont || 'Times New Roman', fontSizePt: Number(p.defaultFontSizePt) || 14 });
  }

  function ensureSettings(d) {
    d.settings = Object.assign({}, DEFAULT_SETTINGS, d.settings || {});
    return d.settings;
  }

  function load() {
    try {
      const arr = JSON.parse(global.localStorage.getItem(KEY) || 'null');
      if (Array.isArray(arr) && arr.length) { arr.forEach(ensureSettings); return arr; }
    } catch (e) {}
    const now = new Date().toISOString();
    const seed = [
      { id: 'wd-1', title: 'Протокол засідання ЦК № 4', html: TEMPLATES[1].html, pinned: true, updatedAt: now, settings: Object.assign({}, DEFAULT_SETTINGS) },
      { id: 'wd-2', title: 'Лабораторна робота № 6 (КМ)', html: TEMPLATES[2].html, pinned: false, updatedAt: now, settings: Object.assign({}, DEFAULT_SETTINGS) }
    ];
    save(seed);
    return seed;
  }

  function save(list) {
    try { global.localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (e) { return false; }
  }

  function createDocument(title, html, openNow, settingsOverride) {
    const docs = load();
    const nd = { id: SP.newId('wd-'), title: String(title || 'Новий документ').trim() || 'Новий документ', html: html || '<p><br></p>', pinned: false, updatedAt: new Date().toISOString(), settings: Object.assign(buildNewDocSettings(), settingsOverride || {}) };
    docs.unshift(nd); ui.activeId = nd.id; ui.backstageOpen = false; save(docs);
    if (openNow) global.location.hash = '#/docs';
    return nd;
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }
  function safeName(t) {
    return (String(t || 'dokument').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 60) || 'dokument');
  }
  function wrapHtml(title, body, forWord, st) {
    const s = Object.assign({}, DEFAULT_SETTINGS, st || {});
    const isDark = s.paperBg === '#0f172a';
    const orient = Number(s.pageWidthMm) >= 260 ? 'landscape' : 'portrait';
    const hdr = s.headerText ? '<div style="font-size:10pt;color:#64748b;border-bottom:1px solid #cbd5e1;padding-bottom:4px;margin-bottom:12px;">' + esc(s.headerText) + '</div>' : '';
    const ftr = s.footerText ? '<div style="font-size:10pt;color:#64748b;border-top:1px solid #cbd5e1;padding-top:4px;margin-top:18px;">' + esc(s.footerText) + '</div>' : '';
    return '<!DOCTYPE html><html lang="uk"' + (forWord ? ' xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"' : '') + '><head><meta charset="UTF-8"><title>' + esc(title) + '</title>' +
      (forWord ? '<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->' : '') +
      '<style>@page{size:A4 ' + orient + ';margin:' + s.marginTop + 'mm ' + s.marginRight + 'mm ' + s.marginBottom + 'mm ' + s.marginLeft + 'mm;' + (s.pageNumbers && !forWord ? '@bottom-center{content:"Сторінка " counter(page) " з " counter(pages);font-size:10pt;color:#64748b;}' : '') + '}' +
      'body{font-family:"' + s.font + '",serif;font-size:' + s.fontSizePt + 'pt;line-height:' + s.lineHeight + ';letter-spacing:' + s.letterSpacingPx + 'px;color:' + (isDark ? '#f8fafc' : '#000') + ';background:' + s.paperBg + ';column-count:' + (s.columns || 1) + ';}' +
      'p{text-indent:' + s.indentCm + 'cm;margin:0 0 ' + s.paraGapPx + 'px;}.word-manual-break{height:0!important;margin:0;padding:0;border:0;page-break-after:always;break-after:page;}table{border-collapse:collapse;width:100%;}td,th{border:1px solid #000;padding:4px 6px;}img{max-width:100%;}</style></head><body>' +
      hdr + body + ftr + '</body></html>';
  }
  function download(content, name, mime) {
    if (SP.DOM && SP.DOM.downloadFile) { SP.DOM.downloadFile(content, name, mime); return; }
    const a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type: mime })); a.download = name; a.click();
  }

  /* ==========================================================================
     МОДАЛЬНЕ ВІКНО «ПАРАМЕТРИ WORD» (У СТИЛІ MS WORD 365)
     ========================================================================== */
  function openWordOptionsDialog(onSaved) {
    const h = SP.DOM.h;
    const toast = SP.DOM.toast;
    const prefs = loadPrefs();
    let activeCat = 'general';

    const overlay = h('div', { class: 'word-options-overlay', role: 'dialog', 'aria-label': 'Параметри Word' });
    const contentEl = h('div', { class: 'word-options-body' });
    const navBtns = {};

    const cats = [
      { id: 'general', label: 'Загальні' },
      { id: 'display', label: 'Відображення' },
      { id: 'proofing', label: 'Правопис' },
      { id: 'save', label: 'Збереження' },
      { id: 'about', label: 'Про програму' }
    ];

    const mkCheck = (key, lbl) => {
      const cb = h('input', { type: 'checkbox', checked: Boolean(prefs[key]) });
      cb.addEventListener('change', () => { prefs[key] = cb.checked; });
      return h('label', { class: 'word-opt-check' }, [cb, h('span', { text: lbl })]);
    };

    function paintCat() {
      contentEl.textContent = '';
      Object.keys(navBtns).forEach((k) => navBtns[k].classList.toggle('active', k === activeCat));

      if (activeCat === 'general') {
        const nameInp = h('input', { type: 'text', value: prefs.userName || 'Максим Ковалишин', class: 'word-opt-input' });
        nameInp.addEventListener('input', () => { prefs.userName = nameInp.value; });
        const initInp = h('input', { type: 'text', value: prefs.userInitials || 'МК', style: 'width:80px;', class: 'word-opt-input' });
        initInp.addEventListener('input', () => { prefs.userInitials = initInp.value; });
        const profSel = h('select', { class: 'word-opt-input' }, [
          ['teacher', '👩‍🏫 Викладач (ЦК F3 • Каб. № 55)'],
          ['student', '🎓 Студент (Група К-41)']
        ].map((o) => h('option', { value: o[0], text: o[1], selected: prefs.profile === o[0] })));
        profSel.addEventListener('change', () => { prefs.profile = profSel.value; });
        contentEl.appendChild(h('h3', { style: 'margin:0 0 10px;', text: 'Загальні параметри роботи з StudyPlanner Word' }));
        contentEl.appendChild(h('div', { class: 'word-opt-group' }, [
          h('strong', { text: 'Персоналізація копії StudyPlanner Office' }),
          h('label', { class: 'word-opt-field' }, [h('span', { text: 'Ім’я користувача:' }), nameInp]),
          h('label', { class: 'word-opt-field' }, [h('span', { text: 'Ініціали:' }), initInp]),
          h('label', { class: 'word-opt-field' }, [h('span', { text: 'Робочий профіль:' }), profSel])
        ]));
      } else if (activeCat === 'display') {
        contentEl.appendChild(h('h3', { style: 'margin:0 0 10px;', text: 'Параметри відображення аркуша та інтерфейсу' }));
        contentEl.appendChild(h('div', { class: 'word-opt-group' }, [
          mkCheck('showSidebar', 'Показувати бічну панель документів та шаблонів'),
          mkCheck('showRuler', 'Показувати лінійку ширини (см) над аркушем'),
          mkCheck('showGrid', 'Відображати лінії сітки на аркуші'),
          mkCheck('showStatusBar', 'Показувати нижній рядок стану та масштаб'),
          mkCheck('showHeaderFooter', 'Відображати верхній і нижній колонтитули'),
          mkCheck('showMiniToolbar', 'Показувати спливаючу міні-панель форматування при виділенні тексту'),
          mkCheck('showReadingTime', 'Показувати оціночний час читання (~хв) у статус-стрічці')
        ]));
      } else if (activeCat === 'proofing') {
        contentEl.appendChild(h('h3', { style: 'margin:0 0 10px;', text: 'Правопис і перевірка тексту' }));
        contentEl.appendChild(h('div', { class: 'word-opt-group' }, [
          mkCheck('spellcheck', 'Перевіряти орфографію під час введення тексту (spellcheck)')
        ]));
      } else if (activeCat === 'save') {
        const fSel = h('select', { class: 'word-opt-input' }, FONTS.map((f) => h('option', { value: f, text: f, selected: prefs.defaultFont === f })));
        fSel.addEventListener('change', () => { prefs.defaultFont = fSel.value; });
        const sSel = h('select', { class: 'word-opt-input' }, [11, 12, 14, 16, 18].map((pt) => h('option', { value: String(pt), text: pt + ' pt', selected: Number(prefs.defaultFontSizePt) === pt })));
        sSel.addEventListener('change', () => { prefs.defaultFontSizePt = Number(sSel.value); });
        const mSel = h('select', { class: 'word-opt-input' }, [
          ['dstu', 'ДСТУ (20/15/20/25 мм)'], ['narrow', 'Вузькі (12 мм)'], ['wide', 'Широкі (30 мм)']
        ].map((o) => h('option', { value: o[0], text: o[1], selected: prefs.defaultMarginPreset === o[0] })));
        mSel.addEventListener('change', () => { prefs.defaultMarginPreset = mSel.value; });
        contentEl.appendChild(h('h3', { style: 'margin:0 0 10px;', text: 'Збереження та стандарт нових документів' }));
        contentEl.appendChild(h('div', { class: 'word-opt-group' }, [
          mkCheck('autosave', 'Увімкнути Автозбереження у локальному сховищі браузера'),
          h('label', { class: 'word-opt-field' }, [h('span', { text: 'Шрифт нових документів:' }), fSel]),
          h('label', { class: 'word-opt-field' }, [h('span', { text: 'Розмір шрифту:' }), sSel]),
          h('label', { class: 'word-opt-field' }, [h('span', { text: 'Стандарт полів:' }), mSel])
        ]));
      } else {
        contentEl.appendChild(h('h3', { style: 'margin:0 0 10px;', text: 'Про програму StudyPlanner Word 365' }));
        contentEl.appendChild(h('div', { class: 'word-opt-group', style: 'font-size:0.86rem; line-height:1.6;' }, [
          h('div', {}, [h('strong', { text: 'StudyPlanner Word 365 • v7.4.2 (build 754) RS8' })]),
          h('div', { text: 'Автономний текстовий редактор у стилі Microsoft Word 365 для викладача та студента (100% file://).' }),
          h('div', { text: 'Автор проєкту: Максим Ковалишин (гр. К-41 • CEO @MaxNT_Official • maxkovalyshyn2017@gmail.com).' }),
          h('div', { text: 'Голова ЦК спеціальності F3: Солонинко Наталія Миколаївна (Каб. № 55 • solonynkonm_v@sclnau.com.ua).' })
        ]));
      }
    }

    const close = () => { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); };
    const win = h('div', { class: 'word-options-window' }, [
      h('div', { class: 'word-options-header' }, [
        h('strong', { text: '⚙️ Параметри Word' }),
        h('button', { type: 'button', class: 'smart-drawer-del', text: '✕', onclick: close })
      ]),
      h('div', { class: 'word-options-main' }, [
        h('aside', { class: 'word-options-nav' }, cats.map((c) => {
          const b = h('button', { type: 'button', class: 'word-opt-nav-btn', text: c.label, onclick: () => { activeCat = c.id; paintCat(); } });
          navBtns[c.id] = b;
          return b;
        })),
        contentEl
      ]),
      h('div', { class: 'word-options-footer' }, [
        h('button', { type: 'button', class: 'btn btn-small', text: '↺ Скинути типові', onclick: () => { savePrefs(Object.assign({}, DEFAULT_PREFS)); toast('Параметри Word скинуто', false); close(); if (onSaved) onSaved(); } }),
        h('div', { style: 'display:flex; gap:8px;' }, [
          h('button', { type: 'button', class: 'btn btn-small btn-primary', text: 'ОК (Зберегти)', onclick: () => { savePrefs(prefs); toast('Параметри Word збережено ✅', false); close(); if (onSaved) onSaved(); } }),
          h('button', { type: 'button', class: 'btn btn-small', text: 'Скасувати', onclick: close })
        ])
      ])
    ]);

    paintCat();
    overlay.appendChild(win);
    doc.body.appendChild(overlay);
  }

  function openConfirmModal(titleText, msgText, confirmLabel, onConfirm) {
    const h = SP.DOM.h;
    const overlay = h('div', { class: 'word-options-backdrop', role: 'dialog', 'aria-modal': 'true' });
    const close = () => { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); };
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    const win = h('div', { class: 'word-options-window', style: 'width:min(420px, 92vw);' }, [
      h('div', { class: 'word-options-header' }, [
        h('strong', { text: titleText || 'Підтвердження дії Word' }),
        h('button', { type: 'button', class: 'smart-drawer-del', text: '✕', onclick: close })
      ]),
      h('div', { style: 'padding:16px 20px; font-size:0.9rem; color:var(--text); line-height:1.5;' }, [
        h('p', { style: 'margin:0;', text: msgText })
      ]),
      h('div', { class: 'word-options-footer', style: 'justify-content:flex-end; gap:8px;' }, [
        h('button', { type: 'button', class: 'btn btn-small', text: 'Скасувати', onclick: close }),
        h('button', { type: 'button', class: 'btn btn-small btn-danger', text: confirmLabel || 'Підтвердити', onclick: () => { close(); if (onConfirm) onConfirm(); } })
      ])
    ]);
    overlay.appendChild(win);
    doc.body.appendChild(overlay);
  }

  /* ==========================================================================
     ГОЛОВНИЙ РЕНДЕР STUDYPLANNER WORD 365 (100% ЛОКАЛЬНИЙ ПЕРЕРЕНДЕР БЕЗ СКРОЛУ)
     ========================================================================== */
  function render(container, opts) {
    const h = SP.DOM.h;
    const toast = SP.DOM.toast;
    const embedded = Boolean(opts && opts.embedded);
    const hostEl = h('div', { class: 'word-365-host' });
    container.appendChild(hostEl);

    function rerenderInPlace() {
      const savedWinScroll = global.scrollY || global.pageYOffset || 0;
      const prevCanvas = hostEl.querySelector('.word-canvas');
      const savedCanvasScroll = prevCanvas ? prevCanvas.scrollTop : 0;
      if (hostEl.offsetHeight > 0) hostEl.style.minHeight = hostEl.offsetHeight + 'px';
      hostEl.textContent = '';

      const prefs = loadPrefs();
      let docs = load();
      if (!docs.find((d) => d.id === ui.activeId)) ui.activeId = docs[0].id;
      let cur = docs.find((d) => d.id === ui.activeId);
      const st = ensureSettings(cur);

      /* ---------- Аркуш A4 ---------- */
      const headerBarEl = h('div', { class: 'word-page-header-slot', text: st.headerText || '' });
      const footerBarEl = h('div', { class: 'word-page-footer-slot', text: st.footerText || '' });
      const watermarkEl = h('div', { class: 'word-watermark-layer', text: st.watermark || '' });
      const pageBody = h('div', {
        class: 'word-page-content',
        contenteditable: st.locked ? 'false' : 'true',
        spellcheck: prefs.spellcheck ? 'true' : 'false'
      });
      pageBody.innerHTML = cur.html || '<p><br></p>';

      const rulerEl = h('div', { class: 'word-ruler', 'aria-hidden': 'true' });
      const pageShell = h('div', { class: 'word-page' }, [watermarkEl, headerBarEl, pageBody, footerBarEl]);
      const statusBarEl = h('div', { class: 'word-statusbar word-365-status' });
      const statusSavedEl = h('span', { class: 'word-status', text: prefs.autosave ? '💾 Автозбереження УВІМК.' : '📝 Ручне збереження' });
      const statusWordsEl = h('span', { class: 'word-status' });
      const statusPagesEl = h('span', { class: 'word-status' });

      function applyPageStyles() {
        const isDark = st.paperBg === '#0f172a';
        const isWeb = prefs.viewMode === 'web';
        pageShell.style.width = isWeb ? '100%' : (st.pageWidthMm + 'mm');
        pageShell.style.maxWidth = '100%';
        pageShell.style.padding = st.marginTop + 'mm ' + st.marginRight + 'mm ' + st.marginBottom + 'mm ' + st.marginLeft + 'mm';
        pageShell.style.fontFamily = '"' + st.font + '", Georgia, serif';
        pageShell.style.fontSize = st.fontSizePt + 'pt';
        pageShell.style.lineHeight = String(st.lineHeight);
        pageShell.style.letterSpacing = st.letterSpacingPx + 'px';
        pageShell.style.background = st.paperBg;
        pageShell.style.color = isDark ? '#f1f5f9' : '#111827';
        pageShell.style.setProperty('--word-indent', st.indentCm + 'cm');
        pageShell.style.setProperty('--word-para-gap', st.paraGapPx + 'px');
        pageShell.style.transform = '';
        pageShell.style.zoom = String(ui.zoom / 100);
        rulerEl.style.zoom = String(ui.zoom / 100);
        pageShell.classList.toggle('has-grid', Boolean(prefs.showGrid));
        pageShell.classList.toggle('is-locked', Boolean(st.locked));
        pageBody.style.columnCount = String(st.columns || 1);
        pageBody.style.columnGap = '24px';
        pageBody.setAttribute('contenteditable', (st.locked || prefs.viewMode === 'read') ? 'false' : 'true');

        if (st.pageBorder === 'solid') pageShell.style.outline = '2px solid #334155';
        else if (st.pageBorder === 'double') pageShell.style.outline = '5px double #1e293b';
        else if (st.pageBorder === 'blue') pageShell.style.outline = '3px solid #2563eb';
        else pageShell.style.outline = 'none';

        watermarkEl.textContent = st.watermark || '';
        watermarkEl.style.display = st.watermark ? 'flex' : 'none';
        headerBarEl.textContent = st.headerText || '';
        headerBarEl.style.display = (prefs.showHeaderFooter && st.headerText) ? 'block' : 'none';
        footerBarEl.textContent = st.footerText || '';
        footerBarEl.style.display = (prefs.showHeaderFooter && st.footerText) ? 'block' : 'none';

        rulerEl.style.display = (prefs.showRuler && !isWeb && !ui.focusMode) ? 'flex' : 'none';
        rulerEl.style.width = st.pageWidthMm + 'mm';
        rulerEl.style.maxWidth = '100%';
        rulerEl.textContent = '';
        const cmCount = Math.floor(st.pageWidthMm / 10);
        for (let i = 0; i <= cmCount; i++) rulerEl.appendChild(h('span', { class: 'word-ruler-tick', text: String(i) }));
        statusBarEl.style.display = prefs.showStatusBar ? 'flex' : 'none';
      }
      applyPageStyles();

      /* ---------- Реальна пагінація A4: висота аркуша в CSS-пікселях та межі сторінок ---------- */
      let formatStateBtns = {};
      let fontStateEls = {};
      const MM = 96 / 25.4;
      const pageHeightPx = () => (Number(st.pageWidthMm) >= 260 ? 210 : 297) * MM;
      const pageBreakLayer = h('div', { class: 'word-pagebreak-layer', 'aria-hidden': 'true' });
      pageShell.appendChild(pageBreakLayer);
      let lastPageCount = 1;
      const layoutPages = () => {
        if (prefs.viewMode === 'web') { pageShell.style.minHeight = ''; pageBreakLayer.textContent = ''; lastPageCount = 1; return 1; }
        const ph = pageHeightPx();
        pageShell.style.minHeight = '';
        // Ручні розриви сторінки (Ctrl+Enter): розтягуємо так, щоб наступний текст починався з нової сторінки
        const breaks = Array.from(pageBody.querySelectorAll('.word-manual-break'));
        if (breaks.length && pageShell.isConnected) {
          const z = (ui.zoom / 100) || 1;
          const topMarginPx = Number(st.marginTop) * MM;
          breaks.forEach((b) => { b.style.height = '0px'; });
          breaks.forEach((b) => {
            const y = (b.getBoundingClientRect().top - pageShell.getBoundingClientRect().top) / z;
            const rest = ph - (y % ph);
            b.style.height = Math.max(0, Math.round(rest + topMarginPx)) + 'px';
          });
        }
        const natural = pageShell.scrollHeight;
        const pages = Math.max(1, Math.ceil((natural - 2) / ph));
        pageShell.style.minHeight = (pages * ph) + 'px';
        if (pages !== lastPageCount || pageBreakLayer.childNodes.length !== pages - 1) {
          pageBreakLayer.textContent = '';
          for (let i = 1; i < pages; i++) {
            pageBreakLayer.appendChild(h('div', { class: 'word-pagebreak-line', style: 'top:' + (i * ph) + 'px' }, [
              h('span', { text: 'Сторінка ' + (i + 1) })
            ]));
          }
        }
        lastPageCount = pages;
        return pages;
      };
      const caretPage = () => {
        const sel = global.getSelection();
        if (!sel || !sel.rangeCount || !pageBody.contains(sel.anchorNode)) return 1;
        const r = sel.getRangeAt(0).getBoundingClientRect();
        const top = pageShell.getBoundingClientRect().top;
        const z = ui.zoom / 100;
        const y = r && (r.top || r.bottom) ? (r.top - top) / z : 0;
        return Math.max(1, Math.min(lastPageCount, Math.floor(y / pageHeightPx()) + 1));
      };
      const getMetrics = () => {
        const txt = pageBody.innerText || '';
        const words = txt.trim() ? txt.trim().split(/\s+/).length : 0;
        const pages = lastPageCount;
        const readMins = Math.max(1, Math.ceil(words / 180));
        return { words: words, chars: txt.length, pages: pages, readMins: readMins, tables: pageBody.querySelectorAll('table').length, shapes: pageBody.querySelectorAll('.word-shape-node').length };
      };
      const updateStats = () => {
        layoutPages();
        const m = getMetrics();
        statusPagesEl.textContent = 'Сторінка ' + caretPage() + ' з ' + m.pages;
        statusWordsEl.textContent = m.words + ' ' + (m.words % 10 === 1 && m.words % 100 !== 11 ? 'слово' : (m.words % 10 >= 2 && m.words % 10 <= 4 && (m.words % 100 < 10 || m.words % 100 >= 20) ? 'слова' : 'слів')) + (prefs.showReadingTime ? ' • ~' + m.readMins + ' хв читання' : '') + (st.locked ? ' • Лише читання' : '');
      };
      const updateFormatState = () => {
        if (!selectionInsidePageSafe()) return;
        Object.keys(formatStateBtns).forEach((cmd) => {
          let on = false;
          try { on = doc.queryCommandState(cmd); } catch (e) {}
          formatStateBtns[cmd].classList.toggle('is-on', Boolean(on));
        });
        const cs = (function () {
          const sel = global.getSelection();
          let n = sel && sel.anchorNode;
          if (n && n.nodeType === 3) n = n.parentElement;
          return n && pageBody.contains(n) ? global.getComputedStyle(n) : null;
        })();
        if (cs && fontStateEls.fontSel) {
          const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
          if (FONTS.indexOf(fam) !== -1) fontStateEls.fontSel.value = fam;
          if (doc.activeElement !== fontStateEls.sizeInp) {
            const pt = Math.round(parseFloat(cs.fontSize) * 0.75 * 2) / 2;
            fontStateEls.sizeInp.value = String(pt);
          }
        }
        statusPagesEl.textContent = 'Сторінка ' + caretPage() + ' з ' + lastPageCount;
      };
      const selectionInsidePageSafe = () => {
        const sel = global.getSelection();
        return Boolean(sel && sel.rangeCount && pageBody.contains(sel.getRangeAt(0).commonAncestorContainer));
      };
      updateStats();

      const persist = (msg) => {
        cur.html = pageBody.innerHTML;
        cur.settings = Object.assign({}, st);
        cur.updatedAt = new Date().toISOString();
        save(docs);
        statusSavedEl.textContent = '✅ Збережено о ' + new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        updateStats();
        if (msg) toast(msg, false);
      };

      let outlineRefreshFn = null;
      const scheduleOutlineRefresh = SP.DOM.debounce(() => {
        if (outlineRefreshFn) outlineRefreshFn();
      }, 280);

      pageBody.addEventListener('change', (ev) => {
        const cb = ev.target;
        if (cb && cb.tagName === 'INPUT' && cb.type === 'checkbox') {
          if (cb.checked) cb.setAttribute('checked', 'checked');
          else cb.removeAttribute('checked');
          const row = cb.closest('.word-check-item');
          if (row) row.classList.toggle('is-done', cb.checked);
          cur.html = pageBody.innerHTML;
          save(docs);
          statusSavedEl.textContent = '✅ Збережено о ' + new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        }
      });

      pageBody.addEventListener('input', () => {
        cur.html = pageBody.innerHTML;
        updateStats();
        scheduleOutlineRefresh();
        if (prefs.autosave) {
          statusSavedEl.textContent = '⏳ Збереження...';
          global.clearTimeout(ui.saveTimer);
          ui.saveTimer = global.setTimeout(() => persist(), 450);
        } else {
          statusSavedEl.textContent = '● Незбережені зміни (Ctrl+S)';
        }
      });
      let openFindBarFn = null;
      pageBody.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S' || e.key === 'ы' || e.key === 'і')) {
          e.preventDefault(); persist('Документ «' + cur.title + '» збережено! 💾'); return;
        }
        if ((e.ctrlKey || e.metaKey) && (e.key === 'f' || e.key === 'F' || e.key === 'а' || e.key === 'А' || e.key === 'h' || e.key === 'H' || e.key === 'р' || e.key === 'Р')) {
          e.preventDefault();
          if (openFindBarFn) openFindBarFn();
          return;
        }
        if (e.ctrlKey || e.metaKey) {
          const code = e.code;
          const map = { KeyL: ['left', 'justifyLeft'], KeyE: ['center', 'justifyCenter'], KeyR: ['right', 'justifyRight'], KeyJ: ['justify', 'justifyFull'] };
          if (map[code] && !e.shiftKey) { e.preventDefault(); applyAlign(map[code][0], map[code][1]); return; }
          if (code === 'BracketRight') { e.preventDefault(); stepFontSize(1); return; }
          if (code === 'BracketLeft') { e.preventDefault(); stepFontSize(-1); return; }
          if (code === 'KeyP') { e.preventDefault(); printDoc(); return; }
          if (code === 'F1') { e.preventDefault(); ui.ribbonCollapsed = !ui.ribbonCollapsed; persist(); rerenderInPlace(); return; }
          if (code === 'Enter') { e.preventDefault(); exec('insertHTML', '<div class="word-manual-break" contenteditable="false" style="page-break-after:always;"></div><p><br></p>'); return; }
        }
        if (e.key === 'Tab') { e.preventDefault(); exec('insertHTML', '&nbsp;&nbsp;&nbsp;&nbsp;'); }
      });

      function exec(cmd, val) {
        if (st.locked) { toast('Документ захищено (режим «Лише читання»). Зніміть захист у вкладці «Рецензування».', true); return; }
        try { pageBody.focus({ preventScroll: true }); } catch (err) { pageBody.focus(); }
        try { doc.execCommand('styleWithCSS', false, true); } catch (e) {}
        doc.execCommand(cmd, false, val === undefined ? null : val);
        cur.html = pageBody.innerHTML;
        updateStats();
        if (prefs.autosave) persist();
      }

      const OI = SP.OfficeIcons;
      const tb = (icon, title, fn, extraCls) => {
        const parsed = OI ? OI.fromEmoji(icon) : null;
        const btn = h('button', {
          type: 'button', class: 'word-tb-btn' + (extraCls ? ' ' + extraCls : '') + (parsed ? ' of-has-ico' : ''), title: title,
          onmousedown: (e) => e.preventDefault(), onclick: fn
        });
        if (parsed) {
          btn.appendChild(OI.svg(parsed.icon, 16));
          if (parsed.label) btn.appendChild(h('span', { class: 'of-btn-lbl', text: parsed.label }));
        } else {
          btn.textContent = icon;
        }
        return btn;
      };
      /* ---------- Будівельні блоки стрічки в стилі Office (групи з підписами) ---------- */
      const ofIco = (name, size) => (OI ? OI.svg(name, size || 16) : h('span', { text: '•' }));
      const ofBtn = (icon, title, fn, cls, label) => h('button', {
        type: 'button', class: 'of-btn' + (label ? ' has-lbl' : '') + (cls ? ' ' + cls : ''), title: title,
        onmousedown: (e) => e.preventDefault(), onclick: fn
      }, [ofIco(icon), label ? h('span', { text: label }) : null]);
      const ofTxtBtn = (txt, title, fn, cls) => h('button', {
        type: 'button', class: 'of-btn of-txt-btn' + (cls ? ' ' + cls : ''), title: title, text: txt,
        onmousedown: (e) => e.preventDefault(), onclick: fn
      });
      const ofBig = (icon, label, title, fn, cls) => h('button', {
        type: 'button', class: 'of-big' + (cls ? ' ' + cls : ''), title: title,
        onmousedown: (e) => e.preventDefault(), onclick: fn
      }, [ofIco(icon, 30), h('span', { text: label })]);
      const ofRow = (kids) => h('div', { class: 'of-row' }, kids);
      const ofStack = (kids) => h('div', { class: 'of-stack' }, kids);
      const ofGroup = (label, kids, cls) => h('div', { class: 'of-group' + (cls ? ' ' + cls : '') }, [
        h('div', { class: 'of-group-body' }, kids),
        h('div', { class: 'of-group-label', text: label })
      ]);
      const ofSep = () => h('span', { class: 'of-vsep' });

      /* ---------- Утиліти блоків, фігур, таблиць, змісту, озвучення, друку ---------- */
      const getActiveBlock = () => {
        const sel = global.getSelection();
        if (!sel || !sel.rangeCount) return null;
        let node = sel.anchorNode;
        if (node && node.nodeType === 3) node = node.parentNode;
        while (node && node !== pageBody) {
          if (/^(P|DIV|H1|H2|H3|H4|BLOCKQUOTE|LI|TD|TH)$/.test(node.tagName)) return node;
          node = node.parentNode;
        }
        return null;
      };
      const applyAlign = (k, cmd) => { exec(cmd); const b = getActiveBlock(); if (b) { b.style.textAlign = k; persist(); } };
      const applyFill = (c) => {
        const b = getActiveBlock();
        if (!b) { exec('insertHTML', '<div style="background:' + c + ';padding:8px 12px;border-radius:6px;margin:6px 0;">Текст блоку...</div><p><br></p>'); return; }
        b.style.backgroundColor = c === 'transparent' ? '' : c;
        b.style.padding = c === 'transparent' ? '' : '8px 12px';
        b.style.borderRadius = c === 'transparent' ? '' : '6px';
        persist('Заливку оновлено 🎨');
      };
      const applyBorder = (kind) => {
        const b = getActiveBlock();
        if (!b) return;
        b.style.border = b.style.borderTop = b.style.borderBottom = b.style.borderLeft = '';
        if (kind === 'box') { b.style.border = '1.5px solid #334155'; b.style.padding = '8px 12px'; b.style.borderRadius = '6px'; }
        else if (kind === 'bottom') { b.style.borderBottom = '2px solid #2563eb'; b.style.paddingBottom = '4px'; }
        else if (kind === 'callout') { b.style.borderLeft = '4px solid #2563eb'; b.style.backgroundColor = '#eff6ff'; b.style.padding = '8px 12px'; }
        else if (kind === 'dashed') { b.style.border = '1.5px dashed #475569'; b.style.padding = '8px 12px'; }
        else if (kind === 'double') { b.style.border = '4px double #1e293b'; b.style.padding = '8px 12px'; }
        persist('Межі оновлено');
      };

      const insertShape = (kind) => {
        const fill = ui.shapeFill, border = ui.shapeBorder, col = ui.shapeTextColor;
        const base = 'display:inline-flex;align-items:center;justify-content:center;text-align:center;margin:8px 6px;vertical-align:middle;font-weight:700;color:' + col + ';box-sizing:border-box;text-indent:0;';
        const map = {
          rect: '<div class="word-shape-node" style="' + base + 'min-width:190px;min-height:74px;padding:12px 18px;background:' + fill + ';border:2px solid ' + border + ';resize:both;overflow:auto;">Пишіть текст тут...</div>',
          round: '<div class="word-shape-node" style="' + base + 'min-width:200px;min-height:74px;padding:12px 20px;background:' + fill + ';border:2px solid ' + border + ';border-radius:16px;resize:both;overflow:auto;">Закруглений блок</div>',
          oval: '<div class="word-shape-node" style="' + base + 'min-width:200px;min-height:88px;padding:14px 24px;background:' + fill + ';border:2px solid ' + border + ';border-radius:50%;">Овал із текстом</div>',
          circle: '<div class="word-shape-node" style="' + base + 'width:124px;height:124px;padding:12px;background:' + fill + ';border:2px solid ' + border + ';border-radius:50%;">Коло</div>',
          diamond: '<div class="word-shape-node" style="' + base + 'min-width:185px;min-height:92px;padding:18px 32px;background:' + fill + ';border:2px solid ' + border + ';clip-path:polygon(50% 0%,100% 50%,50% 100%,0% 50%);">Умова?</div>',
          callout: '<div class="word-shape-node" style="' + base + 'min-width:220px;min-height:72px;padding:12px 18px;background:' + fill + ';border:2px solid ' + border + ';border-radius:16px 16px 16px 2px;box-shadow:3px 3px 0 ' + border + ';">💬 Виноска / Примітка</div>',
          arrow: '<div class="word-shape-node" style="' + base + 'min-width:210px;min-height:68px;padding:12px 32px 12px 16px;background:' + fill + ';border:2px solid ' + border + ';clip-path:polygon(0% 15%,75% 15%,75% 0%,100% 50%,75% 100%,75% 85%,0% 85%);">Крок процесу →</div>',
          flow: '<div class="word-shape-node" style="display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;margin:12px 0;text-indent:0;"><span style="border:2px solid ' + border + ';background:' + fill + ';color:' + col + ';padding:8px 16px;border-radius:10px;font-weight:700;">Етап 1</span><span style="font-size:1.3em;font-weight:900;color:' + border + ';">➜</span><span style="border:2px solid ' + border + ';background:' + fill + ';color:' + col + ';padding:8px 16px;border-radius:10px;font-weight:700;">Етап 2</span><span style="font-size:1.3em;font-weight:900;color:' + border + ';">➜</span><span style="border:2px solid ' + border + ';background:' + fill + ';color:' + col + ';padding:8px 16px;border-radius:10px;font-weight:700;">Результат</span></div>'
        };
        if (map[kind]) { exec('insertHTML', map[kind] + '<p><br></p>'); toast('Фігуру вставлено! Клацніть всередині, щоб писати текст 🔷', false); }
      };

      const openFieldModal = (title, fields, onSubmit) => {
        const closeMod = () => { if (ov.parentNode) ov.parentNode.removeChild(ov); };
        const inpEls = {};
        const formRows = fields.map((f) => {
          const el = f.kind === 'textarea'
            ? h('textarea', { class: 'word-opt-input', style: 'min-height:76px;width:100%;', placeholder: f.placeholder || '' })
            : h('input', { type: f.type || 'text', value: f.value !== undefined ? String(f.value) : '', class: 'word-opt-input', style: 'width:100%;', placeholder: f.placeholder || '' });
          if (f.kind === 'textarea') el.value = f.value || '';
          inpEls[f.name] = el;
          return h('label', { class: 'field', style: 'display:flex;flex-direction:column;gap:4px;' }, [
            h('span', { style: 'font-size:0.8rem;font-weight:750;', text: f.label }),
            el
          ]);
        });
        const submit = () => {
          const vals = {};
          fields.forEach((f) => { vals[f.name] = inpEls[f.name].value; });
          closeMod();
          onSubmit(vals);
        };
        const ov = h('div', { class: 'word-options-overlay', role: 'dialog', 'aria-label': title }, [
          h('div', { class: 'word-options-window', style: 'width:min(460px,94vw);padding:18px 20px;' }, [
            h('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;' }, [
              h('strong', { style: 'font-size:1rem;', text: title }),
              h('button', { type: 'button', class: 'smart-drawer-del', text: '✕', onclick: closeMod })
            ]),
            h('div', { style: 'display:flex;flex-direction:column;gap:10px;margin-bottom:14px;' }, formRows),
            h('div', { style: 'display:flex;justify-content:flex-end;gap:8px;' }, [
              h('button', { type: 'button', class: 'btn btn-small', text: 'Скасувати', onclick: closeMod }),
              h('button', { type: 'button', class: 'btn btn-small btn-primary', text: 'Застосувати ✓', onclick: submit })
            ])
          ])
        ]);
        ov.addEventListener('click', (e) => { if (e.target === ov) closeMod(); });
        doc.body.appendChild(ov);
        const first = fields[0] && inpEls[fields[0].name];
        if (first) { first.focus(); if (first.select) first.select(); }
      };

      const insertTable = (preset, customRows, customCols) => {
        if (!customRows || !customCols) {
          openFieldModal('▦ Вставити таблицю', [
            { name: 'rows', label: 'Кількість рядків (1–30):', type: 'number', value: 4 },
            { name: 'cols', label: 'Кількість стовпців (1–12):', type: 'number', value: 4 }
          ], (vals) => {
            const r = Math.max(1, Math.min(30, Number(vals.rows) || 4));
            const c = Math.max(1, Math.min(12, Number(vals.cols) || 4));
            insertTable(preset, r, c);
          });
          return;
        }
        const rows = Math.max(1, Math.min(30, Number(customRows)));
        const cols = Math.max(1, Math.min(12, Number(customCols)));
        const thBg = preset === 'blue' ? '#1d4ed8;color:#fff' : preset === 'emerald' ? '#047857;color:#fff' : '#f1f5f9;color:#0f172a';
        let html = '<table style="border-collapse:collapse;width:100%;margin:10px 0;"><tbody>';
        for (let r = 0; r < rows; r++) {
          const z = (preset === 'zebra' && r > 0 && r % 2 === 0) ? 'background:#f8fafc;' : '';
          html += '<tr>';
          for (let c = 0; c < cols; c++) {
            html += r === 0 ? '<th style="border:1px solid #334155;padding:6px 8px;background:' + thBg + ';">Заголовок ' + (c + 1) + '</th>' : '<td style="border:1px solid #334155;padding:6px 8px;' + z + '">&nbsp;</td>';
          }
          html += '</tr>';
        }
        exec('insertHTML', html + '</tbody></table><p><br></p>');
      };

      const applyCellFill = (color) => {
        const b = getActiveBlock();
        const cell = (b && b.closest) ? b.closest('td,th') : null;
        if (!cell) { toast('Поставте курсор всередину комірки таблиці, щоб змінити її фон', true); return; }
        cell.style.backgroundColor = color;
        persist('Колір комірки оновлено 🎨');
      };

      const insertChecklistItem = () => {
        exec('insertHTML', '<div class="word-check-item" style="display:flex;align-items:center;gap:8px;margin:4px 0;text-indent:0;"><label contenteditable="false" style="display:inline-flex;align-items:center;cursor:pointer;"><input type="checkbox" style="width:16px;height:16px;accent-color:#2563eb;cursor:pointer;"/></label><span>Пункт чекліста...</span></div><p><br></p>');
        toast('Інтерактивний чекліст додано ☑️', false);
      };

      const saveSnapshot = (labelStr) => {
        if (!Array.isArray(cur.versions)) cur.versions = [];
        const lbl = (labelStr || '').trim() || ('Версія № ' + (cur.versions.length + 1));
        cur.versions.unshift({
          id: SP.newId('ver-'),
          label: lbl,
          savedAt: new Date().toISOString(),
          words: getMetrics().words,
          html: pageBody.innerHTML
        });
        if (cur.versions.length > 12) cur.versions = cur.versions.slice(0, 12);
        persist('Збережено версію: «' + lbl + '» 📸');
      };

      /* ---------- v7.2.5: вставлення живих даних кабінету викладача ---------- */
      const tdLoad = () => {
        const store = opts && opts.storage ? opts.storage : null;
        if (SP.TeacherView && SP.TeacherView.getTeacherStore && store) return SP.TeacherView.getTeacherStore(store);
        try { return JSON.parse(global.localStorage.getItem('studyplanner.teacherData') || 'null'); } catch (e) { return null; }
      };
      const TD = 'border:1px solid #000;padding:3px 6px;';
      const tbl = (head, rows) => '<table style="border-collapse:collapse;width:100%;margin:8px 0;font-size:10pt;"><thead><tr>' + head.map((x) => '<th style="' + TD + 'background:#e7e6e6;white-space:nowrap;text-transform:none;">' + esc(x) + '</th>').join('') + '</tr></thead><tbody>' +
        rows.map((r) => '<tr>' + r.map((c) => '<td style="' + TD + (typeof c === 'number' || (typeof c === 'string' && c.length < 9) ? 'white-space:nowrap;' : '') + '">' + (c === null || c === undefined ? '' : esc(String(c))) + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
      const insertCabinetData = (kind) => {
        const modal = SP.TeacherLms && SP.TeacherLms.modal;
        const courses = (SP.TeacherView && SP.TeacherView.DISCIPLINES) || [];
        const sel = global.getSelection();
        const saved = sel && sel.rangeCount && pageBody.contains(sel.getRangeAt(0).commonAncestorContainer) ? sel.getRangeAt(0).cloneRange() : null;
        const put = (html, msg) => {
          pageBody.focus({ preventScroll: true });
          if (saved) { const s2 = global.getSelection(); s2.removeAllRanges(); s2.addRange(saved); }
          else { const r = doc.createRange(); r.selectNodeContents(pageBody); r.collapse(false); const s2 = global.getSelection(); s2.removeAllRanges(); s2.addRange(r); }
          exec('insertHTML', html + '<p><br></p>');
          toast(msg, false);
        };
        if (!modal) { toast('Модуль кабінету викладача не завантажено', true); return; }
        if (kind === 'gradesheet') {
          const cSel = h('select', {}, courses.map((c) => h('option', { value: c.id, text: c.icon + ' ' + c.title })));
          const grpSel = h('select', {}, [h('option', { value: 'all', text: 'Усі групи' })].concat(Array.from(new Set(((tdLoad() || {}).students || []).map((x) => x.group))).map((g) => h('option', { value: g, text: g }))));
          modal('Вставити відомість оцінок', [h('label', { class: 'lms-field' }, [h('span', { text: 'Дисципліна' }), cSel]), h('label', { class: 'lms-field' }, [h('span', { text: 'Група' }), grpSel])], [{ label: 'Скасувати' }, { label: 'Вставити', primary: true, onClick: () => {
            const td = tdLoad(); const c = courses.find((x) => x.id === cSel.value) || courses[0];
            const studs = ((td && td.students) || []).filter((x) => grpSel.value === 'all' || x.group === grpSel.value).sort((a, b) => a.name.localeCompare(b.name, 'uk'));
            if (!studs.length) { toast('Немає студентів для відомості', true); return false; }
            const ects = (v) => (v === null || v === undefined || v === '' ? ['—', '—'] : v >= 90 ? ['A', 'відмінно'] : v >= 82 ? ['B', 'добре'] : v >= 74 ? ['C', 'добре'] : v >= 64 ? ['D', 'задовільно'] : v >= 60 ? ['E', 'задовільно'] : ['FX', 'незадовільно']);
            const xc = SP.TeacherLms.gradeCols ? SP.TeacherLms.gradeCols.get(td, c.id) : [];
            const rows = studs.map((st, i) => { const g = (st.grades && st.grades[c.id]) || {}; const e = ects(g.final); return [i + 1, st.name, st.group, g.m1, g.lab, g.m2].concat(xc.map((col) => (g.extra ? g.extra[col.id] : null))).concat([g.final, e[0], e[1], '']); });
            const finals = studs.map((st) => st.grades && st.grades[c.id] ? st.grades[c.id].final : null).filter((v) => v !== null && v !== undefined && v !== '');
            const avg = finals.length ? (finals.reduce((a, b) => a + Number(b), 0) / finals.length).toFixed(1) : '—';
            const q = finals.length ? Math.round(finals.filter((v) => v >= 74).length / finals.length * 100) : 0;
            put('<p style="text-align:center"><b>ЕКЗАМЕНАЦІЙНА ВІДОМІСТЬ</b></p><p style="text-align:center">Дисципліна: «' + esc(c.title) + '» • ' + (grpSel.value === 'all' ? 'усі групи' : 'група ' + esc(grpSel.value)) + ' • ' + new Date().toLocaleDateString('uk-UA') + '</p>' +
              tbl(['№', 'ПІБ студента', 'Група', 'М1', 'Лаб', 'М2'].concat(xc.map((col) => col.title)).concat(['Бал', 'ECTS', 'Оцінка', 'Підпис']), rows) +
              '<p>Середній бал: <b>' + avg + '</b> • Якість знань: <b>' + q + '%</b> • Студентів: ' + studs.length + '</p><p>Викладач _______________ Н. М. Солонинко</p>', 'Відомість «' + c.code + '» вставлено (' + studs.length + ' студ.)');
            return true;
          } }]);
        } else if (kind === 'schedule') {
          const parSel = h('select', {}, [['odd', 'Чисельник'], ['even', 'Знаменник']].map((o) => h('option', { value: o[0], text: o[1] })));
          modal('Вставити розклад тижня', [h('label', { class: 'lms-field' }, [h('span', { text: 'Тиждень' }), parSel])], [{ label: 'Скасувати' }, { label: 'Вставити', primary: true, onClick: () => {
            let ps = null;
            try { ps = SP.TeacherPowerTools && SP.TeacherPowerTools.getPowerStore ? SP.TeacherPowerTools.getPowerStore(opts && opts.storage) : null; } catch (e) {}
            const list = ps && Array.isArray(ps.schedule) ? ps.schedule.filter((x) => x.parity === parSel.value) : [];
            const days = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П’ятниця'];
            const times = ['08:30–09:50', '10:05–11:25', '11:55–13:15', '13:25–14:45', '14:55–16:15'];
            const rows = times.map((t, i) => [(i + 1) + ' пара\n' + t].concat(days.map((d) => { const it = list.find((x) => x.day === d && x.pairNum === i + 1); return it ? it.course + ' (' + it.type + ', ' + it.group + ', ' + it.room + ')' : ''; })));
            put('<p style="text-align:center"><b>РОЗКЛАД ЗАНЯТЬ ВИКЛАДАЧА Н. М. СОЛОНИНКО</b><br>' + (parSel.value === 'odd' ? 'Чисельник' : 'Знаменник') + '</p>' + tbl(['Пара'].concat(days), rows), 'Розклад вставлено (' + list.length + ' пар)');
            return true;
          } }]);
        } else if (kind === 'lms') {
          const db = SP.TeacherLms.load();
          const td = tdLoad();
          const studs = (td && td.students) || [];
          const items = db.items.filter((x) => x.status === 'published');
          if (!items.length) { toast('Немає опублікованих призначень', true); return; }
          const rows = items.map((it, i) => {
            const targets = studs.filter((s) => (it.students || []).indexOf(s.id) !== -1 || (it.groups || []).indexOf(s.group) !== -1);
            const done = targets.filter((s) => db.submissions.some((x) => x.itemId === it.id && x.studentId === s.id)).length;
            const c = courses.find((x) => x.id === it.courseId);
            return [i + 1, (SP.TeacherLms.KINDS[it.kind] || {}).name, it.title, c ? c.code : '', (it.groups || []).join(', '), (it.dueDate || '—') + ' ' + (it.dueTime || ''), done + ' / ' + targets.length];
          });
          put('<h3>Призначення студентам (станом на ' + new Date().toLocaleDateString('uk-UA') + ')</h3>' + tbl(['№', 'Тип', 'Назва', 'Дисц.', 'Групи', 'Термін', 'Здано'], rows), 'Список призначень вставлено (' + items.length + ')');
        }
      };
      /* ---------- v7.2.5: «Графа з оцінками» — додати стовпець оцінок до таблиці зі студентами ---------- */
      const insertGradeColumn = () => {
        const modal = SP.TeacherLms && SP.TeacherLms.modal;
        if (!modal) { toast('Модуль кабінету викладача не завантажено', true); return; }
        const sel = global.getSelection();
        let node = sel && sel.rangeCount ? sel.getRangeAt(0).commonAncestorContainer : null;
        if (node && node.nodeType === 3) node = node.parentNode;
        let table = node && node.closest && pageBody.contains(node) ? node.closest('table') : null;
        const td = tdLoad();
        const studs = (td && td.students) || [];
        if (!studs.length) { toast('У журналі ще немає студентів', true); return; }
        const norm = (t) => String(t || '').toLowerCase().replace(/[’'`ʼ]/g, '').replace(/\s+/g, ' ').trim();
        const findStudent = (text) => {
          const t = norm(text); if (t.length < 3) return null;
          return studs.find((st) => { const n = norm(st.name); if (t === n || t.indexOf(n) !== -1) return true; const parts = n.split(' '); return parts.length > 1 && t.indexOf(parts[0]) !== -1 && t.indexOf(parts[1]) !== -1; }) || null;
        };
        const scan = (tb) => {
          const rows = Array.from(tb.rows);
          let best = { col: -1, hits: 0 };
          const maxCols = rows.reduce((m, r) => Math.max(m, r.cells.length), 0);
          for (let c = 0; c < maxCols; c++) {
            const hits = rows.filter((r) => r.cells[c] && findStudent(r.cells[c].textContent)).length;
            if (hits > best.hits) best = { col: c, hits: hits };
          }
          return best;
        };
        if (!table || !scan(table).hits) {
          table = Array.from(pageBody.querySelectorAll('table')).find((tb) => scan(tb).hits > 0) || null;
        }
        if (!table) { toast('Не знайдено таблиці зі студентами. Вставте «Студенти ЦК F3» або «Відомість оцінок» і поставте курсор у таблицю', true); return; }
        const found = scan(table);
        const courses = (SP.TeacherView && SP.TeacherView.DISCIPLINES) || [];
        const GC = SP.TeacherLms.gradeCols;
        const cSel = h('select', {}, courses.map((c) => h('option', { value: c.id, text: c.icon + ' ' + c.title })));
        const fSel = h('select');
        const tInp = h('input', { type: 'text', maxlength: '30' });
        const fillFields = () => {
          const c = courses.find((x) => x.id === cSel.value) || courses[0];
          const base = [['final', 'Підсумок'], ['m1', 'Модуль 1'], ['lab', 'Лабораторні'], ['m2', 'Модуль 2'], ['ects', 'ECTS'], ['nat', 'Національна шкала']];
          const extra = GC ? GC.get(td, c.id).map((col) => ['col:' + col.id, '📑 ' + col.title]) : [];
          fSel.textContent = '';
          base.concat(extra).forEach((f) => fSel.appendChild(h('option', { value: f[0], text: f[1] })));
          syncTitle();
        };
        const syncTitle = () => { const c = courses.find((x) => x.id === cSel.value) || courses[0]; const o = fSel.options[fSel.selectedIndex]; tInp.value = (o ? o.text.replace('📑 ', '') : 'Оцінка') + (c ? ' (' + c.code + ')' : ''); };
        cSel.addEventListener('change', fillFields); fSel.addEventListener('change', syncTitle);
        fillFields();
        const posSel = h('select', {}, [h('option', { value: 'end', text: 'В кінці таблиці' }), h('option', { value: 'after', text: 'Одразу після стовпця з ПІБ' })]);
        modal('📑 Графа з оцінками', [
          h('p', { style: 'margin:0;color:var(--muted);font-size:.85rem', text: 'Знайдено таблицю: ' + table.rows.length + ' рядків, студентів розпізнано — ' + found.hits + '. Оцінки підставляються за прізвищем та ім’ям.' }),
          h('div', { class: 'lms-grid2' }, [h('label', { class: 'lms-field' }, [h('span', { text: 'Дисципліна' }), cSel]), h('label', { class: 'lms-field' }, [h('span', { text: 'Що вставити' }), fSel])]),
          h('div', { class: 'lms-grid2' }, [h('label', { class: 'lms-field' }, [h('span', { text: 'Заголовок графи' }), tInp]), h('label', { class: 'lms-field' }, [h('span', { text: 'Розташування' }), posSel])])
        ], [{ label: 'Скасувати' }, { label: 'Додати графу', primary: true, onClick: () => {
          const cid = cSel.value; const f = fSel.value;
          const ectsOf = (v) => (v === null || v === undefined || v === '' ? ['', ''] : v >= 90 ? ['A', 'відмінно'] : v >= 82 ? ['B', 'добре'] : v >= 74 ? ['C', 'добре'] : v >= 64 ? ['D', 'задовільно'] : v >= 60 ? ['E', 'задовільно'] : ['FX', 'незадовільно']);
          const valueFor = (st) => {
            const g = st.grades && st.grades[cid]; if (!g) return '';
            if (f.indexOf('col:') === 0) { const v = g.extra ? g.extra[f.slice(4)] : null; return v === null || v === undefined ? '' : String(v); }
            if (f === 'ects') return ectsOf(g.final)[0];
            if (f === 'nat') return ectsOf(g.final)[1];
            return g[f] === null || g[f] === undefined ? '' : String(g[f]);
          };
          const at = posSel.value === 'after' ? found.col + 1 : -1;
          let matched = 0; const added = [];
          Array.from(table.rows).forEach((r, ri) => {
            const isHead = r.parentNode.tagName === 'THEAD' || (ri === 0 && !findStudent(Array.from(r.cells).map((c) => c.textContent).join(' ')) && Array.from(r.cells).every((c) => c.tagName === 'TH' || c.textContent.length < 40));
            const ref = r.cells[Math.min(found.col, r.cells.length - 1)] || r.cells[0];
            const cell = doc.createElement(isHead ? 'th' : 'td');
            if (ref) cell.setAttribute('style', ref.getAttribute('style') || 'border:1px solid #000;padding:3px 6px;');
            cell.style.textAlign = 'center';
            cell.setAttribute('data-sp-gradecol', '1');
            if (isHead) { cell.textContent = tInp.value.trim() || 'Оцінка'; cell.style.fontWeight = '700'; }
            else { const st = r.cells[found.col] ? findStudent(r.cells[found.col].textContent) : null; if (st) { cell.textContent = valueFor(st); if (cell.textContent) matched++; } }
            if (at >= 0 && at < r.cells.length) r.insertBefore(cell, r.cells[at]); else r.appendChild(cell);
            added.push(cell);
          });
          pageBody.dispatchEvent(new Event('input', { bubbles: true }));
          toast('Графу «' + (tInp.value.trim() || 'Оцінка') + '» додано: ' + matched + ' оцінок', false);
          if (SP.TeacherLms.undoSnack) SP.TeacherLms.undoSnack('Графу з оцінками додано', () => { added.forEach((c) => { if (c.parentNode) c.parentNode.removeChild(c); }); pageBody.dispatchEvent(new Event('input', { bubbles: true })); toast('Графу прибрано ↩', false); });
          return true;
        } }]);
      };

      /* ---------- v7.2.5: голосове диктування українською (Web Speech API) ---------- */
      let dictRec = null;
      const toggleDictation = () => {
        const SR = global.SpeechRecognition || global.webkitSpeechRecognition;
        if (!SR) { toast('Диктування підтримується в Chrome та Edge', true); return; }
        if (dictRec) { dictRec.stop(); dictRec = null; toast('Диктування зупинено', false); hostEl.querySelectorAll('.is-dictating').forEach((b) => b.classList.remove('is-dictating')); return; }
        dictRec = new SR();
        dictRec.lang = 'uk-UA'; dictRec.continuous = true; dictRec.interimResults = false;
        dictRec.onresult = (ev) => {
          for (let i = ev.resultIndex; i < ev.results.length; i++) {
            if (ev.results[i].isFinal) {
              let t = ev.results[i][0].transcript.trim();
              t = t.replace(/\s*(кома)\b/gi, ',').replace(/\s*(крапка)\b/gi, '.').replace(/\s*(знак питання)\b/gi, '?').replace(/\s*(новий рядок|новий абзац)\b/gi, '\n');
              pageBody.focus({ preventScroll: true });
              if (t.indexOf('\n') !== -1) { t.split('\n').forEach((part, k) => { if (k) exec('insertParagraph'); if (part.trim()) exec('insertText', part.trim() + ' '); }); }
              else exec('insertText', t.charAt(0).toUpperCase() + t.slice(1) + ' ');
            }
          }
        };
        dictRec.onerror = (e) => { toast('Диктування: ' + (e.error === 'not-allowed' ? 'немає доступу до мікрофона' : e.error), true); dictRec = null; hostEl.querySelectorAll('.is-dictating').forEach((b) => b.classList.remove('is-dictating')); };
        dictRec.onend = () => { if (dictRec) { try { dictRec.start(); } catch (e) {} } };
        try { dictRec.start(); toast('🎤 Говоріть українською. Команди: «кома», «крапка», «новий рядок»', false); hostEl.querySelectorAll('.of-dictate-btn').forEach((b) => b.classList.add('is-dictating')); } catch (e) { toast('Не вдалося запустити мікрофон', true); dictRec = null; }
      };
      if (ui.cleanupDictation) ui.cleanupDictation();
      ui.cleanupDictation = () => { if (dictRec) { try { dictRec.stop(); } catch (e) {} dictRec = null; } };

      const insertAcademicData = (kind) => {
        const store = opts && opts.storage ? opts.storage : null;
        if (kind === 'students') {
          let tData = store && store.getTeacherData ? store.getTeacherData() : null;
          if (!tData) {
            try { tData = JSON.parse(global.localStorage.getItem('studyplanner.teacherData') || 'null'); } catch (e) {}
          }
          const studs = (tData && Array.isArray(tData.students) && tData.students.length) ? tData.students : [];
          if (!studs.length) { toast('Список студентів ЦК F3 порожній', true); return; }
          const rows = studs.map((st, idx) => '<tr><td>' + (idx + 1) + '</td><td>' + esc(st.name) + '</td><td>' + esc(st.group) + '</td><td>' + (st.attendance || 0) + '%</td><td></td></tr>').join('');
          exec('insertHTML', '<h3>Список студентів спеціальності «Комп’ютерні науки» (F3)</h3><table style="border-collapse:collapse;width:100%;margin:8px 0;"><thead><tr><th>№</th><th>ПІБ студента</th><th>Група</th><th>Відвід.</th><th>Примітка</th></tr></thead><tbody>' + rows + '</tbody></table><p><br></p>');
          toast('Вставлено список студентів (' + studs.length + ') 👥', false);
        } else if (kind === 'bells') {
          const bells = [
            ['1-ша пара', '08:30 – 09:50', 'Перерва 15 хв'],
            ['2-га пара', '10:05 – 11:25', 'Велика перерва 30 хв'],
            ['3-тя пара', '11:55 – 13:15', 'Перерва 10 хв'],
            ['4-та пара', '13:25 – 14:45', 'Перерва 10 хв'],
            ['5-та пара', '14:55 – 16:15', 'Консультації (Каб. № 55)']
          ];
          const bRows = bells.map((b) => '<tr><td><b>' + b[0] + '</b></td><td>' + b[1] + '</td><td>' + b[2] + '</td></tr>').join('');
          exec('insertHTML', '<h3>Розклад дзвінків (Кабінет № 55)</h3><table style="border-collapse:collapse;width:100%;margin:8px 0;"><thead><tr><th>Пара</th><th>Час проведення</th><th>Примітка</th></tr></thead><tbody>' + bRows + '</tbody></table><p><br></p>');
          toast('Розклад дзвінків вставлено 🔔', false);
        } else if (kind === 'tasks') {
          let tks = store && store.getTasks ? store.getTasks() : null;
          if (!tks) {
            try { tks = JSON.parse(global.localStorage.getItem('studyplanner.tasks') || '[]'); } catch (e) {}
          }
          const list = Array.isArray(tks) ? tks.filter((t) => !t.archived && t.status !== 'DONE').slice(0, 12) : [];
          if (!list.length) { toast('Активних задач у StudyPlanner не знайдено', true); return; }
          const items = list.map((t) => '<div class="word-check-item" style="display:flex;align-items:center;gap:8px;margin:4px 0;text-indent:0;"><label contenteditable="false"><input type="checkbox" style="width:15px;height:15px;accent-color:#2563eb;"/></label><span><b>' + esc(t.title) + '</b> (' + esc(t.subject || 'Загальне') + ' • до ' + esc(t.dueDate || '—') + ')</span></div>').join('');
          exec('insertHTML', '<h3>План актуальних навчальних завдань (StudyPlanner)</h3>' + items + '<p><br></p>');
          toast('Вставлено ' + list.length + ' активних задач зі StudyPlanner 📋', false);
        } else if (kind === 'header_ck') {
          exec('insertHTML', '<p style="text-align:center"><b>МІНІСТЕРСТВО ОСВІТИ І НАУКИ УКРАЇНИ</b><br/>ЦИКЛОВА КОМІСІЯ СПЕЦІАЛЬНОСТІ «КОМП’ЮТЕРНІ НАУКИ» (F3)<br/><i>Кабінет № 55 • Голова комісії: Солонинко Наталія Миколаївна</i></p><hr/><p><br></p>');
          toast('Офіційну шапку ЦК F3 вставлено 🏛️', false);
        }
      };

      const getActiveTableAndCell = () => {
        const b = getActiveBlock();
        const cell = (b && b.closest) ? b.closest('td,th') : null;
        const tbl = (cell && cell.closest('table')) || (b && b.closest && b.closest('table')) || pageBody.querySelector('table:last-of-type');
        return { tbl: tbl, cell: cell };
      };
      const addRow = () => {
        const ctxT = getActiveTableAndCell();
        if (!ctxT.tbl || !ctxT.tbl.rows.length) { toast('Спочатку вставте таблицю', true); return; }
        const insIdx = ctxT.cell && ctxT.cell.parentElement ? (ctxT.cell.parentElement.rowIndex + 1) : -1;
        const tr = ctxT.tbl.insertRow(insIdx);
        for (let i = 0; i < ctxT.tbl.rows[0].cells.length; i++) { const td = tr.insertCell(-1); td.style.cssText = 'border:1px solid #334155;padding:6px 8px;'; td.innerHTML = '&nbsp;'; }
        persist('Додано рядок ➕');
      };
      const addCol = () => {
        const ctxT = getActiveTableAndCell();
        if (!ctxT.tbl || !ctxT.tbl.rows.length) { toast('Спочатку вставте таблицю', true); return; }
        for (let r = 0; r < ctxT.tbl.rows.length; r++) { const td = ctxT.tbl.rows[r].insertCell(-1); td.style.cssText = r === 0 ? 'border:1px solid #334155;padding:6px 8px;background:#f1f5f9;font-weight:700;' : 'border:1px solid #334155;padding:6px 8px;'; td.innerHTML = r === 0 ? 'Стовпець' : '&nbsp;'; }
        persist('Додано стовпець ➕');
      };
      const delRow = () => {
        const ctxT = getActiveTableAndCell();
        if (!ctxT.tbl || ctxT.tbl.rows.length <= 1) { toast('Неможливо видалити єдиний рядок', true); return; }
        const rIdx = ctxT.cell && ctxT.cell.parentElement ? ctxT.cell.parentElement.rowIndex : -1;
        ctxT.tbl.deleteRow(rIdx);
        persist('Рядок видалено ➖');
      };
      const delCol = () => {
        const ctxT = getActiveTableAndCell();
        if (!ctxT.tbl || !ctxT.tbl.rows.length || ctxT.tbl.rows[0].cells.length <= 1) { toast('Неможливо видалити єдиний стовпець', true); return; }
        const cIdx = ctxT.cell ? ctxT.cell.cellIndex : (ctxT.tbl.rows[0].cells.length - 1);
        for (let r = 0; r < ctxT.tbl.rows.length; r++) {
          if (cIdx < ctxT.tbl.rows[r].cells.length) ctxT.tbl.rows[r].deleteCell(cIdx);
        }
        persist('Стовпець видалено ➖');
      };
      const stripeTable = () => {
        const ctxT = getActiveTableAndCell();
        if (!ctxT.tbl) { toast('Спочатку поставте курсор у таблицю', true); return; }
        for (let r = 1; r < ctxT.tbl.rows.length; r++) {
          const bg = (r % 2 === 0) ? '#f1f5f9' : '';
          for (let c = 0; c < ctxT.tbl.rows[r].cells.length; c++) {
            ctxT.tbl.rows[r].cells[c].style.backgroundColor = bg;
          }
        }
        persist('Зебра-оформлення таблиці оновлено 🦓');
      };
      const insertChart = () => {
        openFieldModal('📊 Вставити діаграму показників', [
          { name: 'title', label: 'Заголовок діаграми:', value: '📊 Діаграма показників' },
          { name: 'raw', label: 'Дані (Назва:Число через кому):', value: 'КМ:92, ОС:88, ТСПП:96, Інформатика:94' }
        ], (vals) => {
          const raw = (vals.raw || '').trim();
          if (!raw) return;
          const pts = raw.split(',').map((p) => { const kv = p.split(':'); return { l: (kv[0] || '').trim() || 'Пункт', v: Math.max(1, Number(kv[1]) || 50) }; });
          const maxV = Math.max(...pts.map((x) => x.v));
          const bars = pts.map((x) => '<div style="display:flex;align-items:center;gap:8px;margin:4px 0;"><span style="width:110px;font-size:11pt;font-weight:700;">' + esc(x.l) + '</span><div style="flex:1;background:#e2e8f0;height:18px;border-radius:4px;overflow:hidden;"><div style="width:' + Math.round((x.v / maxV) * 100) + '%;background:#2563eb;height:100%;"></div></div><strong style="width:36px;text-align:right;font-size:11pt;">' + x.v + '</strong></div>').join('');
          exec('insertHTML', '<div style="border:1px solid #cbd5e1;border-radius:8px;padding:12px 14px;margin:10px 0;text-indent:0;"><div style="font-weight:800;margin-bottom:6px;">' + esc(vals.title || '📊 Діаграма') + '</div>' + bars + '</div><p><br></p>');
          toast('Діаграму вставлено в документ! 📊', false);
        });
      };
      const autoTypographyDstu = () => {
        if (st.locked) { toast('Зніміть захист документа', true); return; }
        const walker = doc.createTreeWalker(pageBody, NodeFilter.SHOW_TEXT);
        let n, fixed = 0;
        while ((n = walker.nextNode())) {
          if (n.parentElement && n.parentElement.closest('code,pre')) continue;
          const orig = n.nodeValue;
          let txt = orig.replace(/"([^"]+)"/g, '«$1»').replace(/\s+-\s+/g, ' — ').replace(/ {2,}/g, ' ');
          if (txt !== orig) { n.nodeValue = txt; fixed++; }
        }
        persist(fixed ? 'Типографіку ДСТУ покращено («лапки», — тире, пробіли) ✨' : 'Типографіка вже відповідає ДСТУ ✓');
      };
      const openPaintPicker = () => {
        let studioData = null;
        try { studioData = JSON.parse(global.localStorage.getItem('studyplanner.teacherStudio') || 'null'); } catch (e) {}
        const sketches = (studioData && Array.isArray(studioData.savedSketches)) ? studioData.savedSketches : [];
        if (!sketches.length) {
          toast('Спочатку намалюйте і збережіть схему у «Студії Paint (Windows 11)» 🎨', true);
          return;
        }
        const closeMod = () => { if (ov.parentNode) ov.parentNode.removeChild(ov); };
        const ov = h('div', { class: 'word-options-overlay', role: 'dialog', 'aria-label': 'Вставка малюнка з Paint' }, [
          h('div', { class: 'word-options-window', style: 'width:min(620px,95vw);padding:18px 20px;' }, [
            h('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;' }, [
              h('strong', { style: 'font-size:1rem;', text: '🎨 Обрати схему або ілюстрацію з Paint (' + sketches.length + ')' }),
              h('button', { type: 'button', class: 'smart-drawer-del', text: '✕', onclick: closeMod })
            ]),
            h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;max-height:340px;overflow-y:auto;' }, sketches.map((sk) =>
              h('button', {
                type: 'button', class: 'word-bs-tpl-card', style: 'padding:8px;',
                onclick: () => {
                  closeMod();
                  exec('insertHTML', '<p style="text-align:center;"><img src="' + sk.dataUrl + '" style="max-width:100%;border:1px solid #cbd5e1;border-radius:6px;" alt="' + esc(sk.title) + '"/></p><p style="text-align:center;font-style:italic;font-size:10.5pt;">' + esc(sk.title) + '</p><p><br></p>');
                  toast('Малюнок із Paint вставлено у документ! 🎨', false);
                }
              }, [
                h('img', { src: sk.dataUrl, alt: sk.title, style: 'width:100%;height:88px;object-fit:cover;border-radius:6px;margin-bottom:6px;' }),
                h('strong', { style: 'font-size:0.78rem;', text: sk.title })
              ])
            ))
          ])
        ]);
        ov.addEventListener('click', (e) => { if (e.target === ov) closeMod(); });
        doc.body.appendChild(ov);
      };
      let copiedStyle = null;
      const formatPainter = () => {
        const sel = global.getSelection();
        if (!sel || sel.isCollapsed) { toast('Виділіть текст-зразок, натисніть «Формат за зразком», а потім виділіть інший текст і натисніть ще раз', false); return; }
        if (!copiedStyle) {
          const el = sel.anchorNode && sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode;
          const cs = el ? global.getComputedStyle(el) : null;
          copiedStyle = cs ? { fontWeight: cs.fontWeight, fontStyle: cs.fontStyle, color: cs.color, fontFamily: cs.fontFamily } : null;
          toast('🖌️ Формат скопійовано! Тепер виділіть інший текст і натисніть «Формат за зразком» ще раз', false);
        } else {
          if (copiedStyle.color) exec('foreColor', copiedStyle.color);
          if (copiedStyle.fontFamily) exec('fontName', copiedStyle.fontFamily.replace(/['"]/g, '').split(',')[0]);
          if (Number(copiedStyle.fontWeight) >= 600 || copiedStyle.fontWeight === 'bold') exec('bold');
          if (copiedStyle.fontStyle === 'italic') exec('italic');
          copiedStyle = null;
          toast('🖌️ Формат застосовано!', false);
        }
      };
      const sortParagraphs = () => {
        const ps = Array.from(pageBody.querySelectorAll(':scope > p')).filter((p) => p.innerText.trim().length > 0);
        if (ps.length < 2) { toast('Потрібно щонайменше 2 абзаци для сортування А→Я', true); return; }
        ps.sort((a, b) => a.innerText.trim().localeCompare(b.innerText.trim(), 'uk-UA'));
        ps.forEach((p) => pageBody.appendChild(p));
        persist('Абзаци відсортовано А→Я 🔤');
      };
      const translateSelection = () => {
        const sel = global.getSelection();
        const txt = (sel && !sel.isCollapsed ? sel.toString() : (pageBody.innerText || '').slice(0, 800)).trim();
        if (!txt) { toast('Немає тексту для перекладу', true); return; }
        global.open('https://translate.google.com/?sl=auto&tl=en&text=' + encodeURIComponent(txt) + '&op=translate', '_blank', 'noopener,noreferrer');
      };
      const exportMd = () => {
        const md = '# ' + cur.title + '\n\n' + (pageBody.innerText || '');
        download(md, safeName(cur.title) + '.md', 'text/markdown;charset=utf-8');
        toast('Markdown (.md) завантажено! 📝', false);
      };

      const changeCase = (mode) => {
        const sel = global.getSelection();
        if (!sel || sel.isCollapsed) { toast('Виділіть текст для зміни регістру', false); return; }
        const t = sel.toString();
        const out = mode === 'upper' ? t.toUpperCase() : mode === 'lower' ? t.toLowerCase() : (t.charAt(0).toUpperCase() + t.slice(1).toLowerCase());
        exec('insertText', out);
      };

      const findReplace = () => {
        if (openFindBarFn) { openFindBarFn(); return; }
      };

      const insertTOC = () => {
        const heads = Array.from(pageBody.querySelectorAll('h1,h2,h3'));
        if (!heads.length) { toast('Додайте в документ хоча б один Заголовок 1–3, щоб згенерувати Зміст', true); return; }
        const items = heads.map((el, i) => '<li style="margin-left:' + (el.tagName === 'H3' ? '24px' : el.tagName === 'H2' ? '12px' : '0') + ';">' + esc(el.innerText.trim()) + '</li>').join('');
        exec('insertHTML', '<div style="border:1px solid #cbd5e1;background:#f8fafc;padding:12px 16px;border-radius:8px;margin:10px 0;"><b>📑 ЗМІСТ ДОКУМЕНТА</b><ol style="margin:6px 0 0;">' + items + '</ol></div><p><br></p>');
        toast('Автоматичний зміст вставлено! 📑', false);
      };

      const toggleReadAloud = () => {
        if (!global.speechSynthesis) { toast('Озвучення не підтримується цим браузером', true); return; }
        if (ui.speaking) { global.speechSynthesis.cancel(); ui.speaking = false; toast('Читання вголос зупинено', false); return; }
        const txt = (pageBody.innerText || '').trim();
        if (!txt) { toast('Аркуш порожній', true); return; }
        const u = new SpeechSynthesisUtterance(txt.slice(0, 3500));
        u.lang = 'uk-UA';
        u.onend = () => { ui.speaking = false; };
        ui.speaking = true;
        global.speechSynthesis.speak(u);
        toast('🔊 Читання вголос розпочато (натисніть ще раз, щоб зупинити)', false);
      };

      const exportDocx = () => {
        persist();
        if (!SP.DocxExport || !SP.PptxExport) { toast('Модуль .docx не завантажено', true); return; }
        try { const r = SP.DocxExport.download({ title: cur.title, html: pageBody.innerHTML, settings: st }); toast('Документ Microsoft Word (.docx) збережено: ' + r.name + ' (' + Math.max(1, Math.round(r.size / 1024)) + ' КБ) 📘', false); }
        catch (e) { toast('Помилка експорту .docx: ' + e.message, true); }
      };
      const exportDoc = () => { persist(); download('\ufeff' + wrapHtml(cur.title, cur.html, true, st), safeName(cur.title) + '.doc', 'application/msword'); toast('Файл Word (.doc) завантажено! 📘', false); };
      const exportHtml = () => { download(wrapHtml(cur.title, pageBody.innerHTML, false, st), safeName(cur.title) + '.html', 'text/html;charset=utf-8'); toast('HTML-файл завантажено', false); };
      const exportTxt = () => { download(pageBody.innerText || '', safeName(cur.title) + '.txt', 'text/plain;charset=utf-8'); toast('TXT-файл завантажено', false); };
      const printDoc = () => {
        persist();
        const iframe = doc.createElement('iframe');
        iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
        doc.body.appendChild(iframe);
        const idoc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
        if (!idoc) { doc.body.removeChild(iframe); return; }
        idoc.open(); idoc.write(wrapHtml(cur.title, pageBody.innerHTML, false, st)); idoc.close();
        global.setTimeout(() => {
          try { iframe.contentWindow.focus(); iframe.contentWindow.print(); } catch (err) {}
          global.setTimeout(() => { if (iframe.parentNode) iframe.parentNode.removeChild(iframe); }, 1500);
        }, 220);
      };

      const imgInp = h('input', { type: 'file', accept: 'image/*', style: 'display:none;' });
      imgInp.addEventListener('change', () => {
        const f = imgInp.files && imgInp.files[0];
        if (!f || f.size > 1.8 * 1024 * 1024) { if (f) toast('Оберіть зображення до 1.8 МБ', true); return; }
        const r = new FileReader(); r.onload = (ev) => exec('insertImage', ev.target.result); r.readAsDataURL(f);
      });
      const openInp = h('input', { type: 'file', accept: '.docx,.doc,.htm,.html,.txt,.md', style: 'display:none;' });
      openInp.addEventListener('change', () => {
        const f = openInp.files && openInp.files[0];
        if (!f) return;
        if (/\.docx$/i.test(f.name)) {
          if (!SP.DocxExport) { toast('Модуль .docx не завантажено', true); return; }
          f.arrayBuffer().then((buf) => SP.DocxExport.parse(buf)).then((res) => {
            const nd = { id: SP.newId('wd-'), title: res.title || f.name.replace(/\.[^.]+$/, ''), html: res.html.replace(/<script[\s\S]*?<\/script>/gi, ''), pinned: false, updatedAt: new Date().toISOString(), settings: buildNewDocSettings(prefs) };
            docs.unshift(nd); ui.activeId = nd.id; ui.backstageOpen = false; save(docs); toast('Відкрито документ Word «' + f.name + '» 📘', false); rerenderInPlace();
          }).catch((e) => toast('Не вдалося відкрити .docx: ' + (e && e.message ? e.message : e), true));
          openInp.value = '';
          return;
        }
        const r = new FileReader();
        r.onload = (ev) => {
          let content = String(ev.target.result || '');
          if (/\.(doc|html?)$/i.test(f.name) || /<\/?(html|body|p|div)\b/i.test(content)) {
            const m = content.match(/<body[^>]*>([\s\S]*)<\/body>/i);
            content = (m ? m[1] : content).replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+="[^"]*"/gi, '');
          } else { content = content.split(/\r?\n/).map((l) => '<p>' + (esc(l) || '<br>') + '</p>').join(''); }
          const nd = { id: SP.newId('wd-'), title: f.name.replace(/\.[^.]+$/, ''), html: content, pinned: false, updatedAt: new Date().toISOString(), settings: buildNewDocSettings(prefs) };
          docs.unshift(nd); ui.activeId = nd.id; ui.backstageOpen = false; save(docs); toast('Відкрито «' + f.name + '» 📂', false); rerenderInPlace();
        };
        r.readAsText(f);
      });

      /* ======================================================================
         1. ВЕРХНЯ ПАНЕЛЬ У СТИЛІ MS WORD 365 (Автозбереження, Назва, Пошук, Gmail)
         ====================================================================== */
      const autoCb = h('input', { type: 'checkbox', checked: Boolean(prefs.autosave) });
      autoCb.addEventListener('change', () => { prefs.autosave = autoCb.checked; savePrefs(prefs); statusSavedEl.textContent = prefs.autosave ? '💾 Автозбереження УВІМК.' : '📝 Ручне збереження'; toast(prefs.autosave ? 'Автозбереження увімкнено' : 'Автозбереження вимкнено', false); });

      const titleInp = h('input', { type: 'text', class: 'word-365-title-inp', value: cur.title, placeholder: 'Назва документа...' });
      titleInp.addEventListener('change', () => { cur.title = titleInp.value.trim() || 'Документ без назви'; persist('Назву оновлено'); });

      const topSearchInp = h('input', { type: 'search', class: 'word-365-search', value: ui.docSearch, placeholder: '🔍 Пошук у документі (Enter)...' });
      topSearchInp.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') {
          e.preventDefault();
          ui.docSearch = topSearchInp.value.trim();
          if (openFindBarFn) openFindBarFn(ui.docSearch);
          else if (ui.docSearch) findReplace();
        }
      });

      const qatBtn = (icon, title, fn) => h('button', { type: 'button', class: 'of-qat-btn', title: title, onmousedown: (e) => e.preventDefault(), onclick: fn }, [ofIco(icon, 16)]);
      const titleBar = h('div', { class: 'word-365-titlebar of-titlebar' }, [
        h('div', { class: 'of-tb-left' }, [
          h('span', { class: 'of-app-badge is-app', title: 'StudyPlanner Word' }, [SP.AppIcons ? SP.AppIcons.el('word', 28) : ofIco('word', 22)]),
          h('label', { class: 'of-autosave', title: 'Увімкнути або вимкнути автозбереження' }, [h('span', { text: 'Автозбереження' }), autoCb, h('span', { class: 'of-switch' })]),
          qatBtn('save', 'Зберегти (Ctrl+S)', () => persist('Документ збережено')),
          qatBtn('undo', 'Скасувати (Ctrl+Z)', () => exec('undo')),
          qatBtn('redo', 'Повторити (Ctrl+Y)', () => exec('redo')),
          qatBtn('version', 'Зберегти контрольну версію', () => {
            openFieldModal('Зберегти версію документа', [
              { name: 'label', label: 'Назва контрольної версії:', value: 'Версія від ' + new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }) }
            ], (v) => saveSnapshot(v.label));
          }),
          qatBtn('print', 'Друк (Ctrl+P)', printDoc)
        ]),
        h('div', { class: 'of-tb-center' }, [titleInp, h('span', { class: 'of-tb-saved', text: '• Збережено на цьому пристрої' })]),
        h('div', { class: 'of-tb-right' }, [
          h('label', { class: 'of-search' }, [ofIco('find', 15), topSearchInp]),
          h('button', { type: 'button', class: 'of-tb-action', title: 'Зберегти як документ Microsoft Word (.docx)', onclick: exportDocx }, [ofIco('download', 15), h('span', { text: '.docx' })]),
          h('button', { type: 'button', class: 'of-share-btn', title: 'Надіслати документ поштою', onclick: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openGmailQuickModal('', cur.title, pageBody.innerText || ''); } }, [ofIco('share', 15), h('span', { text: 'Спільний доступ' })]),
          h('button', { type: 'button', class: 'of-qat-btn', title: 'Параметри Word', onclick: () => openWordOptionsDialog(rerenderInPlace) }, [ofIco('settings', 16)])
        ])
      ]);
      topSearchInp.placeholder = 'Пошук (Alt+Q)';

      /* ======================================================================
         2. BACKSTAGE VIEW «ФАЙЛ» (ТОЧНО ЯК НА СКРІНШОТІ № 10 MS WORD 365)
         ====================================================================== */
      const createFromTpl = (tpl) => {
        const nd = { id: SP.newId('wd-'), title: tpl.id === 'blank' ? ('Документ ' + (docs.length + 1)) : tpl.title, html: tpl.html, pinned: false, updatedAt: new Date().toISOString(), settings: buildNewDocSettings(prefs) };
        docs.unshift(nd); ui.activeId = nd.id; ui.backstageOpen = false; save(docs);
        toast('Створено документ «' + nd.title + '» 📄', false); rerenderInPlace();
      };
      // v7.2.9: шаблон, переданий з кабінету (наприклад, «Різдвяне привітання»)
      let pendingTpl = null;
      try { pendingTpl = global.localStorage.getItem('studyplanner.wordPendingTemplate'); if (pendingTpl) global.localStorage.removeItem('studyplanner.wordPendingTemplate'); } catch (e) {}
      if (pendingTpl) { const tp = TEMPLATES.find((x) => x.id === pendingTpl); if (tp) global.setTimeout(() => createFromTpl(tp), 0); }

      const backstageView = ui.backstageOpen ? h('div', { class: 'word-backstage' }, [
        h('aside', { class: 'word-backstage-nav' }, [
          h('button', { type: 'button', class: 'word-bs-back', text: '← Повернутися до документа', onclick: () => { ui.backstageOpen = false; rerenderInPlace(); } }),
          ...[
            ['home', '🏠 Основне'],
            ['new', '➕ Створити'],
            ['open', '📂 Відкрити файл'],
            ['info', 'ℹ️ Відомості'],
            ['save', '💾 Зберегти / Експорт'],
            ['print', '🖨️ Друк / PDF'],
            ['options', '⚙️ Параметри Word']
          ].map((it) => h('button', {
            type: 'button',
            class: 'word-bs-btn' + (ui.backstageTab === it[0] ? ' active' : ''),
            text: it[1],
            onclick: () => {
              if (it[0] === 'open') { openInp.click(); return; }
              if (it[0] === 'print') { ui.backstageOpen = false; printDoc(); rerenderInPlace(); return; }
              if (it[0] === 'options') { openWordOptionsDialog(rerenderInPlace); return; }
              ui.backstageTab = it[0]; rerenderInPlace();
            }
          }))
        ]),
        h('div', { class: 'word-backstage-content' }, (function () {
          if (ui.backstageTab === 'info') {
            const m = getMetrics();
            const versions = Array.isArray(cur.versions) ? cur.versions : [];
            return [
              h('h2', { style: 'margin:0 0 12px;', text: 'ℹ️ Відомості та історія версій документа' }),
              h('div', { class: 'word-about-grid' }, [
                h('div', { class: 'word-about-card' }, [
                  h('div', { class: 'word-about-kv' }, [h('span', { class: 'word-about-k', text: 'Назва:' }), h('strong', { class: 'word-about-v', text: cur.title })]),
                  h('div', { class: 'word-about-kv' }, [h('span', { class: 'word-about-k', text: 'Оновлено:' }), h('strong', { class: 'word-about-v', text: new Date(cur.updatedAt).toLocaleString('uk-UA') })]),
                  h('div', { class: 'word-about-kv' }, [h('span', { class: 'word-about-k', text: 'Слів / Символів:' }), h('strong', { class: 'word-about-v', text: m.words + ' / ' + m.chars })]),
                  h('div', { class: 'word-about-kv' }, [h('span', { class: 'word-about-k', text: 'Сторінок / Таблиць / Фігур:' }), h('strong', { class: 'word-about-v', text: m.pages + ' / ' + m.tables + ' / ' + m.shapes })]),
                  h('div', { class: 'word-about-kv' }, [h('span', { class: 'word-about-k', text: 'Автор копії:' }), h('strong', { class: 'word-about-v', text: prefs.userName + ' (' + prefs.userInitials + ')' })])
                ]),
                h('div', { class: 'word-about-card' }, [
                  h('strong', { style: 'display:block; margin-bottom:8px;', text: '🛡️ Захист та дії з документом' }),
                  h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;' }, [
                    h('button', { type: 'button', class: 'btn btn-small', text: st.locked ? '🔓 Зняти захист' : '🔒 Захистити (Лише читання)', onclick: () => { st.locked = !st.locked; persist(st.locked ? 'Документ захищено 🔒' : 'Захист знято 🔓'); rerenderInPlace(); } }),
                    h('button', { type: 'button', class: 'btn btn-small', text: '⧉ Зберегти копію', onclick: () => { const c = Object.assign({}, cur, { id: SP.newId('wd-'), title: cur.title + ' (копія)', updatedAt: new Date().toISOString(), settings: Object.assign({}, st), versions: [] }); docs.unshift(c); ui.activeId = c.id; save(docs); toast('Копію створено', false); rerenderInPlace(); } }),
                    h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '📸 Зберегти знімок версії', onclick: () => { saveSnapshot('Знімок ' + new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })); rerenderInPlace(); } })
                  ]),
                  h('strong', { style: 'display:block; margin-bottom:6px;', text: '🕒 Історія версій (' + versions.length + ')' }),
                  versions.length
                    ? h('div', { class: 'word-versions-list' }, versions.map((v) =>
                        h('div', { class: 'word-version-row' }, [
                          h('div', {}, [
                            h('strong', { text: v.label }),
                            h('span', { text: new Date(v.savedAt).toLocaleString('uk-UA') + ' • ' + v.words + ' сл.' })
                          ]),
                          h('div', { style: 'display:flex; gap:4px;' }, [
                            h('button', {
                              type: 'button', class: 'btn btn-small btn-primary', text: '↩️ Відновити',
                              onclick: () => {
                                saveSnapshot('Авторезерв перед відновленням');
                                cur.html = v.html;
                                pageBody.innerHTML = v.html;
                                ui.backstageOpen = false;
                                persist('Відновлено версію «' + v.label + '» ✅');
                                rerenderInPlace();
                              }
                            }),
                            h('button', {
                              type: 'button', class: 'smart-drawer-del', title: 'Видалити знімок', text: '✕',
                              onclick: () => {
                                cur.versions = cur.versions.filter((x) => x.id !== v.id);
                                save(docs);
                                rerenderInPlace();
                              }
                            })
                          ])
                        ])
                      ))
                    : h('div', { style: 'font-size:0.8rem; color:var(--muted);', text: 'Поки немає збережених версій. Натисніть «📸 Зберегти знімок версії», щоб зафіксувати поточний стан.' })
                ])
              ])
            ];
          }
          if (ui.backstageTab === 'save') {
            return [
              h('h2', { style: 'margin:0 0 12px;', text: '💾 Зберегти та експортувати' }),
              h('div', { style: 'display:flex; gap:10px; flex-wrap:wrap;' }, [
                h('button', { type: 'button', class: 'btn btn-primary', text: '💾 Зберегти у браузері', onclick: () => { persist('Збережено!'); ui.backstageOpen = false; rerenderInPlace(); } }),
                h('button', { type: 'button', class: 'btn btn-celebrate', text: '📘 Документ Word (.docx)', onclick: exportDocx }),
                h('button', { type: 'button', class: 'btn', text: '📄 Word 97–2003 (.doc)', onclick: exportDoc }),
                h('button', { type: 'button', class: 'btn', text: '🌐 Веб-сторінка (.html)', onclick: exportHtml }),
                h('button', { type: 'button', class: 'btn', text: '📝 Markdown (.md)', onclick: exportMd }),
                h('button', { type: 'button', class: 'btn', text: '📝 Звичайний текст (.txt)', onclick: exportTxt }),
                h('button', { type: 'button', class: 'btn', text: '🖨️ Друк / Зберегти як PDF', onclick: () => { ui.backstageOpen = false; printDoc(); rerenderInPlace(); } })
              ])
            ];
          }
          return [
            h('h2', { style: 'margin:0 0 12px;', text: 'Створити документ' }),
            h('div', { class: 'word-bs-tpl-grid of-tpl-grid' }, TEMPLATES.map((t) => {
              const pg = h('div', { class: 'of-tpl-page' });
              pg.innerHTML = t.html;
              return h('button', { type: 'button', class: 'word-bs-tpl-card of-tpl-card', title: 'Створити: ' + t.title, onclick: () => createFromTpl(t) }, [
                h('div', { class: 'of-tpl-thumb' }, [pg, h('span', { class: 'of-tpl-badge', text: t.icon })]),
                h('strong', { text: t.title })
              ]);
            })),
            h('h3', { style: 'margin:18px 0 8px;', text: 'Останні документи (' + docs.length + ')' }),
            h('div', { class: 'word-doc-list' }, docs.map((d) =>
              h('div', { class: 'word-doc-item' + (d.id === cur.id ? ' active' : ''), onclick: () => { ui.activeId = d.id; ui.backstageOpen = false; rerenderInPlace(); } }, [
                h('div', { style: 'flex:1;' }, [
                  h('div', { class: 'word-doc-name', text: (d.pinned ? '📌 ' : '📘 ') + d.title }),
                  h('div', { style: 'font-size:0.72rem; color:var(--muted);', text: 'Змінено: ' + new Date(d.updatedAt).toLocaleString('uk-UA') })
                ]),
                h('button', { type: 'button', class: 'smart-drawer-del', text: '📌', onclick: (e) => { e.stopPropagation(); d.pinned = !d.pinned; save(docs); rerenderInPlace(); } })
              ])
            ))
          ];
        })())
      ]) : null;

      /* ======================================================================
         3. СТРІЧКА ВКЛАДОК MS WORD 365 (Основне / Вставлення / Конструктор / Макет / Посилання / Рецензування / Подання / Довідка)
         ====================================================================== */
      /* ---------- Точні розміри шрифту в пунктах (як у MS Word) ---------- */
      const SIZE_STEPS = [8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];
      const selectionInsidePage = () => {
        const sel = global.getSelection();
        return Boolean(sel && sel.rangeCount && pageBody.contains(sel.getRangeAt(0).commonAncestorContainer));
      };
      const caretComputed = () => {
        const sel = global.getSelection();
        if (!sel || !sel.rangeCount) return null;
        let n = sel.anchorNode;
        if (n && n.nodeType === 3) n = n.parentElement;
        if (!n || !pageBody.contains(n)) return null;
        return global.getComputedStyle(n);
      };
      const applyFontSizePt = (pt) => {
        pt = Math.max(1, Math.min(400, Number(pt) || 12));
        const sel = global.getSelection();
        if (sel && !sel.isCollapsed && selectionInsidePage()) {
          if (st.locked) { toast('Документ захищено (лише читання)', true); return; }
          try { doc.execCommand('styleWithCSS', false, false); } catch (e) {}
          doc.execCommand('fontSize', false, '7');
          pageBody.querySelectorAll('font[size="7"]').forEach((f) => {
            const sp = doc.createElement('span');
            sp.style.fontSize = pt + 'pt';
            while (f.firstChild) sp.appendChild(f.firstChild);
            f.parentNode.replaceChild(sp, f);
          });
          pageBody.querySelectorAll('span[style*="xxx-large"]').forEach((s) => { s.style.fontSize = pt + 'pt'; });
          cur.html = pageBody.innerHTML; updateStats(); if (prefs.autosave) persist();
        } else {
          st.fontSizePt = pt; applyPageStyles(); persist('Розмір шрифту документа: ' + pt + ' пт');
        }
        sizeInp.value = String(pt);
      };
      const stepFontSize = (dir) => {
        const cs = caretComputed();
        const curPt = cs ? Math.round(parseFloat(cs.fontSize) * 0.75 * 2) / 2 : Number(st.fontSizePt);
        let next = curPt;
        if (dir > 0) next = SIZE_STEPS.find((v) => v > curPt) || curPt + 10;
        else next = SIZE_STEPS.slice().reverse().find((v) => v < curPt) || Math.max(1, curPt - 1);
        applyFontSizePt(next);
      };

      const fontSel = h('select', { class: 'word-tb-select of-font-sel', title: 'Шрифт' }, FONTS.map((f) => h('option', { value: f, text: f, selected: st.font === f, style: 'font-family:"' + f + '"' })));
      fontSel.addEventListener('change', () => {
        const sel = global.getSelection();
        if (sel && !sel.isCollapsed && selectionInsidePage()) exec('fontName', fontSel.value);
        else { st.font = fontSel.value; applyPageStyles(); persist('Шрифт: ' + st.font); }
      });
      const sizeListId = 'word-size-list-' + Math.random().toString(36).slice(2, 7);
      const sizeInp = h('input', { type: 'text', class: 'word-tb-select of-size-inp', title: 'Розмір шрифту (пт) — введіть число й натисніть Enter', value: String(st.fontSizePt), list: sizeListId, inputmode: 'decimal' });
      const sizeList = h('datalist', { id: sizeListId }, SIZE_STEPS.map((v) => h('option', { value: String(v) })));
      let savedRangeForSize = null;
      sizeInp.addEventListener('mousedown', () => {
        const sel = global.getSelection();
        savedRangeForSize = (sel && sel.rangeCount && selectionInsidePage()) ? sel.getRangeAt(0).cloneRange() : null;
      });
      let sizeCommitted = false;
      const commitSize = () => {
        if (sizeCommitted) return;
        sizeCommitted = true;
        if (savedRangeForSize) {
          const sel = global.getSelection();
          sel.removeAllRanges(); sel.addRange(savedRangeForSize);
        }
        applyFontSizePt(sizeInp.value.replace(',', '.'));
        savedRangeForSize = null;
        try { pageBody.focus({ preventScroll: true }); } catch (e) {}
      };
      sizeInp.addEventListener('focus', () => { sizeCommitted = false; });
      sizeInp.addEventListener('input', () => { sizeCommitted = false; });
      sizeInp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); commitSize(); } });
      sizeInp.addEventListener('change', commitSize);

      const colorInp = h('input', { type: 'color', value: '#c00000', class: 'word-tb-color', title: 'Вибрати колір шрифту' });
      colorInp.addEventListener('input', () => { fontColorBar.style.background = colorInp.value; exec('foreColor', colorInp.value); });
      const hlInp = h('input', { type: 'color', value: '#ffff00', class: 'word-tb-color', title: 'Вибрати колір виділення тексту' });
      hlInp.addEventListener('input', () => { hlColorBar.style.background = hlInp.value; exec('hiliteColor', hlInp.value); });
      const fontColorBar = h('span', { class: 'of-color-bar', style: 'background:' + colorInp.value });
      const hlColorBar = h('span', { class: 'of-color-bar', style: 'background:' + hlInp.value });
      const splitColor = (icon, title, bar, inp, applyFn) => h('span', { class: 'of-split' }, [
        h('button', { type: 'button', class: 'of-btn of-color-btn', title: title, onmousedown: (e) => e.preventDefault(), onclick: applyFn }, [ofIco(icon), bar]),
        h('label', { class: 'of-split-arrow', title: 'Інші кольори...' }, [ofIco('chevronDown', 10), inp])
      ]);
      const fillInp = h('input', { type: 'color', value: '#dbeafe', class: 'word-tb-color', title: 'Заливка абзацу' });
      fillInp.addEventListener('input', () => applyFill(fillInp.value));
      const borderSel = h('select', { class: 'word-tb-select of-mini-sel', title: 'Межі абзацу' }, [
        ['', 'Межі'], ['box', 'Рамка'], ['bottom', 'Знизу'], ['callout', 'Виноска'], ['dashed', 'Пунктир'], ['double', 'Подвійна'], ['none', 'Без меж']
      ].map((o) => h('option', { value: o[0], text: o[1] })));
      borderSel.addEventListener('change', () => { if (borderSel.value) applyBorder(borderSel.value); borderSel.value = ''; });
      const lhQuickSel = h('select', { class: 'word-tb-select of-mini-sel', title: 'Міжрядковий інтервал' }, [1.0, 1.15, 1.5, 2.0, 2.5, 3.0].map((v) => h('option', { value: String(v), text: '↕ ' + v.toFixed(v % 1 ? 2 : 1).replace(/0$/, ''), selected: Number(st.lineHeight) === v })));
      lhQuickSel.addEventListener('change', () => { st.lineHeight = Number(lhQuickSel.value); applyPageStyles(); persist('Міжрядковий інтервал: ' + st.lineHeight); });

      const doPaste = () => {
        if (global.navigator.clipboard && global.navigator.clipboard.readText) {
          global.navigator.clipboard.readText()
            .then((t) => { if (t) exec('insertText', t); else toast('Буфер обміну порожній', false); })
            .catch(() => toast('Браузер не дозволив читати буфер — натисніть Ctrl+V у документі', false));
        } else toast('Натисніть Ctrl+V у документі', false);
      };
      const selectAll = () => {
        const r = doc.createRange(); r.selectNodeContents(pageBody);
        const sel = global.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      };
      const cycleCase = () => {
        const sel = global.getSelection();
        if (!sel || sel.isCollapsed) { toast('Виділіть текст для зміни регістру', false); return; }
        const t = sel.toString();
        changeCase(t === t.toUpperCase() ? 'lower' : (t === t.toLowerCase() ? 'sentence' : 'upper'));
      };

      const boldBtn = ofTxtBtn('Ж', 'Жирний (Ctrl+B)', () => exec('bold'), 'is-bold');
      const italicBtn = ofTxtBtn('К', 'Курсив (Ctrl+I)', () => exec('italic'), 'is-italic');
      const underBtn = ofTxtBtn('П', 'Підкреслений (Ctrl+U)', () => exec('underline'), 'is-under');
      const strikeBtn = ofBtn('strike', 'Закреслений', () => exec('strikeThrough'));
      const subBtn = ofBtn('subscript', 'Нижній індекс (Ctrl+=)', () => exec('subscript'));
      const supBtn = ofBtn('superscript', 'Верхній індекс (Ctrl+Shift+=)', () => exec('superscript'));
      const alLBtn = ofBtn('alignLeft', 'Вирівняти за лівим краєм (Ctrl+L)', () => applyAlign('left', 'justifyLeft'));
      const alCBtn = ofBtn('alignCenter', 'Вирівняти по центру (Ctrl+E)', () => applyAlign('center', 'justifyCenter'));
      const alRBtn = ofBtn('alignRight', 'Вирівняти за правим краєм (Ctrl+R)', () => applyAlign('right', 'justifyRight'));
      const alJBtn = ofBtn('justify', 'Вирівняти за шириною (Ctrl+J)', () => applyAlign('justify', 'justifyFull'));
      const ulBtn = ofBtn('bullets', 'Маркери', () => exec('insertUnorderedList'));
      const olBtn = ofBtn('numbering', 'Нумерація', () => exec('insertOrderedList'));
      formatStateBtns = { bold: boldBtn, italic: italicBtn, underline: underBtn, strikeThrough: strikeBtn, subscript: subBtn, superscript: supBtn, justifyLeft: alLBtn, justifyCenter: alCBtn, justifyRight: alRBtn, justifyFull: alJBtn, insertUnorderedList: ulBtn, insertOrderedList: olBtn };
      fontStateEls = { fontSel: fontSel, sizeInp: sizeInp };

      const STYLE_GALLERY = [
        ['p', 'Звичайний', 'font-family:\'' + st.font + '\';font-size:13px;'],
        ['h1', 'Заголовок 1', 'font-family:\'' + st.font + '\';font-size:16px;font-weight:700;'],
        ['h2', 'Заголовок 2', 'font-family:\'' + st.font + '\';font-size:14.5px;font-weight:700;'],
        ['h3', 'Заголовок 3', 'font-family:\'' + st.font + '\';font-size:13px;font-weight:700;'],
        ['blockquote', 'Цитата', 'font-family:\'' + st.font + '\';font-size:12.5px;font-style:italic;color:#404040;'],
        ['pre', 'Код', 'font-family:Consolas,monospace;font-size:12px;']
      ];

      /* Вкладка: Основне (групи як у MS Word: Буфер обміну • Шрифт • Абзац • Стилі • Редагування) */
      const paneHome = h('div', { class: 'word-ribbon-pane of-ribbon' }, [
        ofGroup('Буфер обміну', [
          ofBig('paste', 'Вставити', 'Вставити з буфера обміну (Ctrl+V)', doPaste),
          ofStack([
            ofBtn('cut', 'Вирізати (Ctrl+X)', () => exec('cut'), '', 'Вирізати'),
            ofBtn('copy', 'Копіювати (Ctrl+C)', () => exec('copy'), '', 'Копіювати'),
            ofBtn('painter', 'Формат за зразком', formatPainter, '', 'Формат за зразком')
          ])
        ]),
        ofGroup('Шрифт', [
          h('div', { class: 'of-rows' }, [
            ofRow([fontSel, sizeInp, sizeList, ofBtn('grow', 'Збільшити розмір шрифту (Ctrl+])', () => stepFontSize(1)), ofBtn('shrink', 'Зменшити розмір шрифту (Ctrl+[)', () => stepFontSize(-1)), ofSep(), ofBtn('caseUp', 'Змінити регістр (ВЕЛИКІ / малі / Як у реченні)', cycleCase), ofBtn('clearFormat', 'Очистити все форматування', () => exec('removeFormat'))]),
            ofRow([boldBtn, italicBtn, underBtn, strikeBtn, subBtn, supBtn, ofSep(),
              splitColor('highlight', 'Колір виділення тексту', hlColorBar, hlInp, () => exec('hiliteColor', hlInp.value)),
              splitColor('fontColor', 'Колір шрифту', fontColorBar, colorInp, () => exec('foreColor', colorInp.value))])
          ])
        ]),
        ofGroup('Абзац', [
          h('div', { class: 'of-rows' }, [
            ofRow([ulBtn, olBtn, ofSep(), ofBtn('outdent', 'Зменшити відступ', () => exec('outdent')), ofBtn('indent', 'Збільшити відступ', () => exec('indent')), ofSep(), ofBtn('sortAZ', 'Сортувати абзаци А→Я', sortParagraphs), ofBtn('checkbox', 'Вставити пункт-чекбокс', insertChecklistItem)]),
            ofRow([alLBtn, alCBtn, alRBtn, alJBtn, ofSep(), lhQuickSel,
              h('label', { class: 'of-btn of-color-btn', title: 'Заливка абзацу' }, [ofIco('fill'), fillInp]), borderSel])
          ])
        ]),
        ofGroup('Стилі', [
          h('div', { class: 'of-style-gallery' }, STYLE_GALLERY.map((s) => h('button', {
            type: 'button', class: 'of-style-card', title: 'Стиль «' + s[1] + '»',
            onmousedown: (e) => e.preventDefault(),
            onclick: () => exec('formatBlock', '<' + s[0] + '>')
          }, [h('span', { class: 'of-style-prev', style: s[2], text: 'АаБбВв' }), h('span', { class: 'of-style-name', text: s[1] })])))
        ], 'of-group-styles'),
        ofGroup('Редагування', [
          ofStack([
            ofBtn('find', 'Знайти (Ctrl+F)', () => { if (openFindBarFn) openFindBarFn(); }, '', 'Знайти'),
            ofBtn('replace', 'Замінити (Ctrl+H)', () => { if (openFindBarFn) openFindBarFn(); }, '', 'Замінити'),
            ofBtn('select', 'Виділити все (Ctrl+A)', selectAll, '', 'Виділити все')
          ])
        ]),
        ofGroup('Інструменти', [
          ofStack([
            ofBtn('spell', 'Автотипографіка ДСТУ («лапки», — тире, чисті пробіли)', autoTypographyDstu, '', 'Типографіка ДСТУ'),
            ofBtn('speaker', 'Читати вголос', toggleReadAloud, '', 'Читати вголос'),
            ofBtn('mic', 'Диктування українською (Chrome / Edge)', toggleDictation, 'of-dictate-btn', 'Диктувати'),
            ofBtn('trash', 'Очистити аркуш', () => openConfirmModal('Очистити аркуш?', 'Увесь текст і таблиці поточного аркуша буде видалено.', 'Очистити', () => { pageBody.innerHTML = '<p><br></p>'; persist('Аркуш очищено'); }), '', 'Очистити аркуш')
          ])
        ])
      ]);

      /* Вкладка: Вставлення */
      const shFillInp = h('input', { type: 'color', value: ui.shapeFill, class: 'word-tb-color', title: 'Заливка фігури' });
      shFillInp.addEventListener('input', () => { ui.shapeFill = shFillInp.value; });
      const shBorderInp = h('input', { type: 'color', value: ui.shapeBorder, class: 'word-tb-color', title: 'Контур фігури' });
      shBorderInp.addEventListener('input', () => { ui.shapeBorder = shBorderInp.value; });
      const tblSel = h('select', { class: 'word-tb-select' }, [['', '▦ Таблиця...'], ['classic', 'Класична'], ['blue', 'Синя шапка'], ['emerald', 'Смарагдова'], ['zebra', 'Зебра']].map((o) => h('option', { value: o[0], text: o[1] })));
      tblSel.addEventListener('change', () => { if (tblSel.value) insertTable(tblSel.value); tblSel.value = ''; });
      const eqSel = h('select', { class: 'word-tb-select' }, [
        ['', 'π Рівняння...'],
        ['x = (−b ± √(b² − 4ac)) / 2a', 'Квадратне рівняння'],
        ['a² + b² = c²', 'Теорема Піфагора'],
        ['∫ f(x) dx = F(x) + C', 'Невизначений інтеграл'],
        ['∑ (i=1..n) xᵢ / n', 'Середнє арифметичне'],
        ['E = mc²', 'Формула Ейнштейна']
      ].map((o) => h('option', { value: o[0], text: o[1] })));
      eqSel.addEventListener('change', () => { if (eqSel.value) exec('insertHTML', '<span style="font-family:Cambria,serif;font-style:italic;background:#f8fafc;padding:2px 8px;border-radius:4px;border:1px solid #cbd5e1;">' + esc(eqSel.value) + '</span>&nbsp;'); eqSel.value = ''; });

      const emojiStripEl = h('div', { class: 'word-emoji-strip' });
      const symBtns = {};
      const renderSyms = () => {
        const g = SYMBOL_GROUPS[ui.symbolTab] || SYMBOL_GROUPS.arrows;
        emojiStripEl.textContent = '';
        g.items.forEach((s) => emojiStripEl.appendChild(tb(s, 'Вставити ' + s, () => exec('insertText', s), 'word-emoji-btn')));
        Object.keys(symBtns).forEach((k) => symBtns[k].classList.toggle('active', ui.symbolTab === k));
      };

      const cellFillInp = h('input', { type: 'color', value: '#eff6ff', class: 'word-tb-color', title: 'Заливка комірки таблиці' });
      cellFillInp.addEventListener('input', () => applyCellFill(cellFillInp.value));

      const tblGridLbl = h('span', { class: 'word-tbl-picker-lbl', text: 'Наведіть розмір' });
      const tblGridCells = [];
      const tblGridMenu = h('div', { class: 'word-tbl-picker-pop' }, [
        tblGridLbl,
        h('div', { class: 'word-tbl-picker-grid' }, Array.from({ length: 36 }, (_, idx) => {
          const r = Math.floor(idx / 6) + 1;
          const c = (idx % 6) + 1;
          const cellBtn = h('button', {
            type: 'button',
            class: 'word-tbl-picker-cell',
            title: 'Таблиця ' + r + '×' + c,
            onmousedown: (e) => e.preventDefault(),
            onclick: () => {
              tblPickerWrap.classList.remove('is-open');
              insertTable('blue', r, c);
            }
          });
          cellBtn.addEventListener('mouseenter', () => {
            tblGridLbl.textContent = 'Таблиця ' + r + ' × ' + c;
            tblGridCells.forEach((it) => it.el.classList.toggle('is-hot', it.r <= r && it.c <= c));
          });
          tblGridCells.push({ r: r, c: c, el: cellBtn });
          return cellBtn;
        }))
      ]);
      const tblPickerWrap = h('div', { class: 'word-tbl-picker-wrap' }, [
        h('button', {
          type: 'button',
          class: 'word-tb-btn word-tb-wide',
          title: 'Швидка візуальна сітка вибору розміру таблиці',
          text: '▦ Сітка 6×6 ▾',
          onmousedown: (e) => e.preventDefault(),
          onclick: (e) => {
            e.stopPropagation();
            tblPickerWrap.classList.toggle('is-open');
          }
        }),
        tblGridMenu
      ]);

      const paneInsert = h('div', { class: 'word-ribbon-pane' }, [
        h('div', { class: 'word-layout-panel' }, [
          h('div', { class: 'word-layout-row' }, [
            h('span', { class: 'word-layout-lbl', text: '📄 Сторінки & Таблиці:' }),
            tb('📑 Титульна', 'Вставити титульну сторінку ДСТУ', () => exec('insertHTML', '<div style="text-align:center;padding:24px 0;"><p><b>МІНІСТЕРСТВО ОСВІТИ І НАУКИ УКРАЇНИ</b></p><p>Циклова комісія спеціальності «Комп’ютерні науки» (F3)</p><br><br><h1>НАЗВА РОБОТИ</h1><p>Виконав: ' + esc(prefs.userName) + '</p><p>Перевірила: Солонинко Н. М.</p><br><p>2026</p></div><hr/>'), 'word-tb-wide'),
            tb('✂ Розрив сторінки', 'Розрив сторінки (Ctrl+Enter)', () => exec('insertHTML', '<div class="word-manual-break" contenteditable="false" style="page-break-after:always;"></div><p><br></p>'), 'word-tb-wide'),
            tblPickerWrap, tblSel,
            tb('+ Рядок', 'Додати рядок нижче курсора', addRow, 'word-tb-wide'), tb('− Рядок', 'Видалити поточний рядок', delRow, 'word-tb-wide'),
            tb('+ Стовп.', 'Додати стовпець', addCol, 'word-tb-wide'), tb('− Стовп.', 'Видалити поточний стовпець', delCol, 'word-tb-wide'),
            cellFillInp,
            tb('🦓 Зебра', 'Застосувати зебра-смуги до активної таблиці', stripeTable, 'word-tb-wide'),
            tb('☑️ Чекбокс', 'Вставити інтерактивний прапорець', insertChecklistItem, 'word-tb-wide'),
            tb('📊 Діаграма', 'Вставити стовпчикову діаграму', insertChart, 'word-tb-wide'),
            tb('🖼️ Зображення', 'Вставити фото з ПК', () => imgInp.click(), 'word-tb-wide'),
            tb('🎨 З Paint', 'Вставити готову схему або малюнок із Windows 11 Paint', openPaintPicker, 'word-tb-wide'),
            imgInp, openInp,
            tb('🔗 Посилання', 'Вставити гіперпосилання', () => {
              const curSel = global.getSelection();
              const selTxt = (curSel && !curSel.isCollapsed) ? curSel.toString().trim() : '';
              openFieldModal('🔗 Вставити посилання', [
                { name: 'label', label: 'Текст посилання:', value: selTxt || 'Джерело / Портал' },
                { name: 'url', label: 'URL-адреса (https://...):', value: 'https://' }
              ], (v) => {
                if (v.url) exec('insertHTML', '<a href="' + esc(v.url.trim()) + '" target="_blank" rel="noopener noreferrer">' + esc(v.label || v.url) + '</a>&nbsp;');
              });
            }, 'word-tb-wide'),
            tb('</> Код', 'Вставити блок програмного коду (F3)', () => exec('insertHTML', '<pre style="background:#0f172a;color:#e2e8f0;padding:10px 14px;border-radius:8px;font-family:Consolas,monospace;font-size:10.5pt;line-height:1.45;text-indent:0;white-space:pre-wrap;">// Приклад коду\nconsole.log("StudyPlanner RS6");</pre><p><br></p>'), 'word-tb-wide'),
            tb('📅 Дата', 'Вставити поточну дату', () => exec('insertText', new Date().toLocaleDateString('uk-UA')), 'word-tb-wide'),
            tb('── Лінія', 'Горизонтальний роздільник', () => exec('insertHTML', '<hr/><p><br></p>'), 'word-tb-wide'),
            eqSel,
            tb('✍️ eSignature ЦК', 'Підпис голови ЦК', () => exec('insertHTML', '<p>Голова ЦК «Комп’ютерні науки» _______________ Н. М. Солонинко</p>'), 'word-tb-wide')
          ]),
          h('div', { class: 'word-layout-row' }, [
            h('span', { class: 'word-layout-lbl', text: '👩‍🏫 Дані StudyPlanner:' }),
            tb('👥 Студенти ЦК F3', 'Вставити живу таблицю студентів спеціальності F3', () => insertAcademicData('students'), 'word-tb-wide'),
            tb('🔔 Розклад дзвінків', 'Вставити розклад 5 академічних пар', () => insertAcademicData('bells'), 'word-tb-wide'),
            tb('📋 Активні задачі', 'Вставити актуальні завдання з планувальника', () => insertAcademicData('tasks'), 'word-tb-wide'),
            tb('🏛️ Шапка ЦК F3', 'Вставити офіційну шапку циклової комісії F3', () => insertAcademicData('header_ck'), 'word-tb-wide')
          ]),
          h('div', { class: 'word-layout-row' }, [
            h('span', { class: 'word-layout-lbl', text: 'Дані кабінету' }),
            tb('📊 Відомість оцінок', 'Вставити екзаменаційну відомість з журналу оцінок (М1, Лаб., М2, підсумок, ECTS)', () => insertCabinetData('gradesheet'), 'word-tb-wide'),
            tb('📅 Розклад тижня', 'Вставити таблицю розкладу занять (чисельник / знаменник)', () => insertCabinetData('schedule'), 'word-tb-wide'),
            tb('📋 Призначення студентам', 'Вставити список тестів, ДЗ і практичних із термінами та кількістю здач', () => insertCabinetData('lms'), 'word-tb-wide'),
            tb('📑 Графа з оцінками', 'Додати до таблиці зі студентами окремий стовпець з оцінками з журналу (курсор — у таблиці)', insertGradeColumn, 'word-tb-wide of-gradecol-btn')
          ]),
          h('div', { class: 'word-layout-row' }, [
            h('span', { class: 'word-layout-lbl', text: '🔷 Фігури з текстом:' }),
            shFillInp, shBorderInp,
            ...[['rect', '▭ Прямокутник'], ['round', '▢ Закруглений'], ['oval', '⬭ Овал'], ['circle', '⭕ Коло'], ['diamond', '◆ Ромб'], ['callout', '💬 Виноска'], ['arrow', '➡️ Стрілка'], ['flow', '🔀 SmartArt Схема']].map((sh) =>
              tb(sh[1], 'Вставити фігуру з текстом всередині', () => insertShape(sh[0]), 'word-tb-wide word-shape-btn')
            )
          ]),
          h('div', { class: 'word-layout-row' }, [
            h('span', { class: 'word-layout-lbl', text: '😊 Піктограми & Emoji:' }),
            h('div', { style: 'display:flex; gap:4px; flex-wrap:wrap;' }, Object.keys(SYMBOL_GROUPS).map((k) => {
              const b = h('button', { type: 'button', class: 'smart-chip-toggle' + (ui.symbolTab === k ? ' active' : ''), text: SYMBOL_GROUPS[k].label, onmousedown: (e) => e.preventDefault(), onclick: (e) => { e.preventDefault(); e.stopPropagation(); ui.symbolTab = k; renderSyms(); } });
              symBtns[k] = b; return b;
            })),
            emojiStripEl
          ])
        ])
      ]);
      renderSyms();

      /* Вкладка: Конструктор (Теми документа, Водяний знак, Колір, Межі сторінки) */
      const wmSel = h('select', { class: 'word-tb-select' }, [
        ['', '💧 Водяний знак: Немає'], ['ЗРАЗОК', '💧 ЗРАЗОК'], ['ЧЕРНЕТКА', '💧 ЧЕРНЕТКА'], ['КОНФІДЕНЦІЙНО', '💧 КОНФІДЕНЦІЙНО'], ['ЦК F3 • КАБ. № 55', '💧 ЦК F3 • КАБ. № 55']
      ].map((o) => h('option', { value: o[0], text: o[1], selected: st.watermark === o[0] })));
      wmSel.addEventListener('change', () => { st.watermark = wmSel.value; applyPageStyles(); persist('Водяний знак оновлено'); });
      const pbSel = h('select', { class: 'word-tb-select' }, [
        ['none', '⬜ Межі сторінки: Без рамки'], ['solid', '⬜ Суцільна рамка A4'], ['double', '▣ Подвійна рамка A4'], ['blue', '🔵 Синя акцентна рамка']
      ].map((o) => h('option', { value: o[0], text: o[1], selected: st.pageBorder === o[0] })));
      pbSel.addEventListener('change', () => { st.pageBorder = pbSel.value; applyPageStyles(); persist('Межі сторінки оновлено'); });
      const paperSel = h('select', { class: 'word-tb-select' }, [
        ['#ffffff', '⬜ Білий папір'], ['#fefce8', '🟨 Кремовий'], ['#f0fdf4', '🟩 Смарагд світлий'], ['#f8fafc', '🌫️ Світло-сірий'], ['#0f172a', '🌙 Темна сторінка']
      ].map((o) => h('option', { value: o[0], text: o[1], selected: st.paperBg === o[0] })));
      paperSel.addEventListener('change', () => { st.paperBg = paperSel.value; applyPageStyles(); persist(); });

      const paneDesign = h('div', { class: 'word-ribbon-pane' }, [
        h('div', { class: 'word-layout-panel' }, [
          h('div', { class: 'word-layout-row' }, [
            h('span', { class: 'word-layout-lbl', text: '🎨 Теми документа:' }),
            ...DOC_THEMES.map((dt) => h('button', {
              type: 'button', class: 'smart-chip-toggle', text: dt.name,
              onclick: () => { st.font = dt.font; st.fontSizePt = dt.size; st.paperBg = dt.bg; st.pageBorder = dt.border; st.lineHeight = dt.lh; applyPageStyles(); persist('Застосовано тему «' + dt.name + '» 🎨'); }
            }))
          ]),
          h('div', { class: 'word-layout-row' }, [
            h('span', { class: 'word-layout-lbl', text: '🖼️ Фон сторінки:' }),
            wmSel, paperSel, pbSel,
            tb('💧 Свій водяний знак', 'Ввести власний текст водяного знака', () => {
              openFieldModal('💧 Водяний знак документа', [
                { name: 'wm', label: 'Текст напівпрозорого фону:', value: st.watermark || 'STUDYPLANNER' }
              ], (v) => { st.watermark = (v.wm || '').trim(); applyPageStyles(); persist(); });
            }, 'word-tb-wide')
          ])
        ])
      ]);

      /* Вкладка: Макет (Поля, Орієнтація, Стовпці, Відступи, Інтервали, Колонтитули) */
      const mkNum = (val, min, max, onCh) => {
        const inp = h('input', { type: 'number', value: String(val), min: String(min), max: String(max), class: 'word-layout-num' });
        inp.addEventListener('change', () => { onCh(Number(inp.value)); applyPageStyles(); persist(); });
        return inp;
      };
      const mT = mkNum(st.marginTop, 5, 50, (v) => { st.marginTop = v; });
      const mR = mkNum(st.marginRight, 5, 50, (v) => { st.marginRight = v; });
      const mB = mkNum(st.marginBottom, 5, 50, (v) => { st.marginBottom = v; });
      const mL = mkNum(st.marginLeft, 5, 50, (v) => { st.marginLeft = v; });
      const colSel = h('select', { class: 'word-tb-select' }, [['1', '▤ 1 стовпець'], ['2', '▥ 2 стовпці'], ['3', '▦ 3 стовпці']].map((o) => h('option', { value: o[0], text: o[1], selected: String(st.columns || 1) === o[0] })));
      colSel.addEventListener('change', () => { st.columns = Number(colSel.value); applyPageStyles(); persist('Стовпців: ' + st.columns); });
      const lhSel = h('select', { class: 'word-tb-select' }, [1.0, 1.15, 1.3, 1.5, 1.75, 2.0].map((v) => h('option', { value: String(v), text: '↕ ' + v, selected: Number(st.lineHeight) === v })));
      lhSel.addEventListener('change', () => { st.lineHeight = Number(lhSel.value); applyPageStyles(); persist(); });
      const indSel = h('select', { class: 'word-tb-select' }, [0, 0.75, 1.25, 1.5, 2.0].map((v) => h('option', { value: String(v), text: '⇥ ' + v + ' см', selected: Number(st.indentCm) === v })));
      indSel.addEventListener('change', () => { st.indentCm = Number(indSel.value); applyPageStyles(); persist(); });
      const hdrInp = h('input', { type: 'text', value: st.headerText || '', placeholder: 'Верхній колонтитул...', class: 'word-layout-text' });
      hdrInp.addEventListener('change', () => { st.headerText = hdrInp.value.trim(); applyPageStyles(); persist(); });
      const ftrInp = h('input', { type: 'text', value: st.footerText || '', placeholder: 'Нижній колонтитул...', class: 'word-layout-text' });
      ftrInp.addEventListener('change', () => { st.footerText = ftrInp.value.trim(); applyPageStyles(); persist(); });

      const paneLayout = h('div', { class: 'word-ribbon-pane' }, [
        h('div', { class: 'word-layout-panel' }, [
          h('div', { class: 'word-layout-row' }, [
            h('span', { class: 'word-layout-lbl', text: '📐 Поля (мм):' }),
            h('label', { class: 'word-layout-mini' }, ['В:', mT]), h('label', { class: 'word-layout-mini' }, ['П:', mR]),
            h('label', { class: 'word-layout-mini' }, ['Н:', mB]), h('label', { class: 'word-layout-mini' }, ['Л:', mL]),
            tb('ДСТУ', '20/15/20/25', () => { st.marginTop = 20; st.marginRight = 15; st.marginBottom = 20; st.marginLeft = 25; mT.value = '20'; mR.value = '15'; mB.value = '20'; mL.value = '25'; applyPageStyles(); persist('Поля ДСТУ'); }, 'word-tb-wide'),
            tb('Вузькі', '12 мм', () => { st.marginTop = st.marginRight = st.marginBottom = st.marginLeft = 12; mT.value = mR.value = mB.value = mL.value = '12'; applyPageStyles(); persist('Вузькі поля'); }, 'word-tb-wide'),
            tb('📄 Книжкова', '210 мм', () => { st.pageWidthMm = 210; applyPageStyles(); persist('Книжкова (210 мм)'); }, 'word-tb-wide'),
            tb('🖼️ Альбомна', '297 мм', () => { st.pageWidthMm = 297; applyPageStyles(); persist('Альбомна (297 мм)'); }, 'word-tb-wide'),
            colSel
          ]),
          h('div', { class: 'word-layout-row' }, [
            h('span', { class: 'word-layout-lbl', text: '📏 Абзац & Колонтитули:' }),
            lhSel, indSel, hdrInp, ftrInp,
            h('label', { class: 'word-layout-mini word-pgnum', title: 'Номери сторінок «Сторінка X з Y» у друці та у файлі .docx' }, [(() => { const c = h('input', { type: 'checkbox', checked: Boolean(st.pageNumbers) }); c.addEventListener('change', () => { st.pageNumbers = c.checked; persist(c.checked ? 'Номери сторінок увімкнено' : 'Номери сторінок вимкнено'); }); return c; })(), ' № сторінок'])
          ])
        ])
      ]);

      /* Вкладка: Посилання (Зміст, Виноски, Бібліографія ДСТУ) */
      const paneReferences = h('div', { class: 'word-ribbon-pane' }, [
        h('div', { class: 'word-layout-panel' }, [
          h('div', { class: 'word-layout-row' }, [
            h('span', { class: 'word-layout-lbl', text: '📑 Зміст & Джерела:' }),
            tb('📑 Вставити Зміст', 'Автоматично згенерувати зміст із заголовків H1–H3', insertTOC, 'word-tb-wide'),
            tb('ab¹ Вставити виноску', 'Додати виноску-пояснення', () => {
              openFieldModal('ab¹ Вставити виноску', [
                { name: 'fn', label: 'Текст пояснювальної виноски:', placeholder: 'Напр.: За даними ДСТУ 3008:2015...' }
              ], (v) => {
                if (v.fn && v.fn.trim()) exec('insertHTML', '<sup>[1]</sup><p style="font-size:10pt;color:#475569;border-top:1px solid #cbd5e1;padding-top:4px;">[1] ' + esc(v.fn.trim()) + '</p>');
              });
            }, 'word-tb-wide'),
            tb('📚 Бібліографія ДСТУ', 'Вставити оформлений список літератури ДСТУ', () => exec('insertHTML', '<h3>СПИСОК ВИКОРИСТАНИХ ДЖЕРЕЛ</h3><ol><li>Таненбаум Е., Везеррол Д. Комп’ютерні мережі. — 5-те вид. — Київ, 2024.</li><li>Офіційна документація MDN Web Docs &amp; W3C Standards [Електронний ресурс].</li></ol>'), 'word-tb-wide'),
            tb('🏷️ Підпис рисунка', 'Вставити підпис рисунка / таблиці', () => exec('insertHTML', '<p style="text-align:center;font-style:italic;font-size:11pt;">Рисунок 1 — Схема архітектури системи</p>'), 'word-tb-wide')
          ])
        ])
      ]);

      /* Вкладка: Рецензування (Правопис, Статистика, Читати вголос, Примітка, Захист) */
      /* ---------- v7.3.4: РОЗСИЛКИ (злиття з даними студентів кабінету) ---------- */
      const MRG = ui.mm || (ui.mm = { group: 'all', filter: 'all', course: '', idx: 0, preview: false });
      const mmCourses = (SP.TeacherView && SP.TeacherView.DISCIPLINES) || [];
      if (!MRG.course && mmCourses[0]) MRG.course = mmCourses[0].id;
      const MM_FIELDS = [
        ['name', 'ПІБ'], ['first', 'Ім’я'], ['last', 'Прізвище'], ['group', 'Група'], ['email', 'Email'], ['att', 'Відвідуваність'],
        ['avg', 'Середній бал'], ['best', 'Найкраща дисципліна'], ['score', 'Бал з дисципліни'], ['ects', 'ECTS'], ['nat', 'Оцінка (нац.)'], ['course', 'Дисципліна'], ['date', 'Дата']
      ];
      const mmEcts = (v) => (v === null || v === undefined || v === '' ? ['—', '—'] : v >= 90 ? ['A', 'відмінно'] : v >= 82 ? ['B', 'добре'] : v >= 74 ? ['C', 'добре'] : v >= 64 ? ['D', 'задовільно'] : v >= 60 ? ['E', 'задовільно'] : ['FX', 'незадовільно']);
      const mmValue = (f, st) => {
        const parts = String(st.name).split(' ');
        const c = mmCourses.find((x) => x.id === MRG.course) || mmCourses[0] || { id: '', title: '' };
        const g = (st.grades && st.grades[c.id]) || {};
        const finals = mmCourses.map((d) => ({ d: d, v: st.grades && st.grades[d.id] ? st.grades[d.id].final : null })).filter((x) => x.v !== null && x.v !== undefined && x.v !== '');
        const avg = finals.length ? (finals.reduce((a, b) => a + Number(b.v), 0) / finals.length).toFixed(1) : '—';
        const best = finals.slice().sort((a, b) => b.v - a.v)[0];
        return ({ name: st.name, first: parts.slice(1).join(' ') || parts[0], last: parts[0], group: st.group, email: st.email || '', att: (st.attendance != null ? st.attendance + '%' : '—'),
          avg: avg, best: best ? best.d.title + ' (' + best.v + ')' : '—', score: g.final != null ? String(g.final) : '—', ects: mmEcts(g.final)[0], nat: mmEcts(g.final)[1], course: c.title,
          date: new Date().toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }) })[f] || '';
      };
      const mmRecipients = () => {
        const td = tdLoad(); let list = ((td && td.students) || []).filter((x) => MRG.group === 'all' || x.group === MRG.group);
        const avgOf = (st) => { const v = mmCourses.map((d) => st.grades && st.grades[d.id] && st.grades[d.id].final).filter((x) => x !== null && x !== undefined && x !== ''); return v.length ? v.reduce((a, b) => a + Number(b), 0) / v.length : 0; };
        if (MRG.filter === 'top') list = list.filter((x) => avgOf(x) >= 90);
        else if (MRG.filter === 'risk') list = list.filter((x) => avgOf(x) < 74 || x.attendance < 75);
        else if (MRG.filter === 'att') list = list.filter((x) => x.attendance < 85);
        return list.sort((a, b) => a.name.localeCompare(b.name, 'uk'));
      };
      const mmInsertField = (f, label) => {
        if (MRG.preview) { toast('Вимкніть перегляд результатів, щоб вставляти поля', true); return; }
        pageBody.focus({ preventScroll: true });
        exec('insertHTML', '<span class="mm-field" contenteditable="false" data-f="' + f + '">«' + label + '»</span>&nbsp;');
        persist();
      };
      const mmApplyPreview = () => {
        const list = mmRecipients();
        const st = list[Math.min(MRG.idx, list.length - 1)];
        pageBody.querySelectorAll('.mm-field').forEach((el) => {
          const f = el.getAttribute('data-f'); const lbl = (MM_FIELDS.find((x) => x[0] === f) || [f, f])[1];
          el.textContent = MRG.preview && st ? (mmValue(f, st) || '—') : '«' + lbl + '»';
          el.classList.toggle('is-preview', MRG.preview && Boolean(st));
        });
        if (mmStatus) mmStatus.textContent = list.length ? (MRG.preview && st ? (Math.min(MRG.idx, list.length - 1) + 1) + ' з ' + list.length + ': ' + st.name : 'Отримувачів: ' + list.length) : 'Немає отримувачів';
      };
      const mmMergedHtml = () => {
        const list = mmRecipients();
        const tpl = pageBody.cloneNode(true);
        tpl.querySelectorAll('.mm-field').forEach((el) => { el.classList.remove('is-preview'); });
        return list.map((st, i) => {
          const c = tpl.cloneNode(true);
          c.querySelectorAll('.mm-field').forEach((el) => { el.replaceWith(doc.createTextNode(mmValue(el.getAttribute('data-f'), st) || '')); });
          return (i ? '<hr class="word-manual-break" style="page-break-after:always">' : '') + c.innerHTML;
        }).join('');
      };
      const mmTemplates = {
        letter: '<p style="text-align:right">Батькам студента(ки) <span class="mm-field" contenteditable="false" data-f="name">«ПІБ»</span>, група <span class="mm-field" contenteditable="false" data-f="group">«Група»</span></p><p><br></p><h2 style="text-align:center">Інформаційний лист про успішність</h2>' +
          '<p style="text-indent:1.25cm;text-align:justify">Шановні батьки! Інформуємо, що станом на <span class="mm-field" contenteditable="false" data-f="date">«Дата»</span> середній бал <span class="mm-field" contenteditable="false" data-f="first">«Ім’я»</span> становить <b><span class="mm-field" contenteditable="false" data-f="avg">«Середній бал»</span></b>, відвідуваність — <b><span class="mm-field" contenteditable="false" data-f="att">«Відвідуваність»</span></b>.</p>' +
          '<p style="text-indent:1.25cm;text-align:justify">З дисципліни «<span class="mm-field" contenteditable="false" data-f="course">«Дисципліна»</span>» отримано <b><span class="mm-field" contenteditable="false" data-f="score">«Бал з дисципліни»</span></b> балів (ECTS <span class="mm-field" contenteditable="false" data-f="ects">«ECTS»</span>, «<span class="mm-field" contenteditable="false" data-f="nat">«Оцінка (нац.)»</span>»). Найкращий результат — <span class="mm-field" contenteditable="false" data-f="best">«Найкраща дисципліна»</span>.</p>' +
          '<p><br></p><p>Голова ЦК «Комп’ютерні науки» _____________ Н. М. Солонинко</p>',
        diploma: '<p style="text-align:center;color:#1e3a8a">ЦИКЛОВА КОМІСІЯ «КОМП’ЮТЕРНІ НАУКИ» (F3)</p><p style="text-align:center;font-size:40pt;margin:0">🏆</p><h1 style="text-align:center;color:#b45309;font-size:34pt;letter-spacing:3pt">ГРАМОТА</h1><p style="text-align:center">нагороджується</p>' +
          '<p style="text-align:center;font-size:22pt;color:#1e3a8a"><b><span class="mm-field" contenteditable="false" data-f="name">«ПІБ»</span></b></p><p style="text-align:center">студент(ка) групи <span class="mm-field" contenteditable="false" data-f="group">«Група»</span></p>' +
          '<p style="text-align:center">за високі результати з дисципліни «<span class="mm-field" contenteditable="false" data-f="best">«Найкраща дисципліна»</span>» та середній бал <b><span class="mm-field" contenteditable="false" data-f="avg">«Середній бал»</span></b></p><p><br></p><p>Голова ЦК _____________ Н. М. Солонинко &nbsp;&nbsp; <span class="mm-field" contenteditable="false" data-f="date">«Дата»</span></p>',
        invite: '<h2 style="text-align:center">Запрошення на консультацію</h2><p><span class="mm-field" contenteditable="false" data-f="name">«ПІБ»</span> (<span class="mm-field" contenteditable="false" data-f="group">«Група»</span>), запрошуємо вас на консультацію з дисципліни «<span class="mm-field" contenteditable="false" data-f="course">«Дисципліна»</span>» у каб. № 55.</p><p>Поточний бал: <b><span class="mm-field" contenteditable="false" data-f="score">«Бал з дисципліни»</span></b> • відвідуваність: <b><span class="mm-field" contenteditable="false" data-f="att">«Відвідуваність»</span></b>.</p><p>Н. М. Солонинко</p>'
      };
      let mmStatus = null;
      const mmGroups = (() => { const td = tdLoad(); return Array.from(new Set(((td && td.students) || []).map((x) => x.group))); })();
      const mmSel = (val, opts2, onCh) => { const se = h('select', { class: 'word-layout-sel' }, opts2.map((o) => h('option', { value: o[0], text: o[1], selected: String(val) === String(o[0]) }))); se.addEventListener('change', () => { onCh(se.value); mmApplyPreview(); }); return se; };
      const paneMailings = h('div', { class: 'word-ribbon-pane' }, [
        h('div', { class: 'word-layout-panel' }, [
          h('div', { class: 'word-layout-row' }, [
            h('span', { class: 'word-layout-lbl', text: 'Почати злиття' }),
            tb('✉️ Лист батькам', 'Вставити шаблон інформаційного листа з полями злиття', () => { pageBody.innerHTML = mmTemplates.letter; MRG.preview = false; persist('Шаблон листа з полями вставлено'); mmApplyPreview(); }, 'word-tb-wide'),
            tb('🏆 Грамоти', 'Вставити шаблон грамоти з полями', () => { pageBody.innerHTML = mmTemplates.diploma; MRG.preview = false; persist('Шаблон грамоти з полями вставлено'); mmApplyPreview(); }, 'word-tb-wide'),
            tb('📩 Запрошення', 'Запрошення на консультацію з полями', () => { pageBody.innerHTML = mmTemplates.invite; MRG.preview = false; persist('Шаблон запрошення вставлено'); mmApplyPreview(); }, 'word-tb-wide')
          ]),
          h('div', { class: 'word-layout-row' }, [
            h('span', { class: 'word-layout-lbl', text: 'Поля злиття' })
          ].concat(MM_FIELDS.map((f) => tb('«' + f[1] + '»', 'Вставити поле «' + f[1] + '»', () => mmInsertField(f[0], f[1]), 'mm-field-btn')))),
          h('div', { class: 'word-layout-row' }, [
            h('span', { class: 'word-layout-lbl', text: 'Отримувачі' }),
            mmSel(MRG.group, [['all', '🎓 Усі групи']].concat(mmGroups.map((g) => [g, '🎓 ' + g])), (v) => { MRG.group = v; MRG.idx = 0; }),
            mmSel(MRG.filter, [['all', 'Усі студенти'], ['top', 'Відмінники (≥ 90)'], ['risk', 'Зона ризику'], ['att', 'Відвідуваність < 85%']], (v) => { MRG.filter = v; MRG.idx = 0; }),
            mmSel(MRG.course, mmCourses.map((c) => [c.id, c.icon + ' ' + c.title]), (v) => { MRG.course = v; }),
            tb(MRG.preview ? '👁 Перегляд: УВІМК.' : '👁 Переглянути результати', 'Показати документ із даними конкретного студента', (e) => { MRG.preview = !MRG.preview; e.currentTarget.textContent = MRG.preview ? '👁 Перегляд: УВІМК.' : '👁 Переглянути результати'; e.currentTarget.classList.toggle('is-on', MRG.preview); mmApplyPreview(); }, 'word-tb-wide' + (MRG.preview ? ' is-on' : '')),
            tb('◀', 'Попередній отримувач', () => { MRG.idx = Math.max(0, MRG.idx - 1); if (!MRG.preview) MRG.preview = true; mmApplyPreview(); }),
            tb('▶', 'Наступний отримувач', () => { MRG.idx = Math.min(mmRecipients().length - 1, MRG.idx + 1); if (!MRG.preview) MRG.preview = true; mmApplyPreview(); }),
            (mmStatus = h('span', { class: 'mm-status', text: '' }))
          ]),
          h('div', { class: 'word-layout-row' }, [
            h('span', { class: 'word-layout-lbl', text: 'Завершення' }),
            tb('📄 Об’єднаний документ', 'Створити новий документ: окрема сторінка для кожного отримувача', () => {
              const list = mmRecipients(); if (!list.length) { toast('Немає отримувачів за обраними умовами', true); return; }
              if (!pageBody.querySelector('.mm-field')) { toast('У документі немає полів злиття — вставте поля або шаблон', true); return; }
              const html = mmMergedHtml(); const title = cur.title.replace(/\s*\(розсилка.*\)$/, '') + ' (розсилка, ' + list.length + ')';
              const nd = { id: SP.newId('wd-'), title: title, html: html, pinned: false, updatedAt: new Date().toISOString(), settings: Object.assign({}, st) };
              docs.unshift(nd); ui.activeId = nd.id; MRG.preview = false; save(docs); toast('Створено «' + title + '»: ' + list.length + ' стор. ✉️', false); rerenderInPlace();
            }, 'word-tb-wide'),
            tb('📘 Розсилка в .docx', 'Завантажити об’єднаний документ у форматі Microsoft Word', () => {
              const list = mmRecipients(); if (!list.length || !pageBody.querySelector('.mm-field')) { toast('Потрібні поля злиття й отримувачі', true); return; }
              if (!SP.DocxExport) { toast('Модуль .docx не завантажено', true); return; }
              const r = SP.DocxExport.download({ title: cur.title + ' — розсилка (' + list.length + ')', html: mmMergedHtml(), settings: st });
              toast('Розсилку збережено: ' + r.name + ' (' + list.length + ' стор.) 📘', false);
            }, 'word-tb-wide')
          ])
        ])
      ]);

      global.setTimeout(mmApplyPreview, 0);

      const paneReview = h('div', { class: 'word-ribbon-pane' }, [
        h('div', { class: 'word-layout-panel' }, [
          h('div', { class: 'word-layout-row' }, [
            h('span', { class: 'word-layout-lbl', text: '✅ Рецензування:' }),
            tb(prefs.spellcheck ? '✅ Правопис УВІМК.' : '⬜ Правопис ВИМК.', 'Перевірка орфографії', () => { prefs.spellcheck = !prefs.spellcheck; savePrefs(prefs); applyPageStyles(); rerenderInPlace(); }, 'word-tb-wide'),
            tb('📊 Статистика', 'Показати детальну статистику слів і символів', () => { const m = getMetrics(); toast('📊 Слів: ' + m.words + ' • Символів: ' + m.chars + ' • Сторінок: ' + m.pages + ' • Таблиць: ' + m.tables + ' • Фігур: ' + m.shapes, false); }, 'word-tb-wide'),
            tb('🔊 Читати вголос', 'Озвучити текст документа українською', toggleReadAloud, 'word-tb-wide'),
            tb('🌐 Переклад', 'Перекласти виділений текст у Google Перекладачі', translateSelection, 'word-tb-wide'),
            tb('💬 Примітка', 'Додати кольорову примітку рецензента', () => {
              openFieldModal('💬 Примітка рецензента', [
                { name: 'cm', label: 'Коментар / зауваження викладача або автора:', placeholder: 'Доповнити висновки...' }
              ], (v) => {
                if (v.cm && v.cm.trim()) exec('insertHTML', '<span style="background:#fef08a;border-bottom:2px solid #eab308;padding:1px 6px;border-radius:4px;" title="Примітка">💬 [' + esc(prefs.userInitials) + ': ' + esc(v.cm.trim()) + ']</span>&nbsp;');
              });
            }, 'word-tb-wide'),
            tb(st.locked ? '🔓 Зняти захист' : '🔒 Захистити документ', 'Увімкнути/вимкнути режим «Лише читання»', () => { st.locked = !st.locked; applyPageStyles(); persist(st.locked ? 'Режим «Лише читання» 🔒' : 'Редагування дозволено 🔓'); rerenderInPlace(); }, 'word-tb-wide')
          ])
        ])
      ]);

      /* Вкладка: Подання (Режими, Фокус, Лінійка, Сітка, Бічна панель, Масштаб) */
      const paneView = h('div', { class: 'word-ribbon-pane' }, [
        h('div', { class: 'word-layout-panel' }, [
          h('div', { class: 'word-layout-row' }, [
            h('span', { class: 'word-layout-lbl', text: '👁️ Подання:' }),
            tb('📖 Режим читання', 'Лише перегляд без редагування', () => { prefs.viewMode = 'read'; savePrefs(prefs); applyPageStyles(); rerenderInPlace(); }, 'word-tb-wide' + (prefs.viewMode === 'read' ? ' is-active' : '')),
            tb('📄 Розмітка сторінки', 'Класичний аркуш A4', () => { prefs.viewMode = 'page'; savePrefs(prefs); applyPageStyles(); rerenderInPlace(); }, 'word-tb-wide' + (prefs.viewMode === 'page' ? ' is-active' : '')),
            tb('🌐 Веб-документ', 'На всю ширину вікна', () => { prefs.viewMode = 'web'; savePrefs(prefs); applyPageStyles(); rerenderInPlace(); }, 'word-tb-wide' + (prefs.viewMode === 'web' ? ' is-active' : '')),
            tb('🎯 Сфокусуватися', 'Приховати бічну панель для чистої концентрації', () => { ui.focusMode = !ui.focusMode; rerenderInPlace(); }, 'word-tb-wide' + (ui.focusMode ? ' is-active' : '')),
            tb(prefs.showRuler ? '☑️ Лінійка' : '⬜ Лінійка', 'Показати/сховати лінійку', () => { prefs.showRuler = !prefs.showRuler; savePrefs(prefs); applyPageStyles(); rerenderInPlace(); }, 'word-tb-wide'),
            tb(prefs.showGrid ? '☑️ Лінії сітки' : '⬜ Лінії сітки', 'Показати/сховати сітку на аркуші', () => { prefs.showGrid = !prefs.showGrid; savePrefs(prefs); applyPageStyles(); rerenderInPlace(); }, 'word-tb-wide'),
            tb(prefs.showSidebar ? '☑️ Документи' : '⬜ Документи', 'Показати/сховати бічну панель', () => { prefs.showSidebar = !prefs.showSidebar; savePrefs(prefs); rerenderInPlace(); }, 'word-tb-wide'),
            tb('💯 100%', 'Скинути масштаб на 100%', () => { ui.zoom = 100; applyPageStyles(); zoomSlider.value = '100'; zoomPctLbl.textContent = '100%'; }, 'word-tb-wide')
          ])
        ])
      ]);

      /* Вкладка: Довідка */
      const paneHelp = h('div', { class: 'word-ribbon-pane' }, [
        h('div', { class: 'word-layout-panel' }, [
          h('div', { class: 'word-layout-row' }, [
            h('span', { class: 'word-layout-lbl', text: '❓ Довідка & Параметри:' }),
            tb('⚙️ Параметри Word', 'Відкрити повне вікно параметрів Word', () => openWordOptionsDialog(rerenderInPlace), 'word-tb-wide'),
            tb('⌨️ Гарячі клавіші', 'Показати список комбінацій клавіш', () => toast('Ctrl+S — зберегти • Ctrl+B/I/U — стиль • Ctrl+Z/Y — скасувати/повторити • Tab — відступ', false), 'word-tb-wide'),
            h('span', { style: 'font-size:0.78rem; color:var(--muted); font-weight:700;', text: 'StudyPlanner Word 365 v7.4.2 (build 754) RS8 • Автор: Максим Ковалишин (К-41) • ЦК F3: Солонинко Н. М.' })
          ])
        ])
      ]);

      const ribbonPanes = { home: paneHome, insert: paneInsert, design: paneDesign, layout: paneLayout, references: paneReferences, mailings: paneMailings, review: paneReview, view: paneView, help: paneHelp };
      const tabBtns = {};
      const switchTab = (id) => {
        if (id === 'file') { ui.backstageOpen = true; ui.backstageTab = 'home'; rerenderInPlace(); return; }
        ui.ribbonTab = id;
        Object.keys(ribbonPanes).forEach((k) => {
          ribbonPanes[k].style.display = k === id ? '' : 'none';
          if (tabBtns[k]) tabBtns[k].classList.toggle('active', k === id);
        });
      };

      const tabBar = h('div', { class: 'word-ribbon-tabs word-365-tabs', role: 'tablist' }, RIBBON_TABS.map((rt) => {
        const b = h('button', {
          type: 'button', role: 'tab',
          class: 'word-ribbon-tab' + (rt.isFile ? ' is-file-tab' : '') + (ui.ribbonTab === rt.id && !rt.isFile ? ' active' : ''),
          text: rt.label,
          onmousedown: (e) => e.preventDefault(),
          onclick: (e) => {
            e.preventDefault(); e.stopPropagation();
            if (ui.ribbonCollapsed && !rt.isFile) { ui.ribbonCollapsed = false; ui.ribbonTab = rt.id; rerenderInPlace(); return; }
            switchTab(rt.id);
          }
        });
        tabBtns[rt.id] = b;
        return b;
      }));
      switchTab(ui.ribbonTab);

      /* ---------- Бічна панель документів + Структура документа (H1–H3) ---------- */
      const docListEl = h('div', { class: 'word-doc-list' });
      const paintDocList = () => {
        docListEl.textContent = '';
        const q = ui.query.trim().toLocaleLowerCase('uk-UA');
        const shown = docs.filter((d) => !q || (d.title + ' ' + d.html.replace(/<[^>]+>/g, ' ')).toLocaleLowerCase('uk-UA').indexOf(q) !== -1)
          .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || String(b.updatedAt).localeCompare(String(a.updatedAt)));
        shown.forEach((d) => {
          docListEl.appendChild(h('div', { class: 'word-doc-item' + (d.id === cur.id ? ' active' : ''), onclick: () => { ui.activeId = d.id; rerenderInPlace(); } }, [
            h('div', { style: 'min-width:0; flex:1;' }, [
              h('div', { class: 'word-doc-name', text: (d.pinned ? '📌 ' : '📘 ') + d.title }),
              h('div', { style: 'font-size:0.68rem; color:var(--muted);', text: new Date(d.updatedAt).toLocaleString('uk-UA') })
            ]),
            h('div', { style: 'display:flex; gap:2px;' }, [
              h('button', { type: 'button', class: 'smart-drawer-del', title: 'Закріпити', text: '📌', onclick: (e) => { e.stopPropagation(); d.pinned = !d.pinned; save(docs); paintDocList(); } }),
              docs.length > 1 ? h('button', {
                type: 'button', class: 'smart-drawer-del', title: 'Видалити', text: '✕',
                onclick: (e) => {
                  e.stopPropagation();
                  openConfirmModal('Видалити документ?', 'Документ «' + d.title + '» буде видалено зі сховища Word 365.', 'Видалити', () => {
                    docs = docs.filter((x) => x.id !== d.id);
                    save(docs);
                    if (ui.activeId === d.id) ui.activeId = docs[0].id;
                    rerenderInPlace();
                    toast('Документ видалено 🗑️', false);
                  });
                }
              }) : null
            ])
          ]));
        });
      };
      paintDocList();

      const searchDocInp = h('input', { type: 'search', placeholder: '🔍 Пошук документів...', value: ui.query });
      searchDocInp.addEventListener('input', SP.DOM.debounce(() => { ui.query = searchDocInp.value; paintDocList(); }, 120));

      const docsPaneEl = h('div', { class: 'word-sidebar-pane', style: ui.sidebarTab === 'outline' ? 'display:none;' : '' }, [
        h('button', { type: 'button', class: 'btn btn-small btn-primary', style: 'width:100%;', text: '➕ Новий документ', onclick: () => createFromTpl(TEMPLATES[0]) }),
        searchDocInp,
        docListEl
      ]);

      const outlineListEl = h('div', { class: 'word-outline-list' });
      const outlineStatsEl = h('div', { class: 'word-outline-stats' });
      const outlinePaneEl = h('div', { class: 'word-sidebar-pane', style: ui.sidebarTab === 'outline' ? '' : 'display:none;' }, [
        outlineStatsEl,
        outlineListEl
      ]);

      outlineRefreshFn = () => {
        outlineListEl.textContent = '';
        const met = getMetrics();
        outlineStatsEl.textContent = 'Стор.: ' + met.pages + ' • Табл.: ' + met.tables + ' • Фігур: ' + met.shapes;
        const heads = Array.from(pageBody.querySelectorAll('h1,h2,h3')).filter((el) => (el.innerText || '').trim().length > 0);
        if (!heads.length) {
          outlineListEl.appendChild(h('div', { class: 'word-outline-empty', text: 'Заголовки H1–H3 відсутні. Застосуйте стиль «Заголовок 1» на стрічці «Основне», щоб з’явилася навігація.' }));
          return;
        }
        heads.forEach((hd) => {
          const lvl = hd.tagName.toLowerCase();
          outlineListEl.appendChild(h('button', {
            type: 'button',
            class: 'word-outline-item is-' + lvl,
            text: hd.innerText.trim().slice(0, 64),
            onclick: () => {
              hd.scrollIntoView({ behavior: 'smooth', block: 'center' });
              hd.classList.add('is-outline-flash');
              global.setTimeout(() => hd.classList.remove('is-outline-flash'), 1200);
            }
          }));
        });
      };
      outlineRefreshFn();

      const sideTabDocsBtn = h('button', {
        type: 'button', class: 'smart-chip-toggle' + (ui.sidebarTab !== 'outline' ? ' active' : ''),
        text: 'Документи (' + docs.length + ')',
        onclick: () => { ui.sidebarTab = 'docs'; sideTabDocsBtn.classList.add('active'); sideTabOutBtn.classList.remove('active'); docsPaneEl.style.display = ''; outlinePaneEl.style.display = 'none'; }
      });
      const sideTabOutBtn = h('button', {
        type: 'button', class: 'smart-chip-toggle' + (ui.sidebarTab === 'outline' ? ' active' : ''),
        text: 'Навігація',
        onclick: () => { ui.sidebarTab = 'outline'; sideTabOutBtn.classList.add('active'); sideTabDocsBtn.classList.remove('active'); docsPaneEl.style.display = 'none'; outlinePaneEl.style.display = ''; outlineRefreshFn(); }
      });

      const sidebar = h('aside', { class: 'word-sidebar', style: (prefs.showSidebar && !ui.focusMode) ? '' : 'display:none;' }, [
        h('div', { class: 'word-sidebar-tabs' }, [sideTabDocsBtn, sideTabOutBtn]),
        docsPaneEl,
        outlinePaneEl
      ]);

      /* ---------- Інтерактивна панель «Пошук і Заміна» (без перезавантаження й без зльоту вгору) ---------- */
      const findInp = h('input', { type: 'text', class: 'word-find-inp', placeholder: 'Знайти в тексті...', value: ui.findQuery || '' });
      const replInp = h('input', { type: 'text', class: 'word-find-inp', placeholder: 'Замінити на...', value: ui.replaceQuery || '' });
      const findCountEl = h('span', { class: 'word-find-count', text: 'Збігів: 0' });
      const caseCheck = h('input', { type: 'checkbox', checked: Boolean(ui.findCase) });
      let findCursorIdx = 0;

      const collectMatches = (needle) => {
        const out = [];
        if (!needle) return out;
        const matchNeedle = ui.findCase ? needle : needle.toLocaleLowerCase('uk-UA');
        const walker = doc.createTreeWalker(pageBody, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          const val = node.nodeValue || '';
          const hay = ui.findCase ? val : val.toLocaleLowerCase('uk-UA');
          let pos = 0;
          while ((pos = hay.indexOf(matchNeedle, pos)) !== -1) {
            out.push({ node: node, start: pos, end: pos + needle.length });
            pos += Math.max(1, needle.length);
          }
        }
        return out;
      };

      const selectMatch = (m) => {
        if (!m) return;
        const r = doc.createRange();
        r.setStart(m.node, m.start);
        r.setEnd(m.node, m.end);
        const sel = global.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(r);
        }
        const hostBox = m.node.parentElement;
        if (hostBox && hostBox.scrollIntoView) {
          hostBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      };

      const syncFindCount = () => {
        const qStr = findInp.value;
        ui.findQuery = qStr;
        const list = collectMatches(qStr);
        findCountEl.textContent = list.length ? ('Збігів: ' + list.length) : (qStr ? 'Не знайдено' : 'Збігів: 0');
        return list;
      };

      const doFindNext = () => {
        const list = syncFindCount();
        if (!list.length) { toast('Збігів не знайдено', true); return; }
        if (findCursorIdx >= list.length) findCursorIdx = 0;
        const m = list[findCursorIdx];
        findCountEl.textContent = 'Збіг ' + (findCursorIdx + 1) + ' з ' + list.length;
        findCursorIdx = (findCursorIdx + 1) % list.length;
        selectMatch(m);
      };

      const doReplaceOne = () => {
        const list = syncFindCount();
        if (!list.length) { toast('Немає збігів для заміни', true); return; }
        const idx = Math.max(0, Math.min(list.length - 1, findCursorIdx > 0 ? findCursorIdx - 1 : 0));
        const m = list[idx];
        const v = m.node.nodeValue || '';
        const rep = replInp.value;
        m.node.nodeValue = v.slice(0, m.start) + rep + v.slice(m.end);
        persist('Замінено збіг 🔄');
        const rem = syncFindCount();
        if (rem.length) {
          findCursorIdx = Math.min(idx, rem.length - 1);
          selectMatch(rem[findCursorIdx]);
        }
      };

      const doReplaceAll = () => {
        const needle = findInp.value;
        if (!needle) { toast('Введіть текст для пошуку', true); return; }
        const rep = replInp.value;
        ui.replaceQuery = rep;
        const list = collectMatches(needle);
        if (!list.length) { toast('Збігів не знайдено', true); return; }
        // Проходимо у зворотному порядку, щоб зміщення в межах одного текстового вузла не зсували індекси
        for (let i = list.length - 1; i >= 0; i--) {
          const m = list[i];
          const v = m.node.nodeValue || '';
          m.node.nodeValue = v.slice(0, m.start) + rep + v.slice(m.end);
        }
        persist('Усього замінено збігів: ' + list.length + ' ✅');
        syncFindCount();
      };

      findInp.addEventListener('input', () => { findCursorIdx = 0; syncFindCount(); });
      findInp.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') { e.preventDefault(); doFindNext(); }
        if (e.key === 'Escape') { findBarEl.style.display = 'none'; try { pageBody.focus({ preventScroll: true }); } catch (err) {} }
      });
      replInp.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Escape') { findBarEl.style.display = 'none'; try { pageBody.focus({ preventScroll: true }); } catch (err) {} }
      });
      caseCheck.addEventListener('change', () => { ui.findCase = caseCheck.checked; findCursorIdx = 0; syncFindCount(); });

      const findBarEl = h('div', { class: 'word-find-bar', style: 'display:none;' }, [
        h('span', { style: 'font-size:0.8rem; font-weight:850;', text: '🔎 Пошук і заміна:' }),
        findInp,
        replInp,
        h('label', { class: 'word-find-case' }, [caseCheck, h('span', { text: 'Aa Регістр' })]),
        findCountEl,
        h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '⬇️ Далі', onclick: doFindNext }),
        h('button', { type: 'button', class: 'btn btn-small', text: '🔄 Замінити', onclick: doReplaceOne }),
        h('button', { type: 'button', class: 'btn btn-small', text: '⚡ Всі', onclick: doReplaceAll }),
        h('button', { type: 'button', class: 'smart-drawer-del', title: 'Закрити панель пошуку', text: '✕', onclick: () => { findBarEl.style.display = 'none'; } })
      ]);

      openFindBarFn = (prefill) => {
        findBarEl.style.display = 'flex';
        if (prefill !== undefined) findInp.value = prefill;
        syncFindCount();
        findInp.focus();
        findInp.select();
        if (prefill) doFindNext();
      };

      const bodyGrid = h('div', { class: 'word-body' + ((!prefs.showSidebar || ui.focusMode) ? ' no-sidebar' : '') }, [
        sidebar,
        h('div', { class: 'word-canvas' }, [rulerEl, pageShell])
      ]);

      /* ---------- Спливаюча Міні-Панель Форматування при виділенні тексту ---------- */
      const miniToolbarEl = h('div', { class: 'word-mini-toolbar', style: 'display:none;' }, [
        tb('Ж', 'Жирний', () => exec('bold'), 'is-bold'),
        tb('К', 'Курсив', () => exec('italic'), 'is-italic'),
        tb('П', 'Підкреслений', () => exec('underline'), 'is-under'),
        tb('⬛', 'Чорний текст', () => exec('foreColor', '#0f172a')),
        tb('🟦', 'Синій текст', () => exec('foreColor', '#1d4ed8')),
        tb('🟥', 'Червоний текст', () => exec('foreColor', '#dc2626')),
        tb('🟨', 'Виділити жовтим', () => exec('hiliteColor', '#fef08a')),
        tb('🔗', 'Посилання', () => {
          const curSel = global.getSelection();
          const selTxt = (curSel && !curSel.isCollapsed) ? curSel.toString().trim() : '';
          openFieldModal('🔗 Посилання', [
            { name: 'label', label: 'Текст:', value: selTxt || 'Ресурс' },
            { name: 'url', label: 'URL:', value: 'https://' }
          ], (v) => { if (v.url) exec('insertHTML', '<a href="' + esc(v.url.trim()) + '" target="_blank" rel="noopener noreferrer">' + esc(v.label || v.url) + '</a>&nbsp;'); });
        }),
        tb('🧹', 'Очистити стиль', () => exec('removeFormat'))
      ]);

      /* ---------- Контекстна панель редагування вставленої Фігури (.word-shape-node) ---------- */
      let activeShapeNode = null;
      const shapeColorInp = h('input', { type: 'color', value: '#dbeafe', class: 'word-tb-color', title: 'Змінити колір заливки фігури' });
      shapeColorInp.addEventListener('input', () => {
        if (activeShapeNode) { activeShapeNode.style.background = shapeColorInp.value; persist(); }
      });
      const shapeBarEl = h('div', { class: 'word-mini-toolbar word-shape-ctx-bar', style: 'display:none;' }, [
        h('span', { style: 'font-size:0.74rem;font-weight:800;padding:0 4px;', text: '🔷 Фігура:' }),
        shapeColorInp,
        tb('⧉ Дублювати', 'Створити копію фігури', () => {
          if (!activeShapeNode || !activeShapeNode.parentNode) return;
          const clone = activeShapeNode.cloneNode(true);
          activeShapeNode.parentNode.insertBefore(clone, activeShapeNode.nextSibling);
          persist('Фігуру дубльовано ⧉');
        }, 'word-tb-wide'),
        tb('🗑️ Видалити', 'Видалити виділену фігуру', () => {
          if (!activeShapeNode || !activeShapeNode.parentNode) return;
          activeShapeNode.parentNode.removeChild(activeShapeNode);
          activeShapeNode = null;
          shapeBarEl.style.display = 'none';
          persist('Фігуру видалено');
        }, 'word-tb-wide')
      ]);

      const onPageClickShape = (ev) => {
        const sh = ev.target && ev.target.closest ? ev.target.closest('.word-shape-node') : null;
        if (sh && !st.locked && prefs.viewMode !== 'read') {
          activeShapeNode = sh;
          const rect = sh.getBoundingClientRect();
          shapeBarEl.style.display = 'inline-flex';
          shapeBarEl.style.left = Math.max(10, Math.min(global.innerWidth - 260, rect.left)) + 'px';
          shapeBarEl.style.top = Math.max(10, rect.top > 60 ? (rect.top - 46) : (rect.bottom + 6)) + 'px';
        } else if (!shapeBarEl.contains(ev.target)) {
          activeShapeNode = null;
          shapeBarEl.style.display = 'none';
        }
      };
      pageBody.addEventListener('click', onPageClickShape);

      const updateMiniToolbar = () => {
        if (!prefs.showMiniToolbar || st.locked || prefs.viewMode === 'read' || ui.backstageOpen) {
          miniToolbarEl.style.display = 'none';
          return;
        }
        const sel = global.getSelection();
        if (!sel || sel.isCollapsed || !sel.rangeCount || !sel.toString().trim()) {
          miniToolbarEl.style.display = 'none';
          return;
        }
        const range = sel.getRangeAt(0);
        if (!pageBody.contains(range.commonAncestorContainer)) {
          miniToolbarEl.style.display = 'none';
          return;
        }
        const rect = range.getBoundingClientRect();
        if (!rect || (!rect.width && !rect.height)) {
          miniToolbarEl.style.display = 'none';
          return;
        }
        miniToolbarEl.style.display = 'inline-flex';
        const barW = miniToolbarEl.offsetWidth || 320;
        const left = Math.max(10, Math.min(global.innerWidth - barW - 10, rect.left + rect.width / 2 - barW / 2));
        const top = rect.top > 64 ? (rect.top - 48) : (rect.bottom + 8);
        miniToolbarEl.style.left = Math.round(left) + 'px';
        miniToolbarEl.style.top = Math.round(top) + 'px';
      };

      if (ui.cleanupHandlers) { ui.cleanupHandlers(); ui.cleanupHandlers = null; }
      const onDocClickClosePop = (ev) => {
        if (tblPickerWrap && ev.target && !tblPickerWrap.contains(ev.target)) {
          tblPickerWrap.classList.remove('is-open');
        }
      };
      const onSelUpdate = SP.DOM.debounce(() => { updateMiniToolbar(); updateFormatState(); }, 80);
      const onScrollHideMini = () => {
        miniToolbarEl.style.display = 'none';
        if (shapeBarEl) shapeBarEl.style.display = 'none';
      };
      doc.addEventListener('selectionchange', onSelUpdate);
      doc.addEventListener('mousedown', onDocClickClosePop);
      global.addEventListener('scroll', onScrollHideMini, { passive: true });
      const canvasNodeForScroll = bodyGrid.querySelector('.word-canvas');
      if (canvasNodeForScroll) canvasNodeForScroll.addEventListener('scroll', onScrollHideMini, { passive: true });
      ui.cleanupHandlers = () => {
        doc.removeEventListener('selectionchange', onSelUpdate);
        doc.removeEventListener('mousedown', onDocClickClosePop);
        global.removeEventListener('scroll', onScrollHideMini);
        if (canvasNodeForScroll) canvasNodeForScroll.removeEventListener('scroll', onScrollHideMini);
      };

      /* ---------- Нижній статус-бар MS Word 365 із повзунком масштабу ---------- */
      const zoomSlider = h('input', { type: 'range', class: 'of-zoom-range', min: '50', max: '200', step: '10', value: String(ui.zoom), title: 'Масштаб' });
      const zoomPctLbl = h('button', { type: 'button', class: 'of-status-btn of-zoom-pct', title: 'Скинути масштаб до 100%', text: ui.zoom + '%' });
      const setZoom = (z) => {
        ui.zoom = Math.max(50, Math.min(200, Math.round(z / 10) * 10));
        zoomSlider.value = String(ui.zoom); zoomPctLbl.textContent = ui.zoom + '%';
        applyPageStyles(); updateStats();
      };
      zoomSlider.addEventListener('input', () => setZoom(Number(zoomSlider.value)));
      zoomPctLbl.addEventListener('click', () => setZoom(100));
      const viewBtn = (mode, icon, title) => h('button', {
        type: 'button', class: 'of-status-btn' + (prefs.viewMode === mode ? ' is-on' : ''), title: title,
        onclick: () => { prefs.viewMode = mode; savePrefs(prefs); rerenderInPlace(); }
      }, [ofIco(icon, 15)]);

      statusBarEl.appendChild(h('div', { class: 'of-status-left' }, [
        statusPagesEl, statusWordsEl, h('span', { class: 'word-status', text: 'українська' }), statusSavedEl
      ]));
      statusBarEl.appendChild(h('div', { class: 'of-status-right' }, [
        h('button', { type: 'button', class: 'of-status-btn' + (ui.focusMode ? ' is-on' : ''), title: 'Фокус', onclick: () => { ui.focusMode = !ui.focusMode; rerenderInPlace(); } }, [ofIco('focus', 15), h('span', { text: 'Фокус' })]),
        viewBtn('read', 'readMode', 'Режим читання'),
        viewBtn('page', 'coverPage', 'Розмітка сторінки'),
        viewBtn('web', 'web', 'Веб-документ'),
        h('button', { type: 'button', class: 'of-status-btn', title: 'Зменшити', onclick: () => setZoom(ui.zoom - 10) }, [ofIco('minus', 13)]),
        zoomSlider,
        h('button', { type: 'button', class: 'of-status-btn', title: 'Збільшити', onclick: () => setZoom(ui.zoom + 10) }, [ofIco('plus', 13)]),
        zoomPctLbl
      ]));
      // Ctrl + коліщатко миші на аркуші — масштаб, як у Word
      bodyGrid.addEventListener('wheel', (e) => {
        if (!e.ctrlKey) return;
        e.preventDefault();
        setZoom(ui.zoom + (e.deltaY < 0 ? 10 : -10));
      }, { passive: false });

      // Підписи груп стрічки без емодзі (як у MS Word)
      [paneInsert, paneDesign, paneLayout, paneReferences, paneMailings, paneReview, paneView, paneHelp].forEach((pn) => {
        pn.classList.add('of-ribbon', 'of-ribbon-auto');
        if (OI) pn.querySelectorAll('.word-layout-lbl').forEach((l) => { l.textContent = OI.cleanLabel(l.textContent); });
      });
      // Згортання стрічки (Ctrl+F1), як у Word
      const ribbonWrap = h('div', { class: 'of-ribbon-wrap' + (ui.ribbonCollapsed ? ' is-collapsed' : '') }, [paneHome, paneInsert, paneDesign, paneLayout, paneReferences, paneMailings, paneReview, paneView, paneHelp,
        h('button', { type: 'button', class: 'of-ribbon-collapse', title: ui.ribbonCollapsed ? 'Закріпити стрічку' : 'Згорнути стрічку (Ctrl+F1)', onclick: () => { ui.ribbonCollapsed = !ui.ribbonCollapsed; rerenderInPlace(); } }, [ofIco('chevronDown', 12)])
      ]);
      tabBar.addEventListener('dblclick', () => { ui.ribbonCollapsed = !ui.ribbonCollapsed; rerenderInPlace(); });

      hostEl.appendChild(h('section', { class: 'word-shell word-365-shell of-office of-word' + (embedded ? ' is-embedded' : '') + (prefs.viewMode === 'read' ? ' is-read-mode' : ''), 'aria-label': 'StudyPlanner Word' }, [
        titleBar,
        ui.backstageOpen ? backstageView : h('div', { class: 'of-main' }, [tabBar, ribbonWrap, findBarEl, bodyGrid]),
        statusBarEl,
        miniToolbarEl,
        shapeBarEl
      ]));
      global.requestAnimationFrame(() => { updateStats(); });

      const nextCanvas = hostEl.querySelector('.word-canvas');
      if (nextCanvas) nextCanvas.scrollTop = savedCanvasScroll;
      global.scrollTo(0, savedWinScroll);
      global.requestAnimationFrame(() => {
        hostEl.style.minHeight = '';
        global.scrollTo(0, savedWinScroll);
      });
    }

    rerenderInPlace();
  }

  function openDocument(id) {
    ui.activeId = id; ui.backstageOpen = false;
    if ((global.location.hash || '') !== '#/docs') global.location.hash = '#/docs';
  }
  SP.WordProcessor = { render: render, load: load, createDocument: createDocument, openDocument: openDocument, loadPrefs: loadPrefs, openWordOptionsDialog: openWordOptionsDialog };
})(window);
