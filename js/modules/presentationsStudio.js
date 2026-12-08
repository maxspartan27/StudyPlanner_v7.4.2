/**
 * modules/presentationsStudio.js — [UI Subsystem] «StudyPlanner PowerPoint» (#/slides та Кабінет викладача).
 * v7.4.2 (build 754) RS8: єдиний WYSIWYG-рендерер слайда (редактор = мініатюри = показ = експорт), редагування тексту
 * прямо на слайді, перетягування мініатюр, нотатки, Office-стрічка з групами, діалоги замість prompt(), показ як у PowerPoint
 * (лазер, перо, B/W, перехід до слайда) та експорт у справжній .pptx.
 * v7.4.2 (build 754) RS8: повноцінний інтерфейс Microsoft PowerPoint 365 з локальним оновленням без стрибків:
 * - Верхня панель PowerPoint (#b7472a), Автозбереження, Undo/Redo, Назва, Запуск показу, Спільний доступ, Параметри.
 * - Стрічка вкладок: Файл (Backstage + 6 шаблонів), Основне, Вставлення (Фото/GIF, Відео, Таблиця, Діаграма, Фігури, Лінки, .PPTX/.PDF),
 *   Конструктор (12 тем + 16:9/4:3 + власний фон), Переходи, Анімація, Показ слайдів (Лазерна указка + Друк A4), Подання (Сортувальник), Довідка.
 * Автор: Максим Ковалишин (студент групи К-41, власник проєкту StudyPlanner, CEO @MaxNT_Official).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const KEY = 'studyplanner.presentations';
  const PREFS_KEY = 'studyplanner.slidesPrefs';

  const THEMES = [
    { id: 'photo-cyber', name: 'Кібер-мережа (Фото)', bg: 'linear-gradient(135deg,rgba(9,13,22,0.74),rgba(29,78,216,0.58)), url("img/web/wall-cybergrid.jpg") center/cover no-repeat', text: '#ffffff', accent: '#7dd3fc' },
    { id: 'photo-code', name: 'Код & IT (Фото)', bg: 'linear-gradient(135deg,rgba(15,23,42,0.82),rgba(30,41,59,0.68)), url("img/web/photo-code.jpg") center/cover no-repeat', text: '#f8fafc', accent: '#38bdf8' },
    { id: 'photo-cosmos', name: 'Космос (Фото)', bg: 'linear-gradient(135deg,rgba(15,10,35,0.72),rgba(49,46,129,0.56)), url("img/web/wall-cosmos.jpg") center/cover no-repeat', text: '#ffffff', accent: '#c4b5fd' },
    { id: 'photo-library', name: 'Бібліотека (Фото)', bg: 'linear-gradient(135deg,rgba(28,25,23,0.78),rgba(120,53,15,0.56)), url("img/web/wall-library.jpg") center/cover no-repeat', text: '#fffbeb', accent: '#fcd34d' },
    { id: 'photo-aurora', name: 'Північне сяйво (Фото)', bg: 'linear-gradient(135deg,rgba(6,78,59,0.72),rgba(15,23,42,0.64)), url("img/web/wall-aurora.jpg") center/cover no-repeat', text: '#ffffff', accent: '#6ee7b7' },
    { id: 'photo-ocean', name: 'Океан (Фото)', bg: 'linear-gradient(135deg,rgba(12,74,110,0.74),rgba(15,23,42,0.6)), url("img/web/wall-ocean.jpg") center/cover no-repeat', text: '#ffffff', accent: '#7dd3fc' },
    { id: 'pp-terracotta', name: 'PowerPoint Класик', bg: 'linear-gradient(135deg,#7c2d12 0%,#c2410c 55%,#ea580c 100%)', text: '#ffffff', accent: '#fed7aa' },
    { id: 'academic', name: 'Академічний синій', bg: 'linear-gradient(135deg,#0f172a 0%,#1d4ed8 100%)', text: '#ffffff', accent: '#93c5fd' },
    { id: 'rs6', name: 'RS6 Темний Неон', bg: 'linear-gradient(135deg,#090d16 0%,#312e81 60%,#0284c7 100%)', text: '#f8fafc', accent: '#38bdf8' },
    { id: 'emerald', name: 'Смарагд ЦК F3', bg: 'linear-gradient(135deg,#064e3b 0%,#059669 100%)', text: '#ffffff', accent: '#a7f3d0' },
    { id: 'minimal', name: 'Мінімал Білий', bg: '#ffffff', text: '#0f172a', accent: '#c2410c' },
    { id: 'amber', name: 'Золотий ДСТУ', bg: 'linear-gradient(135deg,#fffbeb 0%,#fef3c7 100%)', text: '#1e293b', accent: '#b45309' },
    /* ---- Нові теми v7.4.2 RS8 ---- */
    { id: 'office', group: 'light', name: 'Тема Office', bg: '#ffffff', text: '#1f2937', accent: '#c43e1c' },
    { id: 'paper', group: 'light', name: 'Папір і чорнило', bg: 'linear-gradient(180deg,#fafaf7 0%,#f1efe8 100%)', text: '#1c1917', accent: '#9a3412' },
    { id: 'pastel', group: 'light', name: 'Пастель', bg: 'linear-gradient(135deg,#fdf2f8 0%,#eef2ff 55%,#ecfeff 100%)', text: '#312e81', accent: '#db2777' },
    { id: 'citrus', group: 'light', name: 'Цитрус', bg: 'linear-gradient(135deg,#fefce8 0%,#ecfccb 100%)', text: '#1a2e05', accent: '#65a30d' },
    { id: 'skyline', group: 'light', name: 'Небосхил', bg: 'linear-gradient(180deg,#e0f2fe 0%,#ffffff 70%)', text: '#0c4a6e', accent: '#0284c7' },
    { id: 'slate', group: 'dark', name: 'Сланець', bg: 'linear-gradient(135deg,#0f172a 0%,#334155 100%)', text: '#f1f5f9', accent: '#38bdf8' },
    { id: 'graphite', group: 'dark', name: 'Графіт і золото', bg: 'linear-gradient(135deg,#18181b 0%,#27272a 60%,#3f3f46 100%)', text: '#fafafa', accent: '#fbbf24' },
    { id: 'ion', group: 'dark', name: 'Іон', bg: 'linear-gradient(135deg,#042f2e 0%,#0f766e 100%)', text: '#f0fdfa', accent: '#5eead4' },
    { id: 'berry', group: 'dark', name: 'Ягідний', bg: 'linear-gradient(135deg,#4a044e 0%,#9d174d 100%)', text: '#fdf4ff', accent: '#f9a8d4' },
    { id: 'sunset', group: 'dark', name: 'Захід сонця', bg: 'linear-gradient(135deg,#7c2d12 0%,#be123c 55%,#7e22ce 100%)', text: '#fff7ed', accent: '#fde68a' },
    { id: 'midnight', group: 'dark', name: 'Опівніч', bg: 'radial-gradient(circle at 80% 10%,#1e3a8a 0%,#020617 60%)', text: '#e0e7ff', accent: '#a5b4fc' },
    { id: 'terminal', group: 'dark', name: 'Термінал', bg: 'linear-gradient(180deg,#020617 0%,#052e16 100%)', text: '#dcfce7', accent: '#4ade80' },
    { id: 'photo-alps', group: 'photo', name: 'Альпи (Фото)', bg: 'linear-gradient(135deg,rgba(15,23,42,0.62),rgba(30,64,175,0.4)), url("img/web/wall-alps.jpg") center/cover no-repeat', text: '#ffffff', accent: '#bae6fd' },
    { id: 'photo-nordic', group: 'photo', name: 'Фйорд (Фото)', bg: 'linear-gradient(135deg,rgba(8,47,73,0.7),rgba(15,23,42,0.5)), url("img/web/wall-nordic.jpg") center/cover no-repeat', text: '#ffffff', accent: '#7dd3fc' },
    { id: 'photo-sakura', group: 'photo', name: 'Сакура (Фото)', bg: 'linear-gradient(135deg,rgba(80,7,36,0.62),rgba(30,27,75,0.5)), url("img/web/wall-sakura.jpg") center/cover no-repeat', text: '#ffffff', accent: '#fbcfe8' },
    { id: 'photo-math', group: 'photo', name: 'Математика (Фото)', bg: 'linear-gradient(135deg,rgba(15,23,42,0.8),rgba(30,58,138,0.6)), url("img/web/photo-math.jpg") center/cover no-repeat', text: '#ffffff', accent: '#93c5fd' },
    { id: 'photo-physics', group: 'photo', name: 'Фізика (Фото)', bg: 'linear-gradient(135deg,rgba(2,6,23,0.8),rgba(67,56,202,0.55)), url("img/web/photo-physics.jpg") center/cover no-repeat', text: '#ffffff', accent: '#c4b5fd' },
    { id: 'photo-astronomy', group: 'photo', name: 'Астрономія (Фото)', bg: 'linear-gradient(135deg,rgba(2,6,23,0.66),rgba(49,46,129,0.5)), url("img/web/photo-astronomy.jpg") center/cover no-repeat', text: '#ffffff', accent: '#fcd34d' },
    /* ---- v7.2.9: святкові зимові теми ---- */
    { id: 'xmas-night', group: 'xmas', name: 'Різдвяна ніч', bg: 'radial-gradient(circle at 18% 22%,rgba(255,255,255,0.45) 0 2px,transparent 2.6px) 0 0/90px 90px,radial-gradient(circle at 62% 58%,rgba(255,255,255,0.45) 0 1.4px,transparent 2px) 0 0/70px 70px,radial-gradient(circle at 40% 80%,rgba(255,255,255,0.45) 0 2.6px,transparent 3.2px) 0 0/130px 130px,radial-gradient(circle at 82% 14%,rgba(253,230,138,0.45) 0,transparent 22%),linear-gradient(160deg,#0b1440 0%,#1e3a8a 70%,#2563eb 100%)', text: '#ffffff', accent: '#fde68a' },
    { id: 'xmas-red', group: 'xmas', name: 'Святковий червоний', bg: 'radial-gradient(circle at 18% 22%,rgba(255,255,255,0.4) 0 2px,transparent 2.6px) 0 0/90px 90px,radial-gradient(circle at 62% 58%,rgba(255,255,255,0.4) 0 1.4px,transparent 2px) 0 0/70px 70px,radial-gradient(circle at 40% 80%,rgba(255,255,255,0.4) 0 2.6px,transparent 3.2px) 0 0/130px 130px,linear-gradient(135deg,#7f1d1d 0%,#b91c1c 55%,#14532d 100%)', text: '#fff7ed', accent: '#fde68a' },
    { id: 'xmas-forest', group: 'xmas', name: 'Ялинковий ліс', bg: 'radial-gradient(circle at 18% 22%,rgba(255,255,255,0.42) 0 2px,transparent 2.6px) 0 0/90px 90px,radial-gradient(circle at 62% 58%,rgba(255,255,255,0.42) 0 1.4px,transparent 2px) 0 0/70px 70px,radial-gradient(circle at 40% 80%,rgba(255,255,255,0.42) 0 2.6px,transparent 3.2px) 0 0/130px 130px,linear-gradient(170deg,#052e16 0%,#166534 70%,#15803d 100%)', text: '#f0fdf4', accent: '#fca5a5' },
    { id: 'winter-morning', group: 'xmas', name: 'Зимовий ранок', bg: 'radial-gradient(circle at 18% 22%,rgba(96,165,250,0.4) 0 2px,transparent 2.6px) 0 0/90px 90px,radial-gradient(circle at 62% 58%,rgba(96,165,250,0.4) 0 1.4px,transparent 2px) 0 0/70px 70px,radial-gradient(circle at 40% 80%,rgba(96,165,250,0.4) 0 2.6px,transparent 3.2px) 0 0/130px 130px,linear-gradient(180deg,#f0f9ff 0%,#dbeafe 100%)', text: '#0c4a6e', accent: '#dc2626' },
    { id: 'xmas-gold', group: 'xmas', name: 'Золото Різдва', bg: 'radial-gradient(circle at 18% 22%,rgba(253,230,138,0.38) 0 2px,transparent 2.6px) 0 0/90px 90px,radial-gradient(circle at 62% 58%,rgba(253,230,138,0.38) 0 1.4px,transparent 2px) 0 0/70px 70px,radial-gradient(circle at 40% 80%,rgba(253,230,138,0.38) 0 2.6px,transparent 3.2px) 0 0/130px 130px,linear-gradient(135deg,#1c1917 0%,#422006 60%,#78350f 100%)', text: '#fffbeb', accent: '#fbbf24' }
  ];
  const THEME_GROUPS = [['xmas', '🎄 Святкові зимові'], ['light', 'Світлі'], ['dark', 'Темні й градієнтні'], ['photo', 'Фото']];
  const themeGroupOf = (t) => t.group || (/^photo/.test(t.id) ? 'photo' : (/minimal|amber/.test(t.id) ? 'light' : 'dark'));

  const LAYOUTS = [
    { id: 'title', name: 'Титульний слайд' },
    { id: 'content', name: 'Заголовок і об’єкт' },
    { id: 'two-col', name: 'Два об’єкти' },
    { id: 'image', name: 'Зображення з текстом' },
    { id: 'section', name: 'Заголовок розділу' },
    { id: 'quote', name: 'Цитата' },
    { id: 'blank', name: 'Пустий' }
  ];

  const PP_TABS = [
    { id: 'file', label: 'Файл', isFile: true },
    { id: 'home', label: 'Основне' },
    { id: 'insert', label: 'Вставлення' },
    { id: 'design', label: 'Конструктор' },
    { id: 'transitions', label: 'Переходи' },
    { id: 'animations', label: 'Анімація' },
    { id: 'slideshow', label: 'Показ слайдів' },
    { id: 'view', label: 'Подання' },
    { id: 'help', label: 'Довідка' }
  ];

  const DECK_TEMPLATES = [
    { id: 'xmas', icon: '🎄', title: 'Різдвяне свято групи', theme: 'xmas-night', slides: [
      { title: 'Христос Народився!', subtitle: 'Славімо Його! • Святковий захід групи К-41', body: 'ЦК «Комп’ютерні науки» (F3) • Каб. № 55', layout: 'title', align: 'center' },
      { title: 'Програма свята', subtitle: 'Різдво Христове та Новий рік', body: '• Вітальне слово куратора\n• Колядки та щедрівки («Щедрик» М. Леонтовича)\n• Святкова вікторина з інформатики\n• Нагородження найкращих студентів семестру', layout: 'content', align: 'left' },
      { title: 'Традиції українського Різдва', subtitle: 'Святвечір • Дідух • 12 страв • Вертеп', body: 'Дідух — символ роду й достатку. Кутя — головна страва Святвечора. Колядники несуть Різдвяну звістку від хати до хати.', layout: 'content', align: 'left' },
      { title: 'Найкращі студенти семестру', subtitle: 'За результатами журналу оцінок', body: '🥇 Ковалишин Максим — 99\n🥈 Романюк Дарина — 97\n🥉 Гнатюк Анна — 95', layout: 'content', align: 'left' },
      { title: 'Веселих свят і щасливого Нового року!', subtitle: 'Миру, добра та натхнення у новому семестрі', body: 'З любов’ю, Н. М. Солонинко', layout: 'quote', align: 'center' }
    ] },
    { id: 'blank', icon: '📄', title: 'Порожня презентація', theme: 'minimal', slides: [{ title: 'Заголовок презентації', subtitle: 'Підзаголовок', body: 'Введіть текст слайда...', layout: 'title', align: 'center' }] },
    { id: 'lecture', icon: '🎓', title: 'Лекція ЦК F3', theme: 'photo-cyber', slides: [
      { title: 'Тема лекційного заняття', subtitle: 'Спеціальність «Комп’ютерні науки» (F3) • Каб. № 55', body: 'Викладач: Солонинко Н. М.', layout: 'title', align: 'center' },
      { title: 'План лекції', subtitle: 'Основні питання до розгляду', body: '1. Теоретичні основи\n2. Архітектура та протоколи\n3. Практичне застосування\n4. Контрольні запитання', layout: 'content', align: 'left' },
      { title: 'Підсумки та домашнє завдання', subtitle: 'Рекомендована література', body: 'Опрацювати конспект та виконати лабораторну роботу у StudyPlanner.', layout: 'quote', align: 'center' }
    ] },
    { id: 'startup', icon: '🚀', title: 'Захист IT-проєкту', theme: 'photo-code', slides: [
      { title: 'Назва програмного продукту', subtitle: 'Захист курсового / дипломного проєкту • Група К-41', body: 'Автор: Максим Ковалишин', layout: 'title', align: 'center' },
      { title: 'Стек технологій та Архітектура', subtitle: 'Frontend + Backend + UX', body: '• HTML5 / CSS3 / JavaScript ES6+\n• Python 3 REST API\n• Адаптивний дизайн 60 FPS', layout: 'content', align: 'left' }
    ] },
    { id: 'science', icon: '🔬', title: 'Наукова конференція', theme: 'photo-cosmos', slides: [
      { title: 'Науково-практична доповідь', subtitle: 'Секція інформаційних технологій та ШІ', body: 'Актуальність дослідження, методика та результати експериментів.', layout: 'title', align: 'center' }
    ] },
    { id: 'practice', icon: '🧪', title: 'Лабораторний практикум', theme: 'emerald', slides: [
      { title: 'Лабораторна робота № __', subtitle: 'Інструктаж та порядок виконання', body: '• Мета роботи\n• Обладнання та ПЗ\n• Етапи виконання та звітність', layout: 'content', align: 'left' }
    ] },
    { id: 'portfolio', icon: '💼', title: 'Портфоліо студента', theme: 'pp-terracotta', slides: [
      { title: 'Моє ІТ-Портфоліо 2026', subtitle: 'Проєкти, навички та досягнення', body: 'Full-Stack розробник • Спеціальність F3 Комп’ютерні науки', layout: 'title', align: 'center' }
    ] }
  ];

  const DEFAULT_PREFS = Object.freeze({
    autosave: true,
    transition: 'fade',      // 'none' | 'fade' | 'slide' | 'zoom' | 'flip' | 'wipe'
    transitionDur: '0.35s',
    animation: 'rise',       // 'none' | 'rise' | 'fade' | 'zoom' | 'pulse'
    aspect: '16:9',          // '16:9' | '4:3'
    showTimer: true,
    showProgress: true,
    showNotes: true,
    showNotesOnStart: false,
    showGrid: false,
    laserPointer: false,
    autoPlaySec: 0
  });

  const ui = {
    activeDeckId: null,
    activeSlideIdx: 0,
    ribbonTab: 'home',
    backstageOpen: false,
    backstageTab: 'home',
    viewMode: 'normal', // 'normal' | 'sorter'
    stageZoom: 0,
    undoStack: [],
    redoStack: []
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

  function toYouTubeEmbed(url) {
    const s = String(url || '').trim();
    const m = s.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/);
    return m ? ('https://www.youtube.com/embed/' + m[1]) : '';
  }

  function makeSlide(ov) {
    return Object.assign({
      id: SP.newId('sl-'),
      layout: 'content',
      font: 'Inter',
      align: 'left',
      fontSize: 100,
      customBg: '',
      title: 'Новий слайд',
      subtitle: '',
      body: '',
      col2: '',
      imageUrl: '',
      videoUrl: '',
      tableData: null, // { headers:[], rows:[[]] }
      chartData: null, // [{ label, value }]
      links: [],
      extraBlocks: [],
      notes: ''
    }, ov || {});
  }

  function seedDecks() {
    const now = new Date().toISOString();
    return [
      {
        id: 'prs-1',
        title: 'Комп’ютерні мережі: Архітектура TCP/IP та маршрутизація',
        course: 'Комп’ютерні мережі',
        author: 'Солонинко Н. М. • Каб. № 55',
        theme: 'photo-cyber',
        pinned: true,
        updatedAt: now,
        attachments: [{ id: 'att-1', name: 'Google Slides — Стек TCP/IP', kind: 'link', url: 'https://docs.google.com/presentation/create', size: 'Вебпосилання' }],
        slides: [
          makeSlide({ id: 'sl-1', layout: 'title', align: 'center', title: 'Комп’ютерні мережі: Стек протоколів TCP/IP', subtitle: 'Спеціальність «Комп’ютерні науки» (F3) • Лекція № 5', body: 'Викладач: Солонинко Наталія Миколаївна, голова ЦК, кабінет № 55', notes: 'Привітати групу, нагадати про лабораторну роботу № 6.' }),
          makeSlide({ id: 'sl-2', layout: 'content', title: '4 рівні моделі TCP/IP', subtitle: 'Порівняння з еталонною моделлю ISO/OSI', body: '• Прикладний рівень (HTTP, HTTPS, DNS, SSH, SMTP)\n• Транспортний рівень (TCP — надійність, UDP — швидкість)\n• Мережевий рівень (IPv4, IPv6, ICMP, маршрутизація OSPF)\n• Рівень мережевого доступу (Ethernet, Wi-Fi 802.11, MAC)', links: [{ label: 'Документація RFC 791', url: 'https://datatracker.ietf.org/doc/html/rfc791' }], extraBlocks: ['💡 Ключовий висновок: інкапсуляція відбувається зверху вниз.'], notes: 'Пояснити різницю між TCP-сегментом та IP-пакетом.' }),
          makeSlide({ id: 'sl-3', layout: 'two-col', title: 'IPv4 проти IPv6', subtitle: 'Порівняльна характеристика адресації', body: 'IPv4 (32 біти):\n• ~4.3 млрд адрес\n• Десяткова нотація (192.168.1.1)\n• Вимагає NAT та CIDR-маски', col2: 'IPv6 (128 біт):\n• 3.4 × 10³⁸ адрес\n• Шістнадцяткова нотація (2001:db8::1)\n• Вбудований IPsec та SLAAC', notes: 'Міні-опитування по масці /24 та /26.' }),
          makeSlide({ id: 'sl-4', layout: 'quote', align: 'center', title: 'Практичне завдання до пари', subtitle: 'Розрахунок підмереж VLSM', body: '«Мережа 192.168.55.0/24: розподілити адресний простір для лабораторій на 60, 28, 12 та 6 хостів.»', chartData: [{ label: 'Лаб. 1', value: 60 }, { label: 'Лаб. 2', value: 28 }, { label: 'Лаб. 3', value: 12 }, { label: 'Лаб. 4', value: 6 }], notes: 'Запустити таймер на 25 хв.' })
        ]
      },
      {
        id: 'prs-2',
        title: 'Операційні системи: Процеси, потоки та планування CPU',
        course: 'Операційні системи',
        author: 'Солонинко Н. М. • Каб. № 55',
        theme: 'photo-code',
        pinned: false,
        updatedAt: now,
        attachments: [],
        slides: [
          makeSlide({ id: 'sl-21', layout: 'title', align: 'center', title: 'Керування процесами в сучасних ОС', subtitle: 'Модуль 3 • Windows NT / Linux Kernel', body: 'Стани процесу, дескриптор PCB, перемикання контексту та алгоритми планувальника.' }),
          makeSlide({ id: 'sl-22', layout: 'content', title: 'Алгоритми планування процесора', subtitle: 'FCFS, SJF, Round Robin, MLFQ', body: '• FCFS — проста черга без витіснення\n• SJF — мінімальний середній час очікування\n• Round Robin — квантування часу\n• MLFQ — багаторівневі черги з пріоритетами' })
        ]
      }
    ];
  }

  function load() {
    try {
      const arr = JSON.parse(global.localStorage.getItem(KEY) || 'null');
      if (Array.isArray(arr) && arr.length) return arr;
    } catch (e) {}
    const seeded = seedDecks();
    save(seeded);
    return seeded;
  }
  function save(list) {
    try { global.localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (e) { return false; }
  }
  function esc(s) {
    return String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }
  function safeName(t) {
    return (String(t || 'presentation').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 60) || 'presentation');
  }
  function getTheme(id) {
    return THEMES.find((t) => t.id === id) || THEMES[0];
  }


  /* ==========================================================================
     ЄДИНИЙ РЕНДЕРЕР СЛАЙДА (редактор = мініатюри = сортувальник = показ = експорт HTML)
     Логічний розмір: 960×540 (16:9) або 960×720 (4:3); масштабування через transform.
     ========================================================================== */
  const SLIDE_W = 960;
  const slideH = (prefs) => (prefs && prefs.aspect === '4:3' ? 720 : 540);
  const FONT_STACKS = {
    'Inter': 'Inter, "Segoe UI", Arial, sans-serif',
    'Calibri': 'Calibri, Carlito, "Segoe UI", Arial, sans-serif',
    'Segoe UI': '"Segoe UI", system-ui, Arial, sans-serif',
    'Arial': 'Arial, Helvetica, sans-serif',
    'Times New Roman': '"Times New Roman", Tinos, serif',
    'Georgia': 'Georgia, serif',
    'Verdana': 'Verdana, sans-serif',
    'Trebuchet MS': '"Trebuchet MS", sans-serif',
    'Courier New': '"Courier New", monospace'
  };
  const fontStack = (f) => FONT_STACKS[f] || ('"' + String(f || 'Inter').replace(/"/g, '') + '", sans-serif');

  const ALLOWED_TAGS = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, S: 1, STRIKE: 1, BR: 1, DIV: 1, P: 1, SPAN: 1, UL: 1, OL: 1, LI: 1, FONT: 1, A: 1, SUB: 1, SUP: 1 };
  const DROP_TAGS = { SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, LINK: 1, META: 1, SVG: 1, MATH: 1, TEMPLATE: 1 };
  const SAFE_CSS = ['color', 'background-color', 'font-weight', 'font-style', 'text-decoration', 'text-decoration-line', 'font-size', 'font-family', 'text-align'];

  /** Очищення HTML тексту слайда (лише базове форматування, без скриптів та обробників) */
  function sanitizeHtml(html) {
    const tpl = doc.createElement('template');
    tpl.innerHTML = String(html || '');
    const walk = (node) => {
      Array.from(node.childNodes).forEach((ch) => {
        if (ch.nodeType === 3) return;
        if (ch.nodeType !== 1) { ch.remove(); return; }
        const tag = ch.tagName;
        if (DROP_TAGS[tag]) { ch.remove(); return; }
        walk(ch);
        if (!ALLOWED_TAGS[tag]) {
          while (ch.firstChild) ch.parentNode.insertBefore(ch.firstChild, ch);
          ch.remove();
          return;
        }
        Array.from(ch.attributes).forEach((a) => {
          const n = a.name.toLowerCase();
          if (n === 'style') {
            const keep = [];
            SAFE_CSS.forEach((p) => { const v = ch.style.getPropertyValue(p); if (v && !/url\(|expression/i.test(v)) keep.push(p + ':' + v); });
            if (keep.length) ch.setAttribute('style', keep.join(';')); else ch.removeAttribute('style');
          } else if (n === 'href' && tag === 'A') {
            if (!/^(https?:|mailto:)/i.test(a.value.trim())) ch.removeAttribute('href');
            else { ch.setAttribute('target', '_blank'); ch.setAttribute('rel', 'noopener noreferrer'); }
          } else if ((n === 'color' || n === 'face' || n === 'size') && tag === 'FONT') {
            /* дозволено */
          } else if (!(tag === 'A' && (n === 'target' || n === 'rel'))) {
            ch.removeAttribute(a.name);
          }
        });
      });
    };
    walk(tpl.content);
    return tpl.innerHTML;
  }

  function richBody(html, text) {
    if (html && String(html).trim()) return sanitizeHtml(html);
    const t = String(text || '');
    if (!t.trim()) return '';
    return t.split('\n').map((l) => '<div>' + (esc(l) || '<br>') + '</div>').join('');
  }

  function absUrl(u) {
    try { return new URL(u, global.location.href).href; } catch (e) { return u; }
  }

  function buildMedia(sl, o) {
    const h = SP.DOM.h;
    const kids = [];
    if (sl.imageUrl) kids.push(h('img', { src: sl.imageUrl, alt: sl.title || 'Зображення', draggable: 'false' }));
    if (sl.videoUrl) {
      if (o.thumb) {
        kids.push(h('div', { class: 'pp-media-ph', style: 'height:200px;cursor:default;', text: '▶ Відео' }));
      } else {
        const yt = toYouTubeEmbed(sl.videoUrl);
        kids.push(yt ? h('iframe', { src: yt, allow: 'autoplay; encrypted-media; picture-in-picture', allowfullscreen: true, title: 'Відео' })
          : h('video', { src: sl.videoUrl, controls: true, preload: 'metadata' }));
      }
    }
    if (!kids.length) return null;
    return h('div', { class: 'pp-media pp-anim' }, kids);
  }

  /**
   * Рендер слайда в DOM-вузол .pp-slide.
   * o: { editable, thumb, aspect, idx, total, grid, onMediaClick(), onObjDelete(kind, i) }
   */
  function renderSlide(sl, deck, o) {
    const h = SP.DOM.h;
    o = o || {};
    const th = getTheme(deck.theme);
    const ed = Boolean(o.editable);
    const lay = sl.layout || 'content';
    const scale = (Number(sl.fontSize) || 100) / 100;
    const root = h('div', {
      class: 'pp-slide lay-' + lay + (o.aspect === '4:3' ? ' is-43' : '') + (ed ? ' is-editable' : '') + (o.grid ? ' has-grid' : ''),
      style: 'background:' + (sl.customBg || th.bg) + ';color:' + th.text + ';text-align:' + (sl.align || 'left') + ';font-family:' + fontStack(sl.font) + ';--pps:' + scale + ';'
    });

    const ph = (field, cls, placeholder, content, rich) => {
      const el = h('div', { class: 'pp-ph ' + cls + ' pp-anim', 'data-field': field, 'data-placeholder': placeholder });
      if (rich) el.innerHTML = content; else el.textContent = content;
      if (ed) { el.setAttribute('contenteditable', 'true'); el.setAttribute('spellcheck', 'true'); }
      else if (!String(content || '').replace(/<[^>]*>/g, '').trim() && !/<img/i.test(content || '')) el.style.display = 'none';
      return el;
    };
    const title = ph('title', 'pp-ph-title', 'Клацніть, щоб додати заголовок', sl.title || '', false);
    const sub = ph('subtitle', 'pp-ph-sub', 'Клацніть, щоб додати підзаголовок', sl.subtitle || '', false);
    sub.style.color = th.accent;
    const body = ph('body', 'pp-ph-body', lay === 'quote' ? 'Клацніть, щоб додати цитату' : 'Клацніть, щоб додати текст', richBody(sl.bodyHtml, sl.body), true);
    const media = buildMedia(sl, o);
    const mediaOrPh = media || (ed ? h('div', { class: 'pp-media' }, [h('div', {
      class: 'pp-media-ph', onclick: () => { if (o.onMediaClick) o.onMediaClick(); }
    }, [SP.OfficeIcons ? SP.OfficeIcons.svg('picture', 40) : null, h('span', { text: 'Клацніть, щоб вставити зображення' })])]) : null);

    if (lay === 'two-col') {
      const col2 = ph('col2', 'pp-ph-body', 'Клацніть, щоб додати текст', richBody(sl.col2Html, sl.col2), true);
      root.appendChild(title); root.appendChild(sub);
      root.appendChild(h('div', { class: 'pp-cols' }, [body, col2]));
      if (media) root.appendChild(media);
    } else if (lay === 'image') {
      root.appendChild(title); root.appendChild(sub);
      root.appendChild(h('div', { class: 'pp-cols' }, [mediaOrPh, body]));
    } else if (lay === 'content' && media) {
      root.appendChild(title); root.appendChild(sub);
      root.appendChild(h('div', { class: 'pp-cols' }, [body, media]));
    } else {
      root.appendChild(title); root.appendChild(sub); root.appendChild(body);
      if (media) root.appendChild(media);
    }

    const wrapObj = (kind, i, node) => h('div', { class: 'pp-obj pp-anim', 'data-obj': kind }, [
      ed ? h('button', { type: 'button', class: 'pp-obj-del', title: 'Видалити об’єкт', text: '✕', onmousedown: (e) => e.preventDefault(), onclick: () => { if (o.onObjDelete) o.onObjDelete(kind, i); } }) : null,
      node
    ]);

    if (sl.tableData && Array.isArray(sl.tableData.headers)) {
      const cell = (tag, txt, r, c) => {
        const el = h(tag, { text: txt });
        if (ed) { el.setAttribute('contenteditable', 'true'); el.setAttribute('data-field', 'cell'); el.setAttribute('data-r', String(r)); el.setAttribute('data-c', String(c)); }
        return el;
      };
      root.appendChild(wrapObj('table', 0, h('table', { class: 'pp-slide-table' }, [
        h('thead', {}, [h('tr', {}, sl.tableData.headers.map((x, c) => cell('th', x, -1, c)))]),
        h('tbody', {}, (sl.tableData.rows || []).map((row, r) => h('tr', {}, row.map((x, c) => cell('td', x, r, c)))))
      ])));
    }
    if (Array.isArray(sl.chartData) && sl.chartData.length) {
      const maxV = Math.max(1, ...sl.chartData.map((d) => Number(d.value) || 0));
      root.appendChild(wrapObj('chart', 0, h('div', { class: 'pp-chart', style: 'margin-bottom:28px;' }, sl.chartData.map((d) =>
        h('div', { class: 'bar-col' }, [
          h('span', { class: 'bar-val', text: String(d.value) }),
          h('div', { class: 'bar', style: 'height:' + Math.max(4, Math.round(((Number(d.value) || 0) / maxV) * 100)) + '%;background:' + th.accent + ';' }),
          h('span', { class: 'bar-lbl', text: d.label })
        ])
      ))));
    }
    (sl.extraBlocks || []).forEach((blk, i) => {
      const b = h('div', { class: 'pp-shape-block', text: blk });
      if (ed) { b.setAttribute('contenteditable', 'true'); b.setAttribute('data-field', 'block'); b.setAttribute('data-i', String(i)); }
      root.appendChild(wrapObj('block', i, b));
    });
    if (Array.isArray(sl.links) && sl.links.length) {
      root.appendChild(wrapObj('links', 0, h('div', { class: 'pp-links' }, sl.links.map((lk) =>
        h('a', { class: 'pp-link-pill', href: lk.url, target: '_blank', rel: 'noopener noreferrer', text: '🔗 ' + lk.label, onclick: (e) => { if (ed) e.preventDefault(); } })
      ))));
    }
    if (o.idx !== undefined) {
      root.appendChild(h('div', { class: 'pp-footer' }, [
        h('span', { text: deck.author || '' }),
        h('span', { text: (o.idx + 1) + ' / ' + (o.total || deck.slides.length) })
      ]));
    }
    return root;
  }

  /** Масштабована «рамка» зі слайдом усередині (для мініатюр та сцени) */
  function scaledSlide(sl, deck, o, widthPx) {
    const h = SP.DOM.h;
    const H = o.aspect === '4:3' ? 720 : 540;
    const k = widthPx / SLIDE_W;
    return h('div', { class: 'pp-thumb-box', style: 'width:' + Math.round(widthPx) + 'px;height:' + Math.round(H * k) + 'px;' }, [
      h('div', { class: 'pp-thumb-scale', style: 'transform:scale(' + k + ');width:' + SLIDE_W + 'px;height:' + H + 'px;' }, [renderSlide(sl, deck, Object.assign({ thumb: true }, o))])
    ]);
  }

  /* ==========================================================================
     ДІАЛОГИ OFFICE (замість window.prompt / window.confirm)
     ========================================================================== */
  function openDialog(cfg, onOk) {
    const h = SP.DOM.h;
    const inputs = {};
    const close = () => { doc.removeEventListener('keydown', onKey, true); if (ov.parentNode) ov.parentNode.removeChild(ov); };
    const submit = () => {
      const vals = {};
      Object.keys(inputs).forEach((k) => { vals[k] = inputs[k].value; });
      close();
      if (onOk) onOk(vals);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); }
      if (e.key === 'Enter' && !(e.target && e.target.tagName === 'TEXTAREA')) { e.stopPropagation(); e.preventDefault(); submit(); }
    };
    const fields = (cfg.fields || []).map((f) => {
      let el;
      if (f.kind === 'textarea') { el = h('textarea', { placeholder: f.placeholder || '' }); el.value = f.value || ''; }
      else if (f.kind === 'select') el = h('select', {}, (f.options || []).map((op) => h('option', { value: op[0], text: op[1], selected: String(f.value) === String(op[0]) })));
      else el = h('input', { type: f.type || 'text', value: f.value !== undefined ? String(f.value) : '', placeholder: f.placeholder || '', min: f.min, max: f.max });
      inputs[f.name] = el;
      return h('div', {}, [h('label', { text: f.label }), el, f.hint ? h('div', { class: 'hint', text: f.hint }) : null]);
    });
    const ov = h('div', { class: 'of-dialog-overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': cfg.title }, [
      h('div', { class: 'of-dialog', style: cfg.accent ? '--of-accent:' + cfg.accent : '' }, [
        h('h3', { text: cfg.title }),
        cfg.text ? h('p', { text: cfg.text }) : null,
        h('div', {}, fields),
        h('div', { class: 'of-dialog-actions' }, [
          h('button', { type: 'button', text: cfg.cancelLabel || 'Скасувати', onclick: close }),
          h('button', { type: 'button', class: cfg.danger ? 'danger' : 'primary', text: cfg.okLabel || 'OK', onclick: submit })
        ])
      ])
    ]);
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
    doc.addEventListener('keydown', onKey, true);
    doc.body.appendChild(ov);
    const first = ov.querySelector('input,textarea,select') || ov.querySelector('.of-dialog-actions button:last-child');
    if (first) { first.focus(); if (first.select) first.select(); }
  }

  /* ==========================================================================
     ЕКСПОРТ: автономні HTML-слайди (той самий рендерер) та друк роздаткових матеріалів
     ========================================================================== */
  const EXPORT_CSS = [
    '*{box-sizing:border-box}html,body{margin:0;height:100%;background:#000;overflow:hidden;font-family:Inter,"Segoe UI",Arial,sans-serif}',
    '#stage{position:absolute;top:50%;left:50%;transform-origin:0 0}',
    '.pp-slide{position:relative;width:960px;height:540px;overflow:hidden;padding:48px 64px 40px;display:none;flex-direction:column;background-size:cover!important;background-position:center!important}',
    '.pp-slide.is-43{height:720px}.pp-slide.on{display:flex;animation:f .45s ease both}@keyframes f{from{opacity:0}to{opacity:1}}',
    '.pp-ph{padding:4px 8px;margin:0 -9px;overflow-wrap:anywhere}.pp-ph-title{font-size:calc(40px*var(--pps,1));font-weight:700;line-height:1.12;margin-bottom:8px}',
    '.pp-ph-sub{font-size:calc(22px*var(--pps,1));font-weight:600;line-height:1.3;margin-bottom:18px}.pp-ph-body{font-size:calc(22px*var(--pps,1));line-height:1.5;flex:1}',
    '.pp-ph-body ul,.pp-ph-body ol{margin:0;padding-left:1.2em}.pp-ph-body div,.pp-ph-body p{margin:0 0 .25em}',
    '.lay-title,.lay-quote{justify-content:center;text-align:center}.lay-title .pp-ph-title{font-size:calc(52px*var(--pps,1))}.lay-title .pp-ph-body,.lay-quote .pp-ph-body{flex:0}',
    '.lay-quote .pp-ph-body{font-size:calc(30px*var(--pps,1));font-style:italic}.lay-section{justify-content:flex-end;padding-bottom:90px}.lay-section .pp-ph-title{font-size:calc(50px*var(--pps,1))}',
    '.pp-cols{display:grid;grid-template-columns:1fr 1fr;gap:34px;flex:1;min-height:0;align-items:start}.pp-cols .pp-ph-body{font-size:calc(20px*var(--pps,1))}',
    '.pp-media{display:flex;flex-direction:column;gap:10px;align-items:center;justify-content:center}.pp-media img{max-width:100%;max-height:320px;border-radius:8px;object-fit:contain}',
    '.pp-media iframe,.pp-media video{width:100%;height:260px;border:0;border-radius:8px;background:#000}.pp-obj{margin-top:12px}',
    '.pp-slide-table{width:100%;border-collapse:collapse;font-size:17px}.pp-slide-table th,.pp-slide-table td{border:1px solid rgba(127,127,127,.55);padding:6px 10px;text-align:left}.pp-slide-table th{background:rgba(127,127,127,.2)}',
    '.pp-chart{display:flex;align-items:flex-end;gap:18px;height:170px;border-bottom:2px solid rgba(127,127,127,.6);margin-bottom:28px}.bar-col{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:4px}',
    '.bar{width:100%;max-width:90px;border-radius:4px 4px 0 0}.bar-val{font-size:15px;font-weight:700}.bar-lbl{font-size:14px;position:relative;top:24px;height:0;white-space:nowrap}',
    '.pp-shape-block{padding:14px 20px;border-radius:12px;font-size:19px;background:rgba(255,255,255,.16);border:2px solid rgba(255,255,255,.4)}',
    '.pp-links{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}.pp-link-pill{padding:7px 14px;border-radius:99px;font-size:15px;font-weight:600;background:rgba(255,255,255,.18);color:inherit;text-decoration:none}',
    '.pp-footer{position:absolute;left:64px;right:64px;bottom:16px;display:flex;justify-content:space-between;font-size:13px;opacity:.7}',
    '#nav{position:fixed;left:16px;bottom:14px;display:flex;gap:6px;opacity:.15;transition:opacity .2s}#nav:hover{opacity:1}#nav button{border:0;border-radius:6px;padding:8px 12px;background:rgba(40,40,40,.8);color:#fff;cursor:pointer;font:13px "Segoe UI",sans-serif}'
  ].join('');

  function buildStandaloneHtml(deck) {
    const prefs = loadPrefs();
    const H = slideH(prefs);
    const slides = deck.slides.filter((s) => !s.hidden);
    const html = slides.map((sl, i) => {
      const el = renderSlide(sl, deck, { aspect: prefs.aspect, idx: i, total: slides.length, thumb: false });
      if (i === 0) el.classList.add('on');
      el.querySelectorAll('.pp-obj-del').forEach((b) => b.remove());
      return el.outerHTML.replace(/url\((["']?)(img\/[^"')]+)\1\)/g, (m, q, p) => 'url(' + q + absUrl(p) + q + ')');
    }).join('');
    return '<!DOCTYPE html><html lang="uk"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(deck.title) + '</title><style>' + EXPORT_CSS + '</style></head><body>' +
      '<div id="stage" style="width:960px;height:' + H + 'px">' + html + '</div>' +
      '<div id="nav"><button onclick="go(-1)">◀</button><button id="cnt"></button><button onclick="go(1)">▶</button><button onclick="fs()">⛶</button></div>' +
      '<script>var i=0,s=document.querySelectorAll(".pp-slide"),st=document.getElementById("stage"),H=' + H + ';' +
      'function fit(){var k=Math.min(innerWidth/960,innerHeight/H);st.style.transform="scale("+k+") translate(-50%,-50%)";}' +
      'function show(){s.forEach(function(e,j){e.classList.toggle("on",j===i)});document.getElementById("cnt").textContent=(i+1)+" / "+s.length;}' +
      'function go(d){i=Math.max(0,Math.min(s.length-1,i+d));show();}function fs(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen();}' +
      'addEventListener("resize",fit);addEventListener("keydown",function(e){if(["ArrowRight","PageDown"," ","Enter"].indexOf(e.key)>-1){e.preventDefault();go(1)}if(["ArrowLeft","PageUp","Backspace"].indexOf(e.key)>-1){e.preventDefault();go(-1)}if(e.key==="Home"){i=0;show()}if(e.key==="End"){i=s.length-1;show()}if(e.key==="f"||e.key==="F5")fs();});' +
      'document.addEventListener("click",function(e){if(!e.target.closest("#nav,a,video,iframe"))go(1)});fit();show();<\/script></body></html>';
  }

  function printHandouts(deck) {
    const prefs = loadPrefs();
    const H = slideH(prefs);
    const k = 0.62;
    const pages = deck.slides.map((sl, i) => {
      const el = renderSlide(sl, deck, { aspect: prefs.aspect, idx: i, total: deck.slides.length, thumb: true });
      el.style.display = 'flex';
      const slideHtml = el.outerHTML.replace(/url\((["']?)(img\/[^"')]+)\1\)/g, (m, q, p) => 'url(' + q + absUrl(p) + q + ')');
      return '<div class="card"><div class="frame" style="width:' + (960 * k) + 'px;height:' + (H * k) + 'px"><div style="transform:scale(' + k + ');transform-origin:0 0;width:960px;height:' + H + 'px">' + slideHtml + '</div></div>' +
        '<div class="lines"><div class="num">Слайд ' + (i + 1) + '</div>' + (sl.notes ? '<div class="notes">' + esc(sl.notes) + '</div>' : '') + '<div class="l"></div><div class="l"></div><div class="l"></div><div class="l"></div></div></div>';
    }).join('');
    const html = '<!DOCTYPE html><html lang="uk"><head><meta charset="UTF-8"><title>' + esc(deck.title) + '</title><style>' + EXPORT_CSS.replace('overflow:hidden;font-family', 'font-family').replace('html,body{margin:0;height:100%;background:#000;', 'html,body{margin:0;background:#fff;') +
      '@page{size:A4;margin:12mm}body{color:#222;-webkit-print-color-adjust:exact;print-color-adjust:exact}.pp-slide{display:flex!important}h1{font:600 18pt "Segoe UI",sans-serif;text-align:center;margin:0 0 10mm}' +
      '.card{display:flex;gap:8mm;align-items:flex-start;margin-bottom:8mm;page-break-inside:avoid}.frame{overflow:hidden;border:1px solid #bbb;flex-shrink:0}.lines{flex:1;font:10pt "Segoe UI",sans-serif}.num{font-weight:700;margin-bottom:4px}.notes{color:#444;margin-bottom:6px;white-space:pre-wrap}.l{border-bottom:1px solid #bbb;height:9mm}</style></head><body>' +
      '<h1>' + esc(deck.title) + '</h1>' + pages + '</body></html>';
    const iframe = doc.createElement('iframe');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
    doc.body.appendChild(iframe);
    const idoc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
    if (!idoc) { doc.body.removeChild(iframe); return; }
    idoc.open(); idoc.write(html); idoc.close();
    global.setTimeout(() => {
      try { iframe.contentWindow.focus(); iframe.contentWindow.print(); } catch (e) {}
      global.setTimeout(() => { if (iframe.parentNode) iframe.parentNode.removeChild(iframe); }, 1500);
    }, 400);
  }

  /* ==========================================================================
     ПОВНОЕКРАННИЙ ПОКАЗ СЛАЙДІВ (як у PowerPoint: клавіші, лазер, перо, B/W, перехід до слайда)
     ========================================================================== */
  /* ==========================================================================
     v7.4.2 RS8: РЕЖИМ ДОПОВІДАЧА + РЕПЕТИЦІЯ ЧАСУ
     ========================================================================== */
  function openPresenterView(deck, startIdx, opts) {
    const h = SP.DOM.h;
    const prefs = loadPrefs();
    const H = slideH(prefs);
    const rehearse = Boolean(opts && opts.rehearse);
    let order = deck.slides.map((_, i) => i).filter((i) => !deck.slides[i].hidden);
    if (!order.length) order = deck.slides.map((_, i) => i);
    let pos = Math.max(0, order.indexOf(startIdx || 0));
    let elapsed = 0; let running = true; let black = false; let typed = '';
    const perSlide = {}; let slideStart = Date.now();
    let notesPx = Number(prefs.presenterNotesPx) || 20;
    const fitInto = (host, el) => {
      const r = host.getBoundingClientRect();
      const k = Math.min(r.width / SLIDE_W, r.height / H) || 0.1;
      el.style.transform = 'scale(' + k + ')';
      el.parentNode.style.width = Math.floor(SLIDE_W * k) + 'px'; el.parentNode.style.height = Math.floor(H * k) + 'px';
    };
    const mount = (host, sl) => {
      host.textContent = '';
      if (!sl) { host.appendChild(h('div', { class: 'ppp-end', text: 'Кінець презентації' })); return; }
      const sc = h('div', { class: 'ppp-scale', style: 'width:' + SLIDE_W + 'px;height:' + H + 'px;' }, [renderSlide(sl, deck, {})]);
      const box = h('div', { class: 'ppp-box' }, [sc]);
      host.appendChild(box);
      global.requestAnimationFrame(() => fitInto(host, sc));
    };
    const fmt = (sec) => { const m = Math.floor(sec / 60); const ss = sec % 60; return (m < 10 ? '0' : '') + m + ':' + (ss < 10 ? '0' : '') + ss; };
    const curHost = h('div', { class: 'ppp-cur' }); const nextHost = h('div', { class: 'ppp-next-slide' });
    const blackEl = h('div', { class: 'ppp-black', text: 'Екран затемнено • B — повернутися' });
    const timerEl = h('b', { class: 'ppp-timer' }); const clockEl = h('span', { class: 'ppp-clock' }); const countEl = h('span', { class: 'ppp-count' });
    const slideTimeEl = h('span', { class: 'ppp-slidetime' });
    const notesArea = h('textarea', { class: 'ppp-notes', placeholder: 'Нотатки доповідача для цього слайда… (зберігаються автоматично)', style: 'font-size:' + notesPx + 'px' });
    notesArea.addEventListener('input', () => { const sl = deck.slides[order[pos]]; sl.notes = notesArea.value; const all = load(); const d = all.find((x) => x.id === deck.id); if (d) { d.slides = deck.slides; d.updatedAt = new Date().toISOString(); save(all); } });
    const thumbs = h('div', { class: 'ppp-thumbs' });
    const pauseBtn = h('button', { type: 'button', class: 'ppp-btn', text: '❚❚', title: 'Пауза таймера', onclick: () => { running = !running; pauseBtn.textContent = running ? '❚❚' : '▶'; } });
    const recordSlideTime = () => { const k = order[pos]; perSlide[k] = (perSlide[k] || 0) + (Date.now() - slideStart) / 1000; slideStart = Date.now(); };
    /* ---- v7.3.2: вікно для глядачів (другий екран / проєктор), синхронізоване з доповідачем ---- */
    let aud = null;
    const audBtn = h('button', { type: 'button', class: 'ppp-btn ppp-aud', text: '🖥 Вікно для глядачів', title: 'Відкрити показ в окремому вікні — перетягніть його на проєктор і натисніть у ньому для повного екрана', onclick: () => openAudience() });
    const syncAudience = () => {
      if (!aud || aud.closed) { aud = null; audBtn.classList.remove('is-on'); audBtn.textContent = '🖥 Вікно для глядачів'; return; }
      const ad = aud.document; const stage = ad.getElementById('aud-stage'); if (!stage) return;
      stage.textContent = '';
      const sl = deck.slides[order[pos]];
      const el = renderSlide(sl, deck, {});
      const wrap = ad.createElement('div'); wrap.className = 'aud-scale'; wrap.style.width = SLIDE_W + 'px'; wrap.style.height = H + 'px';
      wrap.appendChild(ad.adoptNode(el));
      stage.appendChild(wrap);
      const k = Math.min(aud.innerWidth / SLIDE_W, aud.innerHeight / H);
      wrap.style.transform = 'translate(-50%,-50%) scale(' + k + ')';
      ad.body.classList.toggle('is-black', black);
      ad.title = (pos + 1) + '/' + order.length + ' • ' + deck.title;
    };
    const openAudience = () => {
      if (aud && !aud.closed) { aud.focus(); return; }
      aud = global.open('', 'sp-audience-' + deck.id, 'popup=yes,width=1280,height=760');
      if (!aud) { SP.DOM.toast('Браузер заблокував нове вікно — дозвольте спливаючі вікна для цієї сторінки', true); return; }
      const base = global.location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');
      const css = Array.from(doc.querySelectorAll('link[rel="stylesheet"]')).map((l) => '<link rel="stylesheet" href="' + l.href + '">').join('');
      aud.document.open();
      aud.document.write('<!DOCTYPE html><html lang="uk"><head><meta charset="UTF-8"><base href="' + base + '"><title>' + esc(deck.title) + ' — показ для глядачів</title>' + css +
        '<style>html,body{margin:0;height:100%;background:#000;overflow:hidden;cursor:none}#aud-stage{position:fixed;inset:0}.aud-scale{position:absolute;left:50%;top:50%;transform-origin:50% 50%}.aud-scale>*{width:100%!important;height:100%!important}' +
        'body.is-black #aud-stage{opacity:0}#aud-tip{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);background:rgba(0,0,0,.65);color:#fff;font:600 13px Segoe UI,sans-serif;padding:8px 14px;border-radius:999px;transition:opacity .6s}</style></head>' +
        '<body><div id="aud-stage"></div><div id="aud-tip">Клацніть для повного екрана • керування — у вікні доповідача (← →)</div></body></html>');
      aud.document.close();
      aud.document.addEventListener('click', () => { const de = aud.document.documentElement; if (!aud.document.fullscreenElement && de.requestFullscreen) de.requestFullscreen().catch(() => {}); });
      aud.document.addEventListener('keydown', (e) => onKey(e));
      aud.addEventListener('resize', syncAudience);
      aud.setTimeout(() => { const t = aud.document.getElementById('aud-tip'); if (t) t.style.opacity = '0'; }, 4000);
      audBtn.classList.add('is-on'); audBtn.textContent = '🖥 Глядачі: підключено';
      global.setTimeout(syncAudience, 60);
      SP.DOM.toast('Вікно для глядачів відкрито — перетягніть його на проєктор 🖥', false);
    };
    const paint = () => {
      const sl = deck.slides[order[pos]];
      global.setTimeout(syncAudience, 0);
      mount(curHost, sl);
      mount(nextHost, pos + 1 < order.length ? deck.slides[order[pos + 1]] : null);
      notesArea.value = sl.notes || '';
      countEl.textContent = 'Слайд ' + (pos + 1) + ' з ' + order.length;
      Array.from(thumbs.children).forEach((t, i) => t.classList.toggle('is-on', i === pos));
      const on = thumbs.children[pos]; if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
    };
    const go = (d) => { const np = Math.max(0, Math.min(order.length - 1, pos + d)); if (np === pos) return; recordSlideTime(); pos = np; paint(); };
    const jump = (i) => { if (i === pos) return; recordSlideTime(); pos = i; paint(); };
    order.forEach((idx, i) => {
      const sl = deck.slides[idx];
      thumbs.appendChild(h('button', { type: 'button', class: 'ppp-thumb', title: (i + 1) + '. ' + (sl.title || ''), onclick: () => jump(i) }, [h('span', { text: String(i + 1) }), h('em', { text: sl.title || 'Без назви' })]));
    });
    const tick = () => {
      if (running) elapsed++;
      timerEl.textContent = fmt(elapsed);
      clockEl.textContent = new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
      const cur = (perSlide[order[pos]] || 0) + (Date.now() - slideStart) / 1000;
      slideTimeEl.textContent = 'на слайді ' + fmt(Math.round(cur));
    };
    const iv = global.setInterval(tick, 1000);
    const overlay = h('div', { class: 'ppp-overlay' + (rehearse ? ' is-rehearse' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Режим доповідача: ' + deck.title, tabindex: '-1' }, [
      h('header', { class: 'ppp-top' }, [
        h('span', { class: 'ppp-title' }, [h('b', { text: rehearse ? '⏱ Репетиція часу' : '🎤 Режим доповідача' }), h('span', { text: deck.title })]),
        h('div', { class: 'ppp-time' }, [timerEl, pauseBtn, h('button', { type: 'button', class: 'ppp-btn', text: '↺', title: 'Скинути таймер', onclick: () => { elapsed = 0; tick(); } }), slideTimeEl]),
        clockEl,
        h('button', { type: 'button', class: 'ppp-btn ppp-close', text: rehearse ? 'Завершити репетицію' : 'Завершити показ', onclick: () => close() })
      ]),
      h('div', { class: 'ppp-main' }, [
        h('section', { class: 'ppp-left' }, [
          h('div', { class: 'ppp-cur-wrap' }, [curHost, blackEl]),
          h('div', { class: 'ppp-nav' }, [
            h('button', { type: 'button', class: 'ppp-btn ppp-big', text: '◀', title: 'Попередній (←)', onclick: () => go(-1) }),
            countEl,
            h('button', { type: 'button', class: 'ppp-btn ppp-big', text: '▶', title: 'Наступний (→, пробіл)', onclick: () => go(1) }),
            h('button', { type: 'button', class: 'ppp-btn', text: '⬛ Затемнити', title: 'Чорний екран (B)', onclick: () => toggleBlack() }),
            audBtn,
            h('button', { type: 'button', class: 'ppp-btn', text: '🎬 Повний показ', title: 'Перейти до звичайного показу з цього слайда', onclick: () => { const i = order[pos]; close(true); openSlideshowViewer(deck, i); } })
          ])
        ]),
        h('aside', { class: 'ppp-right' }, [
          h('div', { class: 'ppp-lbl', text: 'Наступний слайд' }), nextHost,
          h('div', { class: 'ppp-lbl' }, [h('span', { text: 'Нотатки' }), h('span', { class: 'ppp-fs' }, [
            h('button', { type: 'button', class: 'ppp-btn', text: 'A−', onclick: () => { notesPx = Math.max(12, notesPx - 2); notesArea.style.fontSize = notesPx + 'px'; prefs.presenterNotesPx = notesPx; savePrefs(prefs); } }),
            h('button', { type: 'button', class: 'ppp-btn', text: 'A+', onclick: () => { notesPx = Math.min(40, notesPx + 2); notesArea.style.fontSize = notesPx + 'px'; prefs.presenterNotesPx = notesPx; savePrefs(prefs); } })
          ])]),
          notesArea
        ])
      ]),
      thumbs
    ]);
    const toggleBlack = () => { black = !black; overlay.classList.toggle('is-black', black); syncAudience(); };
    const onKey = (e) => {
      if (e.target === notesArea && e.key !== 'Escape' && !(e.key === 'PageDown' || e.key === 'PageUp')) return;
      const k = e.key;
      if (k === 'ArrowRight' || k === 'ArrowDown' || k === ' ' || k === 'PageDown' || k === 'n' || k === 'N') { e.preventDefault(); go(1); }
      else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); go(-1); }
      else if (k === 'Home') { e.preventDefault(); jump(0); }
      else if (k === 'End') { e.preventDefault(); jump(order.length - 1); }
      else if (k === 'b' || k === 'B' || k === '.') { e.preventDefault(); toggleBlack(); }
      else if (/^[0-9]$/.test(k)) { typed += k; }
      else if (k === 'Enter' && typed) { const n = Number(typed) - 1; typed = ''; if (n >= 0 && n < order.length) jump(n); }
      else if (k === 'Escape') { e.preventDefault(); close(); }
    };
    const onResize = () => paint();
    function close(silent) {
      recordSlideTime();
      if (aud && !aud.closed) { try { aud.close(); } catch (e) {} }
      global.clearInterval(iv);
      doc.removeEventListener('keydown', onKey, true);
      global.removeEventListener('resize', onResize);
      overlay.classList.add('is-leaving');
      global.setTimeout(() => overlay.remove(), 260);
      if (rehearse && !silent) showRehearsal();
    }
    function showRehearsal() {
      const total = Object.keys(perSlide).reduce((a, k) => a + perSlide[k], 0);
      const rows = order.map((idx, i) => [i + 1, deck.slides[idx].title || 'Без назви', Math.round(perSlide[idx] || 0)]);
      const maxT = Math.max(1, ...rows.map((r) => r[2]));
      const box = h('div', { class: 'ppp-sum' }, [
        h('h2', { text: '⏱ Репетицію завершено' }),
        h('p', { text: 'Загальний час: ' + fmt(Math.round(total)) + ' • слайдів: ' + order.length + ' • у середньому ' + fmt(Math.round(total / Math.max(1, order.length))) + ' на слайд' }),
        h('div', { class: 'ppp-sum-list' }, rows.map((r) => h('div', { class: 'ppp-sum-row' }, [h('span', { text: r[0] + '. ' + r[1] }), h('i', {}, [h('b', { style: 'width:' + Math.round(r[2] / maxT * 100) + '%' })]), h('em', { text: fmt(r[2]) })]))),
        h('div', { class: 'ppp-sum-actions' }, [
          h('button', { type: 'button', class: 'btn', text: 'Не зберігати', onclick: () => ov.remove() }),
          h('button', { type: 'button', class: 'btn btn-primary', text: '💾 Зберегти тривалості слайдів', onclick: () => {
            const all = load(); const d = all.find((x) => x.id === deck.id);
            order.forEach((idx) => { const v = Math.round(perSlide[idx] || 0); deck.slides[idx].rehearseSec = v; if (d && d.slides[idx]) d.slides[idx].rehearseSec = v; });
            if (d) { d.rehearsedTotal = Math.round(total); save(all); }
            ov.remove(); if (SP.DOM) SP.DOM.toast('Тривалості збережено • загалом ' + fmt(Math.round(total)) + ' ⏱', false);
          } })
        ])
      ]);
      const ov = h('div', { class: 'ppp-sum-ov' }, [box]);
      ov.addEventListener('mousedown', (e) => { if (e.target === ov) ov.remove(); });
      doc.body.appendChild(ov);
    }
    doc.body.appendChild(overlay);
    doc.addEventListener('keydown', onKey, true);
    global.addEventListener('resize', onResize);
    tick(); paint();
    overlay.focus({ preventScroll: true });
    return { close: close, go: go };
  }

  function openSlideshowViewer(deck, startIdx) {
    const h = SP.DOM.h;
    const OI = SP.OfficeIcons;
    const prefs = loadPrefs();
    const th = getTheme(deck.theme);
    const H = slideH(prefs);
    let order = deck.slides.map((_, i) => i).filter((i) => !deck.slides[i].hidden);
    if (!order.length) order = deck.slides.map((_, i) => i);
    let pos = Math.max(0, order.indexOf(startIdx));
    if (order.indexOf(startIdx) === -1) pos = Math.max(0, order.findIndex((i) => i >= (startIdx || 0)));
    let atEnd = false;
    let laserOn = false;
    let penOn = false;
    let elapsed = 0;
    let autoTimer = null;
    let typedNum = '';
    let hideCursorTimer = null;

    const ico = (n) => (OI ? OI.svg(n, 16) : h('span', { text: '•' }));
    const scaleEl = h('div', { class: 'ppv-scale', style: 'width:' + SLIDE_W + 'px;height:' + H + 'px;' });
    const frame = h('div', { class: 'ppv-frame' }, [scaleEl]);
    const blackEl = h('div', { class: 'ppv-black' });
    const penCanvas = h('canvas', { class: 'ppv-pen-canvas' });
    frame.appendChild(penCanvas);
    frame.appendChild(blackEl);
    const progress = h('div', { class: 'ppv-progress', style: '--ppv-accent:' + th.accent + ';' + (prefs.showProgress ? '' : 'display:none;') });
    const counter = h('span', { class: 'ppv-txt' });
    const timerEl = h('span', { class: 'ppv-txt', style: prefs.showTimer ? '' : 'display:none;' });
    const notesEl = h('div', { class: 'ppv-notes' });
    const laser = h('div', { class: 'ppv-laser' });
    const gotoEl = h('div', { class: 'ppv-goto' });
    const endEl = h('div', { class: 'ppv-end', text: 'Кінець показу слайдів. Клацніть, щоб вийти.', style: 'display:none;' });
    const laserBtn = h('button', { type: 'button', title: 'Лазерна указка (L)', onclick: (e) => { e.stopPropagation(); toggleLaser(); } }, [ico('laser')]);
    const penBtn = h('button', { type: 'button', title: 'Перо (P), стерти — E', onclick: (e) => { e.stopPropagation(); togglePen(); } }, [ico('highlight')]);
    const notesBtn = h('button', { type: 'button', title: 'Нотатки доповідача (N)', onclick: (e) => { e.stopPropagation(); overlay.classList.toggle('show-notes'); } }, [ico('notes')]);
    const bar = h('div', { class: 'ppv-bar', onclick: (e) => e.stopPropagation() }, [
      h('button', { type: 'button', title: 'Попередній (←)', onclick: () => go(-1) }, [h('span', { text: '◀' })]),
      h('button', { type: 'button', title: 'Наступний (→)', onclick: () => go(1) }, [h('span', { text: '▶' })]),
      laserBtn, penBtn, notesBtn,
      h('button', { type: 'button', title: 'Усі слайди (G)', onclick: () => toggleGoto() }, [ico('sorter')]),
      h('button', { type: 'button', title: 'Чорний екран (B)', onclick: () => blank(false) }, [h('span', { text: 'B' })]),
      counter, timerEl,
      h('button', { type: 'button', title: 'Завершити показ (Esc)', onclick: () => close() }, [ico('close')])
    ]);
    const overlay = h('div', { class: 'ppv-overlay' + (prefs.showNotesOnStart ? ' show-notes' : ''), role: 'dialog', 'aria-label': 'Показ слайдів: ' + deck.title, tabindex: '-1' }, [
      progress, frame, notesEl, gotoEl, endEl, bar, laser
    ]);

    const fit = () => {
      const k = Math.min(global.innerWidth / SLIDE_W, global.innerHeight / H);
      frame.style.width = Math.floor(SLIDE_W * k) + 'px';
      frame.style.height = Math.floor(H * k) + 'px';
      scaleEl.style.transform = 'scale(' + k + ')';
      penCanvas.width = Math.floor(SLIDE_W * k); penCanvas.height = Math.floor(H * k);
    };
    const paint = () => {
      atEnd = false;
      endEl.style.display = 'none';
      const realIdx = order[pos];
      const sl = deck.slides[realIdx];
      scaleEl.textContent = '';
      const el = renderSlide(sl, deck, { aspect: prefs.aspect, idx: realIdx, total: deck.slides.length });
      el.querySelectorAll('.pp-anim').forEach((n, i) => { n.style.animationDelay = (0.08 + i * 0.12) + 's'; });
      scaleEl.appendChild(el);
      scaleEl.className = 'ppv-scale';
      scaleEl.style.setProperty('--ppv-dur', prefs.transitionDur || '0.4s');
      void scaleEl.offsetWidth;
      if (prefs.transition && prefs.transition !== 'none') scaleEl.classList.add('tr-' + (prefs.transition === 'slide' ? 'push' : prefs.transition));
      if (prefs.animation && prefs.animation !== 'none') scaleEl.classList.add('an-' + prefs.animation);
      progress.style.width = Math.round(((pos + 1) / order.length) * 100) + '%';
      counter.textContent = 'Слайд ' + (realIdx + 1) + ' з ' + deck.slides.length;
      notesEl.textContent = sl.notes ? sl.notes : 'Нотаток до цього слайда немає.';
      const ctx = penCanvas.getContext('2d'); ctx.clearRect(0, 0, penCanvas.width, penCanvas.height);
      overlay.classList.remove('is-blanked');
    };
    const showEnd = () => { atEnd = true; scaleEl.textContent = ''; endEl.style.display = 'flex'; progress.style.width = '100%'; };
    const go = (d) => {
      if (overlay.classList.contains('is-blanked')) { overlay.classList.remove('is-blanked'); return; }
      if (atEnd) { if (d > 0) close(); else paint(); return; }
      const np = pos + d;
      if (np >= order.length) { showEnd(); return; }
      pos = Math.max(0, np);
      paint();
    };
    const goToReal = (realIdx) => {
      const p = order.indexOf(realIdx);
      if (p === -1) { order = order.concat([realIdx]).sort((a, b) => a - b); pos = order.indexOf(realIdx); } else pos = p;
      overlay.classList.remove('show-goto');
      paint();
    };
    const blank = (white) => {
      blackEl.classList.toggle('is-white', Boolean(white));
      overlay.classList.toggle('is-blanked');
    };
    const toggleLaser = () => {
      laserOn = !laserOn; if (laserOn && penOn) togglePen();
      laserBtn.classList.toggle('is-on', laserOn);
      laser.style.display = 'none';
      overlay.classList.toggle('hide-cursor', laserOn);
    };
    const togglePen = () => {
      penOn = !penOn; if (penOn && laserOn) toggleLaser();
      penBtn.classList.toggle('is-on', penOn);
      overlay.classList.toggle('pen-on', penOn);
    };
    const toggleGoto = () => {
      const open = !overlay.classList.contains('show-goto');
      overlay.classList.toggle('show-goto', open);
      if (open) {
        gotoEl.textContent = '';
        deck.slides.forEach((sl, i) => {
          gotoEl.appendChild(h('div', { class: 'pp-thumb-row' + (i === order[pos] ? ' active' : ''), onclick: (e) => { e.stopPropagation(); goToReal(i); } }, [
            h('div', { class: 'pp-thumb-num', text: String(i + 1) + (sl.hidden ? ' (прихований)' : '') }),
            scaledSlide(sl, deck, { aspect: prefs.aspect }, 220)
          ]));
        });
      }
    };

    // Перо: малювання поверх слайда
    let drawing = false;
    penCanvas.addEventListener('pointerdown', (e) => {
      if (!penOn) return;
      e.stopPropagation(); drawing = true;
      const r = penCanvas.getBoundingClientRect(); const ctx = penCanvas.getContext('2d');
      ctx.strokeStyle = '#ff2a2a'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(e.clientX - r.left, e.clientY - r.top);
      penCanvas.setPointerCapture(e.pointerId);
    });
    penCanvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const r = penCanvas.getBoundingClientRect(); const ctx = penCanvas.getContext('2d');
      ctx.lineTo(e.clientX - r.left, e.clientY - r.top); ctx.stroke();
    });
    penCanvas.addEventListener('pointerup', () => { drawing = false; });
    penCanvas.addEventListener('click', (e) => e.stopPropagation());

    overlay.addEventListener('mousemove', (e) => {
      if (laserOn) { laser.style.display = 'block'; laser.style.left = e.clientX + 'px'; laser.style.top = e.clientY + 'px'; }
      if (!laserOn && !penOn) {
        overlay.classList.remove('hide-cursor');
        global.clearTimeout(hideCursorTimer);
        hideCursorTimer = global.setTimeout(() => { if (!laserOn && !penOn) overlay.classList.add('hide-cursor'); }, 2500);
      }
    });
    overlay.addEventListener('click', (e) => {
      if (e.target.closest('a,video,iframe,.ppv-bar,.ppv-goto')) return;
      if (overlay.classList.contains('show-goto')) { overlay.classList.remove('show-goto'); return; }
      go(1);
    });
    overlay.addEventListener('contextmenu', (e) => { e.preventDefault(); go(-1); });

    const onKey = (e) => {
      const k = e.key;
      if (k === 'Escape') { e.preventDefault(); if (overlay.classList.contains('show-goto')) overlay.classList.remove('show-goto'); else close(); return; }
      if (/^[0-9]$/.test(k)) { typedNum += k; return; }
      if (k === 'Enter' && typedNum) { e.preventDefault(); const n = Number(typedNum) - 1; typedNum = ''; if (deck.slides[n]) goToReal(n); return; }
      typedNum = '';
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].indexOf(k) !== -1) { e.preventDefault(); go(1); return; }
      if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].indexOf(k) !== -1) { e.preventDefault(); go(-1); return; }
      if (k === 'Home') { e.preventDefault(); pos = 0; paint(); return; }
      if (k === 'End') { e.preventDefault(); pos = order.length - 1; paint(); return; }
      const lk = k.toLowerCase();
      if (lk === 'b' || lk === 'и' || k === '.') { blank(false); return; }
      if (lk === 'w' || lk === 'ц' || k === ',') { blank(true); return; }
      if (lk === 'l' || lk === 'д') { toggleLaser(); return; }
      if (lk === 'p' || lk === 'з') { togglePen(); return; }
      if (lk === 'e' || lk === 'у') { const ctx = penCanvas.getContext('2d'); ctx.clearRect(0, 0, penCanvas.width, penCanvas.height); return; }
      if (lk === 'n' || lk === 'т') { overlay.classList.toggle('show-notes'); return; }
      if (lk === 'g' || lk === 'п' || k === '-') { toggleGoto(); return; }
    };
    const clock = global.setInterval(() => {
      elapsed++;
      timerEl.textContent = String(Math.floor(elapsed / 60)).padStart(2, '0') + ':' + String(elapsed % 60).padStart(2, '0');
    }, 1000);
    timerEl.textContent = '00:00';
    if (Number(prefs.autoPlaySec) > 0) {
      autoTimer = global.setInterval(() => { if (!overlay.classList.contains('is-blanked') && !overlay.classList.contains('show-goto')) { if (pos >= order.length - 1) { pos = 0; paint(); } else go(1); } }, Number(prefs.autoPlaySec) * 1000);
    }
    const close = () => {
      global.clearInterval(clock);
      if (autoTimer) global.clearInterval(autoTimer);
      global.clearTimeout(hideCursorTimer);
      doc.removeEventListener('keydown', onKey, true);
      global.removeEventListener('resize', fit);
      if (doc.fullscreenElement && doc.exitFullscreen) { doc.exitFullscreen().catch(() => {}); }
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    };
    doc.addEventListener('keydown', onKey, true);
    global.addEventListener('resize', fit);
    doc.body.appendChild(overlay);
    fit();
    paint();
    if (prefs.laserPointer) toggleLaser();
    try { overlay.focus(); } catch (e) {}
    if (overlay.requestFullscreen) overlay.requestFullscreen().then(() => fit()).catch(() => {});
    doc.addEventListener('fullscreenchange', function onFs() {
      if (!doc.fullscreenElement && overlay.parentNode) { /* вихід з повного екрана через Esc у браузері */ fit(); }
      if (!overlay.parentNode) doc.removeEventListener('fullscreenchange', onFs);
    });
  }

  /* ==========================================================================
     ГОЛОВНИЙ РЕНДЕР STUDYPLANNER POWERPOINT
     ========================================================================== */
  const LAYOUT_PREVIEWS = {
    title: [[15, 30, 70, 16], [25, 54, 50, 9]],
    content: [[8, 8, 84, 13], [8, 28, 84, 60]],
    'two-col': [[8, 8, 84, 13], [8, 28, 40, 60], [52, 28, 40, 60]],
    quote: [[15, 38, 70, 24]],
    image: [[8, 8, 84, 13], [8, 28, 40, 60], [52, 28, 40, 8], [52, 40, 40, 6], [52, 50, 40, 6]],
    section: [[8, 52, 70, 16], [8, 72, 50, 8]],
    blank: []
  };

  function render(container, opts) {
    const h = SP.DOM.h;
    const toast = SP.DOM.toast;
    const OI = SP.OfficeIcons;
    const embedded = Boolean(opts && opts.embedded);
    const hostEl = h('div', { class: 'pp-365-host' });
    container.appendChild(hostEl);
    if (ui.stageZoom === 100 && !ui.zoomMigrated) { ui.stageZoom = 0; ui.zoomMigrated = true; }

    const ofIco = (name, size) => (OI ? OI.svg(name, size || 16) : h('span', { text: '•' }));
    const ofBtn = (icon, title, fn, label, cls) => h('button', {
      type: 'button', class: 'of-btn' + (label ? ' has-lbl' : '') + (cls ? ' ' + cls : ''), title: title,
      onmousedown: (e) => e.preventDefault(), onclick: fn
    }, [ofIco(icon), label ? h('span', { text: label }) : null]);
    const ofBig = (icon, label, title, fn, cls) => h('button', {
      type: 'button', class: 'of-big' + (cls ? ' ' + cls : ''), title: title,
      onmousedown: (e) => e.preventDefault(), onclick: fn
    }, [ofIco(icon, 30), h('span', { text: label })]);
    const ofTxt = (txt, title, fn, cls) => h('button', { type: 'button', class: 'of-btn of-txt-btn' + (cls ? ' ' + cls : ''), title: title, text: txt, onmousedown: (e) => e.preventDefault(), onclick: fn });
    const ofRow = (kids) => h('div', { class: 'of-row' }, kids);
    const ofRows = (kids) => h('div', { class: 'of-rows' }, kids);
    const ofStack = (kids) => h('div', { class: 'of-stack' }, kids);
    const ofSep = () => h('span', { class: 'of-vsep' });
    const ofGroup = (label, kids, cls) => h('div', { class: 'of-group' + (cls ? ' ' + cls : '') }, [h('div', { class: 'of-group-body' }, kids), h('div', { class: 'of-group-label', text: label })]);
    const toggleBtn = (icon, label, title, on, fn) => ofBtn(icon, title, fn, label, on ? 'is-on' : '');

    function closeMenus() { doc.querySelectorAll('.pp-layout-menu, .of-dropdown').forEach((m) => m.remove()); }
    function popMenu(anchor, menuEl) {
      closeMenus();
      const r = anchor.getBoundingClientRect();
      menuEl.style.left = Math.max(8, Math.min(global.innerWidth - 400, r.left + global.scrollX)) + 'px';
      menuEl.style.top = (r.bottom + global.scrollY + 4) + 'px';
      doc.body.appendChild(menuEl);
      const off = (e) => { if (!menuEl.contains(e.target) && e.target !== anchor) { closeMenus(); doc.removeEventListener('mousedown', off, true); } };
      global.setTimeout(() => doc.addEventListener('mousedown', off, true), 0);
    }

    function rerenderInPlace() {
      closeMenus();
      const savedWinScroll = global.scrollY || global.pageYOffset || 0;
      const prevThumbs = hostEl.querySelector('.pp-thumbs');
      const savedThumbScroll = prevThumbs ? prevThumbs.scrollTop : 0;
      if (hostEl.offsetHeight > 0) hostEl.style.minHeight = hostEl.offsetHeight + 'px';
      hostEl.textContent = '';

      const prefs = loadPrefs();
      const H = slideH(prefs);
      let decks = load();
      if (!decks.find((d) => d.id === ui.activeDeckId)) ui.activeDeckId = decks[0].id;
      let deck = decks.find((d) => d.id === ui.activeDeckId);
      if (!deck.slides || !deck.slides.length) deck.slides = [makeSlide({ layout: 'title', align: 'center', title: '', subtitle: '', body: '' })];
      if (ui.activeSlideIdx >= deck.slides.length) ui.activeSlideIdx = deck.slides.length - 1;
      if (ui.activeSlideIdx < 0) ui.activeSlideIdx = 0;
      const curSlide = deck.slides[ui.activeSlideIdx];
      if (!Array.isArray(curSlide.links)) curSlide.links = [];
      if (!Array.isArray(curSlide.extraBlocks)) curSlide.extraBlocks = [];
      const th = getTheme(deck.theme);

      /* ---------- Undo / Redo структури презентації ---------- */
      const pushUndo = () => {
        ui.undoStack.push(JSON.stringify({ deckId: deck.id, slides: deck.slides, theme: deck.theme }));
        if (ui.undoStack.length > 40) ui.undoStack.shift();
        ui.redoStack = [];
      };
      const restoreSnap = (snap) => {
        const s = JSON.parse(snap);
        const d = decks.find((x) => x.id === s.deckId);
        if (!d) return;
        d.slides = s.slides; d.theme = s.theme; ui.activeDeckId = d.id;
        save(decks); rerenderInPlace();
      };
      const doUndo = () => {
        const ae = doc.activeElement;
        if (ae && ae.isContentEditable && hostEl.contains(ae)) { doc.execCommand('undo'); return; }
        if (!ui.undoStack.length) { toast('Немає дій для скасування', false); return; }
        ui.redoStack.push(JSON.stringify({ deckId: deck.id, slides: deck.slides, theme: deck.theme }));
        restoreSnap(ui.undoStack.pop());
      };
      const doRedo = () => {
        const ae = doc.activeElement;
        if (ae && ae.isContentEditable && hostEl.contains(ae)) { doc.execCommand('redo'); return; }
        if (!ui.redoStack.length) { toast('Немає дій для повторення', false); return; }
        ui.undoStack.push(JSON.stringify({ deckId: deck.id, slides: deck.slides, theme: deck.theme }));
        restoreSnap(ui.redoStack.pop());
      };

      const statusSavedEl = h('span', { class: 'word-status', text: prefs.autosave ? 'Автозбереження увімкнено' : 'Ручне збереження' });
      const persist = (msg, force) => {
        deck.updatedAt = new Date().toISOString();
        if (prefs.autosave || force) {
          save(decks);
          statusSavedEl.textContent = 'Збережено о ' + new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
        } else statusSavedEl.textContent = '● Є незбережені зміни (Ctrl+S)';
        if (msg) toast(msg, false);
      };
      const commit = (msg) => { persist(msg); rerenderInPlace(); };
      const structural = (fn, msg) => { pushUndo(); fn(); commit(msg); };

      /* ---------- Файлові інпути ---------- */
      const readAsDataUrl = (f, cb) => { const r = new FileReader(); r.onload = (ev) => cb(ev.target.result); r.readAsDataURL(f); };
      const attachFileInp = h('input', { type: 'file', accept: '.pptx,.ppt,.pdf,.odp,.html,.htm,.json,.doc,.docx', style: 'display:none;' });
      attachFileInp.addEventListener('change', () => {
        const f = attachFileInp.files && attachFileInp.files[0];
        attachFileInp.value = '';
        if (!f) return;
        deck.attachments = deck.attachments || [];
        if (f.size > 3.5 * 1024 * 1024) {
          deck.attachments.unshift({ id: SP.newId('att-'), name: f.name, kind: 'meta', url: '', size: (f.size / 1024 / 1024).toFixed(2) + ' МБ' });
          commit('Файл «' + f.name + '» зареєстровано (завеликий для збереження в браузері)'); return;
        }
        readAsDataUrl(f, (url) => { deck.attachments.unshift({ id: SP.newId('att-'), name: f.name, kind: 'file', dataUrl: url, size: Math.max(1, Math.round(f.size / 1024)) + ' КБ' }); commit('Прикріплено «' + f.name + '»'); });
      });
      const openJsonInp = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none;' });
      openJsonInp.addEventListener('change', () => {
        const f = openJsonInp.files && openJsonInp.files[0];
        openJsonInp.value = '';
        if (!f) return;
        const r = new FileReader();
        r.onload = (ev) => {
          try {
            const p = JSON.parse(String(ev.target.result || '{}'));
            if (p && Array.isArray(p.slides) && p.slides.length) {
              p.id = SP.newId('prs-'); p.updatedAt = new Date().toISOString(); p.slides = p.slides.map((s) => makeSlide(s));
              decks.unshift(p); ui.activeDeckId = p.id; ui.activeSlideIdx = 0; ui.backstageOpen = false;
              save(decks); toast('Відкрито «' + p.title + '»', false); rerenderInPlace(); return;
            }
          } catch (e) {}
          toast('Це не файл презентації StudyPlanner (.json)', true);
        };
        r.readAsText(f);
      });
      const slideImgInp = h('input', { type: 'file', accept: 'image/*', style: 'display:none;' });
      slideImgInp.addEventListener('change', () => {
        const f = slideImgInp.files && slideImgInp.files[0];
        slideImgInp.value = '';
        if (!f) return;
        if (f.size > 2.5 * 1024 * 1024) { toast('Оберіть зображення до 2,5 МБ', true); return; }
        readAsDataUrl(f, (url) => structural(() => { curSlide.imageUrl = url; if (curSlide.layout === 'title' || curSlide.layout === 'blank') curSlide.layout = 'image'; }, 'Зображення вставлено'));
      });
      const slideVidInp = h('input', { type: 'file', accept: 'video/mp4,video/webm,video/ogg', style: 'display:none;' });
      slideVidInp.addEventListener('change', () => {
        const f = slideVidInp.files && slideVidInp.files[0];
        slideVidInp.value = '';
        if (!f) return;
        if (f.size > 6 * 1024 * 1024) { toast('Відео понад 6 МБ вставте посиланням YouTube', true); return; }
        readAsDataUrl(f, (url) => structural(() => { curSlide.videoUrl = url; if (curSlide.layout === 'title') curSlide.layout = 'image'; }, 'Відео вставлено'));
      });

      /* ---------- Дії зі слайдами ---------- */
      const newSlideObj = (layout) => makeSlide({
        layout: layout || 'content', align: (layout === 'title' || layout === 'quote') ? 'center' : 'left',
        title: '', subtitle: '', body: '', font: curSlide.font || 'Inter'
      });
      const addSlide = (layout) => structural(() => { deck.slides.splice(ui.activeSlideIdx + 1, 0, newSlideObj(layout)); ui.activeSlideIdx++; }, null);
      const duplicateSlide = (i) => structural(() => { const c = JSON.parse(JSON.stringify(deck.slides[i])); c.id = SP.newId('sl-'); deck.slides.splice(i + 1, 0, c); ui.activeSlideIdx = i + 1; }, 'Слайд продубльовано');
      const deleteSlide = (i) => {
        if (deck.slides.length <= 1) { structural(() => { deck.slides[0] = newSlideObj('title'); ui.activeSlideIdx = 0; }, 'Слайд очищено'); return; }
        structural(() => { deck.slides.splice(i, 1); ui.activeSlideIdx = Math.max(0, Math.min(i, deck.slides.length - 1)); }, 'Слайд видалено');
      };
      const toggleHidden = (i) => structural(() => { deck.slides[i].hidden = !deck.slides[i].hidden; }, deck.slides[i].hidden ? 'Слайд знову показується' : 'Слайд приховано в показі');
      const moveSlide = (from, to) => {
        if (from === to || to < 0 || to > deck.slides.length) return;
        structural(() => {
          const [s] = deck.slides.splice(from, 1);
          const dest = to > from ? to - 1 : to;
          deck.slides.splice(dest, 0, s);
          ui.activeSlideIdx = dest;
        }, null);
      };
      const resetSlide = () => structural(() => { curSlide.fontSize = 100; curSlide.font = 'Inter'; curSlide.customBg = ''; curSlide.align = (curSlide.layout === 'title' || curSlide.layout === 'quote') ? 'center' : 'left'; }, 'Форматування слайда скинуто');
      const setLayout = (lay) => structural(() => { curSlide.layout = lay; if (lay === 'title' || lay === 'quote') curSlide.align = 'center'; }, null);

      const buildLayoutMenu = (onPick, activeId) => h('div', { class: 'pp-layout-menu', role: 'menu' }, LAYOUTS.map((l) =>
        h('button', { type: 'button', class: 'pp-layout-opt' + (activeId === l.id ? ' active' : ''), onclick: () => { closeMenus(); onPick(l.id); } }, [
          h('div', { class: 'pp-layout-prev' }, (LAYOUT_PREVIEWS[l.id] || []).map((r) => h('i', { style: 'left:' + r[0] + '%;top:' + r[1] + '%;width:' + r[2] + '%;height:' + r[3] + '%;' }))),
          h('span', { text: l.name })
        ])
      ));

      /* ---------- Форматування тексту на слайді ---------- */
      const activeEditable = () => {
        const ae = doc.activeElement;
        return (ae && ae.isContentEditable && hostEl.contains(ae)) ? ae : null;
      };
      const execText = (cmd, val, needRich) => {
        const el = activeEditable();
        if (!el) { toast('Спершу клацніть у текстове поле на слайді', false); return; }
        if (needRich && !/body|col2/.test(el.getAttribute('data-field') || '')) { toast('Списки доступні в полі основного тексту', false); return; }
        try { doc.execCommand('styleWithCSS', false, true); } catch (e) {}
        doc.execCommand(cmd, false, val === undefined ? null : val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      const formatBtns = {};

      /* ---------- 1. Заголовок вікна ---------- */
      const titleInp = h('input', { type: 'text', class: 'word-365-title-inp', value: deck.title, placeholder: 'Назва презентації', title: 'Перейменувати презентацію' });
      titleInp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') titleInp.blur(); });
      titleInp.addEventListener('change', () => { deck.title = titleInp.value.trim() || 'Презентація'; persist('Назву оновлено', true); });
      const autoCb = h('input', { type: 'checkbox', checked: Boolean(prefs.autosave) });
      autoCb.addEventListener('change', () => { prefs.autosave = autoCb.checked; savePrefs(prefs); if (prefs.autosave) persist(); statusSavedEl.textContent = prefs.autosave ? 'Автозбереження увімкнено' : 'Ручне збереження'; });
      const qat = (icon, title, fn) => h('button', { type: 'button', class: 'of-qat-btn', title: title, onmousedown: (e) => e.preventDefault(), onclick: fn }, [ofIco(icon, 16)]);
      const downloadPptx = () => {
        if (!SP.PptxExport) { toast('Модуль експорту .pptx не завантажено', true); return; }
        toast('Створюю файл PowerPoint…', false);
        SP.PptxExport.download(deck, prefs)
          .then(() => toast('Файл PowerPoint (.pptx) завантажено', false))
          .catch((e) => toast('Не вдалося створити .pptx: ' + (e && e.message ? e.message : e), true));
      };
      const titleBar = h('div', { class: 'word-365-titlebar of-titlebar' }, [
        h('div', { class: 'of-tb-left' }, [
          h('span', { class: 'of-app-badge is-app', title: 'StudyPlanner PowerPoint' }, [SP.AppIcons ? SP.AppIcons.el('ppt', 28) : ofIco('ppt', 22)]),
          h('label', { class: 'of-autosave', title: 'Автозбереження' }, [h('span', { text: 'Автозбереження' }), autoCb, h('span', { class: 'of-switch' })]),
          qat('save', 'Зберегти (Ctrl+S)', () => persist('Презентацію збережено', true)),
          qat('undo', 'Скасувати (Ctrl+Z)', doUndo),
          qat('redo', 'Повторити (Ctrl+Y)', doRedo),
          qat('playStart', 'З початку (F5)', () => openSlideshowViewer(deck, 0))
        ]),
        h('div', { class: 'of-tb-center' }, [titleInp]),
        h('div', { class: 'of-tb-right' }, [
          h('button', { type: 'button', class: 'of-tb-action', title: 'Показ слайдів із поточного (Shift+F5)', onclick: () => openSlideshowViewer(deck, ui.activeSlideIdx) }, [ofIco('play', 15), h('span', { text: 'Показ' })]),
          h('button', { type: 'button', class: 'of-tb-action', title: 'Завантажити як PowerPoint (.pptx)', onclick: downloadPptx }, [ofIco('download', 15), h('span', { text: '.pptx' })]),
          h('button', { type: 'button', class: 'of-share-btn', title: 'Надіслати презентацію поштою', onclick: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openGmailQuickModal('', 'Презентація: ' + deck.title, 'Презентація «' + deck.title + '» (' + deck.slides.length + ' слайдів).'); } }, [ofIco('share', 15), h('span', { text: 'Спільний доступ' })])
        ])
      ]);

      /* ---------- 2. Backstage «Файл» ---------- */
      const createFromTpl = (tpl) => {
        const nd = {
          id: SP.newId('prs-'), title: tpl.id === 'blank' ? ('Презентація ' + (decks.length + 1)) : tpl.title, course: 'Комп’ютерні науки (F3)',
          author: 'Солонинко Н. М. • Каб. № 55', theme: tpl.theme || 'minimal', pinned: false,
          updatedAt: new Date().toISOString(), attachments: [],
          slides: tpl.slides.map((s) => makeSlide(s))
        };
        decks.unshift(nd); ui.activeDeckId = nd.id; ui.activeSlideIdx = 0; ui.backstageOpen = false; ui.undoStack = []; ui.redoStack = [];
        save(decks); toast('Створено «' + nd.title + '»', false); rerenderInPlace();
      };
      const exportToWord = () => {
        if (!SP.WordProcessor || !SP.WordProcessor.createDocument) return;
        const html = '<h1 style="text-align:center">' + esc(deck.title) + '</h1>' +
          deck.slides.map((sl, i) => '<h3>Слайд ' + (i + 1) + '. ' + esc(sl.title) + '</h3>' + (sl.subtitle ? '<p><i>' + esc(sl.subtitle) + '</i></p>' : '') +
            '<p>' + esc(sl.body).replace(/\n/g, '<br>') + '</p>' + (sl.col2 ? '<p>' + esc(sl.col2).replace(/\n/g, '<br>') + '</p>' : '') +
            (sl.notes ? '<p style="color:#555"><b>Нотатки:</b> ' + esc(sl.notes) + '</p>' : '')).join('');
        SP.WordProcessor.createDocument('Конспект — ' + deck.title, html, true);
        toast('Конспект відкрито у StudyPlanner Word', false);
      };
      const exportHtml = () => { SP.DOM.downloadFile(buildStandaloneHtml(deck), safeName(deck.title) + '.html', 'text/html;charset=utf-8'); toast('HTML-показ завантажено', false); };
      const exportJson = () => { SP.DOM.downloadFile(JSON.stringify(deck, null, 2), safeName(deck.title) + '.json', 'application/json'); toast('Проєкт .json збережено', false); };

      const bsTab = ui.backstageTab;
      const deckCard = (d) => h('div', { class: 'word-doc-item' + (d.id === deck.id ? ' active' : ''), onclick: () => { ui.activeDeckId = d.id; ui.activeSlideIdx = 0; ui.backstageOpen = false; ui.undoStack = []; ui.redoStack = []; rerenderInPlace(); } }, [
        h('div', { style: 'width:96px;flex-shrink:0;' }, [scaledSlide(d.slides[0] || makeSlide(), d, { aspect: prefs.aspect }, 96)]),
        h('div', { style: 'flex:1;min-width:0;padding-left:10px;' }, [
          h('div', { class: 'word-doc-name', text: d.title }),
          h('div', { style: 'font-size:12px;color:#605e5c;', text: d.slides.length + ' слайд(ів) • змінено ' + new Date(d.updatedAt).toLocaleString('uk-UA') })
        ]),
        decks.length > 1 ? h('button', {
          type: 'button', class: 'of-btn', title: 'Видалити презентацію',
          onclick: (e) => {
            e.stopPropagation();
            openDialog({ title: 'Видалити презентацію?', text: '«' + d.title + '» буде остаточно видалено.', okLabel: 'Видалити', danger: true, accent: '#c43e1c' }, () => {
              decks = decks.filter((x) => x.id !== d.id); if (ui.activeDeckId === d.id) { ui.activeDeckId = decks[0].id; ui.activeSlideIdx = 0; }
              save(decks); rerenderInPlace(); toast('Презентацію видалено', false);
            });
          }
        }, [ofIco('trash')]) : null
      ]);
      const backstageView = ui.backstageOpen ? h('div', { class: 'word-backstage' }, [
        h('aside', { class: 'word-backstage-nav' }, [
          h('button', { type: 'button', class: 'word-bs-back', text: '← Назад', onclick: () => { ui.backstageOpen = false; rerenderInPlace(); } }),
          ...[['home', 'Основне'], ['new', 'Створити'], ['open', 'Відкрити'], ['info', 'Відомості'], ['export', 'Експорт'], ['print', 'Друк']].map((it) =>
            h('button', { type: 'button', class: 'word-bs-btn' + (bsTab === it[0] ? ' active' : ''), text: it[1], onclick: () => { ui.backstageTab = it[0]; rerenderInPlace(); } })
          )
        ]),
        h('div', { class: 'word-backstage-content' }, (function () {
          if (bsTab === 'export') {
            return [
              h('h2', { text: 'Експорт' }),
              h('div', { class: 'word-bs-tpl-grid' }, [
                [ 'ppt', 'PowerPoint (.pptx)', 'Відкривається в Microsoft PowerPoint, Google Slides, LibreOffice Impress', downloadPptx ],
                [ 'web', 'HTML-показ (.html)', 'Автономний файл: відкрийте в браузері й показуйте', exportHtml ],
                [ 'print', 'PDF / друк роздаткових', 'Мініатюри слайдів із нотатками та рядками для записів', () => printHandouts(deck) ],
                [ 'word', 'Конспект у Word', 'Текст слайдів і нотатки — у StudyPlanner Word', exportToWord ],
                [ 'download', 'Проєкт StudyPlanner (.json)', 'Повна копія для резервування й перенесення', exportJson ]
              ].map((x) => h('button', { type: 'button', class: 'word-bs-tpl-card', style: 'text-align:left;align-items:flex-start;padding:14px;', onclick: x[3] }, [
                ofIco(x[0], 28), h('strong', { style: 'margin-top:8px;', text: x[1] }), h('span', { style: 'font-size:12px;color:#605e5c;font-weight:400;', text: x[2] })
              ])))
            ];
          }
          if (bsTab === 'print') {
            return [h('h2', { text: 'Друк' }), h('p', { text: 'Роздаткові матеріали: мініатюри слайдів, нотатки доповідача та рядки для записів. У вікні друку оберіть «Зберегти як PDF», щоб отримати файл.' }),
              h('button', { type: 'button', class: 'btn btn-primary', style: 'background:#c43e1c;border-color:#c43e1c;', text: 'Друк…', onclick: () => printHandouts(deck) })];
          }
          if (bsTab === 'info') {
            const words = deck.slides.reduce((n, s) => n + ((s.title || '') + ' ' + (s.subtitle || '') + ' ' + (s.body || '') + ' ' + (s.col2 || '')).trim().split(/\s+/).filter(Boolean).length, 0);
            const authorInp = h('input', { type: 'text', value: deck.author || '', class: 'word-opt-input' });
            authorInp.addEventListener('change', () => { deck.author = authorInp.value.trim(); persist('Автора оновлено', true); });
            return [
              h('h2', { text: 'Відомості' }),
              h('div', { class: 'word-about-card' }, [
                h('div', { class: 'word-about-kv' }, [h('span', { class: 'word-about-k', text: 'Назва' }), h('strong', { class: 'word-about-v', text: deck.title })]),
                h('div', { class: 'word-about-kv' }, [h('span', { class: 'word-about-k', text: 'Слайдів' }), h('strong', { class: 'word-about-v', text: deck.slides.length + ' (прихованих: ' + deck.slides.filter((s) => s.hidden).length + ')' })]),
                h('div', { class: 'word-about-kv' }, [h('span', { class: 'word-about-k', text: 'Слів' }), h('strong', { class: 'word-about-v', text: String(words) })]),
                h('div', { class: 'word-about-kv' }, [h('span', { class: 'word-about-k', text: 'Тема / формат' }), h('strong', { class: 'word-about-v', text: th.name + ' • ' + prefs.aspect })]),
                h('div', { class: 'word-about-kv' }, [h('span', { class: 'word-about-k', text: 'Змінено' }), h('strong', { class: 'word-about-v', text: new Date(deck.updatedAt).toLocaleString('uk-UA') })]),
                h('label', { class: 'word-about-kv', style: 'align-items:center;' }, [h('span', { class: 'word-about-k', text: 'Автор (у колонтитулі)' }), authorInp])
              ])
            ];
          }
          if (bsTab === 'open') {
            return [h('h2', { text: 'Відкрити' }),
              h('div', { style: 'display:flex;gap:8px;margin-bottom:14px;' }, [
                h('button', { type: 'button', class: 'btn', text: 'Огляд… (.json StudyPlanner)', onclick: () => openJsonInp.click() }), openJsonInp
              ]),
              h('div', { class: 'word-doc-list' }, decks.map(deckCard))];
          }
          const tplGrid = h('div', { class: 'word-bs-tpl-grid' }, DECK_TEMPLATES.map((t) => {
            const d0 = { theme: t.theme, author: '', slides: t.slides };
            return h('button', { type: 'button', class: 'word-bs-tpl-card', style: 'padding:8px;', onclick: () => createFromTpl(t) }, [
              scaledSlide(makeSlide(t.slides[0]), d0, { aspect: prefs.aspect }, 150),
              h('strong', { style: 'margin-top:6px;font-size:12.5px;', text: t.title })
            ]);
          }));
          if (bsTab === 'new') return [h('h2', { text: 'Створити' }), tplGrid];
          return [h('h2', { text: 'Доброго дня' }), h('h3', { style: 'margin:4px 0 10px;font-weight:600;', text: 'Створити' }), tplGrid,
            h('h3', { style: 'margin:22px 0 8px;font-weight:600;', text: 'Останні' }), h('div', { class: 'word-doc-list' }, decks.map(deckCard))];
        })())
      ]) : null;

      /* ---------- 3. Стрічка ---------- */
      const fontSel = h('select', { class: 'word-tb-select of-font-sel', title: 'Шрифт слайда (або виділеного тексту)' }, Object.keys(FONT_STACKS).map((f) => h('option', { value: f, text: f, selected: (curSlide.font || 'Inter') === f, style: 'font-family:' + fontStack(f) })));
      fontSel.addEventListener('change', () => {
        const el = activeEditable(); const sel = global.getSelection();
        if (el && sel && !sel.isCollapsed) { execText('fontName', fontSel.value); return; }
        structural(() => { curSlide.font = fontSel.value; }, null);
      });
      const scaleSel = h('select', { class: 'word-tb-select of-mini-sel', title: 'Масштаб тексту на слайді' }, [70, 80, 90, 100, 115, 130, 150].map((v) => h('option', { value: String(v), text: v + '%', selected: (Number(curSlide.fontSize) || 100) === v })));
      scaleSel.addEventListener('change', () => structural(() => { curSlide.fontSize = Number(scaleSel.value); }, null));
      const stepScale = (d) => structural(() => { curSlide.fontSize = Math.max(50, Math.min(200, (Number(curSlide.fontSize) || 100) + d)); }, null);
      const colorInp = h('input', { type: 'color', value: '#c00000', title: 'Колір шрифту' });
      const colorBar = h('span', { class: 'of-color-bar', style: 'background:#c00000' });
      colorInp.addEventListener('input', () => { colorBar.style.background = colorInp.value; execText('foreColor', colorInp.value); });
      ['bold', 'italic', 'underline', 'strikeThrough', 'insertUnorderedList', 'insertOrderedList'].forEach((c) => { formatBtns[c] = null; });
      formatBtns.bold = ofTxt('Ж', 'Жирний (Ctrl+B)', () => execText('bold'), 'is-bold');
      formatBtns.italic = ofTxt('К', 'Курсив (Ctrl+I)', () => execText('italic'), 'is-italic');
      formatBtns.underline = ofTxt('П', 'Підкреслений (Ctrl+U)', () => execText('underline'), 'is-under');
      formatBtns.strikeThrough = ofBtn('strike', 'Закреслений', () => execText('strikeThrough'));
      formatBtns.insertUnorderedList = ofBtn('bullets', 'Маркери', () => execText('insertUnorderedList', undefined, true));
      formatBtns.insertOrderedList = ofBtn('numbering', 'Нумерація', () => execText('insertOrderedList', undefined, true));
      const alignBtn = (al, icon, title) => ofBtn(icon, title, () => structural(() => { curSlide.align = al; }, null), null, (curSlide.align || 'left') === al ? 'is-on' : '');

      const newSlideSplit = h('div', { class: 'of-split', style: 'flex-direction:column;' }, [
        ofBig('newSlide', 'Створити слайд', 'Створити слайд (Ctrl+M)', () => addSlide(curSlide.layout === 'title' ? 'content' : curSlide.layout)),
        h('button', {
          type: 'button', class: 'of-btn', style: 'height:16px;justify-content:center;', title: 'Обрати макет нового слайда',
          onmousedown: (e) => e.preventDefault(),
          onclick: (e) => popMenu(e.currentTarget, buildLayoutMenu((lay) => addSlide(lay), null))
        }, [ofIco('chevronDown', 10)])
      ]);
      const layoutBtn = ofBtn('layout', 'Змінити макет поточного слайда', (e) => popMenu(e.currentTarget, buildLayoutMenu(setLayout, curSlide.layout)), 'Макет ▾');

      const paneHome = h('div', { class: 'word-ribbon-pane of-ribbon' }, [
        ofGroup('Буфер обміну', [
          ofBig('paste', 'Вставити', 'Вставити текст із буфера обміну', () => {
            const el = activeEditable();
            if (!el) { toast('Клацніть у текстове поле, а тоді натисніть Ctrl+V', false); return; }
            if (global.navigator.clipboard && global.navigator.clipboard.readText) global.navigator.clipboard.readText().then((t) => { if (t) execText('insertText', t); }).catch(() => toast('Натисніть Ctrl+V', false));
          }),
          ofStack([ofBtn('cut', 'Вирізати', () => execText('cut'), 'Вирізати'), ofBtn('copy', 'Копіювати', () => execText('copy'), 'Копіювати'), ofBtn('duplicate', 'Дублювати слайд (Ctrl+D)', () => duplicateSlide(ui.activeSlideIdx), 'Дублювати')])
        ]),
        ofGroup('Слайди', [
          newSlideSplit,
          ofStack([layoutBtn, ofBtn('reset', 'Скинути форматування слайда', resetSlide, 'Скинути'), ofBtn('trash', 'Видалити слайд (Delete)', () => deleteSlide(ui.activeSlideIdx), 'Видалити')])
        ]),
        ofGroup('Шрифт', [ofRows([
          ofRow([fontSel, scaleSel, ofBtn('grow', 'Збільшити текст слайда', () => stepScale(10)), ofBtn('shrink', 'Зменшити текст слайда', () => stepScale(-10)), ofBtn('clearFormat', 'Очистити форматування виділеного', () => execText('removeFormat'))]),
          ofRow([formatBtns.bold, formatBtns.italic, formatBtns.underline, formatBtns.strikeThrough, ofSep(),
            h('span', { class: 'of-split' }, [
              h('button', { type: 'button', class: 'of-btn of-color-btn', title: 'Колір шрифту', onmousedown: (e) => e.preventDefault(), onclick: () => execText('foreColor', colorInp.value) }, [ofIco('fontColor'), colorBar]),
              h('label', { class: 'of-split-arrow', title: 'Інші кольори' }, [ofIco('chevronDown', 10), colorInp])
            ])])
        ])]),
        ofGroup('Абзац', [ofRows([
          ofRow([formatBtns.insertUnorderedList, formatBtns.insertOrderedList]),
          ofRow([alignBtn('left', 'alignLeft', 'Вирівняти ліворуч'), alignBtn('center', 'alignCenter', 'По центру'), alignBtn('right', 'alignRight', 'Вирівняти праворуч')])
        ])]),
        ofGroup('Малювання', [
          ofStack([
            ofBtn('textbox', 'Додати текстовий блок (фігуру)', () => structural(() => { curSlide.extraBlocks.push('Текст фігури'); }, null), 'Фігура з текстом'),
            ofBtn('picture', 'Вставити зображення', () => slideImgInp.click(), 'Зображення'),
            ofBtn('palette', 'Формат фону слайда', () => { ui.ribbonTab = 'design'; rerenderInPlace(); }, 'Формат фону')
          ])
        ]),
        ofGroup('Показ', [ofBig('playStart', 'З початку', 'Показ із першого слайда (F5)', () => openSlideshowViewer(deck, 0)), ofBig('play', 'З поточного', 'Показ із поточного слайда (Shift+F5)', () => openSlideshowViewer(deck, ui.activeSlideIdx))])
      ]);

      /* Вставлення */
      const insertTable = () => openDialog({ title: 'Вставити таблицю', accent: '#c43e1c', fields: [
        { name: 'cols', label: 'Кількість стовпців', type: 'number', value: 3, min: 1, max: 8 },
        { name: 'rows', label: 'Кількість рядків (без заголовка)', type: 'number', value: 3, min: 1, max: 12 }
      ], okLabel: 'Вставити' }, (v) => {
        const c = Math.max(1, Math.min(8, Number(v.cols) || 3)); const r = Math.max(1, Math.min(12, Number(v.rows) || 3));
        structural(() => { curSlide.tableData = { headers: Array.from({ length: c }, (_, i) => 'Стовпець ' + (i + 1)), rows: Array.from({ length: r }, () => Array.from({ length: c }, () => '')) }; }, 'Таблицю вставлено — клацніть у клітинку, щоб писати');
      });
      const insertChart = () => openDialog({ title: 'Вставити діаграму', accent: '#c43e1c', text: 'Стовпчикова діаграма. Кожен рядок — «Назва: число».', fields: [
        { name: 'raw', label: 'Дані', kind: 'textarea', value: (curSlide.chartData || [{ label: 'КМ', value: 92 }, { label: 'ОС', value: 88 }, { label: 'ТСПП', value: 96 }, { label: 'ІНФ', value: 90 }]).map((d) => d.label + ': ' + d.value).join('\n') }
      ], okLabel: 'Вставити' }, (v) => {
        const pts = String(v.raw || '').split(/[\n,;]+/).map((p) => { const kv = p.split(':'); return { label: (kv[0] || '').trim(), value: Number(String(kv[1] || '').replace(',', '.')) }; }).filter((p) => p.label && isFinite(p.value));
        if (!pts.length) { toast('Не знайдено даних у форматі «Назва: число»', true); return; }
        structural(() => { curSlide.chartData = pts.slice(0, 12); }, 'Діаграму вставлено');
      });
      const insertImageUrl = () => openDialog({ title: 'Зображення з Інтернету', accent: '#c43e1c', fields: [{ name: 'u', label: 'Адреса зображення (https://…)', value: 'https://' }], okLabel: 'Вставити' }, (v) => {
        const u = String(v.u || '').trim(); if (!/^https?:\/\/.+/i.test(u)) { toast('Введіть повну адресу, що починається з https://', true); return; }
        structural(() => { curSlide.imageUrl = u; if (curSlide.layout === 'title' || curSlide.layout === 'blank') curSlide.layout = 'image'; }, 'Зображення вставлено');
      });
      const insertYoutube = () => openDialog({ title: 'Відео з YouTube', accent: '#c43e1c', fields: [{ name: 'u', label: 'Посилання на відео', value: '', placeholder: 'https://www.youtube.com/watch?v=…' }], okLabel: 'Вставити' }, (v) => {
        const u = String(v.u || '').trim(); if (!toYouTubeEmbed(u) && !/^https?:\/\/.+\.(mp4|webm|ogg)(\?.*)?$/i.test(u)) { toast('Потрібне посилання YouTube або пряме посилання на .mp4/.webm', true); return; }
        structural(() => { curSlide.videoUrl = u; if (curSlide.layout === 'title') curSlide.layout = 'image'; }, 'Відео вставлено');
      });
      const insertLink = () => openDialog({ title: 'Вставити посилання', accent: '#c43e1c', fields: [
        { name: 'label', label: 'Текст кнопки', value: 'Детальніше' }, { name: 'url', label: 'Адреса', value: 'https://' }
      ], okLabel: 'Вставити' }, (v) => {
        const u = String(v.url || '').trim(); if (!/^(https?:|mailto:)/i.test(u) || u === 'https://') { toast('Введіть адресу https://…', true); return; }
        structural(() => { curSlide.links.push({ label: String(v.label || u).trim() || u, url: u }); }, 'Посилання додано');
      });
      const paneInsert = h('div', { class: 'word-ribbon-pane of-ribbon' }, [
        ofGroup('Слайди', [ofBig('newSlide', 'Створити слайд', 'Створити слайд (Ctrl+M)', () => addSlide('content'))]),
        ofGroup('Таблиці', [ofBig('table', 'Таблиця', 'Вставити таблицю', insertTable)]),
        ofGroup('Зображення', [ofBig('picture', 'Зображення', 'Зображення з цього пристрою (до 2,5 МБ)', () => slideImgInp.click()), ofStack([ofBtn('web', 'Зображення за посиланням', insertImageUrl, 'З Інтернету')])]),
        ofGroup('Ілюстрації', [ofStack([
          ofBtn('shapes', 'Фігура з текстом', () => structural(() => { curSlide.extraBlocks.push('Текст фігури'); }, null), 'Фігури'),
          ofBtn('smartart', 'Схема процесу', () => structural(() => { curSlide.extraBlocks.push('Крок 1  →  Крок 2  →  Результат'); }, null), 'SmartArt-схема'),
          ofBtn('chart', 'Стовпчикова діаграма', insertChart, 'Діаграма')
        ])]),
        ofGroup('Посилання', [ofBig('link', 'Посилання', 'Вставити кнопку-посилання', insertLink)]),
        ofGroup('Мультимедіа', [ofStack([
          ofBtn('video', 'Відео з цього пристрою (до 6 МБ)', () => slideVidInp.click(), 'Відео'),
          ofBtn('youtube', 'Відео з YouTube', insertYoutube, 'YouTube'),
          ofBtn('attach', 'Прикріпити файл до презентації', () => attachFileInp.click(), 'Прикріпити файл')
        ])]),
        ofGroup('Прибрати зі слайда', [ofStack([
          curSlide.imageUrl ? ofBtn('picture', 'Прибрати зображення', () => structural(() => { curSlide.imageUrl = ''; }, null), 'Зображення') : null,
          curSlide.videoUrl ? ofBtn('video', 'Прибрати відео', () => structural(() => { curSlide.videoUrl = ''; }, null), 'Відео') : null,
          curSlide.tableData ? ofBtn('table', 'Прибрати таблицю', () => structural(() => { curSlide.tableData = null; }, null), 'Таблицю') : null,
          curSlide.chartData ? ofBtn('chart', 'Прибрати діаграму', () => structural(() => { curSlide.chartData = null; }, null), 'Діаграму') : null,
          !(curSlide.imageUrl || curSlide.videoUrl || curSlide.tableData || curSlide.chartData) ? h('span', { style: 'font-size:12px;color:#8a8886;padding:4px;', text: 'Немає об’єктів' }) : null
        ])]),
        slideImgInp, slideVidInp, attachFileInp
      ]);

      /* Конструктор */
      const bgInp = h('input', { type: 'color', value: /^#/.test(curSlide.customBg || '') ? curSlide.customBg : '#1e293b', title: 'Колір фону слайда' });
      bgInp.addEventListener('input', () => { const st = hostEl.querySelector('.pp-stage-scale .pp-slide'); if (st) st.style.background = bgInp.value; });
      bgInp.addEventListener('change', () => structural(() => { curSlide.customBg = bgInp.value; }, 'Фон слайда змінено'));
      const paneDesign = h('div', { class: 'word-ribbon-pane of-ribbon' }, [
        ofGroup('Теми', [h('div', { class: 'pp-theme-gallery' }, (function () {
          const tile = (t) => h('button', {
            type: 'button', class: 'pp-theme-tile' + (deck.theme === t.id ? ' active' : ''), title: t.name, style: 'background:' + t.bg + ';color:' + t.text + ';',
            onclick: () => { closeMenus(); structural(() => { deck.theme = t.id; }, 'Тема «' + t.name + '»'); }
          }, [h('b', { text: 'Аа' }), h('span', { style: 'color:' + t.accent, text: '■' })]);
          const cur = THEMES.find((t) => t.id === deck.theme);
          const first = [cur].concat(THEMES.filter((t) => t !== cur)).filter(Boolean).slice(0, 12);
          return first.map(tile).concat([h('button', {
            type: 'button', class: 'pp-theme-more', title: 'Усі теми (' + THEMES.length + ')', onmousedown: (e) => e.preventDefault(),
            onclick: (e) => popMenu(e.currentTarget, h('div', { class: 'of-dropdown pp-theme-menu' }, THEME_GROUPS.map((g) => h('div', {}, [
              h('div', { class: 'pp-theme-menu-h', text: g[1] }),
              h('div', { class: 'pp-theme-menu-grid' }, THEMES.filter((t) => themeGroupOf(t) === g[0]).map((t) => h('button', {
                type: 'button', class: 'pp-theme-big' + (deck.theme === t.id ? ' active' : ''), title: t.name,
                onclick: () => { closeMenus(); structural(() => { deck.theme = t.id; }, 'Тема «' + t.name + '»'); }
              }, [h('span', { class: 'pp-theme-prev', style: 'background:' + t.bg + ';color:' + t.text + ';' }, [h('b', { text: 'Заголовок' }), h('i', { style: 'background:' + t.accent })]), h('span', { text: t.name })])))
            ]))))
          }, [ofIco('chevronDown', 12), h('span', { text: 'Ще ' + THEMES.length })])]);
        })())]),
        ofGroup('Налаштувати', [
          ofBig('orientation', prefs.aspect === '16:9' ? 'Розмір: 16:9' : 'Розмір: 4:3', 'Перемкнути розмір слайдів 16:9 / 4:3', () => { prefs.aspect = prefs.aspect === '16:9' ? '4:3' : '16:9'; savePrefs(prefs); rerenderInPlace(); }),
          ofStack([
            h('label', { class: 'of-btn has-lbl', title: 'Формат фону поточного слайда' }, [ofIco('fill'), h('span', { text: 'Колір фону' }), bgInp]),
            ofBtn('reset', 'Скинути фон до теми', () => structural(() => { curSlide.customBg = ''; }, null), 'Фон теми'),
            ofBtn('duplicate', 'Застосувати фон поточного слайда до всіх', () => structural(() => { deck.slides.forEach((s) => { s.customBg = curSlide.customBg; }); }, 'Фон застосовано до всіх слайдів'), 'Фон для всіх')
          ])
        ])
      ]);
      bgInp.style.cssText = 'width:26px;height:22px;padding:0;border:1px solid #c8c6c4;border-radius:3px;margin-left:auto;';

      /* Переходи */
      const TRANS = [['none', 'Немає', 'close'], ['fade', 'Згасання', 'transition'], ['slide', 'Зсув', 'transition'], ['zoom', 'Масштаб', 'find'], ['wipe', 'Витирання', 'transition'], ['flip', 'Поворот', 'reset']];
      const durSel = h('select', { class: 'word-tb-select of-mini-sel', title: 'Тривалість' }, [['0.25s', '0,25 с'], ['0.4s', '0,40 с'], ['0.6s', '0,60 с'], ['0.9s', '0,90 с'], ['1.2s', '1,20 с']].map((d) => h('option', { value: d[0], text: d[1], selected: prefs.transitionDur === d[0] })));
      durSel.addEventListener('change', () => { prefs.transitionDur = durSel.value; savePrefs(prefs); });
      const autoSel = h('select', { class: 'word-tb-select of-mini-sel', title: 'Автоматична зміна слайдів' }, [[0, 'Клацанням'], [5, 'Через 5 с'], [10, 'Через 10 с'], [20, 'Через 20 с'], [30, 'Через 30 с']].map((a) => h('option', { value: String(a[0]), text: a[1], selected: Number(prefs.autoPlaySec) === a[0] })));
      autoSel.addEventListener('change', () => { prefs.autoPlaySec = Number(autoSel.value); savePrefs(prefs); });
      let previewTimer = null;
      const previewOnStage = (kind, cls) => {
        const sc = hostEl.querySelector('.pp-stage-scale');
        if (!sc || !cls) return;
        global.clearTimeout(previewTimer);
        sc.classList.remove('ppv-scale', 'tr-fade', 'tr-push', 'tr-zoom', 'tr-wipe', 'tr-flip', 'an-rise', 'an-fade', 'an-zoom', 'an-pulse');
        void sc.offsetWidth;
        sc.style.setProperty('--ppv-dur', prefs.transitionDur || '0.4s');
        sc.querySelectorAll('.pp-anim').forEach((n, i) => { n.style.animationDelay = (i * 0.12) + 's'; });
        sc.classList.add('ppv-scale', cls);
        previewTimer = global.setTimeout(() => { sc.classList.remove('ppv-scale', cls); }, 2400);
      };
      const paneTransitions = h('div', { class: 'word-ribbon-pane of-ribbon' }, [
        ofGroup('Попередній перегляд', [ofBig('play', 'Перегляд', 'Переглянути перехід', () => previewOnStage('tr', prefs.transition && prefs.transition !== 'none' ? 'tr-' + (prefs.transition === 'slide' ? 'push' : prefs.transition) : null))]),
        ofGroup('Перехід до цього слайда', TRANS.map((t) => ofBig(t[2], t[1], 'Перехід «' + t[1] + '» (для всіх слайдів)', () => { prefs.transition = t[0]; savePrefs(prefs); rerenderInPlace(); previewOnStage('tr', t[0] === 'none' ? null : 'tr-' + (t[0] === 'slide' ? 'push' : t[0])); }, prefs.transition === t[0] ? 'is-on' : ''))),
        ofGroup('Часові параметри', [ofRows([
          ofRow([h('span', { style: 'font-size:12px;width:96px;', text: 'Тривалість:' }), durSel]),
          ofRow([h('span', { style: 'font-size:12px;width:96px;', text: 'Зміна слайда:' }), autoSel])
        ])])
      ]);

      /* Анімація */
      const ANIMS = [['none', 'Немає', 'close'], ['rise', 'Виліт', 'animation'], ['fade', 'Поява', 'animation'], ['zoom', 'Масштаб', 'find'], ['pulse', 'Пульсація', 'animation']];
      const paneAnimations = h('div', { class: 'word-ribbon-pane of-ribbon' }, [
        ofGroup('Попередній перегляд', [ofBig('play', 'Перегляд', 'Переглянути анімацію', () => previewOnStage('an', prefs.animation && prefs.animation !== 'none' ? 'an-' + prefs.animation : null))]),
        ofGroup('Анімація об’єктів (по черзі)', ANIMS.map((a) => ofBig(a[2], a[1], 'Анімація «' + a[1] + '»', () => { prefs.animation = a[0]; savePrefs(prefs); rerenderInPlace(); previewOnStage('an', a[0] === 'none' ? null : 'an-' + a[0]); }, prefs.animation === a[0] ? 'is-on' : '')))
      ]);

      /* Показ слайдів */
      const prefToggle = (key, icon, label, title) => toggleBtn(icon, label, title, Boolean(prefs[key]), () => { prefs[key] = !prefs[key]; savePrefs(prefs); rerenderInPlace(); });
      const paneSlideshow = h('div', { class: 'word-ribbon-pane of-ribbon' }, [
        ofGroup('Почати показ', [
          ofBig('playStart', 'З початку', 'F5', () => openSlideshowViewer(deck, 0)),
          ofBig('play', 'З поточного слайда', 'Shift+F5', () => openSlideshowViewer(deck, ui.activeSlideIdx)),
          ofBig('notes', 'Режим доповідача', 'Поточний і наступний слайд, нотатки, таймер (Alt+F5)', () => openPresenterView(deck, ui.activeSlideIdx)),
          ofBig('timer', 'Репетиція часу', 'Засікти час на кожен слайд і зберегти тривалості', () => openPresenterView(deck, 0, { rehearse: true })),
          ofBig('web', 'HTML-показ', 'Завантажити автономний показ (.html)', exportHtml)
        ]),
        ofGroup('Налаштування', [ofStack([
          toggleBtn('eye', curSlide.hidden ? 'Показати слайд' : 'Приховати слайд', 'Приховати поточний слайд у показі', Boolean(curSlide.hidden), () => toggleHidden(ui.activeSlideIdx)),
          prefToggle('laserPointer', 'laser', 'Лазер на старті', 'Вмикати лазерну указку одразу (L — у показі)'),
          prefToggle('showNotesOnStart', 'notes', 'Нотатки в показі', 'Показувати нотатки доповідача під час показу (N)')
        ]), ofStack([
          prefToggle('showTimer', 'timer', 'Таймер', 'Таймер виступу'),
          prefToggle('showProgress', 'chart', 'Індикатор', 'Смуга прогресу вгорі'),
          ofBtn('print', 'Друк роздаткових матеріалів', () => printHandouts(deck), 'Роздаткові (PDF)')
        ])])
      ]);

      /* Подання */
      const paneView = h('div', { class: 'word-ribbon-pane of-ribbon' }, [
        ofGroup('Режими подання', [
          ofBig('normalView', 'Звичайний', 'Звичайний режим', () => { ui.viewMode = 'normal'; rerenderInPlace(); }, ui.viewMode !== 'sorter' ? 'is-on' : ''),
          ofBig('sorter', 'Сортувальник', 'Сортувальник слайдів', () => { ui.viewMode = 'sorter'; rerenderInPlace(); }, ui.viewMode === 'sorter' ? 'is-on' : '')
        ]),
        ofGroup('Показати', [ofStack([
          prefToggle('showNotes', 'notes', 'Нотатки', 'Область нотаток під слайдом'),
          prefToggle('showGrid', 'grid', 'Лінії сітки', 'Сітка на слайді для вирівнювання'),
          toggleBtn('sidebar', 'Мініатюри', 'Показати/сховати панель мініатюр', !ui.hideThumbs, () => { ui.hideThumbs = !ui.hideThumbs; rerenderInPlace(); })
        ])]),
        ofGroup('Масштаб', [ofBig('focus', 'Вмістити', 'Вмістити слайд у вікно', () => { ui.stageZoom = 0; rerenderInPlace(); })])
      ]);
      const paneHelp = h('div', { class: 'word-ribbon-pane of-ribbon' }, [
        ofGroup('Довідка', [ofBig('keyboard', 'Гарячі клавіші', 'Список клавіш', () => openDialog({
          title: 'Гарячі клавіші', accent: '#c43e1c', okLabel: 'Зрозуміло', cancelLabel: 'Закрити',
          text: 'Редактор: Ctrl+M — новий слайд • Ctrl+D — дублювати • Delete — видалити слайд (у мініатюрах) • PageUp/PageDown — попередній/наступний • F5 — показ із початку • Shift+F5 — із поточного • Ctrl+S — зберегти. Показ: →/Пробіл/клік — далі • ← — назад • номер + Enter — перейти • B/W — чорний/білий екран • L — лазер • P — перо, E — стерти • N — нотатки • G — усі слайди • Esc — вихід.'
        }))]),
        ofGroup('Про програму', [h('span', { style: 'font-size:12px;color:#605e5c;max-width:420px;white-space:normal;padding:6px;', text: 'StudyPlanner PowerPoint v7.4.2 (build 754) RS8 • Автор: Максим Ковалишин (К-41) • ЦК F3: Солонинко Н. М.' })])
      ]);

      const ppPanes = { home: paneHome, insert: paneInsert, design: paneDesign, transitions: paneTransitions, animations: paneAnimations, slideshow: paneSlideshow, view: paneView, help: paneHelp };
      const ppTabBtns = {};
      const switchPpTab = (id) => {
        if (id === 'file') { ui.backstageOpen = true; ui.backstageTab = 'home'; rerenderInPlace(); return; }
        ui.ribbonTab = id;
        Object.keys(ppPanes).forEach((k) => { ppPanes[k].style.display = k === id ? '' : 'none'; if (ppTabBtns[k]) ppTabBtns[k].classList.toggle('active', k === id); });
      };
      const ppTabBar = h('div', { class: 'word-ribbon-tabs pp-365-tabs', role: 'tablist' }, PP_TABS.map((rt) => {
        const b = h('button', {
          type: 'button', role: 'tab', class: 'word-ribbon-tab' + (rt.isFile ? ' is-pp-file-tab' : '') + (ui.ribbonTab === rt.id && !rt.isFile ? ' active' : ''), text: rt.label,
          onmousedown: (e) => e.preventDefault(),
          onclick: (e) => { e.preventDefault(); if (ui.ribbonCollapsed && !rt.isFile) { ui.ribbonCollapsed = false; ui.ribbonTab = rt.id; rerenderInPlace(); return; } switchPpTab(rt.id); }
        });
        ppTabBtns[rt.id] = b;
        return b;
      }));
      ppTabBar.addEventListener('dblclick', () => { ui.ribbonCollapsed = !ui.ribbonCollapsed; rerenderInPlace(); });
      switchPpTab(ui.ribbonTab === 'file' ? 'home' : ui.ribbonTab);
      const ribbonWrap = h('div', { class: 'of-ribbon-wrap' + (ui.ribbonCollapsed ? ' is-collapsed' : '') }, Object.keys(ppPanes).map((k) => ppPanes[k]).concat([
        h('button', { type: 'button', class: 'of-ribbon-collapse', title: ui.ribbonCollapsed ? 'Закріпити стрічку' : 'Згорнути стрічку', onclick: () => { ui.ribbonCollapsed = !ui.ribbonCollapsed; rerenderInPlace(); } }, [ofIco('chevronDown', 12)])
      ]));

      /* ---------- 4. Мініатюри (з перетягуванням і контекстним меню) ---------- */
      const thumbW = 168;
      let dragFrom = -1;
      const thumbRefs = [];
      const buildThumbRow = (sl, i, width) => {
        const row = h('div', { class: 'pp-thumb-row' + (i === ui.activeSlideIdx ? ' active' : '') + (sl.hidden ? ' is-hidden-slide' : ''), draggable: 'true', 'data-idx': String(i), title: (sl.title || 'Слайд ' + (i + 1)) + (sl.hidden ? ' (прихований)' : '') }, [
          h('div', { class: 'pp-thumb-num', text: String(i + 1) }),
          scaledSlide(sl, deck, { aspect: prefs.aspect }, width)
        ]);
        if (sl.hidden) row.querySelector('.pp-thumb-box').style.opacity = '0.45';
        row.addEventListener('click', () => { if (ui.activeSlideIdx !== i) { ui.activeSlideIdx = i; rerenderInPlace(); } });
        row.addEventListener('dblclick', () => { if (ui.viewMode === 'sorter') { ui.activeSlideIdx = i; ui.viewMode = 'normal'; rerenderInPlace(); } });
        row.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          ui.activeSlideIdx = i;
          const menu = h('div', { class: 'of-dropdown', style: 'min-width:200px;display:flex;flex-direction:column;' }, [
            ofBtn('newSlide', '', () => { closeMenus(); addSlide('content'); }, 'Створити слайд'),
            ofBtn('duplicate', '', () => { closeMenus(); duplicateSlide(i); }, 'Дублювати слайд'),
            ofBtn('trash', '', () => { closeMenus(); deleteSlide(i); }, 'Видалити слайд'),
            ofBtn('eye', '', () => { closeMenus(); toggleHidden(i); }, sl.hidden ? 'Показати слайд' : 'Приховати слайд'),
            ofBtn('play', '', () => { closeMenus(); openSlideshowViewer(deck, i); }, 'Показ із цього слайда')
          ]);
          menu.querySelectorAll('.of-btn').forEach((b) => { b.style.justifyContent = 'flex-start'; b.style.height = '30px'; });
          closeMenus();
          menu.style.left = (e.pageX) + 'px'; menu.style.top = (e.pageY) + 'px';
          doc.body.appendChild(menu);
          const off = (ev) => { if (!menu.contains(ev.target)) { closeMenus(); doc.removeEventListener('mousedown', off, true); } };
          global.setTimeout(() => doc.addEventListener('mousedown', off, true), 0);
        });
        row.addEventListener('dragstart', (e) => { dragFrom = i; row.classList.add('is-dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(i)); } catch (er) {} });
        row.addEventListener('dragend', () => { row.classList.remove('is-dragging'); thumbRefs.forEach((r) => r.classList.remove('drop-before', 'drop-after')); });
        row.addEventListener('dragover', (e) => {
          if (dragFrom < 0) return;
          e.preventDefault();
          const r = row.getBoundingClientRect();
          const after = ui.viewMode === 'sorter' ? (e.clientX > r.left + r.width / 2) : (e.clientY > r.top + r.height / 2);
          thumbRefs.forEach((x) => x.classList.remove('drop-before', 'drop-after'));
          row.classList.add(after ? 'drop-after' : 'drop-before');
        });
        row.addEventListener('drop', (e) => {
          e.preventDefault();
          const after = row.classList.contains('drop-after');
          const from = dragFrom; dragFrom = -1;
          if (from < 0) return;
          moveSlide(from, after ? i + 1 : i);
        });
        thumbRefs[i] = row;
        return row;
      };

      /* ---------- 5. Робоча область ---------- */
      let workspaceEl;
      let stageArea = null;
      let stageFrame = null;
      let stageScale = null;
      const curThumbSlot = { el: null };
      if (ui.viewMode === 'sorter') {
        workspaceEl = h('div', { class: 'pp-sorter', tabindex: '0' }, deck.slides.map((sl, i) => buildThumbRow(sl, i, 230)));
      } else {
        const thumbsEl = h('div', { class: 'pp-thumbs', tabindex: '0', 'aria-label': 'Мініатюри слайдів' }, deck.slides.map((sl, i) => buildThumbRow(sl, i, thumbW)).concat([
          h('button', { type: 'button', class: 'pp-thumb-add', onclick: () => addSlide('content') }, [ofIco('plus', 14), h('span', { text: 'Створити слайд' })])
        ]));
        curThumbSlot.el = thumbRefs[ui.activeSlideIdx];
        thumbsEl.addEventListener('keydown', (e) => {
          if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSlide(ui.activeSlideIdx); }
          if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); if (ui.activeSlideIdx < deck.slides.length - 1) { ui.activeSlideIdx++; rerenderInPlace(); focusThumbs(); } }
          if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); if (ui.activeSlideIdx > 0) { ui.activeSlideIdx--; rerenderInPlace(); focusThumbs(); } }
          if (e.key === 'Enter') { e.preventDefault(); addSlide('content'); }
        });

        // Сцена редагування
        const editSlide = renderSlide(curSlide, deck, {
          editable: true, aspect: prefs.aspect, idx: ui.activeSlideIdx, total: deck.slides.length, grid: prefs.showGrid,
          onMediaClick: () => slideImgInp.click(),
          onObjDelete: (kind, i) => structural(() => {
            if (kind === 'table') curSlide.tableData = null;
            else if (kind === 'chart') curSlide.chartData = null;
            else if (kind === 'block') curSlide.extraBlocks.splice(i, 1);
            else if (kind === 'links') curSlide.links = [];
          }, null)
        });
        stageScale = h('div', { class: 'pp-stage-scale', style: 'width:' + SLIDE_W + 'px;height:' + H + 'px;' }, [editSlide]);
        stageFrame = h('div', { class: 'pp-stage-frame' }, [stageScale]);
        stageArea = h('div', { class: 'pp-stage-area' }, [stageFrame]);

        const refreshThumb = SP.DOM.debounce(() => {
          const row = thumbRefs[ui.activeSlideIdx];
          if (!row || !row.isConnected) return;
          const old = row.querySelector('.pp-thumb-box');
          const nb = scaledSlide(curSlide, deck, { aspect: prefs.aspect }, thumbW);
          old.parentNode.replaceChild(nb, old);
        }, 260);
        const saveSoon = SP.DOM.debounce(() => persist(), 450);
        editSlide.addEventListener('input', (e) => {
          const el = e.target.closest ? e.target.closest('[data-field]') : null;
          if (!el) return;
          const f = el.getAttribute('data-field');
          if (f === 'title' || f === 'subtitle') {
            if (!el.textContent.trim()) el.innerHTML = '';
            curSlide[f] = el.innerText.replace(/\n+$/, '');
          } else if (f === 'body' || f === 'col2') {
            if (!el.innerText.trim() && !el.querySelector('img')) el.innerHTML = '';
            curSlide[f] = el.innerText.replace(/\n+$/, '');
            curSlide[f + 'Html'] = sanitizeHtml(el.innerHTML);
          } else if (f === 'cell' && curSlide.tableData) {
            const r = Number(el.getAttribute('data-r')); const c = Number(el.getAttribute('data-c'));
            if (r < 0) curSlide.tableData.headers[c] = el.innerText.trim(); else if (curSlide.tableData.rows[r]) curSlide.tableData.rows[r][c] = el.innerText.trim();
          } else if (f === 'block') {
            curSlide.extraBlocks[Number(el.getAttribute('data-i'))] = el.innerText.trim();
          }
          saveSoon();
          refreshThumb();
        });
        editSlide.addEventListener('keydown', (e) => {
          e.stopPropagation();
          const el = e.target;
          const f = el && el.getAttribute ? el.getAttribute('data-field') : '';
          if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyS')) { e.preventDefault(); persist('Збережено', true); return; }
          if (e.key === 'Escape') { el.blur(); return; }
          if ((f === 'title' || f === 'subtitle' || f === 'cell') && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); el.blur(); }
          if (e.key === 'Tab' && f === 'cell') {
            e.preventDefault();
            const cells = Array.from(editSlide.querySelectorAll('[data-field="cell"]'));
            const n = cells[cells.indexOf(el) + (e.shiftKey ? -1 : 1)];
            if (n) n.focus();
          }
        });
        editSlide.addEventListener('paste', (e) => {
          const el = e.target.closest ? e.target.closest('[data-field]') : null;
          if (!el) return;
          const f = el.getAttribute('data-field');
          e.preventDefault();
          const t = (e.clipboardData || global.clipboardData).getData('text/plain') || '';
          doc.execCommand('insertText', false, (f === 'body' || f === 'col2') ? t : t.replace(/\s*\n\s*/g, ' '));
        });

        // Нотатки доповідача
        const notesTa = h('textarea', { placeholder: 'Клацніть, щоб додати нотатки доповідача', 'aria-label': 'Нотатки доповідача' });
        notesTa.value = curSlide.notes || '';
        notesTa.style.height = (ui.notesH || 72) + 'px';
        notesTa.addEventListener('input', () => { curSlide.notes = notesTa.value; saveSoon(); });
        notesTa.addEventListener('keydown', (e) => e.stopPropagation());
        const notesResize = h('div', { class: 'pp-notes-resize', title: 'Перетягніть, щоб змінити висоту' });
        notesResize.addEventListener('pointerdown', (e) => {
          const y0 = e.clientY; const h0 = notesTa.offsetHeight;
          const mv = (ev) => { ui.notesH = Math.max(40, Math.min(320, h0 - (ev.clientY - y0))); notesTa.style.height = ui.notesH + 'px'; fitStage(); };
          const up = () => { doc.removeEventListener('pointermove', mv); doc.removeEventListener('pointerup', up); };
          doc.addEventListener('pointermove', mv); doc.addEventListener('pointerup', up);
        });
        const notesEl = prefs.showNotes ? h('div', { class: 'pp-notes' }, [notesResize, notesTa]) : null;

        const attList = deck.attachments || [];
        const attEl = attList.length ? h('div', { class: 'pp-attach-strip' }, [h('span', { style: 'color:#605e5c;', text: 'Прикріплено:' })].concat(attList.map((att) =>
          h('span', { class: 'pp-attach-chip' }, [
            ofIco(att.kind === 'link' ? 'link' : 'attach', 13), h('span', { text: att.name + (att.size ? ' • ' + att.size : '') }),
            att.kind === 'link' ? h('button', { type: 'button', text: 'Відкрити', onclick: () => global.open(att.url, '_blank', 'noopener,noreferrer') })
              : att.dataUrl ? h('a', { class: 'pp-mini-link', href: att.dataUrl, download: att.name, text: 'Завантажити' }) : null,
            h('button', { type: 'button', title: 'Відкріпити', text: '✕', onclick: () => { deck.attachments = deck.attachments.filter((x) => x.id !== att.id); commit('Файл відкріплено'); } })
          ])
        ))) : null;

        workspaceEl = h('div', { class: 'pp-workspace' + (ui.hideThumbs ? ' no-thumbs' : '') }, [
          ui.hideThumbs ? null : thumbsEl,
          h('div', { class: 'pp-editor-col' }, [stageArea, notesEl, attEl])
        ]);
      }
      const focusThumbs = () => { const t = hostEl.querySelector('.pp-thumbs'); if (t) t.focus({ preventScroll: true }); };

      /* ---------- Масштаб сцени ---------- */
      const zoomRange = h('input', { type: 'range', class: 'of-zoom-range', min: '25', max: '200', step: '5', value: String(ui.stageZoom || 100), title: 'Масштаб' });
      const zoomLbl = h('button', { type: 'button', class: 'of-status-btn of-zoom-pct', title: 'Вмістити слайд у вікно', text: '' });
      function fitStage() {
        if (!stageArea || !stageFrame || !stageArea.isConnected) return;
        const availW = Math.max(200, stageArea.clientWidth - 44);
        const maxH = Math.max(260, global.innerHeight - 420 - (prefs.showNotes ? (ui.notesH || 72) : 0));
        let k;
        if (!ui.stageZoom) k = Math.min(availW / SLIDE_W, maxH / H);
        else k = ui.stageZoom / 100;
        k = Math.max(0.2, k);
        stageArea.style.height = Math.round(Math.min(maxH, H * k) + 44) + 'px';
        stageFrame.style.width = Math.round(SLIDE_W * k) + 'px';
        stageFrame.style.height = Math.round(H * k) + 'px';
        stageScale.style.transform = 'scale(' + k + ')';
        stageArea.style.justifyContent = (SLIDE_W * k > availW) ? 'flex-start' : 'center';
        stageArea.style.alignItems = (H * k > maxH) ? 'flex-start' : 'center';
        zoomLbl.textContent = Math.round(k * 100) + '%';
        if (!ui.stageZoom) zoomRange.value = String(Math.round(k * 100));
      }
      zoomRange.addEventListener('input', () => { ui.stageZoom = Number(zoomRange.value); fitStage(); });
      zoomLbl.addEventListener('click', () => { ui.stageZoom = 0; fitStage(); });

      /* ---------- 6. Рядок стану ---------- */
      const statusBar = h('div', { class: 'word-statusbar' }, [
        h('div', { class: 'of-status-left' }, [
          h('span', { class: 'word-status', text: 'Слайд ' + (ui.activeSlideIdx + 1) + ' з ' + deck.slides.length }),
          h('span', { class: 'word-status', text: 'українська' }),
          h('span', { class: 'word-status', text: th.name }),
          statusSavedEl
        ]),
        h('div', { class: 'of-status-right' }, [
          h('button', { type: 'button', class: 'of-status-btn' + (prefs.showNotes ? ' is-on' : ''), title: 'Нотатки', onclick: () => { prefs.showNotes = !prefs.showNotes; savePrefs(prefs); rerenderInPlace(); } }, [ofIco('notes', 15), h('span', { text: 'Нотатки' })]),
          h('button', { type: 'button', class: 'of-status-btn' + (ui.viewMode !== 'sorter' ? ' is-on' : ''), title: 'Звичайний', onclick: () => { ui.viewMode = 'normal'; rerenderInPlace(); } }, [ofIco('normalView', 15)]),
          h('button', { type: 'button', class: 'of-status-btn' + (ui.viewMode === 'sorter' ? ' is-on' : ''), title: 'Сортувальник слайдів', onclick: () => { ui.viewMode = 'sorter'; rerenderInPlace(); } }, [ofIco('sorter', 15)]),
          h('button', { type: 'button', class: 'of-status-btn', title: 'Показ слайдів (Shift+F5)', onclick: () => openSlideshowViewer(deck, ui.activeSlideIdx) }, [ofIco('play', 15)]),
          ui.viewMode !== 'sorter' ? h('button', { type: 'button', class: 'of-status-btn', title: 'Зменшити', onclick: () => { ui.stageZoom = Math.max(25, (ui.stageZoom || Number(zoomRange.value)) - 10); fitStage(); zoomRange.value = String(ui.stageZoom); } }, [ofIco('minus', 13)]) : null,
          ui.viewMode !== 'sorter' ? zoomRange : null,
          ui.viewMode !== 'sorter' ? h('button', { type: 'button', class: 'of-status-btn', title: 'Збільшити', onclick: () => { ui.stageZoom = Math.min(200, (ui.stageZoom || Number(zoomRange.value)) + 10); fitStage(); zoomRange.value = String(ui.stageZoom); } }, [ofIco('plus', 13)]) : null,
          ui.viewMode !== 'sorter' ? zoomLbl : null,
          ui.viewMode !== 'sorter' ? h('button', { type: 'button', class: 'of-status-btn', title: 'Вмістити слайд у вікно', onclick: () => { ui.stageZoom = 0; fitStage(); } }, [ofIco('focus', 14)]) : null
        ])
      ]);

      /* ---------- Глобальні клавіші редактора та стан кнопок ---------- */
      if (ui.cleanupHandlers) { ui.cleanupHandlers(); ui.cleanupHandlers = null; }
      const onKey = (e) => {
        if (!hostEl.isConnected) return;
        if (doc.querySelector('.ppv-overlay, .of-dialog-overlay')) return;
        const tag = (e.target && e.target.tagName) || '';
        const inField = /INPUT|TEXTAREA|SELECT/.test(tag) || (e.target && e.target.isContentEditable);
        if (e.key === 'F5' && e.altKey) { e.preventDefault(); openPresenterView(deck, ui.activeSlideIdx); return; }
        if (e.key === 'F5') { e.preventDefault(); openSlideshowViewer(deck, e.shiftKey ? ui.activeSlideIdx : 0); return; }
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') { e.preventDefault(); persist('Збережено', true); return; }
        if (inField) return;
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyM') { e.preventDefault(); addSlide('content'); return; }
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyD') { e.preventDefault(); duplicateSlide(ui.activeSlideIdx); return; }
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); doUndo(); return; }
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY') { e.preventDefault(); doRedo(); return; }
        if (e.key === 'PageDown' && ui.activeSlideIdx < deck.slides.length - 1) { e.preventDefault(); ui.activeSlideIdx++; rerenderInPlace(); return; }
        if (e.key === 'PageUp' && ui.activeSlideIdx > 0) { e.preventDefault(); ui.activeSlideIdx--; rerenderInPlace(); }
      };
      const onSel = SP.DOM.debounce(() => {
        const el = activeEditable();
        Object.keys(formatBtns).forEach((c) => {
          if (!formatBtns[c]) return;
          let on = false;
          if (el) { try { on = doc.queryCommandState(c); } catch (er) {} }
          formatBtns[c].classList.toggle('is-on', Boolean(on));
        });
      }, 90);
      const onResize = SP.DOM.debounce(fitStage, 60);
      doc.addEventListener('keydown', onKey);
      doc.addEventListener('selectionchange', onSel);
      global.addEventListener('resize', onResize);
      ui.cleanupHandlers = () => {
        doc.removeEventListener('keydown', onKey);
        doc.removeEventListener('selectionchange', onSel);
        global.removeEventListener('resize', onResize);
      };

      hostEl.appendChild(h('section', { class: 'word-shell pp-365-shell of-office of-ppt' + (embedded ? ' is-embedded' : ''), 'aria-label': 'StudyPlanner PowerPoint' }, [
        titleBar,
        ui.backstageOpen ? backstageView : h('div', { class: 'of-main' }, [ppTabBar, ribbonWrap, workspaceEl]),
        ui.backstageOpen ? null : statusBar
      ]));

      fitStage();
      global.requestAnimationFrame(fitStage);
      const nt = hostEl.querySelector('.pp-thumbs');
      if (nt) {
        nt.scrollTop = savedThumbScroll;
        const act = nt.querySelector('.pp-thumb-row.active');
        if (act) {
          const tr = nt.getBoundingClientRect(); const ar = act.getBoundingClientRect();
          if (ar.top < tr.top || ar.bottom > tr.bottom) nt.scrollTop += (ar.top - tr.top) - 20;
        }
      }
      global.scrollTo(0, savedWinScroll);
      global.requestAnimationFrame(() => { hostEl.style.minHeight = ''; global.scrollTo(0, savedWinScroll); });
    }

    rerenderInPlace();
  }

  function openDeck(id, slideIdx) {
    ui.activeDeckId = id; ui.activeSlideIdx = slideIdx || 0; ui.backstageOpen = false; ui.viewMode = 'normal';
    if ((global.location.hash || '') !== '#/slides') global.location.hash = '#/slides';
  }
  function createDeck(title) {
    const decks = load();
    const nd = { id: SP.newId('prs-'), title: title || ('Презентація ' + (decks.length + 1)), course: 'Комп’ютерні науки (F3)', author: 'Солонинко Н. М. • Каб. № 55', theme: 'minimal', pinned: false, updatedAt: new Date().toISOString(), attachments: [], slides: [makeSlide({ layout: 'title', align: 'center', title: '', subtitle: '', body: '' })] };
    decks.unshift(nd); save(decks);
    return nd;
  }
  SP.PresentationsStudio = { openPresenterView: openPresenterView, openDeck: openDeck, createDeck: createDeck, render: render, load: load, openSlideshowViewer: openSlideshowViewer, renderSlide: renderSlide, getTheme: getTheme, loadPrefs: loadPrefs, richBody: richBody };
})(window);
