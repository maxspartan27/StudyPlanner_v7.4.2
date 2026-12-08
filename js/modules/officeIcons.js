/**
 * modules/officeIcons.js — [UI Subsystem] Монохромні SVG-іконки у стилі Microsoft Office (Fluent) для Word та PowerPoint.
 * SP.OfficeIcons.svg(name, size) → SVGElement; SP.OfficeIcons.fromEmoji(text) → { icon, label } для автоматичної заміни емодзі.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const NS = 'http://www.w3.org/2000/svg';

  // Кожна іконка — масив примітивів у полі 20×20. Рядок = path d; об'єкт = довільний елемент.
  const I = {
    save: ['M4 3h10l3 3v11H4z', 'M7 3v4h6V3', 'M7 17v-5h6v5'],
    undo: ['M7 4L3.5 7.5 7 11', 'M3.5 7.5H12a4.5 4.5 0 010 9H8'],
    redo: ['M13 4l3.5 3.5L13 11', 'M16.5 7.5H8a4.5 4.5 0 000 9h4'],
    paste: ['M7 4H5.5A1.5 1.5 0 004 5.5v11A1.5 1.5 0 005.5 18h9a1.5 1.5 0 001.5-1.5v-11A1.5 1.5 0 0014.5 4H13', 'M7.5 2.5h5v3h-5z'],
    copy: ['M7.5 7.5h9v10h-9z', 'M4 13.5V3.5h9'],
    cut: [{ t: 'circle', cx: 6, cy: 15, r: 2.3 }, { t: 'circle', cx: 14, cy: 15, r: 2.3 }, 'M7.6 13.3L14.5 3', 'M12.4 13.3L5.5 3'],
    painter: ['M4 3h10v4H4z', 'M14 5h2.5v4.5H10V12', 'M9 12h2v5.5H9z'],
    clearFormat: ['M3.5 16L8.5 4h2l3 7', 'M5.5 11.5h5', 'M13 13.5l4 4m0-4l-4 4'],
    alignLeft: ['M3 4.5h14M3 8.5h9M3 12.5h14M3 16.5h9'],
    alignCenter: ['M3 4.5h14M5.5 8.5h9M3 12.5h14M5.5 16.5h9'],
    alignRight: ['M3 4.5h14M8 8.5h9M3 12.5h14M8 16.5h9'],
    justify: ['M3 4.5h14M3 8.5h14M3 12.5h14M3 16.5h14'],
    bullets: [{ t: 'circle', cx: 4, cy: 5, r: 1.2, f: 1 }, { t: 'circle', cx: 4, cy: 10, r: 1.2, f: 1 }, { t: 'circle', cx: 4, cy: 15, r: 1.2, f: 1 }, 'M8 5h9M8 10h9M8 15h9'],
    numbering: [{ t: 'text', x: 1.8, y: 7, s: 5.5, v: '1' }, { t: 'text', x: 1.8, y: 12, s: 5.5, v: '2' }, { t: 'text', x: 1.8, y: 17, s: 5.5, v: '3' }, 'M8 5h9M8 10h9M8 15h9'],
    outdent: ['M9 5h8M9 10h8M9 15h8M3 3.5h14M6 8l-3 2.5L6 13'],
    indent: ['M9 5h8M9 10h8M9 15h8M3 3.5h14M3 8l3 2.5L3 13'],
    find: [{ t: 'circle', cx: 8.5, cy: 8.5, r: 5 }, 'M12.3 12.3L17 17'],
    replace: ['M4 7h10.5l-2.5-2.5', 'M16 13H5.5L8 15.5'],
    select: ['M5 3v14l3.5-3.5 2.5 5 2-1-2.5-5H15z'],
    table: ['M3 4h14v12H3z', 'M3 8h14M3 12h14M7.7 4v12M12.3 4v12'],
    picture: ['M3 4h14v12H3z', 'M3 14l4-4.5 3 3 2-2 5 4.5', { t: 'circle', cx: 13, cy: 7.5, r: 1.4 }],
    video: ['M3 5h10v10H3z', 'M13 8.5l4-2.5v8l-4-2.5'],
    youtube: ['M2.5 6.5c0-1.4 1-2.5 2.4-2.5h10.2c1.4 0 2.4 1.1 2.4 2.5v7c0 1.4-1 2.5-2.4 2.5H4.9c-1.4 0-2.4-1.1-2.4-2.5z', 'M8.5 7.5v5l4-2.5z'],
    link: ['M8.5 11.5a3.2 3.2 0 004.5 0l2.6-2.6a3.2 3.2 0 00-4.5-4.5L10 5.5', 'M11.5 8.5a3.2 3.2 0 00-4.5 0l-2.6 2.6a3.2 3.2 0 004.5 4.5L10 14.5'],
    shapes: [{ t: 'circle', cx: 7, cy: 7.5, r: 4.3 }, 'M9 9h8v8H9z'],
    chart: ['M3 17h14', 'M5 17V10M9 17V5M13 17v-8M17 17v-4'],
    pageBreak: ['M5 2.5v5h10v-5M5 17.5v-5h10v5', 'M2.5 10h2M7 10h2M11 10h2M15.5 10h2'],
    coverPage: ['M5 2.5h10v15H5z', 'M7.5 6h5M7.5 8.5h5', 'M8 12.5h4'],
    header: ['M4 2.5h12v15H4z', 'M4 6h12', 'M6.5 4.3h5'],
    symbol: [{ t: 'text', x: 3.5, y: 15.5, s: 14, v: 'Ω' }],
    equation: [{ t: 'text', x: 4, y: 15.5, s: 14, v: 'π' }],
    date: ['M3.5 5h13v12h-13z', 'M3.5 8.5h13M7 3v3.5M13 3v3.5', 'M6.5 11.5h2M11 11.5h2M6.5 14h2'],
    hr: ['M3 10h14', 'M3 6h6M3 14h6'],
    code: ['M7 6l-4 4 4 4M13 6l4 4-4 4M11 4.5l-2 11'],
    comment: ['M3.5 4h13v9h-7l-3.5 3v-3H3.5z'],
    lock: ['M5 9h10v8.5H5z', 'M7 9V6.5a3 3 0 016 0V9'],
    unlock: ['M5 9h10v8.5H5z', 'M7 9V6.5a3 3 0 015.6-1.5'],
    print: ['M5.5 7V3h9v4', 'M3.5 7h13v7h-2', 'M5.5 14h-2', 'M5.5 11h9v6.5h-9z'],
    share: ['M10 12V3M6.5 6.5L10 3l3.5 3.5', 'M5 9.5H4v8h12v-8h-1'],
    eye: ['M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z', { t: 'circle', cx: 10, cy: 10, r: 2.5 }],
    mic: ['M10 3a2.5 2.5 0 0 1 2.5 2.5v4a2.5 2.5 0 0 1-5 0v-4A2.5 2.5 0 0 1 10 3z', 'M5 9.5a5 5 0 0 0 10 0M10 14.5V17M7 17h6'],
    speaker: ['M3.5 7.5h3l4-3.5v12l-4-3.5h-3z', 'M13.5 7a4 4 0 010 6M15.5 5a7 7 0 010 10'],
    translate: [{ t: 'text', x: 1.5, y: 12, s: 10, v: 'A' }, { t: 'text', x: 9.5, y: 18, s: 9, v: 'Я' }, 'M11 3.5h6'],
    spell: [{ t: 'text', x: 1, y: 10, s: 7.5, v: 'ABC' }, 'M7 15l2.5 2.5L17 11'],
    stats: [{ t: 'text', x: 1.5, y: 9, s: 7.5, v: 'ABC' }, { t: 'text', x: 3, y: 17.5, s: 7.5, v: '123' }],
    watermark: ['M10 3s5 5.5 5 9a5 5 0 01-10 0c0-3.5 5-9 5-9z'],
    margins: ['M3.5 2.5h13v15h-13z', 'M6.5 2.5v15M13.5 2.5v15M3.5 5.5h13M3.5 14.5h13'],
    orientation: ['M6 2.5h8v10H6z', 'M3 9.5h14v8H3z'],
    columns: ['M3 3.5h6v13H3zM11 3.5h6v13h-6z'],
    spacing: ['M9 5h8M9 10h8M9 15h8', 'M4.5 3v14M2.5 5l2-2 2 2M2.5 15l2 2 2-2'],
    toc: ['M3 4.5h14M5.5 8.5h11.5M5.5 12.5h11.5M3 16.5h14'],
    footnote: [{ t: 'text', x: 1, y: 15, s: 10, v: 'ab' }, { t: 'text', x: 13, y: 9, s: 7, v: '1' }],
    bibliography: ['M4 3.5h5v13H4zM9 3.5h4v13H9z', 'M13.5 4l3.2.8-3 12.4'],
    caption: ['M3.5 3h13v9h-13z', 'M5.5 15h9M7.5 17.5h5'],
    newDoc: ['M5 2.5h7l3.5 3.5v11.5H5z', 'M12 2.5V6h3.5', 'M10 9v6M7 12h6'],
    open: ['M2.5 5.5h5l1.5 1.5h8.5v9.5h-15z', 'M2.5 9h15'],
    newSlide: ['M2.5 4.5h15v10h-15z', 'M10 7v5M7.5 9.5h5', 'M6 17.5h8'],
    layout: ['M2.5 4h15v12h-15z', 'M2.5 7.5h15M9 7.5V16'],
    reset: ['M4.5 10a5.5 5.5 0 109.6-3.6', 'M15 3v4h-4'],
    trash: ['M4 5.5h12M8 5.5V3.5h4v2', 'M5.5 5.5l1 12h7l1-12', 'M8.5 8.5v6M11.5 8.5v6'],
    duplicate: ['M3 6h10v10H3z', 'M7 6V3h10v10h-4'],
    play: ['M6 3.5v13l10.5-6.5z'],
    playStart: ['M4 3.5v13', 'M7.5 3.5v13L17 10z'],
    notes: ['M3.5 3h13v14h-13z', 'M6 7h8M6 10h8M6 13h5'],
    sorter: ['M3 3.5h6v5H3zM11 3.5h6v5h-6zM3 11.5h6v5H3zM11 11.5h6v5h-6z'],
    normalView: ['M2.5 3.5h15v13h-15z', 'M7 3.5v13', 'M9 6h6.5v6H9z'],
    grid: ['M3 3h14v14H3z', 'M7.7 3v14M12.3 3v14M3 7.7h14M3 12.3h14'],
    palette: ['M10 2.5a7.5 7.5 0 000 15c1.4 0 1.6-1.1 1-2-.7-1-.2-2.5 1.2-2.5H15a2.5 2.5 0 002.5-2.5c0-4.4-3.4-8-7.5-8z', { t: 'circle', cx: 6.5, cy: 9, r: 1, f: 1 }, { t: 'circle', cx: 9, cy: 6, r: 1, f: 1 }, { t: 'circle', cx: 13, cy: 6.5, r: 1, f: 1 }],
    transition: ['M2.5 4h8v12h-8z', 'M12.5 4h5v12h-5', 'M8 10h6.5M12.5 8l2 2-2 2'],
    animation: ['M10 2.5l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 7.8l5-.7z'],
    laser: [{ t: 'circle', cx: 14.5, cy: 5.5, r: 2.5, f: 1 }, 'M3 17l8.5-8.5'],
    timer: [{ t: 'circle', cx: 10, cy: 11, r: 6.5 }, 'M10 7.5V11l2.5 2M8 2.5h4'],
    attach: ['M14.5 9.5l-5.3 5.3a3.3 3.3 0 01-4.7-4.7l6-6a2.2 2.2 0 013.1 3.1l-6 6a1.1 1.1 0 01-1.6-1.6l5.3-5.3'],
    fill: ['M4 9l6-6 6 6-6 6z', 'M16 12.5s1.5 2 1.5 3a1.5 1.5 0 01-3 0c0-1 1.5-3 1.5-3z', 'M3 18h14'],
    border: ['M3 3h14v14H3z', 'M3 10h14M10 3v14'],
    checkbox: ['M3.5 3.5h13v13h-13z', 'M6.5 10l2.5 2.5L14 7'],
    sortAZ: [{ t: 'text', x: 1, y: 8.5, s: 7, v: 'A' }, { t: 'text', x: 1, y: 17.5, s: 7, v: 'Я' }, 'M14 3v14M11.5 14.5L14 17l2.5-2.5'],
    caseUp: [{ t: 'text', x: 1, y: 15, s: 12, v: 'Aa' }],
    grow: [{ t: 'text', x: 1, y: 16, s: 13, v: 'A' }, 'M13.5 7l2-2.5 2 2.5'],
    shrink: [{ t: 'text', x: 1.5, y: 16, s: 11, v: 'A' }, 'M13.5 4.5l2 2.5 2-2.5'],
    subscript: [{ t: 'text', x: 1, y: 13, s: 11, v: 'x' }, { t: 'text', x: 10.5, y: 18, s: 7, v: '2' }],
    superscript: [{ t: 'text', x: 1, y: 16, s: 11, v: 'x' }, { t: 'text', x: 10.5, y: 8, s: 7, v: '2' }],
    strike: [{ t: 'text', x: 2, y: 15, s: 11, v: 'ab' }, 'M1.5 11h17'],
    highlight: ['M5 13l7.5-7.5 3 3L8 16H5z', 'M11 7l3 3'],
    fontColor: ['M5 14L9 3.5h2L15 14', 'M6.5 10.5h7'],
    settings: [{ t: 'circle', cx: 10, cy: 10, r: 2.6 }, 'M10 2.5v2.2M10 15.3v2.2M2.5 10h2.2M15.3 10h2.2M4.7 4.7l1.6 1.6M13.7 13.7l1.6 1.6M4.7 15.3l1.6-1.6M13.7 6.3l1.6-1.6'],
    help: [{ t: 'circle', cx: 10, cy: 10, r: 7.5 }, 'M7.8 7.8a2.3 2.3 0 114 1.6c-.8.6-1.8 1.1-1.8 2.3', { t: 'circle', cx: 10, cy: 14.6, r: 0.6, f: 1 }],
    keyboard: ['M2.5 5.5h15v9h-15z', 'M5 8.5h1M8 8.5h1M11 8.5h1M14 8.5h1M6 11.5h8'],
    focus: ['M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4'],
    readMode: ['M10 5.5c-1.5-1.3-4-2-7-2v12c3 0 5.5.7 7 2 1.5-1.3 4-2 7-2v-12c-3 0-5.5.7-7 2zM10 5.5v12'],
    web: [{ t: 'circle', cx: 10, cy: 10, r: 7.5 }, 'M2.5 10h15M10 2.5c2.5 2.5 2.5 12.5 0 15M10 2.5c-2.5 2.5-2.5 12.5 0 15'],
    ruler: ['M2.5 7h15v6h-15z', 'M5.5 7v2.5M8.5 7v1.5M11.5 7v2.5M14.5 7v1.5'],
    sidebar: ['M2.5 3.5h15v13h-15z', 'M7.5 3.5v13'],
    zoom100: [{ t: 'text', x: 0.5, y: 14, s: 8, v: '100' }],
    version: [{ t: 'circle', cx: 10, cy: 10, r: 7 }, 'M10 6v4l3 2', 'M2 6.5l1 3 3-1'],
    mail: ['M2.5 4.5h15v11h-15z', 'M2.5 5l7.5 6 7.5-6'],
    download: ['M10 3v10M6 9.5l4 4 4-4M3.5 16.5h13'],
    text: [{ t: 'text', x: 3, y: 16, s: 15, v: 'A' }],
    textbox: ['M3 4h14v12H3z', 'M7 7.5h6M10 7.5v6'],
    smartart: ['M2.5 7h4.5v6H2.5zM13 7h4.5v6H13z', 'M7 10h6M11 8l2 2-2 2'],
    users: [{ t: 'circle', cx: 7.5, cy: 7, r: 2.8 }, 'M2.5 17c0-3 2.2-5 5-5s5 2 5 5', { t: 'circle', cx: 14, cy: 7.5, r: 2.2 }, 'M14 12c2.2 0 3.5 1.7 3.5 4'],
    bell: ['M5 14V9a5 5 0 0110 0v5l1.5 1.5h-13z', 'M8.5 17.5h3'],
    tasks: ['M3.5 4.5l1.5 1.5 2.5-2.5M3.5 10l1.5 1.5L7.5 9M3.5 15.5l1.5 1.5 2.5-2.5', 'M10 5h7M10 10.5h7M10 16h7'],
    building: ['M3.5 17.5v-11l6.5-4 6.5 4v11z', 'M7.5 17.5v-5h5v5', 'M7 8.5h1M12 8.5h1'],
    signature: ['M2.5 14c2-4 4-8 5.5-8 2 0 -2 9 0 9s2.5-4 4-4 1 3 2.5 3 2-1 3-1.5', 'M2.5 17.5h15'],
    close: ['M5 5l10 10M15 5L5 15'],
    plus: ['M10 4v12M4 10h12'],
    minus: ['M4 10h12'],
    chevronDown: ['M5.5 8l4.5 4.5L14.5 8'],
    more: [{ t: 'circle', cx: 4.5, cy: 10, r: 1.2, f: 1 }, { t: 'circle', cx: 10, cy: 10, r: 1.2, f: 1 }, { t: 'circle', cx: 15.5, cy: 10, r: 1.2, f: 1 }],
    home: ['M3 9.5L10 3.5l7 6V17H12v-4.5H8V17H3z'],
    grades: ['M10 3l8 4-8 4-8-4z', 'M5.5 9v4c1.5 1.5 7.5 1.5 9 0V9', 'M18 7v5'],
    trophy: ['M6 3.5h8v4.5a4 4 0 01-8 0z', 'M6 5H3.5v1.5A2.5 2.5 0 006 9M14 5h2.5v1.5A2.5 2.5 0 0114 9', 'M10 12v3M6.5 17.5h7'],
    clock: [{ t: 'circle', cx: 10, cy: 10, r: 7.5 }, 'M10 5.5V10l3 2'],
    studio: ['M3 16.5l3-1 9-9-2-2-9 9z', 'M11.5 6l2 2', 'M3 17.5h14'],
    console: ['M2.5 3.5h15v13h-15z', 'M5.5 8l2.5 2-2.5 2M10 12.5h4'],
    globe: [{ t: 'circle', cx: 10, cy: 10, r: 7.5 }, 'M2.5 10h15M10 2.5c2.5 2.5 2.5 12.5 0 15M10 2.5c-2.5 2.5-2.5 12.5 0 15'],
    word: [{ t: 'rect', x: 2, y: 2, w: 16, h: 16, rx: 3, f: '#185abd', st: 'none' }, { t: 'text', x: 4.2, y: 14.5, s: 10.5, v: 'W', c: '#fff' }],
    ppt: [{ t: 'rect', x: 2, y: 2, w: 16, h: 16, rx: 3, f: '#c43e1c', st: 'none' }, { t: 'text', x: 5.6, y: 14.5, s: 10.5, v: 'P', c: '#fff' }]
  };

  // Відповідність емодзі/символів старого інтерфейсу → іконка Office
  const EMOJI = [
    ['💾', 'save'], ['📸', 'version'], ['↶', 'undo'], ['↷', 'redo'], ['📋', 'copy'], ['✂️', 'cut'], ['✂', 'pageBreak'], ['🖌️', 'painter'],
    ['🧹', 'clearFormat'], ['🔎', 'find'], ['🔍', 'find'], ['✨', 'spell'], ['☑️', 'checkbox'], ['⬜', 'checkbox'], ['⌫', 'clearFormat'], ['🗑️', 'trash'],
    ['📑', 'toc'], ['▦', 'table'], ['🦓', 'table'], ['📊', 'chart'], ['🖼️', 'picture'], ['🎨', 'palette'], ['🔗', 'link'], ['</>', 'code'],
    ['📅', 'date'], ['──', 'hr'], ['✍️', 'signature'], ['👥', 'users'], ['🔔', 'bell'], ['🏛️', 'building'], ['💧', 'watermark'], ['ab¹', 'footnote'],
    ['📚', 'bibliography'], ['🏷️', 'caption'], ['🔊', 'speaker'], ['🌐', 'web'], ['💬', 'comment'], ['🔒', 'lock'], ['🔓', 'unlock'], ['📖', 'readMode'],
    ['📄', 'coverPage'], ['🎯', 'focus'], ['💯', 'zoom100'], ['⚙️', 'settings'], ['⌨️', 'keyboard'], ['▭', 'shapes'], ['▢', 'shapes'], ['⬭', 'shapes'],
    ['⭕', 'shapes'], ['◆', 'shapes'], ['➡️', 'smartart'], ['🔀', 'smartart'], ['✅', 'spell'], ['📢', 'comment'], ['📐', 'margins'], ['📏', 'spacing'],
    ['+ Рядок', 'plus'], ['− Рядок', 'minus'], ['+ Стовп.', 'plus'], ['− Стовп.', 'minus']
  ];

  function svg(name, size) {
    const def = I[name];
    const s = doc.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 20 20');
    s.setAttribute('width', String(size || 18));
    s.setAttribute('height', String(size || 18));
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('class', 'of-ico of-ico-' + name);
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '1.35');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    if (!def) return s;
    def.forEach((p) => {
      let el;
      if (typeof p === 'string') {
        el = doc.createElementNS(NS, 'path');
        el.setAttribute('d', p);
      } else if (p.t === 'circle') {
        el = doc.createElementNS(NS, 'circle');
        el.setAttribute('cx', p.cx); el.setAttribute('cy', p.cy); el.setAttribute('r', p.r);
        if (p.f) { el.setAttribute('fill', 'currentColor'); el.setAttribute('stroke', 'none'); }
      } else if (p.t === 'rect') {
        el = doc.createElementNS(NS, 'rect');
        el.setAttribute('x', p.x); el.setAttribute('y', p.y); el.setAttribute('width', p.w); el.setAttribute('height', p.h);
        if (p.rx) el.setAttribute('rx', p.rx);
        if (p.f) el.setAttribute('fill', p.f);
        if (p.st) el.setAttribute('stroke', p.st);
      } else if (p.t === 'text') {
        el = doc.createElementNS(NS, 'text');
        el.setAttribute('x', p.x); el.setAttribute('y', p.y);
        el.setAttribute('font-size', p.s);
        el.setAttribute('font-family', 'Segoe UI, Inter, Arial, sans-serif');
        el.setAttribute('font-weight', '600');
        el.setAttribute('fill', p.c || 'currentColor');
        el.setAttribute('stroke', 'none');
        el.textContent = p.v;
      }
      if (el) s.appendChild(el);
    });
    return s;
  }

  /** Розбирає текст кнопки старого інтерфейсу: «📑 Титульна» → { icon: 'toc', label: 'Титульна' } */
  function fromEmoji(text) {
    const t = String(text || '').trim();
    for (let i = 0; i < EMOJI.length; i++) {
      const key = EMOJI[i][0];
      if (t.indexOf(key) === 0) {
        const rest = t.slice(key.length).replace(/^[\s️]+/, '').trim();
        return { icon: EMOJI[i][1], label: key.charAt(0) === '+' || key.charAt(0) === '−' ? t : rest };
      }
    }
    return null;
  }

  /** Повністю прибирає емодзі з підпису групи стрічки та двокрапку в кінці */
  function cleanLabel(text) {
    return String(text || '')
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}️‍]/gu, '')
      .replace(/[:：]\s*$/, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  SP.OfficeIcons = { svg: svg, fromEmoji: fromEmoji, cleanLabel: cleanLabel, names: Object.keys(I) };
})(window);
