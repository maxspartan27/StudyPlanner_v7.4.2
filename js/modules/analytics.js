/**
 * modules/analytics.js — [UI Subsystem] Центр інтерактивної статистики, векторних SVG-графіків, Теплової карти та Телеметрії (#/analytics).
 * Версія 7.1 (build 712) RS6 (Redstone 6) — Автор: Максим Ковалишин.
 * Включає:
 * - 6 виконавчих KPI-карток (Індекс продуктивності, Виконання, GPA ECTS, Фокус-години, Серія днів, Портфоліо).
 * - Інтерактивний 14-денний векторний Area/Spline графік (XP / Фокус Pomodoro / Горизонт дедлайнів) із живим інспектором точок.
 * - Календарну теплову карту інтенсивності (Activity Heatmap на 8 тижнів / 56 днів).
 * - 6-осьовий векторний Радар академічного балансу + 3 кільцеві SVG Donut-діаграми.
 * - Горизонтальний порівняльний графік кореляції «Виконання завдань vs Бали ECTS» + Матрицю дисциплін та Живий FPS/Пам'ять монітор.
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});

  const chartState = {
    trendMode: 'xp' // 'xp' | 'pomo' | 'deadlines'
  };

  /** Побудова векторної кільцевої SVG-діаграми (Donut Chart) з інтерактивними підказками */
  function buildDonutChart(segments, centerValue, centerLabel, unitSuffix) {
    const h = SP.DOM.h;
    const svgEl = SP.DOM.svgEl;
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    const total = segments.reduce((sum, s) => sum + s.value, 0);
    const suffix = unitSuffix || '';

    const centerValEl = h('strong', { style: 'font-size:1.32rem; line-height:1.1;', text: centerValue });
    const centerLblEl = h('span', { style: 'font-size:0.72rem; color:var(--muted); font-weight:700;', text: centerLabel });

    const circles = [
      svgEl('circle', {
        cx: '76', cy: '76', r: String(radius),
        fill: 'none',
        stroke: 'rgba(148,163,184,0.2)',
        'stroke-width': '18'
      })
    ];

    if (total > 0) {
      let offset = 0;
      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        if (seg.value <= 0) continue;
        const len = (seg.value / total) * circumference;
        const pct = Math.round((seg.value / total) * 100);
        const arc = svgEl('circle', {
          cx: '76',
          cy: '76',
          r: String(radius),
          fill: 'none',
          stroke: seg.color,
          'stroke-width': '18',
          class: 'donut-arc-interactive',
          'stroke-dasharray': len.toFixed(2) + ' ' + circumference.toFixed(2),
          'stroke-dashoffset': (-offset).toFixed(2)
        }, [
          svgEl('title', {}, [seg.label + ': ' + seg.value + suffix + ' (' + pct + '%)'])
        ]);

        arc.addEventListener('mouseenter', () => {
          centerValEl.textContent = seg.value + suffix;
          centerLblEl.textContent = seg.label + ' (' + pct + '%)';
        });
        arc.addEventListener('mouseleave', () => {
          centerValEl.textContent = centerValue;
          centerLblEl.textContent = centerLabel;
        });

        circles.push(arc);
        offset += len;
      }
    }

    const svgWrap = h('div', { style: 'position:relative; width:152px; height:152px; flex-shrink:0;' }, [
      svgEl('svg', { viewBox: '0 0 152 152', class: 'donut-svg', 'aria-hidden': 'true' }, circles),
      h('div', {
        style: 'position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; pointer-events:none; padding:12px;'
      }, [centerValEl, centerLblEl])
    ]);

    const legend = h('div', { class: 'donut-legend' }, segments.map((s) => {
      const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
      return h('div', { class: 'donut-legend-row' }, [
        h('span', {}, [
          h('span', { class: 'legend-dot', style: 'background:' + s.color + ';' }),
          s.label
        ]),
        h('span', { style: 'color:var(--text-secondary); font-variant-numeric:tabular-nums;', text: s.value + suffix + ' (' + pct + '%)' })
      ]);
    }));

    return h('div', { class: 'donut-wrap' }, [svgWrap, legend]);
  }

  /** Векторний інтерактивний Area/Spline графік динаміки за 14 днів */
  function buildAreaTrendChart(series, unitLabel, accentHex) {
    const h = SP.DOM.h;
    const svgEl = SP.DOM.svgEl;
    const W = 740;
    const H = 220;
    const padL = 42;
    const padR = 20;
    const padT = 22;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxVal = Math.max(4, ...series.map((d) => d.value));
    const readout = h('div', {
      class: 'chart-hover-readout',
      text: '👆 Наведіть курсор на точку графіка: макс. значення — ' + maxVal + ' ' + unitLabel
    });

    const pts = series.map((item, idx) => {
      const x = padL + (series.length > 1 ? (idx / (series.length - 1)) * plotW : plotW / 2);
      const y = padT + plotH - (item.value / maxVal) * plotH;
      return { x, y, item };
    });

    // Побудова плавної кривої Безьє між сусідніми точками
    let lineD = '';
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (i === 0) {
        lineD += 'M ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
      } else {
        const prev = pts[i - 1];
        const cx1 = (prev.x + p.x) / 2;
        lineD += ' C ' + cx1.toFixed(1) + ' ' + prev.y.toFixed(1) + ', ' + cx1.toFixed(1) + ' ' + p.y.toFixed(1) + ', ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
      }
    }
    const areaD = lineD + ' L ' + pts[pts.length - 1].x.toFixed(1) + ' ' + (padT + plotH) + ' L ' + pts[0].x.toFixed(1) + ' ' + (padT + plotH) + ' Z';

    const gradId = 'rs6AreaGrad_' + Math.random().toString(36).slice(2, 7);
    const svgNodes = [
      svgEl('defs', {}, [
        svgEl('linearGradient', { id: gradId, x1: '0', y1: '0', x2: '0', y2: '1' }, [
          svgEl('stop', { offset: '0%', 'stop-color': accentHex || 'var(--primary)', 'stop-opacity': '0.42' }),
          svgEl('stop', { offset: '100%', 'stop-color': accentHex || 'var(--primary)', 'stop-opacity': '0.02' })
        ])
      ])
    ];

    // Горизонтальні лінії сітки
    for (let g = 0; g <= 4; g++) {
      const gy = padT + (g / 4) * plotH;
      const gVal = Math.round(maxVal * (1 - g / 4));
      svgNodes.push(svgEl('line', {
        x1: String(padL), y1: gy.toFixed(1), x2: String(W - padR), y2: gy.toFixed(1),
        stroke: 'rgba(148,163,184,0.22)', 'stroke-dasharray': g < 4 ? '4 4' : ''
      }));
      svgNodes.push(svgEl('text', {
        x: String(padL - 8), y: (gy + 4).toFixed(1),
        'text-anchor': 'end', fill: 'var(--muted)', 'font-size': '10.5', 'font-weight': '700'
      }, [String(gVal)]));
    }

    svgNodes.push(svgEl('path', { d: areaD, fill: 'url(#' + gradId + ')' }));
    svgNodes.push(svgEl('path', {
      d: lineD, fill: 'none', stroke: accentHex || 'var(--primary)',
      'stroke-width': '3', 'stroke-linecap': 'round'
    }));

    pts.forEach((p, idx) => {
      if (idx % 2 === 0 || idx === pts.length - 1) {
        svgNodes.push(svgEl('text', {
          x: p.x.toFixed(1), y: String(H - 10),
          'text-anchor': 'middle', fill: 'var(--muted)', 'font-size': '10', 'font-weight': '700'
        }, [p.item.shortDate]));
      }

      const dot = svgEl('circle', {
        cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: '5',
        fill: accentHex || 'var(--primary)', stroke: '#ffffff', 'stroke-width': '2',
        class: 'trend-dot-interactive'
      }, [
        svgEl('title', {}, [p.item.fullLabel + ': ' + p.item.value + ' ' + unitLabel])
      ]);

      dot.addEventListener('mouseenter', () => {
        readout.textContent = '📅 ' + p.item.fullLabel + ' → ' + p.item.value + ' ' + unitLabel + (p.item.extra ? ' (' + p.item.extra + ')' : '');
      });
      svgNodes.push(dot);
    });

    return h('div', { class: 'trend-chart-container' }, [
      svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'trend-area-svg', role: 'img', 'aria-label': 'Графік динаміки за 14 днів' }, svgNodes),
      readout
    ]);
  }

  /** Календарна теплова карта активності та навантаження на 8 тижнів (56 днів) */
  function buildActivityHeatmap(storage, manager, todayIso) {
    const h = SP.DOM.h;
    const actLog = storage.getActivityLog();
    const habits = storage.getHabitsState();

    // Підрахунок дедлайнів по датах
    const taskCountByDate = {};
    const doneByDate = {};
    manager.tasks.forEach((t) => {
      taskCountByDate[t.dueDate] = (taskCountByDate[t.dueDate] || 0) + 1;
      if (t.status === 'DONE') doneByDate[t.dueDate] = (doneByDate[t.dueDate] || 0) + 1;
    });

    const parts = todayIso.split('-').map(Number);
    const endDt = new Date(parts[0], parts[1] - 1, parts[2]);
    const infoBar = h('div', { class: 'heatmap-info-pill', text: '🟩 Наведіть або натисніть на клітинку дня, щоб переглянути деталізацію активності за 8 тижнів.' });

    const cells = [];
    let activeDaysCount = 0;

    for (let i = 55; i >= 0; i--) {
      const dt = new Date(endDt);
      dt.setDate(dt.getDate() - i);
      const iso = SP.todayISO(dt);
      const rec = actLog.daily[iso] || { tasksDone: 0, subtasksDone: 0, pomoMinutes: 0, xp: 0 };
      const hbCount = Array.isArray(habits.history[iso]) ? habits.history[iso].length : 0;
      const dueCount = taskCountByDate[iso] || 0;

      const score = (rec.tasksDone || 0) * 3 + Math.floor((rec.pomoMinutes || 0) / 20) + hbCount + (doneByDate[iso] || 0) * 2;
      if (score > 0) activeDaysCount++;

      let lvl = 0;
      if (score >= 8) lvl = 4;
      else if (score >= 5) lvl = 3;
      else if (score >= 3) lvl = 2;
      else if (score >= 1) lvl = 1;

      const labelDate = SP.Validator.formatDate(iso);
      const summaryTxt = labelDate + (iso === todayIso ? ' (Сьогодні)' : '') +
        ' • Індекс: ' + score +
        ' • Завдань виконано: ' + (rec.tasksDone || 0) +
        ' • Фокус: ' + (rec.pomoMinutes || 0) + ' хв' +
        ' • Звичок: ' + hbCount +
        (dueCount > 0 ? ' • Дедлайнів: ' + dueCount : '');

      const cell = h('button', {
        type: 'button',
        class: 'heatmap-cell lvl-' + lvl + (iso === todayIso ? ' is-today' : ''),
        title: summaryTxt,
        'aria-label': summaryTxt,
        onmouseenter: () => { infoBar.textContent = '📅 ' + summaryTxt; },
        onclick: () => { infoBar.textContent = '📌 Обрано: ' + summaryTxt; }
      });
      cells.push(cell);
    }

    return h('section', { class: 'panel heatmap-section', 'aria-label': 'Теплова карта продуктивності' }, [
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;' }, [
        h('div', {}, [
          h('h3', { style: 'margin:0; font-size:1.08rem;', text: '🟩 Теплова карта навчальної інтенсивності (56 днів / 8 тижнів)' }),
          h('span', { style: 'font-size:0.82rem; color:var(--muted);', text: 'Активних днів за період: ' + activeDaysCount + ' із 56 • Враховує виконані завдання, сесії Pomodoro та щоденні звички' })
        ]),
        h('div', { class: 'heatmap-legend' }, [
          h('span', { text: 'Менше' }),
          h('span', { class: 'heatmap-cell lvl-0' }),
          h('span', { class: 'heatmap-cell lvl-1' }),
          h('span', { class: 'heatmap-cell lvl-2' }),
          h('span', { class: 'heatmap-cell lvl-3' }),
          h('span', { class: 'heatmap-cell lvl-4' }),
          h('span', { text: 'Більше' })
        ])
      ]),
      h('div', { class: 'heatmap-grid-56' }, cells),
      infoBar
    ]);
  }

  function render(container, opts) {
    const h = SP.DOM.h;
    const badge = SP.DOM.badge;
    const manager = opts.manager;
    const storage = opts.storage;
    const filter = opts.filter;

    const today = SP.todayISO();
    const pomoStats = storage.getPomoStats();
    const allCards = SP.FlashcardsView.getDeck(storage);
    const masteredCards = SP.FlashcardsView.getMasteredCount(storage);
    const courses = SP.GradebookView ? SP.GradebookView.getCourses(storage) : [];
    const passedCourses = SP.GradebookView ? SP.GradebookView.getPassedCount(storage) : 0;
    const gradeSummary = SP.GradebookView ? SP.GradebookView.computeSummary(courses) : { avgScore: 0, gpa: '0.00', overallLetter: '—' };
    const habitStats = storage.getHabitStats(today);
    const portfolioMeta = SP.PortfolioView ? SP.PortfolioView.computeAchievementsAndScore(storage, manager) : { score: 85 };
    const prjCount = SP.PortfolioView ? SP.PortfolioView.getProjectsCount(storage) : 6;

    const stats = manager.getStats(today, {
      pomoSessions: pomoStats.sessions,
      masteredCards: masteredCards,
      passedCourses: passedCourses,
      portfolioProjects: prjCount,
      habitChecks: habitStats.totalChecks,
      streak: habitStats.streak
    });
    const diag = storage.getDiagnostics();
    const breakdown = manager.getSubjectBreakdown(today);

    /* ---------- Заголовок Центру Статистики RS6 ---------- */
    container.appendChild(h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:18px;' }, [
      h('div', {}, [
        h('h1', { style: 'margin:0;' }, [
          '📊 Центр статистики, векторних графіків та телеметрії ',
          h('span', { class: 'badge-version', text: 'v7.1 RS6 • build 712' })
        ]),
        h('p', { style: 'margin:4px 0 0; font-size:0.88rem; color:var(--muted); font-weight:600;', text: 'Багатовимірна аналітика навчального темпу, кореляція оцінок ECTS, теплова карта активності та моніторинг швидкодії' })
      ]),
      h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap;' }, [
        h('a', { class: 'btn btn-small', href: '#/portfolio', text: '💼 Портфоліо (' + portfolioMeta.score + '/100)' }),
        h('a', { class: 'btn btn-small', href: '#/grades', text: '🎓 Журнал ECTS' }),
        h('a', { class: 'btn btn-small', href: '#/owner', text: '👑 Кабінет Власника' }),
        h('button', {
          type: 'button',
          class: 'btn btn-small',
          text: '📘 Звіт у Word',
          onclick: () => {
            if (!SP.WordProcessor || !SP.WordProcessor.createDocument) return;
            const rows = breakdown.map((b, i) => '<tr><td>' + (i + 1) + '</td><td>' + b.subject + '</td><td>' + b.done + '/' + b.total + '</td><td><b>' + b.percent + '%</b></td><td>' + b.minutesTotal + ' хв</td></tr>').join('');
            const html = '<p style="text-align:center"><b>STUDYPLANNER RS6 — АНАЛІТИЧНИЙ ЗВІТ ПРОДУКТИВНОСТІ</b></p>' +
              '<h2 style="text-align:center">ЗВЕДЕНА СТАТИСТИКА ТА ПОКАЗНИКИ ЕКОСИСТЕМИ</h2>' +
              '<p><b>Дата:</b> ' + new Date().toLocaleString('uk-UA') + '<br><b>Індекс продуктивності:</b> ' + stats.productivityIndex + '/100<br>' +
              '<b>Виконано завдань:</b> ' + stats.done + ' із ' + stats.total + ' (' + stats.percent + '%)<br>' +
              '<b>GPA ECTS:</b> ' + gradeSummary.gpa + ' (сер. бал ' + gradeSummary.avgScore + ') • <b>Фокус Pomodoro:</b> ' + pomoStats.totalMinutes + ' хв (' + pomoStats.sessions + ' сесій)</p>' +
              '<table style="border-collapse:collapse;width:100%;"><thead><tr><th>№</th><th>Дисципліна</th><th>Виконано</th><th>Прогрес</th><th>Бюджет</th></tr></thead><tbody>' + rows + '</tbody></table>';
            SP.WordProcessor.createDocument('Аналітичний звіт — ' + today, html, true);
            SP.DOM.toast('Звіт статистики відкрито у Word 365! 📘', false);
          }
        }),
        h('button', {
          type: 'button',
          class: 'btn btn-small',
          text: '📊 Експорт CSV',
          onclick: () => {
            const csvLines = ['Дисципліна;Всього;Виконано;У роботі;Прострочено;Хвилин;Прогрес %'];
            breakdown.forEach((b) => csvLines.push([b.subject, b.total, b.done, b.inProgress, b.overdue, b.minutesTotal, b.percent].join(';')));
            SP.DOM.downloadFile('\ufeff' + csvLines.join('\n'), 'studyplanner-analytics-' + today + '.csv', 'text/csv;charset=utf-8');
            SP.DOM.toast('Статистику експортовано в Excel CSV! 📊', false);
          }
        }),
        h('button', {
          type: 'button',
          class: 'btn btn-small btn-primary',
          text: '📅 Експорт .ICS',
          onclick: () => {
            SP.DOM.downloadFile(manager.exportICS(), 'studyplanner-deadlines-v7.2-rs6.ics', 'text/calendar;charset=utf-8');
            SP.DOM.toast('Файл календаря .ICS завантажено!', false);
          }
        })
      ])
    ]));

    /* ---------- 1. Смуга з 6 Виконавчих KPI Статистики ---------- */
    const kpis = [
      { label: 'Індекс продуктивності', icon: '⚡', val: stats.productivityIndex + '/100', sub: 'Зведений показник RS6', cls: 'stat-progress' },
      { label: 'Виконання завдань', icon: '✅', val: stats.percent + '%', sub: stats.done + ' із ' + stats.total + ' готово', cls: 'stat-done' },
      { label: 'Рейтинг GPA / ECTS', icon: '🎓', val: gradeSummary.gpa, sub: 'Середній бал: ' + gradeSummary.avgScore + ' (' + gradeSummary.overallLetter + ')', cls: '' },
      { label: 'Фокус Pomodoro', icon: '⏱️', val: (Math.round((pomoStats.totalMinutes / 60) * 10) / 10) + ' год', sub: pomoStats.sessions + ' сесій (' + pomoStats.totalMinutes + ' хв)', cls: '' },
      { label: 'Серія днів (Streak)', icon: '🔥', val: habitStats.streak + ' дн.', sub: 'Звичок сьогодні: ' + habitStats.todayDone + '/' + habitStats.totalHabits, cls: '' },
      { label: 'Індекс Портфоліо', icon: '💼', val: portfolioMeta.score + '/100', sub: prjCount + ' кейсів • ' + stats.xp + ' XP', cls: 'stat-done' }
    ];

    container.appendChild(h('div', { class: 'stats-grid' }, kpis.map((k) =>
      h('div', { class: 'stat-card ' + k.cls, style: 'cursor:default;' }, [
        h('div', { class: 'stat-card-header' }, [
          h('span', { class: 'stat-label', text: k.label }),
          h('span', { class: 'stat-icon', text: k.icon })
        ]),
        h('div', { class: 'stat-value', text: k.val }),
        h('span', { style: 'font-size:0.76rem; color:var(--muted); margin-top:6px; font-weight:650;', text: k.sub })
      ])
    )));

    /* ---------- 1.5. Інтелектуальний Прогноз Темпу + Діаграма Днів Тижня ---------- */
    const actLog = storage.getActivityLog();
    const nowP = today.split('-').map(Number);
    const baseDt = new Date(nowP[0], nowP[1] - 1, nowP[2]);
    let xpThisWeek = 0; let xpPrevWeek = 0; let doneThisWeek = 0;
    const weekdaySums = [0, 0, 0, 0, 0, 0, 0]; // 0=Нд .. 6=Сб
    for (let wi = 0; wi < 14; wi++) {
      const wd = new Date(baseDt);
      wd.setDate(wd.getDate() - wi);
      const wIso = SP.todayISO(wd);
      const wRec = actLog.daily[wIso] || { tasksDone: 0, pomoMinutes: 0, xp: 0 };
      const wScore = (wRec.xp || 0) + (wRec.tasksDone || 0) * 15 + Math.floor((wRec.pomoMinutes || 0) / 5);
      weekdaySums[wd.getDay()] += wScore;
      if (wi < 7) { xpThisWeek += (wRec.xp || 0); doneThisWeek += (wRec.tasksDone || 0); }
      else { xpPrevWeek += (wRec.xp || 0); }
    }
    const velocityDiff = xpPrevWeek > 0 ? Math.round(((xpThisWeek - xpPrevWeek) / xpPrevWeek) * 100) : (xpThisWeek > 0 ? 100 : 0);
    const dayOrder = [
      { idx: 1, name: 'Пн' }, { idx: 2, name: 'Вт' }, { idx: 3, name: 'Ср' },
      { idx: 4, name: 'Чт' }, { idx: 5, name: 'Пт' }, { idx: 6, name: 'Сб' }, { idx: 0, name: 'Нд' }
    ];
    let peakDay = dayOrder[0];
    let maxDayVal = 1;
    dayOrder.forEach((d) => {
      const v = weekdaySums[d.idx];
      if (v > maxDayVal) maxDayVal = v;
      if (v > weekdaySums[peakDay.idx]) peakDay = d;
    });
    const remainingTasks = Math.max(0, stats.total - stats.done);
    const avgPerDay = Math.max(0.4, Math.round((Math.max(1, doneThisWeek) / 7) * 10) / 10);
    const estDays = remainingTasks > 0 ? Math.ceil(remainingTasks / avgPerDay) : 0;

    const velocityInsight = h('section', { class: 'analytics-intel-strip', 'aria-label': 'Інтелектуальний прогноз продуктивності' }, [
      h('div', { class: 'analytics-intel-card' }, [
        h('span', { class: 'analytics-intel-k', text: '🚀 Тижневий темп XP (7 дн.)' }),
        h('strong', { class: 'analytics-intel-v', text: xpThisWeek + ' XP (' + (velocityDiff >= 0 ? '+' : '') + velocityDiff + '%)' }),
        h('span', { class: 'analytics-intel-s', text: 'Попередній тиждень: ' + xpPrevWeek + ' XP • Виконано за тиждень: ' + doneThisWeek })
      ]),
      h('div', { class: 'analytics-intel-card' }, [
        h('span', { class: 'analytics-intel-k', text: '🔥 Піковий день активності' }),
        h('strong', { class: 'analytics-intel-v', text: peakDay.name + ' (індекс ' + weekdaySums[peakDay.idx] + ')' }),
        h('div', { class: 'analytics-weekday-bars' }, dayOrder.map((d) => {
          const pct = Math.max(12, Math.round((weekdaySums[d.idx] / maxDayVal) * 100));
          return h('div', { class: 'analytics-wd-col', title: d.name + ': ' + weekdaySums[d.idx] }, [
            h('div', { class: 'analytics-wd-bar', style: 'height:' + pct + '%;' }),
            h('span', { text: d.name })
          ]);
        }))
      ]),
      h('div', { class: 'analytics-intel-card' }, [
        h('span', { class: 'analytics-intel-k', text: '⏳ Прогноз закриття активних справ' }),
        h('strong', { class: 'analytics-intel-v', text: remainingTasks === 0 ? 'Усі завдання виконані 🎉' : ('~' + estDays + ' дн. (' + remainingTasks + ' залиш.)') }),
        h('span', { class: 'analytics-intel-s', text: 'Темп виконання: ~' + avgPerDay + ' завд./день • Серія: ' + habitStats.streak + ' дн.' })
      ])
    ]);
    container.appendChild(velocityInsight);

    /* ---------- 2. Інтерактивний 14-денний Сплайн-Графік (XP / Фокус / Дедлайни) ---------- */
    const trendHost = h('section', { class: 'panel', style: 'margin-bottom:18px;' });

    function renderTrendSection() {
      trendHost.textContent = '';
      const nowParts = today.split('-').map(Number);
      const baseDate = new Date(nowParts[0], nowParts[1] - 1, nowParts[2]);
      let series = [];
      let unit = 'XP';
      let color = '#2563eb';

      if (chartState.trendMode === 'deadlines') {
        unit = 'завд.';
        color = '#d97706';
        for (let offset = -6; offset <= 7; offset++) {
          const d = new Date(baseDate);
          d.setDate(d.getDate() + offset);
          const iso = SP.todayISO(d);
          const cnt = manager.tasks.filter((t) => t.dueDate === iso).length;
          const fmt = SP.Validator.formatDate(iso);
          series.push({
            shortDate: fmt.slice(0, 5),
            fullLabel: fmt + (offset === 0 ? ' (Сьогодні)' : ''),
            value: cnt,
            extra: offset < 0 ? 'минулі дні' : 'майбутні дедлайни'
          });
        }
      } else {
        const isPomo = chartState.trendMode === 'pomo';
        unit = isPomo ? 'хв' : 'XP';
        color = isPomo ? '#10b981' : '#3b82f6';
        for (let i = 13; i >= 0; i--) {
          const d = new Date(baseDate);
          d.setDate(d.getDate() - i);
          const iso = SP.todayISO(d);
          const rec = actLog.daily[iso] || { tasksDone: 0, pomoMinutes: 0, xp: 0 };
          const fmt = SP.Validator.formatDate(iso);
          series.push({
            shortDate: fmt.slice(0, 5),
            fullLabel: fmt + (i === 0 ? ' (Сьогодні)' : ''),
            value: isPomo ? (rec.pomoMinutes || 0) : (rec.xp || 0),
            extra: 'виконано завдань: ' + (rec.tasksDone || 0)
          });
        }
      }

      const modeBtns = [
        { id: 'xp', label: '⚡ Набір досвіду XP (14 дн.)' },
        { id: 'pomo', label: '⏱️ Хвилини фокусу Pomodoro (14 дн.)' },
        { id: 'deadlines', label: '📅 Щільність дедлайнів (±7 дн.)' }
      ].map((m) => h('button', {
        type: 'button',
        class: 'smart-chip-toggle' + (chartState.trendMode === m.id ? ' active' : ''),
        text: m.label,
        onclick: () => {
          chartState.trendMode = m.id;
          renderTrendSection();
        }
      }));

      trendHost.appendChild(h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;' }, [
        h('h3', { style: 'margin:0; font-size:1.08rem;', text: '📈 Інтерактивний сплайн-графік динаміки та навантаження' }),
        h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, modeBtns)
      ]));
      trendHost.appendChild(buildAreaTrendChart(series, unit, color));
    }
    renderTrendSection();
    container.appendChild(trendHost);

    /* ---------- 3. Теплова карта 56 днів ---------- */
    container.appendChild(buildActivityHeatmap(storage, manager, today));

    /* ---------- 4. Кільцеві SVG-діаграми + 6-осьовий Академічний Радар ---------- */
    const onTimeRate = stats.total > 0 ? Math.max(0, Math.round(((stats.total - stats.overdue) / stats.total) * 100)) : 95;
    const cardsMasteryRate = allCards.length > 0 ? Math.round((masteredCards / allCards.length) * 100) : 70;
    const focusGoalRate = Math.min(100, Math.round((pomoStats.totalMinutes / 200) * 100));

    const academicRadarAxes = [
      { label: 'Виконання плану', value: Math.max(20, stats.percent) },
      { label: 'Дисципліна строків', value: Math.max(25, onTimeRate) },
      { label: 'Рейтинг ECTS', value: Math.max(30, Math.round(gradeSummary.avgScore || 85)) },
      { label: 'Фокус Pomodoro', value: Math.max(25, focusGoalRate) },
      { label: 'Пам’ять (Картки)', value: Math.max(25, cardsMasteryRate) },
      { label: 'Портфоліо RS6', value: Math.max(35, portfolioMeta.score) }
    ];

    const radarCard = h('section', { class: 'analytics-card', 'aria-label': 'Радар академічного балансу' }, [
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center;' }, [
        h('h3', { style: 'margin:0; font-size:1.05rem;', text: '🕸️ Радар академічного балансу' }),
        badge('badge-DONE', '6 векторів')
      ]),
      h('div', { style: 'display:flex; justify-content:center;' }, [
        SP.PortfolioView
          ? SP.PortfolioView.buildRadarSvg(academicRadarAxes, 255)
          : h('p', { text: 'Радар активний' })
      ]),
      h('p', { style: 'margin:0; font-size:0.8rem; color:var(--muted); text-align:center;', text: 'Відображає гармонійність навчання між дедлайнами, оцінками ECTS, фокусом та портфоліо.' })
    ]);

    const statusCard = h('section', { class: 'analytics-card', 'aria-label': 'Діаграма статусів завдань' }, [
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center;' }, [
        h('h3', { style: 'margin:0; font-size:1.05rem;', text: '🎯 Баланс виконання завдань' }),
        badge('badge-DONE', stats.percent + '% виконано')
      ]),
      buildDonutChart([
        { label: 'Виконано', value: stats.done, color: '#16a34a' },
        { label: 'У роботі', value: stats.inProgress, color: '#2563eb' },
        { label: 'Заплановано', value: stats.planned, color: '#94a3b8' }
      ], stats.done + '/' + stats.total, 'Готово', ''),
      h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap; font-size:0.82rem; color:var(--text-secondary);' }, [
        badge(stats.overdue > 0 ? 'badge-overdue' : 'badge-DONE', '🚨 Прострочено: ' + stats.overdue),
        badge('badge-soon', '⏳ Найближчі 3 дні: ' + stats.dueSoon),
        badge('badge-IN_PROGRESS', '☑️ Етапи: ' + stats.subtasksDone + '/' + stats.subtasksTotal)
      ])
    ]);

    const timeBudgetCard = h('section', { class: 'analytics-card', 'aria-label': 'Часовий бюджет та пріоритети' }, [
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center;' }, [
        h('h3', { style: 'margin:0; font-size:1.05rem;', text: '⏳ Розподіл пріоритетів і часу' }),
        badge('badge-IN_PROGRESS', stats.totalMinutes + ' хв план')
      ]),
      buildDonutChart([
        { label: 'Високий пріоритет', value: stats.high, color: '#dc2626' },
        { label: 'Середній пріоритет', value: stats.medium, color: '#d97706' },
        { label: 'Низький пріоритет', value: stats.low, color: '#10b981' }
      ], String(stats.high), 'Високий', ' завд.'),
      h('div', { style: 'font-size:0.82rem; color:var(--muted); display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;' }, [
        h('span', { text: '✅ Опрацьовано: ' + stats.doneMinutes + ' хв' }),
        h('span', { style: 'color:var(--primary); font-weight:700;', text: '⏳ Залишок: ' + stats.remainingMinutes + ' хв' })
      ])
    ]);

    container.appendChild(h('div', { class: 'analytics-grid' }, [radarCard, statusCard, timeBudgetCard]));

    /* ---------- 5. Порівняльний графік кореляції «Прогрес завдань vs Бали ECTS» + Телеметрія пам'яті/FPS ---------- */
    const scoreBySubj = {};
    courses.forEach((c) => {
      scoreBySubj[c.subject.toLocaleLowerCase('uk-UA')] = Number(c.score) || 0;
    });

    const dualBarsPanel = h('section', { class: 'panel', style: 'margin:0;' }, [
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:12px;' }, [
        h('h3', { style: 'margin:0; font-size:1.05rem;', text: '📊 Кореляція дисциплін: Завдання (%) vs Оцінка ECTS (0–100)' }),
        badge('badge-IN_PROGRESS', breakdown.length + ' предм.')
      ]),
      breakdown.length === 0
        ? h('p', { style: 'color:var(--muted); margin:0;', text: 'Додайте завдання у навчальний план для побудови порівняльної гістограми.' })
        : h('div', { style: 'display:flex; flex-direction:column; gap:12px;' }, breakdown.slice(0, 7).map((item) => {
            const ectsScore = scoreBySubj[item.subject.toLocaleLowerCase('uk-UA')];
            return h('div', { class: 'dual-bar-group' }, [
              h('div', { style: 'display:flex; justify-content:space-between; font-size:0.84rem; font-weight:750; margin-bottom:4px;' }, [
                h('span', { text: '📘 ' + item.subject }),
                h('span', { style: 'color:var(--muted); font-size:0.78rem;', text: 'Завд.: ' + item.percent + '%' + (ectsScore !== undefined ? ' • ECTS: ' + ectsScore + ' б.' : '') })
              ]),
              h('div', { class: 'dual-bar-track', title: 'Прогрес виконання завдань: ' + item.percent + '%' }, [
                h('div', { class: 'dual-bar-fill tasks-fill', style: 'width:' + Math.max(3, item.percent) + '%;' })
              ]),
              ectsScore !== undefined ? h('div', { class: 'dual-bar-track', style: 'margin-top:3px;', title: 'Оцінка в журналі ECTS: ' + ectsScore + ' / 100' }, [
                h('div', { class: 'dual-bar-fill ects-fill', style: 'width:' + Math.max(3, ectsScore) + '%;' })
              ]) : null
            ]);
          }))
    ]);

    const fpsBadge = h('span', { class: 'badge badge-DONE', text: '60 FPS' });
    SP.DOM.startFpsProbe(fpsBadge);

    const bkd = diag.breakdownKB;
    const totalCalcKB = Math.max(0.5, diag.usedKB);
    const segDefs = [
      { label: 'Завдання', kb: bkd.tasks, color: '#3b82f6' },
      { label: 'Портфоліо', kb: bkd.portfolio, color: '#8b5cf6' },
      { label: 'ECTS', kb: bkd.grades, color: '#10b981' },
      { label: 'Картки', kb: bkd.flashcards, color: '#f59e0b' },
      { label: 'Теми & Логи', kb: Math.round((bkd.themes + bkd.analytics) * 10) / 10, color: '#ec4899' }
    ];

    const telemetryPanel = h('section', { class: 'panel', style: 'margin:0; display:flex; flex-direction:column; justify-content:space-between; gap:14px;' }, [
      h('div', {}, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;' }, [
          h('h3', { style: 'margin:0; font-size:1.05rem;', text: '🏆 Ранг XP та Апаратна телеметрія RS6' }),
          fpsBadge
        ]),
        h('div', { class: 'telemetry-meter', style: 'margin-bottom:12px;' }, [
          h('div', { style: 'display:flex; justify-content:space-between; font-size:0.86rem; font-weight:800;' }, [
            h('span', { text: 'Рівень ' + stats.rankLevel + ': ' + stats.rankTitle }),
            h('span', { style: 'color:var(--primary);', text: stats.xp + ' / ' + stats.nextRankXp + ' XP' })
          ]),
          h('div', { class: 'progress-track', style: 'height:10px; min-width:0;' }, [
            h('div', { class: 'progress-fill', style: 'width:' + stats.rankProgress + '%;' })
          ])
        ]),
        h('div', { class: 'telemetry-meter' }, [
          h('div', { style: 'display:flex; justify-content:space-between; font-size:0.84rem; font-weight:750;' }, [
            h('span', { text: '💾 Сегментація пам’яті localStorage:' }),
            h('span', { style: 'color:var(--primary);', text: diag.usedKB + ' КБ (' + diag.percent + '% від 5 МБ)' })
          ]),
          h('div', { class: 'storage-segmented-bar' }, segDefs.map((sg) =>
            h('div', {
              style: 'width:' + Math.max(4, Math.round((sg.kb / totalCalcKB) * 100)) + '%; background:' + sg.color + ';',
              title: sg.label + ': ' + sg.kb + ' КБ'
            })
          )),
          h('div', { style: 'display:flex; gap:10px; flex-wrap:wrap; font-size:0.75rem; color:var(--muted); margin-top:4px;' },
            segDefs.map((sg) => h('span', {}, [
              h('span', { class: 'legend-dot', style: 'width:8px; height:8px; background:' + sg.color + '; margin-right:4px;' }),
              sg.label + ': ' + sg.kb + ' КБ'
            ]))
          )
        ])
      ]),
      h('div', { style: 'font-size:0.79rem; color:var(--muted); padding-top:8px; border-top:1px dashed var(--border);' }, [
        '⚡ Рушій StudyPlanner v7.1 (build 712) RS6: Map O(1) (' + manager.tasks.length + ' завд.), Zero-Overdraw GPU-шар, Python REST API (порт 8712) готовий.'
      ])
    ]);

    container.appendChild(h('div', { class: 'extra-widgets-grid', style: 'margin-top:0; margin-bottom:20px;' }, [
      dualBarsPanel,
      telemetryPanel
    ]));

    /* ---------- 5.5. Поглиблена Аналітика Екосистеми: ЦК F3, Word 365 & Презентації ---------- */
    const tDataEco = storage.getTeacherData ? storage.getTeacherData() : null;
    const tDiscs = (SP.TeacherView && SP.TeacherView.DISCIPLINES) ? SP.TeacherView.DISCIPLINES : [];
    const wordList = (SP.WordProcessor && SP.WordProcessor.load) ? SP.WordProcessor.load() : [];
    const slideList = (SP.PresentationsStudio && SP.PresentationsStudio.load) ? SP.PresentationsStudio.load() : [];
    const totalWordWords = wordList.reduce((acc, w) => acc + ((String(w.html || '').replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length)), 0);
    const totalSlidesCnt = slideList.reduce((acc, dk) => acc + (Array.isArray(dk.slides) ? dk.slides.length : 0), 0);

    if (tDiscs.length || wordList.length || slideList.length) {
      const f3Rows = tDiscs.map((d) => {
        const cp = (tDataEco && tDataEco.coursesProgress && tDataEco.coursesProgress[d.id]) || { readHours: 0, plannedHours: d.plannedHours };
        const hrsPct = Math.round(((cp.readHours || 0) / Math.max(1, cp.plannedHours || d.plannedHours)) * 100);
        let sSum = 0; let sCnt = 0;
        if (tDataEco && Array.isArray(tDataEco.students)) {
          tDataEco.students.forEach((st) => {
            if (st.grades && st.grades[d.id] && Number(st.grades[d.id].final) > 0) {
              sSum += Number(st.grades[d.id].final);
              sCnt++;
            }
          });
        }
        const sAvg = sCnt > 0 ? Math.round((sSum / sCnt) * 10) / 10 : 0;
        return h('div', { class: 'dual-bar-group' }, [
          h('div', { style: 'display:flex; justify-content:space-between; font-size:0.83rem; font-weight:750; margin-bottom:4px;' }, [
            h('span', { text: d.icon + ' ' + d.title + ' (' + d.code + ')' }),
            h('span', { style: 'color:var(--muted);', text: 'Години: ' + (cp.readHours || 0) + '/' + (cp.plannedHours || d.plannedHours) + ' (' + hrsPct + '%) • Сер. бал потоку: ' + sAvg })
          ]),
          h('div', { class: 'dual-bar-track' }, [
            h('div', { class: 'dual-bar-fill tasks-fill', style: 'width:' + Math.min(100, Math.max(4, hrsPct)) + '%;' })
          ])
        ]);
      });

      container.appendChild(h('div', { class: 'extra-widgets-grid', style: 'margin-bottom:20px;' }, [
        h('section', { class: 'panel', style: 'margin:0;' }, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;' }, [
            h('h3', { style: 'margin:0; font-size:1.05rem;', text: '👩‍🏫 Аналітика Циклової Комісії F3 (5 дисциплін)' }),
            h('a', { href: '#/teacher', class: 'btn btn-small', text: 'До кабінету →' })
          ]),
          h('div', { style: 'display:flex; flex-direction:column; gap:10px;' }, f3Rows)
        ]),
        h('section', { class: 'panel', style: 'margin:0;' }, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;' }, [
            h('h3', { style: 'margin:0; font-size:1.05rem;', text: '📘 Офісні студії та Dev-телеметрія' }),
            h('button', { type: 'button', class: 'btn btn-small', text: '>_ Консоль (F9)', onclick: () => { if (SP.DevConsole) SP.DevConsole.openModal('owner'); } })
          ]),
          h('div', { class: 'portfolio-mini-metrics' }, [
            h('div', { class: 'p-mini-stat' }, [
              h('strong', { text: wordList.length + ' док.' }),
              h('span', { text: totalWordWords + ' слів у Word 365' })
            ]),
            h('div', { class: 'p-mini-stat' }, [
              h('strong', { text: slideList.length + ' през.' }),
              h('span', { text: totalSlidesCnt + ' слайдів PowerPoint' })
            ]),
            h('div', { class: 'p-mini-stat' }, [
              h('strong', { text: (storage.getMultiNotes ? storage.getMultiNotes().length : 0) + ' нот.' }),
              h('span', { text: 'Мульти-нотатник Pro' })
            ]),
            h('div', { class: 'p-mini-stat' }, [
              h('strong', { text: (tDataEco && tDataEco.students ? tDataEco.students.length : 0) + ' студ.' }),
              h('span', { text: 'Контингент журналу ЦК' })
            ])
          ])
        ])
      ]));
    }

    /* ---------- 6. Зведена аналітична таблиця успішності за предметами (RS6 Matrix) ---------- */
    if (breakdown.length === 0) return;

    const matrixTbody = h('tbody', {}, breakdown.map((item, idx) =>
      h('tr', { class: 'smart-row' }, [
        h('td', { 'data-label': '№', style: 'font-weight:800; color:var(--muted); width:44px;', text: String(idx + 1) }),
        h('td', { 'data-label': 'Дисципліна' }, [
          h('strong', { style: 'color:var(--text);', text: '📘 ' + item.subject })
        ]),
        h('td', { 'data-label': 'Всього', style: 'font-weight:800;', text: String(item.total) }),
        h('td', { 'data-label': 'Час', text: item.minutesTotal + ' хв' }),
        h('td', { 'data-label': 'У роботі', text: String(item.inProgress) }),
        h('td', { 'data-label': 'Виконано' }, [badge('badge-DONE', String(item.done))]),
        h('td', { 'data-label': 'Прострочено' }, [
          item.overdue > 0 ? badge('badge-overdue', String(item.overdue)) : h('span', { style: 'color:var(--muted);', text: '0' })
        ]),
        h('td', { 'data-label': 'Підзавдання', text: item.subtasksTotal > 0 ? (item.subtasksDone + '/' + item.subtasksTotal) : '—' }),
        h('td', { 'data-label': 'Прогрес', style: 'min-width:140px;' }, [
          h('div', { style: 'display:flex; align-items:center; gap:8px;' }, [
            h('div', { class: 'subject-stat-bar', style: 'flex:1;' }, [
              h('div', { class: 'subject-stat-fill', style: 'width:' + item.percent + '%;' })
            ]),
            h('strong', { style: 'font-size:0.82rem; min-width:38px;', text: item.percent + '%' })
          ])
        ]),
        h('td', { class: 'actions-cell', 'data-label': 'Дія' }, [
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            text: '📋 У таблицю',
            onclick: () => {
              filter.reset();
              filter.subject = item.subject;
              storage.setViewMode('table');
              global.location.hash = '#/';
            }
          })
        ])
      ])
    ));

    container.appendChild(h('section', { class: 'smart-table-shell', 'aria-label': 'Зведена таблиця успішності за предметами' }, [
      h('div', { class: 'smart-table-toolbar' }, [
        h('div', { class: 'smart-toolbar-left' }, [
          h('span', { class: 'smart-table-badge', text: '📊 Матриця дисциплін RS6' }),
          h('strong', { style: 'font-size:0.95rem;', text: 'Детальна зведена таблиця виконання та часового бюджету за предметами' })
        ]),
        h('div', { class: 'smart-toolbar-right' }, [
          h('a', { class: 'btn btn-small btn-primary', href: '#/grades', text: '🎓 Перейти до оцінок ECTS →' })
        ])
      ]),
      h('div', { class: 'smart-table-scroll' }, [
        h('table', { id: 'analytics-subject-table', class: 'smart-table is-zebra' }, [
          h('thead', {}, [
            h('tr', {}, [
              h('th', { scope: 'col', text: '№' }),
              h('th', { scope: 'col', text: 'Дисципліна' }),
              h('th', { scope: 'col', text: 'Всього' }),
              h('th', { scope: 'col', text: '⏳ Бюджет' }),
              h('th', { scope: 'col', text: 'Робота' }),
              h('th', { scope: 'col', text: '✅ Готово' }),
              h('th', { scope: 'col', text: '🚨 Борг' }),
              h('th', { scope: 'col', text: '☑️ Етапи' }),
              h('th', { scope: 'col', text: 'Прогрес' }),
              h('th', { scope: 'col', text: 'Перехід' })
            ])
          ]),
          matrixTbody
        ])
      ])
    ]));
  }

  SP.AnalyticsView = {
    buildDonutChart: buildDonutChart,
    render: render
  };
})(window);
