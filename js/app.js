/**
 * app.js — [Controller Layer] головний контролер застосунку (UIController): нова навігація RS6, Кабінет викладача ЦК F3, Кабінет студента К-41, Bento-дашборди, 5 режимів завдань, маршрутизація та гарячі клавіші.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41, власник проєкту StudyPlanner, CEO @MaxNT_Official).
 */
(function (global) {
  'use strict';
  const SP = global.StudyPlanner;
  SP.VERSION = '7.2.2';
  SP.BUILD = '724';
  SP.CODENAME = 'RS6';
  SP.AUTHOR = 'Максим Ковалишин';

  const doc = global.document;
  const h = SP.DOM.h;
  const svgEl = SP.DOM.svgEl;
  const fragment = SP.DOM.fragment;
  const badge = SP.DOM.badge;
  const toast = SP.DOM.toast;
  const PRIORITY = SP.TaskManager.PRIORITY;
  const STATUS = SP.TaskManager.STATUS;

  const storage = new SP.TaskStorage();
  SP.appStorage = storage;
  const manager = new SP.TaskManager(storage, SP.Validator);
  const filter = new SP.TaskFilter();

  const nowInit = new Date();
  const view = {
    sortMode: 'BY_DATE',
    viewMode: storage.getViewMode() || 'cards',
    calYear: nowInit.getFullYear(),
    calMonth: nowInit.getMonth(),
    currentPage: '',
    currentRouteHash: null
  };

  const main = doc.getElementById('main');
  let clockInterval = null;

  function getExtraXpStats() {
    const today = SP.todayISO();
    const pomoStats = storage.getPomoStats();
    const mastered = SP.FlashcardsView.getMasteredCount(storage);
    const passedCourses = SP.GradebookView ? SP.GradebookView.getPassedCount(storage) : 0;
    const portfolioProjects = SP.PortfolioView ? SP.PortfolioView.getProjectsCount(storage) : 6;
    const habitStats = storage.getHabitStats(today);
    return {
      pomoSessions: pomoStats.sessions,
      pomoMinutes: pomoStats.totalMinutes,
      masteredCards: mastered,
      passedCourses: passedCourses,
      portfolioProjects: portfolioProjects,
      habitChecks: habitStats.totalChecks,
      streak: habitStats.streak
    };
  }

  /** Живе оновлення лічильників на новій навігаційній панелі RS6 та контекстному барі */
  function syncNavCountersAndContext() {
    const activeTasks = manager.tasks.filter((t) => t.status !== 'DONE').length;
    const prjCount = SP.PortfolioView ? SP.PortfolioView.getProjectsCount(storage) : 6;

    const badgeTasks = doc.getElementById('nav-badge-tasks');
    if (badgeTasks) badgeTasks.textContent = String(activeTasks);

    const badgePort = doc.getElementById('nav-badge-portfolio');
    if (badgePort) badgePort.textContent = String(prjCount);

    renderContextSubBar(view.currentPage);
  }

  function renderContextSubBar(page) {
    const bar = doc.getElementById('rs6-context-inner');
    if (!bar) return;
    bar.textContent = '';

    const titles = {
      '': '🏠 Кабінет Студента (К-41) • Дашборд та Навчальні завдання',
      'teacher': '👩‍🏫 Кабінет Викладача • Солонинко Наталія Миколаївна (Голова ЦК F3 • Каб. № 55)',
      'docs': '📘 StudyPlanner Word v7.4.2 — документи, .docx, розсилки та колонтитули',
      'slides': '📽️ StudyPlanner Slides — Студія презентацій, прикріплення файлів та Показ слайдів',
      'portfolio': '💼 Інтерактивне Портфоліо & Генератор Резюме CV',
      'analytics': '📊 Центр статистики, SVG-графіків та Теплової карти',
      'grades': '🎓 Журнал оцінок ECTS & Симулятор стипендії',
      'flashcards': '🧠 3D Флеш-картки — Когнітивний тренажер',
      'themes': '🎨 Студія 20 тем, 30 HD-шпалер та «Хамелеон»',
      'article': '📖 Огляд архітектури релізу v7.4.2 (build 754) RS8 та Підтримка',
      'new': '➕ Конструктор нового завдання',
      'edit': '✏️ Редагування параметрів завдання',
      'task': '🔍 Детальна картка завдання та чек-лист'
    };

    const habitStats = storage.getHabitStats(SP.todayISO());
    const pyOnline = SP.InteractiveHub && SP.InteractiveHub.isPythonOnline && SP.InteractiveHub.isPythonOnline();

    const leftCrumbs = h('div', { class: 'context-left' }, [
      page !== '' ? h('a', { href: '#/', class: 'context-back-pill', text: '← Головна' }) : null,
      h('span', { class: 'context-route-title', text: titles[page] || '🚀 StudyPlanner v7.4.2 RS8' })
    ]);

    const rightQuick = h('div', { class: 'context-right' }, [
      h('span', { class: 'context-streak-pill', title: 'Безперервна серія активних навчальних днів', text: '🔥 Серія: ' + habitStats.streak + ' дн.' }),
      manager.canUndo() ? h('button', {
        type: 'button',
        class: 'context-mini-btn',
        title: 'Скасувати останню дію (Ctrl+Z)',
        text: '↩️ Undo',
        onclick: performUndo
      }) : null,
      manager.canRedo() ? h('button', {
        type: 'button',
        class: 'context-mini-btn',
        title: 'Повторити скасовану дію (Ctrl+Y)',
        text: '↪️ Redo',
        onclick: performRedo
      }) : null,
      h('button', {
        type: 'button',
        id: 'context-py-status',
        class: 'context-status-pill' + (pyOnline ? ' is-online' : ''),
        title: 'Натисніть, щоб відкрити Центр керування RS6 та Python Sync (клавіша D)',
        text: pyOnline ? '🟢 Python RS6 Live' : '⚡ Ядро O(1) • 60 FPS',
        onclick: () => { if (SP.InteractiveHub) SP.InteractiveHub.openQuickDrawer(); }
      })
    ]);

    bar.appendChild(leftCrumbs);
    bar.appendChild(rightQuick);
  }

  /** Плавне оновлення робочого простору без скидання позиції прокрутки */
  function refreshWorkspaceInPlace() {
    const savedScrollY = global.scrollY || global.pageYOffset || 0;
    syncNavCountersAndContext();
    if (doc.getElementById('results')) {
      if (main.offsetHeight > 0) main.style.minHeight = main.offsetHeight + 'px';
      refreshToolbar();
      renderResults();
      refreshDashboardWidgets();
      global.scrollTo(0, savedScrollY);
      global.requestAnimationFrame(() => {
        main.style.minHeight = '';
        global.scrollTo(0, savedScrollY);
      });
    } else {
      route();
    }
  }

  function performUndo() {
    const res = manager.undoLast();
    if (res.ok) {
      toast('Скасовано: ' + res.label + ' ↩️', false, manager.canRedo() ? {
        actionLabel: '↪️ Повторити',
        onAction: performRedo
      } : null);
      refreshWorkspaceInPlace();
    } else {
      toast(res.error || 'Немає дій для скасування', true);
    }
  }

  function performRedo() {
    const res = manager.redoLast();
    if (res.ok) {
      toast('Повторено: ' + res.label + ' ↪️', false, manager.canUndo() ? {
        actionLabel: '↩️ Скасувати',
        onAction: performUndo
      } : null);
      refreshWorkspaceInPlace();
    } else {
      toast(res.error || 'Немає дій для повтору', true);
    }
  }

  function applyChange(res, okMessage, offerUndo) {
    if (res.ok) {
      const opts = (offerUndo !== false && manager.canUndo())
        ? { actionLabel: '↩️ Скасувати', onAction: performUndo }
        : null;
      if (okMessage) toast(okMessage, false, opts);
    } else if (res.error) {
      toast(res.error, true);
    }
    syncNavCountersAndContext();
    if (doc.getElementById('results')) {
      refreshToolbar();
      renderResults();
      refreshDashboardWidgets();
    }
  }

  async function doDelete(task, goToList) {
    const ok = await SP.DOM.confirmDelete(task);
    if (!ok) return;
    const res = manager.deleteTask(task.id);
    if (!res.ok) {
      toast(res.error, true);
      return;
    }
    toast('Завдання видалено', false, { actionLabel: '↩️ Скасувати', onAction: performUndo });
    if (goToList) {
      global.location.hash = '#/';
    } else {
      refreshWorkspaceInPlace();
    }
  }

  function switchView(mode) {
    view.viewMode = mode;
    storage.setViewMode(mode);
    if ((global.location.hash || '#/') !== '#/') {
      global.location.hash = '#/';
    } else {
      renderResults();
    }
  }

  function cycleViewMode() {
    const modes = ['cards', 'table', 'kanban', 'timeline', 'calendar'];
    const labels = {
      cards: '🗂️ Картки',
      table: '📋 Розумна Таблиця RS6',
      kanban: '📊 Канбан',
      timeline: '⏳ Таймлайн Roadmap',
      calendar: '📅 Календар'
    };
    const next = modes[(modes.indexOf(view.viewMode) + 1) % modes.length];
    switchView(next);
    toast('Режим відображення: ' + labels[next], false);
  }

  /* ---------- Маршрутизація SPA v7.1 RS6 ---------- */
  function route() {
    const rawHash = global.location.hash || '#/';
    const qIdx = rawHash.indexOf('?');
    const cleanHash = qIdx >= 0 ? rawHash.slice(0, qIdx) : rawHash;
    const queryStr = qIdx >= 0 ? rawHash.slice(qIdx + 1) : '';
    const queryParams = new URLSearchParams(queryStr);

    const parts = cleanHash.replace(/^#\/?/, '').split('/');
    const page = parts[0] || '';
    const requestedView = queryParams.get('view') || (page === 'table' ? 'table' : '');
    if (['cards', 'table', 'kanban', 'timeline', 'calendar'].indexOf(requestedView) !== -1) {
      view.viewMode = requestedView;
      storage.setViewMode(requestedView);
    }

    const prevPage = view.currentPage;
    const normalizedPage = page === 'table' ? '' : page;
    const isSameRoute = (view.currentRouteHash === cleanHash && prevPage === normalizedPage && main.childNodes.length > 0);
    const savedScrollY = isSameRoute ? (global.scrollY || global.pageYOffset || 0) : 0;

    if (normalizedPage !== 'teacher' && SP.TeacherView && SP.TeacherView.resetSessionIntroOnLeave) {
      SP.TeacherView.resetSessionIntroOnLeave();
    }
    if (normalizedPage !== 'owner' && SP.OwnerView && SP.OwnerView.resetSessionIntroOnLeave) {
      SP.OwnerView.resetSessionIntroOnLeave();
    }
    if ((prevPage === 'teacher' || prevPage === 'owner') && normalizedPage === '' && SP.WelcomeSplash && SP.WelcomeSplash.show) {
      SP.WelcomeSplash.show(1850);
    }
    view.currentPage = normalizedPage;
    view.currentRouteHash = cleanHash;

    if (isSameRoute && main.offsetHeight > 0) {
      main.style.minHeight = main.offsetHeight + 'px';
    }
    main.textContent = '';
    if (!isSameRoute && doc.documentElement.getAttribute('data-perf') !== 'turbo') {
      main.classList.remove('route-enter');
      void main.offsetWidth;
      main.classList.add('route-enter');
    }
    if (!isSameRoute) {
      global.scrollTo(0, 0);
    }
    setNav(normalizedPage);
    syncNavCountersAndContext();
    if (SP.WorkspaceDock && SP.WorkspaceDock.refreshBottomHub) {
      SP.WorkspaceDock.refreshBottomHub();
    }

    const ownerCfg = storage.getOwnerData ? storage.getOwnerData() : null;
    if (ownerCfg && ownerCfg.systemConfig && ownerCfg.systemConfig.announcementEnabled && ownerCfg.systemConfig.announcementText) {
      main.appendChild(h('div', { class: 'owner-sys-banner no-print', role: 'status' }, [
        h('span', { text: '👑 ' + ownerCfg.systemConfig.announcementText }),
        h('a', { href: '#/owner', class: 'btn btn-small', text: 'Керувати →' })
      ]));
    }

    if (page === '' || page === 'table') renderList();
    else if (page === 'teacher' && SP.TeacherView) SP.TeacherView.render(main, { storage: storage, manager: manager, onRouteRefresh: route });
    else if (page === 'owner' && SP.OwnerView) SP.OwnerView.render(main, { storage: storage, manager: manager, onRouteRefresh: route });
    else if (page === 'docs' && SP.WordProcessor) SP.WordProcessor.render(main, { storage: storage, manager: manager, onRouteRefresh: route });
    else if (page === 'slides' && SP.PresentationsStudio) SP.PresentationsStudio.render(main, { storage: storage, manager: manager, onRouteRefresh: route });
    else if (page === 'portfolio') SP.PortfolioView.render(main, { storage: storage, manager: manager, onRouteRefresh: route });
    else if (page === 'analytics') SP.AnalyticsView.render(main, { manager: manager, storage: storage, filter: filter });
    else if (page === 'grades') SP.GradebookView.render(main, { storage: storage, manager: manager, onRouteRefresh: route });
    else if (page === 'flashcards') SP.FlashcardsView.render(main, { storage: storage, manager: manager, onRouteRefresh: route });
    else if (page === 'themes') renderThemesPage();
    else if (page === 'article') renderArticlePage();
    else if (page === 'new') renderForm(null, queryParams.get('date'));
    else if (page === 'edit' && parts[1]) renderForm(parts[1], null);
    else if (page === 'task' && parts[1]) renderDetail(parts[1]);
    else renderNotFound();

    if (isSameRoute) {
      main.style.minHeight = '';
      global.scrollTo(0, savedScrollY);
      global.requestAnimationFrame(() => global.scrollTo(0, savedScrollY));
    } else {
      main.style.minHeight = '';
      main.focus({ preventScroll: true });
    }
  }

  function setNav(page) {
    const navMap = {
      '': 'nav-list',
      'teacher': 'nav-teacher',
      'owner': 'nav-owner',
      'docs': 'nav-docs',
      'slides': 'nav-slides',
      'portfolio': 'nav-portfolio',
      'analytics': 'nav-analytics',
      'grades': 'nav-grades',
      'flashcards': 'nav-flashcards',
      'themes': 'nav-themes',
      'article': 'nav-article',
      'new': 'nav-new'
    };
    ['nav-list', 'nav-teacher', 'nav-owner', 'nav-docs', 'nav-slides', 'nav-portfolio', 'nav-analytics', 'nav-grades', 'nav-flashcards', 'nav-themes', 'nav-article', 'nav-new'].forEach((id) => {
      const el = doc.getElementById(id);
      if (!el) return;
      if (navMap[page] === id) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });

    const mobMap = {
      '': 'mob-nav-list',
      'teacher': 'mob-nav-teacher',
      'portfolio': 'mob-nav-portfolio',
      'analytics': 'mob-nav-analytics',
      'grades': 'mob-nav-grades',
      'new': 'mob-nav-new'
    };
    ['mob-nav-list', 'mob-nav-teacher', 'mob-nav-portfolio', 'mob-nav-analytics', 'mob-nav-grades', 'mob-nav-new'].forEach((id) => {
      const el = doc.getElementById(id);
      if (!el) return;
      el.classList.toggle('active', mobMap[page] === id);
    });
  }

  function renderNotFound() {
    main.appendChild(h('div', { class: 'panel empty' }, [
      h('img', { src: 'img/not-found.svg', alt: 'Сторінку не знайдено', class: 'empty-illustration' }),
      h('h1', { text: 'Сторінку не знайдено' }),
      h('p', { text: 'За вказаною адресою нічого немає.' }),
      h('a', { class: 'btn btn-primary', href: '#/', text: 'Повернутися на головну' })
    ]));
  }

  function renderThemesPage() {
    main.appendChild(h('h1', { text: '🎨 Студія 20 Тем, 30 HD-шпалер та Палітр «Хамелеон» (v7.4.2 build 754 RS8)' }));
    main.appendChild(SP.ThemeEngine.buildActiveThemeBanner());
    main.appendChild(SP.ThemeEngine.buildThemeStudioPanel());
    main.appendChild(SP.ThemeEngine.buildThemesShowcase(true));
  }

  function renderArticlePage() {
    main.appendChild(h('h1', { text: '📖 Огляд платформи StudyPlanner v7.4.2 (build 754) RS8 & Центр підтримки' }));
    main.appendChild(buildArticleSection(true));
    if (SP.TeacherStudio && SP.TeacherStudio.buildSupportAndAuthorBlock) {
      main.appendChild(h('div', { style: 'margin:18px 0;' }, [
        SP.TeacherStudio.buildSupportAndAuthorBlock(storage, 'Огляд та Довідка', route)
      ]));
    }
    main.appendChild(SP.ThemeEngine.buildThemesShowcase(true));
  }

  /* ==========================================================================
     МОДЕРНІЗОВАНИЙ ГОЛОВНИЙ ПРОСТІР BENTO RS6 (#/)
     ========================================================================== */
  function refreshDashboardWidgets() {
    const db = doc.getElementById('dashboard-box');
    if (db && db.parentNode) db.parentNode.replaceChild(buildDashboard(), db);
    const sh = doc.getElementById('home-smart-hub');
    if (sh && sh.parentNode && SP.InteractiveHub) {
      sh.parentNode.replaceChild(SP.InteractiveHub.buildHomeSmartPanel(), sh);
    }
    const ew = doc.getElementById('extra-widgets-box');
    if (ew && ew.parentNode) ew.parentNode.replaceChild(buildExtraWidgets(), ew);
  }

  function refreshToolbar() {
    const tb = doc.getElementById('toolbar-panel');
    if (!tb || !tb.parentNode) return;
    const activeEl = doc.activeElement;
    if (activeEl && activeEl.id === 'f-query') return;
    tb.parentNode.replaceChild(buildToolbar(), tb);
  }

  function renderList() {
    if (manager.readError) {
      main.appendChild(h('div', { class: 'banner', role: 'alert' }, [
        h('p', { text: 'Не вдалося прочитати збережені завдання: ' + manager.readError }),
        h('div', { class: 'actions', style: 'display:flex; gap:10px; flex-wrap:wrap;' }, [
          h('button', { type: 'button', class: 'btn', text: 'Спробувати ще раз', onclick: () => { manager.reload(); route(); } }),
          h('button', { type: 'button', class: 'btn btn-danger', text: 'Почати з порожнього списку', onclick: () => { manager.startEmpty(); route(); } })
        ])
      ]));
      return;
    }

    const results = h('div', { id: 'results' });
    main.appendChild(fragment([
      buildDashboard(),
      SP.InteractiveHub ? SP.InteractiveHub.buildHomeSmartPanel() : SP.FocusHub.buildWidget(),
      buildToolbar(),
      results,
      buildExtraWidgets(),
      SP.ThemeEngine.buildActiveThemeBanner(),
      SP.ThemeEngine.buildThemesShowcase(false),
      buildArticleSection(false)
    ]));
    renderResults();
  }

  function getGreetingByHour(hr) {
    if (hr >= 5 && hr < 12) return '🌅 Доброго ранку';
    if (hr >= 12 && hr < 18) return '☀️ Продуктивного дня';
    if (hr >= 18 && hr < 23) return '🌆 Натхненного вечора';
    return '🌙 Спокійної ночі';
  }

  function buildDashboard() {
    const today = SP.todayISO();
    const extra = getExtraXpStats();
    const stats = manager.getStats(today, extra);
    const courses = SP.GradebookView ? SP.GradebookView.getCourses(storage) : [];
    const gradeSum = SP.GradebookView ? SP.GradebookView.computeSummary(courses) : { gpa: '0.00', avgScore: 0 };
    const portMeta = SP.PortfolioView ? SP.PortfolioView.computeAchievementsAndScore(storage, manager) : { score: 88 };

    const wrap = h('div', { id: 'dashboard-box' });

    /* ---------- 1. Сучасний Виконавчий Bento-Герой Головної Сторінки RS6 ---------- */
    const now = new Date();
    const dateFmt = now.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const timeEl = h('span', { id: 'hero-live-clock', class: 'hero-clock-pill', text: now.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }) });

    if (clockInterval) global.clearInterval(clockInterval);
    clockInterval = global.setInterval(() => {
      const clk = doc.getElementById('hero-live-clock');
      if (clk) clk.textContent = new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
    }, 15000);

    const ringRadius = 38;
    const ringCirc = 2 * Math.PI * ringRadius;
    const ringOffset = ringCirc * (1 - stats.productivityIndex / 100);

    const readinessSvg = svgEl('svg', { viewBox: '0 0 92 92', class: 'hero-readiness-svg', 'aria-hidden': 'true' }, [
      svgEl('circle', { cx: '46', cy: '46', r: String(ringRadius), fill: 'none', stroke: 'rgba(148,163,184,0.22)', 'stroke-width': '8' }),
      svgEl('circle', {
        cx: '46', cy: '46', r: String(ringRadius),
        fill: 'none', stroke: 'var(--primary)', 'stroke-width': '8',
        'stroke-linecap': 'round',
        'stroke-dasharray': ringCirc.toFixed(1),
        'stroke-dashoffset': ringOffset.toFixed(1)
      })
    ]);

    const heroBento = h('section', { class: 'rs6-hero-bento', 'aria-label': 'Кабінет Студента та Командний центр StudyPlanner v7.4.2 RS8' }, [
      h('div', { class: 'rs6-hero-main' }, [
        h('div', { class: 'rs6-hero-topline' }, [
          h('span', { class: 'badge-v2', text: '🚀 v7.4.2 • build 754 RS8' }),
          h('span', { class: 'hero-date-txt', text: dateFmt.charAt(0).toUpperCase() + dateFmt.slice(1) }),
          timeEl
        ]),
        h('div', { class: 'student-hero-identity' }, [
          h('div', {
            class: 'avatar-luxury-frame frame-royal-cyan avatar-size-md',
            title: 'Максим Ковалишин — Студент групи К-41, власник проєкту StudyPlanner',
            onclick: () => SP.DOM.showLightbox('img/avatars/author-kovalyshyn.jpg', 'Максим Ковалишин — Студент групи К-41, власник проєкту StudyPlanner')
          }, [
            h('div', { class: 'avatar-luxury-ring' }),
            h('img', { src: 'img/avatars/author-kovalyshyn.jpg', alt: 'Максим Ковалишин', class: 'avatar-luxury-img' }),
            h('span', { class: 'avatar-frame-badge', text: 'К-41' })
          ]),
          h('div', { style: 'min-width:210px; flex:1;' }, [
            h('h1', { class: 'rs6-hero-heading', style: 'margin:0 0 4px;' }, [
              getGreetingByHour(now.getHours()) + ', ',
              h('span', { class: 'welcome-title-grad', text: 'Максиме!' })
            ]),
            h('div', { style: 'font-size:0.84rem; font-weight:800; color:var(--primary);', text: '🎓 Кабінет студента групи К-41 • Власник проєкту StudyPlanner • CEO @MaxNT_Official' })
          ])
        ]),
        h('p', { class: 'rs6-hero-sub', text: stats.total > 0
          ? ('Активних завдань: ' + Math.max(0, stats.total - stats.done) + ' • Дедлайнів у найближчі 3 дні: ' + stats.dueSoon + ' • Залишок часу на план: ' + stats.remainingMinutes + ' хв.')
          : 'Твій персональний дашборд планування, тестів ЦК F3, Word 365, PowerPoint 365, Google/Gemini сервісів та Портфоліо!'
        }),
        h('div', { class: 'rs6-hero-actions' }, [
          h('a', { class: 'btn btn-primary', href: '#/new', text: '➕ Створити завдання' }),
          h('a', { class: 'btn btn-celebrate', href: '#/teacher', title: 'Відкрити Кабінет викладача Солонинко Наталії Миколаївни (Каб. № 55)', text: '👩‍🏫 Кабінет Наталії Солонинко (F3)' }),
          h('a', { class: 'btn', href: '#/docs', style: 'background:#185abd;color:#fff;border-color:#185abd;', text: '📘 Word 365' }),
          h('a', { class: 'btn', href: '#/slides', style: 'background:#b7472a;color:#fff;border-color:#b7472a;', text: '📽️ PowerPoint 365' }),
          h('button', {
            type: 'button',
            class: 'btn',
            style: 'background:linear-gradient(135deg,#0f172a,#312e81);color:#fff;border-color:#4f46e5;',
            title: 'Відкрити інтерактивну дошку Paint Windows 11, конструктор документів A4 та блокнот у Кабінеті студента',
            text: '🎨 Paint & Документи',
            onclick: () => {
              storage.setUiPrefs({ homeHubTab: 'studio' });
              if (SP.TeacherStudio && SP.TeacherStudio.setActiveToolTab) SP.TeacherStudio.setActiveToolTab('paint');
              refreshDashboardWidgets();
              global.requestAnimationFrame(() => {
                const hub = doc.getElementById('home-smart-hub');
                if (hub) hub.scrollIntoView({ behavior: 'smooth', block: 'start' });
              });
            }
          }),
          h('button', { type: 'button', class: 'btn', text: '📝 Нотатки Pro', onclick: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openNotesStudioModal(); } }),
          h('a', { class: 'btn', href: '#/portfolio', text: '💼 Портфоліо (' + portMeta.score + '%)' }),
          h('a', { class: 'btn', href: '#/analytics', text: '📊 Графіки RS6' }),
          h('button', {
            type: 'button',
            class: 'btn',
            title: 'Центр підтримки студента та контакти CEO @MaxNT_Official',
            text: '🛟 Підтримка',
            onclick: () => { if (SP.WorkspaceDock && SP.WorkspaceDock.openSupportModal) SP.WorkspaceDock.openSupportModal(); }
          })
        ])
      ]),

      h('div', { class: 'rs6-hero-telemetry' }, [
        h('div', { class: 'hero-ring-card' }, [
          h('div', { class: 'hero-ring-wrap' }, [
            readinessSvg,
            h('div', { class: 'hero-ring-center' }, [
              h('strong', { text: String(stats.productivityIndex) }),
              h('span', { text: 'Індекс' })
            ])
          ]),
          h('div', { style: 'flex:1; min-width:140px;' }, [
            h('div', { style: 'font-size:0.76rem; font-weight:800; color:var(--primary); text-transform:uppercase;', text: 'Рівень ' + stats.rankLevel + ' • ' + stats.xp + ' XP' }),
            h('strong', { style: 'display:block; font-size:0.98rem; margin:2px 0 6px;', text: stats.rankTitle }),
            h('div', { class: 'progress-track', style: 'height:8px; min-width:0;' }, [
              h('div', { class: 'progress-fill', style: 'width:' + stats.rankProgress + '%;' })
            ]),
            h('div', { style: 'display:flex; justify-content:space-between; font-size:0.73rem; color:var(--muted); margin-top:4px; font-weight:700;' }, [
              h('span', { text: 'Прогрес плану: ' + stats.percent + '%' }),
              h('span', { text: 'До рангу: ' + stats.nextRankXp + ' XP' })
            ])
          ])
        ]),
        h('div', { class: 'hero-quick-pills-row' }, [
          h('a', { href: '#/grades', class: 'hero-mini-chip' }, ['🎓 GPA: ', h('strong', { text: gradeSum.gpa })]),
          h('a', { href: '#/portfolio', class: 'hero-mini-chip' }, ['💼 Кейсів: ', h('strong', { text: String(extra.portfolioProjects) })]),
          h('button', {
            type: 'button',
            class: 'hero-mini-chip',
            onclick: () => { storage.setUiPrefs({ homeHubTab: 'habits' }); refreshDashboardWidgets(); }
          }, ['🔥 Серія: ', h('strong', { text: extra.streak + ' дн.' })])
        ])
      ])
    ]);
    wrap.appendChild(heroBento);

    /* ---------- 1А. Мої завдання від викладача (LMS v7.4.2 RS8): тести, ДЗ, лекції, практичні ---------- */
    if (SP.TeacherLms) {
      const lmsSlot = h('div', { id: 'student-lms-slot' });
      const paintLms = () => {
        if (lmsSlot.offsetHeight) lmsSlot.style.minHeight = lmsSlot.offsetHeight + 'px';
        lmsSlot.textContent = '';
        lmsSlot.appendChild(SP.TeacherLms.buildStudentPanel(storage, { onRefresh: paintLms }));
        global.requestAnimationFrame(() => { lmsSlot.style.minHeight = ''; });
      };
      paintLms();
      wrap.appendChild(lmsSlot);
    }

    /* ---------- 1Б. Експрес-пульт студента К-41 + Розклад пар сьогодні + Стрічка викладача ---------- */
    const teacherFeed = (SP.TeacherView && SP.TeacherView.getPublicFeed) ? SP.TeacherView.getPublicFeed(storage) : null;
    const pinnedTests = teacherFeed && Array.isArray(teacherFeed.pinnedMaterials) ? teacherFeed.pinnedMaterials : [];

    const todayPairs = [
      { num: '1 пара', time: '08:30–09:50', subj: 'Комп’ютерні мережі', room: 'Каб. № 55', teacher: 'Солонинко Н. М.' },
      { num: '2 пара', time: '10:05–11:25', subj: 'Технологія створення ПП', room: 'Каб. № 55', teacher: 'Солонинко Н. М.' },
      { num: '3 пара', time: '11:55–13:15', subj: 'Операційні системи', room: 'Каб. № 55', teacher: 'Солонинко Н. М.' },
      { num: '4 пара', time: '13:30–14:50', subj: 'Інформатика & Практикум', room: 'Каб. № 55 / Meet', teacher: 'Солонинко Н. М.' }
    ];
    const curMin = now.getHours() * 60 + now.getMinutes();
    const pairRanges = [[510, 590], [605, 685], [715, 795], [810, 890]];

    const studentQuickStrip = h('div', { class: 'teacher-quick-action-strip student-quick-strip', 'aria-label': 'Експрес-пульт студента К-41' }, [
      h('span', { class: 'quick-strip-title', text: '⚡ Пульт студента К-41:' }),
      h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; flex:1;' }, [
        h('button', {
          type: 'button', class: 'smart-chip-toggle', text: '⏱️ Фокус 25 хв',
          onclick: () => { if (SP.FocusHub) { SP.FocusHub.togglePomo(); toast('Фокус-таймер Pomodoro перемкнено ⏱️', false); } }
        }),
        h('button', {
          type: 'button', class: 'smart-chip-toggle', text: '🧘 Zen-режим',
          onclick: () => { if (SP.InteractiveHub) SP.InteractiveHub.openZenMode(); }
        }),
        h('button', {
          type: 'button', class: 'smart-chip-toggle', text: '📘 Створити звіт у Word',
          onclick: () => {
            if (!SP.WordProcessor || !SP.WordProcessor.createDocument) return;
            SP.WordProcessor.createDocument(
              'Звіт студента К-41 (' + new Date().toLocaleDateString('uk-UA') + ')',
              '<p style="text-align:center"><b>ЗВІТ З ПРАКТИЧНОЇ / ЛАБОРАТОРНОЇ РОБОТИ</b></p><p><b>Виконав:</b> Ковалишин Максим (гр. К-41)<br><b>Перевірила:</b> Солонинко Н. М. (Каб. № 55)</p><h3>1. Мета роботи</h3><p>...</p><h3>2. Хід виконання</h3><p>...</p><h3>3. Висновки</h3><p>...</p>',
              true
            );
            toast('Шаблон звіту відкрито у Word 365! 📘', false);
          }
        }),
        h('a', { href: '#/slides', class: 'smart-chip-toggle', style: 'text-decoration:none;', text: '📽️ Нова презентація' }),
        h('a', { href: '#/grades', class: 'smart-chip-toggle', style: 'text-decoration:none;', text: '🎓 Симулятор ECTS' }),
        h('a', { href: '#/flashcards', class: 'smart-chip-toggle', style: 'text-decoration:none;', text: '🧠 3D Картки' }),
        h('button', {
          type: 'button', class: 'smart-chip-toggle', text: '✉️ Написати викладачу',
          onclick: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openGmailQuickModal('solonynkonm_v@sclnau.com.ua', 'Питання від студента групи К-41', 'Добрий день, Наталіє Миколаївно!\n\n'); }
        }),
        h('button', {
          type: 'button', class: 'smart-chip-toggle', text: '✨ Міні-інтро',
          onclick: () => { if (SP.WelcomeSplash) SP.WelcomeSplash.replay(); }
        })
      ])
    ]);
    wrap.appendChild(studentQuickStrip);

    const studentBentoRow = h('section', { class: 'student-live-bento-grid', 'aria-label': 'Розклад пар групи К-41 та актуальні завдання від викладача' }, [
      h('div', { class: 'panel', style: 'margin:0;' }, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;' }, [
          h('h3', { style: 'margin:0; font-size:1rem;', text: '📅 Розклад пар сьогодні (Група К-41)' }),
          badge('badge-IN_PROGRESS', 'Каб. № 55 • ЦК F3')
        ]),
        h('div', { class: 'student-pairs-list' }, todayPairs.map((p, idx) => {
          const isNow = curMin >= pairRanges[idx][0] && curMin <= pairRanges[idx][1];
          return h('div', { class: 'student-pair-row' + (isNow ? ' is-live-pair' : '') }, [
            h('span', { class: 'student-pair-time', text: p.num + ' • ' + p.time }),
            h('strong', { style: 'flex:1; font-size:0.86rem;', text: p.subj }),
            h('span', { style: 'font-size:0.75rem; color:var(--muted); font-weight:700;', text: isNow ? '🟢 ЗАРАЗ' : p.room })
          ]);
        }))
      ]),
      h('div', { class: 'panel', style: 'margin:0;' }, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;' }, [
          h('h3', { style: 'margin:0; font-size:1rem;', text: '🧪 Завдання & Тести від Наталії Солонинко (' + pinnedTests.length + ')' }),
          h('a', { href: '#/teacher', class: 'btn btn-small', text: 'Усі роботи →' })
        ]),
        pinnedTests.length
          ? h('div', { class: 'student-pairs-list' }, pinnedTests.slice(0, 3).map((m) =>
              h('div', { class: 'student-pair-row' }, [
                h('div', { style: 'flex:1; min-width:0;' }, [
                  h('strong', { style: 'display:block; font-size:0.84rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;', text: '[' + m.type + '] ' + m.title }),
                  h('span', { style: 'font-size:0.74rem; color:var(--muted);', text: '📅 До ' + SP.Validator.formatDate(m.dueDate) + ' • ⏱️ ' + (m.durationMin || 45) + ' хв' })
                ]),
                h('button', {
                  type: 'button', class: 'btn btn-small btn-primary', text: '➕ У план',
                  onclick: () => {
                    manager.createTask({
                      title: '[' + m.type + '] ' + m.title,
                      subject: m.topic || 'Комп’ютерні науки (F3)',
                      dueDate: m.dueDate,
                      priority: 'HIGH',
                      status: 'PLANNED',
                      estimatedMinutes: m.durationMin || 45,
                      pinned: true,
                      description: m.description || '',
                      tags: ['ЦК-F3', m.type]
                    });
                    toast('Додано у твій навчальний план! ✅', false);
                    refreshWorkspaceInPlace();
                  }
                })
              ])
            ))
          : h('p', { style: 'margin:0; font-size:0.84rem; color:var(--muted);', text: 'Нових тестів поки немає — перевір Кабінет викладача.' })
      ])
    ]);
    wrap.appendChild(studentBentoRow);
    // v7.3.4: панель «Мій прогрес»
    if (SP.StudentProgress && SP.StudentProgress.buildWeek) { try { wrap.appendChild(SP.StudentProgress.buildWeek(storage)); } catch (e) { if (SP.DevConsole && SP.DevConsole.log) SP.DevConsole.log('err', 'StudentWeek: ' + e.message); } }
    if (SP.StudentProgress) { try { wrap.appendChild(SP.StudentProgress.build(storage)); } catch (e) { if (SP.DevConsole && SP.DevConsole.log) SP.DevConsole.log('err', 'StudentProgress: ' + e.message); } }
    // v7.2.9: святковий відлік для студента
    if (SP.Winter && SP.Prefs && SP.Prefs.winterOn()) {
      wrap.appendChild(SP.Winter.countdownWidget({ title: 'Христос Народився! Веселих свят, К-41! 🎄', sub: SP.Winter.status().countdown + ' • успішної зимової сесії!' }));
    }

    if (stats.total > 0 && stats.percent === 100) {
      wrap.appendChild(h('div', { class: 'celebration-box' }, [
        h('img', { src: 'img/celebration.svg', alt: 'Кубок переможця', class: 'celebration-img' }),
        h('div', { class: 'celebration-content' }, [
          h('h2', { text: '🎉 Блискучий тріумф! Усі завдання навчального плану виконано на 100%!' }),
          h('p', { text: 'Ваш ранг: ' + stats.rankTitle + ' (' + stats.xp + ' XP). Саме час поповнити вітрину вашого Портфоліо новими кейсами!' }),
          h('div', { style: 'display:flex; gap:10px; flex-wrap:wrap;' }, [
            h('button', {
              type: 'button', class: 'btn btn-celebrate', text: '🎆 Святковий салют!',
              onclick: () => { SP.FocusHub.playVictoryChime(); SP.DOM.fireConfetti(3200); }
            }),
            h('a', { class: 'btn btn-primary', href: '#/portfolio', text: '💼 Перейти у Портфоліо →' })
          ])
        ])
      ]));
    }

    /* ---------- 2. Інтерактивні Bento KPI-картки з підсвіткою активного фільтра ---------- */
    const cards = [
      {
        label: 'Усі завдання',
        icon: '📚',
        val: stats.total,
        sub: stats.totalMinutes + ' хв загальний план',
        cls: !filter.isActive() ? 'is-active-kpi' : '',
        action: () => { filter.reset(); refreshWorkspaceInPlace(); }
      },
      {
        label: 'У роботі',
        icon: '⏳',
        val: stats.inProgress,
        sub: 'Активний процес виконання',
        cls: 'stat-progress' + (filter.status === 'IN_PROGRESS' ? ' is-active-kpi' : ''),
        action: () => { filter.reset(); filter.status = 'IN_PROGRESS'; refreshWorkspaceInPlace(); }
      },
      {
        label: 'Виконано',
        icon: '✅',
        val: stats.done,
        sub: stats.percent + '% завершено (+XP)',
        cls: 'stat-done' + (filter.status === 'DONE' ? ' is-active-kpi' : ''),
        action: () => { filter.reset(); filter.status = 'DONE'; refreshWorkspaceInPlace(); }
      },
      {
        label: 'Найближчі 3 дні',
        icon: '⚡',
        val: stats.dueSoon,
        sub: 'Сьогодні: ' + stats.dueToday + ' завд.',
        cls: filter.urgency === 'soon' ? 'is-active-kpi' : '',
        action: () => { filter.reset(); filter.urgency = 'soon'; refreshWorkspaceInPlace(); }
      },
      {
        label: 'Прострочено',
        icon: '🚨',
        val: stats.overdue,
        sub: stats.overdue > 0 ? 'Потребують закриття' : 'Боргів немає!',
        cls: (stats.overdue > 0 ? 'stat-overdue' : '') + (filter.overdueOnly ? ' is-active-kpi' : ''),
        action: () => { filter.reset(); filter.overdueOnly = true; refreshWorkspaceInPlace(); }
      },
      {
        label: 'Закріплені 📌',
        icon: '📌',
        val: stats.pinnedCount,
        sub: 'Фокусні пріоритети',
        cls: filter.pinnedOnly ? 'is-active-kpi' : '',
        action: () => { filter.reset(); filter.pinnedOnly = true; refreshWorkspaceInPlace(); }
      }
    ];

    wrap.appendChild(h('div', { class: 'stats-grid' }, cards.map((c) =>
      h('div', { class: 'stat-card ' + c.cls, title: 'Натисніть для миттєвого відбору списку', onclick: c.action }, [
        h('div', { class: 'stat-card-header' }, [
          h('span', { class: 'stat-label', text: c.label }),
          h('span', { class: 'stat-icon', text: c.icon })
        ]),
        h('div', { class: 'stat-value', text: String(c.val) }),
        h('span', { class: 'stat-sub-caption', text: c.sub })
      ])
    )));

    // Жива візуальна міні-інфографіка Кабінету Студента (7 днів динаміки XP + пульс успішності)
    const actDaily = storage.getActivityLog().daily || {};
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const isoD = SP.shiftIsoDate(today, -i);
      const rec = actDaily[isoD] || { xp: 20, pomoMinutes: 25 };
      last7Days.push({
        lbl: isoD.slice(8, 10) + '.' + isoD.slice(5, 7),
        xp: Number(rec.xp) || 15
      });
    }
    const maxDayXp = Math.max(60, ...last7Days.map((d) => d.xp));
    const sparkBars = last7Days.map((d, idx) => {
      const bh = Math.max(8, Math.round((d.xp / maxDayXp) * 44));
      const bx = 12 + idx * 38;
      return svgEl('g', {}, [
        svgEl('rect', { x: String(bx), y: String(50 - bh), width: '22', height: String(bh), rx: '5', fill: idx === 6 ? 'var(--ok)' : 'var(--primary)' }, [
          svgEl('title', {}, [d.lbl + ': +' + d.xp + ' XP'])
        ]),
        svgEl('text', { x: String(bx + 11), y: '63', 'text-anchor': 'middle', 'font-size': '8.5', 'font-weight': '700', fill: 'currentColor' }, [d.lbl])
      ]);
    });

    wrap.appendChild(h('div', { class: 'student-infographic-banner' }, [
      h('div', { style: 'flex:1; min-width:220px;' }, [
        h('div', { style: 'display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;' }, [
          badge('badge-DONE', '📈 Інфографіка успішності студента'),
          h('strong', { style: 'font-size:0.92rem;', text: 'Пульс активності за останні 7 днів та баланс ECTS' })
        ]),
        h('div', { style: 'display:flex; gap:14px; flex-wrap:wrap; font-size:0.81rem; color:var(--text-secondary); font-weight:700;' }, [
          h('span', { text: '✅ Виконано плану: ' + stats.percent + '%' }),
          h('span', { text: '🎓 Середній бал ECTS: ' + gradeSum.avgScore + ' (GPA ' + gradeSum.gpa + ')' }),
          h('span', { text: '⏱️ Фокус Pomodoro: ' + extra.pomoMinutes + ' хв' })
        ])
      ]),
      h('div', { style: 'width:280px; max-width:100%;' }, [
        svgEl('svg', { viewBox: '0 0 276 68', style: 'width:100%; height:auto;' }, sparkBars)
      ]),
      h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, [
        h('button', {
          type: 'button',
          class: 'btn btn-small btn-primary',
          text: '🎓 Тести & Олімпіади ЦК F3',
          onclick: () => { storage.setUiPrefs({ homeHubTab: 'faculty' }); refreshDashboardWidgets(); }
        }),
        h('a', { href: '#/analytics', class: 'btn btn-small', text: '📊 Усі графіки →' })
      ])
    ]));

    return wrap;
  }

  function buildExtraWidgets() {
    const breakdown = manager.getSubjectBreakdown();
    const uiPrefs = storage.getUiPrefs();

    const subjectRows = breakdown.length === 0
      ? [h('p', { style: 'color:var(--muted); margin:0;', text: 'Додайте завдання у таблиці або завантажте 10 демо-прикладів RS6, щоб побачити аналітику дисциплін.' })]
      : breakdown.map((item) =>
          h('div', {
            class: 'subject-stat-row',
            title: 'Натисніть, щоб відфільтрувати предмет «' + item.subject + '»',
            onclick: () => { filter.subject = item.subject; refreshWorkspaceInPlace(); }
          }, [
            h('div', { class: 'subject-stat-top' }, [
              h('span', { text: '📘 ' + item.subject }),
              h('span', { style: 'color:var(--muted); font-size:0.8rem;', text: item.done + '/' + item.total + ' (' + item.percent + '% • ' + item.minutesTotal + ' хв)' })
            ]),
            h('div', { class: 'subject-stat-bar' }, [
              h('div', { class: 'subject-stat-fill', style: 'width:' + item.percent + '%;' })
            ])
          ])
        );

    const subjectPanel = h('div', { class: 'panel', style: 'margin:0;' }, [
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:12px;' }, [
        h('h3', { style: 'margin:0; font-size:1.05rem;', text: '📊 Прогрес і бюджет часу за дисциплінами' }),
        h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, [
          filter.subject ? h('button', {
            type: 'button', class: 'btn btn-small', text: 'Усі предмети',
            onclick: () => { filter.subject = ''; refreshWorkspaceInPlace(); }
          }) : null,
          h('a', { class: 'btn btn-small', href: '#/grades', text: '🎓 ECTS' }),
          h('a', { class: 'btn btn-small', href: '#/analytics', text: 'Графіки →' })
        ])
      ]),
      h('div', {}, subjectRows)
    ]);

    // Оновлений розумний студентський нотатник із Markdown-Lite Preview та генерацією завдань зі списку
    const currentNotes = storage.getNotes();
    const notesArea = h('textarea', {
      class: 'quick-notes-area',
      placeholder: '# Конспект та ідеї RS6\n- [ ] Повторити теорему Остроградського-Гаусса\n- [ ] Додати новий кейс у **Портфоліо**\n> Підтримується перегляд Markdown та конвертація рядків `- задача` у завдання!'
    });
    notesArea.value = currentNotes;

    const saveStatus = h('span', { style: 'font-size:0.76rem; color:var(--muted);', text: '💾 ' + notesArea.value.length + ' симв.' });
    const debouncedSaveNotes = SP.DOM.debounce(() => {
      storage.setNotes(notesArea.value);
      saveStatus.textContent = '✅ Збережено о ' + new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
    }, 240);

    notesArea.addEventListener('input', () => {
      saveStatus.textContent = '⏳ Збереження...';
      debouncedSaveNotes();
    });

    const isPreview = Boolean(uiPrefs.notesPreview);
    const notesBodyNode = isPreview ? SP.DOM.renderMarkdownLite(currentNotes) : notesArea;

    const notesPanel = h('div', { class: 'panel', style: 'margin:0; display:flex; flex-direction:column; justify-content:space-between; gap:10px;' }, [
      h('div', {}, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;' }, [
          h('h3', { style: 'margin:0; font-size:1.05rem;', text: '📝 Розумний Markdown-нотатник' }),
          h('div', { style: 'display:flex; align-items:center; gap:6px; flex-wrap:wrap;' }, [
            saveStatus,
            h('button', {
              type: 'button',
              class: 'smart-chip-toggle' + (isPreview ? ' active' : ''),
              text: isPreview ? '✏️ Редагувати' : '👁️ Перегляд MD',
              onclick: () => {
                if (!isPreview) storage.setNotes(notesArea.value);
                storage.setUiPrefs({ notesPreview: !isPreview });
                refreshDashboardWidgets();
              }
            }),
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              title: 'Створити завдання з кожного маркованого рядка (- Назва) у нотатнику',
              text: '⚡ Рядки → Завдання',
              onclick: () => {
                const raw = isPreview ? storage.getNotes() : notesArea.value;
                const bulletLines = raw.split(/\r?\n/)
                  .map((l) => l.trim())
                  .filter((l) => /^[-*]\s+/.test(l))
                  .map((l) => l.replace(/^[-*]\s+(\[[ xX]\]\s+)?/, '').trim())
                  .filter(Boolean);
                if (bulletLines.length === 0) {
                  toast('Додайте у нотатник рядки зі знаком «- Назва завдання», щоб перетворити їх у план!', true);
                  return;
                }
                let created = 0;
                const today = SP.todayISO();
                bulletLines.slice(0, 10).forEach((line) => {
                  const r = manager.createTask({
                    title: line.slice(0, 115),
                    subject: 'Із нотатника',
                    dueDate: today,
                    priority: 'MEDIUM',
                    status: 'PLANNED',
                    estimatedMinutes: 35
                  });
                  if (r.ok) created++;
                });
                if (created > 0) {
                  SP.DOM.fireConfetti(1400);
                  toast('Створено завдань із нотатника: ' + created + '! ⚡', false);
                  refreshWorkspaceInPlace();
                }
              }
            })
          ])
        ]),
        notesBodyNode
      ])
    ]);

    return h('section', { id: 'extra-widgets-box', class: 'extra-widgets-grid', 'aria-label': 'Предмети та розумний нотатник' }, [
      subjectPanel,
      notesPanel
    ]);
  }

  function buildToolbar() {
    const subjects = manager.getSubjects();
    const tags = manager.getTags();

    const subjectSel = h('select', { id: 'f-subject' }, [h('option', { value: '', text: 'Усі предмети' })].concat(
      subjects.map((s) => h('option', { value: s, text: s, selected: s === filter.subject }))
    ));
    const prioritySel = h('select', { id: 'f-priority' }, [h('option', { value: '', text: 'Усі пріоритети' })].concat(SP.DOM.optionList(PRIORITY, filter.priority)));
    const statusSel = h('select', { id: 'f-status' }, [h('option', { value: '', text: 'Усі статуси' })].concat(SP.DOM.optionList(STATUS, filter.status)));
    const tagSel = h('select', { id: 'f-tag' }, [h('option', { value: '', text: 'Усі теги' })].concat(
      tags.map((tg) => h('option', { value: tg, text: '#' + tg, selected: tg === filter.tag }))
    ));

    const sortSel = h('select', { id: 'f-sort' }, [
      h('option', { value: 'BY_DATE', text: 'За дедлайном (+закріплені)', selected: view.sortMode === 'BY_DATE' }),
      h('option', { value: 'BY_PRIORITY', text: 'За пріоритетом', selected: view.sortMode === 'BY_PRIORITY' }),
      h('option', { value: 'BY_STATUS', text: 'За статусом виконання', selected: view.sortMode === 'BY_STATUS' }),
      h('option', { value: 'BY_PROGRESS', text: 'За прогресом етапів', selected: view.sortMode === 'BY_PROGRESS' }),
      h('option', { value: 'BY_ESTIMATE', text: 'За часом виконання (хв)', selected: view.sortMode === 'BY_ESTIMATE' }),
      h('option', { value: 'BY_SUBJECT', text: 'За предметом (А–Я)', selected: view.sortMode === 'BY_SUBJECT' }),
      h('option', { value: 'BY_TITLE', text: 'За назвою (А–Я)', selected: view.sortMode === 'BY_TITLE' }),
      h('option', { value: 'BY_NEWEST', text: 'Спочатку новіші', selected: view.sortMode === 'BY_NEWEST' })
    ]);

    const search = h('input', {
      type: 'search',
      id: 'f-query',
      value: filter.query,
      placeholder: 'Миттєвий пошук O(1): назва, предмет, підзавдання, #тег (клавіша /)...',
      autocomplete: 'off'
    });
    const overdue = h('input', { type: 'checkbox', id: 'f-overdue', checked: filter.overdueOnly });
    const pinnedOnly = h('input', { type: 'checkbox', id: 'f-pinned', checked: filter.pinnedOnly });

    const debouncedSearch = SP.DOM.debounce(() => {
      filter.query = search.value;
      renderResults();
    }, 85);

    search.addEventListener('input', debouncedSearch);
    subjectSel.addEventListener('change', () => { filter.subject = subjectSel.value; renderResults(); });
    prioritySel.addEventListener('change', () => { filter.priority = prioritySel.value; renderResults(); });
    statusSel.addEventListener('change', () => { filter.status = statusSel.value; renderResults(); });
    tagSel.addEventListener('change', () => { filter.tag = tagSel.value; renderResults(); });
    overdue.addEventListener('change', () => { filter.overdueOnly = overdue.checked; renderResults(); });
    pinnedOnly.addEventListener('change', () => { filter.pinnedOnly = pinnedOnly.checked; renderResults(); });
    sortSel.addEventListener('change', () => {
      view.sortMode = sortSel.value;
      const prefs = storage.getTablePrefs();
      if (prefs.sortDir !== 'asc') {
        storage.setTablePrefs(Object.assign({}, prefs, { sortDir: 'asc' }));
      }
      renderResults();
    });

    const reset = h('button', {
      type: 'button', class: 'btn', id: 'f-reset', text: '🔄 Скинути',
      onclick: () => {
        filter.reset();
        view.sortMode = 'BY_DATE';
        const prefs = storage.getTablePrefs();
        storage.setTablePrefs(Object.assign({}, prefs, { sortDir: 'asc' }));
        refreshWorkspaceInPlace();
      }
    });

    return h('section', { id: 'toolbar-panel', class: 'panel', 'aria-label': 'Пошук, фільтри та сортування' }, [
      h('div', { class: 'toolbar' }, [
        h('div', { class: 'field', style: 'grid-column: span 2;' }, [h('label', { for: 'f-query', text: 'Інтелектуальний мультипошук RS6' }), search]),
        h('div', { class: 'field' }, [h('label', { for: 'f-subject', text: 'Предмет' }), subjectSel]),
        h('div', { class: 'field' }, [h('label', { for: 'f-priority', text: 'Пріоритет' }), prioritySel]),
        h('div', { class: 'field' }, [h('label', { for: 'f-status', text: 'Статус' }), statusSel]),
        h('div', { class: 'field' }, [h('label', { for: 'f-tag', text: 'Тег' }), tagSel]),
        h('div', { class: 'field' }, [h('label', { for: 'f-sort', text: 'Сортування' }), sortSel]),
        h('div', { class: 'field check' }, [overdue, h('label', { for: 'f-overdue', text: '🚨 Прострочені' })]),
        h('div', { class: 'field check' }, [pinnedOnly, h('label', { for: 'f-pinned', text: '📌 Закріплені' })]),
        h('div', { class: 'field' }, [reset])
      ])
    ]);
  }

  function pickRandomActiveTask(tasks) {
    const active = tasks.filter((t) => t.status !== 'DONE');
    if (active.length === 0) {
      toast('Усі завдання вже виконано! 🎉', false);
      return;
    }
    const chosen = active[Math.floor(Math.random() * active.length)];
    doc.querySelectorAll('.spotlight-active').forEach((el) => el.classList.remove('spotlight-active'));
    const targetEl = doc.querySelector('[data-task-id="' + chosen.id + '"]');
    if (targetEl) {
      targetEl.classList.add('spotlight-active');
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    toast('🎲 Рулетка фокусу обрала: «' + chosen.title + '» (' + chosen.subject + ')', false);
  }

  function renderResults() {
    const box = doc.getElementById('results');
    if (!box) return;
    box.textContent = '';
    const total = manager.tasks.length;

    const viewModesList = [
      { id: 'cards', label: '🗂️ Картки' },
      { id: 'table', label: '📋 Таблиця RS6' },
      { id: 'kanban', label: '📊 Канбан' },
      { id: 'timeline', label: '⏳ Таймлайн' },
      { id: 'calendar', label: '📅 Календар' }
    ];

    const viewSwitcher = h('div', { class: 'view-switcher', role: 'group', 'aria-label': 'Режим відображення завдань' },
      viewModesList.map((vm) => h('button', {
        type: 'button',
        class: 'view-btn' + (view.viewMode === vm.id ? ' active' : ''),
        text: vm.label,
        onclick: () => { view.viewMode = vm.id; storage.setViewMode(vm.id); renderResults(); }
      }))
    );

    if (total === 0 && view.viewMode !== 'table' && view.viewMode !== 'calendar') {
      box.appendChild(h('div', { class: 'panel empty' }, [
        h('div', { style: 'margin-bottom:6px;' }, [viewSwitcher]),
        h('img', { src: 'img/empty-tasks.svg', alt: 'Немає завдань', class: 'empty-illustration' }),
        h('h2', { text: 'Почніть свій навчальний план у StudyPlanner v7.1 RS6' }),
        h('p', { text: 'Відкрийте Розумну Таблицю RS6 зі швидким вводом рядків, скористайтеся шаблонами курсової/іспиту або завантажте 10 демо-завдань із HD-фотографіями!' }),
        h('div', { class: 'empty-actions' }, [
          h('button', {
            type: 'button',
            class: 'btn btn-primary',
            text: '📸 Завантажити 10 демо-завдань RS6 (HD фото)',
            onclick: () => {
              manager.loadSampleTasks(false);
              SP.DOM.fireConfetti(2000);
              toast('10 демонстраційних завдань v7.1 RS6 завантажено!', false, { actionLabel: '↩️ Скасувати', onAction: performUndo });
              refreshWorkspaceInPlace();
            }
          }),
          h('button', {
            type: 'button',
            class: 'btn',
            text: '📋 Відкрити Розумну Таблицю RS6',
            onclick: () => { view.viewMode = 'table'; storage.setViewMode('table'); renderResults(); }
          }),
          h('a', { class: 'btn', href: '#/new', text: '➕ Повна форма з фото' }),
          h('button', {
            type: 'button', class: 'btn', text: '📐 Демо зі схемами SVG',
            onclick: () => {
              manager.loadSampleTasks(true);
              SP.DOM.fireConfetti(1600);
              toast('Демо-завдання з векторними схемами завантажено!', false, { actionLabel: '↩️ Скасувати', onAction: performUndo });
              refreshWorkspaceInPlace();
            }
          })
        ])
      ]));
      return;
    }

    const today = SP.todayISO();
    const tablePrefs = storage.getTablePrefs();
    const sortDir = view.viewMode === 'table' ? tablePrefs.sortDir : 'asc';
    const tasks = manager.getVisibleTasks(filter, view.sortMode, today, sortDir);

    const bulkControls = h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap; align-items:center;' }, [
      h('button', {
        type: 'button',
        class: 'btn btn-small',
        title: 'Завантажити 10 демонстраційних завдань v7.1 RS6 із реальними HD фото',
        text: '📸 Демо RS6 (10 HD)',
        onclick: () => {
          const res = manager.loadSampleTasks(false);
          if (res.ok) SP.DOM.fireConfetti(1800);
          applyChange(res, 'Завантажено 10 завдань v7.1 RS6 із реальними HD фото! 📸');
        }
      }),
      h('button', {
        type: 'button',
        class: 'btn btn-small',
        text: '✅ Виконати показані',
        onclick: () => {
          const ids = tasks.filter((t) => t.status !== 'DONE').map((t) => t.id);
          if (ids.length === 0) {
            toast('Усі показані завдання вже виконані', false);
            return;
          }
          const res = manager.completeAllTasks(ids);
          if (res.ok) SP.DOM.fireConfetti(2200);
          applyChange(res, 'Виконано завдань: ' + ids.length + ' 🎉');
        }
      }),
      h('button', {
        type: 'button',
        class: 'btn btn-small',
        text: '🧹 Очистити виконані',
        onclick: () => {
          const res = manager.clearCompletedTasks();
          if (res.ok && res.removed === 0) {
            toast('Немає завершених завдань для очищення', false);
            return;
          }
          applyChange(res, 'Очищено виконаних завдань: ' + (res.removed || 0));
        }
      }),
      viewSwitcher
    ]);

    const summaryBar = h('div', { class: 'summary-bar' }, [
      h('p', { class: 'summary', id: 'summary', text: 'Показано ' + tasks.length + ' із ' + total + ' завдань' }),
      bulkControls
    ]);

    if (tasks.length === 0 && view.viewMode !== 'calendar' && view.viewMode !== 'table') {
      box.appendChild(fragment([
        summaryBar,
        h('div', { class: 'panel empty', id: 'nothing-found' }, [
          h('img', { src: 'img/not-found.svg', alt: 'Нічого не знайдено', class: 'empty-illustration' }),
          h('h2', { text: 'За вказаними фільтрами завдань не знайдено' }),
          h('p', { text: 'Спробуйте змінити пошуковий запит або скинути активні фільтри.' }),
          h('button', {
            type: 'button', class: 'btn btn-primary', text: '🔄 Скинути фільтри',
            onclick: () => { filter.reset(); view.sortMode = 'BY_DATE'; refreshWorkspaceInPlace(); }
          })
        ])
      ]));
      return;
    }

    let viewNode;
    if (view.viewMode === 'cards') {
      const grid = h('div', { class: 'tasks-cards-grid' });
      grid.appendChild(fragment(tasks.map((t, idx) => buildCard(t, today, idx))));
      viewNode = grid;
    } else if (view.viewMode === 'kanban') {
      viewNode = buildKanbanBoard(tasks, today);
    } else if (view.viewMode === 'timeline') {
      viewNode = buildTimelineView(tasks, today);
    } else if (view.viewMode === 'calendar') {
      viewNode = buildCalendarView(tasks, today);
    } else {
      viewNode = SP.SmartTable.build({
        tasks: tasks,
        today: today,
        manager: manager,
        storage: storage,
        filter: filter,
        view: view,
        applyChange: applyChange,
        doDelete: doDelete,
        renderResults: renderResults,
        onFilterMutate: refreshWorkspaceInPlace,
        performUndo: performUndo
      });
    }

    box.appendChild(fragment([summaryBar, viewNode]));
  }

  /* ---------- Режими Карток, Канбану, Таймлайну та Календаря ---------- */
  function buildCard(t, today, idx) {
    const overdue = t.isOverdue(today);
    const isDone = t.status === 'DONE';
    const cardChildren = [];

    if (t.imageUrl) {
      cardChildren.push(h('img', {
        src: t.imageUrl,
        alt: t.title,
        class: 'task-card-cover',
        loading: 'lazy',
        title: 'Натисніть для збільшення зображення',
        onclick: () => SP.DOM.showLightbox(t.imageUrl, t.title)
      }));
    }

    const dateRow = h('div', { style: 'display:flex; align-items:center; gap:6px; flex-wrap:wrap; font-size:0.82rem; color:var(--muted);' }, [
      h('span', { text: '📅 ' + SP.Validator.formatDate(t.dueDate) }),
      h('span', { text: '• ⏱️ ' + (t.estimatedMinutes || 45) + ' хв' }),
      SP.DOM.dueRelativeBadge(t, today),
      SP.DOM.subtaskBadge(t)
    ]);

    const tagsRow = (t.tags && t.tags.length > 0)
      ? h('div', { class: 'task-tags-row' }, t.tags.map((tg) =>
          h('span', {
            class: 'tag-chip',
            text: '#' + tg,
            onclick: () => { filter.tag = tg; refreshWorkspaceInPlace(); }
          })
        ))
      : null;

    cardChildren.push(h('div', { class: 'task-card-body' }, [
      h('div', { class: 'task-card-top' }, [
        h('span', { class: 'task-card-subject', text: (t.pinned ? '📌 ' : '') + t.subject }),
        badge('badge-' + t.priority, PRIORITY[t.priority].label)
      ]),
      h('h3', { class: 'task-card-title' }, [
        h('a', { href: '#/task/' + t.id, text: t.title })
      ]),
      t.description ? h('p', { class: 'task-card-desc', text: t.description }) : null,
      tagsRow,
      dateRow
    ]));

    const quickBtn = h('button', {
      type: 'button',
      class: 'btn btn-small ' + (isDone ? '' : 'btn-primary'),
      text: isDone ? '↩️ В план' : '✅ Виконати',
      onclick: () => {
        const nextStatus = isDone ? 'PLANNED' : 'DONE';
        const res = manager.changeStatus(t.id, nextStatus);
        if (res.ok && !isDone) SP.DOM.fireConfetti(1600);
        applyChange(res, isDone ? 'Повернуто в план' : 'Завдання виконано! 🎉');
      }
    });

    cardChildren.push(h('div', { class: 'task-card-footer' }, [
      quickBtn,
      h('div', { class: 'actions', style: 'display:flex; gap:5px;' }, [
        h('button', {
          type: 'button',
          class: 'btn btn-small' + (t.pinned ? ' btn-primary' : ''),
          title: t.pinned ? 'Відкріпити завдання' : 'Закріпити зверху (📌)',
          text: '📌',
          onclick: () => {
            const res = manager.togglePin(t.id);
            applyChange(res, res.task && res.task.pinned ? 'Закріплено зверху 📌' : 'Закріплення знято');
          }
        }),
        h('button', {
          type: 'button', class: 'btn btn-small', title: 'Взяти у Фокус-таймер Pomodoro', text: '🎯',
          onclick: () => {
            storage.setUiPrefs({ homeHubTab: 'pomo' });
            refreshDashboardWidgets();
            if (SP.FocusHub) SP.FocusHub.setFocusTask(t);
          }
        }),
        h('a', { class: 'btn btn-small', href: '#/edit/' + t.id, title: 'Редагувати', text: '✏️' }),
        h('button', {
          type: 'button', class: 'btn btn-small btn-danger', title: 'Видалити', text: '🗑️',
          onclick: () => doDelete(t, false)
        })
      ])
    ]));

    return h('article', {
      class: 'task-card ' + (overdue ? 'is-overdue ' : '') + (isDone ? 'is-done ' : '') + (t.pinned ? 'is-pinned-card' : ''),
      style: '--stagger:' + Math.min(idx || 0, 10) + ';',
      'data-task-id': t.id
    }, cardChildren);
  }

  /** НОВИЙ 5-й Режим Відображення у v7.1 RS6: Хронологічний Таймлайн (Roadmap) */
  function buildTimelineView(tasks, today) {
    const buckets = manager.getTimelineBuckets(tasks, today);
    return h('div', { class: 'rs6-timeline-wrap' }, buckets.map((b) =>
      h('section', { class: 'timeline-stage-group accent-' + b.accent }, [
        h('div', { class: 'timeline-stage-header' }, [
          h('span', { class: 'timeline-stage-dot', text: b.icon }),
          h('h3', { style: 'margin:0; font-size:1.04rem;', text: b.label }),
          badge('badge-IN_PROGRESS', b.items.length + ' завд.')
        ]),
        h('div', { class: 'timeline-stage-cards' }, b.items.map((t) => {
          const isDone = t.status === 'DONE';
          const sp = t.subtaskProgress();
          return h('article', { class: 'timeline-item-card' + (isDone ? ' is-done' : ''), 'data-task-id': t.id }, [
            h('div', { class: 'timeline-item-left' }, [
              h('div', { style: 'display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;' }, [
                h('span', { class: 'task-card-subject', text: (t.pinned ? '📌 ' : '') + t.subject }),
                badge('badge-' + t.priority, PRIORITY[t.priority].label),
                h('span', { style: 'font-size:0.8rem; color:var(--muted); font-weight:700;', text: '📅 ' + SP.Validator.formatDate(t.dueDate) + ' • ⏱️ ' + (t.estimatedMinutes || 45) + ' хв' }),
                SP.DOM.dueRelativeBadge(t, today)
              ]),
              h('a', { href: '#/task/' + t.id, class: 'timeline-item-title', text: t.title }),
              sp.total > 0 ? h('div', { style: 'display:flex; align-items:center; gap:8px; margin-top:6px; max-width:280px;' }, [
                h('div', { class: 'table-mini-progress', style: 'flex:1;' }, [
                  h('div', { class: 'table-mini-progress-fill', style: 'width:' + sp.percent + '%;' })
                ]),
                h('span', { style: 'font-size:0.75rem; color:var(--muted); font-weight:700;', text: sp.done + '/' + sp.total })
              ]) : null
            ]),
            h('div', { style: 'display:flex; gap:6px; align-items:center; flex-wrap:wrap;' }, [
              !isDone ? h('button', {
                type: 'button',
                class: 'btn btn-small',
                text: '🎯 У фокус',
                onclick: () => {
                  storage.setUiPrefs({ homeHubTab: 'pomo' });
                  refreshDashboardWidgets();
                  SP.FocusHub.setFocusTask(t);
                }
              }) : null,
              h('button', {
                type: 'button',
                class: 'btn btn-small ' + (isDone ? '' : 'btn-primary'),
                text: isDone ? '↩️ В план' : '✅ Виконати',
                onclick: () => {
                  const res = manager.changeStatus(t.id, isDone ? 'PLANNED' : 'DONE');
                  if (res.ok && !isDone) SP.DOM.fireConfetti(1600);
                  applyChange(res, isDone ? 'Повернуто в план' : 'Виконано! 🎉');
                }
              })
            ])
          ]);
        }))
      ])
    ));
  }

  function buildKanbanBoard(tasks, today) {
    const columns = [
      { status: 'PLANNED', title: '🗓️ Заплановано', badgeCls: 'badge-PLANNED' },
      { status: 'IN_PROGRESS', title: '⏳ У роботі', badgeCls: 'badge-IN_PROGRESS' },
      { status: 'DONE', title: '✅ Виконано', badgeCls: 'badge-DONE' }
    ];

    return h('div', { class: 'kanban-board' }, columns.map((col) => {
      const colTasks = tasks.filter((t) => t.status === col.status);
      const colMinutes = colTasks.reduce((acc, x) => acc + (Number(x.estimatedMinutes) || 45), 0);
      const listContainer = h('div', { style: 'display:flex; flex-direction:column; gap:10px; flex:1;' });

      if (colTasks.length === 0) {
        listContainer.appendChild(h('p', {
          style: 'color:var(--muted); font-size:0.84rem; text-align:center; margin:24px 0;',
          text: 'Перетягніть сюди картку завдання'
        }));
      } else {
        listContainer.appendChild(fragment(colTasks.map((t) => {
          const overdue = t.isOverdue(today);
          const isDone = t.status === 'DONE';
          const moveBtns = [];
          if (t.status !== 'PLANNED') {
            moveBtns.push(h('button', {
              type: 'button', class: 'btn btn-small', text: '← В план',
              onclick: () => applyChange(manager.changeStatus(t.id, 'PLANNED'), 'Переміщено в Заплановані')
            }));
          }
          if (t.status !== 'IN_PROGRESS') {
            moveBtns.push(h('button', {
              type: 'button', class: 'btn btn-small', text: '⏳ В роботу',
              onclick: () => applyChange(manager.changeStatus(t.id, 'IN_PROGRESS'), 'Переміщено в Роботу')
            }));
          }
          if (t.status !== 'DONE') {
            moveBtns.push(h('button', {
              type: 'button', class: 'btn btn-small btn-primary', text: '✅ Готово',
              onclick: () => {
                const res = manager.changeStatus(t.id, 'DONE');
                if (res.ok) SP.DOM.fireConfetti(1600);
                applyChange(res, 'Завдання виконано! 🎉');
              }
            }));
          }

          const cardEl = h('article', {
            class: 'kanban-item ' + (overdue ? 'is-overdue ' : '') + (isDone ? 'is-done' : ''),
            'data-task-id': t.id,
            draggable: 'true'
          }, [
            t.imageUrl ? h('img', {
              src: t.imageUrl,
              alt: t.title,
              loading: 'lazy',
              style: 'width:100%; height:105px; object-fit:cover; border-radius:7px; margin-bottom:4px; cursor:zoom-in;',
              onclick: () => SP.DOM.showLightbox(t.imageUrl, t.title)
            }) : null,
            h('div', { style: 'display:flex; justify-content:space-between; gap:6px; align-items:center; flex-wrap:wrap;' }, [
              h('span', { class: 'task-card-subject', text: (t.pinned ? '📌 ' : '') + t.subject }),
              badge('badge-' + t.priority, PRIORITY[t.priority].label)
            ]),
            h('a', {
              href: '#/task/' + t.id,
              style: 'font-weight:700; display:block; color:var(--text); text-decoration:none;',
              text: t.title
            }),
            h('div', { style: 'display:flex; gap:6px; align-items:center; flex-wrap:wrap; font-size:0.78rem; color:var(--muted);' }, [
              doc.createTextNode('📅 ' + SP.Validator.formatDate(t.dueDate) + ' • ' + (t.estimatedMinutes || 45) + ' хв'),
              SP.DOM.dueRelativeBadge(t, today),
              SP.DOM.subtaskBadge(t)
            ]),
            h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;' }, moveBtns)
          ]);

          cardEl.addEventListener('dragstart', (ev) => {
            cardEl.classList.add('dragging');
            if (ev.dataTransfer) {
              ev.dataTransfer.effectAllowed = 'move';
              ev.dataTransfer.setData('text/plain', t.id);
            }
          });
          cardEl.addEventListener('dragend', () => cardEl.classList.remove('dragging'));
          return cardEl;
        })));
      }

      const colEl = h('div', { class: 'kanban-column', 'data-col-status': col.status }, [
        h('div', { class: 'kanban-column-header' }, [
          h('strong', { text: col.title }),
          h('div', { style: 'display:flex; gap:5px; align-items:center;' }, [
            h('span', { style: 'font-size:0.74rem; color:var(--muted);', text: colMinutes + ' хв' }),
            badge(col.badgeCls, String(colTasks.length))
          ])
        ]),
        listContainer
      ]);

      colEl.addEventListener('dragover', (ev) => {
        ev.preventDefault();
        colEl.classList.add('drag-over');
      });
      colEl.addEventListener('dragleave', () => colEl.classList.remove('drag-over'));
      colEl.addEventListener('drop', (ev) => {
        ev.preventDefault();
        colEl.classList.remove('drag-over');
        const draggedId = ev.dataTransfer ? ev.dataTransfer.getData('text/plain') : '';
        if (!draggedId) return;
        const draggedTask = manager.getTask(draggedId);
        if (!draggedTask || draggedTask.status === col.status) return;
        const res = manager.changeStatus(draggedId, col.status);
        if (res.ok && col.status === 'DONE') SP.DOM.fireConfetti(1700);
        applyChange(res, 'Переміщено у колонку «' + STATUS[col.status].label + '»');
      });

      return colEl;
    }));
  }

  function buildCalendarView(tasks, today) {
    const monthNames = [
      'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
      'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
    ];
    const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

    const y = view.calYear;
    const m = view.calMonth;
    const firstDay = new Date(y, m, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(y, m + 1, 0).getDate();

    const byIso = {};
    for (let i = 0; i < tasks.length; i++) {
      const t = tasks[i];
      if (!byIso[t.dueDate]) byIso[t.dueDate] = [];
      byIso[t.dueDate].push(t);
    }

    const cells = [];
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    for (let i = 0; i < totalCells; i++) {
      const cellDate = new Date(y, m, 1 - startOffset + i);
      const iso = SP.todayISO(cellDate);
      const inCurrentMonth = cellDate.getMonth() === m;
      const isToday = iso === today;
      const dayTasks = byIso[iso] || [];

      const pills = dayTasks.slice(0, 4).map((t) =>
        h('a', {
          href: '#/task/' + t.id,
          class: 'cal-task-pill prio-' + t.priority + (t.status === 'DONE' ? ' is-done' : ''),
          title: t.title + ' (' + t.subject + ')',
          text: (t.status === 'DONE' ? '✓ ' : '') + t.title
        })
      );
      if (dayTasks.length > 4) {
        pills.push(h('span', { style: 'font-size:0.7rem; color:var(--muted); font-weight:700;', text: '+ ще ' + (dayTasks.length - 4) }));
      }

      cells.push(h('div', {
        class: 'calendar-cell' + (!inCurrentMonth ? ' is-other-month' : '') + (isToday ? ' is-today' : '')
      }, [
        h('div', { class: 'calendar-day-top' }, [
          h('span', { text: String(cellDate.getDate()) + (isToday ? ' • Сьогодні' : '') }),
          h('button', {
            type: 'button',
            class: 'calendar-add-mini',
            title: 'Додати завдання на ' + SP.Validator.formatDate(iso),
            text: '+',
            onclick: () => { global.location.hash = '#/new?date=' + iso; }
          })
        ]),
        h('div', { style: 'display:flex; flex-direction:column; gap:3px;' }, pills)
      ]));
    }

    const gridEl = h('div', { class: 'calendar-grid' });
    gridEl.appendChild(fragment(cells));

    return h('div', { class: 'calendar-panel' }, [
      h('div', { class: 'calendar-header' }, [
        h('h3', { class: 'calendar-month-title', text: '📅 ' + monthNames[m] + ' ' + y }),
        h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap;' }, [
          h('button', {
            type: 'button', class: 'btn btn-small', text: '◀ Попередній',
            onclick: () => {
              view.calMonth--;
              if (view.calMonth < 0) { view.calMonth = 11; view.calYear--; }
              renderResults();
            }
          }),
          h('button', {
            type: 'button', class: 'btn btn-small btn-primary', text: 'Сьогодні',
            onclick: () => {
              const d = new Date();
              view.calYear = d.getFullYear();
              view.calMonth = d.getMonth();
              renderResults();
            }
          }),
          h('button', {
            type: 'button', class: 'btn btn-small', text: 'Наступний ▶',
            onclick: () => {
              view.calMonth++;
              if (view.calMonth > 11) { view.calMonth = 0; view.calYear++; }
              renderResults();
            }
          }),
          h('button', {
            type: 'button', class: 'btn btn-small', text: '📥 Експорт .ICS',
            onclick: exportICS
          })
        ])
      ]),
      h('div', { class: 'calendar-weekdays' }, weekDays.map((wd) => h('div', { text: wd }))),
      gridEl
    ]);
  }

  /* ---------- Огляд проєкту v7.2 (build 721) RS6 ---------- */
  function buildArticleSection(isStandalonePage) {
    return h('article', { class: 'article-section', 'aria-label': 'Стаття про проєкт StudyPlanner v7.2 RS6' }, [
      h('div', { class: 'article-hero-banner' }, [
        h('div', {}, [
          h('span', { class: 'badge-version', style: 'margin-bottom:10px;', text: '📖 ФЛАГМАНСЬКИЙ РЕЛІЗ • v7.2 (build 721) RS6' }),
          h('h2', { style: 'font-size:1.54rem; margin:6px 0 12px;', text: 'StudyPlanner v7.2 (build 721) RS6: Кабінет Викладача ЦК F3, Екосистема Google & Gemini, Портфоліо та Python 3' }),
          h('p', { style: 'color:var(--text-secondary); margin:0 0 12px; line-height:1.6;', text: 'Реліз StudyPlanner v7.2 (build 721) RS6 під авторством Максима Ковалишина розширює платформу повноцінним Цифровим Кабінетом Викладача для Наталії Солонинко (Голова ЦК спеціальності «Комп’ютерні науки» F3) із кінематографічним темним вітанням, журналом оцінок, обліком вичитаних годин, послідовністю тем, калькуляторами та публікацією матеріалів.' }),
          h('p', { style: 'color:var(--text-secondary); margin:0; line-height:1.6;', text: 'Нижня анімована екосистема з окремими SVG-іконками поєднує швидкий перехід у Google Classroom, Google & Scholar, Gmail, Мульти-Нотатник, Організатор зустрічей Google Meet та ШІ Google Gemini / Gem-Бот разом із 20 преміальними темами оформлення.' })
        ]),
        h('div', { style: 'display:flex; flex-direction:column; gap:8px;' }, [
          h('img', {
            src: 'img/web/hero-rs3.jpg',
            alt: 'Робочий простір StudyPlanner v7.2 RS6',
            class: 'article-hero-img',
            loading: 'lazy',
            style: 'cursor:zoom-in;',
            onclick: () => SP.DOM.showLightbox('img/web/hero-rs3.jpg', 'StudyPlanner v7.2 (build 721) RS6')
          }),
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            text: '📐 Переглянути векторну схему архітектури',
            onclick: () => SP.DOM.showLightbox('img/project-hero.svg', 'Архітектура StudyPlanner v7.2 RS6')
          })
        ])
      ]),

      h('div', { class: 'article-grid' }, [
        h('div', { class: 'article-card' }, [
          h('h3', { text: '👩‍🏫 Кабінет Наталії Солонинко (ЦК F3)' }),
          h('p', { text: 'Послідовне темне вітання з 3 текстів, 4 дисципліни КН (F3), електронна відомість оцінок, облік вичитаних годин, публікація файлів із дедлайнами та обчислювальний центр.' })
        ]),
        h('div', { class: 'article-card' }, [
          h('h3', { text: '🌐 Панель Classroom, Meet, Gmail & Gemini' }),
          h('p', { text: 'Анімовані кнопки з власними SVG-іконками для Google Classroom, Google Scholar, Gmail, Студії мульти-нотаток, розкладу Google Meet та переходів у Gemini і Gem-Бот.' })
        ]),
        h('div', { class: 'article-card' }, [
          h('h3', { text: '💼 Портфоліо, CV A4 & Векторні графіки' }),
          h('p', { text: '6-осьовий радар компетенцій, 14-денний сплайн-графік, 56-денна теплова карта активності, інфографіка студентів, СОУ % та друк Резюме A4.' })
        ]),
        h('div', { class: 'article-card' }, [
          h('h3', { text: '🐍 Python 3 Gzip Server & 20 Тем' }),
          h('p', { text: 'Автономність у file:// плюс багатопотоковий сервер studyplanner_rs6.py (:8712) з Gzip-стисненням, REST API та колекцією з 20 фото- і кольорових тем.' })
        ])
      ]),

      isStandalonePage ? h('div', { class: 'smart-table-shell', style: 'margin-bottom:20px;' }, [
        h('div', { class: 'smart-table-toolbar' }, [
          h('span', { class: 'smart-table-badge', text: '📈 Масштаб оновлення' }),
          h('strong', { style: 'font-size:0.92rem;', text: 'Порівняння можливостей релізу v7.2 (build 721) RS6 із попередніми поколіннями' })
        ]),
        h('div', { class: 'smart-table-scroll' }, [
          h('table', { class: 'smart-table is-zebra density-compact' }, [
            h('thead', {}, [
              h('tr', {}, [
                h('th', { scope: 'col', text: 'Підсистема' }),
                h('th', { scope: 'col', text: 'v7.1 (build 712) RS6' }),
                h('th', { scope: 'col', text: 'v7.2 (build 721) RS6' })
              ])
            ]),
            h('tbody', {}, [
              h('tr', { class: 'smart-row' }, [
                h('td', { 'data-label': 'Підсистема' }, [h('strong', { text: '👩‍🏫 Кабінет викладача ЦК F3' })]),
                h('td', { 'data-label': 'v7.1', text: 'Тільки студентський режим' }),
                h('td', { 'data-label': 'v7.2' }, [badge('badge-DONE', 'Кабінет Наталії Солонинко (4 дисципліни, оцінки, години, послідовність, файли, калькулятори)')])
              ]),
              h('tr', { class: 'smart-row' }, [
                h('td', { 'data-label': 'Підсистема' }, [h('strong', { text: '🎬 Вхід у кабінет викладача' })]),
                h('td', { 'data-label': 'v7.1', text: 'Загальний сплеш' }),
                h('td', { 'data-label': 'v7.2' }, [badge('badge-DONE', 'Темний екран із 3 послідовними текстами та м’яким розчиненням у кабінет')])
              ]),
              h('tr', { class: 'smart-row' }, [
                h('td', { 'data-label': 'Підсистема' }, [h('strong', { text: '🌐 Інтеграція Google & ШІ' })]),
                h('td', { 'data-label': 'v7.1', text: 'Локальний нотатник' }),
                h('td', { 'data-label': 'v7.2' }, [badge('badge-IN_PROGRESS', 'Анімований док: Classroom, Google, Gmail, Мульти-Нотатки, Google Meet, Gemini & Gem-Бот')])
              ]),
              h('tr', { class: 'smart-row' }, [
                h('td', { 'data-label': 'Підсистема' }, [h('strong', { text: '🎨 Теми та інтерфейс' })]),
                h('td', { 'data-label': 'v7.1', text: '18 тем оформлення' }),
                h('td', { 'data-label': 'v7.2' }, [badge('badge-DONE', '20 тем (додано «Академічний Смарагд ЦК F3» та «Університет Слонова Кістка») + масштаб проєктора')])
              ])
            ])
          ])
        ])
      ]) : null,

      h('div', { class: 'author-spotlight-card' }, [
        h('div', { style: 'display:flex; align-items:center; gap:16px; flex-wrap:wrap;' }, [
          h('div', {
            class: 'avatar-luxury-frame frame-royal-cyan avatar-size-sm',
            title: 'Максим Ковалишин — Власник проєкту StudyPlanner',
            onclick: () => SP.DOM.showLightbox('img/avatars/author-kovalyshyn.jpg', 'Максим Ковалишин — Студент групи К-41, власник проєкту StudyPlanner')
          }, [
            h('div', { class: 'avatar-luxury-ring' }),
            h('img', { src: 'img/avatars/author-kovalyshyn.jpg', alt: 'Максим Ковалишин', class: 'avatar-luxury-img' })
          ]),
          h('div', { style: 'flex:1; min-width:240px;' }, [
            h('div', { style: 'font-size:0.8rem; font-weight:800; text-transform:uppercase; color:var(--primary);', text: 'Автор та власник проєкту StudyPlanner' }),
            h('h3', { style: 'margin:2px 0 4px; font-size:1.25rem;', text: 'Максим Ковалишин — Студент групи К-41' }),
            h('div', { class: 'author-contact-pills', style: 'margin:6px 0;' }, [
              h('a', { href: 'https://t.me/MaxNT_Official', target: '_blank', rel: 'noopener noreferrer', class: 'contact-social-btn tg-btn' }, [
                h('img', { src: 'img/icons/icon-telegram.svg', alt: 'Telegram', width: '18', height: '18' }),
                h('span', {}, ['CEO: ', h('strong', { text: '@MaxNT_Official' })])
              ]),
              h('a', { href: 'mailto:maxkovalyshyn2017@gmail.com', class: 'contact-social-btn gmail-btn' }, [
                h('img', { src: 'img/icons/icon-gmail.svg', alt: 'Gmail', width: '18', height: '18' }),
                h('span', {}, ['Пошта: ', h('strong', { text: 'maxkovalyshyn2017@gmail.com' })])
              ])
            ]),
            h('p', { style: 'margin:4px 0 0; font-size:0.84rem; color:var(--text-secondary);', text: '© 2026, StudyPlanner v7.4.2 (build 754) RS8. Автор: Максим Ковалишин. Всі права захищені, вміст захищений під авторським правом.' })
          ])
        ]),
        h('div', { style: 'display:flex; gap:10px; flex-wrap:wrap;' }, [
          h('a', { class: 'btn btn-primary', href: '#/teacher', text: '👩‍🏫 Кабінет Наталії Солонинко' }),
          h('a', { class: 'btn', href: '#/portfolio', text: '💼 Портфоліо автора' }),
          !isStandalonePage
            ? h('a', { class: 'btn', href: '#/article', text: '📖 Огляд та Підтримка' })
            : h('a', { class: 'btn', href: '#/', text: '🏠 На головну' })
        ])
      ])
    ]);
  }

  /* ---------- Форма створення / редагування завдання ---------- */
  function renderForm(id, presetIsoDate) {
    const editing = id !== null;
    const task = editing ? manager.getTask(id) : null;
    if (editing && !task) {
      main.appendChild(h('div', { class: 'panel empty' }, [
        h('h1', { text: 'Завдання не знайдено' }),
        h('a', { class: 'btn btn-primary', href: '#/', text: 'На головну' })
      ]));
      return;
    }

    main.appendChild(h('h1', { text: editing ? '✏️ Редагування завдання' : '➕ Створення нового завдання v7.1 RS6' }));

    const initialDateDisplay = task
      ? SP.Validator.formatDate(task.dueDate)
      : (presetIsoDate ? SP.Validator.formatDate(presetIsoDate) : '');

    const fields = {
      title: h('input', { type: 'text', id: 'title', name: 'title', value: task ? task.title : '', autocomplete: 'off', 'aria-required': 'true', placeholder: 'Наприклад: Захистити курсовий проєкт із Python-аналітики...' }),
      subject: h('input', { type: 'text', id: 'subject', name: 'subject', value: task ? task.subject : '', autocomplete: 'off', 'aria-required': 'true', list: 'subject-list', placeholder: 'Оберіть або введіть назву дисципліни...' }),
      dueDate: h('input', { type: 'text', id: 'dueDate', name: 'dueDate', value: initialDateDisplay, placeholder: 'ДД.ММ.РРРР, наприклад 30.11.2026', inputmode: 'numeric', autocomplete: 'off', 'aria-required': 'true' }),
      estimatedMinutes: h('input', { type: 'number', id: 'estimatedMinutes', name: 'estimatedMinutes', min: '5', max: '720', value: String(task ? (task.estimatedMinutes || 45) : 45) }),
      priority: h('select', { id: 'priority', name: 'priority' }, SP.DOM.optionList(PRIORITY, task ? task.priority : 'MEDIUM')),
      status: h('select', { id: 'status', name: 'status' }, SP.DOM.optionList(STATUS, task ? task.status : 'PLANNED')),
      pinned: h('input', { type: 'checkbox', id: 'pinned', checked: task ? Boolean(task.pinned) : false }),
      tags: h('input', { type: 'text', id: 'tags', name: 'tags', value: task && task.tags ? task.tags.join(', ') : '', placeholder: 'Теги через кому: Іспит, Портфоліо, Python...' }),
      description: h('textarea', { id: 'description', name: 'description', placeholder: 'Деталі завдання, література, формули або вимоги до проєкту...' }),
      imageUrl: h('input', { type: 'hidden', id: 'imageUrl', name: 'imageUrl', value: task ? (task.imageUrl || '') : '' })
    };
    fields.description.value = task ? task.description : '';

    const datalist = h('datalist', { id: 'subject-list' }, manager.getSubjects().map((s) => h('option', { value: s })));
    const formError = h('p', { class: 'form-error', id: 'form-error', role: 'alert' });
    const errorEls = {};

    function field(key, label, hint, required, extra) {
      const err = h('div', { class: 'error-text', id: key + '-error' });
      errorEls[key] = err;
      const kids = [h('label', { for: key, text: label + (required ? ' *' : '') }), fields[key]];
      if (extra) kids.push(extra);
      if (hint) kids.push(h('div', { class: 'hint', text: hint }));
      kids.push(err);
      return h('div', { class: 'field' }, kids);
    }

    const now = new Date();
    const p = (n) => String(n).padStart(2, '0');
    const fmtUa = (d) => p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear();
    const addD = (n) => { const d = new Date(now); d.setDate(d.getDate() + n); return fmtUa(d); };

    const dateShortcuts = h('div', { class: 'date-shortcuts' }, [
      h('button', { type: 'button', class: 'date-pill', text: 'Сьогодні', onclick: () => { fields.dueDate.value = fmtUa(now); } }),
      h('button', { type: 'button', class: 'date-pill', text: 'Завтра', onclick: () => { fields.dueDate.value = addD(1); } }),
      h('button', { type: 'button', class: 'date-pill', text: 'Через 3 дні', onclick: () => { fields.dueDate.value = addD(3); } }),
      h('button', { type: 'button', class: 'date-pill', text: 'Через тиждень', onclick: () => { fields.dueDate.value = addD(7); } }),
      h('button', { type: 'button', class: 'date-pill', text: 'Через 2 тижні', onclick: () => { fields.dueDate.value = addD(14); } })
    ]);

    const estShortcuts = h('div', { class: 'date-shortcuts' }, [25, 45, 90, 120, 180].map((m) =>
      h('button', { type: 'button', class: 'date-pill', text: m + ' хв', onclick: () => { fields.estimatedMinutes.value = String(m); } })
    ));

    const quickTags = ['Іспит', 'Лабораторна', 'Курсова', 'Портфоліо', 'Python', 'Терміново'];
    const tagShortcuts = h('div', { class: 'date-shortcuts' }, quickTags.map((qt) =>
      h('button', {
        type: 'button',
        class: 'date-pill',
        text: '+ #' + qt,
        onclick: () => {
          const cur = fields.tags.value.trim();
          if (cur.toLocaleLowerCase('uk-UA').indexOf(qt.toLocaleLowerCase('uk-UA')) === -1) {
            fields.tags.value = cur ? cur + ', ' + qt : qt;
          }
        }
      })
    ));

    let draftSubtasks = task && Array.isArray(task.subtasks)
      ? task.subtasks.map((s) => ({ id: s.id, text: s.text, done: Boolean(s.done) }))
      : [];

    const draftSubListEl = h('div', { class: 'subtask-list' });
    const newSubInput = h('input', { type: 'text', placeholder: 'Додати етап (напр. «Написати модульні тести на Python»)...' });

    function renderDraftSubtasks() {
      draftSubListEl.textContent = '';
      if (draftSubtasks.length === 0) {
        draftSubListEl.appendChild(h('p', { style: 'margin:0; font-size:0.84rem; color:var(--muted);', text: 'Етапів ще не додано. Додайте кроки для зручного контролю прогресу!' }));
        return;
      }
      draftSubListEl.appendChild(fragment(draftSubtasks.map((st, idx) => {
        const cb = h('input', { type: 'checkbox', checked: st.done });
        cb.addEventListener('change', () => {
          st.done = cb.checked;
          renderDraftSubtasks();
        });
        return h('div', { class: 'subtask-row' + (st.done ? ' done' : '') }, [
          h('label', {}, [cb, h('span', { text: st.text })]),
          h('button', {
            type: 'button',
            class: 'btn btn-small btn-danger',
            text: '✕',
            onclick: () => {
              draftSubtasks.splice(idx, 1);
              renderDraftSubtasks();
            }
          })
        ]);
      })));
    }
    renderDraftSubtasks();

    function pushDraftSubtask() {
      const txt = newSubInput.value.trim();
      if (!txt) return;
      if (draftSubtasks.length >= 30) { toast('Максимум 30 етапів', true); return; }
      draftSubtasks.push({ id: 'st-' + Date.now().toString(36) + '-' + draftSubtasks.length, text: txt.slice(0, 180), done: false });
      newSubInput.value = '';
      renderDraftSubtasks();
    }
    newSubInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); pushDraftSubtask(); }
    });

    const subtasksFieldBox = h('div', { class: 'subtasks-box' }, [
      h('strong', { style: 'display:block; margin-bottom:6px;', text: '☑️ Чек-лист підзавдань (Етапи виконання)' }),
      draftSubListEl,
      h('div', { class: 'subtask-add-row' }, [
        newSubInput,
        h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '➕ Додати крок', onclick: pushDraftSubtask })
      ])
    ]);

    let currentImage = task ? (task.imageUrl || '') : '';
    const imagePreview = h('img', {
      class: 'image-preview-thumb',
      src: currentImage || '',
      style: currentImage ? 'display:block;' : 'display:none;'
    });
    const removeImgBtn = h('button', {
      type: 'button', class: 'btn btn-small btn-danger btn-remove-img',
      text: '🗑️ Видалити зображення',
      style: currentImage ? 'display:inline-block;' : 'display:none;',
      onclick: () => {
        currentImage = '';
        fields.imageUrl.value = '';
        imagePreview.style.display = 'none';
        imagePreview.src = '';
        removeImgBtn.style.display = 'none';
      }
    });

    const fileInput = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/svg+xml', style: 'display:none;' });
    const urlInput = h('input', {
      type: 'text',
      placeholder: 'Або вставте пряме посилання на зображення (URL)...',
      value: currentImage.indexOf('data:') === 0 ? '' : currentImage,
      style: 'margin-top:8px;'
    });

    function applyChosenImg(src) {
      currentImage = src;
      fields.imageUrl.value = src;
      if (src.indexOf('data:') !== 0) urlInput.value = src;
      imagePreview.src = src;
      imagePreview.style.display = 'block';
      removeImgBtn.style.display = 'inline-block';
    }

    urlInput.addEventListener('input', () => {
      const val = urlInput.value.trim();
      if (val) applyChosenImg(val);
    });

    function setFromFile(file) {
      if (!file) return;
      if (file.size > 2.5 * 1024 * 1024) {
        toast('Розмір файлу перевищує 2.5 МБ', true);
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        applyChosenImg(ev.target.result);
        toast('Зображення прикріплено! 🖼️', false);
      };
      reader.readAsDataURL(file);
    }

    fileInput.addEventListener('change', () => {
      if (fileInput.files && fileInput.files[0]) setFromFile(fileInput.files[0]);
    });

    const webPhotos = [
      { label: '📸 Код / Python', path: 'img/web/photo-code.jpg' },
      { label: '📸 Математика', path: 'img/web/photo-math.jpg' },
      { label: '📸 Фізика', path: 'img/web/photo-physics.jpg' },
      { label: '📸 Хімія', path: 'img/web/photo-chemistry.jpg' },
      { label: '📸 Біологія', path: 'img/web/photo-biology.jpg' },
      { label: '📸 Географія', path: 'img/web/photo-geography.jpg' },
      { label: '📸 Література', path: 'img/web/photo-literature.jpg' },
      { label: '📸 Астрономія', path: 'img/web/photo-astronomy.jpg' },
      { label: '📸 Дизайн / Арт', path: 'img/web/photo-art.jpg' }
    ];

    const dropZone = h('div', { class: 'image-upload-box' }, [
      h('p', { style: 'margin:0 0 8px; font-weight:700;', text: '🖼️ Прикріпіть обкладинку завдання, локальний файл або навчальну схему' }),
      h('div', { style: 'display:flex; gap:8px; justify-content:center; flex-wrap:wrap;' }, [
        h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '📁 Обрати файл із пристрою', onclick: () => fileInput.click() })
      ]),
      fileInput,
      urlInput,
      h('div', { class: 'sample-images-bar' }, [
        h('span', { class: 'sample-images-label', text: 'HD Фото предметів:' })
      ].concat(webPhotos.map((s) => h('button', {
        type: 'button', class: 'sample-img-pill', text: s.label,
        onclick: () => applyChosenImg(s.path)
      })))),
      h('div', { class: 'image-preview-wrapper' }, [imagePreview, removeImgBtn])
    ]);

    const imageFieldBox = h('div', { class: 'field' }, [
      h('label', { text: 'Ілюстрація / Обкладинка' }),
      fields.imageUrl,
      dropZone
    ]);

    function showErrors(errors) {
      let first = null;
      ['title', 'subject', 'dueDate', 'priority', 'status', 'description'].forEach((k) => {
        if (!fields[k]) return;
        const msg = errors[k];
        if (errorEls[k]) errorEls[k].textContent = msg || '';
        if (msg) {
          fields[k].setAttribute('aria-invalid', 'true');
          fields[k].setAttribute('aria-describedby', k + '-error');
          if (!first) first = fields[k];
        } else {
          fields[k].removeAttribute('aria-invalid');
          fields[k].removeAttribute('aria-describedby');
        }
      });
      if (first) first.focus();
    }

    const form = h('form', { class: 'panel form-grid', id: 'task-form', novalidate: true }, [
      field('title', 'Назва завдання', 'До 120 символів', true),
      field('subject', 'Предмет / Дисципліна', 'До 80 символів', true),
      h('div', { style: 'display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:14px;' }, [
        field('dueDate', 'Дата виконання (дедлайн)', 'Формат ДД.ММ.РРРР', true, dateShortcuts),
        field('estimatedMinutes', 'Орієнтовний час (хвилин)', 'Для розрахунку навантаження RS6', false, estShortcuts)
      ]),
      h('div', { style: 'display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:14px;' }, [
        field('priority', 'Пріоритет', '', false),
        field('status', 'Статус виконання', '', false)
      ]),
      h('div', { class: 'field check' }, [fields.pinned, h('label', { for: 'pinned', text: '📌 Закріпити завдання у верхній частині списку (Pinned)' })]),
      field('tags', 'Теги / Категорії', 'До 10 тегів через кому', false, tagShortcuts),
      field('description', 'Детальний опис', 'До 2000 символів', false),
      subtasksFieldBox,
      imageFieldBox,
      formError,
      h('div', { class: 'form-actions' }, [
        h('button', { type: 'submit', class: 'btn btn-primary', id: 'save-btn', text: editing ? '💾 Зберегти зміни' : '➕ Створити завдання' }),
        h('a', { class: 'btn', id: 'cancel-btn', href: editing ? '#/task/' + id : '#/', text: 'Скасувати' })
      ])
    ]);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (newSubInput.value.trim()) pushDraftSubtask();

      formError.textContent = '';
      const data = {
        title: fields.title.value,
        subject: fields.subject.value,
        dueDate: fields.dueDate.value,
        estimatedMinutes: Number(fields.estimatedMinutes.value) || 45,
        priority: fields.priority.value,
        status: fields.status.value,
        pinned: fields.pinned.checked,
        tags: fields.tags.value,
        description: fields.description.value,
        imageUrl: fields.imageUrl.value,
        subtasks: draftSubtasks
      };
      const res = editing ? manager.updateTask(id, data) : manager.createTask(data);
      if (res.ok) {
        showErrors({});
        if (data.status === 'DONE' && (!task || task.status !== 'DONE')) SP.DOM.fireConfetti(1600);
        toast(editing ? 'Зміни успішно збережено' : 'Завдання додано до плану! 🎉', false, {
          actionLabel: '↩️ Скасувати',
          onAction: performUndo
        });
        global.location.hash = editing ? '#/task/' + id : '#/';
        return;
      }
      if (res.errors) {
        showErrors(res.errors);
        return;
      }
      showErrors({});
      formError.textContent = res.error;
      toast(res.error, true);
    });

    main.appendChild(fragment([form, datalist]));
    fields.title.focus({ preventScroll: true });
  }

  /* ---------- Деталі завдання з живим чек-листом підзавдань ---------- */
  function renderDetail(id) {
    const t = manager.getTask(id);
    if (!t) {
      main.appendChild(h('div', { class: 'panel empty' }, [
        h('h1', { text: 'Завдання не знайдено' }),
        h('a', { class: 'btn btn-primary', href: '#/', text: 'На головну' })
      ]));
      return;
    }
    const today = SP.todayISO();
    const dateDd = h('dd', {}, [h('span', { text: SP.Validator.formatDate(t.dueDate) + ' • ⏱️ ' + (t.estimatedMinutes || 45) + ' хв' })]);
    const rel = SP.DOM.dueRelativeBadge(t, today);
    if (rel) {
      dateDd.appendChild(doc.createTextNode(' '));
      dateDd.appendChild(rel);
    }
    const fmt = (iso) => new Date(iso).toLocaleString('uk-UA');

    main.appendChild(h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:16px;' }, [
      h('h1', { id: 'detail-title', style: 'margin:0;', text: (t.pinned ? '📌 ' : '') + t.title }),
      h('button', {
        type: 'button',
        class: 'btn btn-small',
        text: '🧘 Відкрити у Zen-Фокусі',
        onclick: () => {
          SP.FocusHub.setFocusTask(t);
          if (SP.InteractiveHub) SP.InteractiveHub.openZenMode();
        }
      })
    ]));

    const tagsDd = (t.tags && t.tags.length > 0)
      ? h('dd', {}, [h('div', { class: 'task-tags-row' }, t.tags.map((tg) => h('span', { class: 'tag-chip', text: '#' + tg })))])
      : h('dd', { text: '—' });

    const statusSelectDetail = h('select', { class: 'smart-pill-select status-' + t.status, style: 'max-width:200px;' }, SP.DOM.optionList(STATUS, t.status));
    statusSelectDetail.addEventListener('change', () => {
      const res = manager.changeStatus(t.id, statusSelectDetail.value);
      if (res.ok) {
        if (statusSelectDetail.value === 'DONE') SP.DOM.fireConfetti(1800);
        toast('Статус завдання оновлено!', false, { actionLabel: '↩️ Скасувати', onAction: performUndo });
        route();
      }
    });

    const detailPanel = h('div', { class: 'panel' }, [
      h('dl', { class: 'details' }, [
        h('dt', { text: 'Предмет' }), h('dd', { text: t.subject }),
        h('dt', { text: 'Дедлайн та Час' }), dateDd,
        h('dt', { text: 'Пріоритет' }), h('dd', {}, [badge('badge-' + t.priority, PRIORITY[t.priority].label)]),
        h('dt', { text: 'Статус' }), h('dd', {}, [statusSelectDetail]),
        h('dt', { text: 'Теги' }), tagsDd,
        h('dt', { text: 'Опис' }), h('dd', { text: t.description || '—' }),
        h('dt', { text: 'Створено' }), h('dd', { text: fmt(t.createdAt) }),
        h('dt', { text: 'Оновлено' }), h('dd', { text: fmt(t.updatedAt) })
      ])
    ]);

    const sp = t.subtaskProgress();
    const quickSubInput = h('input', { type: 'text', placeholder: 'Додати новий крок чек-листа...' });
    const addStepHandler = () => {
      const res = manager.addSubtask(t.id, quickSubInput.value);
      if (res.ok) {
        toast('Етап додано!', false);
        route();
      } else {
        toast(res.error, true);
      }
    };
    quickSubInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); addStepHandler(); }
    });

    const subtasksSection = h('div', { class: 'subtasks-box' }, [
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;' }, [
        h('strong', { text: '☑️ Етапи виконання (Чек-лист підзавдань)' }),
        sp.total > 0 ? badge(sp.done === sp.total ? 'badge-DONE' : 'badge-IN_PROGRESS', sp.done + ' із ' + sp.total + ' (' + sp.percent + '%)') : null
      ]),
      sp.total > 0 ? h('div', { class: 'progress-track', style: 'margin-bottom:10px; height:8px;' }, [
        h('div', { class: 'progress-fill', style: 'width:' + sp.percent + '%;' })
      ]) : null,
      h('div', { class: 'subtask-list' }, (t.subtasks || []).length === 0
        ? [h('p', { style: 'margin:0; font-size:0.86rem; color:var(--muted);', text: 'Ще немає підзавдань. Додайте перший етап нижче!' })]
        : t.subtasks.map((st) => {
            const cb = h('input', { type: 'checkbox', checked: st.done });
            cb.addEventListener('change', () => {
              const res = manager.toggleSubtask(t.id, st.id);
              if (res.ok) {
                const updatedSp = res.task.subtaskProgress();
                if (updatedSp.total > 0 && updatedSp.done === updatedSp.total) {
                  SP.DOM.fireConfetti(1500);
                  toast('Усі етапи чек-листа виконано! 🎉', false);
                }
                route();
              }
            });
            return h('div', { class: 'subtask-row' + (st.done ? ' done' : '') }, [
              h('label', {}, [cb, h('span', { text: st.text })]),
              h('button', {
                type: 'button',
                class: 'btn btn-small btn-danger',
                text: '✕',
                onclick: () => {
                  manager.removeSubtask(t.id, st.id);
                  route();
                }
              })
            ]);
          })
      ),
      h('div', { class: 'subtask-add-row' }, [
        quickSubInput,
        h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '➕ Додати етап', onclick: addStepHandler })
      ])
    ]);
    detailPanel.appendChild(subtasksSection);

    if (t.imageUrl) {
      detailPanel.appendChild(h('div', { class: 'detail-image-card' }, [
        h('strong', { style: 'display:block; margin-bottom:8px;', text: '🖼️ Прикріплене зображення / схема' }),
        h('img', {
          src: t.imageUrl,
          alt: 'Ілюстрація до завдання «' + t.title + '»',
          onclick: () => SP.DOM.showLightbox(t.imageUrl, t.title)
        }),
        h('div', { class: 'detail-image-caption' }, [
          doc.createTextNode('Натисніть на зображення для повноекранного перегляду'),
          h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap;' }, [
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              text: '🖼️ Зробити шпалерами сайту',
              onclick: () => SP.ThemeEngine.setCustomWallpaper(t.imageUrl, 'Зображення встановлено на шпалери сайту! 🎨')
            }),
            h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '🔍 Збільшити', onclick: () => SP.DOM.showLightbox(t.imageUrl, t.title) })
          ])
        ])
      ]));
    }

    const isDone = t.status === 'DONE';
    detailPanel.appendChild(h('div', { class: 'form-actions', style: 'margin-top:20px;' }, [
      h('button', {
        type: 'button',
        class: 'btn ' + (isDone ? '' : 'btn-primary'),
        text: isDone ? '↩️ Повернути в роботу' : '✅ Позначити як виконано',
        onclick: () => {
          const next = isDone ? 'IN_PROGRESS' : 'DONE';
          const res = manager.changeStatus(t.id, next);
          if (res.ok) {
            if (!isDone) SP.DOM.fireConfetti(2000);
            toast(isDone ? 'Завдання повернуто в роботу' : 'Вітаємо! Завдання виконано! (+50 XP)', false, {
              actionLabel: '↩️ Скасувати',
              onAction: performUndo
            });
            route();
          }
        }
      }),
      h('button', {
        type: 'button',
        class: 'btn',
        text: t.pinned ? '📌 Відкріпити' : '📌 Закріпити',
        onclick: () => { manager.togglePin(t.id); route(); }
      }),
      h('a', { class: 'btn', href: '#/edit/' + t.id, text: '✏️ Редагувати' }),
      h('button', { type: 'button', class: 'btn btn-danger', text: '🗑️ Видалити', onclick: () => doDelete(t, true) }),
      h('a', { class: 'btn', href: '#/', text: '🏠 На головну' })
    ]));

    main.appendChild(detailPanel);
  }

  /* ---------- Модальні вікна, Комплексний Експорт RS6 та Гарячі клавіші ---------- */
  function exportJSON() {
    const bundle = storage.exportFullSnapshot(manager.tasks.map((t) => t.toJSON()));
    SP.DOM.downloadFile(JSON.stringify(bundle, null, 2), 'studyplanner-rs6-bundle-v7.4.2-b731.json', 'application/json');
    toast('Повний пакет екосистеми v7.4.2 RS8 (.JSON) завантажено!', false);
  }
  function exportCSV() {
    SP.DOM.downloadFile(manager.exportCSV(), 'studyplanner-tasks-v7.4.2-rs6.csv', 'text/csv;charset=utf-8');
    toast('CSV-таблицю для Excel завантажено!', false);
  }
  function exportMD() {
    SP.DOM.downloadFile(manager.exportMarkdown(), 'studyplanner-plan-v7.4.2-rs6.md', 'text/markdown;charset=utf-8');
    toast('Markdown-звіт зі зведеною таблицею завантажено!', false);
  }
  function exportICS() {
    SP.DOM.downloadFile(manager.exportICS(), 'studyplanner-deadlines-v7.4.2-rs6.ics', 'text/calendar;charset=utf-8');
    toast('Календар дедлайнів .ICS завантажено!', false);
  }

  function initModalsAndShortcuts() {
    const lbClose = doc.getElementById('lightbox-close');
    const lbDlg = doc.getElementById('lightbox-dialog');
    if (lbClose && lbDlg) lbClose.addEventListener('click', () => lbDlg.close());

    const aboutDlg = doc.getElementById('about-dialog');
    const btnAbout = doc.getElementById('btn-about');
    const footerBtnAbout = doc.getElementById('footer-btn-about');
    const aboutClose = doc.getElementById('about-close');
    const aboutOk = doc.getElementById('about-ok');
    const btnReplaySplash = doc.getElementById('btn-replay-splash');
    const openAbout = () => { if (aboutDlg) aboutDlg.showModal(); };
    if (btnAbout) btnAbout.addEventListener('click', openAbout);
    if (footerBtnAbout) footerBtnAbout.addEventListener('click', openAbout);
    if (aboutClose && aboutDlg) aboutClose.addEventListener('click', () => aboutDlg.close());
    if (aboutOk && aboutDlg) aboutOk.addEventListener('click', () => aboutDlg.close());
    if (btnReplaySplash) {
      btnReplaySplash.addEventListener('click', () => {
        if (aboutDlg && aboutDlg.open) aboutDlg.close();
        if (SP.WelcomeSplash) SP.WelcomeSplash.replay();
      });
    }

    const mobDrawerBtn = doc.getElementById('mob-nav-drawer');
    if (mobDrawerBtn) {
      mobDrawerBtn.addEventListener('click', () => {
        if (SP.InteractiveHub) SP.InteractiveHub.openQuickDrawer();
      });
    }

    const backupDlg = doc.getElementById('backup-dialog');
    const btnBackup = doc.getElementById('btn-backup');
    const footerBtnBackup = doc.getElementById('footer-btn-backup');
    const backupClose = doc.getElementById('backup-close');
    const backupDone = doc.getElementById('backup-done');
    const btnExportJson = doc.getElementById('btn-export-download');
    const btnExportCsv = doc.getElementById('btn-export-csv');
    const btnExportMd = doc.getElementById('btn-export-md');
    const btnExportIcs = doc.getElementById('btn-export-ics');
    const btnImport = doc.getElementById('btn-import-run');
    const backupFileInput = doc.getElementById('backup-file-input');

    const openBackup = () => { if (backupDlg) backupDlg.showModal(); };
    if (btnBackup) btnBackup.addEventListener('click', openBackup);
    if (footerBtnBackup) footerBtnBackup.addEventListener('click', openBackup);
    if (backupClose && backupDlg) backupClose.addEventListener('click', () => backupDlg.close());
    if (backupDone && backupDlg) backupDone.addEventListener('click', () => backupDlg.close());

    if (btnExportJson) btnExportJson.addEventListener('click', exportJSON);
    if (btnExportCsv) btnExportCsv.addEventListener('click', exportCSV);
    if (btnExportMd) btnExportMd.addEventListener('click', exportMD);
    if (btnExportIcs) btnExportIcs.addEventListener('click', exportICS);

    if (btnImport && backupFileInput) {
      btnImport.addEventListener('click', () => {
        const file = backupFileInput.files && backupFileInput.files[0];
        if (!file) {
          toast('Оберіть JSON-файл для відновлення', true);
          return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
          const res = manager.importJSON(e.target.result);
          if (res.ok) {
            SP.DOM.fireConfetti(1800);
            toast(res.bundleRestored
              ? 'Повний пакет екосистеми RS6 (завдання + портфоліо + оцінки) відновлено!'
              : 'Завдання успішно відновлено з резервної копії!', false, {
              actionLabel: '↩️ Скасувати',
              onAction: performUndo
            });
            backupDlg.close();
            route();
          } else {
            toast(res.error, true);
          }
        };
        reader.readAsText(file);
      });
    }

    global.addEventListener('keydown', (e) => {
      const tgt = e.target;
      const inInput = Boolean(
        tgt && (
          ['INPUT', 'TEXTAREA', 'SELECT'].indexOf(tgt.tagName) !== -1 ||
          tgt.isContentEditable ||
          (tgt.closest && tgt.closest('[contenteditable="true"], .word-page-content, .word-shell'))
        )
      );

      if ((e.ctrlKey || e.metaKey) && !inInput && view.currentPage !== 'docs' && view.currentPage !== 'slides') {
        const k = e.key.toLowerCase();
        if (!e.shiftKey && (k === 'z' || k === 'я')) {
          if (manager.canUndo()) {
            e.preventDefault();
            performUndo();
          }
          return;
        }
        if (k === 'y' || k === 'н' || (e.shiftKey && (k === 'z' || k === 'я'))) {
          if (manager.canRedo()) {
            e.preventDefault();
            performRedo();
          }
          return;
        }
      }

      if (inInput || e.ctrlKey || e.metaKey || e.altKey) return;
      if (view.currentPage === 'docs' || view.currentPage === 'slides') return;

      if (e.key === '?') {
        // v7.3.7: «?» відкриває довідку гарячих клавіш (оболонка RS8); вікно «Про систему» — кнопка ℹ️
        if (!SP.Shell) { e.preventDefault(); openAbout(); }
      } else if (e.key === 'l' || e.key === 'L' || e.key === 'д' || e.key === 'Д') {
        e.preventDefault();
        global.location.hash = '#/teacher';
      } else if (e.key === 'o' || e.key === 'O' || e.key === 'щ' || e.key === 'Щ') {
        e.preventDefault();
        global.location.hash = '#/owner';
      } else if (e.key === 'p' || e.key === 'P' || e.key === 'з' || e.key === 'З') {
        e.preventDefault();
        global.location.hash = '#/portfolio';
      } else if (e.key === 'd' || e.key === 'D' || e.key === 'в' || e.key === 'В') {
        e.preventDefault();
        if (SP.InteractiveHub) SP.InteractiveHub.openQuickDrawer();
      } else if (e.key === 'z' || e.key === 'Z' || e.key === 'я' || e.key === 'Я') {
        e.preventDefault();
        if (SP.InteractiveHub) SP.InteractiveHub.openZenMode();
      } else if (e.key === 'f' || e.key === 'F' || e.key === 'а' || e.key === 'А') {
        e.preventDefault();
        global.location.hash = '#/flashcards';
      } else if (e.key === 't' || e.key === 'T' || e.key === 'е' || e.key === 'Е') {
        e.preventDefault();
        SP.ThemeEngine.cycleNextTheme();
      } else if (e.key === 'w' || e.key === 'W' || e.key === 'ц' || e.key === 'Ц') {
        e.preventDefault();
        SP.ThemeEngine.cycleVisualMode();
      } else if (e.key === 'v' || e.key === 'V' || e.key === 'м' || e.key === 'М') {
        e.preventDefault();
        cycleViewMode();
      } else if (e.key === 'g' || e.key === 'G' || e.key === 'п' || e.key === 'П') {
        e.preventDefault();
        global.location.hash = '#/grades';
      } else if (e.key === 'n' || e.key === 'N' || e.key === 'т' || e.key === 'Т') {
        e.preventDefault();
        global.location.hash = '#/new';
      } else if (e.key === 'a' || e.key === 'A' || e.key === 'ф' || e.key === 'Ф') {
        e.preventDefault();
        global.location.hash = '#/analytics';
      } else if (e.key === '/') {
        const qEl = doc.getElementById('f-query');
        if (qEl) {
          e.preventDefault();
          qEl.focus();
        }
      }
    });
  }

  /* ---------- Ініціалізація всіх підсистем v7.2 (build 721) RS6 ---------- */
  SP.ThemeEngine.init({ storage: storage, onRouteRefresh: route });
  SP.FocusHub.init({
    storage: storage,
    manager: manager,
    onSessionComplete: refreshDashboardWidgets,
    onTaskMutate: applyChange
  });
  if (SP.InteractiveHub) {
    SP.InteractiveHub.init({
      storage: storage,
      manager: manager,
      applyChange: applyChange,
      onWorkspaceMutate: refreshWorkspaceInPlace
    });
  }
  if (SP.WorkspaceDock) {
    SP.WorkspaceDock.init({ storage: storage, manager: manager });
    const ecoMount = doc.getElementById('bottom-ecosystem-mount');
    if (ecoMount) {
      ecoMount.appendChild(SP.WorkspaceDock.buildBottomEcosystemHub());
    }
  }
  SP.CommandPalette.init({
    manager: manager,
    storage: storage,
    switchView: switchView,
    performUndo: performUndo,
    performRedo: performRedo,
    exportICS: exportICS,
    exportJSON: exportJSON,
    exportCSV: exportCSV,
    onTemplateCreated: (res, lbl) => {
      SP.DOM.fireConfetti(1400);
      applyChange(res, 'Шаблон «' + lbl + '» додано до плану! 🚀');
      global.location.hash = '#/';
    }
  });
  initModalsAndShortcuts();
  if (SP.DevConsole) {
    SP.DevConsole.init({ storage: storage, manager: manager });
  }
  if (SP.WelcomeSplash) {
    SP.WelcomeSplash.init({ manager: manager, storage: storage });
  }

  SP.appRoute = route;
  global.addEventListener('hashchange', () => { if (SP.Transition) SP.Transition.run(route, 'page'); else route(); });
  // v7.2.9: стартова сторінка з Центру налаштувань
  try {
    const sp = SP.Prefs ? SP.Prefs.get('ui.startPage') : '';
    if (sp && (!global.location.hash || global.location.hash === '#/' || global.location.hash === '#')) global.history.replaceState(null, '', '#/' + sp);
  } catch (e) {}
  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', route);
  } else {
    route();
  }
})(window);
