/**
 * modules/workspaceDock.js — [UI Subsystem] Нижня інтерактивна екосистема швидкого доступу з анімованими векторними іконками:
 * Google Classroom, Google Форми, Google Пошук & Scholar, Gmail Пошта, Мульти-Нотатник, Google Meet, Google Gemini & Gem-бот та Центр підтримки.
 * Версія v7.4.2 (build 754) RS8 — Автор платформи: Максим Ковалишин (студент групи К-41, CEO @MaxNT_Official).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;

  let deps = null;
  let editingNoteId = null;
  let editingMeetId = null;
  let notesFilterCat = 'ALL';
  let notesSearchQuery = '';

  const NOTE_COLORS = Object.freeze([
    { id: 'blue', label: '🔵 Лазур', hex: '#2563eb' },
    { id: 'emerald', label: '🟢 Смарагд', hex: '#10b981' },
    { id: 'amber', label: '🟠 Бурштин', hex: '#d97706' },
    { id: 'rose', label: '🔴 Рубін', hex: '#e11d48' },
    { id: 'violet', label: '🟣 Аметист', hex: '#7c3aed' }
  ]);

  function openExternalSafe(url) {
    const win = global.open(url, '_blank', 'noopener,noreferrer');
    if (!win) {
      SP.DOM.toast('Перехід відкрито: ' + url, false);
    }
  }

  /* ==========================================================================
     1. Побудова нижньої анімованої панелі з окремими SVG-іконками та текстом
     ========================================================================== */
  function buildBottomEcosystemHub() {
    const h = SP.DOM.h;
    const storage = deps ? deps.storage : null;
    const notesCount = storage ? storage.getMultiNotes().length : 2;
    const meetsCount = storage ? storage.getMeetSchedule().length : 2;
    const aiCfg = storage ? storage.getAiConfig() : { gemBotName: 'Gem-Бот F3' };

    const items = [
      {
        id: 'dock-classroom',
        icon: 'img/icons/icon-classroom.svg',
        title: 'Google Classroom',
        subtitle: 'Курси, потоки та завдання F3',
        pill: 'Перейти ↗',
        accent: 'classroom',
        onClick: () => {
          openExternalSafe('https://classroom.google.com/');
          SP.DOM.toast('🏫 Відкрито Google Classroom у новій вкладці!', false);
        }
      },
      {
        id: 'dock-forms',
        icon: 'img/icons/icon-forms.svg',
        title: 'Google Форми',
        subtitle: 'Створення тестів, КР та опитувань',
        pill: 'Створити 📝',
        accent: 'gemini',
        onClick: () => {
          openExternalSafe('https://docs.google.com/forms/create');
          SP.DOM.toast('📝 Відкрито конструктор Google Форм для тестування!', false);
        }
      },
      {
        id: 'dock-google',
        icon: 'img/icons/icon-google.svg',
        title: 'Google & Scholar',
        subtitle: 'Швидкий науковий і вебпошук',
        pill: 'Пошук 🔍',
        accent: 'google',
        onClick: () => openGoogleSearchModal()
      },
      {
        id: 'dock-gmail',
        icon: 'img/icons/icon-gmail.svg',
        title: 'Gmail Пошта',
        subtitle: 'Листування зі студентами & ЦК',
        pill: 'Написати ✉️',
        accent: 'gmail',
        onClick: () => openGmailQuickModal()
      },
      {
        id: 'dock-notes',
        icon: 'img/icons/icon-notes.svg',
        title: 'Нотатки (' + notesCount + ')',
        subtitle: 'Додавати, редагувати & закріплювати',
        pill: 'Відкрити 📝',
        accent: 'notes',
        onClick: () => openNotesStudioModal()
      },
      {
        id: 'dock-meet',
        icon: 'img/icons/icon-meet.svg',
        title: 'Google Meet (' + meetsCount + ')',
        subtitle: 'Організація та розклад зустрічей',
        pill: 'Запланувати 📹',
        accent: 'meet',
        onClick: () => openMeetSchedulerModal()
      },
      {
        id: 'dock-gemini',
        icon: 'img/icons/icon-gemini.svg',
        title: 'Gemini AI & Gem-Бот',
        subtitle: aiCfg.gemBotName || 'Інтелектуальний ШІ-помічник',
        pill: 'Запустити ✨',
        accent: 'gemini',
        onClick: () => openGeminiLauncherModal()
      },
      {
        id: 'dock-word',
        icon: 'img/icons/icon-word.svg',
        title: 'Word & Документи',
        subtitle: 'Редактор A4, поля, інтервали & .DOC',
        pill: 'Відкрити 📘',
        accent: 'google',
        onClick: () => {
          global.location.hash = '#/docs';
        }
      },
      {
        id: 'dock-slides',
        icon: 'img/icons/icon-slides.svg',
        title: 'Презентації & Слайди',
        subtitle: 'Слайди, прикріплення .PPTX & Показ',
        pill: 'Створити 📽️',
        accent: 'notes',
        onClick: () => {
          global.location.hash = '#/slides';
        }
      },
      {
        id: 'dock-support',
        icon: 'img/icons/icon-support.svg',
        title: 'Підтримка & CEO',
        subtitle: '@MaxNT_Official • К-41 Helpdesk',
        pill: 'Зв’язок 🛟',
        accent: 'classroom',
        onClick: () => openSupportModal()
      }
    ];

    return h('section', {
      id: 'workspace-ecosystem-dock',
      class: 'ecosystem-hub-section no-print',
      'aria-label': 'Інтерактивна панель сервісів Google, Форм, Нотаток, Meet, ШІ Gemini та Підтримки'
    }, [
      h('div', { class: 'ecosystem-hub-header' }, [
        h('div', { style: 'display:flex; align-items:center; gap:10px; flex-wrap:wrap;' }, [
          SP.DOM.badge('badge-IN_PROGRESS', '🌐 Цифрова Екосистема v7.4.2 (build 754)'),
          h('strong', { style: 'font-size:1rem;', text: 'Швидкий перехід у Classroom, Google Форми, Gmail, Нотатки Pro, Word, Презентації, Meet та Gemini' })
        ]),
        h('a', { href: '#/teacher', class: 'btn btn-small btn-primary', text: '👩‍🏫 Кабінет Наталії Солонинко (Каб. № 55) →' })
      ]),
      h('div', { class: 'ecosystem-cards-grid' }, items.map((it) =>
        h('button', {
          type: 'button',
          id: it.id,
          class: 'eco-anim-btn accent-' + it.accent,
          onclick: it.onClick
        }, [
          h('div', { class: 'eco-icon-orb' }, [
            h('img', { src: it.icon, alt: it.title, width: '38', height: '38', loading: 'lazy' })
          ]),
          h('div', { class: 'eco-btn-text' }, [
            h('span', { class: 'eco-btn-title', text: it.title }),
            h('span', { class: 'eco-btn-sub', text: it.subtitle })
          ]),
          h('span', { class: 'eco-action-pill', text: it.pill })
        ])
      ))
    ]);
  }

  function refreshBottomHub() {
    const existing = doc.getElementById('workspace-ecosystem-dock');
    if (existing && existing.parentNode) {
      existing.parentNode.replaceChild(buildBottomEcosystemHub(), existing);
    }
  }

  /* ==========================================================================
     2. Модальне вікно: Розумний Пошук Google / Google Scholar
     ========================================================================== */
  function openGoogleSearchModal() {
    const dlg = doc.getElementById('ecosystem-modal');
    const titleEl = doc.getElementById('ecosystem-modal-title');
    const bodyEl = doc.getElementById('ecosystem-modal-body');
    if (!dlg || !bodyEl) {
      openExternalSafe('https://www.google.com/');
      return;
    }
    const h = SP.DOM.h;
    titleEl.textContent = '🔍 Швидкий перехід та Академічний пошук Google';
    bodyEl.textContent = '';

    const qInput = h('input', {
      type: 'search',
      placeholder: 'Введіть запит (напр.: Протоколи маршрутизації OSPF, Системні виклики Linux, ДСТУ)...',
      autofocus: true
    });

    const runSearch = (engine) => {
      const q = encodeURIComponent(qInput.value.trim());
      if (!q) {
        openExternalSafe(engine === 'scholar' ? 'https://scholar.google.com/' : 'https://www.google.com/');
        return;
      }
      const targetUrl = engine === 'scholar'
        ? 'https://scholar.google.com/scholar?q=' + q
        : 'https://www.google.com/search?q=' + q;
      openExternalSafe(targetUrl);
    };

    qInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); runSearch('web'); }
    });

    bodyEl.appendChild(h('div', { style: 'display:flex; flex-direction:column; gap:14px;' }, [
      h('p', { style: 'margin:0; font-size:0.88rem; color:var(--text-secondary);', text: 'Миттєво відкрийте головну сторінку Google або знайдіть наукові статті та матеріали до дисциплін F3:' }),
      qInput,
      h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap;' }, [
        h('button', { type: 'button', class: 'btn btn-primary', text: '🔍 Шукати в Google', onclick: () => runSearch('web') }),
        h('button', { type: 'button', class: 'btn', text: '🎓 Google Академія (Scholar)', onclick: () => runSearch('scholar') }),
        h('button', { type: 'button', class: 'btn', text: '🌐 Відкрити Google.com ↗', onclick: () => openExternalSafe('https://www.google.com/') }),
        h('button', { type: 'button', class: 'btn', text: '📁 Google Диск ↗', onclick: () => openExternalSafe('https://drive.google.com/') })
      ])
    ]));

    if (!dlg.open) dlg.showModal();
    qInput.focus({ preventScroll: true });
  }

  /* ==========================================================================
     3. Модальне вікно: Швидка відправка листа через Gmail
     ========================================================================== */
  function openGmailQuickModal(prefillTo, prefillSubj, prefillBody) {
    const dlg = doc.getElementById('ecosystem-modal');
    const titleEl = doc.getElementById('ecosystem-modal-title');
    const bodyEl = doc.getElementById('ecosystem-modal-body');
    if (!dlg || !bodyEl) {
      openExternalSafe('https://mail.google.com/');
      return;
    }
    const h = SP.DOM.h;
    titleEl.textContent = '✉️ Поштовий центр Gmail — Перехід та Швидкий лист';
    bodyEl.textContent = '';

    const toInp = h('input', { type: 'text', value: prefillTo || '', placeholder: 'Отримувач email (напр. group-kn31@edu.ua)...' });
    const subjInp = h('input', { type: 'text', value: prefillSubj || 'Навчальне повідомлення • Спеціальність F3 Комп’ютерні науки', placeholder: 'Тема листа...' });
    const msgInp = h('textarea', { style: 'min-height:95px;', placeholder: 'Текст повідомлення студентам або колегам ЦК F3...' });
    msgInp.value = prefillBody || 'Вітаю!\nНагадую про актуальні матеріали та графік здачі робіт у системі StudyPlanner v7.2.\n\nЗ повагою,\nНаталія Солонинко, голова ЦК спеціальності «Комп’ютерні науки» (F3)';

    bodyEl.appendChild(h('div', { style: 'display:flex; flex-direction:column; gap:10px;' }, [
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;' }, [
        h('span', { style: 'font-size:0.86rem; color:var(--muted);', text: 'Відкрийте скриньку Gmail у 1 клік або сформуйте готовий лист:' }),
        h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '📥 Відкрити вхідні Gmail ↗', onclick: () => openExternalSafe('https://mail.google.com/') })
      ]),
      h('div', { class: 'field' }, [h('label', { text: 'Кому (Email)' }), toInp]),
      h('div', { class: 'field' }, [h('label', { text: 'Тема листа' }), subjInp]),
      h('div', { class: 'field' }, [h('label', { text: 'Повідомлення' }), msgInp]),
      h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap; margin-top:4px;' }, [
        h('button', {
          type: 'button',
          class: 'btn btn-primary',
          text: '✉️ Створити лист у веб-Gmail ↗',
          onclick: () => {
            const url = 'https://mail.google.com/mail/?view=cm&fs=1' +
              '&to=' + encodeURIComponent(toInp.value.trim()) +
              '&su=' + encodeURIComponent(subjInp.value.trim()) +
              '&body=' + encodeURIComponent(msgInp.value);
            openExternalSafe(url);
          }
        }),
        h('button', {
          type: 'button',
          class: 'btn',
          text: '📋 Скопіювати текст',
          onclick: () => SP.DOM.copyText(msgInp.value).then(() => SP.DOM.toast('Текст листа скопійовано!', false))
        })
      ])
    ]));

    if (!dlg.open) dlg.showModal();
  }

  /* ==========================================================================
     4. Модернізована Студія Нотаток Pro v7.4.2 (Пошук, Теги, Чеклисти, Експорт у Word)
     ========================================================================== */
  function openNotesStudioModal() {
    const dlg = doc.getElementById('ecosystem-modal');
    const titleEl = doc.getElementById('ecosystem-modal-title');
    const bodyEl = doc.getElementById('ecosystem-modal-body');
    if (!dlg || !bodyEl || !deps) return;

    const h = SP.DOM.h;
    const badge = SP.DOM.badge;
    const storage = deps.storage;
    const notes = storage.getMultiNotes();
    const NOTE_CATS = ['ЦК F3', 'Комп’ютерні мережі', 'Операційні системи', 'Інформатика', 'ТСПП', 'Терміново', 'Ідеї', 'Особисте'];

    titleEl.textContent = '📝 Студія нотаток Pro v7.4.2 (' + notes.length + ')';
    bodyEl.textContent = '';

    const activeEdit = editingNoteId ? notes.find((n) => n.id === editingNoteId) : null;

    const nTitle = h('input', {
      type: 'text',
      value: activeEdit ? activeEdit.title : '',
      placeholder: 'Заголовок нотатки (напр. Теми лабораторних з ОС, Питання на ЦК F3)...'
    });
    const nCat = h('select', {}, NOTE_CATS.map((c) =>
      h('option', { value: c, text: '🏷️ ' + c, selected: activeEdit ? activeEdit.category === c : false })
    ));

    const nColor = h('select', {}, NOTE_COLORS.map((col) =>
      h('option', { value: col.id, text: col.label, selected: activeEdit ? activeEdit.color === col.id : false })
    ));

    const nText = h('textarea', {
      style: 'min-height:96px;',
      placeholder: 'Введіть зміст нотатки, тези лекції або чеклист (- [ ] пункт)...'
    });
    nText.value = activeEdit ? activeEdit.content : '';

    const counterEl = h('span', { style: 'font-size:0.75rem; color:var(--muted); margin-left:auto;' });
    const syncCounter = () => {
      const txt = nText.value || '';
      const words = txt.trim() ? txt.trim().split(/\s+/).length : 0;
      counterEl.textContent = 'Слів: ' + words + ' • Символів: ' + txt.length;
    };
    nText.addEventListener('input', syncCounter);
    syncCounter();

    const saveNote = () => {
      const tVal = nTitle.value.trim();
      const cVal = nText.value.trim();
      if (!tVal && !cVal) {
        SP.DOM.toast('Введіть заголовок або текст нотатки', true);
        nTitle.focus({ preventScroll: true });
        return;
      }
      const nowIso = new Date().toISOString();
      if (activeEdit) {
        activeEdit.title = tVal || 'Нотатка без назви';
        activeEdit.category = nCat.value;
        activeEdit.color = nColor.value;
        activeEdit.content = cVal;
        activeEdit.updatedAt = nowIso;
        editingNoteId = null;
        storage.setMultiNotes(notes);
        SP.DOM.toast('Зміни в нотатці збережено! ✏️', false);
      } else {
        notes.unshift({
          id: SP.newId('mn-'),
          title: tVal || 'Нова нотатка',
          category: nCat.value,
          color: nColor.value,
          pinned: false,
          content: cVal,
          updatedAt: nowIso
        });
        storage.setMultiNotes(notes);
        SP.DOM.toast('Нову нотатку додано! 📝', false);
      }
      refreshBottomHub();
      openNotesStudioModal();
    };

    const searchInp = h('input', {
      type: 'search',
      value: notesSearchQuery,
      placeholder: '🔍 Пошук по заголовку або тексту нотаток...'
    });
    searchInp.addEventListener('input', SP.DOM.debounce(() => {
      notesSearchQuery = searchInp.value;
      openNotesStudioModal();
    }, 220));

    const q = notesSearchQuery.trim().toLocaleLowerCase('uk-UA');
    const filteredNotes = notes.filter((n) => {
      if (notesFilterCat !== 'ALL' && (n.category || 'ЦК F3') !== notesFilterCat) return false;
      if (!q) return true;
      return ((n.title || '') + ' ' + (n.content || '') + ' ' + (n.category || '')).toLocaleLowerCase('uk-UA').indexOf(q) !== -1;
    }).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));

    const renderNoteBody = (n) => {
      if (!n.content) return null;
      const lines = n.content.split(/\r?\n/);
      const hasChecklist = lines.some((l) => /^\s*-\s*\[[ xX]\]/.test(l));
      if (!hasChecklist) {
        return h('p', { style: 'margin:8px 0 0; font-size:0.86rem; white-space:pre-wrap; color:var(--text-secondary);', text: n.content });
      }
      return h('div', { style: 'margin-top:8px; display:flex; flex-direction:column; gap:4px;' }, lines.map((line, idx) => {
        const m = line.match(/^\s*-\s*\[([ xX])\]\s*(.*)$/);
        if (!m) {
          return h('div', { style: 'font-size:0.85rem; color:var(--text-secondary);', text: line });
        }
        const checked = m[1].toLowerCase() === 'x';
        return h('label', { style: 'display:flex; align-items:center; gap:7px; font-size:0.85rem; cursor:pointer;' + (checked ? ' text-decoration:line-through; opacity:0.65;' : '') }, [
          h('input', {
            type: 'checkbox',
            checked: checked,
            onchange: () => {
              lines[idx] = (checked ? '- [ ] ' : '- [x] ') + m[2];
              n.content = lines.join('\n');
              n.updatedAt = new Date().toISOString();
              storage.setMultiNotes(notes);
              openNotesStudioModal();
            }
          }),
          h('span', { text: m[2] })
        ]);
      }));
    };

    bodyEl.appendChild(h('div', { style: 'display:flex; flex-direction:column; gap:14px;' }, [
      h('div', { class: 'drawer-card' }, [
        h('div', { style: 'display:flex; align-items:center; gap:8px; margin-bottom:8px; flex-wrap:wrap;' }, [
          h('strong', { style: 'font-size:0.92rem;', text: activeEdit ? '✏️ Редагування нотатки:' : '➕ Створити нову нотатку:' }),
          counterEl
        ]),
        h('div', { style: 'display:grid; grid-template-columns:1.5fr 1fr 0.9fr; gap:8px; margin-bottom:8px;' }, [nTitle, nCat, nColor]),
        nText,
        h('div', { style: 'display:flex; gap:8px; margin-top:8px; flex-wrap:wrap;' }, [
          h('button', { type: 'button', class: 'btn btn-small btn-primary', text: activeEdit ? '💾 Оновити нотатку' : '➕ Зберегти нотатку', onclick: saveNote }),
          h('button', {
            type: 'button', class: 'btn btn-small', text: '☑️ + Чек-пункт',
            onclick: () => { nText.value = (nText.value ? nText.value + '\n' : '') + '- [ ] '; nText.focus({ preventScroll: true }); syncCounter(); }
          }),
          h('button', {
            type: 'button', class: 'btn btn-small', text: '📅 + Дата',
            onclick: () => { nText.value = (nText.value ? nText.value + '\n' : '') + '📅 ' + new Date().toLocaleDateString('uk-UA') + ': '; nText.focus({ preventScroll: true }); syncCounter(); }
          }),
          h('button', {
            type: 'button', class: 'btn btn-small', text: '🧹 Очистити поле',
            onclick: () => { nText.value = ''; syncCounter(); nText.focus({ preventScroll: true }); }
          }),
          activeEdit ? h('button', {
            type: 'button',
            class: 'btn btn-small',
            text: '✕ Скасувати редагування',
            onclick: () => { editingNoteId = null; openNotesStudioModal(); }
          }) : null
        ])
      ]),

      h('div', { style: 'display:flex; flex-direction:column; gap:8px;' }, [
        searchInp,
        h('div', { style: 'display:flex; gap:5px; flex-wrap:wrap;' }, [
          h('button', {
            type: 'button',
            class: 'smart-chip-toggle' + (notesFilterCat === 'ALL' ? ' active' : ''),
            text: 'Усі (' + notes.length + ')',
            onclick: () => { notesFilterCat = 'ALL'; openNotesStudioModal(); }
          })
        ].concat(NOTE_CATS.map((cat) => {
          const cnt = notes.filter((x) => (x.category || 'ЦК F3') === cat).length;
          return cnt > 0 || notesFilterCat === cat ? h('button', {
            type: 'button',
            class: 'smart-chip-toggle' + (notesFilterCat === cat ? ' active' : ''),
            text: cat + ' (' + cnt + ')',
            onclick: () => { notesFilterCat = cat; openNotesStudioModal(); }
          }) : null;
        })))
      ]),

      filteredNotes.length === 0
        ? h('div', { class: 'drawer-card', style: 'text-align:center; color:var(--muted);', text: 'За вашим запитом нотаток не знайдено.' })
        : h('div', { class: 'multi-notes-list notes-pro-grid' }, filteredNotes.map((n) => {
            const colObj = NOTE_COLORS.find((x) => x.id === n.color) || NOTE_COLORS[0];
            return h('article', {
              class: 'multi-note-card',
              style: 'border-left: 4px solid ' + colObj.hex + ';'
            }, [
              h('div', { style: 'display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap;' }, [
                h('div', {}, [
                  h('strong', { style: 'font-size:0.95rem;', text: (n.pinned ? '📌 ' : '') + n.title }),
                  h('div', { style: 'display:flex; gap:6px; align-items:center; margin-top:3px; flex-wrap:wrap;' }, [
                    badge('badge-IN_PROGRESS', n.category || 'Нотатка'),
                    h('span', { style: 'font-size:0.72rem; color:var(--muted);', text: new Date(n.updatedAt).toLocaleString('uk-UA') })
                  ])
                ]),
                h('div', { style: 'display:flex; gap:4px; flex-wrap:wrap;' }, [
                  h('button', {
                    type: 'button', class: 'table-icon-action', title: n.pinned ? 'Відкріпити' : 'Закріпити зверху', text: '📌',
                    onclick: () => { n.pinned = !n.pinned; storage.setMultiNotes(notes); openNotesStudioModal(); }
                  }),
                  h('button', {
                    type: 'button', class: 'table-icon-action', title: 'Редагувати нотатку', text: '✏️',
                    onclick: () => { editingNoteId = n.id; openNotesStudioModal(); }
                  }),
                  h('button', {
                    type: 'button', class: 'table-icon-action', title: 'Відкрити нотатку у StudyPlanner Word', text: '📘',
                    onclick: () => {
                      if (!SP.WordProcessor || !SP.WordProcessor.createDocument) return;
                      const html = '<h2>' + n.title + '</h2><p><i>Категорія: ' + (n.category || 'Нотатка') + '</i></p>' +
                        String(n.content || '').split(/\r?\n/).map((l) => '<p>' + (l || '<br>') + '</p>').join('');
                      SP.WordProcessor.createDocument(n.title, html, true);
                      if (dlg.open) dlg.close();
                      SP.DOM.toast('Нотатку перенесено у StudyPlanner Word! 📘', false);
                    }
                  }),
                  h('button', {
                    type: 'button', class: 'table-icon-action', title: 'Дублювати нотатку', text: '⧉',
                    onclick: () => {
                      notes.unshift(Object.assign({}, n, { id: SP.newId('mn-'), title: n.title + ' (копія)', pinned: false, updatedAt: new Date().toISOString() }));
                      storage.setMultiNotes(notes); refreshBottomHub(); openNotesStudioModal();
                    }
                  }),
                  h('button', {
                    type: 'button', class: 'table-icon-action', title: 'Завантажити як .TXT', text: '⬇️',
                    onclick: () => SP.DOM.downloadFile(n.title + '\n\n' + (n.content || ''), (n.title || 'note').slice(0, 40) + '.txt', 'text/plain;charset=utf-8')
                  }),
                  h('button', {
                    type: 'button', class: 'table-icon-action', title: 'Скопіювати текст', text: '📋',
                    onclick: () => SP.DOM.copyText(n.title + '\n' + n.content).then(() => SP.DOM.toast('Нотатку скопійовано!', false))
                  }),
                  h('button', {
                    type: 'button', class: 'table-icon-action danger', title: 'Видалити нотатку', text: '🗑️',
                    onclick: () => {
                      const next = notes.filter((x) => x.id !== n.id);
                      if (editingNoteId === n.id) editingNoteId = null;
                      storage.setMultiNotes(next);
                      refreshBottomHub();
                      openNotesStudioModal();
                    }
                  })
                ])
              ]),
              renderNoteBody(n)
            ]);
          }))
    ]));

    if (!dlg.open) dlg.showModal();
  }

  /* ==========================================================================
     5. Модальний Організатор та Планувальник зустрічей Google Meet
     ========================================================================== */
  function buildGoogleCalendarMeetUrl(m) {
    const cleanDate = String(m.date || SP.todayISO()).replace(/-/g, '');
    const parts = String(m.time || '10:00').split(':');
    const hh = String(parts[0] || '10').padStart(2, '0');
    const mm = String(parts[1] || '00').padStart(2, '0');
    const startMin = Number(hh) * 60 + Number(mm);
    const endMin = startMin + (Number(m.durationMin) || 60);
    const endH = String(Math.floor(endMin / 60) % 24).padStart(2, '0');
    const endM = String(endMin % 60).padStart(2, '0');
    const datesParam = cleanDate + 'T' + hh + mm + '00/' + cleanDate + 'T' + endH + endM + '00';
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      '&text=' + encodeURIComponent(m.title) +
      '&dates=' + datesParam +
      '&details=' + encodeURIComponent('Дисципліна / Комісія: ' + m.course + '\nУчасники: ' + m.audience + '\nПосилання Meet: ' + m.meetUrl + '\n' + (m.notes || ''));
  }

  function openMeetSchedulerModal() {
    const dlg = doc.getElementById('ecosystem-modal');
    const titleEl = doc.getElementById('ecosystem-modal-title');
    const bodyEl = doc.getElementById('ecosystem-modal-body');
    if (!dlg || !bodyEl || !deps) return;

    const h = SP.DOM.h;
    const badge = SP.DOM.badge;
    const storage = deps.storage;
    const list = storage.getMeetSchedule();

    titleEl.textContent = '📹 Центр відеозустрічей та лекцій Google Meet (' + list.length + ')';
    bodyEl.textContent = '';

    const activeMeet = editingMeetId ? list.find((x) => x.id === editingMeetId) : null;

    const mTitle = h('input', { type: 'text', value: activeMeet ? activeMeet.title : '', placeholder: 'Тема зустрічі (напр. Лекція з ОС, Консультація ТСПП, Засідання ЦК F3)...' });
    const mCourse = h('select', {}, [
      'Комп’ютерні мережі',
      'Операційні системи',
      'Інформатика',
      'Технологія створення програмних продуктів',
      'ЦК Комп’ютерні науки (F3)'
    ].map((c) => h('option', { value: c, text: c, selected: activeMeet ? activeMeet.course === c : false })));
    const mAud = h('input', { type: 'text', value: activeMeet ? activeMeet.audience : 'Група КН-31 (F3)', placeholder: 'Група або учасники...' });
    const mDate = h('input', { type: 'date', value: activeMeet ? activeMeet.date : SP.todayISO() });
    const mTime = h('input', { type: 'time', value: activeMeet ? activeMeet.time : '10:05' });
    const mLink = h('input', { type: 'url', value: activeMeet ? activeMeet.meetUrl : 'https://meet.google.com/new', placeholder: 'Посилання на кімнату Google Meet...' });
    const mNotes = h('input', { type: 'text', value: activeMeet ? (activeMeet.notes || '') : '', placeholder: 'Короткий порядок денний / коментар...' });

    const saveMeeting = () => {
      const tVal = mTitle.value.trim();
      if (!tVal) {
        SP.DOM.toast('Вкажіть назву онлайн-зустрічі', true);
        mTitle.focus({ preventScroll: true });
        return;
      }
      if (activeMeet) {
        activeMeet.title = tVal;
        activeMeet.course = mCourse.value;
        activeMeet.audience = mAud.value.trim() || 'Студенти F3';
        activeMeet.date = mDate.value || SP.todayISO();
        activeMeet.time = mTime.value || '10:00';
        activeMeet.meetUrl = mLink.value.trim() || 'https://meet.google.com/new';
        activeMeet.notes = mNotes.value.trim();
        editingMeetId = null;
        storage.setMeetSchedule(list);
        SP.DOM.toast('Параметри зустрічі Google Meet оновлено! 📹', false);
      } else {
        list.unshift({
          id: SP.newId('mt-'),
          title: tVal,
          course: mCourse.value,
          audience: mAud.value.trim() || 'Студенти F3',
          date: mDate.value || SP.todayISO(),
          time: mTime.value || '10:00',
          durationMin: 80,
          meetUrl: mLink.value.trim() || 'https://meet.google.com/new',
          notes: mNotes.value.trim()
        });
        storage.setMeetSchedule(list);
        SP.DOM.fireConfetti(1200);
        SP.DOM.toast('Зустріч Google Meet заплановано! 📅', false);
      }
      refreshBottomHub();
      openMeetSchedulerModal();
    };

    bodyEl.appendChild(h('div', { style: 'display:flex; flex-direction:column; gap:14px;' }, [
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; padding:12px 14px; border-radius:12px; background:var(--ok-light); border:1px solid var(--ok);' }, [
        h('div', {}, [
          h('strong', { style: 'display:block; font-size:0.94rem;', text: '⚡ Миттєва відеозустріч Google Meet' }),
          h('span', { style: 'font-size:0.8rem; color:var(--text-secondary);', text: 'Створити живу кімнату для лекції, захисту лабораторної або наради ЦК в 1 клік' })
        ]),
        h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap;' }, [
          h('button', { type: 'button', class: 'btn btn-small btn-celebrate', text: '📹 Створити миттєвий Meet ↗', onclick: () => openExternalSafe('https://meet.google.com/new') }),
          h('button', { type: 'button', class: 'btn btn-small', text: '🏠 Головна Meet ↗', onclick: () => openExternalSafe('https://meet.google.com/') })
        ])
      ]),

      h('div', { class: 'drawer-card' }, [
        h('strong', { style: 'display:block; margin-bottom:8px; font-size:0.92rem;', text: activeMeet ? '✏️ Редагування запланованої зустрічі:' : '📅 Запланувати нову онлайн-зустріч / пару:' }),
        h('div', { style: 'display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:8px; margin-bottom:8px;' }, [
          mTitle, mCourse, mAud, mDate, mTime, mLink
        ]),
        mNotes,
        h('div', { style: 'display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;' }, [
          h('button', { type: 'button', class: 'btn btn-small btn-primary', text: activeMeet ? '💾 Зберегти зміни' : '➕ Запланувати зустріч', onclick: saveMeeting }),
          activeMeet ? h('button', { type: 'button', class: 'btn btn-small', text: 'Скасувати', onclick: () => { editingMeetId = null; openMeetSchedulerModal(); } }) : null
        ])
      ]),

      h('div', { style: 'display:flex; flex-direction:column; gap:10px;' }, list.map((m) =>
        h('div', { class: 'meet-item-card' }, [
          h('div', { style: 'flex:1; min-width:210px;' }, [
            h('div', { style: 'display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:4px;' }, [
              badge('badge-DONE', '📅 ' + SP.Validator.formatDate(m.date) + ' о ' + m.time),
              badge('badge-IN_PROGRESS', m.course),
              h('span', { style: 'font-size:0.78rem; color:var(--muted); font-weight:700;', text: '👥 ' + m.audience })
            ]),
            h('strong', { style: 'font-size:0.96rem; display:block;', text: m.title }),
            m.notes ? h('span', { style: 'font-size:0.81rem; color:var(--text-secondary);', text: m.notes }) : null
          ]),
          h('div', { style: 'display:flex; gap:6px; align-items:center; flex-wrap:wrap;' }, [
            h('button', {
              type: 'button',
              class: 'btn btn-small btn-primary',
              text: '📹 Приєднатися ↗',
              onclick: () => openExternalSafe(m.meetUrl || 'https://meet.google.com/new')
            }),
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              title: 'Додати подію у Google Календар',
              text: '📆 В Календар',
              onclick: () => openExternalSafe(buildGoogleCalendarMeetUrl(m))
            }),
            h('button', {
              type: 'button',
              class: 'table-icon-action',
              title: 'Скопіювати запрошення для студентів',
              text: '📋',
              onclick: () => {
                const invite = '📹 Запрошення на Google Meet: ' + m.title + '\n📘 ' + m.course + ' (' + m.audience + ')\n📅 Дата: ' + SP.Validator.formatDate(m.date) + ' о ' + m.time + '\n🔗 Посилання: ' + m.meetUrl;
                SP.DOM.copyText(invite).then(() => SP.DOM.toast('Запрошення на зустріч скопійовано!', false));
              }
            }),
            h('button', {
              type: 'button',
              class: 'table-icon-action',
              title: 'Редагувати час або деталі',
              text: '✏️',
              onclick: () => { editingMeetId = m.id; openMeetSchedulerModal(); }
            }),
            h('button', {
              type: 'button',
              class: 'table-icon-action danger',
              title: 'Видалити зустріч',
              text: '🗑️',
              onclick: () => {
                storage.setMeetSchedule(list.filter((x) => x.id !== m.id));
                refreshBottomHub();
                openMeetSchedulerModal();
              }
            })
          ])
        ])
      ))
    ]));

    if (!dlg.open) dlg.showModal();
  }

  /* ==========================================================================
     6. Модальний хаб ШІ: Google Gemini & Персональний Gem-Бот ЦК F3
     ========================================================================== */
  function openGeminiLauncherModal() {
    const dlg = doc.getElementById('ecosystem-modal');
    const titleEl = doc.getElementById('ecosystem-modal-title');
    const bodyEl = doc.getElementById('ecosystem-modal-body');
    if (!dlg || !bodyEl || !deps) {
      openExternalSafe('https://gemini.google.com/app');
      return;
    }

    const h = SP.DOM.h;
    const storage = deps.storage;
    const cfg = storage.getAiConfig();

    titleEl.textContent = '✨ Центр ШІ: Google Gemini & Персональний Gem-Бот Викладача';
    bodyEl.textContent = '';

    const gemNameInp = h('input', { type: 'text', value: cfg.gemBotName, placeholder: 'Назва вашого Gem-бота...' });
    const gemUrlInp = h('input', { type: 'url', value: cfg.gemBotUrl, placeholder: 'https://gemini.google.com/gem/...' });

    const aiPrompts = [
      {
        label: '🌐 Тести з «Комп’ютерних мереж»',
        prompt: 'Склади 10 різнорівневих тестових запитань із 4 варіантами відповідей та поясненням для студентів спеціальності F3 «Комп’ютерні науки» з дисципліни «Комп’ютерні мережі» на тему: Модель OSI, стек TCP/IP та IPv4-адресація.'
      },
      {
        label: '🖥️ Лабораторна з «Операційних систем»',
        prompt: 'Розроби індивідуальні варіанти практичного завдання з дисципліни «Операційні системи» (управління процесами, потоками, планування CPU та синхронізація) для студентів комп’ютерних наук.'
      },
      {
        label: '💻 Кейс із «ТСПП» (Архітектура ПЗ)',
        prompt: 'Сформуй технічне завдання, діаграму етапів SDLC/Agile та критерії оцінювання командного студентського проєкту з дисципліни «Технологія створення програмних продуктів».'
      },
      {
        label: '🏛️ Протокол / План ЦК F3',
        prompt: 'Допоможи підготувати структурований порядок денний і проєкт рішення засідання циклової комісії спеціальності F3 «Комп’ютерні науки» щодо підвищення якості практичної підготовки студентів.'
      }
    ];

    bodyEl.appendChild(h('div', { style: 'display:flex; flex-direction:column; gap:14px;' }, [
      h('div', { style: 'display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); gap:12px;' }, [
        h('div', { class: 'drawer-card', style: 'border-color:var(--primary);' }, [
          h('div', { style: 'display:flex; align-items:center; gap:10px; margin-bottom:8px;' }, [
            h('img', { src: 'img/icons/icon-gemini.svg', alt: 'Gemini', width: '34', height: '34' }),
            h('strong', { text: '✨ Google Gemini AI' })
          ]),
          h('p', { style: 'margin:0 0 10px; font-size:0.82rem; color:var(--text-secondary);', text: 'Генерація конспектів лекцій, тестів, коду, силабусів та аналіз даних.' }),
          h('button', {
            type: 'button',
            class: 'btn btn-small btn-primary',
            style: 'width:100%;',
            text: '🚀 Відкрити Google Gemini ↗',
            onclick: () => openExternalSafe('https://gemini.google.com/app')
          })
        ]),
        h('div', { class: 'drawer-card', style: 'border-color:var(--ok);' }, [
          h('div', { style: 'display:flex; align-items:center; gap:10px; margin-bottom:8px;' }, [
            h('span', { style: 'font-size:1.6rem;', text: '💎' }),
            h('strong', { text: cfg.gemBotName || 'Gem-Бот ЦК F3' })
          ]),
          h('p', { style: 'margin:0 0 10px; font-size:0.82rem; color:var(--text-secondary);', text: 'Спеціалізований Gem-асистент для дисциплін Комп’ютерних наук (F3).' }),
          h('button', {
            type: 'button',
            class: 'btn btn-small btn-celebrate',
            style: 'width:100%;',
            text: '💎 Перейти у Gem-Бот ↗',
            onclick: () => openExternalSafe(gemUrlInp.value.trim() || 'https://gemini.google.com/gems/view')
          })
        ])
      ]),

      h('div', { class: 'drawer-card' }, [
        h('strong', { style: 'display:block; font-size:0.88rem; margin-bottom:6px;', text: '⚡ Готові академічні промпти (копіює промпт і відкриває Gemini в 1 клік):' }),
        h('div', { style: 'display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:8px;' }, aiPrompts.map((pr) =>
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            text: pr.label,
            onclick: () => {
              SP.DOM.copyText(pr.prompt).then(() => {
                SP.DOM.toast('Промпт скопійовано! Вставте (Ctrl+V) у вікні Gemini ✨', false);
                openExternalSafe(gemUrlInp.value.trim() || 'https://gemini.google.com/app');
              });
            }
          })
        ))
      ]),

      h('div', { class: 'drawer-card' }, [
        h('strong', { style: 'display:block; font-size:0.86rem; margin-bottom:6px;', text: '⚙️ Налаштування власного посилання на Gem-бота:' }),
        h('div', { style: 'display:grid; grid-template-columns:1fr 1.3fr auto; gap:8px;' }, [
          gemNameInp,
          gemUrlInp,
          h('button', {
            type: 'button',
            class: 'btn btn-small btn-primary',
            text: '💾 Зберегти',
            onclick: () => {
              storage.setAiConfig({
                gemBotName: gemNameInp.value.trim() || 'Gem-Бот ЦК F3',
                gemBotUrl: gemUrlInp.value.trim() || 'https://gemini.google.com/gems/view'
              });
              SP.DOM.toast('Посилання на ваш Gem-бот збережено! 💎', false);
              refreshBottomHub();
              openGeminiLauncherModal();
            }
          })
        ])
      ])
    ]));

    if (!dlg.open) dlg.showModal();
  }

  function openSupportModal() {
    const dlg = doc.getElementById('ecosystem-modal');
    const titleEl = doc.getElementById('ecosystem-modal-title');
    const bodyEl = doc.getElementById('ecosystem-modal-body');
    if (!dlg || !bodyEl || !SP.TeacherStudio) {
      openExternalSafe('https://t.me/MaxNT_Official');
      return;
    }
    titleEl.textContent = '🛟 Центр підтримки StudyPlanner v7.4.2 & Контакти Автора';
    bodyEl.textContent = '';
    bodyEl.appendChild(SP.TeacherStudio.buildSupportAndAuthorBlock(
      deps ? deps.storage : null,
      'Швидке звернення',
      () => openSupportModal()
    ));
    if (!dlg.open) dlg.showModal();
  }

  function init(options) {
    deps = options;
    const closeBtn = doc.getElementById('ecosystem-modal-close');
    const dlg = doc.getElementById('ecosystem-modal');
    if (closeBtn && dlg) closeBtn.addEventListener('click', () => dlg.close());
    if (dlg) {
      dlg.addEventListener('click', (e) => {
        if (e.target === dlg) dlg.close();
      });
    }
  }

  SP.WorkspaceDock = {
    init: init,
    buildBottomEcosystemHub: buildBottomEcosystemHub,
    refreshBottomHub: refreshBottomHub,
    openNotesStudioModal: openNotesStudioModal,
    openMeetSchedulerModal: openMeetSchedulerModal,
    openGeminiLauncherModal: openGeminiLauncherModal,
    openGmailQuickModal: openGmailQuickModal,
    openGoogleSearchModal: openGoogleSearchModal,
    openSupportModal: openSupportModal,
    openExternalSafe: openExternalSafe
  };
})(window);
