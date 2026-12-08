/**
 * modules/interactivePanels.js — [UI Subsystem] Інтерактивні панелі головної сторінки, студентський хаб завдань ЦК F3, Бічний Центр керування RS6, Zen-екран фокусу та Python REST-міст.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41, CEO @MaxNT_Official).
 * Складові:
 * - Мультивкладковий Smart-Хаб на головній: [⏱️ Pomodoro & Аудіо] | [🧭 Матриця Ейзенхауера 2x2] | [🔥 Трекер звичок дня] | [🚀 Шаблони & Python Радник].
 * - Слайдер-панель швидкого доступу «🎛️ Центр керування RS6» (доступна з будь-якої сторінки або клавішею D).
 * - Повноекранний режим концентрації «🧘 Zen Focus Mode» (клавіша Z).
 * - Двосторонній міст синхронізації з локальним сервером Python 3 (`studyplanner_rs6.py` на порту 8712) із повною автономною роботою у `file://`.
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;

  let deps = null;
  const pyState = {
    connected: false,
    lastCheck: '',
    serverInfo: null
  };

  function getPyBaseUrl() {
    if (global.location && /^https?:$/i.test(global.location.protocol) && global.location.port === '8712') {
      return global.location.origin;
    }
    const prefs = deps && deps.storage ? deps.storage.getUiPrefs() : {};
    return prefs.pythonEndpoint || 'http://127.0.0.1:8712';
  }

  /** Перевірка зв'язку з локальним сервером Python RS6 (викликається автоматично лише на http://:8712 або вручну кнопкою) */
  async function checkPythonServer(silent) {
    const url = getPyBaseUrl() + '/api/health';
    try {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? global.setTimeout(() => ctrl.abort(), 1600) : null;
      const resp = await global.fetch(url, ctrl ? { signal: ctrl.signal } : {});
      if (timer) global.clearTimeout(timer);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const info = await resp.json();
      pyState.connected = true;
      pyState.serverInfo = info;
      pyState.lastCheck = new Date().toLocaleTimeString('uk-UA');
      updateNavPyBadge();
      if (!silent) SP.DOM.toast('🐍 Python RS6 Server підключено! Версія Python: ' + (info.python || '3.x'), false);
      return { ok: true, info: info };
    } catch (e) {
      pyState.connected = false;
      pyState.serverInfo = null;
      updateNavPyBadge();
      if (!silent) {
        SP.DOM.toast('Локальний режим браузера активний. Щоб увімкнути Python API, запустіть: python studyplanner_rs6.py', false);
      }
      return { ok: false };
    }
  }

  async function syncToPythonServer() {
    if (!deps || !deps.storage || !deps.manager) return;
    const snapshot = deps.storage.exportFullSnapshot(deps.manager.tasks.map((t) => t.toJSON()));
    try {
      const resp = await global.fetch(getPyBaseUrl() + '/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(snapshot)
      });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      pyState.connected = true;
      updateNavPyBadge();
      SP.DOM.fireConfetti(1200);
      SP.DOM.toast('🐍 Знімок екосистеми синхронізовано з Python DB (' + (data.savedTasks || snapshot.tasks.length) + ' завд.)!', false);
      renderDrawerContents();
    } catch (e) {
      SP.DOM.toast('Python-сервер не запущено (запустіть python studyplanner_rs6.py або скористайтеся локальним JSON-бекапом)', true);
    }
  }

  async function pullFromPythonServer() {
    if (!deps || !deps.manager) return;
    try {
      const resp = await global.fetch(getPyBaseUrl() + '/api/sync');
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const bundle = await resp.json();
      if (!bundle || !Array.isArray(bundle.tasks)) {
        SP.DOM.toast('У Python-базі ще немає збереженого знімка — спочатку натисніть «Зберегти на диск»', true);
        return;
      }
      const res = deps.manager.importJSON(JSON.stringify(bundle));
      if (res.ok) {
        SP.DOM.fireConfetti(1500);
        SP.DOM.toast('🐍 Дані завантажено з Python-сервера (' + res.count + ' завд.)!', false);
        if (deps.onWorkspaceMutate) deps.onWorkspaceMutate();
        renderDrawerContents();
      }
    } catch (e) {
      SP.DOM.toast('Не вдалося підключитися до http://127.0.0.1:8712 — перевірте запуск python studyplanner_rs6.py', true);
    }
  }

  function updateNavPyBadge() {
    const pill = doc.getElementById('context-py-status');
    if (!pill) return;
    if (pyState.connected) {
      pill.textContent = '🟢 Python RS6 Live';
      pill.className = 'context-status-pill is-online';
    } else {
      pill.textContent = '⚡ Автономний режим O(1)';
      pill.className = 'context-status-pill';
    }
  }

  /* ==========================================================================
     1. Інтерактивний Smart-Хаб Головної Сторінки (4 вкладки)
     ========================================================================== */
  function buildHomeSmartPanel() {
    const h = SP.DOM.h;
    const badge = SP.DOM.badge;
    const toast = SP.DOM.toast;
    const storage = deps.storage;
    const manager = deps.manager;
    const today = SP.todayISO();

    const uiPrefs = storage.getUiPrefs();
    const activeTab = ['pomo', 'faculty', 'studio', 'eisenhower', 'habits', 'advisor'].indexOf(uiPrefs.homeHubTab) !== -1
      ? uiPrefs.homeHubTab
      : 'pomo';

    const matrix = manager.getEisenhowerMatrix(today);
    const habitStats = storage.getHabitStats(today);
    const pubFeed = SP.TeacherView && SP.TeacherView.getPublicFeed ? SP.TeacherView.getPublicFeed(storage) : { pinnedMaterials: [], events: [] };

    const tabs = [
      { id: 'pomo', label: '⏱️ Pomodoro & Біо-Аудіо' },
      { id: 'faculty', label: '🎓 Тести, Олімпіади & Практика ЦК F3 (' + (pubFeed.pinnedMaterials.length + pubFeed.events.length) + ')' },
      { id: 'studio', label: '🎨 Paint, Дошка & Документи' },
      { id: 'eisenhower', label: '🧭 Матриця Ейзенхауера (' + (matrix.q1.length + matrix.q2.length + matrix.q3.length + matrix.q4.length) + ')' },
      { id: 'habits', label: '🔥 Звички дня (' + habitStats.todayDone + '/' + habitStats.totalHabits + ')' },
      { id: 'advisor', label: '🚀 Шаблони & Підтримка' }
    ];

    const host = h('section', { id: 'home-smart-hub', class: 'smart-hub-shell', 'aria-label': 'Інтерактивна панель інструментів продуктивності RS6' });

    const tabBar = h('div', { class: 'smart-hub-tabs', role: 'tablist' }, tabs.map((tb) =>
      h('button', {
        type: 'button',
        role: 'tab',
        class: 'smart-hub-tab' + (activeTab === tb.id ? ' active' : ''),
        'aria-selected': activeTab === tb.id ? 'true' : 'false',
        text: tb.label,
        onclick: () => {
          storage.setUiPrefs({ homeHubTab: tb.id });
          const current = doc.getElementById('home-smart-hub');
          if (current && current.parentNode) {
            current.parentNode.replaceChild(buildHomeSmartPanel(), current);
          }
        }
      })
    ));
    host.appendChild(tabBar);

    const body = h('div', { class: 'smart-hub-body' });

    if (activeTab === 'pomo') {
      const w = SP.FocusHub.buildWidget();
      w.style.marginBottom = '0';
      w.style.border = 'none';
      w.style.boxShadow = 'none';
      body.appendChild(w);
    } else if (activeTab === 'faculty') {
      // Студентський інтерактивний хаб: актуальні тести/КР від Наталії Солонинко, запрошення на олімпіади та калькулятор цільового бала
      const curScoreInp = h('input', { type: 'number', min: '0', max: '100', value: '86', style: 'width:76px; min-height:32px;' });
      const targetInp = h('input', { type: 'number', min: '60', max: '100', value: '90', style: 'width:76px; min-height:32px;' });
      const calcOut = h('span', { style: 'font-size:0.82rem; font-weight:800; color:var(--primary);', text: 'Потрібно ≥ 94 б. на підсумковому тесті для 90 (A)!' });
      const recalcTarget = () => {
        const cur = Number(curScoreInp.value) || 0;
        const trg = Number(targetInp.value) || 90;
        const needed = Math.round((trg - cur * 0.6) / 0.4);
        calcOut.textContent = needed <= 100
          ? ('Для підсумку ' + trg + ' б. потрібно набрати ≥ ' + Math.max(0, needed) + ' б. на контрольному тесті!')
          : 'Для цієї цілі варто взяти додаткове бонусне завдання (+бали за олімпіаду/конференцію)!';
      };
      curScoreInp.addEventListener('input', recalcTarget);
      targetInp.addEventListener('input', recalcTarget);

      body.appendChild(h('div', { class: 'advisor-split-grid' }, [
        h('div', {}, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; gap:8px; flex-wrap:wrap;' }, [
            h('strong', { style: 'font-size:0.95rem;', text: '📝 Призначені тестування, контрольні та завдання ЦК F3:' }),
            h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; align-items:center;' }, [
              h('a', {
                href: 'mailto:solonynkonm_v@sclnau.com.ua',
                class: 'contact-social-btn gmail-btn',
                title: 'Написати викладачу Солонинко Наталії Миколаївні на пошту'
              }, [
                h('img', { src: 'img/icons/icon-gmail.svg', alt: 'Gmail', width: '16', height: '16' }),
                h('span', { text: 'solonynkonm_v@sclnau.com.ua' })
              ]),
              h('a', { href: '#/teacher', class: 'btn btn-small', text: '👩‍🏫 Кабінет викладача →' })
            ])
          ]),
          h('div', { style: 'display:flex; flex-direction:column; gap:8px;' }, pubFeed.pinnedMaterials.map((m) =>
            h('div', { class: 'advisor-rec-row' }, [
              h('div', { style: 'flex:1; min-width:0;' }, [
                h('div', { style: 'display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:2px;' }, [
                  badge('badge-IN_PROGRESS', m.type),
                  h('span', { style: 'font-size:0.74rem; color:var(--muted); font-weight:700;', text: '📅 До ' + SP.Validator.formatDate(m.dueDate) + ' • ⏱️ ' + (m.durationMin || 45) + ' хв' })
                ]),
                h('strong', { style: 'font-size:0.86rem; display:block;', text: m.title })
              ]),
              h('button', {
                type: 'button',
                class: 'btn btn-small btn-primary',
                text: '➕ У мій план',
                onclick: () => {
                  const res = manager.createTask({
                    title: '[' + m.type + '] ' + m.title,
                    subject: 'Комп’ютерні науки (F3)',
                    dueDate: m.dueDate,
                    priority: 'HIGH',
                    status: 'PLANNED',
                    estimatedMinutes: m.durationMin || 45,
                    pinned: true,
                    description: m.description || ''
                  });
                  if (res.ok) {
                    SP.DOM.fireConfetti(1200);
                    deps.applyChange(res, 'Завдання додано до вашого плану навчання! 🎓');
                  }
                }
              })
            ])
          ))
        ]),
        h('div', { style: 'display:flex; flex-direction:column; gap:10px;' }, [
          h('div', {}, [
            h('strong', { style: 'display:block; font-size:0.95rem; margin-bottom:8px;', text: '🏆 Актуальні запрошення на олімпіади та наукові конференції:' }),
            h('div', { style: 'display:flex; flex-direction:column; gap:7px;' }, pubFeed.events.map((ev) =>
              h('div', { class: 'advisor-rec-row', style: 'border-left:3px solid var(--ok);' }, [
                h('div', { style: 'flex:1;' }, [
                  h('strong', { style: 'font-size:0.85rem; display:block;', text: '🏆 ' + ev.title }),
                  h('span', { style: 'font-size:0.75rem; color:var(--muted);', text: ev.category + ' • 📅 ' + SP.Validator.formatDate(ev.date) + ' о ' + ev.time + ' • 📍 ' + ev.location })
                ]),
                ev.link ? h('button', {
                  type: 'button',
                  class: 'btn btn-small',
                  text: 'Приєднатися ↗',
                  onclick: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openExternalSafe(ev.link); }
                }) : null
              ])
            ))
          ]),
          h('div', { style: 'padding:10px 12px; border-radius:10px; background:var(--surface-card); border:1px solid var(--border);' }, [
            h('strong', { style: 'display:block; font-size:0.84rem; margin-bottom:6px;', text: '🧮 Калькулятор цільового бала студента (Поточний 60% + Тест 40%):' }),
            h('div', { style: 'display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;' }, [
              h('span', { style: 'font-size:0.78rem;', text: 'Поточний бал:' }),
              curScoreInp,
              h('span', { style: 'font-size:0.78rem;', text: 'Бажаний підсумок:' }),
              targetInp
            ]),
            calcOut
          ])
        ])
      ]));
    } else if (activeTab === 'studio') {
      if (SP.TeacherStudio && SP.TeacherStudio.buildCreativeStudioTab) {
        body.appendChild(SP.TeacherStudio.buildCreativeStudioTab(storage, {
          role: 'student',
          onRefresh: () => {
            if (deps.onWorkspaceMutate) deps.onWorkspaceMutate();
          }
        }));
      }
    } else if (activeTab === 'eisenhower') {
      const quadrants = [
        { key: 'q1', title: '🔥 I. Терміново та Важливо (Зробити негайно)', cls: 'q-urgent-imp', items: matrix.q1, empty: 'Критичних палаючих дедлайнів немає!' },
        { key: 'q2', title: '🎯 II. Стратегічний фокус (Запланувати глибоку роботу)', cls: 'q-imp', items: matrix.q2, empty: 'Додайте пріоритетні курсові або проєкти' },
        { key: 'q3', title: '⚡ III. Близький дедлайн (Виконати швидко)', cls: 'q-urgent', items: matrix.q3, empty: 'Немає дрібних термінових завдань' },
        { key: 'q4', title: '🌱 IV. Плановий резерв (Спокійний темп)', cls: 'q-backlog', items: matrix.q4, empty: 'Резерв чистий' }
      ];

      body.appendChild(h('div', { class: 'eisenhower-grid' }, quadrants.map((q) =>
        h('div', { class: 'eisenhower-quad ' + q.cls }, [
          h('div', { class: 'eisenhower-quad-head' }, [
            h('strong', { text: q.title }),
            badge('badge-PLANNED', String(q.items.length))
          ]),
          q.items.length === 0
            ? h('p', { style: 'margin:8px 0 0; font-size:0.81rem; color:var(--muted);', text: q.empty })
            : h('div', { class: 'eisenhower-list' }, q.items.slice(0, 4).map((t) =>
                h('div', { class: 'eisenhower-item' }, [
                  h('div', { style: 'min-width:0; flex:1;' }, [
                    h('a', { href: '#/task/' + t.id, class: 'eisenhower-link', text: (t.pinned ? '📌 ' : '') + t.title }),
                    h('span', { style: 'display:block; font-size:0.74rem; color:var(--muted);', text: t.subject + ' • ' + SP.Validator.formatDate(t.dueDate) + ' • ' + (t.estimatedMinutes || 45) + ' хв' })
                  ]),
                  h('div', { style: 'display:flex; gap:4px;' }, [
                    h('button', {
                      type: 'button',
                      class: 'table-icon-action',
                      title: 'У фокус Pomodoro',
                      text: '🎯',
                      onclick: () => {
                        storage.setUiPrefs({ homeHubTab: 'pomo' });
                        if (deps.onWorkspaceMutate) deps.onWorkspaceMutate();
                        SP.FocusHub.setFocusTask(t);
                      }
                    }),
                    h('button', {
                      type: 'button',
                      class: 'table-icon-action',
                      title: 'Позначити виконаним (+50 XP)',
                      text: '✓',
                      onclick: () => {
                        const res = manager.changeStatus(t.id, 'DONE');
                        if (res.ok) SP.DOM.fireConfetti(1500);
                        deps.applyChange(res, 'Завдання закрито з Матриці Ейзенхауера! 🎉');
                      }
                    })
                  ])
                ])
              ))
        ])
      )));
    } else if (activeTab === 'habits') {
      const hState = storage.getHabitsState();
      const doneTodayIds = new Set(hState.history[today] || []);
      const newHabitInp = h('input', { type: 'text', placeholder: 'Додати власну щоденну звичку (напр. 30 хв англійської)...', style: 'flex:1; min-width:200px;' });

      const addNewHabit = () => {
        const txt = newHabitInp.value.trim();
        if (!txt) return;
        hState.items.push({
          id: SP.newId('hb-'),
          icon: '✨',
          title: txt.slice(0, 90),
          xp: 15
        });
        storage.setHabitsState(hState);
        toast('Нову щоденну звичку додано!', false);
        if (deps.onWorkspaceMutate) deps.onWorkspaceMutate();
      };
      newHabitInp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); addNewHabit(); }
      });

      body.appendChild(h('div', { style: 'display:flex; flex-direction:column; gap:12px;' }, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;' }, [
          h('div', {}, [
            h('strong', { style: 'font-size:0.96rem;', text: '🔥 Щоденний ритуал продуктивності студента' }),
            h('span', { style: 'display:block; font-size:0.8rem; color:var(--muted);', text: 'Відмічайте корисні звички щодня — підтримуйте безперервну серію днів і здобувайте додаткові XP!' })
          ]),
          badge('badge-DONE', '🔥 Серія активності: ' + habitStats.streak + ' дн.')
        ]),
        h('div', { class: 'habits-checklist-grid' }, hState.items.map((item) => {
          const checked = doneTodayIds.has(item.id);
          return h('div', {
            class: 'habit-chip-card' + (checked ? ' is-done' : ''),
            onclick: (ev) => {
              if (ev.target.closest('button')) return;
              const res = storage.toggleHabit(item.id, today);
              const updatedStats = storage.getHabitStats(today);
              if (res.completed && updatedStats.todayDone === updatedStats.totalHabits) {
                SP.DOM.fireConfetti(2000);
                toast('🏆 Усі звички на сьогодні виконано! Блискуча дисципліна!', false);
              }
              if (deps.onWorkspaceMutate) deps.onWorkspaceMutate();
            }
          }, [
            h('span', { class: 'habit-check-box', text: checked ? '✓' : '' }),
            h('span', { style: 'font-size:1.15rem;', text: item.icon || '✨' }),
            h('span', { class: 'habit-title-txt', text: item.title }),
            badge(checked ? 'badge-DONE' : 'badge-PLANNED', '+' + (item.xp || 10) + ' XP'),
            hState.items.length > 1 ? h('button', {
              type: 'button',
              class: 'smart-drawer-del',
              title: 'Видалити звичку',
              text: '✕',
              onclick: () => {
                hState.items = hState.items.filter((x) => x.id !== item.id);
                storage.setHabitsState(hState);
                if (deps.onWorkspaceMutate) deps.onWorkspaceMutate();
              }
            }) : null
          ]);
        })),
        h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap;' }, [
          newHabitInp,
          h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '➕ Додати звичку', onclick: addNewHabit })
        ])
      ]));
    } else {
      // Вкладка 'advisor': Швидкі шаблони 1-клік + Алгоритмічний Радник пріоритетів
      const courses = SP.GradebookView ? SP.GradebookView.getCourses(storage) : [];
      const recs = manager.getSmartRecommendations(today, courses);
      const templates = SP.TaskManager.TEMPLATES || [];

      body.appendChild(h('div', { class: 'advisor-split-grid' }, [
        h('div', {}, [
          h('strong', { style: 'display:block; font-size:0.95rem; margin-bottom:8px;', text: '🚀 Конструктор завдань у 1 клік (готові академічні шаблони з етапами):' }),
          h('div', { class: 'templates-cards-grid' }, templates.map((tpl) =>
            h('button', {
              type: 'button',
              class: 'template-launch-card',
              onclick: () => {
                const res = manager.createFromTemplate(tpl.id);
                if (res.ok) {
                  SP.DOM.fireConfetti(1400);
                  deps.applyChange(res, 'Створено проєкт за шаблоном «' + tpl.label + '» (' + tpl.steps.length + ' етапів)! 🚀');
                }
              }
            }, [
              h('span', { style: 'font-size:1.4rem;', text: tpl.icon }),
              h('div', { style: 'text-align:left;' }, [
                h('strong', { style: 'display:block; font-size:0.84rem; color:var(--text);', text: tpl.label }),
                h('span', { style: 'font-size:0.74rem; color:var(--muted);', text: tpl.steps.length + ' етапів • ' + tpl.estimatedMinutes + ' хв • +' + tpl.daysOffset + ' дн.' })
              ])
            ])
          ))
        ]),
        h('div', {}, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:8px;' }, [
            h('strong', { style: 'font-size:0.95rem;', text: '🧠 Радник фокусу (Shortest-Slack + Вага ECTS):' }),
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              text: '🛟 Підтримка',
              onclick: () => { if (SP.WorkspaceDock && SP.WorkspaceDock.openSupportModal) SP.WorkspaceDock.openSupportModal(); }
            }),
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              text: '🐍 Python Sync',
              onclick: () => openQuickDrawer()
            })
          ]),
          recs.length === 0
            ? h('p', { style: 'color:var(--muted); font-size:0.84rem; margin:0;', text: 'Усі завдання виконано! Оберіть шаблон ліворуч для нового старту.' })
            : h('div', { style: 'display:flex; flex-direction:column; gap:7px;' }, recs.slice(0, 3).map((r, idx) =>
                h('div', { class: 'advisor-rec-row' }, [
                  h('span', { class: 'advisor-rank-num', text: String(idx + 1) }),
                  h('div', { style: 'flex:1; min-width:0;' }, [
                    h('a', { href: '#/task/' + r.task.id, style: 'font-weight:750; font-size:0.85rem; color:var(--text); text-decoration:none; display:block;', text: r.task.title }),
                    h('span', { style: 'font-size:0.74rem; color:var(--muted);', text: r.reason + ' • Індекс: ' + r.score })
                  ]),
                  h('button', {
                    type: 'button',
                    class: 'btn btn-small btn-primary',
                    text: '🎯 Фокус',
                    onclick: () => {
                      storage.setUiPrefs({ homeHubTab: 'pomo' });
                      if (deps.onWorkspaceMutate) deps.onWorkspaceMutate();
                      SP.FocusHub.setFocusTask(r.task);
                    }
                  })
                ])
              ))
        ])
      ]));
    }

    host.appendChild(body);
    return host;
  }

  /* ==========================================================================
     2. Глобальна Бічна Панель «🎛️ Центр керування RS6» (#rs6-quick-drawer)
     ========================================================================== */
  function openQuickDrawer() {
    const dlg = doc.getElementById('rs6-quick-drawer');
    if (!dlg) return;
    renderDrawerContents();
    if (!dlg.open) dlg.showModal();
  }

  function closeQuickDrawer() {
    const dlg = doc.getElementById('rs6-quick-drawer');
    if (dlg && dlg.open) dlg.close();
  }

  function renderDrawerContents() {
    const host = doc.getElementById('rs6-drawer-body');
    if (!host || !deps) return;
    const h = SP.DOM.h;
    const badge = SP.DOM.badge;
    const storage = deps.storage;
    const manager = deps.manager;
    const today = SP.todayISO();

    host.textContent = '';

    const habitStats = storage.getHabitStats(today);
    const pomoStats = storage.getPomoStats();
    const stats = manager.getStats(today, {
      pomoSessions: pomoStats.sessions,
      habitChecks: habitStats.totalChecks,
      streak: habitStats.streak
    });

    // Блок 1: Живий статус та Експрес-створення завдання з будь-якої сторінки
    const qTitle = h('input', { type: 'text', placeholder: '⚡ Експрес-завдання (натисніть Enter)...' });
    const qSubj = h('input', { type: 'text', placeholder: 'Предмет (напр. Python)...' });

    const quickAddAnyPage = () => {
      const val = qTitle.value.trim();
      if (!val) { SP.DOM.toast('Введіть назву завдання', true); return; }
      const res = manager.createTask({
        title: val,
        subject: qSubj.value.trim() || 'Загальне',
        dueDate: today,
        priority: 'HIGH',
        status: 'PLANNED',
        estimatedMinutes: 45
      });
      if (res.ok) {
        qTitle.value = '';
        SP.DOM.toast('Завдання миттєво додано до плану! ✨', false);
        if (deps.onWorkspaceMutate) deps.onWorkspaceMutate();
        renderDrawerContents();
      }
    };
    qTitle.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); quickAddAnyPage(); }
    });

    host.appendChild(h('div', { class: 'drawer-card' }, [
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;' }, [
        badge('badge-DONE', stats.rankTitle),
        badge('badge-IN_PROGRESS', '🔥 Серія: ' + habitStats.streak + ' дн. • ' + stats.xp + ' XP')
      ]),
      h('strong', { style: 'display:block; font-size:0.88rem; margin-bottom:6px;', text: '➕ Швидке додавання завдання (без переходу зі сторінки):' }),
      h('div', { style: 'display:flex; flex-direction:column; gap:6px;' }, [
        qTitle,
        h('div', { style: 'display:flex; gap:6px;' }, [
          qSubj,
          h('button', { type: 'button', class: 'btn btn-small btn-primary', text: 'Додати', onclick: quickAddAnyPage })
        ])
      ])
    ]));

    // Блок 2: Міст синхронізації з локальним сервером Python 3 (studyplanner_rs6.py)
    host.appendChild(h('div', { class: 'drawer-card' }, [
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;' }, [
        h('strong', { style: 'font-size:0.9rem;', text: '🐍 Python 3 RS6 Server & Sync' }),
        badge(pyState.connected ? 'badge-DONE' : 'badge-PLANNED', pyState.connected ? '🟢 Online (:8712)' : '⚪ Local Mode')
      ]),
      h('p', { style: 'margin:0 0 8px; font-size:0.79rem; color:var(--muted);', text: 'Запустіть у терміналі «python studyplanner_rs6.py» для Gzip-прискорення та збереження бази у data/studyplanner_rs6.json.' }),
      h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, [
        h('button', {
          type: 'button',
          class: 'btn btn-small',
          text: '🔄 Перевірити порт 8712',
          onclick: async () => {
            await checkPythonServer(false);
            renderDrawerContents();
          }
        }),
        h('button', {
          type: 'button',
          class: 'btn btn-small btn-primary',
          text: '💾 Зберегти у Python DB',
          onclick: syncToPythonServer
        }),
        h('button', {
          type: 'button',
          class: 'btn btn-small',
          text: '📥 Відновити з Python DB',
          onclick: pullFromPythonServer
        })
      ])
    ]));

    // Блок 3: Швидкі навігаційні дії RS6
    host.appendChild(h('div', { class: 'drawer-card' }, [
      h('strong', { style: 'display:block; font-size:0.88rem; margin-bottom:8px;', text: '🧭 Миттєві переходи та режими:' }),
      h('div', { style: 'display:grid; grid-template-columns:1fr 1fr; gap:6px;' }, [
        h('button', { type: 'button', class: 'btn btn-small btn-primary', style: 'grid-column:1/-1;', text: '👩‍🏫 Кабінет викладача: Наталія Солонинко (F3)', onclick: () => { closeQuickDrawer(); global.location.hash = '#/teacher'; } }),
        h('button', { type: 'button', class: 'btn btn-small', text: '🧘 Zen-Фокус (Z)', onclick: () => { closeQuickDrawer(); openZenMode(); } }),
        h('button', { type: 'button', class: 'btn btn-small', text: '💼 Портфоліо (P)', onclick: () => { closeQuickDrawer(); global.location.hash = '#/portfolio'; } }),
        h('button', { type: 'button', class: 'btn btn-small', text: '📊 Графіки (A)', onclick: () => { closeQuickDrawer(); global.location.hash = '#/analytics'; } }),
        h('button', { type: 'button', class: 'btn btn-small', text: '🎓 Оцінки ECTS (G)', onclick: () => { closeQuickDrawer(); global.location.hash = '#/grades'; } })
      ])
    ]));

    // Блок 4: Стрічка останніх подій (Activity Feed)
    const events = storage.getActivityLog().events.slice(0, 8);
    host.appendChild(h('div', { class: 'drawer-card' }, [
      h('strong', { style: 'display:block; font-size:0.88rem; margin-bottom:8px;', text: '📜 Журнал останніх дій у системі:' }),
      h('div', { class: 'activity-feed-list' }, events.map((ev) => {
        const tm = new Date(ev.time).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
        return h('div', { class: 'activity-feed-row' }, [
          h('span', { text: ev.icon }),
          h('span', { style: 'flex:1;', text: ev.text }),
          h('span', { style: 'font-size:0.71rem; color:var(--muted); white-space:nowrap;', text: tm })
        ]);
      }))
    ]));
  }

  /* ==========================================================================
     3. Повноекранний режим глибокої концентрації «🧘 Zen Focus Mode»
     ========================================================================== */
  function openZenMode() {
    const dlg = doc.getElementById('zen-focus-dialog');
    const body = doc.getElementById('zen-focus-body');
    if (!dlg || !body || !deps) return;

    const h = SP.DOM.h;
    const badge = SP.DOM.badge;
    const manager = deps.manager;
    const st = SP.FocusHub.getState();

    let focusTask = st.focusTaskId ? manager.getTask(st.focusTaskId) : null;
    if (!focusTask) {
      const recs = manager.getSmartRecommendations(SP.todayISO(), []);
      if (recs.length > 0) focusTask = recs[0].task;
    }

    body.textContent = '';
    body.appendChild(h('div', { class: 'zen-inner-wrap' }, [
      badge('badge-IN_PROGRESS', '🧘 РЕЖИМ ГЛИБОКОЇ КОНЦЕНТРАЦІЇ • STUDYPLANNER RS6'),
      h('div', { id: 'zen-pomo-time', class: 'zen-giant-clock', text: st.formatted }),
      h('div', { style: 'display:flex; gap:10px; justify-content:center; flex-wrap:wrap; margin-bottom:18px;' }, [
        h('button', {
          type: 'button',
          id: 'zen-pomo-toggle',
          class: 'btn btn-primary',
          text: st.running ? '⏸️ Пауза' : '▶️ Старт фокусу',
          onclick: () => SP.FocusHub.togglePomo()
        }),
        h('button', { type: 'button', class: 'btn', text: '25 хв', onclick: () => SP.FocusHub.setPreset(25, '25 хв Навчання') }),
        h('button', { type: 'button', class: 'btn', text: '45 хв', onclick: () => SP.FocusHub.setPreset(45, '45 хв Глибокий фокус') }),
        h('button', { type: 'button', class: 'btn', text: '🌧️ Дощ', onclick: () => SP.FocusHub.toggleAmbientSound('rain') }),
        h('button', { type: 'button', class: 'btn', text: '🧠 14 Гц Бінауральний', onclick: () => SP.FocusHub.toggleAmbientSound('binaural') })
      ]),
      focusTask ? h('div', { class: 'zen-task-box' }, [
        h('div', { style: 'font-size:0.78rem; color:var(--primary); font-weight:800; text-transform:uppercase;', text: 'Поточне завдання у фокусі • ' + focusTask.subject }),
        h('h3', { style: 'margin:6px 0 10px; font-size:1.22rem;', text: focusTask.title }),
        (focusTask.subtasks && focusTask.subtasks.length > 0) ? h('div', { style: 'display:flex; flex-direction:column; gap:6px; text-align:left; margin-bottom:12px;' },
          focusTask.subtasks.map((sub) => {
            const cb = h('input', { type: 'checkbox', checked: sub.done });
            cb.addEventListener('change', () => {
              manager.toggleSubtask(focusTask.id, sub.id);
              if (deps.onWorkspaceMutate) deps.onWorkspaceMutate();
              openZenMode();
            });
            return h('label', { style: 'display:flex; align-items:center; gap:8px; font-size:0.9rem; cursor:pointer;' }, [
              cb,
              h('span', { style: sub.done ? 'text-decoration:line-through; color:var(--muted);' : '', text: sub.text })
            ]);
          })
        ) : null,
        h('button', {
          type: 'button',
          class: 'btn btn-celebrate',
          text: '✅ Завершити завдання (+50 XP)',
          onclick: () => {
            const res = manager.changeStatus(focusTask.id, 'DONE');
            if (res.ok) {
              SP.FocusHub.playVictoryChime();
              SP.DOM.fireConfetti(2400);
            }
            dlg.close();
            if (deps.applyChange) deps.applyChange(res, 'Завдання виконано у Zen-режимі! 🎉');
          }
        })
      ]) : h('p', { style: 'color:var(--muted);', text: 'Усі завдання виконано! Насолоджуйтеся спокійним фокусом.' })
    ]));

    if (!dlg.open) dlg.showModal();
  }

  function init(options) {
    deps = options;
    const btnDrawer = doc.getElementById('btn-quick-drawer');
    const closeDrawerBtn = doc.getElementById('rs6-drawer-close');
    const drawerDlg = doc.getElementById('rs6-quick-drawer');

    if (btnDrawer) btnDrawer.addEventListener('click', openQuickDrawer);
    if (closeDrawerBtn) closeDrawerBtn.addEventListener('click', closeQuickDrawer);
    if (drawerDlg) {
      drawerDlg.addEventListener('click', (e) => {
        if (e.target === drawerDlg) closeQuickDrawer();
      });
    }

    const zenDlg = doc.getElementById('zen-focus-dialog');
    const zenClose = doc.getElementById('zen-focus-close');
    if (zenClose && zenDlg) zenClose.addEventListener('click', () => zenDlg.close());
    if (zenDlg) {
      zenDlg.addEventListener('click', (e) => {
        if (e.target === zenDlg) zenDlg.close();
      });
    }

    // Якщо сайт відкрито через локальний Python-сервер (:8712), автоматично перевіряємо статус тихо
    if (global.location && /^https?:$/i.test(global.location.protocol) && global.location.port === '8712') {
      checkPythonServer(true);
    }
  }

  SP.InteractiveHub = {
    init: init,
    buildHomeSmartPanel: buildHomeSmartPanel,
    openQuickDrawer: openQuickDrawer,
    closeQuickDrawer: closeQuickDrawer,
    openZenMode: openZenMode,
    checkPythonServer: checkPythonServer,
    syncToPythonServer: syncToPythonServer,
    isPythonOnline: () => pyState.connected
  };
})(window);
