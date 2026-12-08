/**
 * modules/ownerCabinet.js — [Root Admin Subsystem] Флагманський Кабінет Власника (#/owner).
 * Власник платформи: Максим Ковалишин — студент групи К-41, архітектор StudyPlanner RS6, CEO @MaxNT_Official.
 * Містить: чорний OOBE-екран привітання, права Root-адміністратора (RBAC), інтерактивну консоль CLI,
 * режим розробника, інспектор бази localStorage, системне оголошення, аудит подій та звіт у Word 365.
 * Версія v7.4.2 (build 754) RS8.
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;

  const uiState = {
    subTab: 'overview', // 'overview' | 'permissions' | 'console' | 'database' | 'settings' | 'analytics'
    lastSubTab: 'overview',
    oobePlayed: false,
    editingProfile: false,
    pyCheckStatus: 'Очікує перевірки'
  };

  let ownerRerenderHook = null;
  function playOwnerBlackIntro(forceReplay, storageRef) {
    if (!forceReplay && uiState.oobePlayed) return;
    uiState.oobePlayed = true;

    const ownerData = (storageRef && storageRef.getOwnerData) ? storageRef.getOwnerData() : null;
    if (!forceReplay && ownerData && ownerData.permissions && ownerData.permissions.ownerOobeEnabled === false) {
      return;
    }

    if (SP.WelcomeSplash && SP.WelcomeSplash.playBlackOOBE) {
      SP.WelcomeSplash.playBlackOOBE({
        variant: 'owner',
        storage: storageRef,
        setup: forceReplay ? 'force' : undefined,
        force: Boolean(forceReplay),
        speed: (ownerData && ownerData.systemConfig && ownerData.systemConfig.oobeSpeed) || 'smooth',
        ariaLabel: 'Налаштування Кабінету Власника StudyPlanner',
        onDone: (applied) => {
          if (applied && applied.start) uiState.subTab = applied.start;
          if (ownerRerenderHook) ownerRerenderHook();
        }
      });
    }
  }

  function resetSessionIntroOnLeave() {
    uiState.oobePlayed = false;
  }

  function render(container, opts) {
    const h = SP.DOM.h;
    const badge = SP.DOM.badge;
    const toast = SP.DOM.toast;

    const storage = opts.storage;
    const manager = opts.manager;

    const ownerHost = h('div', { class: 'owner-cabinet-host' });
    container.appendChild(ownerHost);

    const ownerStart = storage.getUiPrefs ? storage.getUiPrefs().ownerStartTab : null;
    if (ownerStart && !uiState.startApplied) { uiState.subTab = ownerStart; uiState.startApplied = true; }
    playOwnerBlackIntro(false, storage);

    ownerRerenderHook = () => { if (ownerHost.isConnected) rerenderOwner(); };
    const ownerScrollTop = () => global.requestAnimationFrame(() => {
      const top = Math.max(0, ownerHost.getBoundingClientRect().top + (global.scrollY || 0) - 76);
      if ((global.scrollY || 0) > top + 4) global.scrollTo({ top: top, behavior: 'auto' });
    });
    function rerenderOwner() {
      const hasExisting = ownerHost.childNodes.length > 0;
      const savedScrollY = hasExisting ? (global.scrollY || global.pageYOffset || 0) : 0;
      if (hasExisting && ownerHost.offsetHeight > 0) {
        ownerHost.style.minHeight = ownerHost.offsetHeight + 'px';
      }
      ownerHost.textContent = '';

      const ownerData = storage.getOwnerData();
      const prof = ownerData.profile;
      const perms = ownerData.permissions;
      const sysCfg = ownerData.systemConfig;
      const uiPrefs = storage.getUiPrefs();
      const diag = storage.getDiagnostics();

      const today = SP.todayISO ? SP.todayISO() : '';
      const taskStats = manager.getStats(today, {});
      const tData = (SP.TeacherView && SP.TeacherView.getTeacherStore) ? SP.TeacherView.getTeacherStore(storage) : storage.getTeacherData();
      const tStudents = (tData && Array.isArray(tData.students)) ? tData.students.length : 0;
      const wordDocs = (SP.WordProcessor && SP.WordProcessor.load) ? SP.WordProcessor.load() : [];
      const decks = (SP.PresentationsStudio && SP.PresentationsStudio.load) ? SP.PresentationsStudio.load() : [];

      const saveOwner = (msg, auditAction) => {
        storage.setOwnerData(ownerData);
        if (auditAction && storage.appendOwnerAudit) {
          storage.appendOwnerAudit(prof.fullName, auditAction, 'ADMIN');
        }
        if (msg) toast(msg, false);
      };

      const generateOwnerWordReport = () => {
        if (!SP.WordProcessor || !SP.WordProcessor.createDocument) {
          toast('Модуль Word не знайдено', true);
          return;
        }
        const auditRows = (ownerData.auditLog || []).slice(0, 12).map((a, idx) =>
          '<tr><td>' + (idx + 1) + '</td><td>' + new Date(a.ts).toLocaleString('uk-UA') + '</td><td>' + a.actor + '</td><td>' + a.action + '</td></tr>'
        ).join('');
        const html = '<p style="text-align:center"><b>СИСТЕМНИЙ ЗВІТ ВЛАСНИКА ПЛАТФОРМИ STUDYPLANNER RS6</b></p>' +
          '<h1 style="text-align:center">АДМІНІСТРАТИВНИЙ АУДИТ ЕКОСИСТЕМИ v7.4.2 (build 754)</h1>' +
          '<p><b>Власник та Root-Адміністратор:</b> ' + prof.fullName + ' (' + prof.group + ' • ' + prof.handle + ')<br>' +
          '<b>Дата формування:</b> ' + new Date().toLocaleString('uk-UA') + '<br>' +
          '<b>Стан сховища localStorage:</b> ' + diag.usedKB + ' КБ (' + diag.percent + '% від 5 МБ)<br>' +
          '<b>Режим розробника:</b> ' + (uiPrefs.devMode ? 'АКТИВНИЙ' : 'ВИМКНЕНИЙ') + '</p>' +
          '<h3>1. Ключові показники екосистеми</h3>' +
          '<ul><li>Навчальних завдань у планувальнику: <b>' + taskStats.total + '</b> (виконано ' + taskStats.percent + '%, індекс продуктивності ' + taskStats.productivityIndex + '/100)</li>' +
          '<li>Кабінет викладача (ЦК F3): <b>' + tStudents + '</b> студентів у журналі</li>' +
          '<li>Офісні студії: <b>' + wordDocs.length + '</b> документів Word 365 • <b>' + decks.length + '</b> презентацій PowerPoint 365</li></ul>' +
          '<h3>2. Журнал адміністративних подій</h3>' +
          '<table style="border-collapse:collapse;width:100%;"><thead><tr><th>№</th><th>Час</th><th>Адміністратор</th><th>Дія</th></tr></thead><tbody>' + auditRows + '</tbody></table>' +
          '<p><br></p><p>Власник проєкту _______________ ' + prof.fullName + '</p>';
        SP.WordProcessor.createDocument('Адміністративний звіт Власника RS6', html, true);
        toast('Системний звіт Власника відкрито у Word 365! 📘', false);
      };

      const rootWrap = h('div', { class: 'owner-cabinet-root' });

      /* ---------- 1. ГЕРОЙ-ПАНЕЛЬ ВЛАСНИКА ПЛАТФОРМИ З ФОТО МАКСИМА КОВАЛИШИНА ---------- */
      const heroCard = h('section', { class: 'owner-hero-card', 'aria-label': 'Профіль власника платформи Максим Ковалишин' }, [
        h('div', { class: 'owner-hero-main' }, [
          h('div', { style: 'display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-bottom:12px;' }, [
            h('span', { class: 'owner-root-pill', text: '👑 ВЛАСНИК • ROOT ADMIN' }),
            badge('badge-DONE', 'Група ' + (prof.group || 'К-41')),
            badge(uiPrefs.devMode ? 'badge-DONE' : 'badge-IN_PROGRESS', uiPrefs.devMode ? '⚡ Dev Mode: ON' : '🛡️ Production RS6')
          ]),
          h('div', { class: 'teacher-identity-layout' }, [
            h('div', {
              class: 'avatar-luxury-frame frame-royal-cyan',
              title: 'Натисніть для перегляду портрета Власника StudyPlanner у повному розмірі',
              onclick: () => SP.DOM.showLightbox(prof.avatarUrl || 'img/avatars/author-kovalyshyn.jpg', prof.fullName + ' — ' + prof.roleTitle)
            }, [
              h('div', { class: 'avatar-luxury-ring' }),
              h('img', {
                src: prof.avatarUrl || 'img/avatars/author-kovalyshyn.jpg',
                alt: prof.fullName,
                class: 'avatar-luxury-img'
              }),
              h('span', { class: 'avatar-frame-badge', text: 'CEO • К-41' })
            ]),
            h('div', { style: 'flex:1; min-width:230px;' }, [
              h('h1', { style: 'margin:0 0 4px; font-size:1.72rem; letter-spacing:-0.02em;', text: prof.fullName }),
              h('div', { style: 'font-size:0.96rem; font-weight:850; color:var(--primary); margin-bottom:6px;', text: prof.roleTitle }),
              h('div', { style: 'font-size:0.83rem; color:var(--muted); font-weight:650; margin-bottom:10px;', text: '✨ ' + prof.motto }),
              h('div', { class: 'author-contact-pills' }, [
                h('a', {
                  href: 'https://t.me/' + String(prof.handle || '@MaxNT_Official').replace('@', ''),
                  target: '_blank', rel: 'noopener noreferrer',
                  class: 'contact-social-btn tg-btn'
                }, [
                  h('img', { src: 'img/icons/icon-telegram.svg', alt: 'Telegram', width: '18', height: '18' }),
                  h('span', {}, ['CEO: ', h('strong', { text: prof.handle || '@MaxNT_Official' })])
                ]),
                h('a', {
                  href: 'mailto:' + (prof.email || 'maxkovalyshyn2017@gmail.com'),
                  class: 'contact-social-btn gmail-btn'
                }, [
                  h('img', { src: 'img/icons/icon-gmail.svg', alt: 'Gmail', width: '18', height: '18' }),
                  h('span', {}, ['Пошта: ', h('strong', { text: prof.email || 'maxkovalyshyn2017@gmail.com' })])
                ])
              ])
            ])
          ])
        ]),

        h('div', { class: 'owner-hero-telemetry' }, [
          h('div', { class: 'portfolio-mini-metrics' }, [
            h('div', { class: 'p-mini-stat' }, [
              h('strong', { text: taskStats.done + ' / ' + taskStats.total }),
              h('span', { text: 'Завдань • ' + taskStats.productivityIndex + '/100 KPI' })
            ]),
            h('div', { class: 'p-mini-stat' }, [
              h('strong', { text: tStudents + ' студ.' }),
              h('span', { text: 'Контингент ЦК F3' })
            ]),
            h('div', { class: 'p-mini-stat' }, [
              h('strong', { text: wordDocs.length + ' Word • ' + decks.length + ' Сл.' }),
              h('span', { text: 'Документів і презентацій' })
            ]),
            h('div', { class: 'p-mini-stat' }, [
              h('strong', { text: diag.usedKB + ' КБ' }),
              h('span', { text: diag.percent + '% сховища RS6' })
            ])
          ]),
          h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;' }, [
            h('button', {
              type: 'button',
              class: 'btn btn-small btn-primary',
              text: '>_ Консоль (F9)',
              onclick: () => { if (SP.DevConsole) SP.DevConsole.openModal('owner'); }
            }),
            h('button', {
              type: 'button',
              class: 'btn btn-small' + (uiPrefs.devMode ? ' btn-celebrate' : ''),
              text: uiPrefs.devMode ? '⚡ Dev Mode: ON' : '🛠️ Режим розробника',
              onclick: () => {
                const next = !uiPrefs.devMode;
                storage.setUiPrefs({ devMode: next, devPerfHud: next });
                if (SP.DevConsole) SP.DevConsole.syncDevModeToDom();
                saveOwner(next ? 'Режим розробника активовано ⚡' : 'Режим розробника вимкнено', (next ? 'Увімкнено' : 'Вимкнено') + ' Режим розробника');
                rerenderOwner();
              }
            }),
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              text: '📦 JSON Бекап',
              onclick: () => {
                const snap = storage.exportFullSnapshot(manager.tasks.map((t) => t.toJSON()));
                SP.DOM.downloadFile(JSON.stringify(snap, null, 2), 'studyplanner-owner-backup-' + today + '.json', 'application/json');
                saveOwner('Повний знімок платформи завантажено! 📦', 'Експортовано повний системний бекап (.JSON)');
                rerenderOwner();
              }
            }),
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              text: '📘 Звіт у Word',
              onclick: generateOwnerWordReport
            }),
            h('a', { href: '#/analytics', class: 'btn btn-small', text: '📊 Статистика ↗' }),
            h('a', { href: '#/teacher', class: 'btn btn-small', text: '👩‍🏫 Кабінет викладача ↗' }),
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              title: 'Запустити чистий чорний OOBE-екран Власника',
              text: '🎬 Чорне OOBE',
              onclick: () => playOwnerBlackIntro(true, storage)
            })
          ])
        ])
      ]);
      rootWrap.appendChild(heroCard);

      /* ---------- 2. ВКЛАДКИ КАБІНЕТУ ВЛАСНИКА (БЕЗ СКРОЛУ ВГОРУ) ---------- */
      const tabs = [
        { num: '1', id: 'overview', label: '👑 Центр управління & Аудит' },
        { num: '2', id: 'permissions', label: '🛡️ Права адміна & Доступ (RBAC)' },
        { num: '3', id: 'console', label: '💻 Консоль & Режим розробника' },
        { num: '4', id: 'database', label: '🗄️ База localStorage & JSON' },
        { num: '5', id: 'settings', label: '⚙️ Налаштування системи & OOBE' },
        { num: '6', id: 'analytics', label: '📊 Системна статистика & ЦК F3' }
      ];

      rootWrap.appendChild(h('nav', { class: 'teacher-subtabs-bar ordered-nav-grid', role: 'tablist', 'aria-label': 'Розділи Кабінету Власника' },
        tabs.map((tb) => h('button', {
          type: 'button',
          role: 'tab',
          'aria-selected': uiState.subTab === tb.id ? 'true' : 'false',
          class: 'teacher-subtab-btn' + (uiState.subTab === tb.id ? ' active' : ''),
          onclick: () => { const ch = uiState.subTab !== tb.id; const ap = () => { uiState.subTab = tb.id; rerenderOwner(); }; if (ch && SP.Transition) SP.Transition.run(ap, 'tab'); else ap(); if (ch) ownerScrollTop(); }
        }, [
          h('span', { class: 'tab-order-idx', text: tb.num }),
          h('span', { text: tb.label })
        ]))
      ));

      const didTabSwitch = uiState.lastSubTab !== uiState.subTab;
      uiState.lastSubTab = uiState.subTab;
      const pane = h('div', { id: 'owner-active-workspace', class: didTabSwitch ? 'tab-pane-anim' : '' });

      /* ====================================================================
         ВКЛАДКА 1: ЦЕНТР УПРАВЛІННЯ, РЕЄСТР МОДУЛІВ ТА АУДИТ ПОДІЙ
         ==================================================================== */
      if (uiState.subTab === 'overview') {
        const modulesList = [
          { name: 'Ядро TaskManager', key: 'TaskManager', info: manager.tasks.length + ' завдань • Map O(1)', route: '#/' },
          { name: 'Кабінет Викладача F3', key: 'TeacherView', info: tStudents + ' студентів • 5 дисциплін', route: '#/teacher' },
          { name: 'Word 365 & Документи', key: 'WordProcessor', info: wordDocs.length + ' документів (.DOC/A4)', route: '#/docs' },
          { name: 'PowerPoint 365 Слайди', key: 'PresentationsStudio', info: decks.length + ' презентацій', route: '#/slides' },
          { name: 'Системна Консоль & Dev', key: 'DevConsole', info: uiPrefs.devMode ? 'Dev Mode ON' : 'Готова (F9)', action: () => { uiState.subTab = 'console'; rerenderOwner(); ownerScrollTop(); } },
          { name: 'Центр Статистики RS6', key: 'AnalyticsView', info: 'Графіки, Heatmap, Радар', route: '#/analytics' },
          { name: 'Студія Тем (20 тем)', key: 'ThemeEngine', info: '20 тем • Фото/Колір/Сяйво', route: '#/themes' },
          { name: 'Портфоліо & Журнал ECTS', key: 'PortfolioView', info: 'Резюме A4 та симулятор балів', route: '#/portfolio' }
        ];

        pane.appendChild(h('section', { class: 'panel' }, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:12px;' }, [
            h('h3', { style: 'margin:0;', text: '🧩 Моніторинг модулів екосистеми StudyPlanner RS6' }),
            badge('badge-DONE', modulesList.filter((m) => SP[m.key]).length + ' / ' + modulesList.length + ' модулів активні')
          ]),
          h('div', { class: 'owner-modules-grid' }, modulesList.map((m) => {
            const ok = Boolean(SP[m.key]);
            return h('div', { class: 'owner-module-card' }, [
              h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:6px;' }, [
                h('strong', { text: m.name }),
                badge(ok ? 'badge-DONE' : 'badge-overdue', ok ? 'ONLINE' : 'OFFLINE')
              ]),
              h('div', { style: 'font-size:0.8rem; color:var(--muted); margin:4px 0 8px;', text: m.info }),
              m.action
                ? h('button', { type: 'button', class: 'btn btn-small', text: 'Відкрити →', onclick: m.action })
                : h('a', { href: m.route, class: 'btn btn-small', text: 'Перейти ↗' })
            ]);
          }))
        ]));

        const logInp = h('input', { type: 'text', placeholder: 'Додати власний запис у журнал адміністратора...', style: 'flex:1; min-width:220px;' });
        const doAddAudit = () => {
          const val = logInp.value.trim();
          if (!val) return;
          storage.appendOwnerAudit(prof.fullName + ' (Root)', val, 'NOTE');
          logInp.value = '';
          toast('Запис зафіксовано в журналі аудиту 📝', false);
          rerenderOwner();
        };

        pane.appendChild(h('section', { class: 'panel', style: 'margin-top:14px;' }, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;' }, [
            h('h3', { style: 'margin:0;', text: '📜 Журнал дій Root-адміністратора (' + (ownerData.auditLog || []).length + ')' }),
            h('button', {
              type: 'button', class: 'btn btn-small', text: '🧹 Очистити журнал',
              onclick: () => { ownerData.auditLog = []; saveOwner('Журнал аудиту очищено'); rerenderOwner(); }
            })
          ]),
          h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;' }, [
            logInp,
            h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '➕ Записати подію', onclick: doAddAudit })
          ]),
          h('div', { class: 'owner-audit-list' }, (ownerData.auditLog || []).slice(0, 15).map((a) =>
            h('div', { class: 'owner-audit-row' }, [
              badge(a.level === 'ADMIN' ? 'badge-IN_PROGRESS' : 'badge-DONE', a.level || 'INFO'),
              h('strong', { style: 'font-size:0.82rem;', text: a.actor }),
              h('span', { style: 'flex:1; font-size:0.84rem;', text: a.action }),
              h('span', { style: 'font-size:0.74rem; color:var(--muted);', text: new Date(a.ts).toLocaleString('uk-UA') })
            ])
          ))
        ]));
      }

      /* ====================================================================
         ВКЛАДКА 2: ПРАВА АДМІНІСТРАТОРА, ПОЛІТИКИ ДОСТУПУ ТА СИСТЕМНИЙ БАНЕР
         ==================================================================== */
      else if (uiState.subTab === 'permissions') {
        const permDefs = [
          { key: 'teacherConsoleAccess', title: '👩‍🏫 Доступ Викладача до Системної Консолі', desc: 'Дозволяє викладачу відкривати інтерактивну консоль (>_), переглядати студентів, діагностику та логи в Кабінеті викладача.' },
          { key: 'teacherDevModeAccess', title: '⚡ Доступ Викладача до Режиму Розробника', desc: 'Дозволяє вмикати Developer HUD (FPS/DOM), інспектор CSS та інструменти налагодження.' },
          { key: 'studentDevModeAccess', title: '🎓 Доступ Студента до Режиму Розробника', desc: 'Відкриває гарячу клавішу F9 (Консоль і DevTools) у звичайному Кабінеті студента.' },
          { key: 'allowConsoleEval', title: '🧪 Дозвіл команди eval у консолі', desc: 'Дозволяє виконувати живі JavaScript-вирази в терміналі при увімкненому Dev Mode.' },
          { key: 'teacherOobeEnabled', title: '🎬 Чорний OOBE при вході в Кабінет Викладача', desc: 'Показувати анімований чистий чорний екран привітання з текстом під час першого входу в сесії.' },
          { key: 'ownerOobeEnabled', title: '🎬 Чорний OOBE при вході в Кабінет Власника', desc: 'Показувати анімований чорний OOBE Власника під час відкриття #/owner.' },
          { key: 'pythonSyncEnabled', title: '🐍 Локальна синхронізація Python REST API', desc: 'Вмикає інтеграцію із сервером studyplanner_rs6.py (порт 8712).' }
        ];

        pane.appendChild(h('section', { class: 'panel' }, [
          h('h3', { style: 'margin:0 0 10px;', text: '🛡️ Матриця прав доступу (RBAC) Власника платформи' }),
          h('div', { class: 'owner-perms-grid' }, permDefs.map((pd) => {
            const active = Boolean(perms[pd.key]);
            return h('label', { class: 'owner-perm-card' + (active ? ' is-on' : '') }, [
              h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px;' }, [
                h('strong', { text: pd.title }),
                h('input', {
                  type: 'checkbox',
                  checked: active,
                  onchange: () => {
                    perms[pd.key] = !perms[pd.key];
                    saveOwner('Оновлено право: ' + pd.title, (perms[pd.key] ? 'Дозволено: ' : 'Вимкнено: ') + pd.key);
                    rerenderOwner();
                  }
                })
              ]),
              h('span', { style: 'font-size:0.8rem; color:var(--muted); line-height:1.4;', text: pd.desc })
            ]);
          }))
        ]));

        const annInp = h('input', { type: 'text', value: sysCfg.announcementText || '', placeholder: 'Текст системного оголошення...', style: 'flex:1; min-width:240px;' });
        pane.appendChild(h('section', { class: 'panel', style: 'margin-top:14px;' }, [
          h('h3', { style: 'margin:0 0 8px;', text: '📢 Глобальне оголошення Власника по платформі' }),
          h('div', { style: 'display:flex; gap:10px; flex-wrap:wrap; align-items:center;' }, [
            h('label', { style: 'display:inline-flex; align-items:center; gap:6px; font-weight:750; cursor:pointer;' }, [
              h('input', {
                type: 'checkbox', checked: Boolean(sysCfg.announcementEnabled),
                onchange: () => {
                  sysCfg.announcementEnabled = !sysCfg.announcementEnabled;
                  saveOwner(sysCfg.announcementEnabled ? 'Системний банер увімкнено 📢' : 'Банер приховано', 'Перемкнено глобальне оголошення');
                  if (opts.onRouteRefresh) opts.onRouteRefresh();
                  rerenderOwner();
                }
              }),
              h('span', { text: 'Показувати банер вгорі екрана' })
            ]),
            annInp,
            h('button', {
              type: 'button', class: 'btn btn-small btn-primary', text: '💾 Зберегти текст',
              onclick: () => {
                sysCfg.announcementText = annInp.value.trim();
                saveOwner('Текст оголошення оновлено', 'Оновлено глобальне оголошення Власника');
                if (opts.onRouteRefresh) opts.onRouteRefresh();
                rerenderOwner();
              }
            })
          ])
        ]));
      }

      /* ====================================================================
         ВКЛАДКА 3: КОНСОЛЬ ТА РЕЖИМ РОЗРОБНИКА (SP.DevConsole)
         ==================================================================== */
      else if (uiState.subTab === 'console') {
        if (SP.DevConsole && SP.DevConsole.renderEmbedded) {
          SP.DevConsole.renderEmbedded(pane, { storage: storage, manager: manager, role: 'owner', refresh: rerenderOwner });
        }
      }

      /* ====================================================================
         ВКЛАДКА 4: ІНСПЕКТОР БАЗИ LOCALSTORAGE ТА JSON-РЕДАКТОР
         ==================================================================== */
      else if (uiState.subTab === 'database') {
        const spKeys = [];
        for (let i = 0; i < global.localStorage.length; i++) {
          const k = global.localStorage.key(i);
          if (k && k.indexOf('studyplanner.') === 0) {
            const raw = global.localStorage.getItem(k) || '';
            const kb = Math.round(((k.length + raw.length) * 2 / 1024) * 100) / 100;
            spKeys.push({ key: k, raw: raw, kb: kb });
          }
        }
        spKeys.sort((a, b) => b.kb - a.kb);

        const openKeyEditorModal = (item) => {
          const closeMod = () => { if (ov.parentNode) ov.parentNode.removeChild(ov); };
          let pretty = item.raw;
          try { pretty = JSON.stringify(JSON.parse(item.raw), null, 2); } catch (e) {}
          const ta = h('textarea', { class: 'owner-json-editor', value: pretty });
          ta.value = pretty;

          const ov = h('div', { class: 'teacher-modal-overlay', role: 'dialog', 'aria-label': 'Редактор ключа ' + item.key }, [
            h('div', { class: 'teacher-dossier-modal' }, [
              h('div', { style: 'display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;' }, [
                h('strong', { style: 'font-size:1rem;', text: '🗄️ Інспектор & JSON-Редактор: ' + item.key }),
                h('button', { type: 'button', class: 'smart-drawer-del', text: '✕', onclick: closeMod })
              ]),
              ta,
              h('div', { style: 'display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-top:10px;' }, [
                h('button', {
                  type: 'button', class: 'btn btn-small', text: '📥 Завантажити .JSON',
                  onclick: () => SP.DOM.downloadFile(ta.value, item.key + '.json', 'application/json')
                }),
                h('div', { style: 'display:flex; gap:8px;' }, [
                  h('button', {
                    type: 'button', class: 'btn btn-small btn-primary', text: '💾 Застосувати зміни',
                    onclick: () => {
                      const valStr = ta.value.trim();
                      if (valStr.charAt(0) === '{' || valStr.charAt(0) === '[') {
                        try { JSON.parse(valStr); } catch (err) { toast('Невалідний JSON: ' + err.message, true); return; }
                      }
                      global.localStorage.setItem(item.key, valStr);
                      saveOwner('Ключ ' + item.key + ' оновлено у базі!', 'Відредаговано ключ БД: ' + item.key);
                      closeMod();
                      rerenderOwner();
                    }
                  }),
                  h('button', { type: 'button', class: 'btn btn-small', text: 'Закрити', onclick: closeMod })
                ])
              ])
            ])
          ]);
          ov.addEventListener('click', (e) => { if (e.target === ov) closeMod(); });
          doc.body.appendChild(ov);
        };

        pane.appendChild(h('section', { class: 'panel' }, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:12px;' }, [
            h('h3', { style: 'margin:0;', text: '🗄️ База даних localStorage (' + spKeys.length + ' сегментів • ' + diag.usedKB + ' КБ)' }),
            h('button', {
              type: 'button', class: 'btn btn-small btn-primary', text: '📦 Повний експорт БД (.JSON)',
              onclick: () => {
                const snap = storage.exportFullSnapshot(manager.tasks.map((t) => t.toJSON()));
                SP.DOM.downloadFile(JSON.stringify(snap, null, 2), 'studyplanner-db-' + today + '.json', 'application/json');
                toast('Експортовано всю базу даних!', false);
              }
            })
          ]),
          h('div', { class: 'owner-db-list' }, spKeys.map((it) =>
            h('div', { class: 'owner-db-row' }, [
              h('div', { style: 'min-width:200px; flex:1;' }, [
                h('strong', { style: 'font-family:monospace; font-size:0.86rem;', text: it.key }),
                h('span', { style: 'display:block; font-size:0.75rem; color:var(--muted);', text: it.raw.slice(0, 88).replace(/\s+/g, ' ') + (it.raw.length > 88 ? '...' : '') })
              ]),
              badge('badge-IN_PROGRESS', it.kb + ' КБ'),
              h('div', { style: 'display:flex; gap:6px;' }, [
                h('button', { type: 'button', class: 'btn btn-small', text: '✏️ JSON / Перегляд', onclick: () => openKeyEditorModal(it) }),
                it.key !== 'studyplanner.ownerData' ? h('button', {
                  type: 'button', class: 'btn btn-small btn-danger', title: 'Очистити цей ключ', text: '🗑️',
                  onclick: () => {
                    if (!global.confirm('Очистити ключ «' + it.key + '»? При наступному відкритті модуля він відновиться стандартними даними.')) return;
                    global.localStorage.removeItem(it.key);
                    saveOwner('Ключ ' + it.key + ' очищено', 'Видалено ключ БД: ' + it.key);
                    rerenderOwner();
                  }
                }) : null
              ])
            ])
          ))
        ]));
      }

      /* ====================================================================
         ВКЛАДКА 5: НАЛАШТУВАННЯ ПРОФІЛЮ ВЛАСНИКА, OOBE ТА ТЕМИ
         ==================================================================== */
      else if (uiState.subTab === 'settings') {
        const nameInp = h('input', { type: 'text', value: prof.fullName });
        const roleInp = h('input', { type: 'text', value: prof.roleTitle });
        const groupInp = h('input', { type: 'text', value: prof.group || 'К-41' });
        const mottoInp = h('input', { type: 'text', value: prof.motto || '' });
        const pyUrlInp = h('input', { type: 'url', value: uiPrefs.pythonEndpoint || 'http://127.0.0.1:8712' });
        const oobeSel = h('select', {}, [
          ['smooth', '✨ Плавний кінематографічний (60+ FPS)'],
          ['turbo', '⚡ Швидкий Turbo']
        ].map((o) => h('option', { value: o[0], text: o[1], selected: (sysCfg.oobeSpeed || 'smooth') === o[0] })));

        pane.appendChild(h('section', { class: 'panel' }, [
          h('h3', { style: 'margin:0 0 12px;', text: '⚙️ Налаштування Кабінету Власника та OOBE' }),
          h('div', { class: 'portfolio-form-grid' }, [
            h('div', { class: 'field' }, [h('label', { text: 'Власник платформи (ПІБ)' }), nameInp]),
            h('div', { class: 'field' }, [h('label', { text: 'Статус та роль' }), roleInp]),
            h('div', { class: 'field' }, [h('label', { text: 'Група' }), groupInp]),
            h('div', { class: 'field' }, [h('label', { text: 'Швидкість чорного OOBE (Викладач / Власник)' }), oobeSel]),
            h('div', { class: 'field' }, [h('label', { text: 'Локальний Python API Endpoint' }), pyUrlInp]),
            h('div', { class: 'field' }, [h('label', { text: 'Слоган / опис профілю' }), mottoInp])
          ]),
          h('div', { style: 'display:flex; gap:10px; flex-wrap:wrap; margin-top:12px;' }, [
            h('button', {
              type: 'button', class: 'btn btn-primary', text: '💾 Зберегти налаштування Власника',
              onclick: () => {
                prof.fullName = nameInp.value.trim() || prof.fullName;
                prof.roleTitle = roleInp.value.trim() || prof.roleTitle;
                prof.group = groupInp.value.trim() || 'К-41';
                prof.motto = mottoInp.value.trim() || prof.motto;
                sysCfg.oobeSpeed = oobeSel.value;
                storage.setUiPrefs({ pythonEndpoint: pyUrlInp.value.trim() || 'http://127.0.0.1:8712' });
                saveOwner('Системні налаштування Власника збережено ✅', 'Оновлено системні параметри та швидкість OOBE');
                rerenderOwner();
              }
            }),
            h('button', {
              type: 'button', class: 'btn', text: '🎬 Майстер OOBE Власника',
              onclick: () => playOwnerBlackIntro(true, storage)
            }),
            h('button', {
              type: 'button', class: 'btn', text: '👩‍🏫 Майстер OOBE Викладача',
              onclick: () => { if (SP.TeacherView && SP.TeacherView.playTeacherDarkIntro) SP.TeacherView.playTeacherDarkIntro(true, storage); }
            }),
            h('button', {
              type: 'button', class: 'btn', text: '🐍 Пінг Python REST (:8712)',
              onclick: () => {
                const url = (pyUrlInp.value.trim() || 'http://127.0.0.1:8712').replace(/\/+$/, '') + '/api/health';
                if (!global.fetch) { toast('Fetch API недоступний', true); return; }
                global.fetch(url).then((r) => r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))
                  .then(() => { uiState.pyCheckStatus = '🟢 Online'; toast('Python REST API відповідає успішно! 🐍', false); rerenderOwner(); })
                  .catch(() => { uiState.pyCheckStatus = '⚪ Локальний автономний режим (file://)'; toast('Працює у 100% автономному режимі file:// (Python-сервер не запущено)', false); rerenderOwner(); });
              }
            })
          ]),
          h('div', { style: 'margin-top:8px; font-size:0.82rem; color:var(--muted);', text: 'Статус Python API: ' + uiState.pyCheckStatus })
        ]));

        if (SP.ThemeEngine && SP.ThemeEngine.buildThemesShowcase) {
          pane.appendChild(h('div', { style: 'margin-top:14px;' }, [SP.ThemeEngine.buildThemesShowcase(true)]));
        }
      }

      /* ====================================================================
         ВКЛАДКА 6: ЗВЕДЕНА СИСТЕМНА СТАТИСТИКА ТА АНАЛІТИКА ЦК F3
         ==================================================================== */
      else if (uiState.subTab === 'analytics') {
        const discs = (SP.TeacherView && SP.TeacherView.DISCIPLINES) ? SP.TeacherView.DISCIPLINES : [];
        const discCards = discs.map((d) => {
          const cp = (tData && tData.coursesProgress && tData.coursesProgress[d.id]) || { readHours: 0, plannedHours: d.plannedHours };
          const pct = Math.round(((cp.readHours || 0) / Math.max(1, cp.plannedHours || d.plannedHours)) * 100);
          let sum = 0; let cnt = 0;
          if (tData && Array.isArray(tData.students)) {
            tData.students.forEach((st) => {
              if (st.grades && st.grades[d.id] && Number(st.grades[d.id].final) > 0) {
                sum += Number(st.grades[d.id].final);
                cnt++;
              }
            });
          }
          const avg = cnt > 0 ? (sum / cnt).toFixed(1) : '0.0';
          return h('div', { class: 'owner-stat-disc-card' }, [
            h('div', { style: 'display:flex; justify-content:space-between; align-items:center;' }, [
              h('strong', { text: d.icon + ' ' + d.title }),
              badge('badge-DONE', 'Сер. бал: ' + avg)
            ]),
            h('div', { style: 'font-size:0.78rem; color:var(--muted); margin:4px 0;', text: 'Вичитано ' + (cp.readHours || 0) + ' / ' + (cp.plannedHours || d.plannedHours) + ' год (' + pct + '%)' }),
            h('div', { class: 'progress-track', style: 'height:8px;' }, [
              h('div', { class: 'progress-fill', style: 'width:' + Math.min(100, pct) + '%;' })
            ])
          ]);
        });

        pane.appendChild(h('section', { class: 'panel' }, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:12px;' }, [
            h('h3', { style: 'margin:0;', text: '📊 Зведена аналітика платформи та успішності ЦК F3' }),
            h('div', { style: 'display:flex; gap:8px;' }, [
              h('a', { href: '#/analytics', class: 'btn btn-small btn-primary', text: '📈 Повний Центр Статистики →' }),
              h('button', { type: 'button', class: 'btn btn-small', text: '📘 Аудит-звіт у Word', onclick: generateOwnerWordReport })
            ])
          ]),
          h('div', { class: 'owner-modules-grid' }, discCards)
        ]));
        if (SP.TeacherLms && tData) {
          pane.appendChild(h('h3', { style: 'margin:18px 0 10px;', text: '📈 Графіки успішності та виконання завдань (ЦК F3)' }));
          pane.appendChild(SP.TeacherLms.buildStatsTab(storage, tData, { course: discs[0] }));
        }
      }

      /* ---------- v7.2.9: Святковий режим платформи (керування власника) ---------- */
      if (uiState.subTab === 'overview' && SP.Winter && SP.Prefs) {
        const P = SP.Prefs;
        const sw = (label, on, fn) => h('button', { type: 'button', class: 'btn btn-small' + (on ? ' btn-primary' : ''), text: (on ? '✅ ' : '⬜ ') + label, onclick: fn });
        const rr = () => { SP.Winter.sync(); if (opts && opts.onRouteRefresh) opts.onRouteRefresh(); };
        const seasonPanel = SP.Winter.countdownWidget({
          title: 'Святковий режим платформи 🎄',
          sub: (P.winterOn() ? 'Увімкнено' : 'Вимкнено') + ' • ' + SP.Winter.status().countdown + ' • сніг: ' + ({ light: 'легкий', medium: 'помірний', blizzard: 'хуртовина' }[P.get('winter.intensity')] || ''),
          actions: [
            sw('Зимовий режим', P.winterOn(), () => { SP.Winter.toggle(); rr(); }),
            sw('Хуртовина', P.get('winter.intensity') === 'blizzard', () => { P.set('winter.intensity', P.get('winter.intensity') === 'blizzard' ? 'medium' : 'blizzard'); rr(); }),
            h('button', { type: 'button', class: 'btn btn-small', text: '⚙️ Усі налаштування', onclick: () => SP.Settings && SP.Settings.open('winter') })
          ]
        });
        pane.insertBefore(seasonPanel, pane.firstChild);
        if (!P.winterOn()) pane.insertBefore(h('div', { class: 'panel', style: 'margin-bottom:12px;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;' }, [h('span', { text: '❄️ Зимовий режим вимкнено. Увімкніть сніг і святкову листівку для всіх кабінетів.' }), h('button', { type: 'button', class: 'btn btn-small btn-primary', text: 'Увімкнути', onclick: () => { SP.Winter.toggle(true); rr(); } })]), pane.firstChild);
      }

      /* ---------- v7.3.8: Аудит і здоров’я даних ---------- */
      if (uiState.subTab === 'overview' && SP.DataAudit && SP.TeacherView) {
        try { pane.insertBefore(SP.DataAudit.buildPanel(storage, { onRefresh: () => rerenderOwner() }), pane.firstChild); } catch (e) { if (SP.DevConsole && SP.DevConsole.log) SP.DevConsole.log('err', 'DataAudit: ' + e.message); }
      }

      /* ---------- Адмін-центр v7.4.2 RS8: стан системи, сховище, графіки (для вкладки «Центр управління») ---------- */
      if (uiState.subTab === 'overview' && SP.TeacherLms) {
        const keys = [];
        let totalBytes = 0;
        for (let i = 0; i < global.localStorage.length; i++) {
          const k = global.localStorage.key(i);
          if (!k) continue;
          const bytes = (k.length + (global.localStorage.getItem(k) || '').length) * 2;
          totalBytes += bytes;
          if (k.indexOf('studyplanner.') === 0) keys.push({ k: k.replace('studyplanner.', ''), b: bytes });
        }
        keys.sort((a, b) => b.b - a.b);
        const quotaPct = Math.min(100, Math.round(totalBytes / (5 * 1024 * 1024) * 100));
        const lmsDb = SP.TeacherLms.load();
        const pending = lmsDb.submissions.filter((x) => x.status === 'submitted').length;
        const errCount = (SP.DevConsole && SP.DevConsole.getRuntimeLogs) ? SP.DevConsole.getRuntimeLogs().filter((l) => /ERR/.test(l.level)).length : 0;
        const ch = SP.TeacherLms.charts;
        const health = [
          ['💾', quotaPct + '%', 'Сховище браузера', Math.round(totalBytes / 1024) + ' КБ з ~5 МБ', quotaPct > 80 ? '#dc2626' : quotaPct > 55 ? '#f59e0b' : '#16a34a'],
          ['🧩', String(['TaskManager', 'TeacherView', 'OwnerView', 'DevConsole', 'WordProcessor', 'PresentationsStudio', 'TeacherLms', 'PptxExport', 'OfficeIcons', 'ThemeEngine'].filter((m) => SP[m]).length) + '/10', 'Модулів активно', 'ядро та застосунки', '#2563eb'],
          ['📚', String(lmsDb.items.length), 'Призначень студентам', 'на перевірці: ' + pending, '#7c3aed'],
          ['🐞', String(errCount), 'Помилок JS у сесії', errCount ? 'консоль: logs err' : 'усе стабільно', errCount ? '#dc2626' : '#16a34a'],
          ['⚡', (doc.documentElement.getAttribute('data-perf') || 'smooth'), 'Режим продуктивності', uiPrefs.devMode ? 'Dev Mode ON' : 'Dev Mode OFF', '#0d9488']
        ];
        const adminPanel = h('section', { class: 'panel', style: 'margin-bottom:16px;' }, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:12px;' }, [
            h('h3', { style: 'margin:0;', text: '🛡️ Адмін-центр: стан системи' }),
            h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, [
              h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '💾 Резервна копія', onclick: () => { if (SP.DevConsole && SP.DevConsole.run) SP.DevConsole.run('backup', 'owner'); } }),
              h('button', { type: 'button', class: 'btn btn-small', text: '💻 Консоль', onclick: () => { uiState.subTab = 'console'; rerenderOwner(); ownerScrollTop(); } }),
              h('button', { type: 'button', class: 'btn btn-small', text: uiPrefs.devMode ? '🧪 Dev Mode: ON' : '🧪 Dev Mode: OFF', onclick: () => { if (SP.DevConsole && SP.DevConsole.run) SP.DevConsole.run(uiPrefs.devMode ? 'dev off' : 'dev on', 'owner'); rerenderOwner(); } })
            ])
          ]),
          h('div', { class: 'lms-kpis' }, health.map((x) => h('div', { class: 'lms-kpi', style: '--kpi:' + x[4] }, [h('span', { class: 'lms-kpi-ico', text: x[0] }), h('div', {}, [h('strong', { text: x[1] }), h('span', { text: x[2] }), h('small', { text: x[3] })])]))),
          h('div', { class: 'lms-chart-grid' }, [
            h('div', { class: 'panel lms-chart-card' }, [h('h3', { text: 'Використання сховища за ключами (КБ)' }), ch.bar(keys.slice(0, 8).map((x, i) => ({ l: x.k.slice(0, 9), v: Math.round(x.b / 1024), color: ['#2563eb', '#7c3aed', '#db2777', '#d97706', '#059669', '#0ea5e9', '#64748b', '#f43f5e'][i] })), { label: 'Сховище' })]),
            h('div', { class: 'panel lms-chart-card' }, [h('h3', { text: 'Стан здач студентів' }), h('div', { class: 'lms-donut-wrap' }, [
              ch.donut([
                { l: 'На перевірці', v: pending, color: '#f59e0b' },
                { l: 'Оцінено', v: lmsDb.submissions.filter((x) => x.status === 'graded').length, color: '#16a34a' },
                { l: 'Повернуто', v: lmsDb.submissions.filter((x) => x.status === 'returned').length, color: '#dc2626' },
                { l: 'Лекції', v: lmsDb.submissions.filter((x) => x.status === 'read').length, color: '#0ea5e9' }
              ].filter((x) => x.v), String(lmsDb.submissions.length), 'здач'),
              h('div', { class: 'lms-legend' }, [['#f59e0b', 'На перевірці'], ['#16a34a', 'Оцінено'], ['#dc2626', 'Повернуто'], ['#0ea5e9', 'Лекції']].map((x) => h('span', {}, [h('i', { style: 'background:' + x[0] }), x[1]])))
            ])])
          ])
        ]);
        pane.insertBefore(adminPanel, pane.firstChild);
      }

      rootWrap.appendChild(pane);
      ownerHost.appendChild(rootWrap);

      if (hasExisting) {
        global.scrollTo(0, savedScrollY);
        global.requestAnimationFrame(() => {
          ownerHost.style.minHeight = '';
          global.scrollTo(0, savedScrollY);
        });
      } else {
        ownerHost.style.minHeight = '';
      }
    }

    rerenderOwner();
  }

  SP.OwnerView = {
    render: render,
    playOwnerBlackIntro: playOwnerBlackIntro,
    resetSessionIntroOnLeave: resetSessionIntroOnLeave
  };
})(window);
