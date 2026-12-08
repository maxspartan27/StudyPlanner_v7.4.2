/**
 * modules/teacherStudio.js — [UI Subsystem] Інтегрована Студія Викладача та Центр Підтримки StudyPlanner v7.4.2 (build 754) RS8.
 * Автор: Максим Ковалишин (студент групи К-41, власник проєкту StudyPlanner, CEO @MaxNT_Official).
 *
 * Включає:
 * 1. Конструктор офіційних документів, відомостей і динамічних таблиць із редагуванням контексту та друком A4.
 * 2. Вбудований Блокнот (Notepad) із автозбереженням, статистикою тексту та пошуком/заміною контексту.
 * 3. Інтерактивну графічну дошку Paint (HTML5 Canvas: пензель, лінії, стрілки, фігури, текст, гумка, сітка, Undo, PNG).
 * 4. Центр Google Форм (створення онлайн-тестів та опитувань, реєстр форм, запуск тестування з таймером).
 * 5. Єдиний Центр підтримки для студента та викладача + офіційну картку Автора проєкту з аватаркою у рамці.
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;

  /* v7.3.8: дисципліна, вибрана кнопками КМ / ОС / ІНФ / ТСПП / МЗКІТ у заголовку кабінету */
  let studioCourse = null;
  const courseTag = () => (studioCourse ? studioCourse.code : '');
  const studioUi = {
    activeToolTab: 'docs', // 'word' | 'docs' | 'notepad' | 'paint'
    selectedDocId: 'doc-1',
    docSearch: '',
    showDocPreview: false,
    notepadFontPx: 14,
    paintMenu: 'home',     // 'home' | 'file' | 'edit' | 'view'
    paintTool: 'pencil',   // 'select' | 'pencil' | 'fill' | 'text' | 'eraser' | 'picker' | 'zoom' | ...shapes
    paintBrushKind: 'round', // 'round' | 'calligraphy' | 'marker' | 'spray' | 'neon'
    paintShapeFill: false,
    paintColor: '#000000',
    paintColor2: '#ffffff',
    paintPaletteKey: 'win11',
    paintSize: 4,
    paintOpacity: 100,
    paintZoom: 100,
    paintBg: 'white',      // 'white' | 'grid' | 'dark' | 'chalk'
    paintWidth: 960,
    paintHeight: 520,
    paintLayers: null,
    activeLayerIdx: 0,
    paintElements: [],     // Редаговані елементи на полотні (текст, стікери, формули, зображення з обрізкою)
    deletedPaintElements: [], // Кошик для відновлення видалених елементів
    selectedElemId: null,
    showLayersPane: true,
    showCopilotBar: false,
    showElementsBar: true,
    paintExportFmt: 'png',
    paintFontFamily: '"Segoe UI", Inter, sans-serif',
    paintFontSize: 22,
    paintFontBold: true,
    paintFontItalic: false,
    paintElemBg: 'transparent',
    paintUndo: [],
    paintRedo: []
  };

  const PAINT_PALETTES = {
    win11: {
      label: 'Windows 11',
      colors: ['#000000', '#7f7f7f', '#880015', '#ed1c24', '#ff7f27', '#fff200', '#22b14c', '#00a2e8', '#3f48cc', '#a349a4', '#ffffff', '#c3c3c3', '#b97a57', '#ffaec9', '#ffc90e', '#efe4b0', '#b5e61d', '#99d9ea', '#7092be', '#c8bfe7']
    },
    neon: {
      label: 'Неон & Dark',
      colors: ['#0f172a', '#1e293b', '#38bdf8', '#06b6d4', '#22d3ee', '#3b82f6', '#8b5cf6', '#c084fc', '#ec4899', '#f43f5e', '#ffffff', '#94a3b8', '#10b981', '#34d399', '#84cc16', '#facc15', '#fb923c', '#f87171', '#e879f9', '#f472b6']
    },
    pastel: {
      label: 'Пастель & Стікери',
      colors: ['#1e293b', '#64748b', '#fecaca', '#fed7aa', '#fef08a', '#bbf7d0', '#bae6fd', '#c7d2fe', '#e9d5ff', '#fbcfe8', '#ffffff', '#f8fafc', '#fca5a5', '#fdba74', '#fde047', '#86efac', '#7dd3fc', '#a5b4fc', '#d8b4fe', '#f9a8d4']
    },
    winter: {
      label: '❄️ Зимова святкова',
      colors: ['#0b1440', '#1e3a8a', '#2563eb', '#60a5fa', '#bfdbfe', '#ffffff', '#b91c1c', '#ef4444', '#15803d', '#22c55e', '#facc15', '#fde68a']
    },
    academic: {
      label: 'Академічна',
      colors: ['#000000', '#1f2937', '#4b5563', '#1e3a8a', '#1d4ed8', '#0369a1', '#0f766e', '#15803d', '#b45309', '#b91c1c', '#ffffff', '#f3f4f6', '#d1d5db', '#93c5fd', '#7dd3fc', '#5eead4', '#86efac', '#fcd34d', '#fca5a5', '#ddd6fe']
    }
  };

  function buildClipartDataUrl(kind) {
    const svgs = {
      pc_net: '<svg xmlns="http://www.w3.org/2000/svg" width="260" height="170" viewBox="0 0 260 170"><rect x="6" y="6" width="248" height="158" rx="14" fill="#eff6ff" stroke="#2563eb" stroke-width="3"/><rect x="26" y="28" width="84" height="58" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/><text x="68" y="62" font-size="15" font-family="Segoe UI,Arial" font-weight="bold" fill="#7dd3fc" text-anchor="middle">PC Client</text><rect x="150" y="28" width="84" height="58" rx="6" fill="#1e293b" stroke="#10b981" stroke-width="2"/><text x="192" y="62" font-size="15" font-family="Segoe UI,Arial" font-weight="bold" fill="#6ee7b7" text-anchor="middle">Server F3</text><line x1="110" y1="57" x2="150" y2="57" stroke="#2563eb" stroke-width="4" stroke-dasharray="6,4"/><rect x="78" y="106" width="104" height="38" rx="8" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/><text x="130" y="130" font-size="13" font-family="Segoe UI,Arial" font-weight="bold" fill="#1e3a8a" text-anchor="middle">Router 192.168.1.1</text><line x1="68" y1="86" x2="112" y2="106" stroke="#1d4ed8" stroke-width="2.5"/><line x1="192" y1="86" x2="148" y2="106" stroke="#1d4ed8" stroke-width="2.5"/></svg>',
      cpu: '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="180" viewBox="0 0 240 180"><rect x="5" y="5" width="230" height="170" rx="14" fill="#0f172a" stroke="#38bdf8" stroke-width="3"/><rect x="55" y="38" width="130" height="104" rx="10" fill="#1e293b" stroke="#8b5cf6" stroke-width="3"/><text x="120" y="76" font-size="18" font-family="Segoe UI,Arial" font-weight="bold" fill="#f8fafc" text-anchor="middle">CPU x64</text><rect x="74" y="92" width="92" height="34" rx="6" fill="#312e81" stroke="#38bdf8" stroke-width="1.5"/><text x="120" y="114" font-size="12" font-family="Consolas,monospace" font-weight="bold" fill="#7dd3fc" text-anchor="middle">ALU • CU • L1</text><line x1="25" y1="60" x2="55" y2="60" stroke="#38bdf8" stroke-width="4"/><line x1="25" y1="90" x2="55" y2="90" stroke="#38bdf8" stroke-width="4"/><line x1="25" y1="120" x2="55" y2="120" stroke="#38bdf8" stroke-width="4"/><line x1="185" y1="60" x2="215" y2="60" stroke="#10b981" stroke-width="4"/><line x1="185" y1="90" x2="215" y2="90" stroke="#10b981" stroke-width="4"/><line x1="185" y1="120" x2="215" y2="120" stroke="#10b981" stroke-width="4"/></svg>',
      ua_badge: '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="140" viewBox="0 0 220 140"><rect x="6" y="6" width="208" height="128" rx="16" fill="#ffffff" stroke="#0284c7" stroke-width="3"/><rect x="20" y="20" width="180" height="44" rx="6" fill="#0057b7"/><rect x="20" y="64" width="180" height="44" rx="6" fill="#ffd700"/><text x="110" y="124" font-size="12" font-family="Segoe UI,Arial" font-weight="bold" fill="#0f172a" text-anchor="middle">StudyPlanner RS6 • ЦК F3 К-41</text></svg>',
      chart_card: '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160" viewBox="0 0 240 160"><rect x="4" y="4" width="232" height="152" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/><line x1="32" y1="126" x2="214" y2="126" stroke="#334155" stroke-width="2"/><line x1="32" y1="24" x2="32" y2="126" stroke="#334155" stroke-width="2"/><rect x="52" y="78" width="26" height="48" rx="4" fill="#38bdf8"/><rect x="94" y="54" width="26" height="72" rx="4" fill="#6366f1"/><rect x="136" y="38" width="26" height="88" rx="4" fill="#10b981"/><rect x="178" y="62" width="26" height="64" rx="4" fill="#f59e0b"/><text x="126" y="20" font-size="12" font-family="Segoe UI,Arial" font-weight="bold" fill="#0f172a" text-anchor="middle">Аналітика успішності</text></svg>',
      /* v7.2.9: святкові ілюстрації */
      xmas_tree: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="240" viewBox="0 0 200 240"><defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22c55e"/><stop offset="1" stop-color="#065f46"/></linearGradient></defs><path d="M100 30l40 50h-22l34 44h-22l38 52H32l38-52H48l34-44H60z" fill="url(#t)"/><rect x="88" y="176" width="24" height="26" fill="#78350f"/><path d="M100 8l7 15 17 2-12 12 3 17-15-8-15 8 3-17-12-12 17-2z" fill="#facc15"/><path d="M70 92c18 10 42 10 62-4M58 136c26 12 60 12 88-6" stroke="#fde68a" stroke-width="3" fill="none"/><g><circle cx="80" cy="74" r="6" fill="#ef4444"/><circle cx="118" cy="98" r="6" fill="#3b82f6"/><circle cx="74" cy="118" r="6" fill="#f59e0b"/><circle cx="128" cy="140" r="6" fill="#ec4899"/><circle cx="96" cy="150" r="6" fill="#a855f7"/><circle cx="60" cy="160" r="6" fill="#22d3ee"/><circle cx="144" cy="164" r="6" fill="#ef4444"/></g><ellipse cx="100" cy="214" rx="86" ry="14" fill="#e0f2fe"/></svg>',
      snowman: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="240" viewBox="0 0 200 240"><ellipse cx="100" cy="222" rx="80" ry="12" fill="#e0f2fe"/><circle cx="100" cy="170" r="52" fill="#fff" stroke="#bfdbfe" stroke-width="3"/><circle cx="100" cy="94" r="36" fill="#fff" stroke="#bfdbfe" stroke-width="3"/><rect x="72" y="40" width="56" height="10" rx="3" fill="#1f2937"/><rect x="80" y="10" width="40" height="34" rx="4" fill="#1f2937"/><rect x="80" y="34" width="40" height="7" fill="#dc2626"/><circle cx="88" cy="88" r="4" fill="#1f2937"/><circle cx="112" cy="88" r="4" fill="#1f2937"/><path d="M100 96l24 6-24 4z" fill="#f97316"/><path d="M64 122c20 10 52 10 72 0l-4 12c-18 6-46 6-64 0z" fill="#dc2626"/><path d="M128 128l12 30" stroke="#dc2626" stroke-width="10" stroke-linecap="round"/><circle cx="100" cy="150" r="5" fill="#1f2937"/><circle cx="100" cy="172" r="5" fill="#1f2937"/><circle cx="100" cy="194" r="5" fill="#1f2937"/><path d="M50 150L18 120M150 150l32-30" stroke="#78350f" stroke-width="6" stroke-linecap="round"/></svg>',
      xmas_card: '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1440"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs><rect x="4" y="4" width="312" height="192" rx="18" fill="url(#g)" stroke="#fde68a" stroke-width="4"/><g fill="#fff" opacity=".8"><circle cx="40" cy="30" r="2"/><circle cx="90" cy="56" r="1.5"/><circle cx="150" cy="24" r="2"/><circle cx="230" cy="40" r="1.5"/><circle cx="290" cy="70" r="2"/><circle cx="60" cy="90" r="1.5"/></g><path d="M262 22l5 14 14 4-14 4-5 14-5-14-14-4 14-4z" fill="#fde68a"/><path d="M0 170c60-20 120-20 170-6s110 10 150-6v38H0z" fill="#fff"/><text x="160" y="104" text-anchor="middle" font-family="Segoe UI,Arial" font-size="30" font-weight="900" fill="#fde68a">Христос Народився!</text><text x="160" y="136" text-anchor="middle" font-family="Segoe UI,Arial" font-size="16" font-weight="700" fill="#fff">Веселих свят і щасливого Нового року!</text><text x="160" y="186" text-anchor="middle" font-family="Segoe UI,Arial" font-size="12" font-weight="700" fill="#1e3a8a">ЦК F3 • StudyPlanner</text></svg>',
      snowflake: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><g stroke="#3b82f6" stroke-width="8" stroke-linecap="round" fill="none">' + [0, 60, 120, 180, 240, 300].map((a) => '<g transform="rotate(' + a + ' 100 100)"><path d="M100 100V22M100 46l-18-18M100 46l18-18M100 70l-14-14M100 70l14-14"/></g>').join('') + '</g><circle cx="100" cy="100" r="12" fill="#93c5fd"/></svg>',
      star: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><defs><radialGradient id="r"><stop offset="0" stop-color="#fffbeb"/><stop offset=".5" stop-color="#fde68a" stop-opacity=".6"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient></defs><circle cx="100" cy="96" r="90" fill="url(#r)"/><path d="M100 12l14 64 64 20-64 20-14 64-14-64-64-20 64-20z" fill="#facc15" stroke="#b45309" stroke-width="3"/><path d="M100 50l7 32 32 14-32 14-7 32-7-32-32-14 32-14z" fill="#fff"/></svg>'
    };
    const svg = svgs[kind] || svgs.pc_net;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function buildBmpBlobFromCanvas(cnv) {
    const w = cnv.width;
    const hPx = cnv.height;
    const rgba = cnv.getContext('2d').getImageData(0, 0, w, hPx).data;
    const rowStride = Math.ceil((w * 3) / 4) * 4;
    const pixelDataSize = rowStride * hPx;
    const fileSize = 54 + pixelDataSize;
    const buf = new ArrayBuffer(fileSize);
    const dv = new DataView(buf);
    dv.setUint8(0, 0x42); dv.setUint8(1, 0x4D); // BM
    dv.setUint32(2, fileSize, true);
    dv.setUint32(10, 54, true);
    dv.setUint32(14, 40, true);
    dv.setInt32(18, w, true);
    dv.setInt32(22, hPx, true);
    dv.setUint16(26, 1, true);
    dv.setUint16(28, 24, true);
    dv.setUint32(34, pixelDataSize, true);
    for (let y = 0; y < hPx; y++) {
      const srcY = hPx - 1 - y;
      const rowOff = 54 + y * rowStride;
      for (let x = 0; x < w; x++) {
        const s = (srcY * w + x) * 4;
        const d = rowOff + x * 3;
        dv.setUint8(d, rgba[s + 2]);     // B
        dv.setUint8(d + 1, rgba[s + 1]); // G
        dv.setUint8(d + 2, rgba[s]);     // R
      }
    }
    return new Blob([buf], { type: 'image/bmp' });
  }

  function dataUrlToUint8Array(dataUrl) {
    const b64 = dataUrl.split(',')[1] || '';
    const bin = global.atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }

  function buildIcoBlobFromCanvas(cnv) {
    const icoCnv = doc.createElement('canvas');
    icoCnv.width = 256;
    icoCnv.height = 256;
    const iCtx = icoCnv.getContext('2d');
    const ratio = Math.min(256 / cnv.width, 256 / cnv.height);
    const dw = cnv.width * ratio;
    const dh = cnv.height * ratio;
    iCtx.drawImage(cnv, (256 - dw) / 2, (256 - dh) / 2, dw, dh);
    const pngBytes = dataUrlToUint8Array(icoCnv.toDataURL('image/png'));
    const header = new ArrayBuffer(22);
    const dv = new DataView(header);
    dv.setUint16(0, 0, true);
    dv.setUint16(2, 1, true); // ICO type
    dv.setUint16(4, 1, true); // 1 image
    dv.setUint8(6, 0);        // 256px
    dv.setUint8(7, 0);        // 256px
    dv.setUint16(10, 1, true);
    dv.setUint16(12, 32, true);
    dv.setUint32(14, pngBytes.length, true);
    dv.setUint32(18, 22, true);
    return new Blob([header, pngBytes], { type: 'image/x-icon' });
  }

  function seedDefaultStudio() {
    const todayFmt = SP.Validator && SP.Validator.formatDate ? SP.Validator.formatDate(SP.todayISO()) : '28.11.2026';
    return {
      notepadText:
        '=== РОБОЧИЙ БЛОКНОТ ВИКЛАДАЧА (КАБІНЕТ № 55) ===\n' +
        'Голова ЦК: Солонинко Наталія Миколаївна\n' +
        'Дата нотатки: ' + todayFmt + '\n\n' +
        '1. Підготувати варіанти модульного тестування з дисципліни «Комп’ютерні мережі» (адресація IPv4/IPv6, маршрутизація).\n' +
        '2. Перевірити щоденники та звіти з виробничої практики студентів випускних груп.\n' +
        '3. Сформувати заявку на участь обдарованих студентів в обласній олімпіаді з інформатики та інформаційних технологій.\n' +
        '4. Провести засідання циклової комісії щодо впровадження інтерактивних Google Форм та ШІ-асистентів Gemini.',
      documents: [
        {
          id: 'doc-1',
          title: 'Відомість результатів контрольного тестування та лабораторних робіт',
          headerOrg: 'Циклова комісія спеціальності «Комп’ютерні науки» (F3) • Кабінет № 55',
          contextNote: 'Зведена таблиця успішності студентів за результатами поточного та модульного контролю. Документ сформовано для обговорення на засіданні комісії та архівного друку.',
          footerSign: 'Голова циклової комісії, спеціаліст вищої категорії _______________ Солонинко Н. М.',
          columns: ['№ з/п', 'Прізвище та ім’я студента', 'Група', 'Тестування (б.)', 'Контрольна робота', 'Підсумок ECTS'],
          rows: [
            ['1', 'Ковалишин Максим', 'К-41', '99', '98', '99 (A)'],
            ['2', 'Коваленко Софія', 'К-41', '94', '92', '93 (A)'],
            ['3', 'Бондаренко Артем', 'КН-31', '85', '84', '85 (B)'],
            ['4', 'Мельник Вікторія', 'КН-31', '90', '89', '90 (A)'],
            ['5', 'Шевченко Дмитро', 'КН-31', '78', '76', '77 (C)']
          ]
        },
        {
          id: 'doc-2',
          title: 'Графік проведення консультацій, олімпіад та захисту звітності з практики',
          headerOrg: 'Кабінет інформаційних технологій № 55 • Куратор та голова ЦК: Солонинко Н. М.',
          contextNote: 'Затверджений розклад індивідуальних консультацій, підготовки команд до олімпіад і прийому звітів із навчальної та виробничої практики.',
          footerSign: 'Завідувач кабінету № 55, голова ЦК _______________ Солонинко Н. М.',
          columns: ['День / Дата', 'Час проведення', 'Вид роботи / Захід', 'Дисципліна / Напрям', 'Аудиторія / Формат'],
          rows: [
            ['Понеділок', '15:00 – 16:20', 'Підготовка до олімпіади з ІТ', 'Інформатика & МЗКІТ', 'Каб. № 55 / Meet'],
            ['Середа', '14:55 – 16:15', 'Консультація з курсового проєктування', 'ТСПП', 'Каб. № 55'],
            ['П’ятниця', '13:30 – 15:00', 'Прийом звітності з практики', 'Фахова практика КН', 'Каб. № 55 / Classroom']
          ]
        }
      ],
      savedSketches: [],
      googleForms: [
        {
          id: 'gf-1',
          title: 'Підсумкове тестування: Модель ISO/OSI, TCP/IP та підмережі CIDR',
          course: 'Комп’ютерні мережі',
          durationMin: 25,
          questionsCount: 20,
          url: 'https://docs.google.com/forms/create',
          note: 'Автоматична перевірка балів, 20 тестових завдань різної складності.'
        },
        {
          id: 'gf-2',
          title: 'Модульний тест: Процеси, потоки та віртуальна пам’ять ОС',
          course: 'Операційні системи',
          durationMin: 30,
          questionsCount: 24,
          url: 'https://docs.google.com/forms/create',
          note: 'Для груп спеціальності Комп’ютерні науки (із вбудованим таймером).'
        },
        {
          id: 'gf-3',
          title: 'Бліц-опитування: Архітектурні патерни ПЗ та методологія Scrum',
          course: 'Технологія створення програмних продуктів',
          durationMin: 15,
          questionsCount: 12,
          url: 'https://docs.google.com/forms/create',
          note: 'Експрес-контроль перед початком лабораторного практикуму.'
        }
      ]
    };
  }

  function getStudioStore(storage) {
    let st = storage ? storage.getTeacherStudio() : null;
    const def = seedDefaultStudio();
    if (!st || typeof st !== 'object') {
      st = def;
      if (storage) storage.setTeacherStudio(st);
      return st;
    }
    if (typeof st.notepadText !== 'string') st.notepadText = def.notepadText;
    if (!Array.isArray(st.documents) || st.documents.length === 0) st.documents = def.documents;
    if (!Array.isArray(st.savedSketches)) st.savedSketches = [];
    if (!Array.isArray(st.googleForms)) st.googleForms = def.googleForms;
    return st;
  }

  function openExternal(url) {
    if (SP.WorkspaceDock && SP.WorkspaceDock.openExternalSafe) {
      SP.WorkspaceDock.openExternalSafe(url);
    } else {
      global.open(url, '_blank', 'noopener,noreferrer');
    }
  }

  /* ==========================================================================
     1. КОНСТРУКТОР ТАБЛИЦЬ ТА ДОКУМЕНТІВ + РЕДАГУВАННЯ КОНТЕКСТУ + ДРУК A4
     ========================================================================== */
  function printTeacherDocument(docItem) {
    const esc = SP.Validator && SP.Validator.escapeHtml ? SP.Validator.escapeHtml : (s) => String(s || '');
    const thHtml = docItem.columns.map((c) => '<th>' + esc(c) + '</th>').join('');
    const trHtml = docItem.rows.map((row) =>
      '<tr>' + docItem.columns.map((_, ci) => '<td>' + esc(row[ci] !== undefined ? row[ci] : '') + '</td>').join('') + '</tr>'
    ).join('');

    const htmlDoc = '<!DOCTYPE html><html lang="uk"><head><meta charset="UTF-8"><title>' + esc(docItem.title) + '</title>' +
      '<style>' +
      'body{font-family:"Times New Roman",Georgia,serif;color:#111827;margin:28px 36px;line-height:1.5;}' +
      '.org{text-align:center;font-size:13px;font-weight:700;text-transform:uppercase;color:#374151;border-bottom:2px solid #111827;padding-bottom:8px;margin-bottom:16px;}' +
      'h1{font-size:20px;text-align:center;margin:0 0 12px;}' +
      '.ctx{font-size:14px;margin-bottom:16px;text-align:justify;}' +
      'table{width:100%;border-collapse:collapse;margin-bottom:24px;font-family:Arial,sans-serif;font-size:13px;}' +
      'th,td{border:1px solid #1f2937;padding:7px 9px;text-align:left;}' +
      'th{background:#f3f4f6;font-weight:700;}' +
      '.sign{display:flex;justify-content:space-between;margin-top:32px;font-size:14px;font-weight:700;}' +
      '@media print{body{margin:12mm;}}' +
      '</style></head><body>' +
      '<div class="org">' + esc(docItem.headerOrg) + '</div>' +
      '<h1>' + esc(docItem.title) + '</h1>' +
      (docItem.contextNote ? '<p class="ctx">' + esc(docItem.contextNote) + '</p>' : '') +
      '<table><thead><tr>' + thHtml + '</tr></thead><tbody>' + trHtml + '</tbody></table>' +
      '<div class="sign"><span>' + esc(docItem.footerSign) + '</span><span>Дата: ' + new Date().toLocaleDateString('uk-UA') + '</span></div>' +
      '</body></html>';

    if (SP.DOM && SP.DOM.printHtml) {
      SP.DOM.printHtml(htmlDoc, 'dokument-vykladacha-a4.html');
    } else {
      SP.DOM.downloadFile(htmlDoc, 'dokument-vykladacha-a4.html', 'text/html;charset=utf-8');
      SP.DOM.toast('Завантажено готовий до друку файл документа (.HTML)! 🖨️', false);
    }
  }

  function exportDocToWordHtml(docItem) {
    const esc = SP.Validator && SP.Validator.escapeHtml ? SP.Validator.escapeHtml : (s) => String(s || '');
    const thHtml = docItem.columns.map((c) => '<th style="border:1px solid #334155;padding:6px 8px;background:#e2e8f0;">' + esc(c) + '</th>').join('');
    const trHtml = docItem.rows.map((row) =>
      '<tr>' + docItem.columns.map((_, ci) => '<td style="border:1px solid #334155;padding:6px 8px;">' + esc(row[ci] !== undefined ? row[ci] : '') + '</td>').join('') + '</tr>'
    ).join('');
    return '<p style="text-align:center"><b>' + esc(docItem.headerOrg) + '</b></p>' +
      '<h2 style="text-align:center">' + esc(docItem.title) + '</h2>' +
      (docItem.contextNote ? '<p>' + esc(docItem.contextNote) + '</p>' : '') +
      '<table style="border-collapse:collapse;width:100%;"><thead><tr>' + thHtml + '</tr></thead><tbody>' + trHtml + '</tbody></table>' +
      '<p><br></p><p>' + esc(docItem.footerSign) + ' &nbsp;&nbsp;&nbsp; Дата: ' + new Date().toLocaleDateString('uk-UA') + '</p>';
  }

  function buildDocsAndTablesPanel(storage) {
    const h = SP.DOM.h;
    const badge = SP.DOM.badge;
    const toast = SP.DOM.toast;
    const store = getStudioStore(storage);

    const docsHost = h('div', { class: 'teacher-docs-host' });

    function saveStudio(msg) {
      storage.setTeacherStudio(store);
      if (msg) toast(msg, false);
    }

    const saveStudioDebounced = SP.DOM.debounce(() => {
      storage.setTeacherStudio(store);
    }, 180);

    function paintDocs() {
      const savedScrollY = global.scrollY || global.pageYOffset || 0;
      if (docsHost.offsetHeight > 0) docsHost.style.minHeight = docsHost.offsetHeight + 'px';
      docsHost.textContent = '';

      let activeDoc = store.documents.find((d) => d.id === studioUi.selectedDocId) || store.documents[0];
      studioUi.selectedDocId = activeDoc.id;

      // Нормалізація рядків таблиці відповідно до кількості стовпців
      activeDoc.rows.forEach((r) => {
        while (r.length < activeDoc.columns.length) r.push('');
      });

      const optOf = (d) => h('option', { value: d.id, text: '📄 ' + d.title, selected: d.id === activeDoc.id });
      const mineDocs = studioCourse ? store.documents.filter((d) => d.courseId === studioCourse.id) : [];
      const otherDocs = studioCourse ? store.documents.filter((d) => d.courseId !== studioCourse.id) : store.documents;
      const docSelect = h('select', { class: 'smart-tool-select', style: 'min-width:240px;' }, studioCourse
        ? [h('optgroup', { label: studioCourse.icon + ' ' + studioCourse.title + ' (' + mineDocs.length + ')' }, mineDocs.length ? mineDocs.map(optOf) : [h('option', { value: '', disabled: true, text: '— ще немає документів —' })]), h('optgroup', { label: 'Інші документи (' + otherDocs.length + ')' }, otherDocs.map(optOf))]
        : store.documents.map(optOf));
      docSelect.addEventListener('change', () => {
        studioUi.selectedDocId = docSelect.value;
        paintDocs();
      });

      const createFromTemplate = (k) => {
        const tplMap = {
          grades: {
            title: 'Відомість модульного контролю',
            ctx: 'Офіційна відомість модульного та семестрового оцінювання студентів спеціальності F3.',
            cols: ['№', 'ПІБ студента', 'Група', 'Модуль 1', 'Лаб. роб.', 'Підсумок'],
            rows: [['1', 'Ковалишин Максим', 'К-41', '98', '99', '99 (A)'], ['2', 'Коваленко Софія', 'К-41', '92', '94', '93 (A)']]
          },
          consult: {
            title: 'Графік індивідуальних консультацій',
            ctx: 'Затверджений графік роботи викладача у кабінеті № 55.',
            cols: ['День', 'Час', 'Група', 'Тема консультації', 'Формат'],
            rows: [['Вівторок', '14:55 – 16:15', 'К-41', 'Курсове проєктування', 'Каб. № 55'], ['Четвер', '15:00 – 16:00', 'КН-31', 'Комп’ютерні мережі', 'Google Meet']]
          },
          protocol: {
            title: 'Рішення засідання циклової комісії',
            ctx: 'Витяг із протоколу засідання ЦК спеціальності «Комп’ютерні науки» (F3).',
            cols: ['№', 'Питання порядку денного', 'Доповідач', 'Ухвалене рішення', 'Термін'],
            rows: [['1', 'Затвердження білетів і тестів', 'Солонинко Н. М.', 'Затвердити', 'До 10.12']]
          },
          blank: {
            title: 'Новий табличний документ',
            ctx: 'Методичний або обліковий документ викладача.',
            cols: ['№', 'Назва / Студент', 'Категорія', 'Значення'],
            rows: [['1', '', '', ''], ['2', '', '', ''], ['3', '', '', '']]
          }
        };
        const t = tplMap[k] || tplMap.blank;
        // v7.3.8: відомість — справжні оцінки з журналу для вибраної дисципліни
        if (k === 'grades' && studioCourse && SP.TeacherView && SP.TeacherView.getTeacherStore) {
          try {
            const td = SP.TeacherView.getTeacherStore(storage);
            const ectsL = (v) => (v === null || v === undefined || v === '' ? '' : ' (' + (v >= 90 ? 'A' : v >= 82 ? 'B' : v >= 74 ? 'C' : v >= 64 ? 'D' : v >= 60 ? 'E' : 'FX') + ')');
            t.cols = ['№', 'ПІБ студента', 'Група', 'Модуль 1', 'Лаб. роб.', 'Модуль 2', 'Підсумок'];
            t.rows = (td.students || []).slice().sort((a, b) => (a.group + a.name).localeCompare(b.group + b.name, 'uk')).map((st, i) => { const g = (st.grades && st.grades[studioCourse.id]) || {}; const v = (x) => (x === null || x === undefined ? '' : String(x)); return [String(i + 1), st.name, st.group, v(g.m1), v(g.lab), v(g.m2), v(g.final) + ectsL(g.final)]; });
            t.ctx = 'Відомість модульного та семестрового оцінювання з дисципліни «' + studioCourse.title + '» (дані з журналу оцінок).';
          } catch (e) {}
        }
        const nd = {
          id: SP.newId('doc-'),
          courseId: studioCourse ? studioCourse.id : '',
          title: t.title + (studioCourse ? ' — ' + studioCourse.code : ''),
          headerOrg: 'Циклова комісія спеціальності «Комп’ютерні науки» (F3) • Кабінет № 55',
          contextNote: t.ctx + (studioCourse && k !== 'grades' ? ' Дисципліна: «' + studioCourse.title + '».' : ''),
          footerSign: 'Голова ЦК _______________ Солонинко Н. М.',
          columns: t.cols.slice(),
          rows: t.rows.map((r) => r.slice())
        };
        store.documents.unshift(nd);
        studioUi.selectedDocId = nd.id;
        saveStudio('Створено «' + nd.title + '» ✨');
        paintDocs();
      };

      if (studioUi.pendingTpl) { const k = studioUi.pendingTpl; studioUi.pendingTpl = null; createFromTemplate(k); return; }
      const tplSel = h('select', { class: 'smart-tool-select', title: 'Створити документ за готовим шаблоном' }, [
        ['', '✨ Шаблон документа...'],
        ['grades', '🎓 Відомість оцінювання'],
        ['consult', '🗓️ Графік консультацій'],
        ['protocol', '🏛️ Протокол ЦК F3'],
        ['blank', '📄 Порожня таблиця 3×4']
      ].map((o) => h('option', { value: o[0], text: o[1] })));

      tplSel.addEventListener('change', () => {
        const k = tplSel.value;
        if (!k) return;
        tplSel.value = '';
        createFromTemplate(k);
      });

      const summaryBar = h('div', { style: 'padding:8px 14px; border-top:1px solid var(--border); font-size:0.8rem; font-weight:750; color:var(--primary); display:none; gap:14px; flex-wrap:wrap;' });
      const previewPane = h('div', { class: 'teacher-a4-preview', style: studioUi.showDocPreview ? 'margin-top:14px;' : 'display:none;' });

      const refreshPreviewPane = () => {
        if (!studioUi.showDocPreview) { previewPane.style.display = 'none'; return; }
        previewPane.style.display = 'block';
        previewPane.textContent = '';
        const pThs = activeDoc.columns.map((c) => h('th', { style: 'border:1px solid #334155; padding:6px 8px; background:#e2e8f0; color:#0f172a; font-size:0.78rem;', text: c }));
        const pTrs = activeDoc.rows.map((r) => h('tr', {}, activeDoc.columns.map((_, ci) =>
          h('td', { style: 'border:1px solid #475569; padding:5px 8px; font-size:0.78rem; color:#1e293b;', text: r[ci] !== undefined ? r[ci] : '' })
        )));
        previewPane.appendChild(h('div', {
          style: 'background:#ffffff; color:#111827; padding:24px 28px; border-radius:10px; border:1px solid #cbd5e1; box-shadow:0 8px 24px rgba(15,23,42,0.12); font-family:"Times New Roman",serif;'
        }, [
          h('div', { style: 'text-align:center; font-size:0.76rem; font-weight:700; text-transform:uppercase; color:#374151; border-bottom:2px solid #111827; padding-bottom:6px; margin-bottom:12px;', text: activeDoc.headerOrg || '' }),
          h('h3', { style: 'text-align:center; margin:0 0 8px; font-size:1.18rem; color:#0f172a;', text: activeDoc.title || 'Документ' }),
          activeDoc.contextNote ? h('p', { style: 'margin:0 0 12px; font-size:0.88rem; text-align:justify; color:#1f2937; line-height:1.45;', text: activeDoc.contextNote }) : null,
          h('table', { style: 'width:100%; border-collapse:collapse; margin-bottom:16px; font-family:Arial,sans-serif;' }, [
            h('thead', {}, [h('tr', {}, pThs)]),
            h('tbody', {}, pTrs)
          ]),
          h('div', { style: 'display:flex; justify-content:space-between; font-size:0.84rem; font-weight:700; color:#111827; margin-top:14px;' }, [
            h('span', { text: activeDoc.footerSign || '' }),
            h('span', { text: 'Дата: ' + new Date().toLocaleDateString('uk-UA') })
          ])
        ]));
      };

      const refreshNumericSummaries = () => {
        const numericSummaries = [];
        activeDoc.columns.forEach((colTitle, ci) => {
          if (ci === 0) return;
          const nums = activeDoc.rows.map((r) => parseFloat(String(r[ci] || '').replace(',', '.'))).filter((n) => !isNaN(n) && isFinite(n));
          if (nums.length >= 2) {
            const sum = nums.reduce((a, b) => a + b, 0);
            const avg = Math.round((sum / nums.length) * 10) / 10;
            numericSummaries.push(colTitle + ': сер. ' + avg + ' (∑ ' + Math.round(sum * 10) / 10 + ')');
          }
        });
        summaryBar.textContent = '';
        if (numericSummaries.length > 0) {
          summaryBar.style.display = 'flex';
          summaryBar.appendChild(h('span', { text: '∑ Статистика числових колонок:' }));
          numericSummaries.forEach((s) => summaryBar.appendChild(h('span', { text: s })));
        } else {
          summaryBar.style.display = 'none';
        }
      };

      const titleInp = h('input', { type: 'text', value: activeDoc.title, placeholder: 'Назва документа або таблиці...' });
      const orgInp = h('input', { type: 'text', value: activeDoc.headerOrg || '', placeholder: 'Шапка документа (заклад, комісія, кабінет)...' });
      const ctxArea = h('textarea', { style: 'min-height:68px;', placeholder: 'Опис / контекст документа перед таблицею...' });
      ctxArea.value = activeDoc.contextNote || '';
      const signInp = h('input', { type: 'text', value: activeDoc.footerSign || '', placeholder: 'Рядок підпису внизу документа...' });

      [[titleInp, 'title'], [orgInp, 'headerOrg'], [ctxArea, 'contextNote'], [signInp, 'footerSign']].forEach((pair) => {
        pair[0].addEventListener('input', () => {
          activeDoc[pair[1]] = pair[0].value;
          saveStudioDebounced();
          if (pair[1] === 'title') {
            const opt = docSelect.querySelector('option[value="' + activeDoc.id + '"]');
            if (opt) opt.textContent = '📄 ' + (pair[0].value.trim() || 'Документ');
          }
          refreshPreviewPane();
        });
        pair[0].addEventListener('change', () => {
          activeDoc[pair[1]] = pair[0].value.trim();
          saveStudio('Зміни документа збережено!');
          refreshPreviewPane();
        });
      });

      const countLblEl = h('strong', { style: 'font-size:0.88rem;', text: '' });
      const rowNodes = [];

      const applyRowFilterInPlace = () => {
        const qFilter = studioUi.docSearch.trim().toLocaleLowerCase('uk-UA');
        let shownCnt = 0;
        rowNodes.forEach((rn) => {
          const match = !qFilter || rn.rowArr.join(' ').toLocaleLowerCase('uk-UA').indexOf(qFilter) !== -1;
          rn.trEl.style.display = match ? '' : 'none';
          if (match) shownCnt++;
        });
        countLblEl.textContent = qFilter
          ? ('📋 Редактор таблиці (' + shownCnt + ' з ' + activeDoc.rows.length + ' ряд.):')
          : ('📋 Редактор таблиці (' + activeDoc.rows.length + ' ряд.):');
      };

      const headCells = activeDoc.columns.map((colName, cIdx) => {
        const colInp = h('input', { type: 'text', class: 'grade-inline-text', style: 'font-weight:800; width:100%;', value: colName });
        colInp.addEventListener('input', () => {
          activeDoc.columns[cIdx] = colInp.value || ('Стовпець ' + (cIdx + 1));
          saveStudioDebounced();
          refreshNumericSummaries();
          refreshPreviewPane();
        });
        colInp.addEventListener('change', () => {
          activeDoc.columns[cIdx] = colInp.value.trim() || ('Стовпець ' + (cIdx + 1));
          saveStudio();
          refreshNumericSummaries();
          refreshPreviewPane();
        });
        return h('th', {}, [
          h('div', { style: 'display:flex; align-items:center; gap:4px;' }, [
            colInp,
            activeDoc.columns.length > 2 ? h('button', {
              type: 'button', class: 'smart-drawer-del', title: 'Видалити стовпець', text: '✕',
              onclick: () => {
                activeDoc.columns.splice(cIdx, 1);
                activeDoc.rows.forEach((r) => r.splice(cIdx, 1));
                saveStudio('Стовпець видалено');
                paintDocs();
              }
            }) : null
          ])
        ]);
      });
      headCells.push(h('th', { style: 'width:56px; text-align:center;', text: 'Дія' }));

      const bodyRows = activeDoc.rows.map((rowArr, rIdx) => {
        const tds = activeDoc.columns.map((_, cIdx) => {
          const cellInp = h('input', { type: 'text', class: 'grade-inline-text', style: 'width:100%;', value: rowArr[cIdx] !== undefined ? rowArr[cIdx] : '' });
          cellInp.addEventListener('input', () => {
            rowArr[cIdx] = cellInp.value;
            saveStudioDebounced();
            refreshNumericSummaries();
            refreshPreviewPane();
          });
          cellInp.addEventListener('change', () => {
            rowArr[cIdx] = cellInp.value;
            saveStudio();
            refreshNumericSummaries();
            refreshPreviewPane();
          });
          return h('td', { 'data-label': activeDoc.columns[cIdx] || 'Поле' }, [cellInp]);
        });
        tds.push(h('td', { 'data-label': 'Дія', style: 'text-align:center;' }, [
          activeDoc.rows.length > 1 ? h('button', {
            type: 'button', class: 'table-icon-action danger', title: 'Видалити рядок', text: '🗑️',
            onclick: () => {
              activeDoc.rows.splice(rIdx, 1);
              saveStudio('Рядок видалено');
              paintDocs();
            }
          }) : null
        ]));
        const trEl = h('tr', { class: 'smart-row' }, tds);
        rowNodes.push({ rowArr: rowArr, trEl: trEl });
        return trEl;
      });

      const searchInp = h('input', { type: 'search', value: studioUi.docSearch, placeholder: '🔍 Пошук у таблиці...', style: 'max-width:200px; min-height:32px;' });
      searchInp.addEventListener('input', () => {
        studioUi.docSearch = searchInp.value;
        applyRowFilterInPlace();
      });

      const prevToggleBtn = h('button', {
        type: 'button',
        class: 'btn btn-small' + (studioUi.showDocPreview ? ' btn-primary' : ''),
        text: studioUi.showDocPreview ? '👁️ Сховати A4' : '👁️ Прев’ю A4',
        onclick: () => {
          studioUi.showDocPreview = !studioUi.showDocPreview;
          prevToggleBtn.textContent = studioUi.showDocPreview ? '👁️ Сховати A4' : '👁️ Прев’ю A4';
          prevToggleBtn.classList.toggle('btn-primary', studioUi.showDocPreview);
          refreshPreviewPane();
        }
      });

      applyRowFilterInPlace();
      refreshNumericSummaries();
      refreshPreviewPane();

      docsHost.appendChild(h('section', { class: 'panel', style: 'margin:0;' }, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:14px;' }, [
          h('div', { style: 'display:flex; align-items:center; gap:8px; flex-wrap:wrap;' }, [
            badge('badge-DONE', '📄 Документи & Таблиці A4'),
            docSelect,
            tplSel,
            h('button', {
              type: 'button', class: 'btn btn-small btn-primary', title: 'Створити новий табличний документ', text: '➕ Новий',
              onclick: () => createFromTemplate('blank')
            }),
            h('button', {
              type: 'button', class: 'btn btn-small', title: 'Створити копію поточного документа', text: '⧉ Дублікат',
              onclick: () => {
                const copy = JSON.parse(JSON.stringify(activeDoc));
                copy.id = SP.newId('doc-');
                copy.title = activeDoc.title + ' (копія)';
                store.documents.unshift(copy);
                studioUi.selectedDocId = copy.id;
                saveStudio('Копію документа створено ⧉');
                paintDocs();
              }
            }),
            store.documents.length > 1 ? h('button', {
              type: 'button', class: 'btn btn-small btn-danger', text: '🗑️ Видалити',
              onclick: () => {
                store.documents = store.documents.filter((x) => x.id !== activeDoc.id);
                studioUi.selectedDocId = store.documents[0].id;
                saveStudio('Документ видалено');
                paintDocs();
              }
            }) : null
          ]),
          h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, [
            prevToggleBtn,
            h('button', {
              type: 'button', class: 'btn btn-small btn-primary', text: '🖨️ Друкувати (A4)',
              onclick: () => printTeacherDocument(activeDoc)
            }),
            h('button', {
              type: 'button', class: 'btn btn-small btn-celebrate', text: '📘 Відкрити в Word 365',
              onclick: () => {
                if (!SP.WordProcessor || !SP.WordProcessor.createDocument) return;
                SP.WordProcessor.createDocument(activeDoc.title, exportDocToWordHtml(activeDoc), true);
                toast('Документ перенесено у StudyPlanner Word 365! 📘', false);
              }
            }),
            h('button', {
              type: 'button', class: 'btn btn-small', text: '📥 Word (.doc)',
              onclick: () => {
                const body = exportDocToWordHtml(activeDoc);
                const full = '\ufeff<!DOCTYPE html><html lang="uk" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="UTF-8"><style>@page{size:A4;margin:20mm;}body{font-family:"Times New Roman",serif;font-size:13pt;}table{border-collapse:collapse;width:100%;}td,th{border:1px solid #000;padding:5px 7px;}</style></head><body>' + body + '</body></html>';
                SP.DOM.downloadFile(full, 'dokument-vykladacha.doc', 'application/msword');
                toast('Файл MS Word (.doc) завантажено! 📘', false);
              }
            }),
            h('button', {
              type: 'button', class: 'btn btn-small', text: '📊 Excel .CSV',
              onclick: () => {
                const escCsv = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
                const lines = [activeDoc.columns.map(escCsv).join(';')].concat(
                  activeDoc.rows.map((r) => activeDoc.columns.map((_, ci) => escCsv(r[ci] || '')).join(';'))
                );
                SP.DOM.downloadFile('\uFEFF' + lines.join('\r\n'), 'tablytsia-vykladacha.csv', 'text/csv;charset=utf-8');
                toast('Таблицю вивантажено у форматі Excel (.CSV)!', false);
              }
            })
          ])
        ]),

        h('div', { class: 'portfolio-form-grid', style: 'margin-bottom:12px;' }, [
          h('div', { class: 'field' }, [h('label', { text: 'Заголовок документа / відомості' }), titleInp]),
          h('div', { class: 'field' }, [h('label', { text: 'Шапка установи / кабінету' }), orgInp]),
          h('div', { class: 'field', style: 'grid-column: 1 / -1;' }, [h('label', { text: 'Контекст та преамбула документа' }), ctxArea]),
          h('div', { class: 'field', style: 'grid-column: 1 / -1;' }, [h('label', { text: 'Підпис документа' }), signInp])
        ]),

        h('div', { class: 'smart-table-shell', style: 'margin-bottom:0;' }, [
          h('div', { class: 'smart-table-toolbar' }, [
            h('div', { style: 'display:flex; align-items:center; gap:8px; flex-wrap:wrap;' }, [
              countLblEl,
              searchInp
            ]),
            h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, [
              h('button', {
                type: 'button', class: 'btn btn-small', title: 'Підставити реальний список студентів ЦК F3 у таблицю',
                text: '👥 Студенти ЦК F3',
                onclick: () => {
                  const tData = storage.getTeacherData ? storage.getTeacherData() : null;
                  const studs = (tData && Array.isArray(tData.students)) ? tData.students : [];
                  if (!studs.length) { toast('Список студентів порожній', true); return; }
                  activeDoc.rows = studs.map((st, idx) => {
                    const g = (st.grades && st.grades.cn) ? st.grades.cn : { m1: 85, lab: 88, final: 87 };
                    return activeDoc.columns.map((_, ci) => {
                      if (ci === 0) return String(idx + 1);
                      if (ci === 1) return st.name;
                      if (ci === 2) return st.group;
                      if (ci === 3) return String(g.m1 || '');
                      if (ci === 4) return String(g.lab || '');
                      if (ci === 5) return String(g.final || '') + ' (' + (g.final >= 90 ? 'A' : g.final >= 74 ? 'B/C' : 'D/E') + ')';
                      return '';
                    });
                  });
                  saveStudio('Підтягнуто ' + studs.length + ' студентів ЦК F3! 👥');
                  paintDocs();
                }
              }),
              h('button', {
                type: 'button', class: 'btn btn-small btn-primary', text: '➕ Рядок',
                onclick: () => {
                  activeDoc.rows.push(activeDoc.columns.map((_, i) => i === 0 ? String(activeDoc.rows.length + 1) : ''));
                  saveStudio('Додано новий рядок');
                  paintDocs();
                }
              }),
              h('button', {
                type: 'button', class: 'btn btn-small', text: '➕ Стовпець',
                onclick: () => {
                  activeDoc.columns.push('Новий стовпець');
                  activeDoc.rows.forEach((r) => r.push(''));
                  saveStudio('Додано новий стовпець');
                  paintDocs();
                }
              })
            ])
          ]),
          h('div', { class: 'smart-table-scroll' }, [
            h('table', { class: 'smart-table is-zebra is-gridlines' }, [
              h('thead', {}, [h('tr', {}, headCells)]),
              h('tbody', {}, bodyRows)
            ])
          ]),
          summaryBar
        ]),
        previewPane
      ]));

      if (savedScrollY > 0) global.scrollTo(0, savedScrollY);
      global.requestAnimationFrame(() => {
        docsHost.style.minHeight = '';
        if (savedScrollY > 0) global.scrollTo(0, savedScrollY);
      });
    }

    paintDocs();
    return docsHost;
  }

  /* ==========================================================================
     2. NOTEPAD PRO ВИКЛАДАЧА (АВТОЗБЕРЕЖЕННЯ, КОНВЕРТАЦІЯ У WORD, ПОШУК, РОЗМІР)
     ========================================================================== */
  function buildNotepadPanel(storage) {
    const h = SP.DOM.h;
    const badge = SP.DOM.badge;
    const toast = SP.DOM.toast;
    const store = getStudioStore(storage);

    const area = h('textarea', {
      class: 'teacher-notepad-area',
      style: 'font-size:' + studioUi.notepadFontPx + 'px;',
      placeholder: 'Вводьте конспекти лекцій, плани засідань ЦК, варіанти контрольних або чернетки документів...'
    });
    area.value = store.notepadText || '';

    const statsBadge = h('span', { class: 'smart-table-badge', text: '' });
    const updateStats = () => {
      const txt = area.value;
      const words = txt.trim() ? txt.trim().split(/\s+/).length : 0;
      const lines = txt.split(/\r?\n/).length;
      statsBadge.textContent = 'Слів: ' + words + ' • Рядків: ' + lines + ' • Симв.: ' + txt.length;
    };
    updateStats();

    const saveDebounced = SP.DOM.debounce(() => {
      store.notepadText = area.value;
      storage.setTeacherStudio(store);
    }, 220);

    area.addEventListener('input', () => {
      updateStats();
      saveDebounced();
    });

    const findInp = h('input', { type: 'text', placeholder: 'Знайти слово / фразу...', style: 'max-width:170px; min-height:32px;' });
    const replInp = h('input', { type: 'text', placeholder: 'Замінити на...', style: 'max-width:170px; min-height:32px;' });
    const matchCountEl = h('span', { style: 'font-size:0.78rem; font-weight:800; color:var(--primary);', text: '' });

    findInp.addEventListener('input', () => {
      const n = findInp.value;
      matchCountEl.textContent = n ? ('Збігів: ' + Math.max(0, area.value.split(n).length - 1)) : '';
    });

    const stamps = [
      { lbl: '📅 Дата/Час', txt: '\n[' + new Date().toLocaleString('uk-UA') + '] ' },
      { lbl: '☑️ + Чек-пункт', txt: '\n- [ ] Завдання / Пункт плану: ' },
      { lbl: '🏛️ Протокол ЦК', txt: '\nПРОТОКОЛ № __\nзасідання ЦК спеціальності «Комп’ютерні науки» (F3)\nГолова: Солонинко Н. М.\nПОРЯДОК ДЕННИЙ:\n1. \n' },
      { lbl: '🎄 Привітання', txt: '\nХристос Народився! Славімо Його!\nШановні студенти! Щиро вітаю з Різдвом Христовим та Новим роком. Миру, здоров’я, натхнення й успішної сесії!\nН. М. Солонинко\n' },
      { lbl: '📝 Варіант КР', txt: '\nКОНТРОЛЬНА РОБОТА (Варіант № 1)\n1. Теоретичне питання (30 б.): \n2. Практична задача (70 б.): \n' }
    ];

    return h('section', { class: 'panel', style: 'margin:0;' }, [
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:10px;' }, [
        h('div', { style: 'display:flex; align-items:center; gap:8px; flex-wrap:wrap;' }, [
          badge('badge-IN_PROGRESS', '🗒️ Notepad Pro'),
          statsBadge
        ]),
        h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; align-items:center;' }, [
          ...stamps.map((st) => h('button', {
            type: 'button', class: 'btn btn-small', text: st.lbl,
            onclick: () => {
              const pos = area.selectionStart || area.value.length;
              area.value = area.value.slice(0, pos) + st.txt + area.value.slice(pos);
              store.notepadText = area.value;
              storage.setTeacherStudio(store);
              updateStats();
              area.focus({ preventScroll: true });
            }
          })),
          h('button', {
            type: 'button', class: 'btn btn-small', title: 'Зменшити шрифт', text: 'A−',
            onclick: () => { studioUi.notepadFontPx = Math.max(12, studioUi.notepadFontPx - 2); area.style.fontSize = studioUi.notepadFontPx + 'px'; }
          }),
          h('button', {
            type: 'button', class: 'btn btn-small', title: 'Збільшити шрифт', text: 'A+',
            onclick: () => { studioUi.notepadFontPx = Math.min(22, studioUi.notepadFontPx + 2); area.style.fontSize = studioUi.notepadFontPx + 'px'; }
          })
        ])
      ]),

      h('div', { style: 'display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:10px; padding:8px 12px; background:var(--surface-card); border-radius:10px; border:1px solid var(--border);' }, [
        h('div', { style: 'display:flex; align-items:center; gap:6px; flex-wrap:wrap;' }, [
          h('strong', { style: 'font-size:0.82rem;', text: '🔎 Пошук і заміна:' }),
          findInp,
          h('span', { text: '→' }),
          replInp,
          matchCountEl,
          h('button', {
            type: 'button', class: 'btn btn-small', text: 'Замінити все',
            onclick: () => {
              const needle = findInp.value;
              if (!needle) { toast('Введіть фрагмент для пошуку', true); return; }
              const parts = area.value.split(needle);
              const count = parts.length - 1;
              if (count === 0) { toast('Збігів у тексті не знайдено', true); return; }
              area.value = parts.join(replInp.value);
              store.notepadText = area.value;
              storage.setTeacherStudio(store);
              updateStats();
              toast('Виконано замін: ' + count + ' ✅', false);
            }
          })
        ]),
        h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, [
          h('button', {
            type: 'button', class: 'btn btn-small btn-celebrate', text: '📘 Перенести у Word 365',
            onclick: () => {
              if (!SP.WordProcessor || !SP.WordProcessor.createDocument) return;
              const esc = SP.Validator && SP.Validator.escapeHtml ? SP.Validator.escapeHtml : (s) => String(s || '');
              const html = area.value.split(/\r?\n/).map((line) => '<p>' + (esc(line) || '<br>') + '</p>').join('');
              SP.WordProcessor.createDocument('Нотатка з Блокнота ' + new Date().toLocaleDateString('uk-UA'), html, true);
              toast('Нотатку відкрито у Word 365! 📘', false);
            }
          }),
          h('button', {
            type: 'button', class: 'btn btn-small', text: '📋 Копіювати',
            onclick: () => SP.DOM.copyText(area.value).then(() => toast('Текст блокнота скопійовано!', false))
          }),
          h('button', {
            type: 'button', class: 'btn btn-small btn-primary', text: '💾 .TXT',
            onclick: () => { SP.DOM.downloadFile(area.value, 'notepad-studyplanner.txt', 'text/plain;charset=utf-8'); toast('Файл .TXT збережено!', false); }
          }),
          h('button', {
            type: 'button', class: 'btn btn-small', text: '📝 .MD',
            onclick: () => { SP.DOM.downloadFile(area.value, 'notepad-studyplanner.md', 'text/markdown;charset=utf-8'); toast('Markdown .MD збережено!', false); }
          })
        ])
      ]),

      area
    ]);
  }

  /* ==========================================================================
     3. WINDOWS 11 PAINT STUDIO (ШАРИ, ПЕНЗЛІ, ФІГУРИ, ЗАЛИВКА, ПІПЕТКА, COPILOT)
     ========================================================================== */
  function buildPaintPanel(storage, onAttachToMaterial) {
    const h = SP.DOM.h;
    const toast = SP.DOM.toast;
    const store = getStudioStore(storage);

    const paintRoot = h('section', { class: 'w11-paint-shell', tabindex: '-1', 'aria-label': 'Графічний редактор Paint у стилі Windows 11' });

    const makeOffscreenLayer = (name, w, hPx) => {
      const c = doc.createElement('canvas');
      c.width = w;
      c.height = hPx;
      return { id: SP.newId('lyr-'), name: name, visible: true, canvas: c };
    };

    const ensureLayers = () => {
      const w = studioUi.paintWidth || 960;
      const hPx = studioUi.paintHeight || 520;
      if (!Array.isArray(studioUi.paintLayers) || studioUi.paintLayers.length === 0) {
        studioUi.paintLayers = [
          makeOffscreenLayer('Шар 1 (Основний)', w, hPx),
          makeOffscreenLayer('Шар 2 (Схема / Нотатки)', w, hPx)
        ];
        studioUi.activeLayerIdx = 0;
      }
      if (studioUi.activeLayerIdx >= studioUi.paintLayers.length) {
        studioUi.activeLayerIdx = Math.max(0, studioUi.paintLayers.length - 1);
      }
    };
    ensureLayers();

    const getW = () => studioUi.paintWidth || 960;
    const getH = () => studioUi.paintHeight || 520;

    const syncElementImage = (el) => {
      if (!el || !el.dataUrl || el._imgLoaded) return el && el._img;
      if (!el._img) {
        el._img = new global.Image();
        el._img.onload = () => {
          el._imgLoaded = true;
          redrawDisplay();
        };
        el._img.src = el.dataUrl;
      }
      return el._img;
    };

    const cloneElements = (arr) => (arr || []).map((el) => {
      const cp = Object.assign({}, el, {
        crop: el.crop ? Object.assign({}, el.crop) : { l: 0, t: 0, r: 0, b: 0 }
      });
      if (el._img) { cp._img = el._img; cp._imgLoaded = el._imgLoaded; }
      return cp;
    });

    const snapshotLayers = () => studioUi.paintLayers.map((lr) => ({
      id: lr.id,
      name: lr.name,
      visible: lr.visible,
      dataUrl: lr.canvas.toDataURL('image/png')
    }));

    const pushUndoState = () => {
      studioUi.paintUndo.push({
        w: getW(),
        h: getH(),
        activeLayerIdx: studioUi.activeLayerIdx,
        layers: snapshotLayers(),
        elements: cloneElements(studioUi.paintElements)
      });
      if (studioUi.paintUndo.length > 25) studioUi.paintUndo.shift();
      studioUi.paintRedo = [];
    };

    const restoreLayerSnapshot = (snap, doneCb) => {
      if (!snap || !Array.isArray(snap.layers) || snap.layers.length === 0) return;
      studioUi.paintWidth = snap.w;
      studioUi.paintHeight = snap.h;
      studioUi.activeLayerIdx = Math.min(snap.activeLayerIdx || 0, snap.layers.length - 1);
      if (Array.isArray(snap.elements)) studioUi.paintElements = cloneElements(snap.elements);
      const nextLayers = snap.layers.map((sl) => makeOffscreenLayer(sl.name, snap.w, snap.h));
      let rem = snap.layers.length;
      const finishOne = () => {
        rem--;
        if (rem === 0) {
          studioUi.paintLayers = nextLayers;
          if (doneCb) doneCb();
        }
      };
      snap.layers.forEach((sl, idx) => {
        nextLayers[idx].id = sl.id;
        nextLayers[idx].visible = sl.visible;
        const img = new global.Image();
        img.onload = () => {
          nextLayers[idx].canvas.getContext('2d').drawImage(img, 0, 0);
          finishOne();
        };
        img.onerror = finishOne;
        img.src = sl.dataUrl;
      });
    };

    if (studioUi.paintUndo.length === 0) pushUndoState();

    const displayCanvas = h('canvas', { width: String(getW()), height: String(getH()), class: 'w11-paint-canvas' });
    const dCtx = displayCanvas.getContext('2d');
    let selRect = null; // { x, y, w, h }
    let previewStrokeFn = null;

    const paintBgOntoCtx = (ctxTarget, w, hPx) => {
      if (studioUi.paintBg === 'chalk') {
        ctxTarget.fillStyle = '#0b221a';
        ctxTarget.fillRect(0, 0, w, hPx);
        ctxTarget.strokeStyle = 'rgba(255,255,255,0.07)';
      } else if (studioUi.paintBg === 'dark') {
        ctxTarget.fillStyle = '#0f172a';
        ctxTarget.fillRect(0, 0, w, hPx);
        ctxTarget.strokeStyle = 'rgba(148,163,184,0.12)';
      } else {
        ctxTarget.fillStyle = '#ffffff';
        ctxTarget.fillRect(0, 0, w, hPx);
        ctxTarget.strokeStyle = 'rgba(148,163,184,0.22)';
      }
      if (studioUi.paintBg === 'grid' || studioUi.paintBg === 'chalk') {
        ctxTarget.lineWidth = 1;
        for (let x = 0; x <= w; x += 32) {
          ctxTarget.beginPath(); ctxTarget.moveTo(x, 0); ctxTarget.lineTo(x, hPx); ctxTarget.stroke();
        }
        for (let y = 0; y <= hPx; y += 32) {
          ctxTarget.beginPath(); ctxTarget.moveTo(0, y); ctxTarget.lineTo(w, y); ctxTarget.stroke();
        }
      }
    };

    const drawSingleElementOnCtx = (targetCtx, el, includeSel) => {
      const cr = el.crop || { l: 0, t: 0, r: 0, b: 0 };
      const cropL = Math.max(0, Math.min(45, Number(cr.l) || 0)) / 100;
      const cropT = Math.max(0, Math.min(45, Number(cr.t) || 0)) / 100;
      const cropR = Math.max(0, Math.min(45, Number(cr.r) || 0)) / 100;
      const cropB = Math.max(0, Math.min(45, Number(cr.b) || 0)) / 100;
      const ew = Math.max(24, el.w || 180);
      const eh = Math.max(24, el.h || 60);

      targetCtx.save();
      targetCtx.globalAlpha = Math.max(0.05, Math.min(1, (el.opacity != null ? el.opacity : 100) / 100));
      const cx = el.x + ew / 2;
      const cy = el.y + eh / 2;
      if (el.rotDeg) {
        targetCtx.translate(cx, cy);
        targetCtx.rotate((el.rotDeg * Math.PI) / 180);
        targetCtx.translate(-cx, -cy);
      }

      // Загальне обрізання меж елемента по 4 сторонах
      const visX = el.x + ew * cropL;
      const visY = el.y + eh * cropT;
      const visW = Math.max(8, ew * (1 - cropL - cropR));
      const visH = Math.max(8, eh * (1 - cropT - cropB));

      targetCtx.save();
      if (cropL > 0 || cropT > 0 || cropR > 0 || cropB > 0) {
        targetCtx.beginPath();
        targetCtx.rect(visX, visY, visW, visH);
        targetCtx.clip();
      }

      if (el.bg && el.bg !== 'transparent') {
        targetCtx.fillStyle = el.bg;
        const rad = el.radius != null ? el.radius : (el.kind === 'sticky' ? 10 : 8);
        targetCtx.beginPath();
        if (targetCtx.roundRect) targetCtx.roundRect(el.x, el.y, ew, eh, rad);
        else targetCtx.rect(el.x, el.y, ew, eh);
        targetCtx.fill();
        targetCtx.strokeStyle = el.kind === 'sticky' ? 'rgba(202,138,4,0.45)' : 'rgba(148,163,184,0.38)';
        targetCtx.lineWidth = 1.5;
        targetCtx.stroke();
      }

      if (el.kind === 'image') {
        const img = syncElementImage(el);
        if (img && img.complete && img.naturalWidth > 0) {
          const sx = img.naturalWidth * cropL;
          const sy = img.naturalHeight * cropT;
          const sw = Math.max(1, img.naturalWidth * (1 - cropL - cropR));
          const sh = Math.max(1, img.naturalHeight * (1 - cropT - cropB));
          targetCtx.drawImage(img, sx, sy, sw, sh, visX, visY, visW, visH);
        }
      } else {
        const pad = el.bg && el.bg !== 'transparent' ? 10 : 4;
        const fSize = Math.max(10, Number(el.fontSize) || 20);
        const fontStr = (el.italic ? 'italic ' : '') + (el.bold !== false ? 'bold ' : '') + fSize + 'px ' + (el.fontFamily || '"Segoe UI", Inter, sans-serif');
        targetCtx.font = fontStr;
        targetCtx.fillStyle = el.color || '#000000';
        targetCtx.textBaseline = 'top';
        const lines = String(el.text || '').split(/\r?\n/);
        let curY = el.y + pad;
        const lineH = Math.round(fSize * 1.25);
        const maxTextW = Math.max(30, ew - pad * 2);
        lines.forEach((rawLine) => {
          const words = rawLine.split(/\s+/);
          let line = '';
          words.forEach((wd) => {
            const test = line ? line + ' ' + wd : wd;
            if (targetCtx.measureText(test).width > maxTextW && line) {
              targetCtx.fillText(line, el.x + pad, curY);
              curY += lineH;
              line = wd;
            } else {
              line = test;
            }
          });
          targetCtx.fillText(line, el.x + pad, curY);
          curY += lineH;
        });
      }
      targetCtx.restore();

      if (includeSel && el.id === studioUi.selectedElemId) {
        targetCtx.strokeStyle = '#0ea5e9';
        targetCtx.lineWidth = 2;
        targetCtx.setLineDash([5, 3]);
        targetCtx.strokeRect(visX - 2, visY - 2, visW + 4, visH + 4);
        targetCtx.setLineDash([]);
        // Ручка масштабування у правому нижньому куті
        targetCtx.fillStyle = '#38bdf8';
        targetCtx.strokeStyle = '#ffffff';
        targetCtx.lineWidth = 1.5;
        targetCtx.fillRect(el.x + ew - 6, el.y + eh - 6, 12, 12);
        targetCtx.strokeRect(el.x + ew - 6, el.y + eh - 6, 12, 12);
      }
      targetCtx.restore();
    };

    const drawElementsOntoCtx = (targetCtx, includeSel) => {
      studioUi.paintElements.forEach((el) => drawSingleElementOnCtx(targetCtx, el, includeSel));
    };

    const redrawDisplay = () => {
      const w = getW();
      const hPx = getH();
      if (displayCanvas.width !== w) displayCanvas.width = w;
      if (displayCanvas.height !== hPx) displayCanvas.height = hPx;
      paintBgOntoCtx(dCtx, w, hPx);

      studioUi.paintLayers.forEach((lr, idx) => {
        if (!lr.visible) return;
        dCtx.drawImage(lr.canvas, 0, 0);
        if (idx === studioUi.activeLayerIdx && typeof previewStrokeFn === 'function') {
          dCtx.save();
          previewStrokeFn(dCtx);
          dCtx.restore();
        }
      });

      drawElementsOntoCtx(dCtx, true);

      if (selRect && Math.abs(selRect.w) > 2 && Math.abs(selRect.h) > 2) {
        dCtx.save();
        dCtx.strokeStyle = '#38bdf8';
        dCtx.lineWidth = 2;
        dCtx.setLineDash([6, 4]);
        dCtx.strokeRect(selRect.x, selRect.y, selRect.w, selRect.h);
        dCtx.restore();
      }
    };

    const buildFlattenedCanvas = () => {
      const exp = doc.createElement('canvas');
      exp.width = getW();
      exp.height = getH();
      const eCtx = exp.getContext('2d');
      paintBgOntoCtx(eCtx, exp.width, exp.height);
      studioUi.paintLayers.forEach((lr) => {
        if (lr.visible) eCtx.drawImage(lr.canvas, 0, 0);
      });
      drawElementsOntoCtx(eCtx, false);
      return exp;
    };

    const getFlattenedDataUrl = (mime, quality) => {
      return buildFlattenedCanvas().toDataURL(mime || 'image/png', quality || 0.92);
    };

    const triggerBlobDownload = (blob, filename) => {
      const url = URL.createObjectURL(blob);
      const a = doc.createElement('a');
      a.href = url;
      a.download = filename;
      doc.body.appendChild(a);
      a.click();
      doc.body.removeChild(a);
      global.setTimeout(() => URL.revokeObjectURL(url), 1200);
    };

    const exportPaintInFormat = (fmt) => {
      const f = String(fmt || studioUi.paintExportFmt || 'png').toLowerCase();
      const cnv = buildFlattenedCanvas();
      const stamp = new Date().toISOString().slice(0, 10);
      if (f === 'png') {
        const a = doc.createElement('a'); a.href = cnv.toDataURL('image/png'); a.download = 'paint-' + stamp + '.png'; a.click();
      } else if (f === 'jpg' || f === 'jpeg') {
        const a = doc.createElement('a'); a.href = cnv.toDataURL('image/jpeg', 0.92); a.download = 'paint-' + stamp + '.' + f; a.click();
      } else if (f === 'webp') {
        const a = doc.createElement('a'); a.href = cnv.toDataURL('image/webp', 0.92); a.download = 'paint-' + stamp + '.webp'; a.click();
      } else if (f === 'bmp') {
        triggerBlobDownload(buildBmpBlobFromCanvas(cnv), 'paint-' + stamp + '.bmp');
      } else if (f === 'ico') {
        triggerBlobDownload(buildIcoBlobFromCanvas(cnv), 'paint-' + stamp + '.ico');
      } else if (f === 'svg') {
        const escXml = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        const rasterOnly = doc.createElement('canvas');
        rasterOnly.width = cnv.width; rasterOnly.height = cnv.height;
        const rCtx = rasterOnly.getContext('2d');
        paintBgOntoCtx(rCtx, cnv.width, cnv.height);
        studioUi.paintLayers.forEach((lr) => { if (lr.visible) rCtx.drawImage(lr.canvas, 0, 0); });
        const vecItems = studioUi.paintElements.map((el) => {
          if (el.kind === 'image' && el.dataUrl) {
            return '<image href="' + escXml(el.dataUrl) + '" x="' + Math.round(el.x) + '" y="' + Math.round(el.y) + '" width="' + Math.round(el.w) + '" height="' + Math.round(el.h) + '"/>';
          }
          return '<text x="' + Math.round(el.x + 6) + '" y="' + Math.round(el.y + (el.fontSize || 20) + 4) + '" fill="' + escXml(el.color || '#000') + '" font-size="' + (el.fontSize || 20) + '" font-family="' + escXml(el.fontFamily || 'Segoe UI') + '">' + escXml(el.text || '') + '</text>';
        }).join('');
        const svgDoc = '<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="' + cnv.width + '" height="' + cnv.height + '" viewBox="0 0 ' + cnv.width + ' ' + cnv.height + '"><image href="' + rasterOnly.toDataURL('image/png') + '" width="' + cnv.width + '" height="' + cnv.height + '"/>' + vecItems + '</svg>';
        SP.DOM.downloadFile(svgDoc, 'paint-' + stamp + '.svg', 'image/svg+xml;charset=utf-8');
      } else if (f === 'json') {
        const proj = { version: '7.2.2', w: getW(), h: getH(), bg: studioUi.paintBg, layers: snapshotLayers(), elements: cloneElements(studioUi.paintElements).map((x) => { delete x._img; delete x._imgLoaded; return x; }) };
        SP.DOM.downloadFile(JSON.stringify(proj, null, 2), 'paint-project-' + stamp + '.sppaint.json', 'application/json;charset=utf-8');
      } else if (f === 'print') {
        const url = cnv.toDataURL('image/png');
        const htmlPrint = '<!DOCTYPE html><html lang="uk"><head><meta charset="UTF-8"><title>Друк Paint — StudyPlanner</title><style>@page{size:A4 landscape;margin:12mm;}body{margin:0;display:flex;flex-direction:column;align-items:center;font-family:Inter,Arial,sans-serif;}img{max-width:100%;max-height:85vh;border:1px solid #cbd5e1;border-radius:8px;}h3{margin:0 0 10px;}</style></head><body><h3>🎨 Малюнок / Дошка StudyPlanner (' + getW() + '×' + getH() + ')</h3><img src="' + url + '" alt="Paint"/></body></html>';
        if (SP.DOM && SP.DOM.printHtml) SP.DOM.printHtml(htmlPrint, 'paint-druk-' + stamp + '.html');
        else SP.DOM.downloadFile(htmlPrint, 'paint-druk-' + stamp + '.html', 'text/html;charset=utf-8');
      }
      toast('Експорт у форматі ' + f.toUpperCase() + ' виконано! 💾', false);
    };

    const activeLayer = () => studioUi.paintLayers[studioUi.activeLayerIdx] || studioUi.paintLayers[0];

    /* ---------- Швидка Scanline Flood Fill заливка з підтримкою контурів інших шарів ---------- */
    const normalizeHexColor = (hex) => {
      let c = String(hex || '#000000').replace('#', '').trim();
      if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
      return c.padEnd(6, '0').slice(0, 6);
    };

    const floodFillLayer = (startX, startY, hexColor, alphaPct) => {
      const lr = activeLayer();
      const lCtx = lr.canvas.getContext('2d');
      const w = getW();
      const hPx = getH();
      const sx = Math.max(0, Math.min(w - 1, Math.floor(startX)));
      const sy = Math.max(0, Math.min(hPx - 1, Math.floor(startY)));

      const cTmp = normalizeHexColor(hexColor);
      const fR = parseInt(cTmp.slice(0, 2), 16) || 0;
      const fG = parseInt(cTmp.slice(2, 4), 16) || 0;
      const fB = parseInt(cTmp.slice(4, 6), 16) || 0;
      const fA = Math.round(((alphaPct || 100) / 100) * 255);

      const img = lCtx.getImageData(0, 0, w, hPx);
      const data = img.data;
      const totalPx = w * hPx;
      const startPos = (sy * w + sx) * 4;

      // Якщо точка на активному шарі повністю прозора, але на інших видимих шарах є контури — обмежуємося їх межами
      let sampleData = data;
      if (data[startPos + 3] === 0 && studioUi.paintLayers.length > 1) {
        const compCanvas = doc.createElement('canvas');
        compCanvas.width = w;
        compCanvas.height = hPx;
        const cCtx = compCanvas.getContext('2d');
        studioUi.paintLayers.forEach((layerItem) => {
          if (layerItem.visible) cCtx.drawImage(layerItem.canvas, 0, 0);
        });
        sampleData = cCtx.getImageData(0, 0, w, hPx).data;
      }

      const tR = sampleData[startPos], tG = sampleData[startPos + 1], tB = sampleData[startPos + 2], tA = sampleData[startPos + 3];
      if (sampleData === data && Math.abs(tR - fR) < 4 && Math.abs(tG - fG) < 4 && Math.abs(tB - fB) < 4 && Math.abs(tA - fA) < 4) return;

      const tol = 34;
      const match = (pos) =>
        Math.abs(sampleData[pos] - tR) <= tol &&
        Math.abs(sampleData[pos + 1] - tG) <= tol &&
        Math.abs(sampleData[pos + 2] - tB) <= tol &&
        Math.abs(sampleData[pos + 3] - tA) <= tol;

      const visited = new Uint8Array(totalPx);
      const qx = new Int32Array(totalPx);
      const qy = new Int32Array(totalPx);
      let head = 0;
      let tail = 0;
      visited[sy * w + sx] = 1;
      qx[tail] = sx;
      qy[tail] = sy;
      tail++;

      while (head < tail) {
        const x = qx[head];
        const y = qy[head];
        head++;
        const pos = (y * w + x) * 4;
        data[pos] = fR;
        data[pos + 1] = fG;
        data[pos + 2] = fB;
        data[pos + 3] = fA;

        if (x > 0) {
          const nIdx = y * w + (x - 1);
          if (!visited[nIdx] && match(nIdx * 4)) { visited[nIdx] = 1; qx[tail] = x - 1; qy[tail] = y; tail++; }
        }
        if (x + 1 < w) {
          const nIdx = y * w + (x + 1);
          if (!visited[nIdx] && match(nIdx * 4)) { visited[nIdx] = 1; qx[tail] = x + 1; qy[tail] = y; tail++; }
        }
        if (y > 0) {
          const nIdx = (y - 1) * w + x;
          if (!visited[nIdx] && match(nIdx * 4)) { visited[nIdx] = 1; qx[tail] = x; qy[tail] = y - 1; tail++; }
        }
        if (y + 1 < hPx) {
          const nIdx = (y + 1) * w + x;
          if (!visited[nIdx] && match(nIdx * 4)) { visited[nIdx] = 1; qx[tail] = x; qy[tail] = y + 1; tail++; }
        }
      }

      lCtx.putImageData(img, 0, 0);
      redrawDisplay();
      pushUndoState();
    };

    /* ---------- Малювання всіх 11 фігур Windows 11 Paint ---------- */
    const drawShapeOnCtx = (targetCtx, shapeId, x1, y1, x2, y2, constrain) => {
      let dx = x2 - x1;
      let dy = y2 - y1;
      if (constrain && ['rect', 'roundrect', 'circle', 'triangle', 'diamond', 'star', 'heart'].indexOf(shapeId) !== -1) {
        const s = Math.max(Math.abs(dx), Math.abs(dy));
        dx = dx >= 0 ? s : -s;
        dy = dy >= 0 ? s : -s;
      }
      const rx = dx >= 0 ? x1 : x1 + dx;
      const ry = dy >= 0 ? y1 : y1 + dy;
      const rw = Math.abs(dx);
      const rh = Math.abs(dy);

      targetCtx.save();
      targetCtx.globalAlpha = Math.max(0.1, (studioUi.paintOpacity || 100) / 100);
      targetCtx.strokeStyle = studioUi.paintColor;
      targetCtx.fillStyle = studioUi.paintColor2;
      targetCtx.lineWidth = studioUi.paintSize;
      targetCtx.lineCap = 'round';
      targetCtx.lineJoin = 'round';

      const finishStrokeFill = () => {
        if (studioUi.paintShapeFill) targetCtx.fill();
        targetCtx.stroke();
      };

      targetCtx.beginPath();
      if (shapeId === 'line') {
        targetCtx.moveTo(x1, y1);
        targetCtx.lineTo(x1 + dx, y1 + dy);
        targetCtx.stroke();
      } else if (shapeId === 'curve') {
        targetCtx.moveTo(x1, y1);
        targetCtx.quadraticCurveTo((x1 + x1 + dx) / 2, y1 - Math.max(30, rh * 0.65), x1 + dx, y1 + dy);
        targetCtx.stroke();
      } else if (shapeId === 'arrow') {
        const tx = x1 + dx;
        const ty = y1 + dy;
        const ang = Math.atan2(ty - y1, tx - x1);
        const hLen = 14 + studioUi.paintSize * 1.4;
        targetCtx.moveTo(x1, y1);
        targetCtx.lineTo(tx, ty);
        targetCtx.moveTo(tx, ty);
        targetCtx.lineTo(tx - hLen * Math.cos(ang - Math.PI / 6), ty - hLen * Math.sin(ang - Math.PI / 6));
        targetCtx.moveTo(tx, ty);
        targetCtx.lineTo(tx - hLen * Math.cos(ang + Math.PI / 6), ty - hLen * Math.sin(ang + Math.PI / 6));
        targetCtx.stroke();
      } else if (shapeId === 'rect') {
        targetCtx.rect(rx, ry, rw, rh);
        finishStrokeFill();
      } else if (shapeId === 'roundrect') {
        const r = Math.min(18, rw / 4, rh / 4);
        targetCtx.moveTo(rx + r, ry);
        targetCtx.lineTo(rx + rw - r, ry);
        targetCtx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + r);
        targetCtx.lineTo(rx + rw, ry + rh - r);
        targetCtx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - r, ry + rh);
        targetCtx.lineTo(rx + r, ry + rh);
        targetCtx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - r);
        targetCtx.lineTo(rx, ry + r);
        targetCtx.quadraticCurveTo(rx, ry, rx + r, ry);
        finishStrokeFill();
      } else if (shapeId === 'circle') {
        targetCtx.ellipse(rx + rw / 2, ry + rh / 2, Math.max(2, rw / 2), Math.max(2, rh / 2), 0, 0, Math.PI * 2);
        finishStrokeFill();
      } else if (shapeId === 'triangle') {
        targetCtx.moveTo(rx + rw / 2, ry);
        targetCtx.lineTo(rx + rw, ry + rh);
        targetCtx.lineTo(rx, ry + rh);
        targetCtx.closePath();
        finishStrokeFill();
      } else if (shapeId === 'diamond') {
        targetCtx.moveTo(rx + rw / 2, ry);
        targetCtx.lineTo(rx + rw, ry + rh / 2);
        targetCtx.lineTo(rx + rw / 2, ry + rh);
        targetCtx.lineTo(rx, ry + rh / 2);
        targetCtx.closePath();
        finishStrokeFill();
      } else if (shapeId === 'star') {
        const cx = rx + rw / 2, cy = ry + rh / 2;
        const outerR = Math.min(rw, rh) / 2;
        const innerR = outerR * 0.42;
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 === 0 ? outerR : innerR;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          if (i === 0) targetCtx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
          else targetCtx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
        }
        targetCtx.closePath();
        finishStrokeFill();
      } else if (shapeId === 'callout') {
        const bw = Math.max(30, rw), bh = Math.max(24, rh * 0.78);
        targetCtx.rect(rx, ry, bw, bh);
        targetCtx.moveTo(rx + bw * 0.25, ry + bh);
        targetCtx.lineTo(rx + bw * 0.16, ry + rh);
        targetCtx.lineTo(rx + bw * 0.42, ry + bh);
        finishStrokeFill();
      } else if (shapeId === 'heart') {
        const topCurveH = rh * 0.3;
        targetCtx.moveTo(rx + rw / 2, ry + topCurveH);
        targetCtx.bezierCurveTo(rx + rw / 2, ry, rx, ry, rx, ry + topCurveH);
        targetCtx.bezierCurveTo(rx, ry + (rh + topCurveH) / 2, rx + rw / 2, ry + (rh + topCurveH) / 2, rx + rw / 2, ry + rh);
        targetCtx.bezierCurveTo(rx + rw / 2, ry + (rh + topCurveH) / 2, rx + rw, ry + (rh + topCurveH) / 2, rx + rw, ry + topCurveH);
        targetCtx.bezierCurveTo(rx + rw, ry, rx + rw / 2, ry, rx + rw / 2, ry + topCurveH);
        finishStrokeFill();
      }
      targetCtx.restore();
    };

    /* ---------- Copilot Швидкі Векторні Схеми ЦК F3 ---------- */
    const drawCopilotDiagram = (kind) => {
      const lCtx = activeLayer().canvas.getContext('2d');
      lCtx.save();
      lCtx.lineWidth = 2.5;
      lCtx.font = 'bold 14px Inter, Arial, sans-serif';
      const stroke = studioUi.paintBg === 'dark' || studioUi.paintBg === 'chalk' ? '#38bdf8' : '#1d4ed8';
      const txtCol = studioUi.paintBg === 'dark' || studioUi.paintBg === 'chalk' ? '#f8fafc' : '#0f172a';
      const boxFill = studioUi.paintBg === 'dark' || studioUi.paintBg === 'chalk' ? 'rgba(30,41,59,0.85)' : '#eff6ff';

      const drawBox = (x, y, w, hBox, lbl) => {
        lCtx.fillStyle = boxFill;
        lCtx.strokeStyle = stroke;
        lCtx.fillRect(x, y, w, hBox);
        lCtx.strokeRect(x, y, w, hBox);
        lCtx.fillStyle = txtCol;
        lCtx.textAlign = 'center';
        lCtx.fillText(lbl, x + w / 2, y + hBox / 2 + 5);
      };

      if (kind === 'lan') {
        drawBox(380, 60, 200, 56, '☁️ ISP / Інтернет');
        drawBox(380, 180, 200, 56, '🌐 Router R1 (.1.1)');
        drawBox(160, 320, 180, 56, '🔀 Switch SW-A');
        drawBox(620, 320, 180, 56, '🔀 Switch SW-B');
        lCtx.strokeStyle = stroke;
        lCtx.beginPath();
        lCtx.moveTo(480, 116); lCtx.lineTo(480, 180);
        lCtx.moveTo(440, 236); lCtx.lineTo(250, 320);
        lCtx.moveTo(520, 236); lCtx.lineTo(710, 320);
        lCtx.stroke();
      } else if (kind === 'os') {
        drawBox(220, 65, 520, 72, 'User Space: Програми • Word • StudyPlanner');
        drawBox(220, 185, 520, 58, 'System Call Interface (POSIX / Win32 API)');
        drawBox(220, 295, 520, 76, 'Kernel Space: Планувальник • Пам’ять • Файли');
        drawBox(220, 415, 520, 56, 'Hardware: CPU • RAM • NVMe • NIC');
      } else if (kind === 'flow') {
        drawBox(390, 55, 180, 50, '▶ ПОЧАТОК');
        drawBox(350, 155, 260, 55, 'Умова: Перевірка балу ≥ 60');
        drawBox(140, 290, 210, 55, '✅ Зараховано (A–E)');
        drawBox(610, 290, 210, 55, '🔁 Консультація (FX)');
        lCtx.strokeStyle = stroke;
        lCtx.beginPath();
        lCtx.moveTo(480, 105); lCtx.lineTo(480, 155);
        lCtx.moveTo(420, 210); lCtx.lineTo(245, 290);
        lCtx.moveTo(540, 210); lCtx.lineTo(715, 290);
        lCtx.stroke();
      } else {
        const w = getW(), hPx = getH();
        lCtx.strokeStyle = stroke;
        lCtx.beginPath();
        lCtx.moveTo(w / 2, 30); lCtx.lineTo(w / 2, hPx - 30);
        lCtx.moveTo(40, hPx / 2); lCtx.lineTo(w - 40, hPx / 2);
        lCtx.stroke();
        lCtx.fillStyle = txtCol;
        lCtx.fillText('Y', w / 2 + 14, 46);
        lCtx.fillText('X', w - 50, hPx / 2 - 10);
      }
      lCtx.restore();
      redrawDisplay();
      pushUndoState();
      toast('Схему Copilot додано на активний шар ✨', false);
    };

    /* ---------- Трансформації зображення (Поворот зі зміною розміру / Віддзеркалення / Фільтри) ---------- */
    let applyZoom = null;
    /* ---------- v7.3.2: Ефекти та корекція зображення (живий перегляд на активному шарі) ---------- */
    const openPaintEffects = () => {
      const LM = SP.TeacherLms;
      const lr = activeLayer();
      const w = getW(), hPx = getH();
      const original = doc.createElement('canvas'); original.width = w; original.height = hPx;
      original.getContext('2d').drawImage(lr.canvas, 0, 0);
      const st = { bright: 100, contrast: 100, sat: 100, hue: 0, blur: 0, preset: 'none', pixel: 1, vignette: 0 };
      const PRESETS = [
        ['none', 'Без фільтра'], ['gray', 'Ч/Б'], ['sepia', 'Сепія'], ['invert', 'Негатив'], ['vintage', 'Вінтаж'],
        ['winter', '❄️ Зимовий'], ['warm', '🔥 Теплий'], ['vivid', 'Яскравий'], ['noir', 'Нуар'], ['edges', 'Контур'], ['emboss', 'Тиснення'], ['snow', '🌨 Сніг поверх']
      ];
      const cssFilter = () => {
        let f = 'brightness(' + st.bright + '%) contrast(' + st.contrast + '%) saturate(' + st.sat + '%) hue-rotate(' + st.hue + 'deg)' + (st.blur ? ' blur(' + st.blur + 'px)' : '');
        const pre = { gray: ' grayscale(100%)', sepia: ' sepia(90%)', invert: ' invert(100%)', vintage: ' sepia(45%) contrast(110%) saturate(80%) brightness(105%)', winter: ' saturate(75%) hue-rotate(185deg) brightness(108%)', warm: ' sepia(25%) saturate(140%) hue-rotate(-12deg)', vivid: ' saturate(170%) contrast(115%)', noir: ' grayscale(100%) contrast(150%) brightness(90%)' }[st.preset] || '';
        return f + pre;
      };
      const convolve = (ctx, kernel, bias) => {
        const src = ctx.getImageData(0, 0, w, hPx); const out = ctx.createImageData(w, hPx); const d = src.data; const o = out.data;
        for (let y = 0; y < hPx; y++) for (let x = 0; x < w; x++) {
          let r = 0, g = 0, b = 0; const i = (y * w + x) * 4;
          for (let ky = -1; ky <= 1; ky++) for (let kx = -1; kx <= 1; kx++) {
            const yy = Math.min(hPx - 1, Math.max(0, y + ky)); const xx = Math.min(w - 1, Math.max(0, x + kx)); const j = (yy * w + xx) * 4; const k = kernel[(ky + 1) * 3 + kx + 1];
            r += d[j] * k; g += d[j + 1] * k; b += d[j + 2] * k;
          }
          o[i] = Math.min(255, Math.max(0, r + bias)); o[i + 1] = Math.min(255, Math.max(0, g + bias)); o[i + 2] = Math.min(255, Math.max(0, b + bias)); o[i + 3] = d[i + 3];
        }
        ctx.putImageData(out, 0, 0);
      };
      const render = (target, srcCanvas) => {
        const src = srcCanvas || original;
        const ctx = target.getContext('2d');
        ctx.save(); ctx.clearRect(0, 0, w, hPx);
        ctx.filter = cssFilter();
        if (st.pixel > 1) {
          const sw = Math.max(1, Math.round(w / st.pixel)), sh = Math.max(1, Math.round(hPx / st.pixel));
          const t = doc.createElement('canvas'); t.width = sw; t.height = sh; t.getContext('2d').drawImage(src, 0, 0, sw, sh);
          ctx.imageSmoothingEnabled = false; ctx.drawImage(t, 0, 0, w, hPx);
        } else ctx.drawImage(src, 0, 0);
        ctx.restore();
        if (st.preset === 'edges') { convolve(ctx, [-1, -1, -1, -1, 8, -1, -1, -1, -1], 0); }
        if (st.preset === 'emboss') { convolve(ctx, [-2, -1, 0, -1, 1, 1, 0, 1, 2], 0); }
        if (st.vignette > 0) {
          const g = ctx.createRadialGradient(w / 2, hPx / 2, Math.min(w, hPx) * 0.25, w / 2, hPx / 2, Math.max(w, hPx) * 0.72);
          g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + (st.vignette / 100) + ')');
          ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = g; ctx.fillRect(0, 0, w, hPx); ctx.restore();
        }
        if (st.preset === 'snow') {
          let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
          ctx.save(); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(191,219,254,.9)'; ctx.shadowBlur = 4;
          const n = Math.round(w * hPx / 2600);
          for (let i = 0; i < n; i++) { const r = rnd() * 2.6 + 0.6; ctx.globalAlpha = 0.55 + rnd() * 0.45; ctx.beginPath(); ctx.arc(rnd() * w, rnd() * hPx, r, 0, Math.PI * 2); ctx.fill(); }
          ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.moveTo(0, hPx); for (let x = 0; x <= w; x += 24) ctx.lineTo(x, hPx - 10 - Math.sin(x / 60) * 6 - rnd() * 4); ctx.lineTo(w, hPx); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      };
      let raf = 0;
      const live = () => { global.cancelAnimationFrame(raf); raf = global.requestAnimationFrame(() => { render(lr.canvas); redrawDisplay(); }); };
      const slider = (key, label, min, max, unit) => {
        const out = h('b', { text: st[key] + unit });
        const inp = h('input', { type: 'range', min: String(min), max: String(max), value: String(st[key]) });
        inp.addEventListener('input', () => { st[key] = Number(inp.value); out.textContent = st[key] + unit; live(); });
        return h('label', { class: 'pfx-row' }, [h('span', { text: label }), inp, out]);
      };
      const presetHost = h('div', { class: 'pfx-presets' });
      const thumbW = 92; const thumbH = Math.max(40, Math.round(thumbW * hPx / w));
      // Демо-сцена для мініатюр (небо, сонце, пагорби, хатка), щоб було видно характер кожного фільтра
      const demo = doc.createElement('canvas'); demo.width = w; demo.height = hPx;
      (() => {
        const g = demo.getContext('2d');
        const sky = g.createLinearGradient(0, 0, 0, hPx); sky.addColorStop(0, '#38bdf8'); sky.addColorStop(1, '#fde68a'); g.fillStyle = sky; g.fillRect(0, 0, w, hPx);
        g.fillStyle = '#facc15'; g.beginPath(); g.arc(w * 0.78, hPx * 0.28, Math.min(w, hPx) * 0.12, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#16a34a'; g.beginPath(); g.moveTo(0, hPx * 0.72); g.quadraticCurveTo(w * 0.3, hPx * 0.5, w * 0.6, hPx * 0.7); g.quadraticCurveTo(w * 0.85, hPx * 0.82, w, hPx * 0.66); g.lineTo(w, hPx); g.lineTo(0, hPx); g.fill();
        g.fillStyle = '#dc2626'; g.fillRect(w * 0.2, hPx * 0.5, w * 0.16, hPx * 0.2); g.fillStyle = '#7c2d12'; g.beginPath(); g.moveTo(w * 0.18, hPx * 0.5); g.lineTo(w * 0.28, hPx * 0.38); g.lineTo(w * 0.38, hPx * 0.5); g.fill();
        g.fillStyle = '#1e3a8a'; g.fillRect(w * 0.26, hPx * 0.56, w * 0.04, hPx * 0.06);
      })();
      const paintPresets = () => {
        presetHost.textContent = '';
        const keep = st.preset;
        PRESETS.forEach((pr) => {
          const c = doc.createElement('canvas'); c.width = w; c.height = hPx;
          st.preset = pr[0]; render(c, demo);
          const tc = doc.createElement('canvas'); tc.width = thumbW; tc.height = thumbH; const tg = tc.getContext('2d'); tg.fillStyle = '#fff'; tg.fillRect(0, 0, thumbW, thumbH); tg.drawImage(c, 0, 0, thumbW, thumbH);
          presetHost.appendChild(h('button', { type: 'button', class: 'pfx-preset' + (keep === pr[0] ? ' is-on' : ''), onclick: (e) => { st.preset = pr[0]; presetHost.querySelectorAll('.pfx-preset').forEach((b) => b.classList.remove('is-on')); e.currentTarget.classList.add('is-on'); live(); } }, [tc, h('span', { text: pr[1] })]));
        });
        st.preset = keep;
      };
      paintPresets();
      const restore = () => { const ctx = lr.canvas.getContext('2d'); ctx.clearRect(0, 0, w, hPx); ctx.drawImage(original, 0, 0); redrawDisplay(); };
      if (!LM || !LM.modal) { toast('Модуль діалогів не завантажено', true); return; }
      LM.modal('✨ Ефекти та корекція • шар «' + lr.name + '»', [
        h('div', { class: 'pfx-lbl', text: 'Готові фільтри' }), presetHost,
        h('div', { class: 'pfx-lbl', text: 'Корекція' }),
        slider('bright', '☀️ Яскравість', 20, 200, '%'), slider('contrast', '◐ Контраст', 20, 200, '%'), slider('sat', '🎨 Насиченість', 0, 250, '%'),
        slider('hue', '🌈 Відтінок', -180, 180, '°'), slider('blur', '💧 Розмиття', 0, 12, ' px'), slider('pixel', '▦ Пікселізація', 1, 30, '×'), slider('vignette', '◎ Віньєтка', 0, 90, '%'),
        h('p', { class: 'pfx-hint', text: 'Зміни видно одразу на полотні. «Застосувати» зберігає їх (Ctrl+Z — скасувати), «Скасувати» повертає як було.' })
      ], [
        { label: 'Скинути', onClick: () => { restore(); global.setTimeout(openPaintEffects, 0); return true; } },
        { label: 'Скасувати', onClick: () => { restore(); return true; } },
        { label: '✨ Застосувати', primary: true, onClick: () => { render(lr.canvas); redrawDisplay(); pushUndoState(); toast('Ефект застосовано до шару «' + lr.name + '» ✨', false); return true; } }
      ]);
      // Вікно праворуч, без затемнення — полотно лишається видимим для живого перегляду
      const ovs = doc.querySelectorAll('.lms-modal-ov'); const ov = ovs[ovs.length - 1];
      if (ov) ov.classList.add('pfx-docked');
      const cv = doc.querySelector('.w11-paint-shell canvas'); if (cv && cv.scrollIntoView) cv.scrollIntoView({ block: 'center', behavior: 'smooth' });
    };

    const transformActiveLayer = (mode) => {
      const lr = activeLayer();
      const w = getW(), hPx = getH();

      if (mode === 'rotR' || mode === 'rotL') {
        const nw = hPx, nh = w;
        const rotatedLayers = studioUi.paintLayers.map((layerItem) => {
          const nl = makeOffscreenLayer(layerItem.name, nw, nh);
          nl.id = layerItem.id;
          nl.visible = layerItem.visible;
          const nCtx = nl.canvas.getContext('2d');
          nCtx.save();
          nCtx.translate(nw / 2, nh / 2);
          nCtx.rotate(mode === 'rotR' ? Math.PI / 2 : -Math.PI / 2);
          nCtx.drawImage(layerItem.canvas, -w / 2, -hPx / 2);
          nCtx.restore();
          return nl;
        });
        studioUi.paintWidth = nw;
        studioUi.paintHeight = nh;
        studioUi.paintLayers = rotatedLayers;
        selRect = null;
        sizeStatusEl.textContent = '📐 ' + nw + ' × ' + nh + ' пкс';
        if (applyZoom) applyZoom(studioUi.paintZoom);
        redrawDisplay();
        pushUndoState();
        toast('Повернуто на 90° (' + nw + '×' + nh + ') ↻', false);
        return;
      }

      const tmp = doc.createElement('canvas');
      tmp.width = w; tmp.height = hPx;
      tmp.getContext('2d').drawImage(lr.canvas, 0, 0);
      const ctx = lr.canvas.getContext('2d');

      if (mode === 'fliph' || mode === 'flipv') {
        ctx.clearRect(0, 0, w, hPx);
        ctx.save();
        ctx.translate(mode === 'fliph' ? w : 0, mode === 'flipv' ? hPx : 0);
        ctx.scale(mode === 'fliph' ? -1 : 1, mode === 'flipv' ? -1 : 1);
        ctx.drawImage(tmp, 0, 0);
        ctx.restore();
      } else if (mode === 'gray' || mode === 'invert') {
        const img = ctx.getImageData(0, 0, w, hPx);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          if (mode === 'invert') { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; }
          else { const g = Math.round(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114); d[i] = d[i + 1] = d[i + 2] = g; }
        }
        ctx.putImageData(img, 0, 0);
      }
      redrawDisplay();
      pushUndoState();
    };

    /* ---------- Інтерактивні посилання статус-бару, шарів та галереї ---------- */
    const coordsStatusEl = h('span', { class: 'w11-sb-item', text: '✛ 0, 0 пкс' });
    const sizeStatusEl = h('span', { class: 'w11-sb-item', text: '📐 ' + getW() + ' × ' + getH() + ' пкс' });
    const selStatusEl = h('span', { class: 'w11-sb-item', text: '' });
    const zoomLblEl = h('span', { class: 'w11-sb-item', text: studioUi.paintZoom + '%' });
    const toolBtnsMap = {};
    const swatchBtns = [];
    const col1Btn = h('button', { type: 'button', class: 'w11-active-col is-c1', title: 'Колір 1 (Ліва кнопка миші / Контур)', style: 'background:' + studioUi.paintColor + ';' });
    const col2Btn = h('button', { type: 'button', class: 'w11-active-col is-c2', title: 'Колір 2 (Права кнопка миші / Фон)', style: 'background:' + studioUi.paintColor2 + ';' });
    let activeColorSlot = 1;

    col1Btn.addEventListener('click', () => { activeColorSlot = 1; col1Btn.classList.add('is-selected'); col2Btn.classList.remove('is-selected'); colPickerInp.value = studioUi.paintColor; });
    col2Btn.addEventListener('click', () => { activeColorSlot = 2; col2Btn.classList.add('is-selected'); col1Btn.classList.remove('is-selected'); colPickerInp.value = studioUi.paintColor2; });
    col1Btn.classList.add('is-selected');

    const colPickerInp = h('input', { type: 'color', value: studioUi.paintColor, title: 'Палітра довільного кольору', style: 'width:28px;height:28px;padding:1px;border-radius:6px;cursor:pointer;' });
    const applyColorPick = (hex, explicitSlot) => {
      const slot = explicitSlot || activeColorSlot;
      if (slot === 2) {
        studioUi.paintColor2 = hex;
        col2Btn.style.background = hex;
      } else {
        studioUi.paintColor = hex;
        col1Btn.style.background = hex;
      }
      if (!explicitSlot || explicitSlot === activeColorSlot) colPickerInp.value = hex;
      swatchBtns.forEach((sb) => sb.el.classList.toggle('is-active', sb.hex.toLowerCase() === hex.toLowerCase()));
    };
    colPickerInp.addEventListener('input', () => applyColorPick(colPickerInp.value));

    const swapColorsBtn = h('button', {
      type: 'button',
      class: 'w11-swap-btn',
      title: 'Поміняти місцями Колір 1 та Колір 2',
      text: '⇄',
      onclick: () => {
        const tmp = studioUi.paintColor;
        studioUi.paintColor = studioUi.paintColor2;
        studioUi.paintColor2 = tmp;
        col1Btn.style.background = studioUi.paintColor;
        col2Btn.style.background = studioUi.paintColor2;
        colPickerInp.value = activeColorSlot === 2 ? studioUi.paintColor2 : studioUi.paintColor;
      }
    });

    const selectTool = (id) => {
      studioUi.paintTool = id;
      Object.keys(toolBtnsMap).forEach((k) => toolBtnsMap[k].classList.toggle('is-active', k === id));
      if (id !== 'select' && selRect) { selRect = null; selStatusEl.textContent = ''; if (typeof syncSelCtxBar === 'function') syncSelCtxBar(); redrawDisplay(); }
    };

    const mkToolBtn = (id, icon, title) => {
      const b = h('button', {
        type: 'button',
        class: 'w11-tool-btn' + (studioUi.paintTool === id ? ' is-active' : ''),
        title: title,
        text: icon,
        onclick: () => selectTool(id)
      });
      toolBtnsMap[id] = b;
      return b;
    };

    /* ---------- Панель шарів праворуч (Layers) ---------- */
    const layersHost = h('aside', { class: 'w11-layers-pane', style: studioUi.showLayersPane ? '' : 'display:none;' });
    const renderLayersList = () => {
      layersHost.textContent = '';
      layersHost.appendChild(h('div', { class: 'w11-layers-head' }, [
        h('strong', { text: '📑 Шари (' + studioUi.paintLayers.length + ')' }),
        h('div', { style: 'display:flex; gap:4px;' }, [
          h('button', {
            type: 'button', class: 'w11-mini-act', title: 'Додати новий прозорий шар', text: '＋',
            onclick: () => {
              if (studioUi.paintLayers.length >= 6) { toast('Максимум 6 шарів', true); return; }
              studioUi.paintLayers.push(makeOffscreenLayer('Шар ' + (studioUi.paintLayers.length + 1), getW(), getH()));
              studioUi.activeLayerIdx = studioUi.paintLayers.length - 1;
              pushUndoState();
              renderLayersList();
              redrawDisplay();
            }
          }),
          h('button', {
            type: 'button', class: 'w11-mini-act', title: 'Злити всі видимі шари в один', text: '⧉',
            onclick: () => {
              if (studioUi.paintLayers.length <= 1) return;
              const merged = makeOffscreenLayer('Шар 1 (Об’єднано)', getW(), getH());
              const mCtx = merged.canvas.getContext('2d');
              studioUi.paintLayers.forEach((lr) => { if (lr.visible) mCtx.drawImage(lr.canvas, 0, 0); });
              studioUi.paintLayers = [merged];
              studioUi.activeLayerIdx = 0;
              pushUndoState();
              renderLayersList();
              redrawDisplay();
              toast('Шари об’єднано ⧉', false);
            }
          })
        ])
      ]));

      const listWrap = h('div', { class: 'w11-layers-list' });
      // Показуємо шари зверху донизу як у Windows 11 Paint
      for (let i = studioUi.paintLayers.length - 1; i >= 0; i--) {
        const lr = studioUi.paintLayers[i];
        const isAct = i === studioUi.activeLayerIdx;
        listWrap.appendChild(h('div', {
          class: 'w11-layer-card' + (isAct ? ' is-active' : ''),
          onclick: () => { studioUi.activeLayerIdx = i; renderLayersList(); redrawDisplay(); }
        }, [
          h('div', { style: 'display:flex; align-items:center; gap:6px; min-width:0; flex:1;' }, [
            h('button', {
              type: 'button', class: 'w11-mini-act', title: lr.visible ? 'Сховати шар' : 'Показати шар',
              text: lr.visible ? '👁️' : '🚫',
              onclick: (e) => { e.stopPropagation(); lr.visible = !lr.visible; redrawDisplay(); renderLayersList(); }
            }),
            h('span', { class: 'w11-layer-name', text: lr.name })
          ]),
          h('div', { style: 'display:flex; gap:2px;' }, [
            i < studioUi.paintLayers.length - 1 ? h('button', {
              type: 'button', class: 'w11-mini-act', title: 'Підняти вище', text: '▲',
              onclick: (e) => {
                e.stopPropagation();
                const tmp = studioUi.paintLayers[i + 1];
                studioUi.paintLayers[i + 1] = lr;
                studioUi.paintLayers[i] = tmp;
                if (studioUi.activeLayerIdx === i) studioUi.activeLayerIdx = i + 1;
                pushUndoState(); redrawDisplay(); renderLayersList();
              }
            }) : null,
            studioUi.paintLayers.length > 1 ? h('button', {
              type: 'button', class: 'w11-mini-act', title: 'Видалити шар', text: '✕',
              onclick: (e) => {
                e.stopPropagation();
                studioUi.paintLayers.splice(i, 1);
                studioUi.activeLayerIdx = Math.max(0, Math.min(studioUi.activeLayerIdx, studioUi.paintLayers.length - 1));
                pushUndoState(); redrawDisplay(); renderLayersList();
              }
            }) : null
          ])
        ]));
      }
      layersHost.appendChild(listWrap);
    };
    renderLayersList();

    /* ---------- Галерея збережених малюнків ---------- */
    const galleryHost = h('div', { class: 'w11-gallery-strip' });
    const renderGallery = () => {
      galleryHost.textContent = '';
      if (!store.savedSketches.length) return;
      galleryHost.appendChild(h('strong', { style: 'font-size:0.8rem; color:#cbd5e1; display:block; margin-bottom:6px;', text: '🖼️ Збережені роботи та схеми (' + store.savedSketches.length + '):' }));
      const skOrder = studioCourse ? store.savedSketches.filter((x) => x.courseId === studioCourse.id).concat(store.savedSketches.filter((x) => x.courseId !== studioCourse.id)) : store.savedSketches;
      galleryHost.appendChild(h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap;' }, skOrder.map((sk) =>
        h('div', { class: 'w11-sketch-thumb' + (studioCourse && sk.courseId === studioCourse.id ? ' is-course' : '') }, [
          h('img', { src: sk.dataUrl, alt: sk.title, title: 'Клік — перегляд, кнопка ↓ — завантажити на полотно', onclick: () => SP.DOM.showLightbox(sk.dataUrl, sk.title) }),
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:4px; margin-top:4px;' }, [
            h('button', {
              type: 'button', class: 'w11-mini-act', title: 'Відкрити в поточному шарі', text: '📂',
              onclick: () => {
                const img = new global.Image();
                img.onload = () => {
                  const ctx = activeLayer().canvas.getContext('2d');
                  ctx.drawImage(img, 0, 0, getW(), getH());
                  redrawDisplay(); pushUndoState();
                  toast('Завантажено «' + sk.title + '» на активний шар!', false);
                };
                img.src = sk.dataUrl;
              }
            }),
            h('span', { style: 'font-size:0.7rem; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;', text: sk.title }),
            h('button', {
              type: 'button', class: 'w11-mini-act', title: 'Видалити', text: '✕',
              onclick: () => {
                store.savedSketches = store.savedSketches.filter((x) => x.id !== sk.id);
                storage.setTeacherStudio(store);
                renderGallery();
              }
            })
          ])
        ])
      )));
    };
    renderGallery();

    /* ---------- Завантаження фото / проєкту .JSON з ПК та вставка елементів ---------- */
    let syncElemBar = () => {};
    let syncRestoreBtn = () => {};

    const addPaintElement = (spec) => {
      const el = Object.assign({
        id: SP.newId('pel-'),
        kind: 'text',
        x: Math.round(getW() * 0.25),
        y: Math.round(getH() * 0.28),
        w: 240,
        h: 72,
        text: 'Новий текст',
        fontFamily: studioUi.paintFontFamily,
        fontSize: studioUi.paintFontSize,
        bold: studioUi.paintFontBold,
        italic: studioUi.paintFontItalic,
        color: studioUi.paintColor,
        bg: studioUi.paintElemBg,
        opacity: 100,
        rotDeg: 0,
        crop: { l: 0, t: 0, r: 0, b: 0 }
      }, spec || {});
      studioUi.paintElements.push(el);
      studioUi.selectedElemId = el.id;
      if (el.kind === 'image') syncElementImage(el);
      redrawDisplay();
      pushUndoState();
      syncElemBar();
      syncRestoreBtn();
      return el;
    };

    const insertImageDataUrlAsElement = (dataUrl, label) => {
      const img = new global.Image();
      img.onload = () => {
        const maxW = Math.max(180, getW() * 0.56);
        const maxH = Math.max(140, getH() * 0.56);
        const ratio = Math.min(maxW / Math.max(1, img.width), maxH / Math.max(1, img.height), 1);
        const dw = Math.max(80, Math.round(img.width * ratio));
        const dh = Math.max(60, Math.round(img.height * ratio));
        addPaintElement({
          kind: 'image',
          dataUrl: dataUrl,
          _img: img,
          _imgLoaded: true,
          x: Math.round((getW() - dw) / 2),
          y: Math.round((getH() - dh) / 2),
          w: dw,
          h: dh,
          bg: 'transparent',
          text: label || 'Зображення'
        });
        selectTool('select');
        toast('Зображення додано як елемент! Рухайте, змінюйте розмір або обрізайте ✂️', false);
      };
      img.src = dataUrl;
    };

    const openImgInp = h('input', { type: 'file', accept: 'image/*,.json,.sppaint.json', style: 'display:none;' });
    openImgInp.addEventListener('change', () => {
      const f = openImgInp.files && openImgInp.files[0];
      if (!f) return;
      const r = new FileReader();
      if (/\.json$/i.test(f.name)) {
        r.onload = (ev) => {
          try {
            const proj = JSON.parse(String(ev.target.result || '{}'));
            if (proj && Array.isArray(proj.layers)) {
              studioUi.paintBg = proj.bg || 'white';
              restoreLayerSnapshot(proj, () => {
                renderLayersList();
                sizeStatusEl.textContent = '📐 ' + getW() + ' × ' + getH() + ' пкс';
                applyZoom(studioUi.paintZoom);
                redrawDisplay();
                syncElemBar();
                pushUndoState();
                toast('Проєкт Paint (.sppaint.json) відновлено! 📦', false);
              });
            }
          } catch (_) {
            toast('Не вдалося прочитати .JSON проєкт Paint', true);
          }
        };
        r.readAsText(f);
      } else {
        r.onload = (ev) => insertImageDataUrlAsElement(ev.target.result, f.name);
        r.readAsDataURL(f);
      }
      openImgInp.value = '';
    });

    const resizeCanvasTo = (nw, nh) => {
      const targetW = Math.max(120, Math.min(2000, Math.round(nw)));
      const targetH = Math.max(100, Math.min(1400, Math.round(nh)));
      const oldLayers = snapshotLayers();
      studioUi.paintWidth = targetW;
      studioUi.paintHeight = targetH;
      const next = oldLayers.map((ol) => makeOffscreenLayer(ol.name, targetW, targetH));
      let rem = oldLayers.length;
      const finishResize = () => {
        rem--;
        if (rem <= 0) {
          studioUi.paintLayers = next;
          sizeStatusEl.textContent = '📐 ' + targetW + ' × ' + targetH + ' пкс';
          if (applyZoom) applyZoom(studioUi.paintZoom);
          redrawDisplay();
          pushUndoState();
        }
      };
      if (rem === 0) {
        studioUi.paintLayers = [makeOffscreenLayer('Шар 1 (Основний)', targetW, targetH)];
        sizeStatusEl.textContent = '📐 ' + targetW + ' × ' + targetH + ' пкс';
        if (applyZoom) applyZoom(studioUi.paintZoom);
        redrawDisplay();
        pushUndoState();
        return;
      }
      oldLayers.forEach((ol, idx) => {
        next[idx].id = ol.id; next[idx].visible = ol.visible;
        const img = new global.Image();
        img.onload = () => {
          next[idx].canvas.getContext('2d').drawImage(img, 0, 0);
          finishResize();
        };
        img.onerror = finishResize;
        img.src = ol.dataUrl;
      });
    };

    /* ---------- Взаємодія миші/тачу/стилусу + вбудований Text Input поверх полотна ---------- */
    const stageWrap = h('div', { class: 'w11-stage-wrap' });
    const inlineTextWrap = h('div', { class: 'w11-inline-text-wrap', style: 'display:none;' });
    const inlineTextBox = h('input', {
      type: 'text',
      class: 'w11-canvas-inline-text',
      placeholder: 'Введіть текст і натисніть Enter...'
    });
    const inlineTextOkBtn = h('button', {
      type: 'button',
      class: 'w11-chip-btn is-primary',
      text: '✓',
      title: 'Закріпити текст на полотні (Enter)'
    });
    inlineTextWrap.appendChild(inlineTextBox);
    inlineTextWrap.appendChild(inlineTextOkBtn);
    let textTargetPt = null;
    let textOpenedAt = 0;

    const commitCanvasText = () => {
      if (inlineTextWrap.style.display === 'none' || !textTargetPt) return;
      const txt = inlineTextBox.value.trim();
      inlineTextWrap.style.display = 'none';
      inlineTextBox.value = '';
      if (txt) {
        const estW = Math.max(180, Math.min(getW() - 20, txt.length * Math.round((studioUi.paintFontSize || 22) * 0.62) + 32));
        const estH = Math.max(46, Math.round((studioUi.paintFontSize || 22) * 1.9));
        addPaintElement({
          kind: 'text',
          x: Math.max(6, Math.min(getW() - estW - 6, Math.round(textTargetPt.x))),
          y: Math.max(6, Math.min(getH() - estH - 6, Math.round(textTargetPt.y))),
          w: estW,
          h: estH,
          text: txt,
          fontFamily: studioUi.paintFontFamily,
          fontSize: Math.max(14, studioUi.paintFontSize || Math.round(14 + studioUi.paintSize * 1.6)),
          color: drawStrokeColor || studioUi.paintColor,
          bg: studioUi.paintElemBg
        });
      }
      textTargetPt = null;
    };
    inlineTextOkBtn.addEventListener('pointerdown', (e) => e.preventDefault());
    inlineTextOkBtn.addEventListener('click', commitCanvasText);
    inlineTextBox.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); commitCanvasText(); }
      if (e.key === 'Escape') { inlineTextWrap.style.display = 'none'; inlineTextBox.value = ''; textTargetPt = null; }
    });
    inlineTextBox.addEventListener('blur', () => {
      if (Date.now() - textOpenedAt < 180) return;
      global.setTimeout(() => {
        if (doc.activeElement !== inlineTextOkBtn) commitCanvasText();
      }, 60);
    });

    const selCtxBar = h('div', { class: 'w11-sel-ctx-bar', style: 'display:none;' });
    const syncSelCtxBar = () => {
      if (selRect && selRect.w >= 4 && selRect.h >= 4) {
        selCtxBar.style.display = 'flex';
      } else {
        selCtxBar.style.display = 'none';
      }
    };

    const hitTestElement = (px, py) => {
      for (let i = studioUi.paintElements.length - 1; i >= 0; i--) {
        const el = studioUi.paintElements[i];
        const ew = Math.max(24, el.w || 180);
        const eh = Math.max(24, el.h || 60);
        if (el.id === studioUi.selectedElemId) {
          if (px >= el.x + ew - 10 && px <= el.x + ew + 12 && py >= el.y + eh - 10 && py <= el.y + eh + 12) {
            return { el: el, handle: 'resize' };
          }
        }
        if (px >= el.x && px <= el.x + ew && py >= el.y && py <= el.y + eh) {
          return { el: el, handle: 'move' };
        }
      }
      return null;
    };

    let drawing = false;
    let dragElemMode = null; // null | 'move' | 'resize'
    let dragElemRef = null;
    let dragElOrigX = 0; let dragElOrigY = 0; let dragElOrigW = 0; let dragElOrigH = 0;
    let drawStrokeColor = null;
    let startX = 0; let startY = 0;
    let lastX = 0; let lastY = 0;
    let shapeBackupImg = null;

    const getCanvasCoords = (ev) => {
      const rect = displayCanvas.getBoundingClientRect();
      const cx = ev.touches && ev.touches[0] ? ev.touches[0].clientX : ev.clientX;
      const cy = ev.touches && ev.touches[0] ? ev.touches[0].clientY : ev.clientY;
      return {
        x: Math.max(0, Math.min(getW(), ((cx - rect.left) / Math.max(1, rect.width)) * getW())),
        y: Math.max(0, Math.min(getH(), ((cy - rect.top) / Math.max(1, rect.height)) * getH()))
      };
    };

    const zoomSlider = h('input', { type: 'range', min: '25', max: '200', step: '5', value: String(studioUi.paintZoom), style: 'width:90px;' });
    applyZoom = (val) => {
      studioUi.paintZoom = Math.max(25, Math.min(200, Math.round(val)));
      zoomSlider.value = String(studioUi.paintZoom);
      zoomLblEl.textContent = studioUi.paintZoom + '%';
      const scale = studioUi.paintZoom / 100;
      displayCanvas.style.width = Math.round(getW() * scale) + 'px';
      displayCanvas.style.height = Math.round(getH() * scale) + 'px';
    };
    zoomSlider.addEventListener('input', () => applyZoom(Number(zoomSlider.value) || 100));

    const drawFreehandSegment = (ctx, xA, yA, xB, yB, strokeCol) => {
      const sz = studioUi.paintSize;
      ctx.save();
      if (studioUi.paintTool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineCap = 'round';
        ctx.lineWidth = sz * 2.6;
        ctx.beginPath();
        ctx.moveTo(xA, yA);
        ctx.lineTo(xB, yB);
        ctx.stroke();
        ctx.restore();
        return;
      }

      const col = strokeCol || studioUi.paintColor;
      const alphaBase = Math.max(0.1, (studioUi.paintOpacity || 100) / 100);
      ctx.strokeStyle = col;
      ctx.fillStyle = col;

      if (studioUi.paintBrushKind === 'spray') {
        ctx.globalAlpha = alphaBase * 0.55;
        const count = Math.max(10, sz * 4);
        const rad = sz * 2.2;
        for (let i = 0; i < count; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * rad;
          ctx.fillRect(xB + Math.cos(a) * r, yB + Math.sin(a) * r, 1.5, 1.5);
        }
      } else if (studioUi.paintBrushKind === 'calligraphy') {
        ctx.globalAlpha = alphaBase;
        ctx.lineWidth = Math.max(1, sz * 0.45);
        const off = sz * 0.7;
        ctx.beginPath();
        ctx.moveTo(xA - off, yA + off);
        ctx.lineTo(xB - off, yB + off);
        ctx.lineTo(xB + off, yB - off);
        ctx.lineTo(xA + off, yA - off);
        ctx.closePath();
        ctx.fill();
      } else if (studioUi.paintBrushKind === 'marker') {
        ctx.globalAlpha = Math.min(0.45, alphaBase * 0.45);
        ctx.lineCap = 'square';
        ctx.lineWidth = sz * 2.2;
        ctx.beginPath();
        ctx.moveTo(xA, yA);
        ctx.lineTo(xB, yB);
        ctx.stroke();
      } else if (studioUi.paintBrushKind === 'neon') {
        ctx.globalAlpha = alphaBase;
        ctx.lineCap = 'round';
        ctx.lineWidth = sz;
        ctx.shadowColor = col;
        ctx.shadowBlur = Math.max(8, sz * 2);
        ctx.beginPath();
        ctx.moveTo(xA, yA);
        ctx.lineTo(xB, yB);
        ctx.stroke();
      } else {
        ctx.globalAlpha = alphaBase;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = sz;
        ctx.beginPath();
        ctx.moveTo(xA, yA);
        ctx.lineTo(xB, yB);
        ctx.stroke();
      }
      ctx.restore();
    };

    const onDown = (ev) => {
      if (ev.button === 1) return;
      ev.preventDefault();
      if (paintRoot.focus) paintRoot.focus({ preventScroll: true });
      const isRightClick = ev.button === 2;
      drawStrokeColor = isRightClick ? studioUi.paintColor2 : studioUi.paintColor;

      commitCanvasText();
      const pt = getCanvasCoords(ev);

      if (studioUi.paintTool === 'picker') {
        const px = dCtx.getImageData(Math.floor(pt.x), Math.floor(pt.y), 1, 1).data;
        const hex = '#' + [px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('');
        applyColorPick(hex, isRightClick ? 2 : 1);
        toast('Піпетка (' + (isRightClick ? 'Колір 2' : 'Колір 1') + '): ' + hex.toUpperCase() + ' 💧', false);
        return;
      }
      if (studioUi.paintTool === 'fill') {
        floodFillLayer(pt.x, pt.y, drawStrokeColor, studioUi.paintOpacity);
        return;
      }
      if (studioUi.paintTool === 'zoom') {
        applyZoom((ev.shiftKey || isRightClick) ? studioUi.paintZoom - 25 : studioUi.paintZoom + 25);
        return;
      }
      if (studioUi.paintTool === 'text') {
        const hitText = hitTestElement(pt.x, pt.y);
        if (hitText && hitText.el.kind !== 'image') {
          studioUi.selectedElemId = hitText.el.id;
          syncElemBar(true);
          redrawDisplay();
          return;
        }
        textTargetPt = pt;
        textOpenedAt = Date.now();
        const scale = studioUi.paintZoom / 100;
        const maxLeft = Math.max(8, Math.round(getW() * scale) - 230);
        const maxTop = Math.max(8, Math.round(getH() * scale) - 44);
        inlineTextWrap.style.display = 'flex';
        inlineTextWrap.style.left = Math.min(maxLeft, Math.max(8, Math.round(pt.x * scale))) + 'px';
        inlineTextWrap.style.top = Math.min(maxTop, Math.max(8, Math.round(pt.y * scale))) + 'px';
        inlineTextBox.style.color = drawStrokeColor;
        inlineTextBox.style.fontSize = Math.max(13, Math.round((studioUi.paintFontSize || 18) * Math.min(1.15, scale))) + 'px';
        inlineTextBox.focus({ preventScroll: true });
        global.requestAnimationFrame(() => inlineTextBox.focus({ preventScroll: true }));
        return;
      }

      if (studioUi.paintTool === 'select') {
        const hit = hitTestElement(pt.x, pt.y);
        if (hit) {
          studioUi.selectedElemId = hit.el.id;
          selRect = null;
          syncSelCtxBar();
          syncElemBar();
          dragElemMode = hit.handle;
          dragElemRef = hit.el;
          dragElOrigX = hit.el.x;
          dragElOrigY = hit.el.y;
          dragElOrigW = hit.el.w;
          dragElOrigH = hit.el.h;
          startX = pt.x; startY = pt.y;
          if (ev.pointerId !== undefined && displayCanvas.setPointerCapture) {
            try { displayCanvas.setPointerCapture(ev.pointerId); } catch (_) {}
          }
          redrawDisplay();
          return;
        }
        if (studioUi.selectedElemId) {
          studioUi.selectedElemId = null;
          syncElemBar();
        }
      }

      if (ev.pointerId !== undefined && displayCanvas.setPointerCapture) {
        try { displayCanvas.setPointerCapture(ev.pointerId); } catch (_) {}
      }
      drawing = true;
      startX = pt.x; startY = pt.y;
      lastX = pt.x; lastY = pt.y;

      const lCtx = activeLayer().canvas.getContext('2d');
      if (studioUi.paintTool === 'pencil' || studioUi.paintTool === 'eraser') {
        drawFreehandSegment(lCtx, pt.x, pt.y, pt.x + 0.1, pt.y + 0.1, drawStrokeColor);
        redrawDisplay();
      } else {
        shapeBackupImg = lCtx.getImageData(0, 0, getW(), getH());
      }
    };

    const onMove = (ev) => {
      const pt = getCanvasCoords(ev);
      coordsStatusEl.textContent = '✛ ' + Math.round(pt.x) + ', ' + Math.round(pt.y) + ' пкс';
      if (dragElemMode && dragElemRef) {
        ev.preventDefault();
        const dx = pt.x - startX;
        const dy = pt.y - startY;
        if (dragElemMode === 'move') {
          dragElemRef.x = Math.round(dragElOrigX + dx);
          dragElemRef.y = Math.round(dragElOrigY + dy);
        } else {
          dragElemRef.w = Math.max(36, Math.round(dragElOrigW + dx));
          dragElemRef.h = Math.max(28, Math.round(dragElOrigH + dy));
        }
        selStatusEl.textContent = '🧩 ' + Math.round(dragElemRef.w) + ' × ' + Math.round(dragElemRef.h) + ' пкс';
        redrawDisplay();
        return;
      }
      if (!drawing) return;
      ev.preventDefault();

      const lCtx = activeLayer().canvas.getContext('2d');
      if (studioUi.paintTool === 'pencil' || studioUi.paintTool === 'eraser') {
        drawFreehandSegment(lCtx, lastX, lastY, pt.x, pt.y, drawStrokeColor);
        lastX = pt.x; lastY = pt.y;
        redrawDisplay();
      } else if (studioUi.paintTool === 'select') {
        selRect = {
          x: Math.min(startX, pt.x),
          y: Math.min(startY, pt.y),
          w: Math.abs(pt.x - startX),
          h: Math.abs(pt.y - startY)
        };
        selStatusEl.textContent = '⬚ ' + Math.round(selRect.w) + ' × ' + Math.round(selRect.h) + ' пкс';
        syncSelCtxBar();
        redrawDisplay();
      } else if (shapeBackupImg) {
        lCtx.putImageData(shapeBackupImg, 0, 0);
        const origC1 = studioUi.paintColor;
        const origC2 = studioUi.paintColor2;
        if (drawStrokeColor && drawStrokeColor === origC2 && origC1 !== origC2) {
          studioUi.paintColor = origC2;
          studioUi.paintColor2 = origC1;
        }
        drawShapeOnCtx(lCtx, studioUi.paintTool, startX, startY, pt.x, pt.y, ev.shiftKey);
        studioUi.paintColor = origC1;
        studioUi.paintColor2 = origC2;
        redrawDisplay();
      }
    };

    const onUp = () => {
      if (dragElemMode) {
        dragElemMode = null;
        dragElemRef = null;
        pushUndoState();
        return;
      }
      if (!drawing) return;
      drawing = false;
      shapeBackupImg = null;
      syncSelCtxBar();
      if (studioUi.paintTool !== 'select') pushUndoState();
    };

    displayCanvas.addEventListener('contextmenu', (e) => e.preventDefault());
    displayCanvas.addEventListener('dblclick', (e) => {
      const pt = getCanvasCoords(e);
      const hit = hitTestElement(pt.x, pt.y);
      if (hit) {
        studioUi.selectedElemId = hit.el.id;
        syncElemBar(true);
        redrawDisplay();
      }
    });
    displayCanvas.addEventListener('pointerdown', onDown);
    displayCanvas.addEventListener('pointermove', onMove);
    displayCanvas.addEventListener('pointerup', onUp);
    displayCanvas.addEventListener('pointercancel', onUp);
    global.addEventListener('pointerup', () => { if ((drawing || dragElemMode) && doc.contains(displayCanvas)) onUp(); });

    const doUndo = () => {
      if (studioUi.paintUndo.length <= 1) { toast('Немає кроків для скасування', false); return; }
      const cur = studioUi.paintUndo.pop();
      studioUi.paintRedo.push(cur);
      const prev = studioUi.paintUndo[studioUi.paintUndo.length - 1];
      restoreLayerSnapshot(prev, () => { renderLayersList(); redrawDisplay(); syncElemBar(); });
    };
    const doRedo = () => {
      if (!studioUi.paintRedo.length) { toast('Немає кроків для повтору', false); return; }
      const next = studioUi.paintRedo.pop();
      studioUi.paintUndo.push(next);
      restoreLayerSnapshot(next, () => { renderLayersList(); redrawDisplay(); syncElemBar(); });
    };

    /* ---------- Верхній заголовок та меню Windows 11 Paint (Файл | Змінити | Вигляд) ---------- */
    const copilotStrip = h('div', { class: 'w11-copilot-strip', style: studioUi.showCopilotBar ? 'display:flex;' : 'display:none;' }, [
      h('span', { style: 'font-size:0.76rem; font-weight:800; color:#93c5fd;', text: '✨ Copilot Схеми ЦК F3:' }),
      h('button', { type: 'button', class: 'w11-chip-btn', text: '🌐 Топологія LAN', onclick: () => drawCopilotDiagram('lan') }),
      h('button', { type: 'button', class: 'w11-chip-btn', text: '🖥️ Архітектура ОС', onclick: () => drawCopilotDiagram('os') }),
      h('button', { type: 'button', class: 'w11-chip-btn', text: '🔀 Блок-схема', onclick: () => drawCopilotDiagram('flow') }),
      h('button', { type: 'button', class: 'w11-chip-btn', text: '📐 Осі X/Y', onclick: () => drawCopilotDiagram('axes') })
    ]);

    if (studioUi.pendingDiagram) { const dg = studioUi.pendingDiagram; studioUi.pendingDiagram = null; global.setTimeout(() => { try { drawCopilotDiagram(dg); } catch (e) {} }, 80); }
    const savePaintToGallery = () => {
      store.savedSketches.unshift({
        id: SP.newId('sk-'),
        courseId: studioCourse ? studioCourse.id : '',
        title: (studioCourse ? studioCourse.code + ' • ' : '') + 'Схема ' + new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }),
        dataUrl: getFlattenedDataUrl()
      });
      if (store.savedSketches.length > 10) store.savedSketches.length = 10;
      storage.setTeacherStudio(store);
      renderGallery();
      toast('Збережено в галерею кабінету! 🖼️', false);
    };

    const sendPaintToWord = () => {
      if (!SP.WordProcessor || !SP.WordProcessor.createDocument) return;
      const url = getFlattenedDataUrl();
      SP.WordProcessor.createDocument('Ілюстрація Paint ' + new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }), '<h2 style="text-align:center;">Схема / Ілюстрація (Paint Studio)</h2><p style="text-align:center;"><img src="' + url + '" style="max-width:100%;border:1px solid #cbd5e1;border-radius:6px;" alt="Paint"/></p>', true);
      toast('Малюнок відкрито у StudyPlanner Word 365! 📘', false);
    };

    const menuFilePane = h('div', { class: 'w11-subbar', style: 'display:none;' }, [
      h('button', {
        type: 'button', class: 'w11-chip-btn', text: '📄 Нове полотно',
        onclick: () => {
          studioUi.paintLayers = [makeOffscreenLayer('Шар 1 (Основний)', getW(), getH()), makeOffscreenLayer('Шар 2', getW(), getH())];
          studioUi.activeLayerIdx = 0; selRect = null;
          if (studioUi.paintElements.length) {
            studioUi.deletedPaintElements = studioUi.paintElements.concat(studioUi.deletedPaintElements).slice(0, 20);
            studioUi.paintElements = [];
            studioUi.selectedElemId = null;
          }
          syncSelCtxBar(); syncElemBar(); syncRestoreBtn();
          pushUndoState(); redrawDisplay(); renderLayersList();
          toast('Створено чисте полотно!', false);
        }
      }),
      h('button', { type: 'button', class: 'w11-chip-btn', text: '📂 Відкрити фото / .JSON', onclick: () => openImgInp.click() }),
      ...['png', 'jpg', 'jpeg', 'webp', 'bmp', 'svg', 'ico'].map((fExt) =>
        h('button', {
          type: 'button',
          class: 'w11-chip-btn' + (fExt === 'png' ? ' is-primary' : ''),
          text: '💾 ' + fExt.toUpperCase(),
          onclick: () => exportPaintInFormat(fExt)
        })
      ),
      h('button', { type: 'button', class: 'w11-chip-btn', text: '📦 Проєкт .JSON', onclick: () => exportPaintInFormat('json') }),
      h('button', { type: 'button', class: 'w11-chip-btn', text: '🖨️ Друк / PDF A4', onclick: () => exportPaintInFormat('print') }),
      h('button', { type: 'button', class: 'w11-chip-btn', text: '📘 Вставити в Word 365', onclick: sendPaintToWord }),
      h('button', { type: 'button', class: 'w11-chip-btn', text: '🏛️ У галерею кабінету', onclick: savePaintToGallery }),
      onAttachToMaterial ? h('button', {
        type: 'button', class: 'w11-chip-btn', text: '📎 У завдання викладача',
        onclick: () => onAttachToMaterial(getFlattenedDataUrl())
      }) : null
    ]);

    const cropToSelection = () => {
      if (!selRect || selRect.w < 10 || selRect.h < 10) { toast('Спочатку виділіть область інструментом «⬚ Виділення»', true); return; }
      const sx = Math.max(0, Math.round(selRect.x));
      const sy = Math.max(0, Math.round(selRect.y));
      const sw = Math.max(10, Math.min(getW() - sx, Math.round(selRect.w)));
      const sh = Math.max(10, Math.min(getH() - sy, Math.round(selRect.h)));
      const nextLayers = studioUi.paintLayers.map((lr) => {
        const nl = makeOffscreenLayer(lr.name, sw, sh);
        nl.visible = lr.visible;
        nl.canvas.getContext('2d').drawImage(lr.canvas, sx, sy, sw, sh, 0, 0, sw, sh);
        return nl;
      });
      studioUi.paintElements.forEach((el) => { el.x -= sx; el.y -= sy; });
      studioUi.paintWidth = sw; studioUi.paintHeight = sh; studioUi.paintLayers = nextLayers;
      selRect = null; selStatusEl.textContent = ''; syncSelCtxBar();
      sizeStatusEl.textContent = '📐 ' + sw + ' × ' + sh + ' пкс';
      applyZoom(studioUi.paintZoom);
      redrawDisplay(); pushUndoState(); renderLayersList();
      toast('Полотно обрізано до ' + sw + '×' + sh + ' пкс ✂️', false);
    };

    const extractSelectionAsElement = (cutSource) => {
      if (!selRect || selRect.w < 8 || selRect.h < 8) { toast('Спочатку виділіть область інструментом «⬚ Виділення»', true); return; }
      const sx = Math.max(0, Math.round(selRect.x));
      const sy = Math.max(0, Math.round(selRect.y));
      const sw = Math.max(8, Math.min(getW() - sx, Math.round(selRect.w)));
      const sh = Math.max(8, Math.min(getH() - sy, Math.round(selRect.h)));
      const frag = doc.createElement('canvas');
      frag.width = sw; frag.height = sh;
      const fCtx = frag.getContext('2d');
      studioUi.paintLayers.forEach((lr) => {
        if (lr.visible) fCtx.drawImage(lr.canvas, sx, sy, sw, sh, 0, 0, sw, sh);
      });
      if (cutSource) {
        activeLayer().canvas.getContext('2d').clearRect(sx, sy, sw, sh);
      }
      const fragUrl = frag.toDataURL('image/png');
      selRect = null; selStatusEl.textContent = ''; syncSelCtxBar();
      addPaintElement({
        kind: 'image',
        dataUrl: fragUrl,
        x: sx + (cutSource ? 0 : 14),
        y: sy + (cutSource ? 0 : 14),
        w: sw,
        h: sh,
        bg: 'transparent',
        text: 'Фрагмент'
      });
      toast(cutSource ? 'Фрагмент вирізано як окремий об’єкт ✂️' : 'Копію фрагмента створено як об’єкт ⧉', false);
    };

    const clearSelectionOrLayer = () => {
      if (studioUi.selectedElemId) {
        const idx = studioUi.paintElements.findIndex((x) => x.id === studioUi.selectedElemId);
        if (idx !== -1) {
          const [rem] = studioUi.paintElements.splice(idx, 1);
          studioUi.deletedPaintElements.unshift(rem);
          if (studioUi.deletedPaintElements.length > 20) studioUi.deletedPaintElements.length = 20;
          studioUi.selectedElemId = null;
          syncElemBar(); syncRestoreBtn();
          redrawDisplay(); pushUndoState();
          toast('Елемент видалено (можна відновити ♻️)', false);
          return;
        }
      }
      const ctx = activeLayer().canvas.getContext('2d');
      if (selRect && selRect.w > 2 && selRect.h > 2) {
        ctx.clearRect(selRect.x, selRect.y, selRect.w, selRect.h);
        selRect = null; selStatusEl.textContent = ''; syncSelCtxBar();
      } else {
        ctx.clearRect(0, 0, getW(), getH());
      }
      redrawDisplay(); pushUndoState();
    };

    const fillSelectionBox = () => {
      if (!selRect || selRect.w < 2 || selRect.h < 2) return;
      const ctx = activeLayer().canvas.getContext('2d');
      ctx.save();
      ctx.globalAlpha = Math.max(0.1, (studioUi.paintOpacity || 100) / 100);
      ctx.fillStyle = studioUi.paintColor;
      ctx.fillRect(selRect.x, selRect.y, selRect.w, selRect.h);
      ctx.restore();
      redrawDisplay(); pushUndoState();
    };

    selCtxBar.appendChild(h('span', { style: 'font-size:0.76rem; font-weight:800; color:#7dd3fc;', text: '⬚ Дії з виділенням:' }));
    selCtxBar.appendChild(h('button', { type: 'button', class: 'w11-chip-btn is-primary', text: '✂️ Обрізати полотно', onclick: cropToSelection }));
    selCtxBar.appendChild(h('button', { type: 'button', class: 'w11-chip-btn', text: '✂️ Вирізати в елемент', onclick: () => extractSelectionAsElement(true) }));
    selCtxBar.appendChild(h('button', { type: 'button', class: 'w11-chip-btn', text: '⧉ Копіювати елементом', onclick: () => extractSelectionAsElement(false) }));
    selCtxBar.appendChild(h('button', { type: 'button', class: 'w11-chip-btn', text: '🎨 Залити', onclick: fillSelectionBox }));
    selCtxBar.appendChild(h('button', { type: 'button', class: 'w11-chip-btn', text: '🗑️ Стерти', onclick: clearSelectionOrLayer }));
    selCtxBar.appendChild(h('button', { type: 'button', class: 'w11-chip-btn', text: '✕ Зняти', onclick: () => { selRect = null; selStatusEl.textContent = ''; syncSelCtxBar(); redrawDisplay(); } }));

    /* ---------- Панель елементів дошки & Інспектор шрифтів/обрізки тексту та картинок ---------- */
    const restoreBtn = h('button', {
      type: 'button', class: 'w11-chip-btn', style: 'display:none;', text: '♻️ Відновити',
      onclick: () => {
        if (!studioUi.deletedPaintElements.length) return;
        const item = studioUi.deletedPaintElements.shift();
        studioUi.paintElements.push(item);
        studioUi.selectedElemId = item.id;
        syncElementImage(item);
        syncRestoreBtn(); syncElemBar(); redrawDisplay(); pushUndoState();
        toast('Елемент відновлено на полотно! ♻️', false);
      }
    });
    syncRestoreBtn = () => {
      const cnt = studioUi.deletedPaintElements.length;
      restoreBtn.style.display = cnt > 0 ? 'inline-flex' : 'none';
      restoreBtn.textContent = '♻️ Відновити (' + cnt + ')';
    };

    const clipartSel = h('select', { class: 'w11-select', style: 'height:28px;font-size:0.74rem;', title: 'Вставити готову ілюстрацію / схему на дошку' }, [
      ['', '🌄 + Картинка / Ілюстрація...'],
      ['pc_net', '🌐 ПК + Роутер + Сервер'],
      ['cpu', '🖥️ Архітектура CPU x64'],
      ['chart_card', '📊 Графік аналітики'],
      ['ua_badge', '🇺🇦 Плашка StudyPlanner'],
      ['xmas_tree', '🎄 Ялинка з іграшками'],
      ['snowman', '⛄ Сніговик'],
      ['xmas_card', '💌 Різдвяна листівка'],
      ['snowflake', '❄️ Сніжинка'],
      ['star', '⭐ Вифлеємська зірка']
    ].map((o) => h('option', { value: o[0], text: o[1] })));
    clipartSel.addEventListener('change', () => {
      const k = clipartSel.value;
      if (!k) return;
      clipartSel.value = '';
      insertImageDataUrlAsElement(buildClipartDataUrl(k), k);
    });

    const elementsStrip = h('div', { class: 'w11-elements-strip', style: studioUi.showElementsBar ? 'display:flex;' : 'display:none;' }, [
      h('span', { style: 'font-size:0.74rem; font-weight:800; color:#7dd3fc;', text: '🧩 Дошка Елементів:' }),
      h('button', {
        type: 'button', class: 'w11-chip-btn is-primary', text: '📝 + Текст',
        onclick: () => {
          addPaintElement({ kind: 'text', text: 'Подвійний клік або текст справа ✏️', w: 290, h: 68, fontSize: 22, color: studioUi.paintColor, bg: 'rgba(255,255,255,0.88)' });
          selectTool('select');
          syncElemBar(true);
        }
      }),
      h('button', {
        type: 'button', class: 'w11-chip-btn', text: '🟨 + Стікер',
        onclick: () => {
          addPaintElement({ kind: 'sticky', text: 'Важлива нотатка:\n• Перевірити ДЗ\n• Група К-41', w: 220, h: 120, fontSize: 16, color: '#1e293b', bg: '#fef08a' });
          selectTool('select');
          syncElemBar(true);
        }
      }),
      h('button', {
        type: 'button', class: 'w11-chip-btn', text: '∑ + Формула / Код',
        onclick: () => {
          addPaintElement({ kind: 'text', text: 'O(n log n) • f(x) = Σ aᵢ·xⁱ', fontFamily: '"Courier New", Consolas, monospace', w: 270, h: 56, fontSize: 18, color: '#38bdf8', bg: '#0f172a' });
          selectTool('select');
          syncElemBar(true);
        }
      }),
      h('button', {
        type: 'button', class: 'w11-chip-btn', text: '⭐ + Штамп',
        onclick: () => {
          addPaintElement({ kind: 'badge', text: '⭐ ЗАРАХОВАНО • 100 Б.', w: 250, h: 48, fontSize: 16, color: '#065f46', bg: '#d1fae5' });
          selectTool('select');
        }
      }),
      h('button', { type: 'button', class: 'w11-chip-btn', text: '📂 Вставити фото', onclick: () => openImgInp.click() }),
      h('button', {
        type: 'button', class: 'w11-chip-btn', title: 'Вставити фото або текст із буфера обміну (Ctrl+V)', text: '📋 З буфера',
        onclick: () => {
          if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.readText) {
            global.navigator.clipboard.readText().then((t) => {
              if (t && t.trim()) {
                addPaintElement({ kind: 'text', text: t.trim().slice(0, 180), w: 280, h: 80, fontSize: 18, bg: '#ffffff', color: '#0f172a' });
                selectTool('select');
              } else {
                toast('Натисніть Ctrl+V на полотні для вставки картинки або тексту!', false);
              }
            }).catch(() => toast('Натисніть Ctrl+V на полотні для вставки картинки або тексту!', false));
          } else {
            toast('Натисніть Ctrl+V на полотні для вставки зображення!', false);
          }
        }
      }),
      clipartSel,
      restoreBtn
    ]);

    const elemInspectorBar = h('div', { class: 'w11-elem-inspector', style: 'display:none;' });
    const elemTextArea = h('textarea', { rows: 1, class: 'w11-el-text', placeholder: 'Редагуйте текст елемента...' });
    const elemFontSel = h('select', { class: 'w11-select', style: 'height:28px;font-size:0.74rem;' }, [
      ['"Segoe UI", Inter, sans-serif', 'Segoe UI'],
      ['"Times New Roman", serif', 'Times New Roman'],
      ['Arial, sans-serif', 'Arial'],
      ['Georgia, serif', 'Georgia'],
      ['"Courier New", monospace', 'Courier New'],
      ['Impact, sans-serif', 'Impact'],
      ['Verdana, sans-serif', 'Verdana']
    ].map((f) => h('option', { value: f[0], text: f[1] })));
    const elemSizeInp = h('input', { type: 'number', min: '10', max: '96', class: 'w11-mini-num', title: 'Розмір шрифту' });
    const elemBoldBtn = h('button', { type: 'button', class: 'w11-mini-act', text: 'B', title: 'Жирний' });
    const elemItalicBtn = h('button', { type: 'button', class: 'w11-mini-act', text: 'I', title: 'Курсив' });
    const elemColInp = h('input', { type: 'color', title: 'Колір тексту', style: 'width:26px;height:26px;padding:1px;border-radius:6px;cursor:pointer;' });
    const elemBgSel = h('select', { class: 'w11-select', style: 'height:28px;font-size:0.74rem;', title: 'Фон плашки' }, [
      ['transparent', 'Прозорий фон'],
      ['#ffffff', '⬜ Білий'],
      ['#fef08a', '🟨 Стікер'],
      ['#dbeafe', '🟦 Блакитний'],
      ['#d1fae5', '🟩 Смарагд'],
      ['#0f172a', '⬛ Темний']
    ].map((b) => h('option', { value: b[0], text: b[1] })));

    const cropLInp = h('input', { type: 'number', min: '0', max: '45', class: 'w11-mini-num', title: 'Обрізати зліва (%)' });
    const cropTInp = h('input', { type: 'number', min: '0', max: '45', class: 'w11-mini-num', title: 'Обрізати зверху (%)' });
    const cropRInp = h('input', { type: 'number', min: '0', max: '45', class: 'w11-mini-num', title: 'Обрізати справа (%)' });
    const cropBInp = h('input', { type: 'number', min: '0', max: '45', class: 'w11-mini-num', title: 'Обрізати знизу (%)' });

    const getSelElem = () => studioUi.paintElements.find((x) => x.id === studioUi.selectedElemId) || null;

    const bindElemProp = (inp, evName, fn) => inp.addEventListener(evName, () => {
      const el = getSelElem();
      if (!el) return;
      fn(el);
      redrawDisplay();
    });

    bindElemProp(elemTextArea, 'input', (el) => { el.text = elemTextArea.value; });
    bindElemProp(elemFontSel, 'change', (el) => { el.fontFamily = studioUi.paintFontFamily = elemFontSel.value; pushUndoState(); });
    bindElemProp(elemSizeInp, 'input', (el) => { el.fontSize = studioUi.paintFontSize = Math.max(10, Math.min(96, Number(elemSizeInp.value) || 18)); });
    bindElemProp(elemColInp, 'input', (el) => { el.color = elemColInp.value; });
    bindElemProp(elemBgSel, 'change', (el) => { el.bg = studioUi.paintElemBg = elemBgSel.value; pushUndoState(); });

    elemBoldBtn.addEventListener('click', () => {
      const el = getSelElem(); if (!el) return;
      el.bold = el.bold === false;
      elemBoldBtn.style.borderColor = el.bold ? '#38bdf8' : '';
      redrawDisplay(); pushUndoState();
    });
    elemItalicBtn.addEventListener('click', () => {
      const el = getSelElem(); if (!el) return;
      el.italic = !el.italic;
      elemItalicBtn.style.borderColor = el.italic ? '#38bdf8' : '';
      redrawDisplay(); pushUndoState();
    });

    [[cropLInp, 'l'], [cropTInp, 't'], [cropRInp, 'r'], [cropBInp, 'b']].forEach((cp) => {
      cp[0].addEventListener('input', () => {
        const el = getSelElem(); if (!el) return;
        if (!el.crop) el.crop = { l: 0, t: 0, r: 0, b: 0 };
        el.crop[cp[1]] = Math.max(0, Math.min(45, Number(cp[0].value) || 0));
        redrawDisplay();
      });
      cp[0].addEventListener('change', () => { if (getSelElem()) pushUndoState(); });
    });

    elemInspectorBar.appendChild(h('span', { style: 'font-size:0.74rem; font-weight:800; color:#bae6fd;', text: '✏️ Елемент:' }));
    elemInspectorBar.appendChild(elemTextArea);
    elemInspectorBar.appendChild(elemFontSel);
    elemInspectorBar.appendChild(elemSizeInp);
    elemInspectorBar.appendChild(elemBoldBtn);
    elemInspectorBar.appendChild(elemItalicBtn);
    elemInspectorBar.appendChild(elemColInp);
    elemInspectorBar.appendChild(elemBgSel);
    elemInspectorBar.appendChild(h('span', { style: 'font-size:0.72rem;color:#cbd5e1;font-weight:700;', text: '✂️ Обріз % Л/В/П/Н:' }));
    elemInspectorBar.appendChild(cropLInp);
    elemInspectorBar.appendChild(cropTInp);
    elemInspectorBar.appendChild(cropRInp);
    elemInspectorBar.appendChild(cropBInp);
    elemInspectorBar.appendChild(h('button', {
      type: 'button', class: 'w11-chip-btn', title: 'Скинути обрізку елемента', text: '↺',
      onclick: () => {
        const el = getSelElem(); if (!el) return;
        el.crop = { l: 0, t: 0, r: 0, b: 0 };
        syncElemBar(); redrawDisplay(); pushUndoState();
      }
    }));
    elemInspectorBar.appendChild(h('button', {
      type: 'button', class: 'w11-chip-btn', title: 'Повернути елемент на 45°', text: '↻45°',
      onclick: () => {
        const el = getSelElem(); if (!el) return;
        el.rotDeg = ((el.rotDeg || 0) + 45) % 360;
        redrawDisplay(); pushUndoState();
      }
    }));
    elemInspectorBar.appendChild(h('button', {
      type: 'button', class: 'w11-chip-btn', title: 'Впекти вибраний елемент на растровий шар (можна буде стирати гумкою/заливати)', text: '🥞 У шар',
      onclick: () => {
        const idx = studioUi.paintElements.findIndex((x) => x.id === studioUi.selectedElemId);
        if (idx === -1) return;
        const el = studioUi.paintElements[idx];
        drawSingleElementOnCtx(activeLayer().canvas.getContext('2d'), el, false);
        studioUi.paintElements.splice(idx, 1);
        studioUi.selectedElemId = null;
        syncElemBar(); redrawDisplay(); pushUndoState();
        toast('Елемент перенесено на активний шар!', false);
      }
    }));
    elemInspectorBar.appendChild(h('button', {
      type: 'button', class: 'w11-chip-btn', title: 'Дублювати елемент', text: '⧉',
      onclick: () => {
        const el = getSelElem(); if (!el) return;
        const cp = cloneElements([el])[0];
        cp.id = SP.newId('pel-');
        cp.x += 22; cp.y += 22;
        addPaintElement(cp);
      }
    }));
    elemInspectorBar.appendChild(h('button', {
      type: 'button', class: 'w11-chip-btn', title: 'Видалити елемент (збережеться для відновлення ♻️)', text: '🗑️',
      onclick: clearSelectionOrLayer
    }));

    syncElemBar = (focusText) => {
      const el = getSelElem();
      if (!el) {
        elemInspectorBar.style.display = 'none';
        return;
      }
      elemInspectorBar.style.display = 'flex';
      const isImg = el.kind === 'image';
      elemTextArea.style.display = isImg ? 'none' : '';
      elemFontSel.style.display = isImg ? 'none' : '';
      elemSizeInp.style.display = isImg ? 'none' : '';
      elemBoldBtn.style.display = isImg ? 'none' : '';
      elemItalicBtn.style.display = isImg ? 'none' : '';
      elemColInp.style.display = isImg ? 'none' : '';
      elemTextArea.value = el.text || '';
      elemFontSel.value = el.fontFamily || '"Segoe UI", Inter, sans-serif';
      elemSizeInp.value = String(el.fontSize || 20);
      elemColInp.value = el.color || '#000000';
      elemBgSel.value = el.bg || 'transparent';
      elemBoldBtn.style.borderColor = el.bold !== false ? '#38bdf8' : '';
      elemItalicBtn.style.borderColor = el.italic ? '#38bdf8' : '';
      const cr = el.crop || { l: 0, t: 0, r: 0, b: 0 };
      cropLInp.value = String(cr.l || 0);
      cropTInp.value = String(cr.t || 0);
      cropRInp.value = String(cr.r || 0);
      cropBInp.value = String(cr.b || 0);
      if (focusText && !isImg) global.requestAnimationFrame(() => elemTextArea.focus({ preventScroll: true }));
    };
    syncRestoreBtn();
    syncElemBar();

    const menuEditPane = h('div', { class: 'w11-subbar', style: 'display:none;' }, [
      h('button', { type: 'button', class: 'w11-chip-btn', text: '✂️ Обрізати по виділенню', onclick: cropToSelection }),
      h('button', { type: 'button', class: 'w11-chip-btn', text: '🗑️ Очистити виділення / шар', onclick: clearSelectionOrLayer }),
      h('button', { type: 'button', class: 'w11-chip-btn', text: '🌗 Чорно-білий фільтр', onclick: () => transformActiveLayer('gray') }),
      h('button', { type: 'button', class: 'w11-chip-btn', text: '🎞️ Інвертувати кольори', onclick: () => transformActiveLayer('invert') }),
      h('button', { type: 'button', class: 'w11-chip-btn', text: '📏 800×450', onclick: () => resizeCanvasTo(800, 450) }),
      h('button', { type: 'button', class: 'w11-chip-btn', text: '📏 960×520', onclick: () => resizeCanvasTo(960, 520) }),
      h('button', { type: 'button', class: 'w11-chip-btn', text: '📏 1280×720 HD', onclick: () => resizeCanvasTo(1280, 720) })
    ]);

    const menuViewPane = h('div', { class: 'w11-subbar', style: 'display:none;' }, [
      ...[['white', '⬜ Білий'], ['grid', '⊞ Сітка'], ['dark', '🌙 Темний'], ['chalk', '🟩 Шкільна дошка']].map((bg) =>
        h('button', {
          type: 'button', class: 'w11-chip-btn' + (studioUi.paintBg === bg[0] ? ' is-primary' : ''),
          text: bg[1],
          onclick: (e) => {
            studioUi.paintBg = bg[0];
            menuViewPane.querySelectorAll('.w11-chip-btn').forEach((x) => x.classList.remove('is-primary'));
            e.currentTarget.classList.add('is-primary');
            redrawDisplay();
          }
        })
      ),
      h('button', {
        type: 'button', class: 'w11-chip-btn', text: '📑 Показати / приховати Шари',
        onclick: () => {
          studioUi.showLayersPane = !studioUi.showLayersPane;
          layersHost.style.display = studioUi.showLayersPane ? '' : 'none';
        }
      })
    ]);

    const menuBtns = {};
    const switchMenu = (m) => {
      studioUi.paintMenu = studioUi.paintMenu === m ? 'none' : m;
      menuFilePane.style.display = studioUi.paintMenu === 'file' ? 'flex' : 'none';
      menuEditPane.style.display = studioUi.paintMenu === 'edit' ? 'flex' : 'none';
      menuViewPane.style.display = studioUi.paintMenu === 'view' ? 'flex' : 'none';
      Object.keys(menuBtns).forEach((k) => menuBtns[k].classList.toggle('is-active', studioUi.paintMenu === k));
    };

    const exportFmtSel = h('select', { class: 'w11-select', style: 'height:28px;font-size:0.74rem;', title: 'Оберіть формат збереження малюнка' }, [
      ['png', 'PNG'], ['jpg', 'JPG'], ['jpeg', 'JPEG'], ['webp', 'WebP'],
      ['bmp', 'BMP'], ['svg', 'SVG'], ['ico', 'ICO'], ['json', 'JSON-Проєкт']
    ].map((o) => h('option', { value: o[0], text: o[1], selected: studioUi.paintExportFmt === o[0] })));
    exportFmtSel.addEventListener('change', () => { studioUi.paintExportFmt = exportFmtSel.value; });

    const topMenuBar = h('div', { class: 'w11-menubar' }, [
      h('div', { style: 'display:flex; align-items:center; gap:4px; flex-wrap:wrap;' }, [
        h('span', { class: 'w11-app-title', text: '🎨 Без імені — Paint (Windows 11)' }),
        ...[['file', 'Файл'], ['edit', 'Змінити'], ['view', 'Вигляд']].map((m) => {
          const mb = h('button', { type: 'button', class: 'w11-menu-btn', text: m[1], onclick: () => switchMenu(m[0]) });
          menuBtns[m[0]] = mb;
          return mb;
        })
      ]),
      h('div', { style: 'display:flex; align-items:center; gap:5px; flex-wrap:wrap;' }, [
        openImgInp,
        exportFmtSel,
        h('button', {
          type: 'button', class: 'w11-qa-btn', title: 'Зберегти у вибраному форматі (PNG, JPG, JPEG, WebP, BMP, SVG, ICO, JSON)', text: '💾',
          onclick: () => exportPaintInFormat(exportFmtSel.value)
        }),
        h('button', { type: 'button', class: 'w11-qa-btn', title: 'Друкувати або зберегти PDF A4', text: '🖨️', onclick: () => exportPaintInFormat('print') }),
        h('button', { type: 'button', class: 'w11-qa-btn', title: 'Вставити малюнок у Word 365', text: '📘 Word', onclick: sendPaintToWord }),
        h('button', { type: 'button', class: 'w11-qa-btn', title: 'Зберегти в галерею кабінету', text: '🖼️', onclick: savePaintToGallery }),
        h('button', { type: 'button', class: 'w11-qa-btn', title: 'Скасувати (Undo / Ctrl+Z)', text: '↩️', onclick: doUndo }),
        h('button', { type: 'button', class: 'w11-qa-btn', title: 'Повторити (Redo / Ctrl+Y)', text: '↪️', onclick: doRedo })
      ])
    ]);

    /* ---------- Головна стрічка Paint у стилі Windows 11 ---------- */
    const brushSel = h('select', { class: 'w11-select', title: 'Тип пензля' }, [
      ['round', '🖌️ Звичайний'],
      ['calligraphy', '✒️ Каліграфія'],
      ['marker', '🖍️ Маркер'],
      ['spray', '💨 Аерозоль'],
      ['neon', '✨ Неон']
    ].map((o) => h('option', { value: o[0], text: o[1], selected: studioUi.paintBrushKind === o[0] })));
    brushSel.addEventListener('change', () => {
      studioUi.paintBrushKind = brushSel.value;
      selectTool('pencil');
    });

    const fillToggleBtn = h('button', {
      type: 'button',
      class: 'w11-mini-pill' + (studioUi.paintShapeFill ? ' is-active' : ''),
      title: 'Увімкнути або вимкнути заливку фігур Кольором 2',
      text: studioUi.paintShapeFill ? '🎨 Заливка' : '⬜ Контур',
      onclick: () => {
        studioUi.paintShapeFill = !studioUi.paintShapeFill;
        fillToggleBtn.textContent = studioUi.paintShapeFill ? '🎨 Заливка' : '⬜ Контур';
        fillToggleBtn.classList.toggle('is-active', studioUi.paintShapeFill);
      }
    });

    const paletteSel = h('select', { class: 'w11-select', style: 'height:24px;font-size:0.7rem;padding:1px 6px;', title: 'Перемкнути палітру кольорів' },
      Object.keys(PAINT_PALETTES).map((pk) => h('option', { value: pk, text: '🎨 ' + PAINT_PALETTES[pk].label, selected: studioUi.paintPaletteKey === pk }))
    );

    const paletteGrid = h('div', { class: 'w11-palette-grid' });
    const renderPaletteSwatches = () => {
      paletteGrid.textContent = '';
      swatchBtns.length = 0;
      const pal = PAINT_PALETTES[studioUi.paintPaletteKey] || PAINT_PALETTES.win11;
      pal.colors.forEach((hex) => {
        const sw = h('button', {
          type: 'button',
          class: 'w11-swatch' + (studioUi.paintColor.toLowerCase() === hex.toLowerCase() ? ' is-active' : ''),
          style: 'background:' + hex + ';',
          title: hex + ' (ПКМ — Колір 2)',
          onclick: () => applyColorPick(hex),
          oncontextmenu: (e) => { e.preventDefault(); applyColorPick(hex, 2); }
        });
        swatchBtns.push({ hex: hex, el: sw });
        paletteGrid.appendChild(sw);
      });
    };
    paletteSel.addEventListener('change', () => {
      studioUi.paintPaletteKey = paletteSel.value;
      renderPaletteSwatches();
    });
    renderPaletteSwatches();

    const ribbon = h('div', { class: 'w11-ribbon' }, [
      h('div', { class: 'w11-group' }, [
        mkToolBtn('select', '⬚', 'Виділити прямокутну область'),
        h('div', { class: 'w11-group-lbl', text: 'Виділення' })
      ]),
      h('div', { class: 'w11-group' }, [
        h('div', { class: 'w11-mini-grid-2' }, [
          h('button', { type: 'button', class: 'w11-mini-ico', title: 'Повернути 90° праворуч', text: '↻', onclick: () => transformActiveLayer('rotR') }),
          h('button', { type: 'button', class: 'w11-mini-ico', title: 'Повернути 90° ліворуч', text: '↺', onclick: () => transformActiveLayer('rotL') }),
          h('button', { type: 'button', class: 'w11-mini-ico', title: 'Віддзеркалити горизонтально', text: '⇄', onclick: () => transformActiveLayer('fliph') }),
          h('button', { type: 'button', class: 'w11-mini-ico', title: 'Віддзеркалити вертикально', text: '⇅', onclick: () => transformActiveLayer('flipv') })
        ]),
        h('div', { class: 'w11-group-lbl', text: 'Зображення' })
      ]),
      h('div', { class: 'w11-group' }, [
        h('button', { type: 'button', class: 'w11-tool-btn is-wide-lbl w11-fx-btn', title: 'Ефекти та корекція: яскравість, контраст, фільтри, сніг', text: '✨ Ефекти', onclick: () => openPaintEffects() }),
        h('div', { class: 'w11-group-lbl', text: 'Ефекти' })
      ]),
      h('div', { class: 'w11-group' }, [
        h('div', { class: 'w11-mini-grid-3' }, [
          mkToolBtn('pencil', '✏️', 'Олівець / Пензель'),
          mkToolBtn('fill', '🪣', 'Заливка замкненої області'),
          mkToolBtn('text', 'A', 'Текст на полотні'),
          mkToolBtn('eraser', '🧽', 'Гумка (стирає по шару)'),
          mkToolBtn('picker', '💧', 'Піпетка (колір із полотна)'),
          mkToolBtn('zoom', '🔍', 'Лупа (Клік +, Shift+Клік −)')
        ]),
        h('div', { class: 'w11-group-lbl', text: 'Знаряддя' })
      ]),
      h('div', { class: 'w11-group' }, [
        brushSel,
        h('div', { class: 'w11-group-lbl', text: 'Пензлі' })
      ]),
      h('div', { class: 'w11-group' }, [
        h('div', { style: 'display:flex; align-items:center; gap:6px;' }, [
          h('div', { class: 'w11-shapes-grid' }, [
            ['line', '╱', 'Лінія'], ['curve', '〰️', 'Крива'], ['arrow', '➡️', 'Стрілка'], ['rect', '▭', 'Прямокутник'],
            ['roundrect', '▢', 'Закруглений'], ['circle', '◯', 'Еліпс / Коло'], ['triangle', '△', 'Трикутник'], ['diamond', '◆', 'Ромб'],
            ['star', '⭐', 'Зірка'], ['callout', '💬', 'Виноска'], ['heart', '❤️', 'Серце']
          ].map((sh) => mkToolBtn(sh[0], sh[1], sh[2]))),
          fillToggleBtn
        ]),
        h('div', { class: 'w11-group-lbl', text: 'Фігури (Shift — рівні)' })
      ]),
      h('div', { class: 'w11-group' }, [
        h('div', { style: 'display:flex; align-items:center; gap:8px;' }, [
          h('div', { class: 'w11-active-cols' }, [col1Btn, col2Btn, swapColorsBtn]),
          h('div', { style: 'display:flex; flex-direction:column; gap:4px;' }, [paletteSel, paletteGrid]),
          colPickerInp
        ]),
        h('div', { class: 'w11-group-lbl', text: 'Палітри & Кольори' })
      ]),
      h('div', { class: 'w11-group' }, [
        h('div', { style: 'display:flex; gap:6px;' }, [
          h('button', {
            type: 'button', class: 'w11-tool-btn is-wide-lbl', title: 'Показати або сховати панель елементів, тексту і фото', text: '🧩 Елементи',
            onclick: () => {
              studioUi.showElementsBar = !studioUi.showElementsBar;
              elementsStrip.style.display = studioUi.showElementsBar ? 'flex' : 'none';
            }
          }),
          h('button', {
            type: 'button', class: 'w11-tool-btn is-copilot is-wide-lbl', title: 'Швидкі діаграми ЦК F3 (Copilot)', text: '✨ Copilot',
            onclick: () => {
              studioUi.showCopilotBar = !studioUi.showCopilotBar;
              copilotStrip.style.display = studioUi.showCopilotBar ? 'flex' : 'none';
            }
          }),
          h('button', {
            type: 'button', class: 'w11-tool-btn is-wide-lbl', title: 'Відкрити/сховати панель шарів', text: '📑 Шари',
            onclick: () => {
              studioUi.showLayersPane = !studioUi.showLayersPane;
              layersHost.style.display = studioUi.showLayersPane ? '' : 'none';
            }
          })
        ]),
        h('div', { class: 'w11-group-lbl', text: 'Елементи, AI & Шари' })
      ])
    ]);

    /* ---------- Ліва панель вертикальних повзунків Windows 11 (Розмір + Непрозорість) ---------- */
    const sizeReadout = h('span', { class: 'w11-vslider-val', text: studioUi.paintSize + 'px' });
    const sizeRange = h('input', { type: 'range', min: '1', max: '44', value: String(studioUi.paintSize), class: 'w11-vrange', title: 'Розмір пензля / фігури' });
    sizeRange.addEventListener('input', () => {
      studioUi.paintSize = Number(sizeRange.value) || 4;
      sizeReadout.textContent = studioUi.paintSize + 'px';
    });

    const opReadout = h('span', { class: 'w11-vslider-val', text: studioUi.paintOpacity + '%' });
    const opRange = h('input', { type: 'range', min: '10', max: '100', value: String(studioUi.paintOpacity), class: 'w11-vrange', title: 'Непрозорість' });
    opRange.addEventListener('input', () => {
      studioUi.paintOpacity = Number(opRange.value) || 100;
      opReadout.textContent = studioUi.paintOpacity + '%';
    });

    const leftSliders = h('aside', { class: 'w11-left-sliders', 'aria-label': 'Розмір та непрозорість' }, [
      h('div', { class: 'w11-vslider-box' }, [
        h('span', { style: 'font-size:0.7rem;', text: '⬤' }),
        sizeRange,
        sizeReadout
      ]),
      h('div', { class: 'w11-vslider-box' }, [
        h('span', { style: 'font-size:0.7rem;', text: '💧' }),
        opRange,
        opReadout
      ])
    ]);

    /* ---------- Інтерактивні Win11-маркери зміни розміру полотна + Ctrl+Z/Y гарячі клавіші ---------- */
    const canvasFrame = h('div', { class: 'w11-canvas-frame' }, [displayCanvas, inlineTextWrap]);
    const bindResizeHandle = (mode, posClass, titleText) => {
      const hdl = h('div', { class: 'w11-resize-handle ' + posClass, title: titleText });
      let rStartX = 0, rStartY = 0, baseW = 0, baseH = 0, dragW = 0, dragH = 0, resizing = false;
      const onHdlMove = (e) => {
        if (!resizing) return;
        const scale = (studioUi.paintZoom || 100) / 100;
        const dx = (e.clientX - rStartX) / scale;
        const dy = (e.clientY - rStartY) / scale;
        dragW = mode === 's' ? baseW : Math.max(240, Math.min(1800, Math.round(baseW + dx)));
        dragH = mode === 'e' ? baseH : Math.max(160, Math.min(1200, Math.round(baseH + dy)));
        sizeStatusEl.textContent = '📐 ' + baseW + ' × ' + baseH + ' → ' + dragW + ' × ' + dragH + ' пкс';
      };
      const onHdlUp = () => {
        if (!resizing) return;
        resizing = false;
        global.removeEventListener('pointermove', onHdlMove);
        global.removeEventListener('pointerup', onHdlUp);
        if (dragW !== baseW || dragH !== baseH) {
          resizeCanvasTo(dragW, dragH);
        } else {
          sizeStatusEl.textContent = '📐 ' + baseW + ' × ' + baseH + ' пкс';
        }
      };
      hdl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        resizing = true;
        rStartX = e.clientX;
        rStartY = e.clientY;
        baseW = dragW = getW();
        baseH = dragH = getH();
        global.addEventListener('pointermove', onHdlMove);
        global.addEventListener('pointerup', onHdlUp);
      });
      return hdl;
    };

    canvasFrame.appendChild(h('div', { class: 'w11-anchor-dot is-nw', 'aria-hidden': 'true' }));
    canvasFrame.appendChild(h('div', { class: 'w11-anchor-dot is-n', 'aria-hidden': 'true' }));
    canvasFrame.appendChild(h('div', { class: 'w11-anchor-dot is-ne', 'aria-hidden': 'true' }));
    canvasFrame.appendChild(h('div', { class: 'w11-anchor-dot is-w', 'aria-hidden': 'true' }));
    canvasFrame.appendChild(h('div', { class: 'w11-anchor-dot is-sw', 'aria-hidden': 'true' }));
    canvasFrame.appendChild(bindResizeHandle('e', 'is-e', 'Потягніть вправо/вліво, щоб змінити ширину полотна'));
    canvasFrame.appendChild(bindResizeHandle('s', 'is-s', 'Потягніть вниз/вгору, щоб змінити висоту полотна'));
    canvasFrame.appendChild(bindResizeHandle('se', 'is-se', 'Потягніть кут, щоб змінити розмір полотна'));

    stageWrap.appendChild(canvasFrame);
    // v7.4.2 RS8: автоматично вміщуємо полотно у видиму область (без обрізання під панеллю шарів)
    const fitCanvasToView = (force) => {
      if (!stageWrap.isConnected || !applyZoom) return;
      const availW = stageWrap.clientWidth - 56;
      const availH = Math.max(300, global.innerHeight - 260);
      if (availW <= 0) return;
      const need = Math.min(availW / getW(), availH / getH()) * 100;
      if (force || (getW() * studioUi.paintZoom / 100 > availW)) applyZoom(Math.max(25, Math.min(100, Math.floor(need / 5) * 5)));
    };
    global.requestAnimationFrame(() => global.requestAnimationFrame(() => fitCanvasToView(false)));

    paintRoot.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z' || e.key === 'я' || e.key === 'Я')) {
        e.preventDefault();
        if (e.shiftKey) doRedo(); else doUndo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y' || e.key === 'н' || e.key === 'Н')) {
        e.preventDefault();
        doRedo();
      } else if (e.key === 'Delete' && (studioUi.selectedElemId || (selRect && selRect.w > 2))) {
        e.preventDefault();
        clearSelectionOrLayer();
      } else if (e.key === 'Escape') {
        selRect = null; selStatusEl.textContent = ''; syncSelCtxBar();
        studioUi.selectedElemId = null; syncElemBar();
        redrawDisplay();
      }
    });

    paintRoot.addEventListener('paste', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      const cd = e.clipboardData;
      if (!cd) return;
      if (cd.items) {
        for (let i = 0; i < cd.items.length; i++) {
          if (cd.items[i].type && cd.items[i].type.indexOf('image/') === 0) {
            const blob = cd.items[i].getAsFile();
            if (blob) {
              const r = new FileReader();
              r.onload = (ev) => insertImageDataUrlAsElement(ev.target.result, 'Вставлено з буфера');
              r.readAsDataURL(blob);
              e.preventDefault();
              return;
            }
          }
        }
      }
      const txt = cd.getData && cd.getData('text/plain');
      if (txt && txt.trim()) {
        addPaintElement({ kind: 'text', text: txt.trim().slice(0, 200), w: 280, h: 80, fontSize: 18, bg: 'rgba(255,255,255,0.9)', color: '#0f172a' });
        selectTool('select');
        e.preventDefault();
      }
    });

    const workspaceRow = h('div', { class: 'w11-workspace' }, [
      leftSliders,
      stageWrap,
      layersHost
    ]);

    const statusBar = h('div', { class: 'w11-statusbar' }, [
      h('div', { style: 'display:flex; gap:14px; align-items:center; flex-wrap:wrap;' }, [
        coordsStatusEl,
        selStatusEl,
        sizeStatusEl
      ]),
      h('div', { style: 'display:flex; gap:6px; align-items:center;' }, [
        h('button', { type: 'button', class: 'w11-sb-btn', title: 'Вмістити полотно у вікно', text: '⤢ Вмістити', onclick: () => fitCanvasToView(true) }),
        h('button', { type: 'button', class: 'w11-sb-btn', title: 'Скинути масштаб на 100%', text: '⊡ 100%', onclick: () => applyZoom(100) }),
        h('button', { type: 'button', class: 'w11-sb-btn', title: 'Зменшити масштаб (−10%)', text: '−', onclick: () => applyZoom(studioUi.paintZoom - 10) }),
        zoomSlider,
        h('button', { type: 'button', class: 'w11-sb-btn', title: 'Збільшити масштаб (+10%)', text: '+', onclick: () => applyZoom(studioUi.paintZoom + 10) }),
        zoomLblEl
      ])
    ]);

    paintRoot.appendChild(topMenuBar);
    paintRoot.appendChild(menuFilePane);
    paintRoot.appendChild(menuEditPane);
    paintRoot.appendChild(menuViewPane);
    paintRoot.appendChild(ribbon);
    paintRoot.appendChild(elementsStrip);
    paintRoot.appendChild(elemInspectorBar);
    paintRoot.appendChild(copilotStrip);
    paintRoot.appendChild(selCtxBar);
    paintRoot.appendChild(workspaceRow);
    paintRoot.appendChild(statusBar);
    paintRoot.appendChild(galleryHost);

    redrawDisplay();
    applyZoom(studioUi.paintZoom);
    return paintRoot;
  }

  /** Головний контейнер вкладки «Студія: Дашборд Дошок, Word, Документи, Таблиці, Notepad & Paint» */
  function buildCreativeStudioTab(storage, opts) {
    const h = SP.DOM.h;
    studioCourse = (opts && opts.activeCourse) || null;
    const onRefresh = opts && opts.onRefresh;
    const isStudent = opts && opts.role === 'student';
    const studioHost = h('div', { style: 'display:flex; flex-direction:column; gap:14px;' });

    const modeTabs = [
      { id: 'word', label: '📘 StudyPlanner Word (Редактор A4 / .DOC)' },
      { id: 'docs', label: '📊 Документи, Таблиці & Друк A4' },
      { id: 'notepad', label: '🗒️ Блокнот (Notepad Pro)' },
      { id: 'paint', label: '🎨 Paint (Windows 11 Studio)' }
    ];

    function buildStudioDashboard() {
      const store = getStudioStore(storage);
      const wordDocs = (SP.WordProcessor && SP.WordProcessor.load) ? SP.WordProcessor.load() : [];
      const boards = [
        { bg: 'white', lbl: '⬜ Біла дошка' },
        { bg: 'grid', lbl: '⊞ Клітинка (Зошит)' },
        { bg: 'chalk', lbl: '🟩 Шкільна дошка' },
        { bg: 'dark', lbl: '🌙 Темна дошка' }
      ];

      return h('section', { class: 'studio-dashboard-card panel', style: 'margin:0;' }, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:10px;' }, [
          h('div', {}, [
            h('strong', { style: 'font-size:0.96rem;', text: isStudent ? '🎛️ Дашборд Студії студента К-41: Дошки Paint & Документи' : '🎛️ Дашборд Студії викладача ЦК F3: Дошки Paint & Документи' }),
            h('div', { style: 'font-size:0.78rem; color:var(--muted);', text: 'Малюйте, додавайте й редагуйте текст, шрифти, фото з обрізкою, зберігайте у PNG/JPG/JPEG/WebP/BMP/SVG/ICO та друкуйте A4.' })
          ]),
          h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, boards.map((bd) =>
            h('button', {
              type: 'button',
              class: 'btn btn-small' + (studioUi.paintBg === bd.bg && studioUi.activeToolTab === 'paint' ? ' btn-primary' : ''),
              text: bd.lbl,
              onclick: () => {
                studioUi.paintBg = bd.bg;
                studioUi.activeToolTab = 'paint';
                paintStudioTab();
              }
            })
          ))
        ]),
        studioCourse ? (() => {
          const c = studioCourse;
          const cDocs = store.documents.filter((d) => d.courseId === c.id).length;
          const cSk = store.savedSketches.filter((x) => x.courseId === c.id).length;
          const cWord = wordDocs.filter((d) => d.courseId === c.id || String(d.title || '').indexOf(c.code) !== -1).length;
          const diag = { cn: 'lan', os: 'os', inf: 'flow', tspp: 'flow', mzkit: 'axes' }[c.id];
          return h('div', { class: 'studio-course-bar' }, [
            h('span', { class: 'studio-course-ico', text: c.icon }),
            h('div', { class: 'studio-course-txt' }, [h('strong', { text: 'Дисципліна: ' + c.title + ' (' + c.code + ')' }), h('small', { text: 'Документів A4: ' + cDocs + ' • малюнків Paint: ' + cSk + ' • Word: ' + cWord + ' • змінюйте дисципліну кнопками вгорі праворуч' })]),
            h('div', { class: 'studio-course-acts' }, [
              h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '📊 Відомість ' + c.code, title: 'Документ A4 з реальними оцінками з журналу «' + c.title + '»', onclick: () => { studioUi.activeToolTab = 'docs'; studioUi.pendingTpl = 'grades'; paintStudioTab(); } }),
              h('button', { type: 'button', class: 'btn btn-small', text: '📄 Документ ' + c.code, onclick: () => { studioUi.activeToolTab = 'docs'; studioUi.pendingTpl = 'blank'; paintStudioTab(); } }),
              h('button', { type: 'button', class: 'btn btn-small', text: '🎨 Схема ' + c.code, title: 'Відкрити Paint і намалювати типову схему для дисципліни', onclick: () => { studioUi.activeToolTab = 'paint'; studioUi.pendingDiagram = diag; paintStudioTab(); } }),
              SP.WordProcessor ? h('button', { type: 'button', class: 'btn btn-small', text: '📘 Word ' + c.code, onclick: () => { const nd = SP.WordProcessor.createDocument(c.title + ' — конспект', '<h1>' + c.title + '</h1><p>Тема заняття: </p><p><br></p>', false); try { const all = SP.WordProcessor.load(); const x = all.find((d) => d.id === nd.id); if (x) { x.courseId = c.id; global.localStorage.setItem('studyplanner.wordDocs', JSON.stringify(all)); } } catch (e) {} studioUi.activeToolTab = 'word'; paintStudioTab(); toast('Створено Word-документ для «' + c.title + '» 📘', false); } }) : null
            ])
          ]);
        })() : null,
        h('div', { class: 'studio-dash-kpis' }, [
          h('button', {
            type: 'button', class: 'studio-kpi-tile' + (studioUi.activeToolTab === 'paint' ? ' is-active' : ''),
            onclick: () => { studioUi.activeToolTab = 'paint'; paintStudioTab(); }
          }, [
            (SP.AppIcons ? h('span', { class: 'studio-kpi-ico is-app' }, [SP.AppIcons.el('paint', 40)]) : h('span', { class: 'studio-kpi-ico', text: '🎨' })),
            h('div', {}, [
              h('strong', { text: 'Дошка Paint: ' + (studioUi.paintWidth || 960) + '×' + (studioUi.paintHeight || 520) }),
              h('small', { text: 'Елементів: ' + studioUi.paintElements.length + ' • Збережень: ' + store.savedSketches.length })
            ])
          ]),
          h('button', {
            type: 'button', class: 'studio-kpi-tile' + (studioUi.activeToolTab === 'docs' ? ' is-active' : ''),
            onclick: () => { studioUi.activeToolTab = 'docs'; paintStudioTab(); }
          }, [
            (SP.AppIcons ? h('span', { class: 'studio-kpi-ico is-app' }, [SP.AppIcons.el('docs', 40)]) : h('span', { class: 'studio-kpi-ico', text: '📊' })),
            h('div', {}, [
              h('strong', { text: 'Документи A4: ' + store.documents.length }),
              h('small', { text: 'Таблиці, прев’ю A4, Excel .CSV' })
            ])
          ]),
          h('button', {
            type: 'button', class: 'studio-kpi-tile' + (studioUi.activeToolTab === 'word' ? ' is-active' : ''),
            onclick: () => { studioUi.activeToolTab = 'word'; paintStudioTab(); }
          }, [
            (SP.AppIcons ? h('span', { class: 'studio-kpi-ico is-app' }, [SP.AppIcons.el('word', 40)]) : h('span', { class: 'studio-kpi-ico', text: '📘' })),
            h('div', {}, [
              h('strong', { text: 'Word: ' + wordDocs.length + ' док.' }),
              h('small', { text: 'Поля, шрифти, ДСТУ, .DOC' })
            ])
          ]),
          h('button', {
            type: 'button', class: 'studio-kpi-tile' + (studioUi.activeToolTab === 'notepad' ? ' is-active' : ''),
            onclick: () => { studioUi.activeToolTab = 'notepad'; paintStudioTab(); }
          }, [
            (SP.AppIcons ? h('span', { class: 'studio-kpi-ico is-app' }, [SP.AppIcons.el('notepad', 40)]) : h('span', { class: 'studio-kpi-ico', text: '🗒️' })),
            h('div', {}, [
              h('strong', { text: 'Блокнот Pro' }),
              h('small', { text: (store.notepadText ? store.notepadText.length : 0) + ' симв. • .TXT / .MD' })
            ])
          ])
        ])
      ]);
    }

    function paintStudioTab() {
      const savedScrollY = global.scrollY || global.pageYOffset || 0;
      if (studioHost.offsetHeight > 0) studioHost.style.minHeight = studioHost.offsetHeight + 'px';
      studioHost.textContent = '';

      let bodyNode;
      if (studioUi.activeToolTab === 'word' && SP.WordProcessor) {
        bodyNode = h('div', {});
        SP.WordProcessor.render(bodyNode, { embedded: true, storage: storage, onRouteRefresh: onRefresh });
      } else if (studioUi.activeToolTab === 'docs') {
        bodyNode = buildDocsAndTablesPanel(storage);
      } else if (studioUi.activeToolTab === 'notepad') {
        bodyNode = buildNotepadPanel(storage);
      } else {
        bodyNode = buildPaintPanel(storage, opts && opts.onAttachSketch);
      }

      studioHost.appendChild(buildStudioDashboard());
      const hubTabs = h('div', { class: 'smart-hub-tabs studio-hub-tabs', style: 'border-radius:12px; border:1px solid var(--border); justify-content:space-between;' }, [
        h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, modeTabs.map((mt) =>
          h('button', {
            type: 'button',
            class: 'smart-hub-tab' + (studioUi.activeToolTab === mt.id ? ' active' : ''),
            text: mt.label,
            onclick: () => { studioUi.activeToolTab = mt.id; paintStudioTab(); }
          })
        )),
        h('a', { href: '#/docs', class: 'btn btn-small btn-primary', text: '📘 Відкрити Word окремо (#/docs) ↗' })
      ]);
      studioHost.appendChild(hubTabs);
      studioHost.appendChild(bodyNode);

      if (studioUi.scrollToTool) {
        studioUi.scrollToTool = false;
        global.requestAnimationFrame(() => { studioHost.style.minHeight = ''; });
        global.setTimeout(() => { if (hubTabs.isConnected) { const y = hubTabs.getBoundingClientRect().top + (global.scrollY || 0) - 86; global.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); } }, 380);
        return;
      }
      if (savedScrollY > 0) global.scrollTo(0, savedScrollY);
      global.requestAnimationFrame(() => {
        studioHost.style.minHeight = '';
        if (savedScrollY > 0) global.scrollTo(0, savedScrollY);
      });
    }

    paintStudioTab();
    return studioHost;
  }

  /* ==========================================================================
     4. ХАБ СЕРВІСІВ GOOGLE ФОРМИ, CLASSROOM, MEET, GEMINI & GEM-БОТ
     ========================================================================== */
  function buildEcosystemAndFormsTab(storage, opts) {
    const h = SP.DOM.h;
    const badge = SP.DOM.badge;
    const toast = SP.DOM.toast;
    const store = getStudioStore(storage);
    const aiCfg = storage.getAiConfig();
    const onRefresh = opts.onRefresh;

    const fTitle = h('input', { type: 'text', placeholder: 'Назва тесту / опитування у Google Формах...' });
    const fCourse = h('select', {}, (opts.disciplines || []).map((d) => h('option', { value: d.title, text: d.icon + ' ' + d.title })));
    const fDur = h('input', { type: 'number', min: '5', max: '180', value: '25', placeholder: 'Час (хв)' });
    const fUrl = h('input', { type: 'url', value: 'https://docs.google.com/forms/create', placeholder: 'Посилання на створену Google Форму...' });

    const serviceCards = [
      {
        icon: 'img/icons/icon-classroom.svg',
        title: 'Google Classroom',
        desc: 'Публікація потоків, курсів, завдань та перевірка зданих робіт студентів.',
        btn: '🏫 Відкрити Classroom ↗',
        url: 'https://classroom.google.com/'
      },
      {
        icon: 'img/icons/icon-forms.svg',
        title: 'Google Форми (Тести & КР)',
        desc: 'Створення онлайн-тестувань із автоперевіркою балів, опитувань та анкет.',
        btn: '📝 Створити Google Форму ↗',
        url: 'https://docs.google.com/forms/create'
      },
      {
        icon: 'img/icons/icon-meet.svg',
        title: 'Google Meet (Зустрічі)',
        desc: 'Організація онлайн-лекцій, захистів практики, консультацій і засідань ЦК.',
        btn: '📹 Організувати зустріч',
        action: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openMeetSchedulerModal(); else openExternal('https://meet.google.com/new'); }
      },
      {
        icon: 'img/icons/icon-gemini.svg',
        title: 'Google Gemini AI',
        desc: 'Штучний інтелект для генерації тестів, силабусів, практичних кейсів і аналітики.',
        btn: '✨ Перейти у Gemini ↗',
        url: 'https://gemini.google.com/app'
      },
      {
        icon: 'img/icons/icon-gemini.svg',
        title: aiCfg.gemBotName || 'Gem-Бот Викладача',
        desc: 'Персональний спеціалізований Gem-асистент циклової комісії комп’ютерних наук.',
        btn: '💎 Відкрити Gem-Бот ↗',
        url: aiCfg.gemBotUrl || 'https://gemini.google.com/gems/view'
      },
      {
        icon: 'img/icons/icon-gmail.svg',
        title: 'Gmail & Розсилки',
        desc: 'Швидке надсилання запрошень на конференції, олімпіади та результатів робіт.',
        btn: '✉️ Написати в Gmail',
        action: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openGmailQuickModal(); else openExternal('https://mail.google.com/'); }
      }
    ];

    return h('div', { style: 'display:flex; flex-direction:column; gap:16px;' }, [
      h('div', { class: 'ecosystem-cards-grid' }, serviceCards.map((sc) =>
        h('div', { class: 'panel', style: 'margin:0; display:flex; flex-direction:column; justify-content:space-between; gap:10px;' }, [
          h('div', { style: 'display:flex; align-items:center; gap:12px;' }, [
            h('img', { src: sc.icon, alt: sc.title, width: '40', height: '40' }),
            h('strong', { style: 'font-size:1rem;', text: sc.title })
          ]),
          h('p', { style: 'margin:0; font-size:0.84rem; color:var(--text-secondary);', text: sc.desc }),
          h('button', {
            type: 'button',
            class: 'btn btn-small btn-primary',
            text: sc.btn,
            onclick: () => sc.action ? sc.action() : openExternal(sc.url)
          })
        ])
      )),

      h('section', { class: 'panel', style: 'margin:0;' }, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;' }, [
          h('h3', { style: 'margin:0;', text: '📝 Реєстр тестів та контрольних у Google Формах (' + store.googleForms.length + ')' }),
          h('button', {
            type: 'button',
            class: 'btn btn-small btn-celebrate',
            text: '➕ Відкрити конструктор Google Форм ↗',
            onclick: () => openExternal('https://docs.google.com/forms/create')
          })
        ]),

        h('div', { style: 'display:grid; grid-template-columns:1.5fr 1.1fr 110px 1.2fr auto; gap:8px; margin-bottom:14px;' }, [
          fTitle,
          fCourse,
          fDur,
          fUrl,
          h('button', {
            type: 'button',
            class: 'btn btn-small btn-primary',
            text: '💾 Додати форму',
            onclick: () => {
              if (!fTitle.value.trim()) { toast('Введіть назву тесту Google Форми', true); return; }
              store.googleForms.unshift({
                id: SP.newId('gf-'),
                title: fTitle.value.trim(),
                course: fCourse.value,
                durationMin: Math.max(5, Number(fDur.value) || 25),
                questionsCount: 20,
                url: fUrl.value.trim() || 'https://docs.google.com/forms/create',
                note: 'Онлайн-тестування через Google Форми'
              });
              storage.setTeacherStudio(store);
              toast('Тестову Google Форму додано до реєстру кабінету! 📝', false);
              onRefresh();
            }
          })
        ]),

        h('div', { style: 'display:flex; flex-direction:column; gap:10px;' }, store.googleForms.map((gf) =>
          h('div', { class: 'meet-item-card' }, [
            h('div', { style: 'flex:1; min-width:220px;' }, [
              h('div', { style: 'display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:4px;' }, [
                badge('badge-IN_PROGRESS', gf.course),
                badge('badge-DONE', '⏱️ Час на тест: ' + gf.durationMin + ' хв')
              ]),
              h('strong', { style: 'display:block; font-size:0.96rem;', text: gf.title }),
              gf.note ? h('span', { style: 'font-size:0.8rem; color:var(--muted);', text: gf.note }) : null
            ]),
            h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, [
              h('button', {
                type: 'button',
                class: 'btn btn-small btn-primary',
                text: '📝 Відкрити форму ↗',
                onclick: () => openExternal(gf.url)
              }),
              opts.onLaunchTimedTest ? h('button', {
                type: 'button',
                class: 'btn btn-small btn-celebrate',
                title: 'Запустити таймер проведення цього тестування та закріпити годинник',
                text: '⏱️ Провести тест (' + gf.durationMin + ' хв)',
                onclick: () => opts.onLaunchTimedTest(gf.durationMin, 'Тестування: ' + gf.title)
              }) : null,
              h('button', {
                type: 'button',
                class: 'table-icon-action',
                title: 'Скопіювати посилання на тест для студентів',
                text: '📋',
                onclick: () => SP.DOM.copyText(gf.title + ' (' + gf.durationMin + ' хв): ' + gf.url).then(() => toast('Посилання на тест скопійовано!', false))
              }),
              h('button', {
                type: 'button',
                class: 'table-icon-action danger',
                title: 'Видалити з реєстру',
                text: '🗑️',
                onclick: () => {
                  store.googleForms = store.googleForms.filter((x) => x.id !== gf.id);
                  storage.setTeacherStudio(store);
                  onRefresh();
                }
              })
            ])
          ])
        ))
      ])
    ]);
  }

  /* ==========================================================================
     5. ЦЕНТР ПІДТРИМКИ СТУДЕНТА І ВИКЛАДАЧА + ОФІЦІЙНА КАРТКА АВТОРА ПРОЄКТУ
     ========================================================================== */
  function buildSupportAndAuthorBlock(storage, roleLabel, onRefresh) {
    const h = SP.DOM.h;
    const badge = SP.DOM.badge;
    const toast = SP.DOM.toast;
    const tickets = storage ? storage.getSupportTickets() : [];

    const authorCard = h('section', { class: 'author-executive-card', 'aria-label': 'Автор та власник проєкту StudyPlanner' }, [
      h('div', { class: 'author-exec-left' }, [
        h('div', {
          class: 'avatar-luxury-frame frame-royal-cyan',
          title: 'Натисніть для перегляду фото автора проєкту у повному розмірі',
          onclick: () => SP.DOM.showLightbox('img/avatars/author-kovalyshyn.jpg', 'Максим Ковалишин — Автор та власник StudyPlanner')
        }, [
          h('div', { class: 'avatar-luxury-ring' }),
          h('img', {
            src: 'img/avatars/author-kovalyshyn.jpg',
            alt: 'Максим Ковалишин — Автор проєкту StudyPlanner',
            class: 'avatar-luxury-img'
          }),
          h('span', { class: 'avatar-frame-badge', text: 'CEO • К-41' })
        ]),
        h('div', { class: 'author-exec-info' }, [
          h('div', { style: 'display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:4px;' }, [
            badge('badge-DONE', '👑 Власник проєкту StudyPlanner'),
            badge('badge-IN_PROGRESS', '🎓 Студент групи К-41')
          ]),
          h('h3', { style: 'margin:0 0 4px; font-size:1.34rem;', text: 'Автор: Максим Ковалишин' }),
          h('p', { style: 'margin:0 0 10px; font-size:0.88rem; color:var(--text-secondary); line-height:1.55;', text: 'Студент групи К-41, власник та головний архітектор проєкту StudyPlanner v7.4.2 (build 754) RS8. Технічна підтримка, розвиток екосистеми для студентів і викладачів та оперативний зворотний зв’язок.' }),
          h('div', { class: 'author-contact-pills' }, [
            h('a', {
              href: 'https://t.me/MaxNT_Official',
              target: '_blank',
              rel: 'noopener noreferrer',
              class: 'contact-social-btn tg-btn'
            }, [
              h('img', { src: 'img/icons/icon-telegram.svg', alt: 'Telegram', width: '22', height: '22' }),
              h('span', {}, ['CEO: ', h('strong', { text: '@MaxNT_Official' })])
            ]),
            h('a', {
              href: 'mailto:maxkovalyshyn2017@gmail.com',
              class: 'contact-social-btn gmail-btn'
            }, [
              h('img', { src: 'img/icons/icon-gmail.svg', alt: 'Gmail', width: '22', height: '22' }),
              h('span', {}, ['Пошта автора: ', h('strong', { text: 'maxkovalyshyn2017@gmail.com' })])
            ]),
            h('a', {
              href: 'mailto:solonynkonm_v@sclnau.com.ua',
              class: 'contact-social-btn gmail-btn'
            }, [
              h('img', { src: 'img/icons/icon-gmail.svg', alt: 'Gmail', width: '22', height: '22' }),
              h('span', {}, ['Пошта викладача (Солонинко Н. М.): ', h('strong', { text: 'solonynkonm_v@sclnau.com.ua' })])
            ]),
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              text: '✉️ Написати через веб-Gmail ↗',
              onclick: () => {
                if (SP.WorkspaceDock) {
                  SP.WorkspaceDock.openGmailQuickModal(
                    'maxkovalyshyn2017@gmail.com',
                    'Зворотний зв’язок щодо StudyPlanner v7.4.2 (' + (roleLabel || 'Користувач') + ')',
                    'Вітаю, Максиме!\nЗвертаюся щодо платформи StudyPlanner v7.2.5:\n\n'
                  );
                }
              }
            })
          ])
        ])
      ])
    ]);

    const supTopic = h('input', { type: 'text', placeholder: 'Тема звернення або пропозиції з покращення...' });
    const supMsg = h('textarea', { style: 'min-height:76px;', placeholder: 'Опишіть питання (напр. допомога з тестуванням, журналом, експортом чи синхронізацією)...' });

    const faqs = [
      {
        q: '⏱️ Як запустити годинник та таймер під час проведення тестування?',
        a: 'У Кабінеті викладача відкрийте розділ «5. Годинник, Таймер & Секундомір» (або натисніть «📌 Закріпити таймер» у верхній хроно-панелі). Ви можете перемикати 3 формати годинника (Цифровий, Циферблат зі стрілками, 00:00:00), ставити на паузу, продовжувати та засікати час.'
      },
      {
        q: '📝 Як призначити контрольну чи тестування з файлами та дедлайном?',
        a: 'У вкладці «3. Завдання, Тести & Контрольні» оберіть категорію (Тестування / Контрольна / Лабораторна), вкажіть тему, термін здачі, прикріпіть файл або посилання на Google Форму й натисніть «Опублікувати». Картку можна закріпити 📌, редагувати або синхронізувати зі студентським планом.'
      },
      {
        q: '🖨️ Як роздрукувати відомість, таблицю або резюме?',
        a: 'У розділі «6. Студія: Документи, Таблиці, Блокнот & Paint» відредагуйте потрібну таблицю та контекст і натисніть «🖨️ Друкувати документ / таблицю (A4)». Для друку студентського резюме відкрийте «💼 Портфоліо → 📄 Резюме / CV (A4)».'
      }
    ];

    const supportSplit = h('div', { class: 'extra-widgets-grid', style: 'margin-top:14px;' }, [
      h('section', { class: 'panel', style: 'margin:0;' }, [
        h('div', { style: 'display:flex; align-items:center; gap:10px; margin-bottom:10px;' }, [
          h('img', { src: 'img/icons/icon-support.svg', alt: 'Підтримка', width: '32', height: '32' }),
          h('h3', { style: 'margin:0; font-size:1.05rem;', text: '🛟 Центр підтримки для викладача та студента' })
        ]),
        h('div', { style: 'display:flex; flex-direction:column; gap:8px; margin-bottom:12px;' }, faqs.map((f) =>
          h('details', { class: 'support-faq-item' }, [
            h('summary', { text: f.q }),
            h('p', { text: f.a })
          ])
        ))
      ]),

      h('section', { class: 'panel', style: 'margin:0;' }, [
        h('h3', { style: 'margin:0 0 8px; font-size:1.05rem;', text: '📨 Служба зворотного зв’язку (' + (roleLabel || 'Кабінет') + ')' }),
        h('p', { style: 'margin:0 0 10px; font-size:0.83rem; color:var(--muted);', text: 'Залиште запит у журналі підтримки або миттєво надішліть автору проєкту в Telegram чи Gmail:' }),
        h('div', { style: 'display:flex; flex-direction:column; gap:8px;' }, [
          supTopic,
          supMsg,
          h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap;' }, [
            h('button', {
              type: 'button',
              class: 'btn btn-small btn-primary',
              text: '💾 Зареєструвати звернення',
              onclick: () => {
                if (!supTopic.value.trim()) { toast('Вкажіть тему звернення', true); return; }
                if (storage) {
                  const next = [{
                    id: SP.newId('sup-'),
                    role: roleLabel || 'Користувач',
                    author: roleLabel === 'Викладач ЦК F3' ? 'Солонинко Наталія Миколаївна' : 'Студент К-41',
                    topic: supTopic.value.trim(),
                    message: supMsg.value.trim(),
                    status: 'Прийнято в роботу',
                    createdAt: new Date().toISOString()
                  }].concat(tickets).slice(0, 15);
                  storage.setSupportTickets(next);
                }
                SP.DOM.fireConfetti(1000);
                toast('Звернення зареєстровано у Центрі підтримки! ✅', false);
                if (onRefresh) onRefresh();
              }
            }),
            h('a', {
              href: 'https://t.me/MaxNT_Official',
              target: '_blank',
              rel: 'noopener noreferrer',
              class: 'btn btn-small',
              text: '✈️ Telegram @MaxNT_Official ↗'
            }),
            h('a', {
              href: 'mailto:maxkovalyshyn2017@gmail.com',
              class: 'btn btn-small',
              text: '📧 maxkovalyshyn2017@gmail.com'
            })
          ])
        ]),
        tickets.length > 0 ? h('div', { style: 'margin-top:12px; display:flex; flex-direction:column; gap:6px;' }, tickets.slice(0, 3).map((tk) =>
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:0.8rem; padding:6px 10px; border-radius:8px; background:var(--surface-card); border:1px solid var(--border);' }, [
            h('span', { text: '📌 ' + tk.topic + ' (' + tk.role + ')' }),
            badge('badge-DONE', tk.status)
          ])
        )) : null
      ])
    ]);

    return h('div', {}, [authorCard, supportSplit]);
  }

  function setActiveToolTab(tabId, scrollTo) {
    if (['word', 'docs', 'notepad', 'paint'].indexOf(tabId) !== -1) {
      studioUi.activeToolTab = tabId;
      if (scrollTo) studioUi.scrollToTool = true;
    }
  }

  SP.TeacherStudio = {
    getStudioStore: getStudioStore,
    setActiveToolTab: setActiveToolTab,
    buildCreativeStudioTab: buildCreativeStudioTab,
    buildEcosystemAndFormsTab: buildEcosystemAndFormsTab,
    buildSupportAndAuthorBlock: buildSupportAndAuthorBlock,
    printTeacherDocument: printTeacherDocument
  };
})(window);
