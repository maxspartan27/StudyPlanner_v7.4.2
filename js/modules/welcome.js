/**
 * modules/welcome.js — [UI Subsystem] Послідовне анімоване міні-інтро Кабінету Студента (SP.WelcomeSplash).
 * Під час входу в кабінет студента демонструє 2 послідовні фрази: «Вітаю!» → «Раді тебе вітати!» та плавно відкриває дашборд.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41, CEO @MaxNT_Official).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;

  let deps = null;
  let stepTimer = null;
  let autoTimer = null;
  let hideTimer = null;
  let isDismissed = false;

  function clearTimers() {
    global.clearTimeout(stepTimer);
    global.clearTimeout(autoTimer);
    global.clearTimeout(hideTimer);
  }

  function populateDynamicInfo() {
    if (!deps) return;
    const subEl = doc.getElementById('welcome-subtext');
    const tasksChip = doc.getElementById('welcome-chip-tasks');
    const themeChip = doc.getElementById('welcome-chip-theme');

    if (deps.manager && deps.storage) {
      const today = SP.todayISO ? SP.todayISO() : '';
      const pomo = deps.storage.getPomoStats();
      const mastered = SP.FlashcardsView ? SP.FlashcardsView.getMasteredCount(deps.storage) : 0;
      const prjCount = SP.PortfolioView ? SP.PortfolioView.getProjectsCount(deps.storage) : 6;
      const stats = deps.manager.getStats(today, {
        pomoSessions: pomo.sessions,
        masteredCards: mastered,
        portfolioProjects: prjCount
      });
      const activeCount = Math.max(0, stats.total - stats.done);
      const themeId = SP.ThemeEngine ? SP.ThemeEngine.getThemeId() : 'light';
      const themeName = (SP.THEMES && SP.THEMES[themeId]) ? SP.THEMES[themeId] : 'Класична лазур';

      if (subEl) {
        subEl.textContent = stats.total > 0
          ? 'Кабінет студента готовий до роботи • Виконано ' + stats.percent + '% плану • Ранг: ' + stats.rankTitle
          : 'StudyPlanner v7.4.2 (build 754) RS8 • Кабінет студента, дашборд-інфографіка, Портфоліо та ЦК F3!';
      }
      if (tasksChip) {
        tasksChip.textContent = stats.total > 0
          ? '📋 Активних завдань: ' + activeCount + ' • 💼 Кейсів: ' + prjCount
          : '🎓 Кабінет студента К-41 активний';
      }
      if (themeChip) {
        themeChip.textContent = '🎨 20 Тем: ' + themeName;
      }
    }
  }

  function dismiss() {
    const splash = doc.getElementById('welcome-splash');
    if (!splash || isDismissed) return;
    isDismissed = true;
    clearTimers();

    splash.classList.add('is-leaving');
    splash.setAttribute('aria-hidden', 'true');

    const reduced = (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) ||
      doc.documentElement.getAttribute('data-perf') === 'turbo';

    hideTimer = global.setTimeout(() => {
      splash.classList.remove('is-animating', 'is-leaving');
      splash.hidden = true;
    }, reduced ? 60 : 420);
  }

  function show(durationMs) {
    const splash = doc.getElementById('welcome-splash');
    if (!splash) return;

    clearTimers();
    isDismissed = false;
    populateDynamicInfo();

    const greetEl = doc.getElementById('welcome-greeting-text');
    const stageHeadline = doc.getElementById('welcome-student-stage');

    splash.hidden = false;
    splash.removeAttribute('aria-hidden');
    splash.classList.remove('is-leaving', 'is-animating');
    void splash.offsetWidth;
    splash.classList.add('is-animating');

    const reduced = (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) ||
      doc.documentElement.getAttribute('data-perf') === 'turbo';
    const totalWait = reduced ? 700 : (durationMs || 2250);
    const halfStep = Math.round(totalWait * 0.46);

    // Крок 1 міні-інтро студента: «Вітаю!»
    if (greetEl) greetEl.textContent = '✨ Міні-інтро Кабінету Студента • Крок 1 / 2';
    if (stageHeadline) {
      stageHeadline.classList.remove('stage-pop');
      void stageHeadline.offsetWidth;
      stageHeadline.textContent = 'Вітаю!';
      stageHeadline.classList.add('stage-pop');
    }

    // Крок 2 міні-інтро студента: «Раді тебе вітати!»
    stepTimer = global.setTimeout(() => {
      if (isDismissed) return;
      if (greetEl) greetEl.textContent = '🚀 Ласкаво просимо у твій простір • Крок 2 / 2';
      if (stageHeadline) {
        stageHeadline.classList.remove('stage-pop');
        void stageHeadline.offsetWidth;
        stageHeadline.textContent = 'Раді тебе вітати!';
        stageHeadline.classList.add('stage-pop');
      }
    }, halfStep);

    autoTimer = global.setTimeout(dismiss, totalWait);
  }

  function init(options) {
    deps = options || {};
    const splash = doc.getElementById('welcome-splash');
    if (!splash) return;

    splash.addEventListener('click', dismiss);
    global.addEventListener('keydown', (e) => {
      if (!isDismissed && !splash.hidden) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          dismiss();
        }
      }
    });

    // Якщо користувач відкрив одразу #/teacher або #/owner, ховаємо студентський сплеш, щоб працював чорний OOBE
    const hHash = global.location.hash || '';
    if (hHash.indexOf('#/teacher') === 0 || hHash.indexOf('#/owner') === 0) {
      isDismissed = true;
      splash.classList.remove('is-animating');
      splash.hidden = true;
      return;
    }

    const oobeStore = loadOobe();
    if (!(oobeStore.student && oobeStore.student.done) && deps.storage && SP.TeacherView) {
      isDismissed = true;
      splash.classList.remove('is-animating');
      splash.hidden = true;
      global.setTimeout(() => playWin11Oobe({ variant: 'student', storage: deps.storage, onDone: (applied) => { if (applied && applied.start === 'grades') { global.location.hash = '#/grades'; return; } try { global.dispatchEvent(new HashChangeEvent('hashchange')); } catch (e) {} } }), 60);
      return;
    }
    show(2250);
  }

  function replay() {
    show(2300);
  }

  let blackOobeTimers = [];
  function clearBlackOobeTimers() {
    while (blackOobeTimers.length > 0) {
      global.clearTimeout(blackOobeTimers.pop());
    }
  }

  /* ==========================================================================
     OOBE у стилі Windows 11 (v8.0 build 754): привітання → майстер налаштування → «Усе готово»
     Майстер показується при першому вході (або примусово), далі — лише коротке привітання.
     ========================================================================== */
  const OOBE_KEY = 'studyplanner.oobe';
  function loadOobe() {
    try { const r = JSON.parse(global.localStorage.getItem(OOBE_KEY) || 'null'); if (r && typeof r === 'object') return r; } catch (e) {}
    return {};
  }
  function saveOobe(o) { try { global.localStorage.setItem(OOBE_KEY, JSON.stringify(o)); } catch (e) {} }
  function mergePrefsKey(key, patch) {
    try {
      const cur = JSON.parse(global.localStorage.getItem(key) || '{}') || {};
      global.localStorage.setItem(key, JSON.stringify(Object.assign(cur, patch)));
    } catch (e) {}
  }
  function getOobeProfile(variant) {
    const o = loadOobe();
    return o[variant] || null;
  }

  const OOBE_THEMES = ['light', 'dark', 'faculty', 'ivory', 'royal', 'ocean'];
  const OOBE_PRESETS = {
    teacher: {
      appName: 'Кабінет викладача',
      greetName: 'Наталіє Миколаївно',
      avatar: 'img/avatars/teacher-solonynko.jpg',
      starts: [
        ['dashboard', '🏠', 'Головна кабінету', 'Огляд дня, застосунки та нещодавні файли'],
        ['gradebook', '🎓', 'Журнал оцінок', 'Одразу до оцінювання студентів'],
        ['classroom', '✅', 'Перекличка та опитування', 'Для початку пари'],
        ['studio', '📘', 'Документи та Paint', 'Робота з документами A4'],
        ['slides', '📽️', 'Презентації', 'Лекційні слайди PowerPoint']
      ]
    },
    student: {
      appName: 'Кабінет студента',
      greetName: 'студенте',
      avatar: 'img/avatars/author-kovalyshyn.jpg',
      starts: [
        ['lms', '📚', 'Завдання від викладача', 'Тести, ДЗ, лекції та практичні'],
        ['tasks', '📋', 'Мої плани та дедлайни', 'Особистий планувальник завдань'],
        ['grades', '🎓', 'Оцінки ECTS', 'Успішність і рейтинг']
      ]
    },
    owner: {
      appName: 'Кабінет власника',
      greetName: 'Максиме',
      avatar: 'img/avatars/author-kovalyshyn.jpg',
      starts: [
        ['overview', '📊', 'Огляд платформи', 'Статистика та стан системи'],
        ['console', '💻', 'Консоль', 'CLI та журнали подій'],
        ['settings', '⚙️', 'Налаштування', 'Права та параметри OOBE']
      ]
    }
  };

  function playWin11Oobe(cfg) {
    const h = SP.DOM.h;
    const variant = cfg.variant === 'owner' ? 'owner' : cfg.variant === 'student' ? 'student' : 'teacher';
    const preset = OOBE_PRESETS[variant];
    const store = loadOobe();
    const prev = store[variant] || {};
    const firstRun = !prev.done;
    const runWizard = cfg.setup === 'force' || (cfg.setup !== false && firstRun);
    const isTurbo = doc.documentElement.getAttribute('data-perf') === 'turbo' || cfg.speed === 'turbo' ||
      (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const stepMs = isTurbo ? 650 : (cfg.speed === 'cinematic' ? 1700 : 1250);
    const themeIdNow = SP.ThemeEngine ? SP.ThemeEngine.getThemeId() : 'light';
    const darkThemes = { dark: 1, faculty: 1, rs6: 1, royal: 1, obsidian: 1, neon: 1, cosmos: 1, aurora: 1, crimson: 1, emerald: 0 };
    const state = {
      name: prev.name || preset.greetName,
      theme: themeIdNow,
      start: prev.start || preset.starts[0][0],
      autosave: prev.autosave !== false,
      projector: Boolean(prev.projector),
      greetEveryLogin: prev.greetEveryLogin !== false,
      studentId: prev.studentId || null,
      winter: SP.Prefs ? SP.Prefs.winterOn() : true,
      intensity: SP.Prefs ? SP.Prefs.get('winter.intensity') : 'medium',
      transitions: SP.Prefs ? SP.Prefs.get('motion.transitions') : 'cinematic'
    };
    const roster = (variant === 'student' && SP.TeacherView && SP.TeacherView.getTeacherStore && cfg.storage) ? (SP.TeacherView.getTeacherStore(cfg.storage).students || []) : [];
    if (variant === 'student' && !state.studentId && roster.length) { const me = roster.find((x) => /Ковалишин/.test(x.name)) || roster[0]; state.studentId = me.id; state.name = me.name.split(' ')[1] || me.name; }
    if (!runWizard && !state.greetEveryLogin && !cfg.force) return;

    const timers = [];
    const later = (fn, ms) => timers.push(global.setTimeout(fn, ms));
    const clear = () => { while (timers.length) global.clearTimeout(timers.pop()); };

    const helloText = h('div', { class: 'w11-hello-text' });
    const helloSub = h('div', { class: 'w11-hello-sub' });
    const spinner = h('div', { class: 'w11-spinner' }, [h('i'), h('i'), h('i'), h('i'), h('i')]);
    const hello = h('div', { class: 'w11-hello' }, [helloText, helloSub, spinner]);
    const skipBtn = h('button', { type: 'button', class: 'w11-skip', text: runWizard ? 'Пропустити налаштування' : 'Пропустити' });
    const overlay = h('div', {
      id: 'teacher-dark-intro', class: 'w11-oobe' + (darkThemes[themeIdNow] ? ' is-dark' : ''),
      role: 'dialog', 'aria-modal': 'true', 'aria-label': cfg.ariaLabel || ('Налаштування: ' + preset.appName)
    }, [hello, skipBtn]);

    let finished = false;
    const finish = (applied) => {
      if (finished) return;
      finished = true;
      clear();
      if (SP.Winter) SP.Winter.endPreview();
      doc.removeEventListener('keydown', onKey, true);
      overlay.classList.add('is-leaving');
      later(() => { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 560);
      if (typeof cfg.onDone === 'function') { try { cfg.onDone(applied || null); } catch (e) {} }
    };
    const onKey = (e) => {
      if (e.key === 'Enter' && phase === 'wizard' && !(e.target && /TEXTAREA|BUTTON|INPUT/.test(e.target.tagName))) { e.preventDefault(); nextBtn.click(); return; }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (phase === 'hello' && runWizard) showWizard(); else finish(phase === 'wizard' ? applySettings(true) : null); }
    };
    skipBtn.addEventListener('click', () => { if (phase === 'hello' && runWizard) showWizard(); else finish(phase === 'wizard' ? applySettings(true) : null); });

    let phase = 'hello';
    const sayHello = (texts, done) => {
      texts.forEach((t, i) => {
        later(() => {
          helloText.classList.remove('is-visible'); helloSub.classList.remove('is-visible');
          later(() => {
            helloText.textContent = t.main; helloSub.textContent = t.sub || '';
            helloText.classList.add('is-visible'); if (t.sub) helloSub.classList.add('is-visible');
            spinner.classList.toggle('is-visible', Boolean(t.spin));
          }, i === 0 ? 0 : 260);
        }, i * stepMs);
      });
      later(done, texts.length * stepMs + 120);
    };

    /* ---------------- Майстер налаштування ---------------- */
    let stepIdx = 0;
    const progressFill = h('i');
    const card = h('div', { class: 'w11-card' }, [h('div', { class: 'w11-progress' }, [progressFill])]);
    const artIco = h('div', { class: 'w11-art-ico' });
    const art = h('div', { class: 'w11-art' }, [h('div', { class: 'w11-art-orb' }), artIco]);
    const pane = h('div', { class: 'w11-pane' });
    card.appendChild(art); card.appendChild(pane);

    const applySettings = (silent) => {
      if (SP.ThemeEngine && state.theme && state.theme !== themeIdNow) { try { SP.ThemeEngine.selectTheme(state.theme, true); } catch (e) {} }
      mergePrefsKey('studyplanner.wordPrefs', { autosave: state.autosave });
      mergePrefsKey('studyplanner.slidesPrefs', { autosave: state.autosave });
      if (cfg.storage && cfg.storage.setUiPrefs) {
        const patch = {};
        if (variant === 'teacher') { patch.teacherFontScale = state.projector ? 'large' : 'normal'; patch.teacherStartTab = state.start; }
        else if (variant === 'student') { if (state.studentId) patch.studentIdentity = state.studentId; patch.studentStart = state.start; }
        else patch.ownerStartTab = state.start;
        cfg.storage.setUiPrefs(patch);
      }
      if (SP.Prefs) {
        SP.Prefs.set('winter.enabled', Boolean(state.winter));
        SP.Prefs.set('winter.intensity', state.intensity);
        SP.Prefs.set('motion.transitions', state.transitions);
        if (SP.Winter) SP.Winter.endPreview();
      }
      const o = loadOobe();
      o[variant] = { done: true, at: new Date().toISOString(), name: state.name.trim() || preset.greetName, start: state.start, studentId: state.studentId, autosave: state.autosave, projector: state.projector, greetEveryLogin: state.greetEveryLogin };
      saveOobe(o);
      if (!silent && SP.DOM && SP.DOM.toast) SP.DOM.toast('Налаштування збережено ✓', false);
      return o[variant];
    };

    const option = (selected, ico, title, sub, onPick) => h('button', {
      type: 'button', class: 'w11-option' + (selected ? ' is-selected' : ''), role: 'radio', 'aria-checked': selected ? 'true' : 'false', onclick: onPick
    }, [h('span', { class: 'w11-opt-ico', text: ico }), h('span', {}, [title, sub ? h('small', { text: sub }) : null]), h('span', { class: 'w11-check' })]);
    const toggleRow = (key, title, sub) => {
      const inp = h('input', { type: 'checkbox', checked: Boolean(state[key]), 'aria-label': title });
      inp.addEventListener('change', () => { state[key] = inp.checked; });
      return h('label', { class: 'w11-toggle-row' }, [h('span', {}, [title, h('small', { text: sub })]), h('span', { class: 'w11-switch' }, [inp, h('span')])]);
    };

    const studentStep = {
      ico: () => h('span', { text: '🎓' }),
      title: 'Хто ви?',
      lead: 'Оберіть себе зі списку групи — і завдання від викладача з’являться у вашому кабінеті.',
      body: () => {
        const list = h('div', { class: 'w11-list w11-roster', role: 'radiogroup' });
        const paint = () => {
          list.textContent = '';
          roster.forEach((st) => list.appendChild(option(state.studentId === st.id, '👤', st.name, 'Група ' + st.group, () => { state.studentId = st.id; state.name = st.name.split(' ')[1] || st.name; paint(); })));
        };
        paint();
        return roster.length ? [list] : [h('p', { text: 'Список групи ще порожній — викладач додасть вас у журнал.' })];
      }
    };
    const STEPS = [
      variant === 'student' ? studentStep : {
        ico: () => h('img', { class: 'w11-art-avatar', src: preset.avatar, alt: '' }),
        title: 'Як до вас звертатися?',
        lead: 'Це ім’я з’являтиметься в привітанні на головній сторінці кабінету.',
        body: () => {
          const inp = h('input', { type: 'text', class: 'w11-input', value: state.name, maxlength: '48', 'aria-label': 'Звертання' });
          inp.addEventListener('input', () => { state.name = inp.value; nextBtn.disabled = !inp.value.trim(); });
          inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && inp.value.trim()) { e.preventDefault(); go(1); } });
          later(() => { inp.focus(); inp.select(); }, 60);
          return [h('div', { class: 'w11-field-lbl', text: 'Звертання' }), inp];
        },
        valid: () => Boolean(state.name.trim())
      },
      {
        ico: () => h('span', { text: '🎨' }),
        title: 'Оберіть вигляд',
        lead: 'Тему можна будь-коли змінити в розділі «20 тем».',
        body: () => {
          const gallery = (SP.THEMES && SP.ThemeEngine) ? OOBE_THEMES.filter((id) => SP.THEMES[id]) : [];
          const grid = h('div', { class: 'w11-theme-grid', role: 'radiogroup' }, gallery.map((id) => {
            const img = doc.querySelector('.theme-option-btn[data-theme-val="' + id + '"] img');
            return h('button', {
              type: 'button', class: 'w11-theme' + (state.theme === id ? ' is-selected' : ''), role: 'radio', 'aria-checked': state.theme === id ? 'true' : 'false',
              onclick: (e) => {
                state.theme = id;
                grid.querySelectorAll('.w11-theme').forEach((b) => { b.classList.remove('is-selected'); b.setAttribute('aria-checked', 'false'); });
                e.currentTarget.classList.add('is-selected'); e.currentTarget.setAttribute('aria-checked', 'true');
                overlay.classList.toggle('is-dark', Boolean(darkThemes[id]));
              }
            }, [h('img', { src: img ? img.getAttribute('src') : 'img/web/wall-light.jpg', alt: '' }), h('span', { text: SP.THEMES[id] })]);
          }));
          return [grid];
        }
      },
      {
        ico: () => h('span', { text: '🚀' }),
        title: 'З чого почнемо?',
        lead: 'Цей розділ відкриватиметься першим, коли ви заходите в ' + preset.appName.toLowerCase() + '.',
        body: () => {
          const list = h('div', { class: 'w11-list', role: 'radiogroup' });
          const paint = () => {
            list.textContent = '';
            preset.starts.forEach((s) => list.appendChild(option(state.start === s[0], s[1], s[2], s[3], () => { state.start = s[0]; paint(); })));
          };
          paint();
          return [list];
        }
      },
      {
        ico: () => h('span', { text: '⚙️' }),
        title: 'Налаштуйте роботу',
        lead: 'Ці параметри впливають на Word, PowerPoint і кабінет.',
        body: () => [
          toggleRow('autosave', 'Автозбереження документів і презентацій', 'Зміни у Word та PowerPoint зберігаються автоматично'),
          variant === 'teacher' ? toggleRow('projector', 'Збільшений шрифт для проєктора', 'Кабінет стає читабельнішим на екрані в аудиторії') : null,
          variant === 'student' ? h('div', { class: 'w11-toggle-row' }, [h('span', {}, ['Сповіщення про дедлайни', h('small', { text: 'Браузер нагадає про нові завдання та терміни здачі' })]), h('button', { type: 'button', class: 'w11-btn', text: (global.Notification && global.Notification.permission === 'granted') ? 'Дозволено ✓' : 'Дозволити', onclick: (e) => { try { global.Notification.requestPermission().then((r) => { e.target.textContent = r === 'granted' ? 'Дозволено ✓' : 'Не дозволено'; }); } catch (er) { e.target.textContent = 'Недоступно'; } } })]) : null,
          toggleRow('greetEveryLogin', 'Коротке привітання під час входу', 'Показувати анімоване «Вітаємо!» щоразу, коли відкриваєте кабінет')
        ]
      },
      {
        ico: () => (SP.AppIcons ? SP.AppIcons.el('xmas_tree', 96) : h('span', { text: '🎄' })),
        title: 'Святковий настрій',
        lead: 'Христос Народився! Увімкніть зимову атмосферу: сніг, гірлянду й вітальну листівку. Вимкнути можна будь-коли кнопкою ❄️ угорі.',
        body: () => {
          const preview = () => { if (SP.Prefs && SP.Winter) { SP.Winter.preview({ enabled: state.winter, intensity: state.intensity }); } };
          const wRow = toggleRow('winter', '❄️ Зимовий святковий режим', 'Сніжна анімація, гірлянда, шапочка на логотипі, іній на картках');
          wRow.querySelector('input').addEventListener('change', () => { preview(); paintInt(); });
          const intList = h('div', { class: 'w11-seg', role: 'radiogroup', 'aria-label': 'Сила снігопаду' });
          const paintInt = () => {
            intList.textContent = '';
            [['light', '🌨 Легкий'], ['medium', '❄️ Помірний'], ['blizzard', '🌬 Хуртовина']].forEach((o) => intList.appendChild(h('button', {
              type: 'button', class: 'w11-seg-btn' + (state.intensity === o[0] ? ' is-on' : ''), disabled: !state.winter, text: o[1],
              onclick: () => { state.intensity = o[0]; preview(); paintInt(); }
            })));
          };
          paintInt();
          const trList = h('div', { class: 'w11-seg', role: 'radiogroup', 'aria-label': 'Переходи' });
          const paintTr = () => {
            trList.textContent = '';
            [['cinematic', '🎬 Кінематографічні'], ['soft', '🌫 М’які'], ['slide', '➡️ Ковзання'], ['off', '⏹ Вимкнені']].forEach((o) => trList.appendChild(h('button', {
              type: 'button', class: 'w11-seg-btn' + (state.transitions === o[0] ? ' is-on' : ''), text: o[1], onclick: () => { state.transitions = o[0]; paintTr(); }
            })));
          };
          paintTr();
          return [
            h('div', { class: 'w11-xmas-icons' }, ['star', 'gift', 'bells', 'candle', 'snowflake', 'didukh'].map((id) => (SP.AppIcons ? SP.AppIcons.el(id, 40) : null))),
            wRow,
            h('div', { class: 'w11-field-lbl', text: 'Сила снігопаду' }), intList,
            h('div', { class: 'w11-field-lbl', text: 'Переходи між розділами' }), trList
          ];
        }
      },
      {
        ico: () => h('span', { text: '✅' }),
        title: 'Усе готово',
        lead: 'Перевірте вибір. Змінити будь-що можна пізніше — кнопка «Налаштування» в кабінеті запускає цей майстер знову.',
        body: () => {
          const st = preset.starts.find((s) => s[0] === state.start) || preset.starts[0];
          return [h('div', { class: 'w11-summary' }, [
            h('b', { text: 'Звертання' }), h('span', { text: state.name }),
            h('b', { text: 'Тема' }), h('span', { text: (SP.THEMES && SP.THEMES[state.theme]) || state.theme }),
            h('b', { text: 'Стартовий розділ' }), h('span', { text: st[2] }),
            h('b', { text: 'Автозбереження' }), h('span', { text: state.autosave ? 'Увімкнено' : 'Вимкнено' }),
            h('b', { text: 'Зимовий режим' }), h('span', { text: state.winter ? 'Увімкнено • ' + ({ light: 'легкий сніг', medium: 'помірний сніг', blizzard: 'хуртовина' }[state.intensity] || '') : 'Вимкнено' }),
            h('b', { text: 'Переходи' }), h('span', { text: ({ cinematic: 'Кінематографічні', soft: 'М’які', slide: 'Ковзання', off: 'Вимкнені' }[state.transitions]) }),
            variant === 'teacher' ? h('b', { text: 'Шрифт для проєктора' }) : null, variant === 'teacher' ? h('span', { text: state.projector ? 'Увімкнено' : 'Вимкнено' }) : null
          ])];
        }
      }
    ];

    const backBtn = h('button', { type: 'button', class: 'w11-btn', text: 'Назад', onclick: () => go(-1) });
    const nextBtn = h('button', { type: 'button', class: 'w11-btn primary', text: 'Далі', onclick: () => go(1) });
    let lastDir = 1;
    const go = (d) => {
      lastDir = d;
      if (d > 0 && STEPS[stepIdx].valid && !STEPS[stepIdx].valid()) return;
      if (d > 0 && stepIdx === STEPS.length - 1) { finalize(); return; }
      stepIdx = Math.max(0, Math.min(STEPS.length - 1, stepIdx + d));
      paintStep();
    };
    const paintStep = () => {
      const s = STEPS[stepIdx];
      artIco.textContent = '';
      artIco.appendChild(s.ico());
      pane.textContent = '';
      pane.classList.remove('w11-step-in', 'w11-step-back'); void pane.offsetWidth;
      pane.classList.add(lastDir < 0 ? 'w11-step-back' : 'w11-step-in');
      progressFill.style.width = Math.round(((stepIdx + 1) / STEPS.length) * 100) + '%';
      pane.appendChild(h('div', { class: 'w11-step-meta', text: preset.appName + ' • крок ' + (stepIdx + 1) + ' з ' + STEPS.length }));
      pane.appendChild(h('h1', { text: s.title }));
      pane.appendChild(h('p', { class: 'w11-lead', text: s.lead }));
      pane.appendChild(h('div', { class: 'w11-body' }, s.body()));
      backBtn.style.visibility = stepIdx === 0 ? 'hidden' : 'visible';
      nextBtn.textContent = stepIdx === STEPS.length - 1 ? 'Почати роботу' : 'Далі';
      nextBtn.disabled = Boolean(s.valid && !s.valid());
      pane.appendChild(h('div', { class: 'w11-footer' }, [
        h('div', { class: 'w11-dots' }, STEPS.map((_, i) => h('i', { class: i === stepIdx ? 'on' : '' }))),
        h('div', { class: 'w11-btns' }, [backBtn, nextBtn])
      ]));
      if (stepIdx !== 0) later(() => nextBtn.focus(), 40);
    };
    const showWizard = () => {
      if (phase === 'wizard') return;
      phase = 'wizard';
      clear();
      hello.style.display = 'none';
      skipBtn.textContent = 'Пропустити';
      overlay.appendChild(card);
      paintStep();
      global.requestAnimationFrame(() => card.classList.add('is-visible'));
    };
    const finalize = () => {
      phase = 'final';
      const applied = applySettings(true);
      card.classList.remove('is-visible');
      skipBtn.style.display = 'none';
      later(() => {
        if (card.parentNode) card.parentNode.removeChild(card);
        hello.style.display = '';
        helloText.classList.remove('is-visible');
        sayHello([
          { main: 'Хвилинку…', sub: 'Застосовуємо ваші налаштування', spin: true },
          { main: 'Вітаємо, ' + applied.name + '!', sub: preset.appName + ' готовий до роботи' }
        ], () => finish(applied));
      }, 380);
    };

    doc.addEventListener('keydown', onKey, true);
    doc.body.appendChild(overlay);

    const greetName = (prev.name || '').trim();
    const helloTexts = Array.isArray(cfg.steps) && cfg.steps.length && !runWizard ? cfg.steps.slice(0, 3).map((s) => ({ main: s.main, sub: s.sub })) : null;
    if (runWizard) {
      sayHello([
        { main: 'Привіт!' },
        { main: 'Вітаємо в StudyPlanner', sub: preset.appName + ' • короткий початковий налаштувальник' },
        { main: 'Налаштуймо все під вас', sub: 'Це займе менше хвилини', spin: true }
      ], showWizard);
    } else {
      sayHello(helloTexts || [
        { main: greetName ? ('Вітаємо, ' + greetName + '!') : 'Вітаємо!' },
        { main: 'Готуємо робочий простір…', sub: preset.appName, spin: true }
      ], () => finish(null));
    }
  }

  /**
   * Сумісний API: колишній «чорний OOBE» тепер відкриває Windows 11-подібний OOBE.
   * opts.setup: 'force' — завжди майстер; false — лише привітання; за замовчуванням — майстер при першому вході.
   */
  function playBlackOOBE(opts) {
    const cfg = opts || {};
    clearBlackOobeTimers();
    const oldSplash = doc.getElementById('welcome-splash');
    if (oldSplash && !oldSplash.hidden) dismiss();
    const oldOverlay = doc.getElementById('teacher-dark-intro');
    if (oldOverlay && oldOverlay.parentNode) oldOverlay.parentNode.removeChild(oldOverlay);
    if (!cfg.legacy) { playWin11Oobe(cfg); return; }
    playLegacyBlackOOBE(cfg);
  }

  function playLegacyBlackOOBE(opts) {
    const cfg = opts || {};
    clearBlackOobeTimers();

    const oldSplash = doc.getElementById('welcome-splash');
    if (oldSplash && !oldSplash.hidden) dismiss();

    const oldOverlay = doc.getElementById('teacher-dark-intro');
    if (oldOverlay && oldOverlay.parentNode) oldOverlay.parentNode.removeChild(oldOverlay);

    const h = SP.DOM.h;
    const isOwner = cfg.variant === 'owner';
    const steps = Array.isArray(cfg.steps) && cfg.steps.length ? cfg.steps : [
      { main: 'Вітаємо!', sub: '' },
      { main: 'Раді вас вітати!', sub: '' },
      { main: 'Готуємо все саме для вас...', sub: 'Налаштування робочого простору' },
      { main: 'Ласкаво просимо в StudyPlanner!', sub: 'Усе готово до роботи' }
    ];

    const stageText = h('div', { class: 'tdi-stage-text' + (isOwner ? ' is-owner-grad' : '') });
    const stageSub = h('div', { class: 'tdi-stage-sub' });
    const barFill = h('div', { class: 'tdi-line-fill' + (isOwner ? ' is-owner-fill' : ''), style: 'width:10%;' });
    const dots = steps.map((_, idx) => h('span', { class: 'tdi-dot' + (idx === 0 ? ' active' : '') }));

    const overlay = h('div', {
      id: 'teacher-dark-intro',
      class: 'teacher-dark-intro' + (isOwner ? ' is-owner-oobe' : ''),
      role: 'dialog',
      'aria-live': 'polite',
      'aria-label': cfg.ariaLabel || 'Вітання StudyPlanner'
    }, [
      h('div', { class: 'tdi-ambient-glow' }),
      h('div', { class: 'tdi-ambient-glow is-secondary' }),
      h('div', { class: 'tdi-oobe-ring-aura' }),
      h('div', { class: 'tdi-center-box' }, [
        stageText,
        stageSub,
        h('div', { class: 'tdi-line-track' }, [barFill]),
        h('div', { class: 'tdi-dots' }, dots)
      ])
    ]);

    const finish = () => {
      clearBlackOobeTimers();
      doc.removeEventListener('keydown', onKey);
      overlay.classList.add('is-dissolving');
      blackOobeTimers.push(global.setTimeout(() => {
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      }, 920));
    };

    const onKey = (ev) => {
      if (ev.key === 'Escape' || ev.key === 'Enter' || ev.key === ' ') {
        finish();
      }
    };

    overlay.addEventListener('click', finish);
    doc.addEventListener('keydown', onKey);
    doc.body.appendChild(overlay);

    const isTurbo = doc.documentElement.getAttribute('data-perf') === 'turbo' || cfg.speed === 'turbo';
    const stepMs = isTurbo ? 460 : 1280;

    const showStep = (idx, st) => {
      stageText.classList.remove('is-visible');
      stageSub.classList.remove('is-visible');
      void stageText.offsetWidth;
      stageText.textContent = st.main || '';
      stageSub.textContent = st.sub || '';
      stageText.classList.add('is-visible');
      if (st.sub) stageSub.classList.add('is-visible');
      dots.forEach((d, di) => d.classList.toggle('active', di === idx));
      barFill.style.width = Math.round(((idx + 1) / steps.length) * 100) + '%';
    };

    const fadeOutStep = () => {
      stageText.classList.remove('is-visible');
      stageSub.classList.remove('is-visible');
    };

    steps.forEach((st, idx) => {
      if (idx === 0) {
        showStep(0, st);
      } else {
        blackOobeTimers.push(global.setTimeout(() => showStep(idx, st), stepMs * idx));
      }
      if (idx < steps.length - 1) {
        blackOobeTimers.push(global.setTimeout(fadeOutStep, stepMs * (idx + 1) - 240));
      }
    });

    blackOobeTimers.push(global.setTimeout(finish, stepMs * steps.length + 380));
  }

  SP.WelcomeSplash = {
    init: init,
    show: show,
    replay: replay,
    dismiss: dismiss,
    playBlackOOBE: playBlackOOBE,
    playWin11Oobe: playWin11Oobe,
    openWizard: (variant, storage) => playWin11Oobe({ variant: variant, setup: 'force', force: true, storage: storage || SP.appStorage }),
    getOobeProfile: getOobeProfile
  };
})(window);
