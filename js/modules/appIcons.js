/**
 * modules/appIcons.js — [UI Subsystem] Власноруч намальовані іконки-аватарки програм і піктограми функцій StudyPlanner.
 * Стиль Fluent: градієнтна «сквіркл»-плитка 48×48, двотоновий білий гліф, верхній відблиск і м'яка тінь.
 * SP.AppIcons.el(id, size) → SVGElement; SP.AppIcons.svg(id) → рядок SVG (так само згенеровано файли img/apps/*.svg).
 * Версія 7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const W = '#ffffff';
  const W2 = 'rgba(255,255,255,0.55)';
  const W3 = 'rgba(255,255,255,0.28)';

  const gear = (cx, cy, r1, r2, n, fill) => {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (Math.PI * i) / n - Math.PI / 2;
      const r = i % 2 ? r2 : r1;
      const a1 = a - Math.PI / (n * 4); const a2 = a + Math.PI / (n * 4);
      pts.push((cx + r * Math.cos(a1)).toFixed(2) + ',' + (cy + r * Math.sin(a1)).toFixed(2));
      pts.push((cx + r * Math.cos(a2)).toFixed(2) + ',' + (cy + r * Math.sin(a2)).toFixed(2));
    }
    return '<polygon points="' + pts.join(' ') + '" fill="' + fill + '"/>';
  };

  /* Кожна іконка: [назва, колір1, колір2, гліф(c) → SVG] ; c — акцентний (темніший) колір для деталей */
  const ICONS = {
    word: ['Word', '#41a5ee', '#103f91', (c) =>
      '<rect x="17" y="9" width="21" height="29" rx="3" fill="' + W2 + '"/><rect x="21" y="15" width="13" height="2.4" rx="1.2" fill="' + W + '"/><rect x="21" y="20" width="13" height="2.4" rx="1.2" fill="' + W + '"/><rect x="21" y="25" width="13" height="2.4" rx="1.2" fill="' + W + '"/>' +
      '<rect x="9" y="17" width="19" height="19" rx="4" fill="' + W + '"/><text x="18.5" y="31.2" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="800" font-size="13" fill="' + c + '">W</text>'],
    ppt: ['PowerPoint', '#ff8f6b', '#b7472a', (c) =>
      '<circle cx="28" cy="21" r="11" fill="' + W2 + '"/><path d="M28 21 L28 10 A11 11 0 0 1 39 21 Z" fill="' + W + '"/>' +
      '<rect x="9" y="19" width="19" height="19" rx="4" fill="' + W + '"/><text x="18.5" y="33.2" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="800" font-size="13" fill="' + c + '">P</text>'],
    paint: ['Paint', '#f472b6', '#7c3aed', () =>
      '<path d="M24 9c-8.8 0-15 6.4-15 14.2 0 7.6 6 13.8 13.6 13.8 2.4 0 3-1.7 2-3.2-1.2-1.7-.3-4 2-4h4.6c4.6 0 8.8-3.4 8.8-8C40 14.9 32.9 9 24 9z" fill="' + W + '"/>' +
      '<circle cx="16" cy="21" r="2.6" fill="#ef4444"/><circle cx="21" cy="15" r="2.6" fill="#f59e0b"/><circle cx="29" cy="15" r="2.6" fill="#22c55e"/><circle cx="34" cy="21" r="2.6" fill="#3b82f6"/>' +
      '<path d="M30 39l9-12 3 2.2-8.4 12.4c-.8 1.1-2.4 1.3-3.4.4-.8-.8-1-2-.2-3z" fill="' + W2 + '"/>'],
    notepad: ['Блокнот', '#fcd34d', '#d97706', (c) =>
      '<rect x="12" y="11" width="24" height="29" rx="3.5" fill="' + W + '"/><rect x="12" y="11" width="24" height="6" rx="3" fill="' + W2 + '"/>' +
      '<circle cx="17" cy="11" r="2" fill="' + c + '"/><circle cx="24" cy="11" r="2" fill="' + c + '"/><circle cx="31" cy="11" r="2" fill="' + c + '"/>' +
      '<rect x="16" y="22" width="16" height="2.2" rx="1.1" fill="' + c + '" opacity=".55"/><rect x="16" y="27" width="16" height="2.2" rx="1.1" fill="' + c + '" opacity=".55"/><rect x="16" y="32" width="10" height="2.2" rx="1.1" fill="' + c + '" opacity=".55"/>'],
    docs: ['Документи A4', '#34d399', '#047857', (c) =>
      '<path d="M13 8h15l8 8v24a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z" fill="' + W + '"/><path d="M28 8v6a2 2 0 0 0 2 2h6z" fill="' + W2 + '"/>' +
      '<rect x="15" y="21" width="17" height="14" rx="1.5" fill="none" stroke="' + c + '" stroke-width="1.6"/><path d="M15 26h17M15 30.5h17M21 21v14" stroke="' + c + '" stroke-width="1.4"/>'],
    lms: ['Призначення', '#a78bfa', '#5b21b6', (c) =>
      '<rect x="9" y="12" width="7" height="25" rx="1.6" fill="' + W + '"/><rect x="17.5" y="9" width="7" height="28" rx="1.6" fill="' + W2 + '"/><rect x="26" y="14" width="6" height="23" rx="1.4" fill="' + W + '" transform="rotate(-12 29 25)"/>' +
      '<rect x="8" y="37" width="28" height="3" rx="1.5" fill="' + W2 + '"/><circle cx="35.5" cy="31.5" r="7.5" fill="#22c55e" stroke="' + W + '" stroke-width="2"/><path d="M31.8 31.6l2.6 2.6 4.8-5" fill="none" stroke="' + W + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'],
    gradebook: ['Журнал оцінок', '#38bdf8', '#1d4ed8', (c) =>
      '<path d="M24 11L42 19 24 27 6 19z" fill="' + W + '"/><path d="M13 23v7c3 3.4 7 5 11 5s8-1.6 11-5v-7l-11 5z" fill="' + W2 + '"/>' +
      '<path d="M38 20.5v9" stroke="' + W + '" stroke-width="2" stroke-linecap="round"/><circle cx="38" cy="31" r="2.2" fill="#fbbf24"/><text x="24" y="22.5" text-anchor="middle" font-family="Segoe UI,Arial" font-weight="800" font-size="7" fill="' + c + '">A</text>'],
    stats: ['Статистика', '#fb7185', '#be123c', (c) =>
      '<rect x="10" y="26" width="6" height="12" rx="1.5" fill="' + W2 + '"/><rect x="19" y="19" width="6" height="19" rx="1.5" fill="' + W + '"/><rect x="28" y="23" width="6" height="15" rx="1.5" fill="' + W2 + '"/><rect x="37" y="13" width="3" height="25" rx="1.5" fill="' + W3 + '"/>' +
      '<path d="M9 20l9-7 8 5 13-9" fill="none" stroke="' + W + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="39" cy="9" r="2.4" fill="#fde68a"/>'],
    classroom: ['Перекличка', '#4ade80', '#15803d', (c) =>
      '<rect x="11" y="10" width="26" height="30" rx="3.5" fill="' + W + '"/><rect x="18" y="7.5" width="12" height="5.5" rx="2" fill="' + W2 + '"/>' +
      '<path d="M15 19.5l2 2 3.5-3.6M15 27l2 2 3.5-3.6" fill="none" stroke="#16a34a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.4 33.4l4.2 4.2M19.6 33.4l-4.2 4.2" stroke="#ef4444" stroke-width="2" stroke-linecap="round"/>' +
      '<rect x="23" y="18.5" width="10" height="2.2" rx="1.1" fill="' + c + '" opacity=".5"/><rect x="23" y="26" width="10" height="2.2" rx="1.1" fill="' + c + '" opacity=".5"/><rect x="23" y="34.4" width="10" height="2.2" rx="1.1" fill="' + c + '" opacity=".5"/>'],
    schedule: ['Розклад', '#2dd4bf', '#0f766e', (c) =>
      '<rect x="8" y="11" width="32" height="28" rx="4" fill="' + W + '"/><path d="M8 15a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v4H8z" fill="' + W2 + '"/>' +
      '<rect x="15" y="7" width="3" height="8" rx="1.5" fill="' + W + '"/><rect x="30" y="7" width="3" height="8" rx="1.5" fill="' + W + '"/>' +
      '<rect x="12" y="23" width="6" height="5" rx="1.2" fill="' + c + '" opacity=".35"/><rect x="21" y="23" width="6" height="5" rx="1.2" fill="' + c + '"/><rect x="30" y="23" width="6" height="5" rx="1.2" fill="' + c + '" opacity=".35"/>' +
      '<rect x="12" y="30.5" width="6" height="5" rx="1.2" fill="' + c + '" opacity=".35"/><rect x="21" y="30.5" width="6" height="5" rx="1.2" fill="' + c + '" opacity=".35"/><rect x="30" y="30.5" width="6" height="5" rx="1.2" fill="#f59e0b"/>'],
    clock: ['Годинник', '#94a3b8', '#334155', (c) =>
      '<rect x="21" y="6" width="6" height="4" rx="1.5" fill="' + W2 + '"/><circle cx="24" cy="26" r="14" fill="' + W + '"/><circle cx="24" cy="26" r="10.5" fill="none" stroke="' + c + '" stroke-opacity=".18" stroke-width="2"/>' +
      '<path d="M24 26V17.5" stroke="' + c + '" stroke-width="2.6" stroke-linecap="round"/><path d="M24 26l6 3.4" stroke="#ef4444" stroke-width="2.2" stroke-linecap="round"/><circle cx="24" cy="26" r="2" fill="' + c + '"/>' +
      '<path d="M35 13l3-3" stroke="' + W + '" stroke-width="2.6" stroke-linecap="round"/>'],
    exams: ['Білети й грамоти', '#fbbf24', '#b45309', (c) =>
      '<path d="M8 15a3 3 0 0 1 3-3h26a3 3 0 0 1 3 3v4a5 5 0 0 0 0 10v4a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3v-4a5 5 0 0 0 0-10z" fill="' + W + '"/>' +
      '<path d="M31 13v22" stroke="' + c + '" stroke-width="1.6" stroke-dasharray="2.5 2.5" opacity=".6"/>' +
      '<path d="M20 17.5l2.1 4.3 4.7.7-3.4 3.3.8 4.7-4.2-2.2-4.2 2.2.8-4.7-3.4-3.3 4.7-.7z" fill="' + c + '"/>'],
    events: ['Конференції', '#facc15', '#a16207', (c) =>
      '<path d="M15 9h18v9a9 9 0 0 1-18 0z" fill="' + W + '"/><path d="M15 12H9.5v3a6 6 0 0 0 6 6M33 12h5.5v3a6 6 0 0 1-6 6" fill="none" stroke="' + W2 + '" stroke-width="2.4"/>' +
      '<rect x="22" y="26" width="4" height="6" fill="' + W2 + '"/><rect x="15" y="32" width="18" height="6" rx="2" fill="' + W + '"/><path d="M24 12.5l1.5 3 3.3.5-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.5z" fill="' + c + '"/>'],
    governance: ['ЦК та кабінет', '#818cf8', '#3730a3', () =>
      '<path d="M24 7L41 15H7z" fill="' + W + '"/><rect x="9" y="16.5" width="30" height="3" rx="1" fill="' + W2 + '"/>' +
      '<rect x="11" y="21" width="4" height="13" rx="1" fill="' + W + '"/><rect x="19" y="21" width="4" height="13" rx="1" fill="' + W + '"/><rect x="27" y="21" width="4" height="13" rx="1" fill="' + W + '"/><rect x="35" y="21" width="2.5" height="13" rx="1" fill="' + W2 + '"/>' +
      '<rect x="7" y="35.5" width="34" height="4" rx="1.4" fill="' + W + '"/>'],
    ecosystem: ['Екосистема', '#22d3ee', '#0e7490', () =>
      '<circle cx="24" cy="24" r="15" fill="' + W2 + '"/><path d="M9 24h30M24 9c4.6 4.2 6.6 9.2 6.6 15S28.6 34.8 24 39c-4.6-4.2-6.6-9.2-6.6-15S19.4 13.2 24 9z" fill="none" stroke="' + W + '" stroke-width="2.2"/>' +
      '<path d="M11.5 16.5h25M11.5 31.5h25" stroke="' + W + '" stroke-width="1.6" opacity=".8"/>'],
    console: ['Консоль', '#475569', '#0f172a', () =>
      '<rect x="8" y="11" width="32" height="26" rx="4" fill="rgba(15,23,42,0.55)" stroke="' + W3 + '" stroke-width="1.5"/><circle cx="13" cy="15.5" r="1.4" fill="#ef4444"/><circle cx="17.5" cy="15.5" r="1.4" fill="#f59e0b"/><circle cx="22" cy="15.5" r="1.4" fill="#22c55e"/>' +
      '<path d="M14 23l5 4-5 4" fill="none" stroke="#4ade80" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><rect x="22" y="29.5" width="11" height="2.6" rx="1.3" fill="' + W + '"/>'],
    settings: ['Налаштування', '#a1a1aa', '#3f3f46', (c) =>
      gear(24, 24, 15, 11.5, 8, W) + '<circle cx="24" cy="24" r="5.5" fill="' + c + '"/><circle cx="24" cy="24" r="2.5" fill="' + W2 + '"/>'],
    home: ['Головна', '#60a5fa', '#1e40af', (c) =>
      '<path d="M24 9L40 22.5V38a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V22.5z" fill="' + W + '"/><path d="M24 6.5l18.5 15.5-2.2 2.6L24 11 7.7 24.6 5.5 22z" fill="' + W2 + '"/>' +
      '<rect x="19.5" y="27" width="9" height="13" rx="1.6" fill="' + c + '"/><circle cx="26" cy="34" r="1" fill="' + W + '"/>'],
    notes: ['Нотатки', '#fde047', '#ca8a04', (c) =>
      '<path d="M10 10h28v20L30 38H10z" fill="' + W + '"/><path d="M38 30h-6a2 2 0 0 0-2 2v6z" fill="' + W2 + '"/>' +
      '<rect x="14" y="16" width="18" height="2.4" rx="1.2" fill="' + c + '" opacity=".6"/><rect x="14" y="22" width="20" height="2.4" rx="1.2" fill="' + c + '" opacity=".6"/><rect x="14" y="28" width="12" height="2.4" rx="1.2" fill="' + c + '" opacity=".6"/>'],
    students: ['Студенти', '#f9a8d4', '#be185d', () =>
      '<circle cx="18" cy="17" r="6" fill="' + W + '"/><path d="M7 38c0-6.6 4.9-11 11-11s11 4.4 11 11z" fill="' + W + '"/>' +
      '<circle cx="32" cy="18.5" r="5" fill="' + W2 + '"/><path d="M27 27.6c1.5-.7 3.2-1 5-1 5.3 0 9 3.8 9 9.4V38H31.5c-.3-4.1-1.8-7.7-4.5-10.4z" fill="' + W2 + '"/>'],
    bell: ['Дзвінки', '#fb923c', '#c2410c', () =>
      '<path d="M24 8c-6.6 0-11 5-11 11.4v7.4L9 32.5h30l-4-5.7v-7.4C35 13 30.6 8 24 8z" fill="' + W + '"/><path d="M19.5 35.5a4.5 4.5 0 0 0 9 0z" fill="' + W2 + '"/>' +
      '<path d="M8 16a16 16 0 0 1 4.5-7M40 16a16 16 0 0 0-4.5-7" fill="none" stroke="' + W2 + '" stroke-width="2.2" stroke-linecap="round"/>'],
    test: ['Тест', '#c084fc', '#6b21a8', (c) =>
      '<rect x="10" y="9" width="28" height="31" rx="4" fill="' + W + '"/>' +
      '<circle cx="16" cy="18" r="2.8" fill="none" stroke="' + c + '" stroke-width="1.8"/><circle cx="16" cy="26" r="2.8" fill="' + c + '"/><circle cx="16" cy="34" r="2.8" fill="none" stroke="' + c + '" stroke-width="1.8"/>' +
      '<rect x="22" y="17" width="12" height="2.2" rx="1.1" fill="' + c + '" opacity=".45"/><rect x="22" y="25" width="12" height="2.2" rx="1.1" fill="' + c + '"/><rect x="22" y="33" width="12" height="2.2" rx="1.1" fill="' + c + '" opacity=".45"/>'],
    homework: ['Домашнє завдання', '#7dd3fc', '#0369a1', (c) =>
      '<path d="M24 8L40 21v17a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V21z" fill="' + W2 + '"/><rect x="13" y="19" width="22" height="18" rx="2" fill="' + W + '"/>' +
      '<rect x="16" y="23" width="11" height="2" rx="1" fill="' + c + '" opacity=".5"/><rect x="16" y="27.5" width="14" height="2" rx="1" fill="' + c + '" opacity=".5"/>' +
      '<path d="M29.5 37l9.5-9.5 3 3L32.5 40H29.5z" fill="#f59e0b" stroke="' + W + '" stroke-width="1.2"/>'],
    lecture: ['Лекція', '#6ee7b7', '#047857', (c) =>
      '<path d="M24 14c-4-3-9.5-4-15-3.4V35c5.5-.6 11 .4 15 3.4z" fill="' + W + '"/><path d="M24 14c4-3 9.5-4 15-3.4V35c-5.5-.6-11 .4-15 3.4z" fill="' + W2 + '"/>' +
      '<path d="M13 17.5c2.8-.2 5.6.2 8 1.2M13 22.5c2.8-.2 5.6.2 8 1.2M13 27.5c2.8-.2 5.6.2 8 1.2" stroke="' + c + '" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>'],
    practical: ['Практична', '#fdba74', '#c2410c', (c) =>
      '<path d="M33.5 9.5a8 8 0 0 0-9.8 10.6L10.2 33.6a3 3 0 1 0 4.2 4.2l13.5-13.5a8 8 0 0 0 10.6-9.8l-5 5-4.6-.8-.8-4.6z" fill="' + W + '"/><circle cx="12.6" cy="35.4" r="1.5" fill="' + c + '"/>'],
    lab: ['Лабораторна', '#f0abfc', '#a21caf', () =>
      '<path d="M19 8h10v3h-1.5v8.5L37 34.5a3.5 3.5 0 0 1-3 5.5H14a3.5 3.5 0 0 1-3-5.5l9.5-15V11H19z" fill="' + W + '"/>' +
      '<path d="M15.5 30h17l3 4.8a2 2 0 0 1-1.7 3H14.2a2 2 0 0 1-1.7-3z" fill="#22d3ee"/><circle cx="21" cy="33.5" r="1.4" fill="' + W + '"/><circle cx="27" cy="31.5" r="1" fill="' + W + '"/>'],
    control: ['Контрольна', '#f87171', '#b91c1c', (c) =>
      '<rect x="10" y="9" width="28" height="31" rx="4" fill="' + W + '"/><path d="M15 18l2.5 2.5 4.5-4.6" fill="none" stroke="#16a34a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="24" y="16.5" width="10" height="2.2" rx="1.1" fill="' + c + '" opacity=".45"/><text x="24" y="35" text-anchor="middle" font-family="Segoe UI,Arial" font-weight="900" font-size="11" fill="' + c + '">КР</text>'],
    files: ['Файли', '#93c5fd', '#2563eb', () =>
      '<path d="M8 14a3 3 0 0 1 3-3h8l3.5 3.5H37a3 3 0 0 1 3 3V35a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" fill="' + W2 + '"/><path d="M8 20h32v15a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" fill="' + W + '"/>' +
      '<path d="M28.5 23.5l-7.2 7.2a2.4 2.4 0 0 1-3.4-3.4l7-7" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round"/>'],
    attendance: ['Відвідуваність', '#fb7185', '#be123c', (c) =>
      '<rect x="9" y="9" width="30" height="31" rx="4" fill="' + W + '"/><rect x="9" y="9" width="30" height="7" rx="3.5" fill="' + W2 + '"/>' +
      '<path d="M14 22.5l2 2 3.6-3.8" fill="none" stroke="#16a34a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="23" y="21.4" width="11" height="2.4" rx="1.2" fill="' + c + '" opacity=".45"/>' +
      '<text x="16.8" y="34.6" text-anchor="middle" font-family="Segoe UI,Arial" font-weight="900" font-size="8.5" fill="#dc2626">Н</text><rect x="23" y="30.4" width="11" height="2.4" rx="1.2" fill="' + c + '" opacity=".45"/>'],
    analytics: ['Аналітика', '#a5b4fc', '#4338ca', (c) =>
      '<circle cx="24" cy="24" r="14.5" fill="' + W2 + '"/><path d="M24 9.5A14.5 14.5 0 0 1 38.3 26.4L24 24z" fill="' + W + '"/><path d="M24 24l14.3 2.4A14.5 14.5 0 0 1 28 37.9z" fill="#fbbf24"/>' +
      '<circle cx="24" cy="24" r="6.5" fill="' + c + '"/><circle cx="24" cy="24" r="3" fill="' + W + '"/>'],
    themes: ['Теми', '#f0abfc', '#0ea5e9', () =>
      '<circle cx="19" cy="19" r="10" fill="#f472b6" opacity=".92"/><circle cx="29" cy="19" r="10" fill="#38bdf8" opacity=".85"/><circle cx="24" cy="28" r="10" fill="#facc15" opacity=".85"/>' +
      '<circle cx="24" cy="22" r="3.4" fill="' + W + '"/>'],
    radar: ['Ризик-радар', '#fda4af', '#9f1239', (c) =>
      '<circle cx="24" cy="24" r="15" fill="' + W2 + '"/><circle cx="24" cy="24" r="10" fill="none" stroke="' + W + '" stroke-width="1.6" opacity=".8"/><circle cx="24" cy="24" r="5" fill="none" stroke="' + W + '" stroke-width="1.6" opacity=".8"/>' +
      '<path d="M24 24 L24 9 A15 15 0 0 1 37.5 17.5 Z" fill="' + W + '" opacity=".55"/><circle cx="31" cy="15.5" r="2.6" fill="#facc15"/><circle cx="17" cy="29" r="2.2" fill="#fef08a"/><circle cx="24" cy="24" r="2" fill="' + W + '"/>'],
    lessonplan: ['План заняття', '#86efac', '#15803d', (c) =>
      '<rect x="10" y="8" width="28" height="33" rx="4" fill="' + W + '"/><rect x="18" y="5.5" width="12" height="6" rx="2.4" fill="' + W2 + '"/>' +
      '<rect x="15" y="17" width="6" height="4" rx="1.2" fill="#3b82f6"/><rect x="23" y="17.6" width="11" height="2.6" rx="1.3" fill="' + c + '" opacity=".45"/>' +
      '<rect x="15" y="24" width="10" height="4" rx="1.2" fill="#a855f7"/><rect x="27" y="24.6" width="7" height="2.6" rx="1.3" fill="' + c + '" opacity=".45"/>' +
      '<rect x="15" y="31" width="4" height="4" rx="1.2" fill="#f59e0b"/><path d="M28 30.5l5 2.9-5 2.9z" fill="' + c + '"/>'],
    pairlog: ['Вичитка пар', '#67e8f9', '#0e7490', (c) =>
      '<rect x="9" y="10" width="30" height="29" rx="4" fill="' + W + '"/><path d="M9 14a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v3H9z" fill="' + W2 + '"/>' +
      '<rect x="15" y="6.5" width="3" height="7" rx="1.5" fill="' + W + '"/><rect x="30" y="6.5" width="3" height="7" rx="1.5" fill="' + W + '"/>' +
      '<path d="M14 23.5l2 2 3.4-3.6M14 31.5l2 2 3.4-3.6" fill="none" stroke="#16a34a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="22" y="22.6" width="7" height="2.4" rx="1.2" fill="' + c + '" opacity=".45"/><rect x="22" y="30.6" width="5" height="2.4" rx="1.2" fill="' + c + '" opacity=".45"/>' +
      '<circle cx="34" cy="32" r="7.2" fill="' + c + '"/><circle cx="34" cy="32" r="5.6" fill="' + W + '"/><path d="M34 28.8V32l2.2 1.5" fill="none" stroke="' + c + '" stroke-width="1.7" stroke-linecap="round"/>'],
    widgets: ['Віджети', '#93c5fd', '#4f46e5', () =>
      '<rect x="9" y="9" width="13" height="16" rx="3.4" fill="' + W + '"/><rect x="26" y="9" width="13" height="9" rx="3.4" fill="#fbcfe8"/><rect x="26" y="22" width="13" height="17" rx="3.4" fill="#bbf7d0"/><rect x="9" y="29" width="13" height="10" rx="3.4" fill="#fde68a"/>'],
    calendar: ['Календар', '#fdba74', '#c2410c', (c) =>
      '<rect x="8" y="11" width="32" height="28" rx="4" fill="' + W + '"/><path d="M8 15a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v4H8z" fill="#ef4444"/>' +
      '<rect x="15" y="7" width="3" height="8" rx="1.5" fill="' + W + '"/><rect x="30" y="7" width="3" height="8" rx="1.5" fill="' + W + '"/><text x="24" y="35" text-anchor="middle" font-family="Segoe UI,Arial" font-weight="800" font-size="13" fill="' + c + '">' + new Date().getDate() + '</text>'],
    ai: ['Gemini AI', '#818cf8', '#db2777', () =>
      '<path d="M24 7c1.4 8.8 7.2 14.6 16 16-8.8 1.4-14.6 7.2-16 16-1.4-8.8-7.2-14.6-16-16C16.8 21.6 22.6 15.8 24 7z" fill="' + W + '"/><path d="M36 9c.5 2.8 2.2 4.5 5 5-2.8.5-4.5 2.2-5 5-.5-2.8-2.2-4.5-5-5 2.8-.5 4.5-2.2 5-5z" fill="' + W2 + '"/>'],
    grades: ['Оцінки', '#4ade80', '#166534', (c) =>
      '<rect x="9" y="9" width="30" height="30" rx="7" fill="' + W + '"/><text x="24" y="31" text-anchor="middle" font-family="Segoe UI,Arial" font-weight="900" font-size="17" fill="' + c + '">A+</text>'],
    /* ---------- v7.2.9: святкові зимові іконки ---------- */
    xmas_tree: ['Ялинка', '#34d399', '#065f46', () =>
      '<path d="M24 6l3 4.8h-6z" fill="#facc15"/><path d="M24 9l8 10h-4l7 8.5h-4.5L38 36H10l7.5-8.5H13l7-8.5h-4z" fill="' + W + '"/>' +
      '<rect x="21.5" y="36" width="5" height="5" rx="1" fill="' + W2 + '"/>' +
      '<circle cx="20" cy="22" r="1.7" fill="#ef4444"/><circle cx="28.5" cy="25.5" r="1.7" fill="#3b82f6"/><circle cx="18.5" cy="31" r="1.7" fill="#f59e0b"/><circle cx="30" cy="32.5" r="1.7" fill="#ec4899"/><circle cx="24" cy="28.5" r="1.5" fill="#22c55e"/>' +
      '<path d="M16 26.5c4 1.8 10 1.8 15-1.5M14.5 34c5 1.6 12 1.4 18-1.8" fill="none" stroke="#facc15" stroke-width="1.2" stroke-linecap="round"/>'],
    star: ['Вифлеємська зірка', '#fde68a', '#b45309', () =>
      '<circle cx="24" cy="23" r="13" fill="' + W3 + '"/>' +
      '<path d="M24 5l3.6 13.2L41 22l-13.4 3.8L24 39l-3.6-13.2L7 22l13.4-3.8z" fill="' + W + '"/>' +
      '<path d="M24 14l1.6 6.4L32 22l-6.4 1.6L24 30l-1.6-6.4L16 22l6.4-1.6z" fill="#fbbf24"/><path d="M24 39v4" stroke="' + W2 + '" stroke-width="1.6" stroke-linecap="round"/>'],
    gift: ['Подарунок', '#fb7185', '#9f1239', () =>
      '<rect x="9" y="19" width="30" height="8" rx="2" fill="' + W + '"/><rect x="11" y="27" width="26" height="13" rx="2" fill="' + W2 + '"/>' +
      '<rect x="22" y="19" width="4" height="21" fill="#facc15"/>' +
      '<path d="M24 19c-2-6-9-8-10-4s6 4 10 4zM24 19c2-6 9-8 10-4s-6 4-10 4z" fill="none" stroke="#facc15" stroke-width="2.4" stroke-linejoin="round"/>'],
    bells: ['Дзвіночки', '#fcd34d', '#c2410c', () =>
      '<path d="M17 13a7 7 0 0 1 7 7v6l2.5 3.5h-19L10 26v-6a7 7 0 0 1 7-7z" fill="' + W + '" transform="rotate(-14 17 22)"/>' +
      '<path d="M31 13a7 7 0 0 1 7 7v6l2.5 3.5h-19L24 26v-6a7 7 0 0 1 7-7z" fill="' + W2 + '" transform="rotate(14 31 22)"/>' +
      '<circle cx="16" cy="33" r="2.2" fill="' + W + '"/><circle cx="33" cy="33" r="2.2" fill="' + W2 + '"/>' +
      '<path d="M18 9c3-2 9-2 12 0" fill="none" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round"/><circle cx="24" cy="9" r="2.4" fill="#ef4444"/>'],
    candle: ['Різдвяна свічка', '#c4b5fd', '#5b21b6', () =>
      '<ellipse cx="24" cy="12" rx="5.5" ry="7" fill="#fde047" opacity=".35"/>' +
      '<path d="M24 5c3 4 4 6.5 4 8.5a4 4 0 0 1-8 0C20 11.5 21 9 24 5z" fill="#fbbf24"/><path d="M24 9.5c1.3 1.8 1.8 3 1.8 4a1.8 1.8 0 0 1-3.6 0c0-1 .5-2.2 1.8-4z" fill="' + W + '"/>' +
      '<rect x="19" y="18" width="10" height="20" rx="2" fill="' + W + '"/><path d="M19 22c2 1 3 3 2.5 6" fill="none" stroke="' + W2 + '" stroke-width="1.6"/>' +
      '<path d="M11 41c3-3 8-4 13-4s10 1 13 4z" fill="' + W2 + '"/><path d="M13 36c1.5-2 4-2.5 5-1M35 36c-1.5-2-4-2.5-5-1" stroke="#22c55e" stroke-width="2" stroke-linecap="round" fill="none"/>'],
    snowflake: ['Сніжинка', '#7dd3fc', '#1d4ed8', () => {
      let g = '';
      for (let i = 0; i < 6; i++) {
        g += '<g transform="rotate(' + (i * 60) + ' 24 24)"><path d="M24 24V8" stroke="' + W + '" stroke-width="2.6" stroke-linecap="round"/><path d="M24 13l-4-4M24 13l4-4M24 18.5l-3-3M24 18.5l3-3" stroke="' + W + '" stroke-width="2" stroke-linecap="round"/></g>';
      }
      return g + '<circle cx="24" cy="24" r="3.2" fill="' + W + '"/><circle cx="24" cy="24" r="1.4" fill="#93c5fd"/>';
    }],
    didukh: ['Дідух', '#fbbf24', '#92400e', () =>
      '<path d="M24 41V22" stroke="' + W + '" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M24 22c-6-4-8-10-7-15M24 22c6-4 8-10 7-15M24 24c-4-5-4-11-2-16M24 24c4-5 4-11 2-16" fill="none" stroke="' + W + '" stroke-width="1.8" stroke-linecap="round"/>' +
      '<g fill="' + W + '"><ellipse cx="17" cy="7.5" rx="1.6" ry="3" transform="rotate(-20 17 7.5)"/><ellipse cx="31" cy="7.5" rx="1.6" ry="3" transform="rotate(20 31 7.5)"/><ellipse cx="22" cy="7" rx="1.5" ry="3"/><ellipse cx="26" cy="7" rx="1.5" ry="3"/></g>' +
      '<path d="M18 28h12l-2 13h-8z" fill="' + W2 + '"/><rect x="17" y="26" width="14" height="3.4" rx="1.5" fill="#ef4444"/><path d="M21 33h6M21.5 36.5h5" stroke="#ef4444" stroke-width="1.4"/>'],
    ornament: ['Ялинкова кулька', '#f472b6', '#be123c', () =>
      '<path d="M24 5v6" stroke="' + W2 + '" stroke-width="1.6"/><rect x="20" y="10" width="8" height="5" rx="1.5" fill="#facc15"/>' +
      '<circle cx="24" cy="28" r="13" fill="' + W + '"/><path d="M11.5 25c4 2.5 21 2.5 25 0M11.5 31c4 2.5 21 2.5 25 0" stroke="#be123c" stroke-width="2" fill="none"/>' +
      '<path d="M15 28l3-2 3 2 3-2 3 2 3-2 3 2" stroke="#facc15" stroke-width="1.6" fill="none" stroke-linejoin="round"/><ellipse cx="19" cy="21" rx="3" ry="1.8" fill="' + W2 + '" transform="rotate(-30 19 21)"/>'],
    fireworks: ['Салют', '#a78bfa', '#1e1b4b', () => {
      let g = '';
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g += '<path d="M' + (24 + 6 * Math.cos(a)).toFixed(1) + ' ' + (20 + 6 * Math.sin(a)).toFixed(1) + 'L' + (24 + 14 * Math.cos(a)).toFixed(1) + ' ' + (20 + 14 * Math.sin(a)).toFixed(1) + '" stroke="' + (i % 3 === 0 ? '#facc15' : i % 3 === 1 ? '#f472b6' : W) + '" stroke-width="2.2" stroke-linecap="round"/>'; }
      return g + '<circle cx="24" cy="20" r="2.6" fill="' + W + '"/><path d="M24 40v-9" stroke="' + W2 + '" stroke-width="2" stroke-dasharray="2 2"/>';
    }]
  };

  let uid = 0;
  function svgString(id, size, unique) {
    const def = ICONS[id] || ICONS.home;
    const g = 'spg' + (unique ? '-' + (++uid) : '') + '-' + id;
    const s = size || 48;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="' + s + '" height="' + s + '" role="img" aria-label="' + def[0] + '" class="sp-appicon sp-appicon-' + id + '">' +
      '<defs><linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + def[1] + '"/><stop offset="1" stop-color="' + def[2] + '"/></linearGradient>' +
      '<linearGradient id="' + g + 'h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
      '<rect x="1" y="1" width="46" height="46" rx="12" fill="url(#' + g + ')"/>' +
      '<rect x="1" y="1" width="46" height="46" rx="12" fill="url(#' + g + 'h)"/>' +
      '<rect x="1.5" y="1.5" width="45" height="45" rx="11.5" fill="none" stroke="#fff" stroke-opacity=".22"/>' +
      '<g filter="none">' + def[3](def[2]) + '</g></svg>';
  }
  function el(id, size) {
    if (!global.document) return null;
    const t = global.document.createElement('template');
    t.innerHTML = svgString(id, size, true);
    return t.content.firstChild;
  }
  SP.AppIcons = { el: el, svg: svgString, has: (id) => Boolean(ICONS[id]), name: (id) => (ICONS[id] ? ICONS[id][0] : id), ids: Object.keys(ICONS), color: (id) => (ICONS[id] ? ICONS[id][1] : '#64748b') };
})(typeof window !== 'undefined' ? window : globalThis);
