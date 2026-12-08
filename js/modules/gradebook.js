/**
 * modules/gradebook.js — [UI Subsystem] Інтерактивний Журнал оцінок, Візуальний розподіл ECTS та Симулятор стипендії (#/grades).
 * Версія 7.1 (build 712) RS6 (Redstone 6) — Автор: Максим Ковалишин.
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});

  const COURSE_STATUS = Object.freeze({
    STUDYING: { code: 'STUDYING', label: '⏳ Вивчається' },
    PASSED: { code: 'PASSED', label: '✅ Складено' },
    AUTO: { code: 'AUTO', label: '🌟 Автомат' },
    RETAKE: { code: 'RETAKE', label: '🔄 Перездача' }
  });

  const CONTROL_TYPES = Object.freeze({
    EXAM: 'Іспит',
    CREDIT: 'Залік',
    COURSEWORK: 'Курсова'
  });

  const DEMO_GRADES = [
    { id: 'gr-1', subject: 'Вебпрограмування', credits: 5, score: 97, control: 'EXAM', status: 'AUTO' },
    { id: 'gr-2', subject: 'Алгоритми і Python', credits: 5, score: 95, control: 'EXAM', status: 'AUTO' },
    { id: 'gr-3', subject: 'Вища математика', credits: 6, score: 91, control: 'EXAM', status: 'PASSED' },
    { id: 'gr-4', subject: 'Фізика', credits: 5, score: 87, control: 'EXAM', status: 'STUDYING' },
    { id: 'gr-5', subject: 'Біологія та генетика', credits: 3, score: 89, control: 'CREDIT', status: 'PASSED' },
    { id: 'gr-6', subject: 'Англійська мова за проф. спрямуванням', credits: 4, score: 93, control: 'CREDIT', status: 'AUTO' },
    { id: 'gr-7', subject: 'Архітектура та дизайн інтерфейсів', credits: 4, score: 96, control: 'COURSEWORK', status: 'PASSED' }
  ];

  let undoBuffer = null;

  function scoreToEcts(score) {
    const s = Number(score) || 0;
    if (s >= 90) return { letter: 'A', national: 'Відмінно (5)', gpa: 4.0, cls: 'badge-DONE', color: '#16a34a' };
    if (s >= 82) return { letter: 'B', national: 'Добре (4+)', gpa: 3.5, cls: 'badge-IN_PROGRESS', color: '#2563eb' };
    if (s >= 74) return { letter: 'C', national: 'Добре (4)', gpa: 3.0, cls: 'badge-IN_PROGRESS', color: '#0891b2' };
    if (s >= 64) return { letter: 'D', national: 'Задовільно (3+)', gpa: 2.5, cls: 'badge-today', color: '#d97706' };
    if (s >= 60) return { letter: 'E', national: 'Задовільно (3)', gpa: 2.0, cls: 'badge-PLANNED', color: '#64748b' };
    if (s >= 35) return { letter: 'FX', national: 'Незадовільно (перездача)', gpa: 0.0, cls: 'badge-overdue', color: '#dc2626' };
    return { letter: 'F', national: 'Незадовільно (повторний курс)', gpa: 0.0, cls: 'badge-overdue', color: '#991b1b' };
  }

  function getCourses(storage) {
    let list = storage.getGrades();
    if (!list) {
      list = DEMO_GRADES.map((g) => Object.assign({}, g));
      storage.setGrades(list);
    }
    return list;
  }

  function getPassedCount(storage) {
    const list = getCourses(storage);
    let count = 0;
    for (let i = 0; i < list.length; i++) {
      if (list[i].status === 'PASSED' || list[i].status === 'AUTO') count++;
    }
    return count;
  }

  function computeSummary(courses) {
    let totalCredits = 0;
    let passedCredits = 0;
    let weightedSum = 0;
    let gpaWeighted = 0;
    let hasRetake = false;
    const dist = { A: 0, B: 0, C: 0, D: 0, E: 0, FX: 0 };

    for (let i = 0; i < courses.length; i++) {
      const c = courses[i];
      const cr = Math.max(1, Math.min(30, Number(c.credits) || 3));
      const sc = Math.max(0, Math.min(100, Number(c.score) || 0));
      const ects = scoreToEcts(sc);

      totalCredits += cr;
      weightedSum += sc * cr;
      gpaWeighted += ects.gpa * cr;

      const key = ects.letter === 'F' ? 'FX' : ects.letter;
      dist[key] = (dist[key] || 0) + 1;

      if (c.status === 'PASSED' || c.status === 'AUTO') passedCredits += cr;
      if (c.status === 'RETAKE' || sc < 60) hasRetake = true;
    }

    const avgScore = totalCredits > 0 ? Math.round((weightedSum / totalCredits) * 100) / 100 : 0;
    const gpa = totalCredits > 0 ? (gpaWeighted / totalCredits).toFixed(2) : '0.00';
    const overallEcts = scoreToEcts(Math.round(avgScore));

    let scholarshipLabel = 'Додайте предмети';
    let scholarshipCls = 'badge-PLANNED';
    if (courses.length > 0) {
      if (hasRetake) {
        scholarshipLabel = '⚠️ Потрібно закрити заборгованість (бал ≥ 60)';
        scholarshipCls = 'badge-overdue';
      } else if (avgScore >= 90) {
        scholarshipLabel = '🏆 Претендент на підвищену стипендію!';
        scholarshipCls = 'badge-DONE';
      } else if (avgScore >= 75) {
        scholarshipLabel = '🎓 Рейтинг академічної стипендії';
        scholarshipCls = 'badge-IN_PROGRESS';
      } else {
        const diff = (75 - avgScore).toFixed(1);
        scholarshipLabel = '📈 Ще +' + diff + ' б. до стипендіального порогу';
        scholarshipCls = 'badge-today';
      }
    }

    return {
      count: courses.length,
      totalCredits: totalCredits,
      passedCredits: passedCredits,
      weightedSum: weightedSum,
      avgScore: avgScore,
      gpa: gpa,
      overallLetter: courses.length > 0 ? overallEcts.letter : '—',
      scholarshipLabel: scholarshipLabel,
      scholarshipCls: scholarshipCls,
      distribution: dist
    };
  }

  function exportGradesCSV(courses) {
    const esc = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const rows = [
      ['№', 'Дисципліна', 'Форма контролю', 'Кредити ECTS', 'Бал (0-100)', 'ECTS', 'Національна шкала', 'Статус'].map(esc).join(';')
    ];
    courses.forEach((c, idx) => {
      const e = scoreToEcts(c.score);
      const st = COURSE_STATUS[c.status] ? COURSE_STATUS[c.status].label : c.status;
      rows.push([
        idx + 1,
        c.subject,
        CONTROL_TYPES[c.control] || 'Іспит',
        c.credits,
        c.score,
        e.letter,
        e.national,
        st
      ].map(esc).join(';'));
    });
    return '\uFEFF' + rows.join('\r\n');
  }

  function exportGradesMarkdown(courses, sum) {
    const lines = [
      '| № | Дисципліна | Контроль | ECTS кредити | Бал | Оцінка ECTS | Статус |',
      '|---:|---|---|---:|---:|:---:|---|'
    ];
    courses.forEach((c, i) => {
      const e = scoreToEcts(c.score);
      const st = COURSE_STATUS[c.status] ? COURSE_STATUS[c.status].label : c.status;
      lines.push(
        '| ' + (i + 1) +
        ' | ' + String(c.subject).replace(/\|/g, '\\|') +
        ' | ' + (CONTROL_TYPES[c.control] || 'Іспит') +
        ' | ' + c.credits +
        ' | **' + c.score + '**' +
        ' | `' + e.letter + '`' +
        ' | ' + st + ' |'
      );
    });
    lines.push('');
    lines.push('**Середній зважений бал:** ' + sum.avgScore + ' / 100 • **GPA:** ' + sum.gpa + ' • **Кредитів ECTS:** ' + sum.totalCredits);
    return lines.join('\n');
  }

  function render(container, opts) {
    const h = SP.DOM.h;
    const fragment = SP.DOM.fragment;
    const badge = SP.DOM.badge;
    const toast = SP.DOM.toast;

    const storage = opts.storage;
    const manager = opts.manager;
    const refresh = opts.onRouteRefresh;

    const courses = getCourses(storage);
    const summary = computeSummary(courses);

    function saveWithUndo(nextList, label) {
      undoBuffer = {
        label: label,
        snapshot: courses.map((c) => Object.assign({}, c))
      };
      storage.setGrades(nextList);
    }

    function undoGradeChange() {
      if (!undoBuffer) return;
      storage.setGrades(undoBuffer.snapshot);
      const lbl = undoBuffer.label;
      undoBuffer = null;
      toast('Скасовано: ' + lbl + ' ↩️', false);
      refresh();
    }

    container.appendChild(h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:18px;' }, [
      h('h1', { style: 'margin:0;' }, [
        '🎓 Журнал оцінок та Симулятор стипендії ECTS ',
        h('span', { class: 'badge-version', text: 'v7.1 RS6' })
      ]),
      h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap;' }, [
        undoBuffer ? h('button', {
          type: 'button',
          class: 'btn btn-small',
          text: '↩️ Скасувати',
          onclick: undoGradeChange
        }) : null,
        h('button', {
          type: 'button',
          class: 'btn btn-small',
          title: 'Автоматично додати у заліковку нові предмети з ваших завдань',
          text: '📥 Імпорт предметів із завдань',
          onclick: () => {
            const taskSubjects = manager.getSubjects();
            if (taskSubjects.length === 0) {
              toast('Спочатку додайте навчальні завдання зі списку дисциплін', true);
              return;
            }
            const existing = new Set(courses.map((c) => c.subject.toLocaleLowerCase('uk-UA')));
            const added = [];
            taskSubjects.forEach((subj) => {
              if (!existing.has(subj.toLocaleLowerCase('uk-UA'))) {
                added.push({
                  id: SP.newId('gr-'),
                  subject: subj,
                  credits: 4,
                  score: 88,
                  control: 'EXAM',
                  status: 'STUDYING'
                });
              }
            });
            if (added.length === 0) {
              toast('Усі предмети з ваших завдань уже є у журналі оцінок!', false);
              return;
            }
            saveWithUndo(courses.concat(added), 'імпорт предметів');
            toast('Додано дисциплін із завдань: ' + added.length + ' 📘', false, {
              actionLabel: '↩️ Скасувати',
              onAction: undoGradeChange
            });
            refresh();
          }
        }),
        h('button', {
          type: 'button',
          class: 'btn btn-small',
          text: '📋 Копіювати MD',
          onclick: () => {
            SP.DOM.copyText(exportGradesMarkdown(courses, summary)).then((ok) => {
              toast(ok ? 'Таблицю оцінок скопійовано у Markdown! 📋' : 'Не вдалося скопіювати', !ok);
            });
          }
        }),
        h('button', {
          type: 'button',
          class: 'btn btn-small btn-primary',
          text: '📊 Експорт .CSV',
          onclick: () => {
            SP.DOM.downloadFile(exportGradesCSV(courses), 'studyplanner-grades-ects-v7.1-rs6.csv', 'text/csv;charset=utf-8');
            toast('Журнал оцінок ECTS вивантажено у CSV!', false);
          }
        }),
        h('a', { class: 'btn btn-small', href: '#/portfolio', text: '💼 У Портфоліо →' })
      ])
    ]));

    // Верхні KPI-картки успішності
    const kpiGrid = h('div', { class: 'stats-grid' }, [
      h('div', { class: 'stat-card stat-progress' }, [
        h('div', { class: 'stat-card-header' }, [h('span', { class: 'stat-label', text: 'Середній зважений бал' }), h('span', { class: 'stat-icon', text: '🎯' })]),
        h('div', { class: 'stat-value', text: String(summary.avgScore) }),
        h('span', { style: 'font-size:0.78rem; color:var(--muted); margin-top:6px;', text: 'Зі 100 балів (зважено за ECTS)' })
      ]),
      h('div', { class: 'stat-card stat-done' }, [
        h('div', { class: 'stat-card-header' }, [h('span', { class: 'stat-label', text: 'Міжнародний GPA / ECTS' }), h('span', { class: 'stat-icon', text: '🏅' })]),
        h('div', { class: 'stat-value', text: summary.gpa + ' (' + summary.overallLetter + ')' }),
        h('span', { style: 'font-size:0.78rem; color:var(--muted); margin-top:6px;', text: 'За 4.0-бальною академічною шкалою' })
      ]),
      h('div', { class: 'stat-card' }, [
        h('div', { class: 'stat-card-header' }, [h('span', { class: 'stat-label', text: 'Кредити ECTS' }), h('span', { class: 'stat-icon', text: '📚' })]),
        h('div', { class: 'stat-value', text: summary.passedCredits + ' / ' + summary.totalCredits }),
        h('span', { style: 'font-size:0.78rem; color:var(--muted); margin-top:6px;', text: 'Зараховано із загального обсягу (' + summary.count + ' дисц.)' })
      ]),
      h('div', { class: 'stat-card' }, [
        h('div', { class: 'stat-card-header' }, [h('span', { class: 'stat-label', text: 'Стипендіальний статус' }), h('span', { class: 'stat-icon', text: '💎' })]),
        h('div', { style: 'margin-top:4px;' }, [badge(summary.scholarshipCls, summary.scholarshipLabel)]),
        h('span', { style: 'font-size:0.76rem; color:var(--muted); margin-top:8px;', text: 'Поріг: ≥75 звичайна • ≥90 підвищена' })
      ])
    ]);
    container.appendChild(kpiGrid);

    // Нова інтерактивна панель RS6: Візуальна смуга літер ECTS + What-If Симулятор цільового бала
    if (courses.length > 0) {
      const distColors = { A: '#16a34a', B: '#2563eb', C: '#0891b2', D: '#d97706', E: '#64748b', FX: '#dc2626' };
      const segs = ['A', 'B', 'C', 'D', 'E', 'FX'].filter((k) => summary.distribution[k] > 0);
      const distBar = h('div', { class: 'ects-stacked-bar' }, segs.map((k) => {
        const pct = Math.round((summary.distribution[k] / courses.length) * 100);
        return h('div', {
          class: 'ects-stacked-seg',
          style: 'width:' + Math.max(8, pct) + '%; background:' + distColors[k] + ';',
          title: 'Оцінка ' + k + ': ' + summary.distribution[k] + ' дисц. (' + pct + '%)'
        }, [k + ' (' + summary.distribution[k] + ')']);
      }));

      const simCrInput = h('input', { type: 'range', min: '2', max: '10', value: '5', style: 'width:110px; accent-color:var(--primary);' });
      const simScInput = h('input', { type: 'range', min: '60', max: '100', value: '95', style: 'width:130px; accent-color:var(--ok);' });
      const simOut = h('div', { style: 'font-size:0.85rem; font-weight:800; color:var(--primary);' });

      const updateSim = () => {
        const nextCr = Number(simCrInput.value);
        const nextSc = Number(simScInput.value);
        const projectedAvg = ((summary.weightedSum + nextCr * nextSc) / (summary.totalCredits + nextCr)).toFixed(2);
        simOut.textContent = 'Якщо скласти наступний курс (' + nextCr + ' кред.) на ' + nextSc + ' б. → новий середній бал буде: ' + projectedAvg;
      };
      simCrInput.addEventListener('input', updateSim);
      simScInput.addEventListener('input', updateSim);
      updateSim();

      container.appendChild(h('section', { class: 'panel ects-insights-panel' }, [
        h('div', { style: 'flex:1; min-width:240px;' }, [
          h('strong', { style: 'display:block; font-size:0.88rem; margin-bottom:6px;', text: '📊 Структура оцінок за європейською шкалою ECTS (A–FX):' }),
          distBar
        ]),
        h('div', { class: 'ects-simulator-box' }, [
          h('strong', { style: 'display:block; font-size:0.86rem; margin-bottom:4px;', text: '🧮 Симулятор «Що якщо?» (прогноз рейтингу):' }),
          h('div', { style: 'display:flex; gap:12px; align-items:center; flex-wrap:wrap; margin-bottom:4px; font-size:0.78rem; color:var(--muted);' }, [
            h('label', { style: 'display:inline-flex; align-items:center; gap:6px;' }, ['Кредити:', simCrInput]),
            h('label', { style: 'display:inline-flex; align-items:center; gap:6px;' }, ['Очікуваний бал:', simScInput])
          ]),
          simOut
        ])
      ]));
    }

    // Рядок додавання нової дисципліни у таблицю заліковки
    const subjInp = h('input', { type: 'text', placeholder: '➕ Нова дисципліна (напр. Машинне навчання)...', 'aria-label': 'Назва дисципліни' });
    const controlSel = h('select', { 'aria-label': 'Форма контролю' }, [
      h('option', { value: 'EXAM', text: '📝 Іспит' }),
      h('option', { value: 'CREDIT', text: '☑️ Залік' }),
      h('option', { value: 'COURSEWORK', text: '🎓 Курсова' })
    ]);
    const creditsInp = h('input', { type: 'number', min: '1', max: '30', value: '4', 'aria-label': 'Кредити ECTS', title: 'Кількість кредитів ECTS (1–30)' });
    const scoreInp = h('input', { type: 'number', min: '0', max: '100', value: '92', 'aria-label': 'Бал (0–100)', title: 'Оцінка за 100-бальною шкалою' });
    const statusSel = h('select', { 'aria-label': 'Статус дисципліни' }, [
      h('option', { value: 'STUDYING', text: '⏳ Вивчається' }),
      h('option', { value: 'PASSED', text: '✅ Складено' }),
      h('option', { value: 'AUTO', text: '🌟 Автомат' }),
      h('option', { value: 'RETAKE', text: '🔄 Перездача' })
    ]);

    const addCourse = () => {
      const name = subjInp.value.trim();
      if (!name) {
        subjInp.focus({ preventScroll: true });
        toast('Введіть назву навчальної дисципліни', true);
        return;
      }
      const cr = Math.max(1, Math.min(30, Number(creditsInp.value) || 4));
      const sc = Math.max(0, Math.min(100, Number(scoreInp.value) || 0));
      const next = courses.concat([{
        id: SP.newId('gr-'),
        subject: name.slice(0, 90),
        control: controlSel.value,
        credits: cr,
        score: sc,
        status: statusSel.value
      }]);
      saveWithUndo(next, 'додавання дисципліни');
      if (sc >= 90) SP.DOM.fireConfetti(1400);
      toast('Дисципліну «' + name + '» додано до журналу оцінок!', false, {
        actionLabel: '↩️ Скасувати',
        onAction: undoGradeChange
      });
      refresh();
    };
    subjInp.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); addCourse(); }
    });

    const quickAddRow = h('div', { class: 'smart-quick-add-bar grades-quick-add' }, [
      h('div', { class: 'qa-cell qa-title' }, [subjInp]),
      h('div', { class: 'qa-cell' }, [controlSel]),
      h('div', { class: 'qa-cell qa-num' }, [creditsInp]),
      h('div', { class: 'qa-cell qa-num' }, [scoreInp]),
      h('div', { class: 'qa-cell' }, [statusSel]),
      h('div', { class: 'qa-cell qa-submit' }, [
        h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '➕ Додати курс', onclick: addCourse })
      ])
    ]);

    const tbody = h('tbody');
    if (courses.length === 0) {
      tbody.appendChild(h('tr', {}, [
        h('td', { colspan: '8', class: 'smart-empty-cell' }, [
          h('div', { class: 'smart-empty-box' }, [
            h('strong', { text: '🎓 Журнал оцінок порожній' }),
            h('p', { text: 'Додайте ваші семестрові предмети вище або завантажте демонстраційну заліковку з 7 дисциплін.' }),
            h('button', {
              type: 'button',
              class: 'btn btn-small btn-primary',
              text: '✨ Завантажити демо-заліковку RS6 (7 предметів)',
              onclick: () => {
                saveWithUndo(DEMO_GRADES.map((g) => Object.assign({}, g)), 'завантаження демо-заліковки');
                SP.DOM.fireConfetti(1600);
                refresh();
              }
            })
          ])
        ])
      ]));
    } else {
      tbody.appendChild(fragment(courses.map((c, idx) => {
        const ects = scoreToEcts(c.score);

        const rowSubjInput = h('input', {
          type: 'text',
          class: 'grade-inline-text',
          value: c.subject,
          'aria-label': 'Назва предмета'
        });
        rowSubjInput.addEventListener('change', () => {
          const val = rowSubjInput.value.trim();
          if (!val) { rowSubjInput.value = c.subject; return; }
          const next = courses.map((x) => x.id === c.id ? Object.assign({}, x, { subject: val.slice(0, 90) }) : x);
          saveWithUndo(next, 'зміну назви предмета');
          refresh();
        });

        const rowControl = h('select', { class: 'smart-pill-select', 'aria-label': 'Форма контролю' }, [
          h('option', { value: 'EXAM', text: '📝 Іспит', selected: c.control === 'EXAM' }),
          h('option', { value: 'CREDIT', text: '☑️ Залік', selected: c.control === 'CREDIT' }),
          h('option', { value: 'COURSEWORK', text: '🎓 Курсова', selected: c.control === 'COURSEWORK' })
        ]);
        rowControl.addEventListener('change', () => {
          const next = courses.map((x) => x.id === c.id ? Object.assign({}, x, { control: rowControl.value }) : x);
          saveWithUndo(next, 'зміну форми контролю');
          refresh();
        });

        const rowCredits = h('input', {
          type: 'number',
          min: '1',
          max: '30',
          class: 'grade-num-input',
          value: String(c.credits),
          'aria-label': 'Кредити ECTS'
        });
        rowCredits.addEventListener('change', () => {
          const cr = Math.max(1, Math.min(30, Number(rowCredits.value) || 3));
          const next = courses.map((x) => x.id === c.id ? Object.assign({}, x, { credits: cr }) : x);
          saveWithUndo(next, 'зміну кредитів ECTS');
          refresh();
        });

        const rowScore = h('input', {
          type: 'number',
          min: '0',
          max: '100',
          class: 'grade-num-input score-input',
          value: String(c.score),
          'aria-label': 'Бал 0-100'
        });
        rowScore.addEventListener('change', () => {
          const sc = Math.max(0, Math.min(100, Number(rowScore.value) || 0));
          const next = courses.map((x) => x.id === c.id ? Object.assign({}, x, { score: sc }) : x);
          saveWithUndo(next, 'оновлення бала');
          if (sc >= 90 && c.score < 90) SP.DOM.fireConfetti(1200);
          refresh();
        });

        const stCls = (c.status === 'PASSED' || c.status === 'AUTO')
          ? 'status-DONE'
          : (c.status === 'RETAKE' ? 'prio-HIGH' : 'status-IN_PROGRESS');

        const rowStatus = h('select', { class: 'smart-pill-select ' + stCls, 'aria-label': 'Статус предмета' }, [
          h('option', { value: 'STUDYING', text: '⏳ Вивчається', selected: c.status === 'STUDYING' }),
          h('option', { value: 'PASSED', text: '✅ Складено', selected: c.status === 'PASSED' }),
          h('option', { value: 'AUTO', text: '🌟 Автомат', selected: c.status === 'AUTO' }),
          h('option', { value: 'RETAKE', text: '🔄 Перездача', selected: c.status === 'RETAKE' })
        ]);
        rowStatus.addEventListener('change', () => {
          const next = courses.map((x) => x.id === c.id ? Object.assign({}, x, { status: rowStatus.value }) : x);
          saveWithUndo(next, 'зміну статусу дисципліни');
          if (rowStatus.value === 'PASSED' || rowStatus.value === 'AUTO') SP.DOM.fireConfetti(1300);
          toast('Статус дисципліни оновлено!', false);
          refresh();
        });

        return h('tr', { class: 'smart-row' }, [
          h('td', { 'data-label': '№', style: 'font-weight:800; color:var(--muted); width:46px;', text: String(idx + 1) }),
          h('td', { 'data-label': 'Дисципліна' }, [rowSubjInput]),
          h('td', { 'data-label': 'Контроль' }, [rowControl]),
          h('td', { 'data-label': 'Кредити ECTS' }, [rowCredits]),
          h('td', { 'data-label': 'Бал (0–100)' }, [rowScore]),
          h('td', { 'data-label': 'Шкала ECTS' }, [
            h('div', { style: 'display:flex; align-items:center; gap:6px; flex-wrap:wrap;' }, [
              badge(ects.cls, ects.letter),
              h('span', { style: 'font-size:0.8rem; color:var(--text-secondary); font-weight:600;', text: ects.national })
            ])
          ]),
          h('td', { 'data-label': 'Статус' }, [rowStatus]),
          h('td', { class: 'actions-cell', 'data-label': 'Дії' }, [
            h('div', { class: 'cell-actions-wrap' }, [
              h('button', {
                type: 'button',
                class: 'table-icon-action danger',
                title: 'Видалити дисципліну з журналу оцінок',
                text: '🗑️',
                onclick: () => {
                  const next = courses.filter((x) => x.id !== c.id);
                  saveWithUndo(next, 'видалення «' + c.subject.slice(0, 22) + '»');
                  toast('Дисципліну видалено з журналу', false, {
                    actionLabel: '↩️ Скасувати',
                    onAction: undoGradeChange
                  });
                  refresh();
                }
              })
            ])
          ])
        ]);
      })));
    }

    const tableShell = h('section', { class: 'smart-table-shell', 'aria-label': 'Таблиця оцінок та кредитів ECTS' }, [
      h('div', { class: 'smart-table-toolbar' }, [
        h('div', { class: 'smart-toolbar-left' }, [
          h('span', { class: 'smart-table-badge', text: '🎓 Таблиця ECTS RS6' }),
          h('span', { style: 'font-size:0.84rem; color:var(--text-secondary); font-weight:600;', text: 'Редагуйте бали, кредити та статуси прямо в комірках — GPA синхронізується з Портфоліо та Графіками!' })
        ]),
        h('div', { class: 'smart-toolbar-right' }, [
          courses.length > 0 ? h('button', {
            type: 'button',
            class: 'btn btn-small',
            text: '🔄 Скинути на демо',
            onclick: () => {
              saveWithUndo(DEMO_GRADES.map((g) => Object.assign({}, g)), 'скидання демо-заліковки');
              toast('Відновлено 7 демонстраційних дисциплін RS6', false, {
                actionLabel: '↩️ Скасувати',
                onAction: undoGradeChange
              });
              refresh();
            }
          }) : null,
          courses.length > 0 ? h('button', {
            type: 'button',
            class: 'btn btn-small btn-danger',
            text: '🧹 Очистити всі',
            onclick: async () => {
              const ok = await SP.DOM.confirmDelete('Очистити журнал оцінок?', 'Усі записи заліковки буде очищено (можна повернути кнопкою Скасувати).');
              if (!ok) return;
              saveWithUndo([], 'очищення заліковки');
              toast('Журнал оцінок очищено', false, {
                actionLabel: '↩️ Скасувати',
                onAction: undoGradeChange
              });
              refresh();
            }
          }) : null
        ])
      ]),
      quickAddRow,
      h('div', { class: 'smart-table-scroll' }, [
        h('table', { id: 'grades-table', class: 'smart-table is-zebra' }, [
          h('thead', {}, [
            h('tr', {}, [
              h('th', { scope: 'col', text: '№' }),
              h('th', { scope: 'col', text: 'Навчальна дисципліна' }),
              h('th', { scope: 'col', text: 'Контроль' }),
              h('th', { scope: 'col', text: 'ECTS' }),
              h('th', { scope: 'col', text: 'Бал (0–100)' }),
              h('th', { scope: 'col', text: 'Оцінка ECTS' }),
              h('th', { scope: 'col', text: 'Статус здачі' }),
              h('th', { scope: 'col', text: 'Дії' })
            ])
          ]),
          tbody,
          courses.length > 0 ? h('tfoot', {}, [
            h('tr', { class: 'smart-summary-foot' }, [
              h('td', { colspan: '8' }, [
                h('div', { class: 'smart-tfoot-inner' }, [
                  h('strong', { text: '📊 Підсумок семестру:' }),
                  h('span', { text: 'Дисциплін: ' + summary.count }),
                  h('span', { text: 'Сума кредитів: ' + summary.totalCredits + ' ECTS' }),
                  h('span', { style: 'color:var(--primary); font-weight:800;', text: 'Середній зважений бал: ' + summary.avgScore }),
                  h('span', { style: 'color:var(--ok); font-weight:800;', text: 'GPA: ' + summary.gpa + ' / 4.00 (' + summary.overallLetter + ')' })
                ])
              ])
            ])
          ]) : null
        ])
      ])
    ]);

    container.appendChild(tableShell);
  }

  SP.GradebookView = {
    render: render,
    getCourses: getCourses,
    getPassedCount: getPassedCount,
    computeSummary: computeSummary,
    scoreToEcts: scoreToEcts
  };
})(window);
