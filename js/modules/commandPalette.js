/**
 * modules/commandPalette.js — [UI Subsystem] миттєва Spotlight Командна палітра Ctrl+K / ⌘K (#command-palette-dialog).
 * Пошук завдань, Кабінету викладача Наталії Солонинко (ЦК F3), сервісів Google/Gemini, Портфоліо, графіків, оцінок ECTS та 20 тем.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41, CEO @MaxNT_Official).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;

  let deps = null;
  let activeIdx = 0;
  let currentItems = [];

  function buildCatalog(query) {
    const q = String(query || '').trim().toLocaleLowerCase('uk-UA');
    const items = [];
    const manager = deps.manager;
    const storage = deps.storage;

    const baseCommands = [
      { icon: '🩺', title: 'Аудит і здоров’я даних', sub: 'Перевірка цілісності даних з виправленням одним кліком (кабінет власника)', keywords: 'аудит здоров’я даних перевірка помилки цілісність audit health', run: () => { global.location.hash = '#/owner'; } },
      { icon: '📊', title: 'Звіт за семестр (Word / .docx)', sub: 'Показники, графіки, рейтинг, відвідуваність, ризики, висновки', keywords: 'звіт семестр report успішність якість рейтинг документ', run: () => { if (SP.SemesterReport) SP.SemesterReport.openDialog(SP.appStorage); } },
      { icon: '🗓️', title: 'Календар викладача', sub: 'Пари, терміни, заняття, заходи, свята, мої події', keywords: 'календар місяць події терміни свята calendar', run: () => { if (SP.TeacherView && SP.TeacherView.openTab) SP.TeacherView.openTab('calendar'); } },
      { icon: '⌨️', title: 'Гарячі клавіші', sub: 'Довідка по всіх скороченнях (клавіша ?)', keywords: 'гарячі клавіші shortcuts скорочення довідка клавіатура', run: () => { if (SP.Shell) SP.Shell.openShortcuts(); } },
      { icon: '💾', title: 'Повна резервна копія платформи', sub: 'Усі дані в одному .json', keywords: 'резервна копія backup експорт збереження відновлення', run: () => { if (SP.Settings && SP.Settings.backup) { const r = SP.Settings.backup(); SP.DOM.toast('Резервну копію збережено: ' + r.count + ' розділів 💾', false); } } },
      { icon: '📅', title: 'Журнал відвідуваності', sub: '✓ / Н / З / П по датах, відсотки, Excel', keywords: 'відвідуваність журнал пропуски присутність н attendance', run: () => { if (SP.TeacherView && SP.TeacherView.openTab) SP.TeacherView.openTab('attendance'); } },
      { icon: '📗', title: 'Експорт журналу оцінок у Excel (.xlsx)', sub: 'Зведення + аркуш на кожну дисципліну', keywords: 'excel xlsx експорт журнал оцінки таблиця', run: () => { if (SP.XlsxExport && SP.TeacherView && SP.appStorage) { const r = SP.XlsxExport.download(SP.XlsxExport.gradebookBook(SP.TeacherView.getTeacherStore(SP.appStorage)), 'Журнал оцінок ЦК F3 ' + SP.todayISO()); SP.DOM.toast('Excel-журнал збережено: ' + r.name + ' 📗', false); } } },
      { icon: '✉️', title: 'Word: Розсилки (злиття з даними студентів)', sub: 'Листи батькам, грамоти, запрошення для кожного студента', keywords: 'розсилка злиття mail merge word листи грамоти', run: () => { global.location.hash = '#/docs'; } },
      { icon: '⊞', title: 'Меню «Пуск» (Alt+S)', sub: 'Програми, файли, студенти, ролі', keywords: 'пуск start меню програми запуск', run: () => { if (SP.Shell) SP.Shell.openStart(); } },
      { icon: '🔔', title: 'Центр сповіщень (Alt+N)', sub: 'Швидкі налаштування, календар, терміни', keywords: 'сповіщення notifications центр календар швидкі налаштування', run: () => { if (SP.Shell) SP.Shell.openNotifications(); } },
      { icon: '🔒', title: 'Заблокувати екран (Alt+L)', sub: 'Годинник, дата і наступна пара', keywords: 'блокування lock екран заблокувати', run: () => { if (SP.Shell) SP.Shell.lock(); } },
      { icon: '❄️', title: 'Зимовий режим: увімкнути / вимкнути сніг і гірлянду', sub: 'Сніжна анімація з вітром, гірлянда, шапочка на логотипі', keywords: 'сніг зима winter snow гірлянда свята різдво новий рік вимкнути увімкнути', run: () => { if (SP.Winter) SP.Winter.toggle(); } },
      { icon: '🎄', title: 'Святкова листівка «Христос Народився!»', sub: 'Привітання, відлік до Різдва та Нового року, «Щедрик» і салют', keywords: 'різдво христос народився привітання листівка свята новий рік xmas щедрик', run: () => { if (SP.Winter) SP.Winter.showGreeting(true); } },
      { icon: '🎆', title: 'Святковий салют', sub: 'Феєрверк на весь екран', keywords: 'салют феєрверк fireworks новий рік', run: () => { if (SP.Winter) SP.Winter.fireworks(5000); } },
      { icon: '⚙️', title: 'Центр налаштувань', sub: 'Тема, шрифт, щільність, переходи, зима і свята, дані', keywords: 'налаштування settings параметри тема шрифт переходи анімації щільність', run: () => { if (SP.Settings) SP.Settings.open(); } },
      { icon: '👑', title: 'Кабінет Власника: Максим Ковалишин (#/owner)', sub: 'Root-адміністрування, консоль CLI, права доступу, БД localStorage & DevMode (O)', keywords: 'власник ковалишин максим admin root owner консоль розробник бд', run: () => { global.location.hash = '#/owner'; } },
      { icon: '>_', title: 'Відкрити Системну Консоль & Режим Розробника (F9)', sub: 'Інтерактивний термінал CLI, логи JS, HUD FPS/DOM та інспектор CSS', keywords: 'консоль термінал dev devtools developer розробник cli f9 eval', run: () => { if (SP.DevConsole) SP.DevConsole.openModal(global.location.hash.indexOf('#/teacher') === 0 ? 'teacher' : 'owner'); } },
      { icon: '👩‍🏫', title: 'Кабінет викладача: Солонинко Наталія Миколаївна (Каб. № 55)', sub: 'Перекличка, рулетка, білети, грамоти, розклад, 3 годинники, Paint & Консоль (L)', keywords: 'викладач солонинко наталія кабінет 55 цк f3 білети перекличка рулетка грамоти розклад solonynkonm_v@sclnau.com.ua', run: () => { global.location.hash = '#/teacher'; } },
      { icon: '📘', title: 'Відкрити StudyPlanner Word та Документи (#/docs)', sub: 'Редактор A4: шрифти, поля, відступи, інтервали, ширина, очищення, шаблони, .DOC / PDF', keywords: 'word ворд документ документи текст редактор doc протокол методичка звіт', run: () => { global.location.hash = '#/docs'; } },
      { icon: '📽️', title: 'Відкрити Студію презентацій (#/slides)', sub: 'Створення, редагування та додавання тексту слайдів, прикріплення .PPTX/.PDF і повноекранний показ', keywords: 'презентації слайди slides pptx powerpoint показ лекція', run: () => { global.location.hash = '#/slides'; } },
      { icon: '✉️', title: 'Написати викладачу: solonynkonm_v@sclnau.com.ua', sub: 'Зворотний зв’язок із головою ЦК Солонинко Наталією Миколаївною (Gmail)', keywords: 'пошта викладач солонинко gmail email solonynkonm_v@sclnau.com.ua', run: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openGmailQuickModal('solonynkonm_v@sclnau.com.ua', 'Звернення до голови ЦК «Комп’ютерні науки» (F3)', 'Шановна Наталіє Миколаївно!\n\n'); } },
      { icon: '📝', title: 'Створити тест або опитування у Google Формах', sub: 'Конструктор онлайн-тестувань та контрольних робіт Google Forms', keywords: 'google forms форми тести контрольна опитування', run: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openExternalSafe('https://docs.google.com/forms/create'); } },
      { icon: '🛟', title: 'Центр підтримки студента і викладача • Контакти Автора', sub: 'Максим Ковалишин (К-41) • Telegram @MaxNT_Official • maxkovalyshyn2017@gmail.com', keywords: 'підтримка автор ковалишин допомога support telegram gmail к-41', run: () => { if (SP.WorkspaceDock && SP.WorkspaceDock.openSupportModal) SP.WorkspaceDock.openSupportModal(); } },
      { icon: '✨', title: 'Відкрити ШІ Google Gemini & Gem-Бот ЦК F3', sub: 'Миттєвий перехід до Gemini, Gem-бота та академічних промптів', keywords: 'gemini ші ai gem бот штучний інтелект', run: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openGeminiLauncherModal(); } },
      { icon: '📝', title: 'Відкрити Студію Мульти-Нотаток (Додати / Редагувати)', sub: 'Кольорові нотатки викладача та студента із закріпленням', keywords: 'нотатки замітки додати редагувати notes', run: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openNotesStudioModal(); } },
      { icon: '📹', title: 'Організувати або запланувати зустріч Google Meet', sub: 'Миттєвий Meet, розклад онлайн-пар та інтеграція з Google Календарем', keywords: 'meet гугл міт зустріч відео лекція онлайн пара', run: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openMeetSchedulerModal(); } },
      { icon: '🏫', title: 'Перейти у Google Classroom', sub: 'Відкрити навчальні потоки та курси Classroom у новій вкладці', keywords: 'classroom класрум гугл клас курси', run: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openExternalSafe('https://classroom.google.com/'); } },
      { icon: '✉️', title: 'Поштовий центр Gmail — Написати лист', sub: 'Швидке формування листа студентам або перехід у Gmail', keywords: 'gmail пошта лист email повідомлення', run: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openGmailQuickModal(); } },
      { icon: '🔍', title: 'Швидкий пошук Google & Google Scholar', sub: 'Вебпошук та пошук наукових публікацій Google Академії', keywords: 'google scholar пошук гугл академія', run: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openGoogleSearchModal(); } },
      { icon: '💼', title: 'Відкрити Інтерактивне Портфоліо та CV-Студію', sub: 'Радар компетенцій, проєкти, досягнення та друк Резюме A4 (P)', keywords: 'портфоліо резюме проєкти cv portfolio skills', run: () => { global.location.hash = '#/portfolio'; } },
      { icon: '📊', title: 'Відкрити Центр статистики та векторних графіків', sub: '14-денні сплайни, теплова карта активності, радар та телеметрія (A)', keywords: 'статистика графіки аналітика радар heatmap charts analytics', run: () => { global.location.hash = '#/analytics'; } },
      { icon: '🎛️', title: 'Відкрити бічний Центр керування RS6', sub: 'Експрес-завдання, Python Sync та журнал активності (D)', keywords: 'панель центр керування drawer python sync', run: () => { if (SP.InteractiveHub) SP.InteractiveHub.openQuickDrawer(); } },
      { icon: '🧘', title: 'Увімкнути повноекранний Zen-режим фокусу', sub: 'Таймер на весь екран, чек-лист та біо-аудіо без відволікань (Z)', keywords: 'зен фокус концентрація zen fullscreen', run: () => { if (SP.InteractiveHub) SP.InteractiveHub.openZenMode(); } },
      { icon: '📋', title: 'Вигляд завдань: Розумна Таблиця SmartGrid RS6', sub: 'Швидке додавання, закріплення 📌, inline-дії та масові операції (V)', keywords: 'таблиця розумна вигляд table smartgrid rs6', run: () => deps.switchView('table') },
      { icon: '⏳', title: 'Вигляд завдань: Хронологічний Таймлайн (Roadmap)', sub: 'Новий режим RS6 — дорожня карта дедлайнів за часовими горизонтами', keywords: 'таймлайн дорожня карта timeline roadmap', run: () => deps.switchView('timeline') },
      { icon: '🗂️', title: 'Вигляд завдань: Картки з обкладинками', sub: 'Перемкнути робочий простір на візуальну сітку карток', keywords: 'картки вигляд cards', run: () => deps.switchView('cards') },
      { icon: '📌', title: 'Вигляд завдань: Канбан-дошка Drag & Drop', sub: 'Колонки Заплановано / У роботі / Виконано з бюджетом часу', keywords: 'канбан дошка kanban', run: () => deps.switchView('kanban') },
      { icon: '📅', title: 'Вигляд завдань: Календар дедлайнів', sub: 'Місячна сітка дедлайнів', keywords: 'календар місяць calendar', run: () => deps.switchView('calendar') },
      { icon: '🎓', title: 'Відкрити Журнал оцінок та Симулятор ECTS', sub: 'Таблиця балів, кредити ECTS, GPA 4.0 та розрахунок стипендії (G)', keywords: 'оцінки журнал заліковка стипендія ects gpa grades бали', run: () => { global.location.hash = '#/grades'; } },
      { icon: '🧠', title: 'Відкрити 3D Флеш-картки самоперевірки', sub: 'Когнітивний тренажер термінів і формул (F)', keywords: 'флеш картки пам’ять flashcards', run: () => { global.location.hash = '#/flashcards'; } },
      { icon: '➕', title: 'Створити нове завдання (повна форма)', sub: 'Перехід до розширеної форми з оцінкою часу та фото (N)', keywords: 'створити додати нове task new', run: () => { global.location.hash = '#/new'; } },
      { icon: '🎨', title: 'Відкрити Студію 20 тем і шпалер «Хамелеон»', sub: 'Включно з темами ЦК F3, RS6 Титан & Карбон і Королівський Індиго', keywords: 'студія тем шпалери кольори хамелеон themes rs6', run: () => { global.location.hash = '#/themes'; } },
      { icon: '⏱️', title: (SP.FocusHub.isRunning() ? 'Поставити Pomodoro на паузу' : 'Запустити фокус-таймер Pomodoro (25 хв)'), sub: 'Керування таймером концентрації', keywords: 'помодоро таймер старт пауза pomodoro focus', run: () => SP.FocusHub.togglePomo() },
      { icon: '🧠', title: 'Біо-аудіо: Бінауральний Бета-фокус 14 Гц', sub: 'Стерео-генератор 200/214 Гц для глибокої концентрації', keywords: 'бінауральний звук аудіо фокус binaural 14hz', run: () => SP.FocusHub.toggleAmbientSound('binaural') },
      { icon: '🌧️', title: 'Біо-аудіо: М’який дощ (Увімк/Вимк)', sub: 'Процедурний синтезатор Web Audio', keywords: 'дощ звук аудіо rain audio', run: () => SP.FocusHub.toggleAmbientSound('rain') },
      { icon: '🐍', title: 'Синхронізувати з локальним сервером Python RS6', sub: 'Зберегти повний знімок у Python REST API (:8712)', keywords: 'python сервер синхронізація api sync', run: () => { if (SP.InteractiveHub) SP.InteractiveHub.syncToPythonServer(); } },
      { icon: '⚡', title: 'Перемкнути плавність (60+ FPS GPU / Турбо)', sub: 'Керування швидкістю переходів та ефектами скла', keywords: 'турбо плавність прискорення turbo fps gpu', run: () => SP.ThemeEngine.togglePerfMode() },
      { icon: '📦', title: 'Завантажити повний бекап екосистеми v7.2 RS6 (.JSON)', sub: 'Завдання + Кабінет викладача + Портфоліо + ECTS + Нотатки + Meet', keywords: 'експорт бекап json backup bundle', run: () => deps.exportJSON() },
      { icon: '📅', title: 'Експорт дедлайнів у Календар (.ICS)', sub: 'Стандарт iCalendar для Google / Apple / Outlook', keywords: 'експорт календар ics export', run: () => deps.exportICS() },
      { icon: '✨', title: 'Показати вітальне вікно (Welcome Splash v7.2)', sub: 'Переглянути анімоване привітання v7.2 build 721', keywords: 'вітання привітання splash welcome старт', run: () => { if (SP.WelcomeSplash) SP.WelcomeSplash.replay(); } },
      { icon: '📖', title: 'Огляд архітектури StudyPlanner v7.2 (build 721) RS6', sub: 'Детальна стаття про інновації релізу та авторство', keywords: 'про проєкт стаття автор article rs6', run: () => { global.location.hash = '#/article'; } }
    ];

    if (manager.canRedo && manager.canRedo()) {
      baseCommands.unshift({
        icon: '↪️',
        title: 'Повторити скасовану дію (Redo)',
        sub: 'Відновити дію після Undo (Ctrl+Y / Ctrl+Shift+Z)',
        keywords: 'повторити повернути redo',
        run: () => deps.performRedo()
      });
    }

    if (manager.canUndo()) {
      baseCommands.unshift({
        icon: '↩️',
        title: 'Скасувати останню дію (Undo)',
        sub: 'Миттєве відновлення попереднього стану (Ctrl+Z)',
        keywords: 'скасувати відмінити повернути undo',
        run: () => deps.performUndo()
      });
    }

    // RS8: усі програми меню «Пуск» доступні й у палітрі команд
    if (SP.Shell && Array.isArray(SP.Shell.APPS)) {
      SP.Shell.APPS.forEach((app) => {
        baseCommands.push({
          icon: '🪟',
          title: 'Програма: ' + app.name,
          sub: app.sub + ' • меню «Пуск»',
          keywords: 'програма app запустити відкрити ' + app.name.toLocaleLowerCase('uk-UA') + ' ' + app.kw,
          run: () => app.run()
        });
      });
    }

    // Додавання шаблонів швидкого старту
    (SP.TaskManager.TEMPLATES || []).forEach((tpl) => {
      baseCommands.push({
        icon: tpl.icon,
        title: 'Шаблон: ' + tpl.label,
        sub: 'Створити завдання на ' + tpl.steps.length + ' етапів у 1 клік',
        keywords: 'шаблон template ' + tpl.label.toLocaleLowerCase('uk-UA'),
        run: () => {
          const res = manager.createFromTemplate(tpl.id);
          if (res.ok && deps.onTemplateCreated) deps.onTemplateCreated(res, tpl.label);
        }
      });
    });

    // Додавання всіх 18 тем у палітру команд
    SP.THEME_GALLERY.forEach((th) => {
      baseCommands.push({
        icon: '🎨',
        title: 'Тема: ' + th.title,
        sub: (th.type === 'light' ? 'Світла палітра' : 'Темна палітра') + ' • StudyPlanner RS6',
        keywords: 'тема theme ' + th.name.toLocaleLowerCase('uk-UA') + ' ' + th.id,
        run: () => SP.ThemeEngine.selectTheme(th.id, true)
      });
    });

    // Пошук серед кейсів Портфоліо
    const matchedProjects = [];
    if (q && SP.PortfolioView && storage) {
      const pData = SP.PortfolioView.getData(storage);
      pData.projects.forEach((pr) => {
        const hay = (pr.title + ' ' + pr.summary + ' ' + (pr.tech || []).join(' ')).toLocaleLowerCase('uk-UA');
        if (hay.indexOf(q) !== -1 && matchedProjects.length < 4) {
          matchedProjects.push({
            icon: '💼',
            title: 'Портфоліо: ' + pr.title,
            sub: pr.year + ' • ' + pr.status,
            keywords: '',
            run: () => { global.location.hash = '#/portfolio'; }
          });
        }
      });
    }

    // Пошук серед завдань користувача за O(1) _searchIndex
    const matchedTasks = [];
    for (let i = 0; i < manager.tasks.length && matchedTasks.length < 8; i++) {
      const t = manager.tasks[i];
      if (!q || (t._searchIndex && t._searchIndex.indexOf(q) !== -1)) {
        matchedTasks.push({
          icon: t.status === 'DONE' ? '✅' : (t.pinned ? '📌' : (t.priority === 'HIGH' ? '🔥' : '📘')),
          title: t.title,
          sub: t.subject + ' • ' + SP.Validator.formatDate(t.dueDate),
          keywords: '',
          run: () => { global.location.hash = '#/task/' + t.id; }
        });
      }
    }

    if (!q) {
      return matchedTasks.slice(0, 3).concat(baseCommands.slice(0, 17));
    }

    for (let i = 0; i < baseCommands.length; i++) {
      const c = baseCommands[i];
      const hay = (c.title + ' ' + c.sub + ' ' + c.keywords).toLocaleLowerCase('uk-UA');
      if (hay.indexOf(q) !== -1) items.push(c);
    }

    return matchedTasks.concat(matchedProjects).concat(items).slice(0, 26);
  }

  function renderList(listEl) {
    const h = SP.DOM.h;
    listEl.textContent = '';
    if (currentItems.length === 0) {
      listEl.appendChild(h('div', {
        style: 'padding:24px; text-align:center; color:var(--muted); font-size:0.9rem;',
        text: 'За вашим запитом команд, завдань або проєктів портфоліо не знайдено.'
      }));
      return;
    }

    const frag = SP.DOM.fragment(currentItems.map((item, idx) => {
      return h('button', {
        type: 'button',
        class: 'cmd-item' + (idx === activeIdx ? ' active' : ''),
        onmouseenter: () => {
          activeIdx = idx;
          syncActiveClass(listEl);
        },
        onclick: () => executeItem(idx)
      }, [
        h('div', { class: 'cmd-item-main' }, [
          h('span', { style: 'font-size:1.1rem; flex-shrink:0;', text: item.icon }),
          h('span', { class: 'cmd-item-title', text: item.title })
        ]),
        h('span', { class: 'cmd-item-sub', text: item.sub })
      ]);
    }));
    listEl.appendChild(frag);
  }

  function syncActiveClass(listEl) {
    const children = listEl.querySelectorAll('.cmd-item');
    children.forEach((el, idx) => {
      const isAct = idx === activeIdx;
      el.classList.toggle('active', isAct);
      if (isAct) el.scrollIntoView({ block: 'nearest' });
    });
  }

  function executeItem(idx) {
    const chosen = currentItems[idx];
    const dlg = doc.getElementById('command-palette-dialog');
    if (dlg && dlg.open) dlg.close();
    if (chosen && typeof chosen.run === 'function') {
      chosen.run();
    }
  }

  function open(prefill) {
    const dlg = doc.getElementById('command-palette-dialog');
    const input = doc.getElementById('cmd-palette-input');
    const listEl = doc.getElementById('cmd-palette-list');
    if (!dlg || !input || !listEl) return;

    input.value = '';
    if (typeof prefill === 'string' && prefill) global.setTimeout(() => { input.value = prefill; input.dispatchEvent(new Event('input', { bubbles: true })); }, 0);
    activeIdx = 0;
    currentItems = buildCatalog('');
    renderList(listEl);
    if (!dlg.open) dlg.showModal();
    input.focus();
  }

  function init(options) {
    deps = options;
    const dlg = doc.getElementById('command-palette-dialog');
    const input = doc.getElementById('cmd-palette-input');
    const listEl = doc.getElementById('cmd-palette-list');
    const closeBtn = doc.getElementById('cmd-palette-close');
    const triggerBtn = doc.getElementById('btn-cmd-palette');

    if (triggerBtn) triggerBtn.addEventListener('click', open);
    if (closeBtn && dlg) closeBtn.addEventListener('click', () => dlg.close());

    if (dlg) {
      dlg.addEventListener('click', (e) => {
        if (e.target === dlg) dlg.close();
      });
    }

    if (input && listEl) {
      input.addEventListener('input', () => {
        activeIdx = 0;
        currentItems = buildCatalog(input.value);
        renderList(listEl);
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (currentItems.length > 0) {
            activeIdx = (activeIdx + 1) % currentItems.length;
            syncActiveClass(listEl);
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (currentItems.length > 0) {
            activeIdx = (activeIdx - 1 + currentItems.length) % currentItems.length;
            syncActiveClass(listEl);
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (currentItems.length > 0) executeItem(activeIdx);
        }
      });
    }

    global.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K' || e.key === 'л' || e.key === 'Л')) {
        e.preventDefault();
        if (dlg && dlg.open) dlg.close();
        else open();
      }
    });
  }

  SP.CommandPalette = {
    init: init,
    open: open
  };
})(window);
