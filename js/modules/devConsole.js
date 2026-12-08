/**
 * modules/devConsole.js — [Developer & Admin Subsystem] Системна консоль, Режим розробника,
 * Live HUD телеметрії, перехоплювач логів JS та інспектор localStorage для Власника та Викладача.
 * Версія v7.4.2 (build 754) RS8 — Автор платформи: Максим Ковалишин (К-41, CEO @MaxNT_Official).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;

  let deps = null;
  let hudTimerId = null;
  let hudFps = 60;
  let isHooked = false;

  const runtimeLogs = [];
  const cmdHistory = [];
  let cmdHistCursor = -1;
  const terminalLines = [
    { type: 'sys', text: 'StudyPlanner RS6 Terminal v7.4.2 (build 754) • Автономне ядро DOM/Storage' },
    { type: 'muted', text: 'Введіть `help` для перегляду доступних команд, `status` для телеметрії або `dev on` для активації режиму розробника.' }
  ];

  function pushRuntimeLog(level, msg) {
    runtimeLogs.unshift({
      ts: new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      level: level || 'LOG',
      msg: String(msg || '')
    });
    if (runtimeLogs.length > 80) runtimeLogs.length = 80;
  }

  function installConsoleHook() {
    if (isHooked) return;
    isHooked = true;
    ['log', 'warn', 'error'].forEach((lvl) => {
      const orig = global.console && typeof global.console[lvl] === 'function' ? global.console[lvl].bind(global.console) : null;
      if (!orig) return;
      global.console[lvl] = function () {
        try {
          const text = Array.prototype.slice.call(arguments).map((a) => {
            if (typeof a === 'string') return a;
            try { return JSON.stringify(a); } catch (e) { return String(a); }
          }).join(' ');
          pushRuntimeLog(lvl.toUpperCase(), text.slice(0, 320));
        } catch (err) {}
        return orig.apply(global.console, arguments);
      };
    });
    global.addEventListener('error', (ev) => {
      pushRuntimeLog('ERR', (ev.message || 'Runtime error') + (ev.lineno ? ' (рядок ' + ev.lineno + ')' : ''));
    });
  }

  function pushTerm(type, text) {
    terminalLines.push({ type: type || 'out', text: String(text || '') });
    if (terminalLines.length > 160) terminalLines.shift();
  }

  function getPrefsSafe() {
    return (deps && deps.storage) ? deps.storage.getUiPrefs() : {};
  }

  function setPrefsSafe(patch) {
    if (deps && deps.storage) return deps.storage.setUiPrefs(patch);
    return {};
  }

  function getOwnerPerms() {
    const od = (deps && deps.storage && deps.storage.getOwnerData) ? deps.storage.getOwnerData() : null;
    return (od && od.permissions) ? od.permissions : {
      ownerRootAccess: true,
      teacherConsoleAccess: true,
      teacherDevModeAccess: true,
      allowConsoleEval: true
    };
  }

  function checkConsoleAllowed(role) {
    const p = getOwnerPerms();
    if (role === 'owner') return p.ownerRootAccess !== false;
    if (role === 'teacher') return p.teacherConsoleAccess !== false;
    return Boolean(p.studentDevModeAccess);
  }

  function syncDevModeToDom() {
    const prefs = getPrefsSafe();
    const isDev = Boolean(prefs.devMode);
    const isOutline = isDev && Boolean(prefs.devOutline);
    const isHud = isDev && Boolean(prefs.devPerfHud);

    doc.documentElement.setAttribute('data-dev-mode', isDev ? 'on' : 'off');
    doc.documentElement.setAttribute('data-dev-outline', isOutline ? 'on' : 'off');

    const existHud = doc.getElementById('sp-dev-hud');
    if (!isHud) {
      if (existHud && existHud.parentNode) existHud.parentNode.removeChild(existHud);
      if (hudTimerId) { global.clearInterval(hudTimerId); hudTimerId = null; }
      return;
    }

    if (!existHud) {
      const h = SP.DOM.h;
      const hudText = h('span', { id: 'sp-dev-hud-metrics', text: 'DEV • 60 FPS' });
      const hudBox = h('div', { id: 'sp-dev-hud', class: 'sp-dev-hud no-print', role: 'status', 'aria-label': 'Developer HUD' }, [
        h('span', { class: 'sp-dev-hud-dot' }),
        hudText,
        h('button', {
          type: 'button',
          class: 'sp-dev-hud-btn',
          title: 'Відкрити системну консоль (F9 / Ctrl+~)',
          text: '>_',
          onclick: () => openModal(global.location.hash.indexOf('#/teacher') === 0 ? 'teacher' : 'owner')
        }),
        h('button', {
          type: 'button',
          class: 'sp-dev-hud-btn',
          title: 'Увімкнути/вимкнути контури DOM-блоків',
          text: '🧱',
          onclick: () => {
            const p = getPrefsSafe();
            setPrefsSafe({ devOutline: !p.devOutline });
            syncDevModeToDom();
          }
        }),
        h('button', {
          type: 'button',
          class: 'sp-dev-hud-btn',
          title: 'Приховати HUD',
          text: '✕',
          onclick: () => {
            setPrefsSafe({ devPerfHud: false });
            syncDevModeToDom();
          }
        })
      ]);
      doc.body.appendChild(hudBox);

      let frames = 0;
      let lastT = global.performance ? global.performance.now() : Date.now();
      const tick = () => {
        if (!doc.getElementById('sp-dev-hud')) return;
        frames++;
        const nowT = global.performance ? global.performance.now() : Date.now();
        if (nowT - lastT >= 1000) {
          hudFps = Math.max(1, Math.min(240, Math.round((frames * 1000) / (nowT - lastT))));
          frames = 0;
          lastT = nowT;
        }
        global.requestAnimationFrame(tick);
      };
      global.requestAnimationFrame(tick);

      const refreshHud = () => {
        const el = doc.getElementById('sp-dev-hud-metrics');
        if (!el) return;
        const domNodes = doc.querySelectorAll('*').length;
        const diag = (deps && deps.storage) ? deps.storage.getDiagnostics() : { usedKB: 0 };
        const hash = global.location.hash || '#/';
        el.textContent = 'DEV ' + hudFps + ' FPS • ' + domNodes + ' DOM • ' + diag.usedKB + ' КБ • ' + hash;
      };
      refreshHud();
      if (hudTimerId) global.clearInterval(hudTimerId);
      hudTimerId = global.setInterval(refreshHud, 1000);
    }
  }

  function runCommand(rawCmd, role, onStateChange) {
    const line = String(rawCmd || '').trim();
    if (!line) return;
    cmdHistory.unshift(line);
    if (cmdHistory.length > 40) cmdHistory.length = 40;
    cmdHistCursor = -1;

    pushTerm('cmd', (role === 'owner' ? 'root@owner' : 'teacher@f3') + ':~$ ' + line);

    const parts = line.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg1 = parts[1] || '';
    const rest = line.slice(parts[0].length).trim();

    const storage = deps ? deps.storage : null;
    const manager = deps ? deps.manager : null;

    if (cmd === 'help' || cmd === '?') {
      [
        'Доступні команди консолі StudyPlanner v7.4.2 RS8:',
        '  snow on|off|light|medium|blizzard — зимовий режим і сила снігопаду ❄️',
        '  xmas | fireworks | shchedryk       — листівка, салют, мелодія «Щедрик» 🎄',
        '  settings [розділ] | prefs          — Центр налаштувань / поточні налаштування ⚙️',
        '  start | lock                       — меню «Пуск» / екран блокування (RS8)',
        '  status                — загальний стан системи, версії та сховища',
        '  whoami                — поточна роль і рівень прав доступу',
        '  dev on | dev off      — увімкнути або вимкнути Режим розробника',
        '  hud on | hud off      — показати / приховати живий Developer HUD',
        '  outline on | off      — підсвічування сітки й меж усіх блоків CSS',
        '  stats                 — детальна статистика задач, балів та контенту',
        '  students [пошук]      — вибірка студентів ЦК F3 та середній бал',
        '  storage list          — перелік усіх ключів localStorage та їх розмір',
        '  storage get <ключ>    — показати вміст ключа (напр. studyplanner.uiPrefs)',
        '  goto <маршрут>        — перехід (#/, #/owner, #/teacher, #/docs, #/slides, #/analytics)',
        '  theme <id>            — перемкнути тему (rs6, faculty, royal, dark, ivory...)',
        '  perf                  — діагностика DOM-дерева, FPS та localStorage',
        '  audit                 — перевірка підсистем SP.* та ресурсів',
        '  oobe teacher | owner  — запустити чорне OOBE-привітання',
        '  eval <js>             — виконати JS-вираз (якщо увімкнено Dev Mode + Eval)',
        '  lms [list]            — призначення студентам: статистика, здачі, на перевірці',
        '  grades log            — останні 12 змін оцінок (журнал аудиту)',
        '  grade <прізвище> <дисц> <m1|lab|m2|final> <бал|del> — змінити / видалити оцінку',
        '  logs [err]            — журнал runtime-подій і помилок',
        '  backup                — завантажити повну резервну копію (.json)',
        '  storage del <ключ> --yes — видалити ключ (лише власник)',
        '  bell                  — стан дзвінка та поточної пари',
        '  bench                 — час повного перемальовування поточного маршруту',
        '  history               — історія введених команд',
        '  notify <текст> | notify off — системне оголошення для всіх (власник)',
        '  clear                 — очистити екран термінала',
        'Підказка: Tab — автодоповнення, ↑/↓ — історія команд.'
      ].forEach((l) => pushTerm('out', l));
    } else if (cmd === 'clear' || cmd === 'cls') {
      terminalLines.length = 0;
      pushTerm('sys', 'Термінал очищено.');
    } else if (cmd === 'whoami') {
      const perms = getOwnerPerms();
      if (role === 'owner') {
        pushTerm('ok', 'Максим Ковалишин • Група К-41 • Role: ROOT OWNER (@MaxNT_Official) • Повні права адміністратора.');
      } else {
        pushTerm('ok', 'Солонинко Наталія Миколаївна • Голова ЦК F3 (Каб. № 55) • Доступ до консолі: ' + (perms.teacherConsoleAccess ? 'АКТИВНИЙ' : 'ОБМЕЖЕНИЙ') + ' • DevMode: ' + (perms.teacherDevModeAccess ? 'ДОЗВОЛЕНО' : 'ВИМК.'));
      }
    } else if (cmd === 'status') {
      const diag = storage ? storage.getDiagnostics() : { usedKB: 0, percent: 0 };
      const docs = (SP.WordProcessor && SP.WordProcessor.load) ? SP.WordProcessor.load() : [];
      const decks = (SP.PresentationsStudio && SP.PresentationsStudio.load) ? SP.PresentationsStudio.load() : [];
      const tData = storage ? storage.getTeacherData() : null;
      const p = getPrefsSafe();
      pushTerm('ok', 'StudyPlanner ' + (SP.VERSION || '7.2.2') + ' (build ' + (SP.BUILD || '724') + ') • Маршрут: ' + (global.location.hash || '#/'));
      pushTerm('out', 'Завдань: ' + (manager ? manager.tasks.length : 0) + ' • Студентів ЦК: ' + (tData && tData.students ? tData.students.length : 0) + ' • Документів Word: ' + docs.length + ' • Презентацій: ' + decks.length);
      pushTerm('out', 'Пам’ять localStorage: ' + diag.usedKB + ' КБ (' + diag.percent + '%) • Режим розробника: ' + (p.devMode ? 'ON' : 'OFF') + ' • HUD: ' + (p.devPerfHud ? 'ON' : 'OFF'));
    } else if (cmd === 'dev') {
      const turnOn = arg1 ? arg1.toLowerCase() === 'on' : !getPrefsSafe().devMode;
      const perms = getOwnerPerms();
      if (role === 'teacher' && turnOn && perms.teacherDevModeAccess === false) {
        pushTerm('err', 'Доступ викладача до Режиму розробника вимкнено Власником у Кабінеті адміністратора.');
        return;
      }
      setPrefsSafe({ devMode: turnOn, devPerfHud: turnOn });
      syncDevModeToDom();
      if (storage && storage.appendOwnerAudit) storage.appendOwnerAudit(role === 'owner' ? 'Максим Ковалишин' : 'Викладач ЦК', (turnOn ? 'Увімкнено' : 'Вимкнено') + ' Режим розробника з консолі', 'SYS');
      pushTerm(turnOn ? 'ok' : 'muted', 'Режим розробника ' + (turnOn ? 'УВІМКНЕНО ⚡ (Dev HUD активний)' : 'ВИМКНЕНО'));
    } else if (cmd === 'hud') {
      const on = arg1 ? arg1.toLowerCase() === 'on' : !getPrefsSafe().devPerfHud;
      setPrefsSafe({ devMode: on || getPrefsSafe().devMode, devPerfHud: on });
      syncDevModeToDom();
      pushTerm('ok', 'Live Developer HUD: ' + (on ? 'ON' : 'OFF'));
    } else if (cmd === 'outline') {
      const on = arg1 ? arg1.toLowerCase() === 'on' : !getPrefsSafe().devOutline;
      setPrefsSafe({ devMode: on || getPrefsSafe().devMode, devOutline: on });
      syncDevModeToDom();
      pushTerm('ok', 'Сітка CSS-контурів DOM: ' + (on ? 'УВІМКНЕНА 🧱' : 'ВИМКНЕНА'));
    } else if (cmd === 'stats') {
      const today = SP.todayISO ? SP.todayISO() : '';
      const st = manager ? manager.getStats(today, {}) : { total: 0, done: 0, percent: 0, productivityIndex: 0 };
      const grades = (SP.GradebookView && storage) ? SP.GradebookView.computeSummary(SP.GradebookView.getCourses(storage)) : { gpa: '0.00', avgScore: 0 };
      pushTerm('ok', 'Статистика: виконано ' + st.done + '/' + st.total + ' завдань (' + st.percent + '%) • Індекс продуктивності: ' + st.productivityIndex + '/100');
      pushTerm('out', 'Рейтинг GPA: ' + grades.gpa + ' • Середній бал ECTS: ' + grades.avgScore);
    } else if (cmd === 'students') {
      const tData = storage ? storage.getTeacherData() : null;
      const studs = (tData && Array.isArray(tData.students)) ? tData.students : [];
      const q = rest.toLocaleLowerCase('uk-UA');
      const matched = studs.filter((s) => !q || (s.name + ' ' + s.group).toLocaleLowerCase('uk-UA').indexOf(q) !== -1);
      if (!matched.length) {
        pushTerm('muted', 'Студентів за запитом не знайдено.');
      } else {
        matched.slice(0, 15).forEach((s, idx) => {
          const avg = s.grades && s.grades.cn ? s.grades.cn.final : '—';
          pushTerm('out', (idx + 1) + '. ' + s.name + ' [' + s.group + '] • Відвід.: ' + s.attendance + '% • КМ: ' + avg + ' б.');
        });
      }
    } else if (cmd === 'storage') {
      const sub = arg1.toLowerCase();
      if (sub === 'list' || !sub) {
        let count = 0;
        for (let i = 0; i < global.localStorage.length; i++) {
          const k = global.localStorage.key(i);
          if (k && k.indexOf('studyplanner.') === 0) {
            const val = global.localStorage.getItem(k) || '';
            const kb = Math.round(((k.length + val.length) * 2 / 1024) * 100) / 100;
            pushTerm('out', '  ' + k.padEnd(32, ' ') + ' → ' + kb + ' КБ');
            count++;
          }
        }
        pushTerm('sys', 'Всього ключів StudyPlanner у сховищі: ' + count);
      } else if (sub === 'get') {
        const key = parts[2] || '';
        const raw = key ? global.localStorage.getItem(key) : null;
        if (raw === null) pushTerm('err', 'Ключ не знайдено: ' + key);
        else pushTerm('out', raw.slice(0, 1200) + (raw.length > 1200 ? '\n... (обрізано, всього ' + raw.length + ' симв.)' : ''));
      } else if (sub === 'del') {
        const key = parts[2] || '';
        if (role !== 'owner') pushTerm('err', 'Видалення ключів доступне лише власнику (root).');
        else if (!key || key.indexOf('studyplanner.') !== 0) pushTerm('err', 'Вкажіть ключ studyplanner.*');
        else if (parts[3] !== '--yes') pushTerm('muted', 'Підтвердіть: storage del ' + key + ' --yes  (рекомендовано спершу `backup`)');
        else { global.localStorage.removeItem(key); pushTerm('ok', 'Ключ видалено: ' + key + '. Оновіть сторінку, щоб застосувати.'); if (storage && storage.appendOwnerAudit) storage.appendOwnerAudit('Максим Ковалишин', 'Консоль: видалено ключ ' + key); }
      } else {
        pushTerm('muted', 'Використовуйте: storage list, storage get <ключ> або storage del <ключ> --yes');
      }
    } else if (cmd === 'goto') {
      const dest = arg1.indexOf('#') === 0 ? arg1 : ('#/' + arg1.replace(/^\/+/, ''));
      global.location.hash = dest || '#/';
      pushTerm('ok', 'Перехід на маршрут: ' + dest);
    } else if (cmd === 'theme') {
      if (SP.ThemeEngine && SP.ThemeEngine.selectTheme && arg1) {
        SP.ThemeEngine.selectTheme(arg1, true);
        pushTerm('ok', 'Застосовано тему: ' + arg1);
      } else {
        pushTerm('muted', 'Вкажіть ID теми, напр.: theme rs6, theme faculty, theme royal, theme dark');
      }
    } else if (cmd === 'perf') {
      const domNodes = doc.querySelectorAll('*').length;
      const heap = (global.performance && global.performance.memory)
        ? Math.round(global.performance.memory.usedJSHeapSize / (1024 * 1024)) + ' / ' + Math.round(global.performance.memory.jsHeapSizeLimit / (1024 * 1024)) + ' МБ'
        : 'Н/Д у цьому браузері';
      pushTerm('ok', 'FPS: ~' + hudFps + ' • DOM-вузлів: ' + domNodes + ' • JS Heap: ' + heap + ' • Режим графіки: ' + (doc.documentElement.getAttribute('data-perf') || 'smooth'));
    } else if (cmd === 'audit') {
      const modules = ['DOM', 'TaskStorage', 'TaskManager', 'ThemeEngine', 'WelcomeSplash', 'TeacherView', 'OwnerView', 'DevConsole', 'WordProcessor', 'PresentationsStudio', 'AnalyticsView', 'GradebookView', 'PortfolioView'];
      const okCount = modules.filter((m) => Boolean(SP[m])).length;
      pushTerm('ok', 'Аудит підсистем: активних ' + okCount + '/' + modules.length + ' модулів StudyPlanner.');
      modules.forEach((m) => pushTerm(SP[m] ? 'out' : 'err', '  [' + (SP[m] ? 'OK' : 'MISSING') + '] SP.' + m));
    } else if (cmd === 'oobe') {
      const target = (arg1 || (role === 'owner' ? 'owner' : 'teacher')).toLowerCase();
      if (target === 'owner' && SP.OwnerView && SP.OwnerView.playOwnerBlackIntro) {
        SP.OwnerView.playOwnerBlackIntro(true);
        pushTerm('ok', 'Запущено чорне OOBE Власника.');
      } else if (SP.TeacherView && SP.TeacherView.playTeacherDarkIntro) {
        SP.TeacherView.playTeacherDarkIntro(true, storage);
        pushTerm('ok', 'Запущено чорне OOBE Викладача.');
      }
    } else if (cmd === 'eval') {
      const p = getPrefsSafe();
      const perms = getOwnerPerms();
      if (!p.devMode) {
        pushTerm('err', 'Команда eval доступна тільки після `dev on`.');
      } else if (!perms.allowConsoleEval) {
        pushTerm('err', 'Виконання eval заборонено в політиках Власника.');
      } else if (!rest) {
        pushTerm('muted', 'Приклад: eval StudyPlanner.VERSION');
      } else {
        try {
          const fn = new Function('StudyPlanner', 'SP', 'document', 'window', 'return (' + rest + ');');
          const res = fn(SP, SP, doc, global);
          let str;
          try { str = typeof res === 'string' ? res : JSON.stringify(res, null, 2); } catch (e) { str = String(res); }
          pushTerm('ok', '⇒ ' + (str || 'undefined').slice(0, 1200));
        } catch (err) {
          pushTerm('err', 'Помилка виконання: ' + err.message);
        }
      }
    } else if (cmd === 'lms') {
      if (!SP.TeacherLms) { pushTerm('err', 'Модуль призначень не завантажено.'); }
      else {
        const db = SP.TeacherLms.load();
        const pending = db.submissions.filter((x) => x.status === 'submitted').length;
        const graded = db.submissions.filter((x) => x.status === 'graded').length;
        pushTerm('ok', 'Призначень: ' + db.items.length + ' (опубл. ' + db.items.filter((i) => i.status === 'published').length + ') • Здач: ' + db.submissions.length + ' • На перевірці: ' + pending + ' • Оцінено: ' + graded);
        if (arg1.toLowerCase() === 'list') db.items.forEach((it, i) => {
          const subs = db.submissions.filter((x) => x.itemId === it.id).length;
          pushTerm('out', '  ' + (i + 1) + '. [' + ((SP.TeacherLms.KINDS[it.kind] || {}).name || it.kind) + '] ' + it.title + ' • до ' + (it.dueDate || '—') + ' • здач: ' + subs + (it.status === 'draft' ? ' • чернетка' : ''));
        });
      }
    } else if (cmd === 'grades') {
      const tData = storage ? storage.getTeacherData() : null;
      const log = (tData && tData.gradeLog) || [];
      if (!log.length) pushTerm('muted', 'Журнал змін оцінок порожній.');
      log.slice(0, 12).forEach((e) => pushTerm('out', '  ' + new Date(e.at).toLocaleString('uk-UA') + ' • ' + e.student + ' • ' + e.courseId + '.' + e.field + ': ' + (e.from === null ? '—' : e.from) + ' → ' + (e.to === null ? '—' : e.to) + ' • ' + (e.reason || '')));
    } else if (cmd === 'grade') {
      const tData = storage ? storage.getTeacherData() : null;
      const [, who, course, field, valRaw] = parts;
      if (!tData || !who || !course || !field || valRaw === undefined) { pushTerm('muted', 'Приклад: grade Ковалишин cn lab 95   або   grade Ковалишин cn m2 del'); }
      else if (['m1', 'lab', 'm2', 'final'].indexOf(field) === -1) { pushTerm('err', 'Поле має бути m1, lab, m2 або final'); }
      else {
        const st = tData.students.find((x) => x.name.toLocaleLowerCase('uk-UA').indexOf(who.toLocaleLowerCase('uk-UA')) !== -1);
        if (!st) pushTerm('err', 'Студента «' + who + '» не знайдено');
        else {
          st.grades[course] = st.grades[course] || { m1: null, lab: null, m2: null, final: null, note: '' };
          const g = st.grades[course];
          const from = g[field] === undefined ? null : g[field];
          const to = /^(del|delete|null|-)$/i.test(valRaw) ? null : Math.max(0, Math.min(100, Math.round(Number(valRaw) || 0)));
          g[field] = to;
          if (SP.TeacherLms) {
            SP.TeacherLms.logGrade(tData, { studentId: st.id, student: st.name, courseId: course, field: field, from: from, to: to, reason: 'Консоль (' + role + ')' });
            if (field !== 'final' && !g.manualFinal) g.final = SP.TeacherLms.computeFinal(g, tData);
          }
          storage.setTeacherData(tData);
          pushTerm('ok', st.name + ' • ' + course + '.' + field + ': ' + (from === null ? '—' : from) + ' → ' + (to === null ? '—' : to) + ' • підсумок: ' + (g.final === null ? '—' : g.final));
        }
      }
    } else if (cmd === 'logs') {
      const onlyErr = arg1.toLowerCase().indexOf('err') === 0;
      const list = runtimeLogs.filter((l) => !onlyErr || l.level === 'ERR' || l.level === 'ERROR');
      if (!list.length) pushTerm('ok', onlyErr ? 'Помилок не зафіксовано ✓' : 'Журнал порожній.');
      list.slice(0, 20).forEach((l) => pushTerm(l.level === 'ERR' || l.level === 'ERROR' ? 'err' : l.level === 'WARN' ? 'muted' : 'out', '  ' + l.ts + ' [' + l.level + '] ' + l.msg));
    } else if (cmd === 'backup') {
      if (!storage || !manager) { pushTerm('err', 'Сховище недоступне'); }
      else {
        const snap = storage.exportFullSnapshot(manager.tasks.map((t) => t.toJSON()));
        const extra = {};
        for (let i = 0; i < global.localStorage.length; i++) { const k = global.localStorage.key(i); if (k && k.indexOf('studyplanner.') === 0) extra[k] = global.localStorage.getItem(k); }
        const blob = JSON.stringify({ snapshot: snap, rawKeys: extra, createdAt: new Date().toISOString(), by: role }, null, 1);
        if (SP.DOM && SP.DOM.downloadFile) SP.DOM.downloadFile(blob, 'studyplanner-backup-' + (SP.todayISO ? SP.todayISO() : 'today') + '.json', 'application/json');
        pushTerm('ok', 'Резервну копію завантажено (' + Math.round(blob.length / 1024) + ' КБ, ключів: ' + Object.keys(extra).length + ')');
      }
    } else if (cmd === 'snow') {
      const arg = rest.toLowerCase();
      if (!SP.Winter || !SP.Prefs) { pushTerm('err', 'Модуль зимового режиму не завантажено'); }
      else if (arg === 'off') { SP.Winter.toggle(false); pushTerm('ok', '❄️ Зимовий режим вимкнено'); }
      else if (['light', 'medium', 'blizzard'].indexOf(arg) !== -1) { SP.Prefs.set('winter.intensity', arg); SP.Prefs.set('winter.snow', true); SP.Winter.toggle(true); pushTerm('ok', '❄️ Сила снігопаду: ' + arg); }
      else if (arg === 'on' || !arg) { SP.Winter.toggle(true); pushTerm('ok', '❄️ Зимовий режим увімкнено • ' + SP.Winter.status().countdown); }
      else pushTerm('err', 'Використання: snow on | off | light | medium | blizzard');
    } else if (cmd === 'start') {
      if (SP.Shell) { SP.Shell.openStart(); pushTerm('ok', 'Меню «Пуск» відкрито'); }
    } else if (cmd === 'lock') {
      if (SP.Shell) { SP.Shell.lock(); pushTerm('ok', '🔒 Екран заблоковано'); }
    } else if (cmd === 'xmas') {
      if (SP.Winter) { SP.Winter.showGreeting(true); pushTerm('ok', '🎄 Христос Народився! ' + SP.Winter.status().list.map((x) => x.name + ': ' + x.days + ' дн.').join(' • ')); }
    } else if (cmd === 'fireworks') {
      if (SP.Winter) { SP.Winter.fireworks(5000); pushTerm('ok', '🎆 Салют!'); }
    } else if (cmd === 'shchedryk') {
      if (SP.Winter) { SP.Winter.playShchedryk(); pushTerm('ok', '🎵 «Щедрик» М. Леонтовича'); }
    } else if (cmd === 'settings') {
      if (SP.Settings) { SP.Settings.open(rest || undefined); pushTerm('ok', 'Відкрито Центр налаштувань'); }
    } else if (cmd === 'prefs') {
      pushTerm('info', JSON.stringify(SP.Prefs ? SP.Prefs.load() : {}, null, 1));
    } else if (cmd === 'bell') {
      const t = doc.getElementById('teacher-bell-status');
      const now = new Date();
      pushTerm('ok', now.toLocaleTimeString('uk-UA') + ' • ' + (t ? t.textContent : 'Відкрийте Кабінет викладача для телеметрії дзвінків'));
    } else if (cmd === 'bench') {
      const t0 = global.performance.now();
      global.dispatchEvent(new HashChangeEvent('hashchange'));
      const t1 = global.performance.now();
      pushTerm('ok', 'Перемальовування маршруту ' + (global.location.hash || '#/') + ': ' + (t1 - t0).toFixed(1) + ' мс • DOM-вузлів: ' + doc.querySelectorAll('*').length);
    } else if (cmd === 'history') {
      if (!cmdHistory.length) pushTerm('muted', 'Історія порожня');
      cmdHistory.slice(0, 20).forEach((c2, i) => pushTerm('out', '  ' + (i + 1) + '  ' + c2));
    } else if (cmd === 'notify') {
      if (role !== 'owner') { pushTerm('err', 'Системні оголошення доступні лише власнику'); }
      else if (storage && storage.getOwnerData && storage.setOwnerData) {
        const od = storage.getOwnerData();
        od.systemConfig = od.systemConfig || {};
        if (arg1.toLowerCase() === 'off') { od.systemConfig.announcementEnabled = false; pushTerm('ok', 'Оголошення вимкнено'); }
        else if (rest) { od.systemConfig.announcementEnabled = true; od.systemConfig.announcementText = rest; pushTerm('ok', 'Оголошення опубліковано: «' + rest + '»'); }
        else pushTerm('muted', 'Приклад: notify Завтра пари за скороченим розкладом');
        storage.setOwnerData(od);
      }
    } else if (cmd === 'storage-del-guard') {
      pushTerm('muted', '');
    } else {
      const near = COMMANDS.filter((c2) => c2.indexOf(cmd.slice(0, 2)) === 0).slice(0, 4);
      pushTerm('err', 'Невідома команда `' + cmd + '`.' + (near.length ? ' Можливо: ' + near.join(', ') + '?' : ' Введіть `help`.'));
    }

    if (onStateChange) onStateChange();
  }
  const COMMANDS = ['help', 'status', 'whoami', 'dev on', 'dev off', 'hud on', 'hud off', 'outline on', 'outline off', 'stats', 'students', 'storage list', 'storage get ', 'storage del ', 'goto ', 'theme ', 'perf', 'audit', 'oobe teacher', 'oobe owner', 'eval ', 'lms', 'lms list', 'grades log', 'grade ', 'logs', 'logs err', 'backup', 'bell', 'bench', 'history', 'notify ', 'snow on', 'snow off', 'snow blizzard', 'xmas', 'fireworks', 'shchedryk', 'settings', 'prefs', 'start', 'lock', 'clear'];
  function completeCommand(val) {
    const v = String(val || '').toLowerCase();
    const m = COMMANDS.filter((c) => c.indexOf(v) === 0);
    if (m.length === 1) return { value: m[0], list: m };
    if (m.length > 1) {
      let pre = m[0];
      m.forEach((c) => { while (c.indexOf(pre) !== 0) pre = pre.slice(0, -1); });
      return { value: pre.length > v.length ? pre : val, list: m };
    }
    return { value: val, list: [] };
  }

  function renderEmbedded(container, opts) {
    const h = SP.DOM.h;
    const toast = SP.DOM.toast;
    const storage = (opts && opts.storage) || (deps && deps.storage);
    const role = (opts && opts.role) || 'owner';
    const onRefresh = opts && opts.refresh;

    if (!checkConsoleAllowed(role)) {
      container.appendChild(h('section', { class: 'panel' }, [
        h('h3', { text: '🔒 Доступ до Системної консолі обмежено' }),
        h('p', { style: 'color:var(--muted); margin:0;', text: 'Власник платформи (Максим Ковалишин) тимчасово обмежив доступ до режиму консолі для цієї ролі у «Кабінеті Власника → Права доступу».' })
      ]));
      return;
    }

    let activePanelTab = 'cli'; // 'cli' | 'logs' | 'devtools'
    const host = h('div', { class: 'dev-console-shell' });
    container.appendChild(host);

    function draw() {
      const savedWinScroll = global.scrollY || global.pageYOffset || 0;
      if (host.offsetHeight > 0) host.style.minHeight = host.offsetHeight + 'px';
      host.textContent = '';

      const p = storage ? storage.getUiPrefs() : {};
      const perms = getOwnerPerms();
      const canDev = role === 'owner' || perms.teacherDevModeAccess !== false;

      const tabBar = h('div', { class: 'dev-con-topbar' }, [
        h('div', { style: 'display:flex; align-items:center; gap:8px; flex-wrap:wrap;' }, [
          h('span', { class: 'dev-con-badge', text: role === 'owner' ? '👑 ROOT CONSOLE' : '👩‍🏫 CONSOLE F3' }),
          ...[
            ['cli', '>_ Термінал CLI'],
            ['logs', '📜 Журнал JS/Подій (' + runtimeLogs.length + ')'],
            ['devtools', '⚡ Режим розробника & Інспектор']
          ].map((tb) => h('button', {
            type: 'button',
            class: 'smart-chip-toggle' + (activePanelTab === tb[0] ? ' active' : ''),
            text: tb[1],
            onclick: () => { activePanelTab = tb[0]; draw(); }
          }))
        ]),
        h('div', { style: 'display:flex; align-items:center; gap:6px; flex-wrap:wrap;' }, [
          canDev ? h('button', {
            type: 'button',
            class: 'btn btn-small ' + (p.devMode ? 'btn-celebrate' : 'btn-primary'),
            text: p.devMode ? '⚡ Dev Mode: УВІМК.' : '🛠️ Увімкнути Dev Mode',
            onclick: () => {
              const next = !p.devMode;
              setPrefsSafe({ devMode: next, devPerfHud: next });
              syncDevModeToDom();
              toast(next ? 'Режим розробника активовано ⚡' : 'Режим розробника вимкнено', false);
              draw();
              if (onRefresh) onRefresh();
            }
          }) : null,
          h('button', {
            type: 'button',
            class: 'btn btn-small' + (p.devOutline ? ' btn-primary' : ''),
            text: p.devOutline ? '🧱 Контури: ON' : '🧱 Контури CSS',
            onclick: () => {
              if (!canDev) { toast('Режим розробника обмежено Власником', true); return; }
              const nextOut = !p.devOutline;
              setPrefsSafe({ devMode: nextOut || p.devMode, devOutline: nextOut });
              syncDevModeToDom();
              draw();
            }
          }),
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            title: 'Відкрити консоль у спливаючому вікні поверх будь-якої сторінки (F9)',
            text: '🗗 Окреме вікно',
            onclick: () => openModal(role)
          })
        ])
      ]);

      let bodyNode;
      if (activePanelTab === 'cli') {
        const outBox = h('div', { class: 'dev-con-output' }, terminalLines.map((ln) =>
          h('div', { class: 'dev-con-line is-' + ln.type, text: ln.text })
        ));
        const cmdInp = h('input', {
          type: 'text',
          class: 'dev-con-input',
          placeholder: 'Введіть команду (напр.: status, stats, audit, perf, dev on, storage list, help)...'
        });
        const submitCmd = () => {
          const val = cmdInp.value;
          cmdInp.value = '';
          runCommand(val, role, () => {
            draw();
            global.requestAnimationFrame(() => {
              const nextOut = host.querySelector('.dev-con-output');
              if (nextOut) nextOut.scrollTop = nextOut.scrollHeight;
              const nextInp = host.querySelector('.dev-con-input');
              if (nextInp) nextInp.focus({ preventScroll: true });
            });
          });
        };
        cmdInp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            submitCmd();
          } else if (e.key === 'Tab') {
            e.preventDefault();
            const r = completeCommand(cmdInp.value);
            cmdInp.value = r.value;
            if (r.list.length > 1) {
              const out = host.querySelector('.dev-con-output');
              if (out) { const ln = doc.createElement('div'); ln.className = 'dev-con-line is-muted'; ln.textContent = '⇥ ' + r.list.join('   '); out.appendChild(ln); out.scrollTop = out.scrollHeight; }
            }
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (cmdHistory.length > 0 && cmdHistCursor + 1 < cmdHistory.length) {
              cmdHistCursor++;
              cmdInp.value = cmdHistory[cmdHistCursor];
            }
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (cmdHistCursor > 0) {
              cmdHistCursor--;
              cmdInp.value = cmdHistory[cmdHistCursor];
            } else {
              cmdHistCursor = -1;
              cmdInp.value = '';
            }
          }
        });

        const quickCmds = ['status', 'lms list', 'grades log', 'students', 'logs err', 'audit', 'perf', 'snow on', 'xmas', 'fireworks', 'settings', 'clear'];
        bodyNode = h('div', { class: 'dev-con-cli-wrap' }, [
          h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;' }, quickCmds.map((qc) =>
            h('button', {
              type: 'button',
              class: 'dev-con-chip',
              text: qc,
              onclick: () => {
                cmdInp.value = qc;
                submitCmd();
              }
            })
          )),
          outBox,
          h('div', { class: 'dev-con-prompt-row' }, [
            h('span', { class: 'dev-con-prompt-lbl', text: role === 'owner' ? 'root@rs6:~$' : 'teacher@f3:~$' }),
            cmdInp,
            h('button', { type: 'button', class: 'btn btn-small btn-primary', text: 'Виконати ↵', onclick: submitCmd })
          ])
        ]);
      } else if (activePanelTab === 'logs') {
        bodyNode = h('div', { class: 'dev-con-logs-wrap' }, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;' }, [
            h('strong', { style: 'font-size:0.86rem;', text: 'Перехоплені події консолі та runtime-логи браузера' }),
            h('div', { style: 'display:flex; gap:6px;' }, [
              h('button', { type: 'button', class: 'btn btn-small', text: '+ Тестовий лог', onclick: () => { global.console.log('[RS6 DevConsole] Тестовий запис о ' + new Date().toLocaleTimeString('uk-UA')); draw(); } }),
              h('button', { type: 'button', class: 'btn btn-small', text: '🧹 Очистити логи', onclick: () => { runtimeLogs.length = 0; draw(); } })
            ])
          ]),
          runtimeLogs.length
            ? h('div', { class: 'dev-con-output' }, runtimeLogs.map((r) =>
                h('div', { class: 'dev-con-line is-' + (r.level === 'ERR' || r.level === 'ERROR' ? 'err' : r.level === 'WARN' ? 'cmd' : 'out'), text: '[' + r.ts + '] [' + r.level + '] ' + r.msg })
              ))
            : h('div', { class: 'dev-con-output' }, [h('div', { class: 'dev-con-line is-muted', text: 'Помилок та повідомлень ще не зафіксовано.' })])
        ]);
      } else {
        const diag = storage ? storage.getDiagnostics() : { usedKB: 0, percent: 0 };
        const cs = global.getComputedStyle(doc.documentElement);
        const curPrim = (cs.getPropertyValue('--primary') || '#2563eb').trim();
        const colorInp = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(curPrim) ? curPrim : '#2563eb', style: 'width:46px; height:32px; padding:2px; border-radius:6px;' });
        colorInp.addEventListener('input', () => {
          doc.documentElement.style.setProperty('--primary', colorInp.value);
        });

        bodyNode = h('div', { class: 'dev-tools-grid' }, [
          h('div', { class: 'dev-tool-card' }, [
            h('strong', { text: '⚙️ Параметри Режиму Розробника' }),
            h('label', { class: 'dev-check-row' }, [
              h('input', {
                type: 'checkbox', checked: Boolean(p.devMode),
                onchange: () => { setPrefsSafe({ devMode: !p.devMode, devPerfHud: !p.devMode }); syncDevModeToDom(); draw(); }
              }),
              h('span', { text: 'Глобальний Developer Mode (data-dev-mode="on")' })
            ]),
            h('label', { class: 'dev-check-row' }, [
              h('input', {
                type: 'checkbox', checked: Boolean(p.devPerfHud),
                onchange: () => { setPrefsSafe({ devMode: true, devPerfHud: !p.devPerfHud }); syncDevModeToDom(); draw(); }
              }),
              h('span', { text: 'Плаваюча панель FPS / DOM / Storage HUD' })
            ]),
            h('label', { class: 'dev-check-row' }, [
              h('input', {
                type: 'checkbox', checked: Boolean(p.devOutline),
                onchange: () => { setPrefsSafe({ devMode: true, devOutline: !p.devOutline }); syncDevModeToDom(); draw(); }
              }),
              h('span', { text: 'Візуальна сітка CSS-контурів усіх елементів' })
            ]),
            h('div', { style: 'display:flex; align-items:center; gap:8px; margin-top:8px;' }, [
              h('span', { style: 'font-size:0.82rem; font-weight:700;', text: 'Live CSS --primary:' }),
              colorInp,
              h('button', { type: 'button', class: 'btn btn-small', text: '↺ Скинути CSS', onclick: () => { doc.documentElement.style.removeProperty('--primary'); toast('CSS-змінну відновлено до активної теми', false); } })
            ])
          ]),
          h('div', { class: 'dev-tool-card' }, [
            h('strong', { text: '📊 Живий Інспектор Ресурсів' }),
            h('div', { class: 'dev-kv', text: 'Версія ядра: ' + (SP.VERSION || '7.2.2') + ' (build ' + (SP.BUILD || '724') + ')' }),
            h('div', { class: 'dev-kv', text: 'Активних DOM-елементів: ' + doc.querySelectorAll('*').length }),
            h('div', { class: 'dev-kv', text: 'Зайнято localStorage: ' + diag.usedKB + ' КБ (' + diag.percent + '%)' }),
            h('div', { class: 'dev-kv', text: 'Поточний маршрут: ' + (global.location.hash || '#/') }),
            h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; margin-top:10px;' }, [
              h('button', { type: 'button', class: 'btn btn-small', text: '🔍 Запустити Audit у CLI', onclick: () => { activePanelTab = 'cli'; runCommand('audit', role, draw); } }),
              h('button', { type: 'button', class: 'btn btn-small', text: '⚡ Перемкнути Turbo / 60FPS', onclick: () => { if (SP.ThemeEngine) SP.ThemeEngine.togglePerfMode(); draw(); } })
            ])
          ])
        ]);
      }

      host.appendChild(tabBar);
      host.appendChild(bodyNode);

      if (savedWinScroll > 0) global.scrollTo(0, savedWinScroll);
      global.requestAnimationFrame(() => {
        host.style.minHeight = '';
        if (savedWinScroll > 0) global.scrollTo(0, savedWinScroll);
      });
    }

    draw();
  }

  function openModal(role) {
    const useRole = role || (global.location.hash.indexOf('#/teacher') === 0 ? 'teacher' : 'owner');
    const old = doc.getElementById('sp-dev-console-modal');
    if (old && old.parentNode) {
      old.parentNode.removeChild(old);
      return;
    }
    const h = SP.DOM.h;
    const mount = h('div', {});
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    const close = () => { if (ov.parentNode) ov.parentNode.removeChild(ov); doc.removeEventListener('keydown', onKey, true); global.removeEventListener('hashchange', close); };
    doc.addEventListener('keydown', onKey, true);
    global.addEventListener('hashchange', close);
    const ov = h('div', { id: 'sp-dev-console-modal', class: 'teacher-modal-overlay', role: 'dialog', 'aria-label': 'Системна консоль StudyPlanner' }, [
      h('div', { class: 'dev-modal-box' }, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;' }, [
          h('strong', { style: 'font-size:1.05rem;', text: useRole === 'owner' ? '👑 Системна Консоль Власника & DevTools (F9)' : '👩‍🏫 Консоль та Режим розробника Викладача (F9)' }),
          h('button', { type: 'button', class: 'smart-drawer-del', text: '✕', onclick: close })
        ]),
        mount
      ])
    ]);
    ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    renderEmbedded(mount, { storage: deps ? deps.storage : null, manager: deps ? deps.manager : null, role: useRole });
    doc.body.appendChild(ov);
    const firstInput = ov.querySelector('input, textarea');
    if (firstInput) global.setTimeout(() => { try { firstInput.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }

  function init(options) {
    deps = options || {};
    installConsoleHook();
    syncDevModeToDom();

    global.addEventListener('keydown', (e) => {
      if (e.key === 'F9' || ((e.ctrlKey || e.metaKey) && (e.key === '`' || e.key === '~'))) {
        e.preventDefault();
        const role = global.location.hash.indexOf('#/teacher') === 0 ? 'teacher' : 'owner';
        if (checkConsoleAllowed(role)) openModal(role);
        else if (SP.DOM && SP.DOM.toast) SP.DOM.toast('Консоль вимкнено в налаштуваннях Власника', true);
      }
    });
  }

  function runExternal(cmdLine, role) { runCommand(cmdLine, role || 'owner', null); }
  SP.DevConsole = {
    run: runExternal,
    getRuntimeLogs: () => runtimeLogs.slice(),
    init: init,
    renderEmbedded: renderEmbedded,
    openModal: openModal,
    syncDevModeToDom: syncDevModeToDom,
    pushRuntimeLog: pushRuntimeLog
  };
})(window);
