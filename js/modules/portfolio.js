/**
 * modules/portfolio.js — [UI Subsystem] Флагманське Інтерактивне Портфоліо, Радар Компетенцій та CV-Студія (#/portfolio).
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41, власник проєкту StudyPlanner, CEO @MaxNT_Official).
 * Можливості:
 * - Bento-профіль автора/студента з синхронізацією живих метрик StudyPlanner (GPA ECTS, виконані завдання, XP-ранг, фокус-години).
 * - Векторний 6-осьовий SVG-радар компетенцій (Competency Web) із живим інтерактивним калібруванням навичок.
 * - Вітрина проєктів із фільтрацією за категоріями, пошуком, обраними кейсами (Featured), модальним розбором архітектури (Case Study) та імпортом із виконаних завдань.
 * - Зала динамічних трофеїв RS6 + таймлайн сертифікатів та академічних відзнак.
 * - Вбудований режим «📄 Резюме / CV (A4)» для друку в PDF, генератор автономного HTML-сайту портфоліо та експорт у Markdown / JSON.
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;

  const CATEGORIES = Object.freeze({
    all: { id: 'all', label: '🌐 Усі проєкти' },
    web: { id: 'web', label: '💻 Web & UI/UX' },
    python: { id: 'python', label: '🐍 Python & Аналітика' },
    science: { id: 'science', label: '🔬 Наука & Математика' },
    design: { id: 'design', label: '🎨 Дизайн-системи' }
  });

  const DEFAULT_PORTFOLIO = Object.freeze({
    profile: {
      fullName: 'Максим Ковалишин',
      initials: 'МК',
      avatarUrl: 'img/avatars/author-kovalyshyn.jpg',
      role: 'Студент групи К-41 • Власник проєкту StudyPlanner • CEO @MaxNT_Official',
      institution: 'Спеціальність «Комп’ютерні науки» • Група К-41 • 2026',
      location: 'Україна • Full-Stack Web & Python R&D',
      availability: '🟢 Відкритий до ІТ-проєктів, олімпіад, досліджень та співпраці',
      bio: 'Студент групи К-41, власник та головний архітектор проєкту StudyPlanner v7.4.2 (build 754) RS8. Проєктую швидкісні модульні вебплатформи з плавністю 60+ FPS, алгоритмічні системи на Python 3 та людиноцентричні освітні екосистеми для студентів і викладачів.',
      github: 'github.com/maksym-kovalyshyn/StudyPlanner-RS6',
      email: 'maxkovalyshyn2017@gmail.com',
      telegram: '@MaxNT_Official',
      motto: 'Інженерна точність, чиста архітектура без зайвих залежностей та максимальна продуктивність.'
    },
    radar: [
      { id: 'r-web', label: 'Frontend (HTML/CSS/JS)', value: 96 },
      { id: 'r-py', label: 'Python 3 & API', value: 91 },
      { id: 'r-ui', label: 'UI/UX & Bento Дизайн', value: 94 },
      { id: 'r-alg', label: 'Алгоритми O(1)', value: 90 },
      { id: 'r-math', label: 'Математика & Дані', value: 92 },
      { id: 'r-arch', label: 'Архітектура систем', value: 95 }
    ],
    skills: [
      { id: 'sk-1', name: 'JavaScript (ES6+, OOP, DOM, Web Audio, Canvas)', group: 'Web & Frontend', level: 96 },
      { id: 'sk-2', name: 'HTML5 Семантика, Доступність WCAG & SVG Візуалізація', group: 'Web & Frontend', level: 97 },
      { id: 'sk-3', name: 'CSS3 Grid/Bento, Glassmorphism, 60+ FPS GPU Анімації', group: 'Web & Frontend', level: 95 },
      { id: 'sk-4', name: 'Python 3 (HTTP/REST Server, Gzip, Статистика, CLI)', group: 'Python & Алгоритми', level: 91 },
      { id: 'sk-5', name: 'Структури даних (Map O(1), Делегування подій, Undo/Redo)', group: 'Python & Алгоритми', level: 93 },
      { id: 'sk-6', name: 'Математичне моделювання, Аналітика ECTS & Візуалізація', group: 'Наука & Проєктування', level: 90 }
    ],
    projects: [
      {
        id: 'prj-rs6',
        title: 'StudyPlanner v7.1 (build 712) RS6 — Інтелектуальна освітня екосистема',
        category: 'web',
        year: '2026',
        status: 'Флагманський реліз',
        featured: true,
        cover: 'img/web/hero-rs3.jpg',
        metrics: '15 JS-модулів • 18 тем • 60+ FPS Zero-Lag',
        summary: 'Повномасштабна модульна SPA-платформа планування навчання, обліку кредитів ECTS/GPA, інтерактивної SVG-аналітики, трекінгу звичок та керування портфоліо без зовнішніх фреймворків.',
        tech: ['HTML5', 'CSS3 Bento', 'JavaScript OOP', 'SVG Charts', 'Web Audio API'],
        highlights: [
          'Трирівнева модульна архітектура з індексацією Map O(1) та делегуванням подій SmartGrid RS6',
          'Векторні сплайн-графіки, теплова карта активності, 6-осьовий радар компетенцій та Матриця Ейзенхауера',
          'Повна автономність у режимі file:// та безшовна синхронізація з локальним Python REST-сервером'
        ],
        routeLink: '#/'
      },
      {
        id: 'prj-python',
        title: 'StudyPlanner Python RS6 Engine — REST-сервер, Gzip та Аналітика',
        category: 'python',
        year: '2026',
        status: 'Production Ready',
        featured: true,
        cover: 'img/web/wall-cybergrid.jpg',
        metrics: 'Python 3 Stdlib • Gzip ~72% • Порт 8712',
        summary: 'Багатопотоковий локальний сервер і CLI-інструментарій на чистому Python 3 для синхронізації бази даних, статистичного прогнозування стипендії ECTS та аудиту розмірів вебзбірки.',
        tech: ['Python 3', 'ThreadingHTTPServer', 'Gzip & ETag', 'JSON DB', 'CLI Auditor'],
        highlights: [
          'Автоматичне Gzip-стиснення статичних ресурсів та ETag-кешування для миттєвого завантаження',
          'Алгоритм Shortest-Slack-First для ранжування навчальних дедлайнів за вагою кредитів ECTS',
          'CLI-оптимізатор коду з розрахунком коефіцієнтів стиснення HTML, CSS, JS та SVG'
        ],
        routeLink: '#/analytics'
      },
      {
        id: 'prj-smartgrid',
        title: 'SmartGrid RS6 — Високошвидкісна інтерактивна таблична система',
        category: 'web',
        year: '2026',
        status: 'Впроваджено',
        featured: true,
        cover: 'img/web/photo-code.jpg',
        metrics: '0 Layout Thrashing • Shift+Select • MD/CSV',
        summary: 'Табличний компонент нового покоління з миттєвим додаванням рядків, inline-редагуванням подвійним кліком, розгортанням підзавдань, групуванням та пакетними операціями.',
        tech: ['DOM Fragment', 'Event Delegation', 'Responsive Cards', 'CSV UTF-8 BOM'],
        highlights: [
          'Один делегований слухач подій на tbody замість сотень окремих замикань',
          'Масовий зсув дедлайнів (+1/+3/+7 днів), пакетна зміна пріоритетів та копіювання у Markdown',
          'Бездоганна адаптація у мобільні картки на екранах смартфонів'
        ],
        routeLink: '#/?view=table'
      },
      {
        id: 'prj-chameleon',
        title: 'Chameleon Theme Studio — Алгоритмічний конструктор палітр',
        category: 'design',
        year: '2026',
        status: 'Активний модуль',
        featured: false,
        cover: 'img/web/photo-art.jpg',
        metrics: '18 Тем • 30 HD Шпалер • Canvas RGB',
        summary: 'Студія візуальної персоналізації з аналізом пікселів фотографій на HTML5 Canvas для автоматичної побудови контрастних світлих і темних колірних схем.',
        tech: ['HTML5 Canvas', 'CSS Variables', 'Zero-Overdraw Blur', 'Color Theory'],
        highlights: [
          'Виділення домінантних та акцентних відтінків зображення за насиченістю й освітленістю',
          'Дворежимний рендеринг: плавний GPU Smooth (60+ FPS) та миттєвий Turbo Mode'
        ],
        routeLink: '#/themes'
      },
      {
        id: 'prj-fourier',
        title: 'Чисельний аналіз кратних інтегралів та гармонік Фур’є',
        category: 'science',
        year: '2026',
        status: 'Науковий кейс',
        featured: false,
        cover: 'img/web/photo-math.jpg',
        metrics: 'Точність 10⁻⁶ • Візуалізація рядів',
        summary: 'Комплексна розрахунково-дослідницька робота з моделювання тригонометричних рядів Фур’є, обчислення потоку векторних полів та візуалізації поверхонь.',
        tech: ['Вища математика', 'Python Math', 'Векторний аналіз', 'SVG Графіка'],
        highlights: [
          'Автоматизована перевірка формули Остроградського — Гаусса на контрольних областях',
          'Наочна побудова часткових сум ряду Фур’є для періодичних сигналів'
        ],
        routeLink: '#/grades'
      },
      {
        id: 'prj-exoplanets',
        title: 'Дослідження світності зір та параметрів екзопланет',
        category: 'science',
        year: '2026',
        status: 'Презентація',
        featured: false,
        cover: 'img/web/photo-astronomy.jpg',
        metrics: 'Діаграма Г-Р • Астрометрія',
        summary: 'Аналітичний огляд спектральних класів зір за діаграмою Герцшпрунга — Рассела з розрахунком абсолютних зоряних величин та орбітальних зон.',
        tech: ['Астрофізика', 'Аналіз даних', '3D Флеш-картки', 'Візуалізація'],
        highlights: [
          'Систематизація астрофізичних констант та формул у інтерактивній колоді самоперевірки'
        ],
        routeLink: '#/flashcards'
      }
    ],
    certificates: [
      {
        id: 'cert-1',
        year: '2026',
        icon: '🏆',
        title: 'Авторський реліз платформи StudyPlanner v7.1 (build 712) RS6',
        issuer: 'Індивідуальний інженерний проєкт (Варіант 6 • Full-Stack Web + Python)',
        badge: 'Відзнака архітектури'
      },
      {
        id: 'cert-2',
        year: '2026',
        icon: '🎓',
        title: 'Високий академічний рейтинг успішності за шкалою ECTS (GPA 3.85+)',
        issuer: 'Семестровий підсумок провідних ІТ та математичних дисциплін',
        badge: 'Підвищений рейтинг'
      },
      {
        id: 'cert-3',
        year: '2026',
        icon: '🐍',
        title: 'Python 3 Software Engineering, Data Analytics & Web Optimization',
        issuer: 'Програма поглибленої алгоритмічної та серверної підготовки',
        badge: 'Honors Certificate'
      },
      {
        id: 'cert-4',
        year: '2025',
        icon: '🎨',
        title: 'Сучасні дизайн-системи інтерфейсів, Bento UI та доступність WCAG 2.1',
        issuer: 'Курс людиноцентричного проєктування вебзастосунків',
        badge: 'UI/UX Mastery'
      }
    ]
  });

  const viewState = {
    subTab: 'showcase', // 'showcase' | 'cv' | 'studio'
    catFilter: 'all',
    searchQuery: '',
    featuredOnly: false,
    activeCaseId: null
  };

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULT_PORTFOLIO));
  }

  function getData(storage) {
    let saved = storage ? storage.getPortfolio() : null;
    if (!saved || !saved.profile || !Array.isArray(saved.projects)) {
      saved = cloneDefaults();
      if (storage) storage.setPortfolio(saved);
    }
    if (!Array.isArray(saved.radar) || saved.radar.length < 3) {
      saved.radar = cloneDefaults().radar;
    }
    if (!saved.profile.avatarUrl) saved.profile.avatarUrl = 'img/avatars/author-kovalyshyn.jpg';
    if (saved.profile.email === 'maksym.kovalyshyn@studyplanner.local') saved.profile.email = 'maxkovalyshyn2017@gmail.com';
    if (saved.profile.telegram === '@maksym_kovalyshyn') saved.profile.telegram = '@MaxNT_Official';
    if (saved.profile.role && saved.profile.role.indexOf('К-41') === -1) {
      saved.profile.role = 'Студент групи К-41 • Власник проєкту StudyPlanner • CEO @MaxNT_Official';
    }
    if (!Array.isArray(saved.skills)) saved.skills = cloneDefaults().skills;
    if (!Array.isArray(saved.certificates)) saved.certificates = cloneDefaults().certificates;
    return saved;
  }

  function getProjectsCount(storage) {
    return getData(storage).projects.length;
  }

  /** Обчислення динамічних трофеїв і загального Індексу потужності портфоліо (0..100) */
  function computeAchievementsAndScore(storage, manager) {
    const data = getData(storage);
    const today = SP.todayISO ? SP.todayISO() : '';
    const pomo = storage.getPomoStats();
    const mastered = SP.FlashcardsView ? SP.FlashcardsView.getMasteredCount(storage) : 0;
    const courses = SP.GradebookView ? SP.GradebookView.getCourses(storage) : [];
    const gradeSum = SP.GradebookView ? SP.GradebookView.computeSummary(courses) : { avgScore: 0, gpa: '0.00' };
    const habitStats = storage.getHabitStats ? storage.getHabitStats(today) : { streak: 0, totalChecks: 0 };
    const taskStats = manager ? manager.getStats(today, {
      pomoSessions: pomo.sessions,
      masteredCards: mastered,
      passedCourses: SP.GradebookView ? SP.GradebookView.getPassedCount(storage) : 0,
      portfolioProjects: data.projects.length,
      habitChecks: habitStats.totalChecks,
      streak: habitStats.streak
    }) : { done: 0, total: 0, xp: 0, rankTitle: 'Новачок' };

    const trophies = [
      {
        id: 'tr-arch',
        icon: '👑',
        title: 'Архітектор RS6',
        desc: 'Оформлено 5+ проєктів у вітрині Портфоліо',
        unlocked: data.projects.length >= 5
      },
      {
        id: 'tr-ects',
        icon: '🎓',
        title: 'Еліта ECTS (GPA ≥ 3.5)',
        desc: 'Середній бал GPA у журналі оцінок 3.50 або вище',
        unlocked: Number(gradeSum.gpa) >= 3.5
      },
      {
        id: 'tr-done',
        icon: '✅',
        title: 'Підкорювач дедлайнів',
        desc: 'Успішно виконано щонайменше 3 навчальні завдання',
        unlocked: taskStats.done >= 3
      },
      {
        id: 'tr-pomo',
        icon: '⏱️',
        title: 'Майстер глибокого фокусу',
        desc: 'Проведено 3+ фокус-сесій Pomodoro',
        unlocked: pomo.sessions >= 3
      },
      {
        id: 'tr-cards',
        icon: '🧠',
        title: 'Ерудит пам’яті',
        desc: 'Засвоєно 2+ флеш-картки у 3D-тренажері',
        unlocked: mastered >= 2
      },
      {
        id: 'tr-poly',
        icon: '🐍',
        title: 'Full-Stack Web + Python',
        desc: 'Компетенції Web та Python прокачані понад 85%',
        unlocked: data.radar.some((r) => r.value >= 85)
      }
    ];

    const unlockedCount = trophies.filter((t) => t.unlocked).length;
    const avgRadar = data.radar.reduce((acc, r) => acc + (Number(r.value) || 0), 0) / Math.max(1, data.radar.length);
    const prjScore = Math.min(30, data.projects.length * 5);
    const certScore = Math.min(16, data.certificates.length * 4);
    const radarScore = Math.round(avgRadar * 0.34);
    const trophyScore = Math.round((unlockedCount / trophies.length) * 20);
    const totalScore = Math.min(100, prjScore + certScore + radarScore + trophyScore);

    return {
      score: totalScore,
      avgRadar: Math.round(avgRadar),
      trophies: trophies,
      unlockedCount: unlockedCount,
      gradeSum: gradeSum,
      taskStats: taskStats,
      pomo: pomo,
      habitStats: habitStats
    };
  }

  /** Побудова чистого векторного багатокутника SVG-радара компетенцій (6 осей) */
  function buildRadarSvg(axes, sizePx) {
    const svgEl = SP.DOM.svgEl;
    const size = sizePx || 300;
    const cx = size / 2;
    const cy = size / 2;
    const maxR = size * 0.34;
    const n = axes.length;

    const pointAt = (idx, ratio) => {
      const angle = (Math.PI * 2 * idx) / n - Math.PI / 2;
      return {
        x: cx + Math.cos(angle) * maxR * ratio,
        y: cy + Math.sin(angle) * maxR * ratio
      };
    };

    const children = [];

    // Концентричні рівні сітки (25%, 50%, 75%, 100%)
    [0.25, 0.5, 0.75, 1].forEach((lvl) => {
      const pts = axes.map((_, i) => {
        const p = pointAt(i, lvl);
        return p.x.toFixed(1) + ',' + p.y.toFixed(1);
      }).join(' ');
      children.push(svgEl('polygon', {
        points: pts,
        fill: lvl === 1 ? 'rgba(37, 99, 235, 0.04)' : 'none',
        stroke: 'rgba(148, 163, 184, 0.32)',
        'stroke-width': lvl === 1 ? '1.4' : '1',
        'stroke-dasharray': lvl < 1 ? '3 3' : ''
      }));
    });

    // Осі від центру та підписи
    axes.forEach((ax, i) => {
      const outer = pointAt(i, 1);
      children.push(svgEl('line', {
        x1: String(cx),
        y1: String(cy),
        x2: outer.x.toFixed(1),
        y2: outer.y.toFixed(1),
        stroke: 'rgba(148, 163, 184, 0.35)',
        'stroke-width': '1'
      }));

      const lblPos = pointAt(i, 1.24);
      const anchor = Math.abs(lblPos.x - cx) < 12 ? 'middle' : (lblPos.x > cx ? 'start' : 'end');
      const shortLbl = ax.label.length > 18 ? ax.label.slice(0, 17) + '…' : ax.label;

      children.push(svgEl('text', {
        x: lblPos.x.toFixed(1),
        y: (lblPos.y - 3).toFixed(1),
        'text-anchor': anchor,
        fill: 'currentColor',
        'font-size': '10.5',
        'font-weight': '800'
      }, [shortLbl]));

      children.push(svgEl('text', {
        x: lblPos.x.toFixed(1),
        y: (lblPos.y + 10).toFixed(1),
        'text-anchor': anchor,
        fill: 'var(--primary)',
        'font-size': '10',
        'font-weight': '900'
      }, [ax.value + '%']));
    });

    // Активний полігон компетенцій користувача
    const valPts = axes.map((ax, i) => {
      const ratio = Math.max(0.08, Math.min(1, (Number(ax.value) || 0) / 100));
      const p = pointAt(i, ratio);
      return p.x.toFixed(1) + ',' + p.y.toFixed(1);
    }).join(' ');

    children.push(svgEl('polygon', {
      points: valPts,
      fill: 'var(--primary-light)',
      stroke: 'var(--primary)',
      'stroke-width': '2.6',
      'stroke-linejoin': 'round'
    }));

    // Точки вершин із підказками
    axes.forEach((ax, i) => {
      const ratio = Math.max(0.08, Math.min(1, (Number(ax.value) || 0) / 100));
      const p = pointAt(i, ratio);
      const dot = svgEl('circle', {
        cx: p.x.toFixed(1),
        cy: p.y.toFixed(1),
        r: '4.6',
        fill: 'var(--primary)',
        stroke: '#ffffff',
        'stroke-width': '1.8'
      }, [
        svgEl('title', {}, [ax.label + ': ' + ax.value + '%'])
      ]);
      children.push(dot);
    });

    return svgEl('svg', {
      viewBox: '0 0 ' + size + ' ' + size,
      class: 'portfolio-radar-svg',
      role: 'img',
      'aria-label': 'Радар професійних та академічних компетенцій'
    }, children);
  }

  /** Генерація повністю автономного HTML-файлу сучасного портфоліо / CV */
  function generateStandaloneHtml(data, meta) {
    const esc = SP.Validator.escapeHtml;
    const p = data.profile;
    const skillsHtml = data.skills.map((s) =>
      '<div class="sk"><div class="sk-top"><strong>' + esc(s.name) + '</strong><span>' + esc(s.level) + '%</span></div>' +
      '<div class="bar"><div class="fill" style="width:' + Math.min(100, Number(s.level) || 80) + '%"></div></div></div>'
    ).join('');

    const prjHtml = data.projects.map((pr) =>
      '<article class="card">' +
      '<div class="meta"><span>' + esc(pr.year) + ' • ' + esc(pr.status) + '</span><strong>' + esc(pr.metrics || '') + '</strong></div>' +
      '<h3>' + esc(pr.title) + '</h3>' +
      '<p>' + esc(pr.summary) + '</p>' +
      '<div class="tags">' + (pr.tech || []).map((t) => '<span class="tag">' + esc(t) + '</span>').join('') + '</div>' +
      '</article>'
    ).join('');

    const certHtml = data.certificates.map((c) =>
      '<li><strong>' + esc(c.icon || '🏅') + ' ' + esc(c.title) + '</strong> (' + esc(c.year) + ') — ' + esc(c.issuer) + '</li>'
    ).join('');

    return [
      '<!DOCTYPE html>',
      '<html lang="uk"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
      '<title>Портфоліо & CV — ' + esc(p.fullName) + ' | StudyPlanner v7.1 RS6</title>',
      '<style>',
      'body{margin:0;font-family:Inter,system-ui,-apple-system,sans-serif;background:#0b1120;color:#f1f5f9;line-height:1.55;padding:32px 18px;}',
      '.wrap{max-width:1040px;margin:0 auto;}',
      '.hero{background:linear-gradient(135deg,#1e293b,#0f172a);border:1px solid rgba(59,130,246,.4);border-radius:22px;padding:28px;margin-bottom:24px;box-shadow:0 18px 40px rgba(0,0,0,.45);}',
      'h1{margin:0 0 6px;font-size:2rem;}h2{border-bottom:1px solid rgba(148,163,184,.25);padding-bottom:8px;margin-top:26px;}',
      '.role{color:#60a5fa;font-weight:700;font-size:1.05rem;margin-bottom:10px;}',
      '.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-top:18px;}',
      '.kpi{background:rgba(15,23,42,.75);border:1px solid rgba(148,163,184,.25);border-radius:14px;padding:12px 14px;}',
      '.kpi strong{display:block;font-size:1.4rem;color:#34d399;}',
      '.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;}',
      '.card{background:#1e293b;border:1px solid rgba(148,163,184,.24);border-radius:16px;padding:18px;}',
      '.card h3{margin:6px 0 8px;font-size:1.08rem;color:#f8fafc;}',
      '.meta{display:flex;justify-content:space-between;font-size:.78rem;color:#94a3b8;}',
      '.tags{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;}.tag{font-size:.74rem;padding:3px 9px;border-radius:999px;background:rgba(59,130,246,.18);color:#93c5fd;}',
      '.sk{margin-bottom:10px;}.sk-top{display:flex;justify-content:space-between;font-size:.88rem;margin-bottom:4px;}',
      '.bar{height:8px;background:#0f172a;border-radius:99px;overflow:hidden;}.fill{height:100%;background:linear-gradient(90deg,#3b82f6,#10b981);}',
      'footer{margin-top:34px;text-align:center;color:#94a3b8;font-size:.82rem;}',
      '@media print{body{background:#fff;color:#000;padding:0;}.hero,.card,.kpi{background:#fff;color:#000;border-color:#ccc;box-shadow:none;}}',
      '</style></head><body><div class="wrap">',
      '<section class="hero">',
      '<div style="font-size:.8rem;color:#34d399;font-weight:800;margin-bottom:6px;">' + esc(p.availability) + '</div>',
      '<h1>' + esc(p.fullName) + '</h1>',
      '<div class="role">' + esc(p.role) + '</div>',
      '<p style="color:#cbd5e1;margin:0 0 10px;">' + esc(p.bio) + '</p>',
      '<div style="font-size:.86rem;color:#94a3b8;">🏛️ ' + esc(p.institution) + ' • 📍 ' + esc(p.location) + ' • 💻 ' + esc(p.github) + '</div>',
      '<div class="kpis">',
      '<div class="kpi"><strong>' + meta.score + ' / 100</strong><span>Індекс Портфоліо RS6</span></div>',
      '<div class="kpi"><strong>' + meta.gradeSum.gpa + ' (' + meta.gradeSum.avgScore + ')</strong><span>Академічний GPA / ECTS</span></div>',
      '<div class="kpi"><strong>' + data.projects.length + ' кейсів</strong><span>Реалізовані проєкти</span></div>',
      '<div class="kpi"><strong>' + meta.taskStats.xp + ' XP</strong><span>' + esc(meta.taskStats.rankTitle) + '</span></div>',
      '</div></section>',
      '<h2>🛠️ Ключові технічні компетенції</h2><div>' + skillsHtml + '</div>',
      '<h2>🚀 Вибрані проєкти та дослідження</h2><div class="grid">' + prjHtml + '</div>',
      '<h2>🏅 Сертифікати та відзнаки</h2><ul>' + certHtml + '</ul>',
      '<footer>Згенеровано у StudyPlanner v7.1 (build 712) RS6 • © 2026 ' + esc(p.fullName) + '</footer>',
      '</div></body></html>'
    ].join('\n');
  }

  function generateMarkdownCv(data, meta) {
    const p = data.profile;
    const lines = [
      '# 💼 Портфоліо та CV — ' + p.fullName,
      '',
      '**Спеціалізація:** ' + p.role,
      '**Заклад / Напрям:** ' + p.institution,
      '**Статус:** ' + p.availability,
      '**Контакти:** `' + p.email + '` • `' + p.github + '` • `' + p.telegram + '`',
      '',
      '> ' + p.bio,
      '',
      '## 📊 Ключові показники StudyPlanner v7.1 RS6',
      '- **Індекс готовності портфоліо:** ' + meta.score + '/100',
      '- **Академічний рейтинг GPA / ECTS:** ' + meta.gradeSum.gpa + ' / 4.00 (середній бал: ' + meta.gradeSum.avgScore + ')',
      '- **Академічний ранг:** ' + meta.taskStats.rankTitle + ' (' + meta.taskStats.xp + ' XP)',
      '',
      '## 🛠️ Технічні навички'
    ];
    data.skills.forEach((s) => {
      lines.push('- **' + s.name + '** — `' + s.level + '%` (' + s.group + ')');
    });
    lines.push('');
    lines.push('## 🚀 Проєкти та інженерні кейси');
    data.projects.forEach((pr, idx) => {
      lines.push('### ' + (idx + 1) + '. ' + pr.title + ' (' + pr.year + ')');
      lines.push('- **Статус:** ' + pr.status + ' | **Метрики:** ' + (pr.metrics || '—'));
      lines.push('- **Технології:** ' + (pr.tech || []).map((t) => '`' + t + '`').join(', '));
      lines.push('- **Опис:** ' + pr.summary);
      lines.push('');
    });
    lines.push('## 🏅 Сертифікати та досягнення');
    data.certificates.forEach((c) => {
      lines.push('- ' + (c.icon || '🏅') + ' **' + c.title + '** (' + c.year + ', ' + c.issuer + ')');
    });
    return lines.join('\n');
  }

  /** Головний рендер сторінки #/portfolio */
  function render(container, opts) {
    const h = SP.DOM.h;
    const fragment = SP.DOM.fragment;
    const badge = SP.DOM.badge;
    const toast = SP.DOM.toast;

    const storage = opts.storage;
    const manager = opts.manager;
    const refresh = opts.onRouteRefresh;

    const data = getData(storage);
    const meta = computeAchievementsAndScore(storage, manager);
    const prof = data.profile;

    function persist(msg) {
      storage.setPortfolio(data);
      if (msg) toast(msg, false);
    }

    /* ---------- Шапка розділу Портфоліо з перемикачем режимів ---------- */
    const subTabs = [
      { id: 'showcase', label: '🌟 Вітрина Портфоліо' },
      { id: 'cv', label: '📄 Резюме / CV (A4)' },
      { id: 'studio', label: '⚙️ Конструктор & Проєкти' }
    ];

    const modeSwitch = h('div', { class: 'view-switcher', role: 'tablist', 'aria-label': 'Режими портфоліо' },
      subTabs.map((tb) => h('button', {
        type: 'button',
        class: 'view-btn' + (viewState.subTab === tb.id ? ' active' : ''),
        text: tb.label,
        onclick: () => {
          viewState.subTab = tb.id;
          refresh();
        }
      }))
    );

    container.appendChild(h('div', { class: 'portfolio-top-bar' }, [
      h('div', {}, [
        h('h1', { style: 'margin:0;' }, [
          '💼 Інтерактивне Портфоліо та CV-Студія ',
          h('span', { class: 'badge-version', text: 'v7.4.2 RS8 • build 754' })
        ]),
        h('p', { style: 'margin:4px 0 0; font-size:0.88rem; color:var(--muted); font-weight:600;', text: 'Професійна вітрина проєктів, векторний радар компетенцій, динамічні трофеї та генератор резюме' })
      ]),
      h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap; align-items:center;' }, [
        modeSwitch,
        h('button', {
          type: 'button',
          class: 'btn btn-small btn-primary',
          title: 'Завантажити готовий автономний HTML-сайт вашого портфоліо',
          text: '🌐 Експорт .HTML',
          onclick: () => {
            const htmlDoc = generateStandaloneHtml(data, meta);
            SP.DOM.downloadFile(htmlDoc, 'portfolio-maksym-kovalyshyn-rs6.html', 'text/html;charset=utf-8');
            SP.DOM.fireConfetti(1500);
            toast('Автономний HTML-сайт портфоліо згенеровано та завантажено! 🌐', false);
          }
        })
      ])
    ]));

    /* ======================================================================
       РЕЖИМ 2: ЧИСТЕ ВИКОНАВЧЕ РЕЗЮМЕ / CV (A4 PRINT-READY)
       ====================================================================== */
    if (viewState.subTab === 'cv') {
      const cvSheet = h('section', { class: 'cv-a4-sheet', 'aria-label': 'Друкована форма резюме CV' }, [
        h('div', { class: 'cv-sheet-toolbar no-print' }, [
          h('div', { style: 'display:flex; align-items:center; gap:8px; flex-wrap:wrap;' }, [
            badge('badge-DONE', '📄 Формат A4 Ready'),
            h('span', { style: 'font-size:0.84rem; color:var(--text-secondary); font-weight:600;', text: 'Натисніть «Друкувати PDF», щоб зберегти ідеальне резюме через діалог браузера.' })
          ]),
          h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap;' }, [
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              text: '📋 Копіювати MD',
              onclick: () => {
                SP.DOM.copyText(generateMarkdownCv(data, meta)).then((ok) => {
                  toast(ok ? 'Резюме скопійовано у форматі Markdown! 📋' : 'Помилка копіювання', !ok);
                });
              }
            }),
            h('button', {
              type: 'button',
              class: 'btn btn-small btn-primary',
              text: '🖨️ Друкувати / Зберегти в PDF',
              onclick: () => global.print()
            })
          ])
        ]),

        h('header', { class: 'cv-header' }, [
          h('div', { class: 'cv-header-main' }, [
            h('div', { class: 'avatar-luxury-frame frame-royal-cyan avatar-size-sm' }, [
              h('div', { class: 'avatar-luxury-ring' }),
              h('img', { src: prof.avatarUrl || 'img/avatars/author-kovalyshyn.jpg', alt: prof.fullName, class: 'avatar-luxury-img' })
            ]),
            h('div', {}, [
              h('h2', { class: 'cv-name', text: prof.fullName }),
              h('div', { class: 'cv-role', text: prof.role }),
              h('div', { class: 'cv-submeta', text: prof.institution + ' • ' + prof.location })
            ])
          ]),
          h('div', { class: 'cv-contacts-box' }, [
            h('div', { text: '📧 ' + prof.email }),
            h('div', { text: '💻 ' + prof.github }),
            h('div', { text: '✈️ ' + prof.telegram }),
            h('div', { style: 'color:var(--ok); font-weight:800;', text: '🎓 GPA: ' + meta.gradeSum.gpa + ' / 4.00 (' + meta.gradeSum.avgScore + ' б.)' })
          ])
        ]),

        h('p', { class: 'cv-summary-text', text: prof.bio }),

        h('div', { class: 'cv-two-col' }, [
          h('div', { class: 'cv-col-main' }, [
            h('h3', { class: 'cv-sec-title', text: '🚀 Ключові інженерні та дослідницькі проєкти' }),
            h('div', { class: 'cv-projects-list' }, data.projects.map((pr) =>
              h('div', { class: 'cv-prj-item' }, [
                h('div', { style: 'display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;' }, [
                  h('strong', { style: 'font-size:0.98rem;', text: pr.title }),
                  h('span', { style: 'font-size:0.8rem; color:var(--primary); font-weight:800;', text: pr.year + ' • ' + (pr.metrics || pr.status) })
                ]),
                h('p', { style: 'margin:4px 0 6px; font-size:0.86rem; color:var(--text-secondary);', text: pr.summary }),
                h('div', { style: 'font-size:0.78rem; color:var(--muted); font-weight:700;', text: 'Стек: ' + (pr.tech || []).join(' • ') })
              ])
            ))
          ]),
          h('aside', { class: 'cv-col-side' }, [
            h('h3', { class: 'cv-sec-title', text: '🛠️ Навички та технології' }),
            h('div', { style: 'display:flex; flex-direction:column; gap:9px; margin-bottom:18px;' }, data.skills.map((s) =>
              h('div', {}, [
                h('div', { style: 'display:flex; justify-content:space-between; font-size:0.81rem; font-weight:750; margin-bottom:3px;' }, [
                  h('span', { text: s.name }),
                  h('span', { style: 'color:var(--primary);', text: s.level + '%' })
                ]),
                h('div', { class: 'subject-stat-bar', style: 'height:7px;' }, [
                  h('div', { class: 'subject-stat-fill', style: 'width:' + s.level + '%;' })
                ])
              ])
            )),
            h('h3', { class: 'cv-sec-title', text: '🏅 Відзнаки та сертифікати' }),
            h('div', { style: 'display:flex; flex-direction:column; gap:10px;' }, data.certificates.map((c) =>
              h('div', { class: 'cv-cert-item' }, [
                h('strong', { style: 'display:block; font-size:0.84rem;', text: (c.icon || '🏅') + ' ' + c.title }),
                h('span', { style: 'font-size:0.77rem; color:var(--muted);', text: c.year + ' • ' + c.issuer })
              ])
            ))
          ])
        ])
      ]);

      container.appendChild(cvSheet);
      return;
    }

    /* ======================================================================
       РЕЖИМ 3: КОНСТРУКТОР ПОРТФОЛІО (РЕДАГУВАННЯ ПРОФІЛЮ, ПРОЄКТІВ, РАДАРА)
       ====================================================================== */
    if (viewState.subTab === 'studio') {
      const fName = h('input', { type: 'text', value: prof.fullName });
      const fRole = h('input', { type: 'text', value: prof.role });
      const fInst = h('input', { type: 'text', value: prof.institution });
      const fAvail = h('input', { type: 'text', value: prof.availability });
      const fGithub = h('input', { type: 'text', value: prof.github });
      const fEmail = h('input', { type: 'text', value: prof.email });
      const fBio = h('textarea', { style: 'min-height:82px;' });
      fBio.value = prof.bio;

      const profileEditor = h('section', { class: 'panel' }, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;' }, [
          h('h2', { style: 'margin:0;', text: '👤 Редагування профілю автора / студента' }),
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            text: '🔄 Відновити еталон RS6',
            onclick: () => {
              storage.setPortfolio(cloneDefaults());
              toast('Портфоліо відновлено до еталонного набору v7.1 RS6!', false);
              refresh();
            }
          })
        ]),
        h('div', { class: 'portfolio-form-grid' }, [
          h('div', { class: 'field' }, [h('label', { text: 'Ім’я та прізвище' }), fName]),
          h('div', { class: 'field' }, [h('label', { text: 'Спеціалізація / Титул' }), fRole]),
          h('div', { class: 'field' }, [h('label', { text: 'Університет / Кафедра' }), fInst]),
          h('div', { class: 'field' }, [h('label', { text: 'Статус відкритості' }), fAvail]),
          h('div', { class: 'field' }, [h('label', { text: 'GitHub / Портфоліо URL' }), fGithub]),
          h('div', { class: 'field' }, [h('label', { text: 'Email / Контакт' }), fEmail])
        ]),
        h('div', { class: 'field', style: 'margin-top:12px;' }, [h('label', { text: 'Коротке резюме (Bio)' }), fBio]),
        h('div', { style: 'margin-top:12px; display:flex; gap:10px; flex-wrap:wrap;' }, [
          h('button', {
            type: 'button',
            class: 'btn btn-primary',
            text: '💾 Зберегти профіль',
            onclick: () => {
              prof.fullName = fName.value.trim() || 'Максим Ковалишин';
              prof.role = fRole.value.trim() || prof.role;
              prof.institution = fInst.value.trim();
              prof.availability = fAvail.value.trim();
              prof.github = fGithub.value.trim();
              prof.email = fEmail.value.trim();
              prof.bio = fBio.value.trim();
              const parts = prof.fullName.split(/\s+/).filter(Boolean);
              prof.initials = parts.slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'МК';
              persist('Профіль портфоліо оновлено! ✨');
              viewState.subTab = 'showcase';
              refresh();
            }
          })
        ])
      ]);

      // Форма додавання нового проєкту до вітрини
      const pTitle = h('input', { type: 'text', placeholder: 'Напр.: Інтелектуальний аналізатор розкладу на Python...' });
      const pCat = h('select', {}, [
        h('option', { value: 'web', text: '💻 Web & UI/UX' }),
        h('option', { value: 'python', text: '🐍 Python & Аналітика' }),
        h('option', { value: 'science', text: '🔬 Наука & Математика' }),
        h('option', { value: 'design', text: '🎨 Дизайн-системи' })
      ]);
      const pMetrics = h('input', { type: 'text', placeholder: 'Ключова метрика (напр. 98/100 Lighthouse • O(1))...' });
      const pTech = h('input', { type: 'text', placeholder: 'Технології через кому: Python, FastAPI, SVG, CSS Grid...' });
      const pCover = h('select', {}, [
        h('option', { value: 'img/web/photo-code.jpg', text: '📸 ІТ & Програмування' }),
        h('option', { value: 'img/web/wall-cybergrid.jpg', text: '🌐 Кібер-сітка RS6' }),
        h('option', { value: 'img/web/hero-rs3.jpg', text: '📚 Робочий простір' }),
        h('option', { value: 'img/web/photo-math.jpg', text: '📐 Математика & Моделі' }),
        h('option', { value: 'img/web/photo-physics.jpg', text: '⚡ Фізика & Лабораторія' }),
        h('option', { value: 'img/web/photo-astronomy.jpg', text: '🔭 Космос & Наука' }),
        h('option', { value: 'img/web/photo-art.jpg', text: '🎨 Дизайн & Креатив' })
      ]);
      const pDesc = h('textarea', { style: 'min-height:76px;', placeholder: 'Опишіть архітектуру, вирішену задачу та результати проєкту...' });

      const addProjectPanel = h('section', { class: 'panel' }, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;' }, [
          h('h2', { style: 'margin:0;', text: '🚀 Додати новий кейс у Портфоліо' }),
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            title: 'Автоматично перетворити ваші виконані завдання високого пріоритету на кейси портфоліо',
            text: '📥 Імпортувати виконані завдання у проєкти',
            onclick: () => {
              const doneTasks = manager.tasks.filter((t) => t.status === 'DONE');
              if (doneTasks.length === 0) {
                toast('Спочатку позначте хоча б одне навчальне завдання як «Виконано»!', true);
                return;
              }
              const existingTitles = new Set(data.projects.map((x) => x.title.toLocaleLowerCase('uk-UA')));
              let added = 0;
              doneTasks.forEach((t) => {
                if (!existingTitles.has(t.title.toLocaleLowerCase('uk-UA'))) {
                  data.projects.unshift({
                    id: SP.newId('prj-'),
                    title: t.title,
                    category: /python|алгоритм/i.test(t.subject) ? 'python' : (/матем|фізик|астро|хім|біол/i.test(t.subject) ? 'science' : 'web'),
                    year: String(new Date().getFullYear()),
                    status: 'Виконано в StudyPlanner',
                    featured: t.priority === 'HIGH',
                    cover: t.imageUrl || 'img/web/photo-code.jpg',
                    metrics: t.subject + ' • ' + (t.estimatedMinutes || 45) + ' хв',
                    summary: t.description || ('Успішно реалізоване навчальне завдання з дисципліни «' + t.subject + '».'),
                    tech: (t.tags && t.tags.length ? t.tags : [t.subject, 'StudyPlanner RS6']),
                    highlights: (t.subtasks || []).map((s) => s.text),
                    routeLink: '#/task/' + t.id
                  });
                  added++;
                }
              });
              if (added === 0) {
                toast('Усі виконані завдання вже додані до вітрини портфоліо!', false);
                return;
              }
              persist('Імпортовано кейсів із виконаних завдань: ' + added + '! 🎉');
              SP.DOM.fireConfetti(1600);
              viewState.subTab = 'showcase';
              refresh();
            }
          })
        ]),
        h('div', { class: 'portfolio-form-grid' }, [
          h('div', { class: 'field' }, [h('label', { text: 'Назва проєкту / роботи *' }), pTitle]),
          h('div', { class: 'field' }, [h('label', { text: 'Категорія' }), pCat]),
          h('div', { class: 'field' }, [h('label', { text: 'Ключові метрики результату' }), pMetrics]),
          h('div', { class: 'field' }, [h('label', { text: 'Обкладинка проєкту' }), pCover]),
          h('div', { class: 'field', style: 'grid-column: 1 / -1;' }, [h('label', { text: 'Стек технологій (через кому)' }), pTech])
        ]),
        h('div', { class: 'field', style: 'margin-top:12px;' }, [h('label', { text: 'Опис кейсу та результатів *' }), pDesc]),
        h('div', { style: 'margin-top:12px;' }, [
          h('button', {
            type: 'button',
            class: 'btn btn-primary',
            text: '➕ Опублікувати проєкт у вітрині',
            onclick: () => {
              const title = pTitle.value.trim();
              if (!title) { toast('Введіть назву проєкту', true); pTitle.focus({ preventScroll: true }); return; }
              const techArr = pTech.value.split(',').map((s) => s.trim()).filter(Boolean);
              data.projects.unshift({
                id: SP.newId('prj-'),
                title: title.slice(0, 120),
                category: pCat.value,
                year: String(new Date().getFullYear()),
                status: 'Новий кейс RS6',
                featured: true,
                cover: pCover.value,
                metrics: pMetrics.value.trim() || 'Авторська розробка',
                summary: pDesc.value.trim() || 'Інженерний проєкт у портфоліо StudyPlanner RS6.',
                tech: techArr.length ? techArr : ['RS6', 'Проєкт'],
                highlights: ['Додано через Конструктор Портфоліо v7.1 RS6'],
                routeLink: '#/portfolio'
              });
              persist('Новий проєкт опубліковано у Портфоліо! 🚀');
              SP.DOM.fireConfetti(1800);
              viewState.subTab = 'showcase';
              refresh();
            }
          })
        ])
      ]);

      // Додавання сертифікатів та навичок
      const cTitle = h('input', { type: 'text', placeholder: 'Назва сертифіката, олімпіади або публікації...' });
      const cIssuer = h('input', { type: 'text', placeholder: 'Організатор / Університет / Платформа...' });
      const skName = h('input', { type: 'text', placeholder: 'Нова навичка (напр. SQL & PostgreSQL)...' });
      const skLvl = h('input', { type: 'number', min: '20', max: '100', value: '88' });

      const extrasPanel = h('div', { class: 'extra-widgets-grid', style: 'margin-top:0;' }, [
        h('section', { class: 'panel', style: 'margin:0;' }, [
          h('h3', { style: 'margin:0 0 10px;', text: '🏅 Додати сертифікат / відзнаку' }),
          h('div', { style: 'display:flex; flex-direction:column; gap:10px;' }, [
            cTitle,
            cIssuer,
            h('button', {
              type: 'button',
              class: 'btn btn-small btn-primary',
              text: '➕ Додати відзнаку',
              onclick: () => {
                if (!cTitle.value.trim()) { toast('Вкажіть назву відзнаки', true); return; }
                data.certificates.unshift({
                  id: SP.newId('cert-'),
                  year: String(new Date().getFullYear()),
                  icon: '🏅',
                  title: cTitle.value.trim().slice(0, 120),
                  issuer: cIssuer.value.trim() || 'Академічне досягнення',
                  badge: 'Verified RS6'
                });
                persist('Відзнаку додано до портфоліо! 🏅');
                viewState.subTab = 'showcase';
                refresh();
              }
            })
          ])
        ]),
        h('section', { class: 'panel', style: 'margin:0;' }, [
          h('h3', { style: 'margin:0 0 10px;', text: '🛠️ Додати технічну компетенцію' }),
          h('div', { style: 'display:flex; flex-direction:column; gap:10px;' }, [
            skName,
            h('div', { style: 'display:flex; align-items:center; gap:10px;' }, [
              h('span', { style: 'font-size:0.84rem; font-weight:700;', text: 'Рівень володіння (%):' }),
              skLvl
            ]),
            h('button', {
              type: 'button',
              class: 'btn btn-small btn-primary',
              text: '➕ Додати у стек',
              onclick: () => {
                if (!skName.value.trim()) { toast('Введіть назву технології', true); return; }
                data.skills.push({
                  id: SP.newId('sk-'),
                  name: skName.value.trim().slice(0, 90),
                  group: 'Інженерія & Стек',
                  level: Math.max(20, Math.min(100, Number(skLvl.value) || 85))
                });
                persist('Компетенцію додано до матриці! 🛠️');
                viewState.subTab = 'showcase';
                refresh();
              }
            })
          ])
        ])
      ]);

      container.appendChild(fragment([profileEditor, addProjectPanel, extrasPanel]));
      return;
    }

    /* ======================================================================
       РЕЖИМ 1 (ОСНОВНИЙ): ФЛАГМАНСЬКА ВІТРИНА ПОРТФОЛІО BENTO RS6
       ====================================================================== */
    const heroCard = h('section', { class: 'portfolio-hero-bento', 'aria-label': 'Профіль автора та ключові метрики' }, [
      h('div', { class: 'portfolio-hero-left' }, [
        h('div', { class: 'portfolio-status-pill', text: prof.availability }),
        h('div', { class: 'portfolio-identity-row' }, [
          h('div', {
            class: 'avatar-luxury-frame frame-royal-cyan',
            title: 'Натисніть для перегляду портрета автора проєкту',
            onclick: () => SP.DOM.showLightbox(prof.avatarUrl || 'img/avatars/author-kovalyshyn.jpg', prof.fullName + ' — Студент групи К-41, власник StudyPlanner')
          }, [
            h('div', { class: 'avatar-luxury-ring' }),
            h('img', { src: prof.avatarUrl || 'img/avatars/author-kovalyshyn.jpg', alt: prof.fullName, class: 'avatar-luxury-img' }),
            h('span', { class: 'avatar-frame-badge', text: 'К-41 • CEO' })
          ]),
          h('div', {}, [
            h('h2', { class: 'portfolio-name', text: prof.fullName }),
            h('div', { class: 'portfolio-role', text: prof.role }),
            h('div', { class: 'portfolio-inst', text: '🏛️ ' + prof.institution + ' • 📍 ' + prof.location })
          ])
        ]),
        h('p', { class: 'portfolio-bio', text: prof.bio }),
        h('div', { class: 'portfolio-social-chips' }, [
          h('a', {
            href: 'https://t.me/MaxNT_Official',
            target: '_blank',
            rel: 'noopener noreferrer',
            class: 'contact-social-btn tg-btn'
          }, [
            h('img', { src: 'img/icons/icon-telegram.svg', alt: 'Telegram', width: '20', height: '20' }),
            h('span', {}, ['CEO: ', h('strong', { text: '@MaxNT_Official' })])
          ]),
          h('a', {
            href: 'mailto:maxkovalyshyn2017@gmail.com',
            class: 'contact-social-btn gmail-btn'
          }, [
            h('img', { src: 'img/icons/icon-gmail.svg', alt: 'Gmail', width: '20', height: '20' }),
            h('span', {}, [h('strong', { text: 'maxkovalyshyn2017@gmail.com' })])
          ]),
          h('button', {
            type: 'button',
            class: 'portfolio-contact-chip',
            text: '📄 Відкрити Резюме CV (A4)',
            onclick: () => { viewState.subTab = 'cv'; refresh(); }
          }),
          h('button', {
            type: 'button',
            class: 'portfolio-contact-chip',
            text: '✏️ Редагувати профіль',
            onclick: () => { viewState.subTab = 'studio'; refresh(); }
          })
        ])
      ]),

      h('div', { class: 'portfolio-hero-kpis' }, [
        h('div', { class: 'portfolio-score-ring-card' }, [
          h('div', { class: 'portfolio-score-big', text: meta.score + '/100' }),
          h('div', { style: 'font-size:0.8rem; font-weight:800; color:var(--primary);', text: 'Індекс потужності Портфоліо RS6' }),
          h('div', { class: 'progress-track', style: 'height:8px; width:100%; margin-top:6px;' }, [
            h('div', { class: 'progress-fill', style: 'width:' + meta.score + '%;' })
          ])
        ]),
        h('div', { class: 'portfolio-mini-metrics' }, [
          h('a', { href: '#/grades', class: 'p-mini-stat' }, [
            h('strong', { text: meta.gradeSum.gpa + ' (' + meta.gradeSum.overallLetter + ')' }),
            h('span', { text: 'GPA / ECTS бал: ' + meta.gradeSum.avgScore })
          ]),
          h('div', { class: 'p-mini-stat' }, [
            h('strong', { text: String(data.projects.length) }),
            h('span', { text: 'Проєктів у вітрині' })
          ]),
          h('a', { href: '#/analytics', class: 'p-mini-stat' }, [
            h('strong', { text: meta.taskStats.xp + ' XP' }),
            h('span', { text: meta.taskStats.rankTitle })
          ]),
          h('div', { class: 'p-mini-stat' }, [
            h('strong', { text: meta.unlockedCount + '/' + meta.trophies.length }),
            h('span', { text: 'Трофеїв відкрито' })
          ])
        ])
      ])
    ]);
    container.appendChild(heroCard);

    /* ---------- Секція 2: Інтерактивний SVG Радар Компетенцій + Стек Технологій ---------- */
    const radarMount = h('div', { class: 'portfolio-radar-mount' }, [buildRadarSvg(data.radar, 300)]);

    const radarSliders = h('div', { class: 'radar-sliders-box' }, data.radar.map((axis) => {
      const valSpan = h('strong', { style: 'color:var(--primary); font-size:0.8rem;', text: axis.value + '%' });
      const rng = h('input', { type: 'range', min: '35', max: '100', value: String(axis.value), 'aria-label': axis.label });
      rng.addEventListener('input', () => {
        axis.value = Number(rng.value);
        valSpan.textContent = axis.value + '%';
        radarMount.textContent = '';
        radarMount.appendChild(buildRadarSvg(data.radar, 300));
        storage.setPortfolio(data);
      });
      return h('div', { class: 'radar-slider-item' }, [
        h('div', { style: 'display:flex; justify-content:space-between; font-size:0.78rem; font-weight:700;' }, [
          h('span', { text: axis.label }),
          valSpan
        ]),
        rng
      ]);
    }));

    const radarSection = h('div', { class: 'portfolio-bento-two' }, [
      h('section', { class: 'panel', style: 'margin:0;' }, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;' }, [
          h('h3', { style: 'margin:0; font-size:1.08rem;', text: '🕸️ Векторний 6-осьовий Радар компетенцій' }),
          badge('badge-IN_PROGRESS', 'Середній рівень: ' + meta.avgRadar + '%')
        ]),
        h('p', { style: 'margin:0 0 10px; font-size:0.83rem; color:var(--muted);', text: 'Перетягуйте повзунки нижче — геометрія SVG-радара перебудовується наживо за 60 FPS!' }),
        radarMount,
        radarSliders
      ]),

      h('section', { class: 'panel', style: 'margin:0; display:flex; flex-direction:column; justify-content:space-between;' }, [
        h('div', {}, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:12px;' }, [
            h('h3', { style: 'margin:0; font-size:1.08rem;', text: '🛠️ Технологічний стек та інженерні навички' }),
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              text: '➕ Додати навичку',
              onclick: () => { viewState.subTab = 'studio'; refresh(); }
            })
          ]),
          h('div', { class: 'skills-bars-list' }, data.skills.map((sk) =>
            h('div', { class: 'portfolio-skill-row' }, [
              h('div', { class: 'portfolio-skill-head' }, [
                h('span', { style: 'font-weight:750; font-size:0.87rem;', text: sk.name }),
                h('div', { style: 'display:flex; align-items:center; gap:6px;' }, [
                  badge(sk.level >= 92 ? 'badge-DONE' : 'badge-IN_PROGRESS', sk.level + '%'),
                  data.skills.length > 3 ? h('button', {
                    type: 'button',
                    class: 'smart-drawer-del',
                    title: 'Видалити навичку',
                    text: '✕',
                    onclick: () => {
                      data.skills = data.skills.filter((x) => x.id !== sk.id);
                      persist('Навичку видалено');
                      refresh();
                    }
                  }) : null
                ])
              ]),
              h('div', { class: 'subject-stat-bar', style: 'height:9px;' }, [
                h('div', { class: 'subject-stat-fill', style: 'width:' + sk.level + '%;' })
              ])
            ])
          ))
        ]),

        // Динамічні трофеї RS6
        h('div', { style: 'margin-top:18px; padding-top:14px; border-top:1px dashed var(--border);' }, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;' }, [
            h('strong', { style: 'font-size:0.94rem;', text: '🏆 Зала живих досягнень екосистеми RS6' }),
            badge('badge-DONE', meta.unlockedCount + ' із ' + meta.trophies.length + ' активні')
          ]),
          h('div', { class: 'trophies-mini-grid' }, meta.trophies.map((tr) =>
            h('div', { class: 'trophy-badge-card' + (tr.unlocked ? ' is-unlocked' : ' is-locked'), title: tr.desc }, [
              h('span', { class: 'trophy-icon', text: tr.icon }),
              h('div', {}, [
                h('strong', { style: 'display:block; font-size:0.78rem;', text: tr.title }),
                h('span', { style: 'font-size:0.7rem; color:var(--muted);', text: tr.unlocked ? '✓ Розблоковано' : tr.desc })
              ])
            ])
          ))
        ])
      ])
    ]);
    container.appendChild(radarSection);

    /* ---------- Секція 3: Фільтрована Вітрина Проєктів (Showcase Gallery) ---------- */
    const catButtons = Object.keys(CATEGORIES).map((k) =>
      h('button', {
        type: 'button',
        class: 'smart-chip-toggle' + (viewState.catFilter === k ? ' active' : ''),
        text: CATEGORIES[k].label,
        onclick: () => {
          viewState.catFilter = k;
          refresh();
        }
      })
    );

    const searchInp = h('input', {
      type: 'search',
      value: viewState.searchQuery,
      placeholder: 'Пошук проєктів за назвою або технологією (Python, SVG, Bento)...',
      style: 'max-width:290px; min-height:35px;'
    });
    searchInp.addEventListener('input', SP.DOM.debounce(() => {
      viewState.searchQuery = searchInp.value;
      refresh();
    }, 140));

    const qLower = viewState.searchQuery.trim().toLocaleLowerCase('uk-UA');
    const filteredProjects = data.projects.filter((pr) => {
      if (viewState.catFilter !== 'all' && pr.category !== viewState.catFilter) return false;
      if (viewState.featuredOnly && !pr.featured) return false;
      if (qLower) {
        const hay = (pr.title + ' ' + pr.summary + ' ' + (pr.tech || []).join(' ')).toLocaleLowerCase('uk-UA');
        if (hay.indexOf(qLower) === -1) return false;
      }
      return true;
    });

    // Модальна панель розбору обраного кейсу (Case Study Inspector)
    let activeCaseBox = null;
    if (viewState.activeCaseId) {
      const cp = data.projects.find((x) => x.id === viewState.activeCaseId);
      if (cp) {
        activeCaseBox = h('div', { class: 'case-study-spotlight' }, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap; margin-bottom:10px;' }, [
            h('div', {}, [
              badge('badge-DONE', '🔍 Детальний Case-Study • ' + cp.year),
              h('h3', { style: 'margin:6px 0 4px; font-size:1.25rem;', text: cp.title })
            ]),
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              text: '✕ Згорнути огляд',
              onclick: () => { viewState.activeCaseId = null; refresh(); }
            })
          ]),
          h('p', { style: 'margin:0 0 10px; color:var(--text-secondary);', text: cp.summary }),
          (cp.highlights && cp.highlights.length > 0) ? h('ul', { style: 'margin:0 0 12px; padding-left:20px; font-size:0.9rem;' },
            cp.highlights.map((hl) => h('li', { style: 'margin-bottom:4px;', text: hl }))
          ) : null,
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;' }, [
            h('div', { class: 'task-tags-row' }, (cp.tech || []).map((t) => badge('badge-IN_PROGRESS', t))),
            cp.routeLink ? h('a', { class: 'btn btn-small btn-primary', href: cp.routeLink, text: '🚀 Перейти до модуля →' }) : null
          ])
        ]);
      }
    }

    const projectsGrid = h('div', { class: 'portfolio-projects-grid' }, filteredProjects.map((pr, idx) =>
      h('article', {
        class: 'portfolio-project-card' + (pr.featured ? ' is-featured' : ''),
        style: '--stagger:' + Math.min(idx, 8) + ';'
      }, [
        h('div', { class: 'portfolio-prj-cover-wrap' }, [
          h('img', {
            src: pr.cover || 'img/web/photo-code.jpg',
            alt: pr.title,
            class: 'portfolio-prj-cover',
            loading: 'lazy',
            onclick: () => SP.DOM.showLightbox(pr.cover || 'img/web/photo-code.jpg', pr.title)
          }),
          pr.featured ? h('span', { class: 'theme-card-ribbon', text: '⭐ TOP CASE' }) : null
        ]),
        h('div', { class: 'portfolio-prj-body' }, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;' }, [
            badge('badge-IN_PROGRESS', pr.status + ' • ' + pr.year),
            h('span', { style: 'font-size:0.75rem; font-weight:800; color:var(--ok);', text: pr.metrics || '' })
          ]),
          h('h3', { class: 'portfolio-prj-title', text: pr.title }),
          h('p', { class: 'portfolio-prj-desc', text: pr.summary }),
          h('div', { class: 'task-tags-row' }, (pr.tech || []).map((tg) =>
            h('span', { class: 'tag-chip', text: tg })
          ))
        ]),
        h('div', { class: 'portfolio-prj-footer' }, [
          h('button', {
            type: 'button',
            class: 'btn btn-small btn-primary',
            text: viewState.activeCaseId === pr.id ? '▴ Згорнути кейс' : '🔍 Деталі кейсу',
            onclick: () => {
              viewState.activeCaseId = viewState.activeCaseId === pr.id ? null : pr.id;
              refresh();
            }
          }),
          h('div', { style: 'display:flex; gap:6px;' }, [
            h('button', {
              type: 'button',
              class: 'table-icon-action',
              title: pr.featured ? 'Зняти позначку Вибраний проєкт' : 'Позначити як Вибраний проєкт (Featured)',
              text: pr.featured ? '⭐' : '☆',
              onclick: () => {
                pr.featured = !pr.featured;
                persist(pr.featured ? 'Проєкт закріплено у Вибраних ⭐' : 'Позначку знято');
                refresh();
              }
            }),
            pr.routeLink ? h('a', {
              class: 'table-icon-action',
              href: pr.routeLink,
              title: 'Відкрити пов’язаний розділ',
              text: '↗'
            }) : null,
            data.projects.length > 1 ? h('button', {
              type: 'button',
              class: 'table-icon-action danger',
              title: 'Видалити проєкт із вітрини',
              text: '🗑️',
              onclick: () => {
                data.projects = data.projects.filter((x) => x.id !== pr.id);
                persist('Проєкт видалено з портфоліо');
                refresh();
              }
            }) : null
          ])
        ])
      ])
    ));

    const showcaseSection = h('section', { style: 'margin-top:24px;' }, [
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:14px;' }, [
        h('h2', { style: 'margin:0;', text: '🚀 Вітрина проєктів, досліджень та кейсів (' + filteredProjects.length + ')' }),
        h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap;' }, [
          h('button', {
            type: 'button',
            class: 'smart-chip-toggle' + (viewState.featuredOnly ? ' active' : ''),
            text: '⭐ Лише вибрані',
            onclick: () => { viewState.featuredOnly = !viewState.featuredOnly; refresh(); }
          }),
          h('button', {
            type: 'button',
            class: 'btn btn-small btn-primary',
            text: '➕ Додати власний проєкт',
            onclick: () => { viewState.subTab = 'studio'; refresh(); }
          })
        ])
      ]),
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:16px;' }, [
        h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, catButtons),
        searchInp
      ]),
      activeCaseBox,
      filteredProjects.length > 0 ? projectsGrid : h('div', { class: 'panel empty' }, [
        h('p', { text: 'За обраним фільтром проєктів не знайдено.' }),
        h('button', {
          type: 'button',
          class: 'btn btn-small btn-primary',
          text: 'Скинути фільтр портфоліо',
          onclick: () => { viewState.catFilter = 'all'; viewState.featuredOnly = false; viewState.searchQuery = ''; refresh(); }
        })
      ])
    ]);
    container.appendChild(showcaseSection);

    /* ---------- Секція 4: Таймлайн Сертифікатів та Відзнак ---------- */
    const certSection = h('section', { class: 'panel', style: 'margin-top:24px;' }, [
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;' }, [
        h('h2', { style: 'margin:0;', text: '🏅 Сертифікати, публікації та академічні відзнаки' }),
        h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap;' }, [
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            text: '➕ Додати сертифікат',
            onclick: () => { viewState.subTab = 'studio'; refresh(); }
          }),
          h('button', {
            type: 'button',
            class: 'btn btn-small btn-primary',
            text: '📄 Переглянути друковане CV →',
            onclick: () => { viewState.subTab = 'cv'; refresh(); }
          })
        ])
      ]),
      h('div', { class: 'cert-timeline-grid' }, data.certificates.map((c) =>
        h('div', { class: 'cert-card-item' }, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px;' }, [
            h('span', { style: 'font-size:1.45rem;', text: c.icon || '🏅' }),
            badge('badge-DONE', c.badge + ' • ' + c.year)
          ]),
          h('strong', { style: 'font-size:0.96rem; color:var(--text);', text: c.title }),
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px;' }, [
            h('span', { style: 'font-size:0.82rem; color:var(--muted);', text: c.issuer }),
            data.certificates.length > 1 ? h('button', {
              type: 'button',
              class: 'smart-drawer-del',
              title: 'Видалити запис',
              text: '✕',
              onclick: () => {
                data.certificates = data.certificates.filter((x) => x.id !== c.id);
                persist('Запис видалено');
                refresh();
              }
            }) : null
          ])
        ])
      ))
    ]);
    container.appendChild(certSection);
  }

  SP.PortfolioView = {
    getData: getData,
    getProjectsCount: getProjectsCount,
    computeAchievementsAndScore: computeAchievementsAndScore,
    buildRadarSvg: buildRadarSvg,
    render: render
  };
})(window);
