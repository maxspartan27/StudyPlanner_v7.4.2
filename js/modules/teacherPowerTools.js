/**
 * modules/teacherPowerTools.js — [UI Subsystem] Розширений Професійний Арсенал Викладача, Голови ЦК, Завідувача Кабінету № 55 та Куратора Групи.
 * Створено спеціально для Солонинко Наталії Миколаївни (solonynkonm_v@sclnau.com.ua).
 * Версія v7.4.2 (build 754) RS8 — Автор платформи: Максим Ковалишин (студент групи К-41, CEO @MaxNT_Official).
 *
 * Включає 10+ потужних інтерактивних інструментів:
 * 1. Електронний журнал переклички та активності на парі (П / С / ПП / Н + миттєві бонуси в журнал оцінок + історія).
 * 2. Інтерактивна рулетка бліц-опитування студента («Хто відповідає?») + банк контрольних бліц-питань із 5 дисциплін.
 * 3. Гнучкий конструктор вагових коефіцієнтів і рубрик оцінювання (перерахунок відомості за власною формулою).
 * 4. Автоматичний генератор екзаменаційних білетів і варіантів КР із банку питань + друк комплекту білетів A4 з лініями розрізу.
 * 5. Реєстр і трекер курсових та індивідуальних ІТ-проєктів (автобанк тем, етапи 0–100%, репозиторії, захист).
 * 6. Студія нагород: генератор іменних Грамот, Подяк і Сертифікатів студентам із живим макетом та друком A4.
 * 7. Інтерактивний тижневий розклад пар викладача (Чисельник / Знаменник, підсвітка поточного дня, друк A4).
 * 8. Електронна книга протоколів засідань ЦК та взаємовідвідувань (для Голови комісії) з друком витягів A4.
 * 9. Цифровий паспорт та інвентаризація Кабінету № 55 + Журнал інструктажів із БЖД та охорони праці.
 * 10. Щоденник куратора групи (виховні години, актив групи, індивідуальний супровід студентів).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;

  const pState = {
    attGroup: 'all',
    attPair: '2-га пара (10:05–11:25)',
    currentStatuses: {}, // studentId -> 'P' | 'L' | 'E' | 'A'
    rouletteGroup: 'all',
    rouletteAvoidRepeat: true,
    askedIds: [],
    pickedStudent: null,
    pickedQuestion: '',
    rubricWeights: { m1: 30, lab: 40, m2: 30 },
    examCourseId: 'cn',
    examTicketCount: 10,
    generatedTickets: [],
    certStudent: 'Ковалишин Максим (група К-41)',
    certTemplate: 'olymp', // 'olymp' | 'conf' | 'merit'
    certCustomReason: 'за І місце у фаховій олімпіаді з інформаційних технологій, високу інженерну майстерність та розробку освітньої екосистеми StudyPlanner',
    govSubTab: 'schedule', // 'schedule' | 'commission' | 'cabinet55' | 'curator'
    schedParity: 'odd'     // 'odd' (Чисельник) | 'even' (Знаменник)
  };

  const QUESTION_BANKS = Object.freeze({
    cn: {
      theory: [
        'Порівняльна характеристика рівнів еталонної моделі ISO/OSI та стека протоколів TCP/IP.',
        'Принципи комутації кадрів Ethernet, таблиця MAC-адрес та сегментація мережі за допомогою VLAN (IEEE 802.1Q).',
        'Структура IPv4- та IPv6-пакетів, класи адрес, безкласова маршрутизація CIDR та механізм NAT.',
        'Протоколи динамічної маршрутизації: векторно-дистанційні (RIP) та стану каналу (OSPF).',
        'Механізми надійної передачі даних протоколу TCP (триетапне рукостискання, вікно керування потоком) у порівнянні з UDP.',
        'Архітектура системи доменних імен DNS, типи ресурсних записів (A, AAAA, MX, CNAME, PTR) та протокол DHCP.',
        'Засоби захисту комп’ютерних мереж: міжмережеві екрани (Firewall), VPN-тунелювання (IPsec, WireGuard) та TLS.'
      ],
      practice: [
        'Розділити мережу 192.168.55.0/24 на 4 рівні підмережі: визначити маски, адреси мереж, broadcast та діапазони хостів.',
        'Скласти таблицю статичної маршрутизації для топології з 3 маршрутизаторів та перевірити проходження пакетів.',
        'Проаналізувати заголовок TCP-сегмента та обчислити ефективну пропускну здатність каналу зв’язку.',
        'Спроєктувати схему адресації та VLAN-сегментації локальної мережі навчального корпусу (каб. № 55).'
      ]
    },
    os: {
      theory: [
        'Класифікація архітектур ядер операційних систем: монолітні, мікроядерні та гібридні ядра.',
        'Життєвий цикл процесу та потоку (Thread). Контекст процесу та механізм системних викликів.',
        'Алгоритми планування процесорного часу: FCFS, SJF, пріоритетне планування та карусельний алгоритм Round Robin.',
        'Критичні секції, взаємне виключення, семафори Дейкстри, м’ютекси та умови виникнення взаємоблокувань (Deadlock).',
        'Організація віртуальної пам’яті: сторінковий обмін, таблиці сторінок, TLB та алгоритми заміщення (LRU, FIFO).',
        'Архітектура файлових систем ext4 та NTFS: індексні дескриптори (inode), журналювання та права доступу.'
      ],
      practice: [
        'Побудувати діаграму Ганта та обчислити середній час очікування для 4 процесів за алгоритмами SJF і Round Robin (квант = 4 мс).',
        'Розробити псевдокод синхронізації задачі «Виробник — Споживач» із використанням семафорів та м’ютекса.',
        'Визначити кількість сторінкових переривань (Page Faults) для заданого рядка звернень за алгоритмом LRU.'
      ]
    },
    inf: {
      theory: [
        'Кількісні підходи до вимірювання інформації (формула Хартлі та ентропія Шеннона). Кодування символів Unicode / UTF-8.',
        'Позиційні системи числення (двійкова, вісімкова, шістнадцяткова) та представлення чисел із рухомою комою (IEEE 754).',
        'Основи алгебри логіки (булевої алгебри), таблиці істинності та базові логічні вентилі процесора.',
        'Принципи архітектури фон Неймана, ієрархія пам’яті комп’ютера (регістри, кеш L1–L3, ОЗП, SSD).',
        'Базові алгоритмічні структури, оцінка часової складності алгоритмів та візуалізація даних у електронних таблицях.'
      ],
      practice: [
        'Перевести дробове число з десяткової системи числення у двійкову та шістнадцяткову й виконати додавання у доповняльному коді.',
        'Спростити логічний вираз за законами де Моргана та побудувати таблицю істинності комбінаційної схеми.',
        'Скласти блок-схему та алгоритм бінарного пошуку елемента у відсортованому масиві.'
      ]
    },
    tspp: {
      theory: [
        'Моделі життєвого циклу програмного забезпечення (SDLC): каскадна, ітеративна, спіральна та гнучкі методології Agile / Scrum.',
        'Інженерія вимог: класифікація функціональних і нефункціональних вимог, структура специфікації SRS.',
        'Уніфікована мова моделювання UML: діаграми прецедентів (Use Case), класів, послідовності та станів.',
        'Принципи об’єктно-орієнтованого проєктування SOLID та класичні патерни GoF (Singleton, Factory, Observer, Strategy).',
        'Стратегії контролю версій у Git (GitFlow, Trunk-Based), Code Review та безперервна інтеграція CI/CD.',
        'Рівні та види тестування ПЗ: модульне (Unit), інтеграційне, системне, регресійне; техніки еквівалентного розбиття.'
      ],
      practice: [
        'Спроєктувати UML-діаграму класів та прецедентів для інформаційної системи планування навчання.',
        'Скласти набір тест-кейсів (позитивні, негативні та граничні значення) для модуля валідації розкладу й оцінок.',
        'Виконати рефакторинг монолітного класу відповідно до принципів Single Responsibility та Dependency Inversion.'
      ]
    },
    mzkit: {
      theory: [
        'Класифікація сучасних методів і засобів комп’ютерних інформаційних технологій у науці, освіті та бізнесі.',
        'Хмарні обчислення: сервісні моделі IaaS, PaaS, SaaS та гібридні інфраструктури.',
        'Методи інтелектуального аналізу даних, великі дані (Big Data) та застосування генеративних моделей ШІ.',
        'Технології електронного документообігу, кваліфікований електронний підпис (КЕП) та захист персональних даних.',
        'Інструментальні засоби комп’ютерного моделювання, прогнозування та підтримки прийняття рішень.'
      ],
      practice: [
        'Побудувати аналітичну модель прогнозування показників у середовищі електронних таблиць / Python та інтерпретувати графік.',
        'Спроєктувати структуру реляційної бази даних інформаційної системи підрозділу та нормалізувати її до 3НФ.'
      ]
    }
  });

  const COURSEWORK_TOPIC_BANK = Object.freeze([
    'Вебплатформа планування навчального процесу та аналітики успішності ECTS',
    'Моніторинг вузлів локальної мережі та візуалізація трафіку за протоколом SNMP',
    'Інтерактивний симулятор алгоритмів планування процесів та пам’яті ОС',
    'Автоматизована система обліку лабораторного обладнання кабінету інформаційних технологій',
    'Телеграм/Веб-асистент розкладу занять та консультацій циклової комісії',
    'Система генерації та перевірки тестових завдань із підтримкою таймера'
  ]);

  function seedDefaultPowerStore() {
    const today = SP.todayISO ? SP.todayISO() : '2026-11-28';
    return {
      customQuestions: {},
      attendanceLog: [
        {
          id: 'att-1',
          date: today,
          pair: '2-га пара (10:05–11:25)',
          course: 'Комп’ютерні мережі',
          group: 'К-41, КН-31',
          presentCount: 6,
          totalCount: 7,
          percent: 86
        }
      ],
      courseworks: [
        {
          id: 'cw-1',
          student: 'Ковалишин Максим',
          group: 'К-41',
          course: 'ТСПП',
          topic: 'Модульна освітня вебплатформа StudyPlanner RS6 із серверним аналітичним ядром Python 3',
          progress: 100,
          repoUrl: 'https://github.com/maksym-kovalyshyn/StudyPlanner-RS6',
          score: 100,
          status: 'Захищено на відмінно'
        },
        {
          id: 'cw-2',
          student: 'Коваленко Софія',
          group: 'К-41',
          course: 'Комп’ютерні мережі',
          topic: 'Проєктування захищеної корпоративної мережі коледжу з сегментацією VLAN та VPN',
          progress: 85,
          repoUrl: '',
          score: 94,
          status: 'Оформлення записки'
        },
        {
          id: 'cw-3',
          student: 'Мельник Вікторія',
          group: 'КН-31',
          course: 'ТСПП',
          topic: 'Інформаційна підсистема електронного розкладу та тестування студентів',
          progress: 70,
          repoUrl: '',
          score: 91,
          status: 'Розробка та тестування'
        }
      ],
      schedule: [
        { id: 'sc-1', parity: 'odd', day: 'Понеділок', pairNum: 1, time: '08:30–09:50', course: 'Комп’ютерні мережі', type: 'Лекція', group: 'К-41', room: 'Каб. № 55' },
        { id: 'sc-2', parity: 'odd', day: 'Понеділок', pairNum: 2, time: '10:05–11:25', course: 'Операційні системи', type: 'Лабораторна', group: 'КН-31', room: 'Каб. № 55' },
        { id: 'sc-3', parity: 'odd', day: 'Вівторок', pairNum: 2, time: '10:05–11:25', course: 'Технологія створення програмних продуктів', type: 'Лекція', group: 'К-41', room: 'Каб. № 55' },
        { id: 'sc-4', parity: 'odd', day: 'Вівторок', pairNum: 3, time: '11:55–13:15', course: 'Інформатика', type: 'Практична', group: 'КН-21', room: 'Каб. № 55' },
        { id: 'sc-5', parity: 'odd', day: 'Середа', pairNum: 1, time: '08:30–09:50', course: 'Методи і засоби комп’ютерних ІТ', type: 'Лекція', group: 'К-41', room: 'Каб. № 55' },
        { id: 'sc-6', parity: 'odd', day: 'Середа', pairNum: 4, time: '13:25–14:45', course: 'Засідання ЦК / Консультації', type: 'Методична робота', group: 'ЦК F3', room: 'Каб. № 55' },
        { id: 'sc-7', parity: 'odd', day: 'Четвер', pairNum: 2, time: '10:05–11:25', course: 'Технологія створення програмних продуктів', type: 'Лабораторна', group: 'КН-31', room: 'Каб. № 55' },
        { id: 'sc-8', parity: 'odd', day: 'П’ятниця', pairNum: 3, time: '11:55–13:15', course: 'Комп’ютерні мережі', type: 'Лабораторна', group: 'К-41', room: 'Каб. № 55' },
        { id: 'sc-9', parity: 'even', day: 'Понеділок', pairNum: 2, time: '10:05–11:25', course: 'Операційні системи', type: 'Лекція', group: 'К-41', room: 'Каб. № 55' },
        { id: 'sc-10', parity: 'even', day: 'Середа', pairNum: 2, time: '10:05–11:25', course: 'Методи і засоби комп’ютерних ІТ', type: 'Лабораторна', group: 'К-41', room: 'Каб. № 55' },
        { id: 'sc-11', parity: 'even', day: 'П’ятниця', pairNum: 2, time: '10:05–11:25', course: 'Виховна година куратора / Прийом практики', type: 'Кураторська година', group: 'Кураторська група', room: 'Каб. № 55' }
      ],
      commissionProtocols: [
        {
          id: 'pr-1',
          num: 'Протокол № 4',
          date: today,
          agenda: 'Затвердження екзаменаційних білетів, комплектів тестових завдань та тем курсових робіт зі спеціальності «Комп’ютерні науки» (F3).',
          decision: 'Затвердити комплекти білетів і критерії оцінювання; схвалити використання платформи StudyPlanner у навчальному процесі.',
          done: true
        },
        {
          id: 'pr-2',
          num: 'Протокол № 5',
          date: SP.shiftIsoDate ? SP.shiftIsoDate(today, 12) : today,
          agenda: 'Підсумки проведення І етапу олімпіади з ІТ та аналіз стану здачі звітності з виробничої практики.',
          decision: 'Рекомендувати кращі студентські роботи до участі в науково-практичній конференції.',
          done: false
        }
      ],
      cabinet55Inventory: [
        { id: 'inv-1', item: 'Робочі станції студентів (Core i5 / 16 ГБ RAM / Dual-Boot Win + Linux)', qty: '16 од.', status: 'Справні (100%)', note: 'Встановлено Python 3, VS Code, Git, Cisco Packet Tracer' },
        { id: 'inv-2', item: 'Робоче місце викладача + Інтерактивний мультимедійний проєктор FullHD', qty: '1 компл.', status: 'Справний', note: 'Підключено до локальної мережі та високошвидкісного Wi-Fi' },
        { id: 'inv-3', item: 'Навчальний мережевий стенд (маршрутизатори MikroTik / комутатори L2/L3)', qty: '4 од.', status: 'Налаштовано', note: 'Для лабораторних практикумів із «Комп’ютерних мереж»' },
        { id: 'inv-4', item: 'Куточок охорони праці, аптечка та журнал інструктажів із БЖД у каб. № 55', qty: '1 компл.', status: 'Актуально', note: 'Первинний та повторний інструктажі проведено за графіком' }
      ],
      curatorJournal: [
        { id: 'cur-1', date: today, category: 'Виховна година', title: 'Академічна доброчесність, кібергігієна та безпека в цифровому просторі', notes: 'Присутні 100% групи; обговорено правила використання ШІ в навчанні.' },
        { id: 'cur-2', date: today, category: 'Актив і досягнення групи', title: 'Підготовка студентського активу до наукової конференції та Дня відкритих дверей', notes: 'Старостат сформував список доповідачів та презентаційних проєктів.' }
      ]
    };
  }

  function getPowerStore(storage) {
    let st = storage && storage.getTeacherPower ? storage.getTeacherPower() : null;
    const def = seedDefaultPowerStore();
    if (!st || typeof st !== 'object') {
      st = def;
      if (storage && storage.setTeacherPower) storage.setTeacherPower(st);
      return st;
    }
    Object.keys(def).forEach((k) => {
      if (st[k] === undefined) st[k] = def[k];
    });
    return st;
  }

  /* ==========================================================================
     РОЗДІЛ А: ПЕРЕКЛИЧКА НА ПАРІ, РУЛЕТКА ОПИТУВАННЯ ТА РУБРИКАТОР ОЦІНЮВАННЯ
     ========================================================================== */
  function buildClassroomLiveTab(storage, teacherData, opts) {
    const h = SP.DOM.h;
    const badge = SP.DOM.badge;
    const toast = SP.DOM.toast;
    const onRefresh = opts.onRefresh;
    const activeCourse = opts.activeCourse;
    const pStore = getPowerStore(storage);

    const savePower = (msg) => {
      if (storage && storage.setTeacherPower) storage.setTeacherPower(pStore);
      if (msg) toast(msg, false);
    };
    const saveTeacher = (msg) => {
      storage.setTeacherData(teacherData);
      if (msg) toast(msg, false);
    };

    const groups = Array.from(new Set(teacherData.students.map((s) => s.group)));
    const studentsList = teacherData.students.filter((s) => pState.attGroup === 'all' || s.group === pState.attGroup);
    studentsList.forEach((s) => {
      if (!pState.currentStatuses[s.id]) pState.currentStatuses[s.id] = 'P';
    });

    const presentCnt = studentsList.filter((s) => pState.currentStatuses[s.id] === 'P' || pState.currentStatuses[s.id] === 'L').length;
    const attPct = studentsList.length > 0 ? Math.round((presentCnt / studentsList.length) * 100) : 100;

    // 1. Інтерактивна Рулетка Опитування + Бліц-питання
    const roulettePool = teacherData.students.filter((s) => {
      if (pState.rouletteGroup !== 'all' && s.group !== pState.rouletteGroup) return false;
      if (pState.rouletteAvoidRepeat && pState.askedIds.indexOf(s.id) !== -1) return false;
      return true;
    });

    const qBank = QUESTION_BANKS[activeCourse.id] || QUESTION_BANKS.cn;
    const allCourseQuestions = qBank.theory.concat((pStore.customQuestions[activeCourse.id] || []));

    const spinRoulette = () => {
      let pool = roulettePool;
      if (pool.length === 0) {
        pState.askedIds = [];
        pool = teacherData.students.filter((s) => pState.rouletteGroup === 'all' || s.group === pState.rouletteGroup);
      }
      if (pool.length === 0) return;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      pState.pickedStudent = chosen;
      if (pState.askedIds.indexOf(chosen.id) === -1) pState.askedIds.push(chosen.id);
      pState.pickedQuestion = allCourseQuestions[Math.floor(Math.random() * allCourseQuestions.length)] || '';
      SP.DOM.fireConfetti(900);
      toast('🎲 До відповіді запрошується: ' + chosen.name + ' (' + chosen.group + ')!', false);
      onRefresh();
    };

    const roulettePanel = h('section', { class: 'panel roulette-spotlight-box', style: 'margin:0;' }, [
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;' }, [
        h('h3', { style: 'margin:0; font-size:1.05rem;', text: '🎲 Бліц-рулетка опитування на парі («Хто відповідає?»)' }),
        badge('badge-IN_PROGRESS', 'Опитано за пару: ' + pState.askedIds.length)
      ]),
      h('div', { style: 'display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-bottom:12px;' }, [
        h('select', {
          class: 'smart-tool-select',
          onchange: (e) => { pState.rouletteGroup = e.target.value; onRefresh(); }
        }, [h('option', { value: 'all', text: '👥 Усі групи', selected: pState.rouletteGroup === 'all' })].concat(
          groups.map((g) => h('option', { value: g, text: 'Група ' + g, selected: pState.rouletteGroup === g }))
        )),
        h('button', {
          type: 'button',
          class: 'btn btn-primary',
          text: '🎲 Обрати студента + бліц-питання',
          onclick: spinRoulette
        }),
        pState.askedIds.length > 0 ? h('button', {
          type: 'button',
          class: 'btn btn-small',
          text: '🔄 Скинути список опитаних',
          onclick: () => { pState.askedIds = []; pState.pickedStudent = null; onRefresh(); }
        }) : null
      ]),
      pState.pickedStudent ? h('div', { class: 'roulette-winner-card' }, [
        h('div', { style: 'font-size:0.76rem; font-weight:800; color:var(--primary); text-transform:uppercase;', text: '🎯 Зараз відповідає (' + activeCourse.title + '):' }),
        h('div', { style: 'font-size:1.32rem; font-weight:900; margin:4px 0;', text: '🎓 ' + pState.pickedStudent.name + ' (' + pState.pickedStudent.group + ')' }),
        pState.pickedQuestion ? h('p', { style: 'margin:6px 0 10px; font-size:0.88rem; padding:8px 12px; border-radius:8px; background:var(--surface); border:1px solid var(--border);', text: '❓ Питання: ' + pState.pickedQuestion }) : null,
        h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, [
          h('button', {
            type: 'button',
            class: 'btn btn-small btn-celebrate',
            text: '🌟 Відмінно (+2 бали в журнал)',
            onclick: () => {
              const g = pState.pickedStudent.grades[activeCourse.id];
              if (g) g.final = Math.min(100, Number(g.final || 0) + 2);
              SP.DOM.fireConfetti(1200);
              saveTeacher('Нараховано +2 бали за блискучу відповідь: ' + pState.pickedStudent.name + '! 🌟');
              onRefresh();
            }
          }),
          h('button', {
            type: 'button',
            class: 'btn btn-small btn-primary',
            text: '👍 Добре (+1 бал)',
            onclick: () => {
              const g = pState.pickedStudent.grades[activeCourse.id];
              if (g) g.final = Math.min(100, Number(g.final || 0) + 1);
              saveTeacher('Нараховано +1 бал за відповідь: ' + pState.pickedStudent.name + '!');
              onRefresh();
            }
          }),
          h('button', { type: 'button', class: 'btn btn-small', text: '🔄 Інше питання', onclick: () => {
            pState.pickedQuestion = allCourseQuestions[Math.floor(Math.random() * allCourseQuestions.length)] || '';
            onRefresh();
          } })
        ])
      ]) : h('p', { style: 'margin:0; font-size:0.85rem; color:var(--muted);', text: 'Натисніть «🎲 Обрати студента + бліц-питання», щоб провести інтерактивне опитування групи з миттєвим нарахуванням балів.' })
    ]);

    // 2. Конструктор Рубрик та Вагових Коефіцієнтів Оцінювання
    const wM1 = h('input', { type: 'number', min: '0', max: '100', value: String(pState.rubricWeights.m1), style: 'width:72px;' });
    const wLab = h('input', { type: 'number', min: '0', max: '100', value: String(pState.rubricWeights.lab), style: 'width:72px;' });
    const wM2 = h('input', { type: 'number', min: '0', max: '100', value: String(pState.rubricWeights.m2), style: 'width:72px;' });

    const rubricPanel = h('section', { class: 'panel', style: 'margin:0;' }, [
      h('h3', { style: 'margin:0 0 8px; font-size:1.05rem;', text: '⚖️ Конструктор вагових коефіцієнтів курсу («' + activeCourse.code + '»)' }),
      h('p', { style: 'margin:0 0 10px; font-size:0.83rem; color:var(--muted);', text: 'Налаштуйте вагу компонентів оцінювання у відсотках (сума = 100%) та перерахуйте підсумкові оцінки групи в 1 клік:' }),
      h('div', { style: 'display:flex; gap:10px; align-items:center; flex-wrap:wrap; margin-bottom:12px;' }, [
        h('label', { style: 'font-size:0.82rem; font-weight:750;' }, ['Модуль 1 (%): ', wM1]),
        h('label', { style: 'font-size:0.82rem; font-weight:750;' }, ['Лабораторні / Практика (%): ', wLab]),
        h('label', { style: 'font-size:0.82rem; font-weight:750;' }, ['Модуль 2 / Іспит (%): ', wM2])
      ]),
      h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap;' }, [
        h('button', {
          type: 'button',
          class: 'btn btn-small btn-primary',
          text: '🧮 Перерахувати оцінки за цією формулою',
          onclick: () => {
            const k1 = Number(wM1.value) || 0;
            const k2 = Number(wLab.value) || 0;
            const k3 = Number(wM2.value) || 0;
            const sumK = k1 + k2 + k3;
            if (sumK !== 100) { toast('Сума вагових коефіцієнтів має дорівнювати 100% (зараз ' + sumK + '%)', true); return; }
            pState.rubricWeights = { m1: k1, lab: k2, m2: k3 };
            teacherData.students.forEach((s) => {
              const g = s.grades[activeCourse.id];
              if (g) {
                g.final = Math.min(100, Math.round((Number(g.m1 || 0) * k1 + Number(g.lab || 0) * k2 + Number(g.m2 || 0) * k3) / 100));
              }
            });
            saveTeacher('Відомість «' + activeCourse.code + '» перераховано за формулою ' + k1 + '% / ' + k2 + '% / ' + k3 + '%! ✅');
            onRefresh();
          }
        }),
        h('button', {
          type: 'button',
          class: 'btn btn-small',
          text: '📋 Скопіювати критерії для студентів',
          onclick: () => {
            const txt = '⚖️ Критерії оцінювання з дисципліни «' + activeCourse.title + '» (викладач: Солонинко Н. М.):\n' +
              '• Модульний контроль № 1 — ' + wM1.value + '%\n' +
              '• Лабораторний практикум та захист звітів — ' + wLab.value + '%\n' +
              '• Модульний контроль № 2 / Підсумковий тест — ' + wM2.value + '%\n' +
              'Шкала ECTS: A (90–100), B (82–89), C (74–81), D (64–73), E (60–63).';
            SP.DOM.copyText(txt).then(() => toast('Критерії оцінювання скопійовано!', false));
          }
        })
      ])
    ]);

    // 3. Таблиця Переклички Групи на Парі
    const statusDefs = [
      { id: 'P', lbl: '✅ Присутній', cls: 'att-present' },
      { id: 'L', lbl: '🕒 Спізнився', cls: 'att-late' },
      { id: 'E', lbl: '📄 Поважна', cls: 'att-excused' },
      { id: 'A', lbl: '❌ Відсутній', cls: 'att-absent' }
    ];

    const attRows = studentsList.map((st, idx) => {
      const curSt = pState.currentStatuses[st.id] || 'P';
      return h('tr', { class: 'smart-row' }, [
        h('td', { 'data-label': '№', style: 'font-weight:800; color:var(--muted);', text: String(idx + 1) }),
        h('td', { 'data-label': 'Студент' }, [
          h('strong', { text: st.name }),
          h('span', { style: 'margin-left:8px; font-size:0.76rem; color:var(--muted);', text: '(' + st.group + ' • Загальна явка: ' + st.attendance + '%)' })
        ]),
        h('td', { 'data-label': 'Відмітка присутності' }, [
          h('div', { style: 'display:flex; gap:5px; flex-wrap:wrap;' }, statusDefs.map((sd) =>
            h('button', {
              type: 'button',
              class: 'att-pill-btn ' + sd.cls + (curSt === sd.id ? ' active' : ''),
              text: sd.lbl,
              onclick: () => {
                pState.currentStatuses[st.id] = sd.id;
                if (sd.id === 'A') st.attendance = Math.max(40, (Number(st.attendance) || 90) - 2);
                else if (sd.id === 'P') st.attendance = Math.min(100, (Number(st.attendance) || 90) + 1);
                saveTeacher();
                onRefresh();
              }
            })
          ))
        ]),
        h('td', { 'data-label': 'Активність на парі' }, [
          h('div', { style: 'display:flex; gap:6px;' }, [
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              title: 'Додати +1 бал за роботу на парі',
              text: '⭐ +1 б.',
              onclick: () => {
                const g = st.grades[activeCourse.id];
                if (g) g.final = Math.min(100, Number(g.final || 0) + 1);
                saveTeacher(st.name + ': +1 бал за активність на парі!');
                onRefresh();
              }
            }),
            h('button', {
              type: 'button',
              class: 'btn btn-small btn-primary',
              title: 'Додати +2 бали за відповідь біля дошки',
              text: '🔥 +2 б.',
              onclick: () => {
                const g = st.grades[activeCourse.id];
                if (g) g.final = Math.min(100, Number(g.final || 0) + 2);
                saveTeacher(st.name + ': +2 бали за доповідь / розв’язок задачі!');
                onRefresh();
              }
            })
          ])
        ])
      ]);
    });

    const attShell = h('section', { class: 'smart-table-shell', style: 'margin-top:16px;' }, [
      h('div', { class: 'smart-table-toolbar' }, [
        h('div', { class: 'smart-toolbar-left' }, [
          h('span', { class: 'smart-table-badge', text: '✅ Електронна перекличка' }),
          h('select', {
            class: 'smart-tool-select',
            onchange: (e) => { pState.attGroup = e.target.value; onRefresh(); }
          }, [h('option', { value: 'all', text: '👥 Усі групи потоку', selected: pState.attGroup === 'all' })].concat(
            groups.map((g) => h('option', { value: g, text: 'Група ' + g, selected: pState.attGroup === g }))
          )),
          h('select', {
            class: 'smart-tool-select',
            onchange: (e) => { pState.attPair = e.target.value; }
          }, ['1-ша пара (08:30–09:50)', '2-га пара (10:05–11:25)', '3-тя пара (11:55–13:15)', '4-та пара (13:25–14:45)'].map((p) =>
            h('option', { value: p, text: p, selected: pState.attPair === p })
          ))
        ]),
        h('div', { class: 'smart-toolbar-right' }, [
          badge(attPct >= 85 ? 'badge-DONE' : 'badge-IN_PROGRESS', 'Явка на парі: ' + presentCnt + '/' + studentsList.length + ' (' + attPct + '%)'),
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            text: '✅ Усі присутні',
            onclick: () => {
              studentsList.forEach((s) => { pState.currentStatuses[s.id] = 'P'; });
              toast('Усіх студентів відмічено присутніми!', false);
              onRefresh();
            }
          }),
          h('button', {
            type: 'button',
            class: 'btn btn-small btn-primary',
            text: '💾 Зберегти перекличку в журнал',
            onclick: () => {
              pStore.attendanceLog.unshift({
                id: SP.newId('att-'),
                date: SP.todayISO(),
                pair: pState.attPair,
                course: activeCourse.title,
                group: pState.attGroup === 'all' ? 'Потік F3' : pState.attGroup,
                presentCount: presentCnt,
                totalCount: studentsList.length,
                percent: attPct
              });
              // v7.3.4: заняття з відмітками кожного студента — у Журнал відвідуваності
              if (SP.AttendanceJournal && activeCourse) {
                const marks = {};
                studentsList.forEach((s) => { const m = pState.currentStatuses[s.id] || 'P'; if (m !== 'P') marks[s.id] = m; });
                const pairN = (String(pState.attPair).match(/(\d)/) || [0, 1])[1];
                const jr = SP.AttendanceJournal.journal(teacherData);
                const same = jr.lessons.find((l) => l.date === SP.todayISO() && String(l.pair) === String(pairN) && l.courseId === activeCourse.id && l.group === pState.attGroup);
                if (same) jr.marks[same.id] = marks;
                else SP.AttendanceJournal.addLesson(teacherData, { date: SP.todayISO(), pair: Number(pairN), courseId: activeCourse.id, group: pState.attGroup, topic: 'Перекличка' }, marks);
                SP.AttendanceJournal.recompute(teacherData);
                saveTeacher();
              }
              savePower('Перекличку за ' + SP.Validator.formatDate(SP.todayISO()) + ' збережено в архів і в Журнал відвідуваності! 📋');
              onRefresh();
            }
          })
        ])
      ]),
      h('div', { class: 'smart-table-scroll' }, [
        h('table', { class: 'smart-table is-zebra' }, [
          h('thead', {}, [
            h('tr', {}, [
              h('th', { text: '№' }),
              h('th', { text: 'Прізвище та ім’я студента' }),
              h('th', { text: 'Статус присутності на парі' }),
              h('th', { text: 'Бонус за активність (у відомість)' })
            ])
          ]),
          h('tbody', {}, attRows)
        ])
      ])
    ]);

    return h('div', {}, [
      h('div', { class: 'extra-widgets-grid', style: 'margin-top:0;' }, [roulettePanel, rubricPanel]),
      attShell
    ]);
  }

  /* ==========================================================================
     РОЗДІЛ Б: ГЕНЕРАТОР ЕКЗАМЕНАЦІЙНИХ БІЛЕТІВ A4, КУРСОВІ ПРОЄКТИ ТА ГРАМОТИ
     ========================================================================== */
  function printExamTicketsA4(courseObj, tickets) {
    const esc = SP.Validator && SP.Validator.escapeHtml ? SP.Validator.escapeHtml : (s) => String(s || '');
    const cardsHtml = tickets.map((tk) =>
      '<div class="ticket">' +
      '<div class="tk-org">Циклова комісія спеціальності «Комп’ютерні науки» (F3) • Кабінет № 55</div>' +
      '<div class="tk-head">ЕКЗАМЕНАЦІЙНИЙ БІЛЕТ / ВАРІАНТ № ' + tk.num + '</div>' +
      '<div class="tk-disc">Дисципліна: <strong>«' + esc(courseObj.title) + '»</strong></div>' +
      '<ol class="tk-list">' +
      '<li><strong>Теоретичне питання 1:</strong> ' + esc(tk.q1) + '</li>' +
      '<li><strong>Теоретичне питання 2:</strong> ' + esc(tk.q2) + '</li>' +
      '<li><strong>Практичне завдання:</strong> ' + esc(tk.prac) + '</li>' +
      '</ol>' +
      '<div class="tk-foot"><span>Затверджено на засіданні ЦК</span><span>Голова ЦК _______________ Н. М. Солонинко</span></div>' +
      '</div>'
    ).join('');

    const htmlDoc = '<!DOCTYPE html><html lang="uk"><head><meta charset="UTF-8"><title>Екзаменаційні білети — ' + esc(courseObj.title) + '</title>' +
      '<style>' +
      'body{font-family:"Times New Roman",Georgia,serif;color:#111;margin:18px 28px;}' +
      '.ticket{border:1.5px solid #111;padding:14px 18px;margin-bottom:16px;page-break-inside:avoid;position:relative;}' +
      '.ticket::after{content:"✂ - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -";display:block;text-align:center;font-size:11px;color:#6b7280;margin-top:10px;}' +
      '.tk-org{text-align:center;font-size:12px;text-transform:uppercase;color:#374151;}' +
      '.tk-head{text-align:center;font-size:16px;font-weight:700;margin:4px 0;}' +
      '.tk-disc{text-align:center;font-size:13.5px;margin-bottom:8px;border-bottom:1px solid #9ca3af;padding-bottom:6px;}' +
      '.tk-list{margin:8px 0 12px;padding-left:20px;font-size:13.5px;line-height:1.45;}' +
      '.tk-list li{margin-bottom:5px;}' +
      '.tk-foot{display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;margin-top:10px;}' +
      '</style></head><body>' + cardsHtml + '<script>window.onload=function(){window.print();};<\/script></body></html>';

    if (SP.DOM && SP.DOM.printHtml) {
      SP.DOM.printHtml(htmlDoc, 'ekzamen-bilety-' + courseObj.id + '.html');
    } else {
      SP.DOM.downloadFile(htmlDoc, 'ekzamen-bilety-' + courseObj.id + '.html', 'text/html;charset=utf-8');
    }
  }

  function printAwardDiplomaA4(studentLabel, templateType, reasonText) {
    const esc = SP.Validator && SP.Validator.escapeHtml ? SP.Validator.escapeHtml : (s) => String(s || '');
    const headers = {
      olymp: { badge: 'ГРАМОТА', sub: 'НАГОРОДЖУЄТЬСЯ ПЕРЕМОЖЕЦЬ / ПРИЗЕР ФАХОВОЇ ОЛІМПІАДИ', border: '#0f766e', accent: '#b45309' },
      conf: { badge: 'СЕРТИФІКАТ', sub: 'ЗАСВІДЧУЄ АКТИВНУ УЧАСТЬ ТА НАУКОВУ ДОПОВІДЬ НА КОНФЕРЕНЦІЇ', border: '#1d4ed8', accent: '#0284c7' },
      merit: { badge: 'ПОДЯКА', sub: 'ОГОЛОШУЄТЬСЯ ЗА ВИСОКІ АКАДЕМІЧНІ ЗДОБУТКИ ТА ІНЖЕНЕРНУ ТВОРЧІСТЬ', border: '#6d28d9', accent: '#d97706' }
    };
    const meta = headers[templateType] || headers.olymp;

    const htmlDoc = '<!DOCTYPE html><html lang="uk"><head><meta charset="UTF-8"><title>' + meta.badge + ' — ' + esc(studentLabel) + '</title>' +
      '<style>' +
      '@page{size:A4 landscape;margin:12mm;}' +
      'body{font-family:Georgia,"Times New Roman",serif;margin:0;padding:16px;background:#fff;color:#0f172a;}' +
      '.frame{border:6px double ' + meta.border + ';padding:28px 42px;text-align:center;min-height:165mm;display:flex;flex-direction:column;justify-content:space-between;background:radial-gradient(circle at center,#ffffff 60%,#f8fafc 100%);}' +
      '.org{font-size:14px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#475569;}' +
      'h1{font-size:46px;letter-spacing:0.12em;color:' + meta.border + ';margin:10px 0 4px;}' +
      '.sub{font-size:13px;font-weight:700;letter-spacing:0.08em;color:' + meta.accent + ';margin-bottom:18px;}' +
      '.student{font-size:30px;font-weight:700;color:#0f172a;border-bottom:2px solid ' + meta.accent + ';display:inline-block;padding:0 24px 6px;margin:8px auto 16px;}' +
      '.reason{font-size:17px;line-height:1.6;max-width:740px;margin:0 auto;color:#334155;}' +
      '.foot{display:flex;justify-content:space-between;align-items:flex-end;margin-top:34px;font-size:14px;font-weight:700;}' +
      '</style></head><body>' +
      '<div class="frame">' +
      '<div class="org">Циклова комісія спеціальності «Комп’ютерні науки» (F3) • Кабінет № 55</div>' +
      '<div><h1>' + meta.badge + '</h1><div class="sub">' + meta.sub + '</div>' +
      '<div class="student">' + esc(studentLabel) + '</div>' +
      '<p class="reason">' + esc(reasonText) + '</p></div>' +
      '<div class="foot"><span>Голова циклової комісії _______________ Солонинко Н. М.</span><span>' + new Date().toLocaleDateString('uk-UA') + ' р.</span></div>' +
      '</div><script>window.onload=function(){window.print();};<\/script></body></html>';

    if (SP.DOM && SP.DOM.printHtml) {
      SP.DOM.printHtml(htmlDoc, 'hramota-studenta-a4.html');
    } else {
      SP.DOM.downloadFile(htmlDoc, 'hramota-studenta-a4.html', 'text/html;charset=utf-8');
    }
  }

  function buildExamsProjectsCertsTab(storage, teacherData, opts) {
    const h = SP.DOM.h;
    const badge = SP.DOM.badge;
    const toast = SP.DOM.toast;
    const disciplines = opts.disciplines;
    const onRefresh = opts.onRefresh;
    const pStore = getPowerStore(storage);

    const savePower = (msg) => {
      if (storage && storage.setTeacherPower) storage.setTeacherPower(pStore);
      if (msg) toast(msg, false);
    };

    // v7.3.8: синхронізація з кнопками дисциплін у заголовку кабінету
    if (opts.activeCourse && pState.examSyncedCourse !== opts.activeCourse.id) { pState.examCourseId = opts.activeCourse.id; pState.examSyncedCourse = opts.activeCourse.id; pState.generatedTickets = []; }
    const courseObj = disciplines.find((d) => d.id === pState.examCourseId) || disciplines[0];
    const baseBank = QUESTION_BANKS[courseObj.id] || QUESTION_BANKS.cn;
    const customList = pStore.customQuestions[courseObj.id] || [];
    const fullTheory = baseBank.theory.concat(customList);

    const generateTicketsNow = () => {
      const count = Math.max(2, Math.min(30, Number(pState.examTicketCount) || 10));
      const out = [];
      for (let i = 0; i < count; i++) {
        const q1 = fullTheory[(i * 2) % fullTheory.length];
        const q2 = fullTheory[(i * 2 + 1) % fullTheory.length];
        const prac = baseBank.practice[i % baseBank.practice.length];
        out.push({ num: i + 1, q1: q1, q2: q2, prac: prac });
      }
      pState.generatedTickets = out;
    };
    if (pState.generatedTickets.length === 0) generateTicketsNow();

    const newQInp = h('input', { type: 'text', placeholder: 'Додати власне теоретичне питання до банку дисципліни «' + courseObj.code + '»...' });

    // 1. Секція Генератора Екзаменаційних Білетів та Варіантів КР
    const ticketsPanel = h('section', { class: 'panel', style: 'margin-bottom:18px;' }, [
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:12px;' }, [
        h('div', {}, [
          h('h3', { style: 'margin:0;', text: '🎟️ Автоматичний генератор екзаменаційних білетів і варіантів КР (Друк A4)' }),
          h('span', { style: 'font-size:0.82rem; color:var(--muted);', text: 'Формує збалансовані білети (2 теоретичні питання + 1 практична задача) з підписом голови ЦК Солонинко Н. М.' })
        ]),
        h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap;' }, [
          h('button', {
            type: 'button',
            class: 'btn btn-small btn-primary',
            text: '🖨️ Друкувати всі білети (' + pState.generatedTickets.length + ' шт. A4)',
            onclick: () => printExamTicketsA4(courseObj, pState.generatedTickets)
          })
        ])
      ]),

      h('div', { style: 'display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-bottom:12px;' }, [
        h('select', {
          class: 'smart-tool-select',
          onchange: (e) => { pState.examCourseId = e.target.value; pState.examSyncedCourse = e.target.value; pState.generatedTickets = []; if (opts.onCourseChange) opts.onCourseChange(e.target.value); onRefresh(); }
        }, disciplines.map((d) => h('option', { value: d.id, text: d.icon + ' ' + d.title, selected: d.id === pState.examCourseId }))),
        h('select', {
          class: 'smart-tool-select',
          onchange: (e) => { pState.examTicketCount = Number(e.target.value) || 10; generateTicketsNow(); onRefresh(); }
        }, [5, 10, 15, 20, 25].map((n) => h('option', { value: String(n), text: 'Кількість: ' + n + ' білетів', selected: pState.examTicketCount === n }))),
        h('button', {
          type: 'button',
          class: 'btn btn-small btn-celebrate',
          text: '🎲 Перемішати варіанти',
          onclick: () => {
            pState.generatedTickets = pState.generatedTickets.map((tk, idx) => ({
              num: idx + 1,
              q1: fullTheory[Math.floor(Math.random() * fullTheory.length)],
              q2: fullTheory[Math.floor(Math.random() * fullTheory.length)],
              prac: baseBank.practice[Math.floor(Math.random() * baseBank.practice.length)]
            }));
            toast('Екзаменаційні білети перемішано випадковим чином! 🎲', false);
            onRefresh();
          }
        })
      ]),

      h('div', { style: 'display:flex; gap:8px; margin-bottom:12px;' }, [
        newQInp,
        h('button', {
          type: 'button',
          class: 'btn btn-small',
          text: '➕ У банк питань',
          onclick: () => {
            if (!newQInp.value.trim()) return;
            if (!pStore.customQuestions[courseObj.id]) pStore.customQuestions[courseObj.id] = [];
            pStore.customQuestions[courseObj.id].push(newQInp.value.trim());
            savePower('Питання додано до банку дисципліни!');
            generateTicketsNow();
            onRefresh();
          }
        })
      ]),

      h('div', { class: 'tickets-preview-grid' }, pState.generatedTickets.slice(0, 4).map((tk) =>
        h('div', { class: 'exam-ticket-card' }, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;' }, [
            badge('badge-IN_PROGRESS', 'Білет № ' + tk.num),
            h('span', { style: 'font-size:0.74rem; color:var(--muted); font-weight:700;', text: courseObj.code })
          ]),
          h('div', { style: 'font-size:0.81rem; margin-bottom:4px;' }, [h('strong', { text: '1. ' }), tk.q1]),
          h('div', { style: 'font-size:0.81rem; margin-bottom:4px;' }, [h('strong', { text: '2. ' }), tk.q2]),
          h('div', { style: 'font-size:0.81rem; color:var(--primary);' }, [h('strong', { text: '3 (Задача). ' }), tk.prac])
        ])
      ))
    ]);

    // 2. Секція Генератора Іменних Грамот, Подяк та Сертифікатів A4
    const stSelectCert = h('input', { type: 'text', value: pState.certStudent, placeholder: 'ПІБ студента та група...' });
    stSelectCert.addEventListener('input', () => { pState.certStudent = stSelectCert.value; });
    const reasonArea = h('textarea', { style: 'min-height:64px;' });
    reasonArea.value = pState.certCustomReason;
    reasonArea.addEventListener('input', () => { pState.certCustomReason = reasonArea.value; });

    const certPanel = h('section', { class: 'panel', style: 'margin-bottom:18px;' }, [
      h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;' }, [
        h('h3', { style: 'margin:0;', text: '🏅 Студія нагород: Генератор Грамот, Сертифікатів і Подяк студентам (A4)' }),
        h('button', {
          type: 'button',
          class: 'btn btn-small btn-celebrate',
          text: '🖨️ Друкувати нагороду A4 / PDF',
          onclick: () => printAwardDiplomaA4(stSelectCert.value.trim() || 'Студент К-41', pState.certTemplate, reasonArea.value.trim())
        })
      ]),
      h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;' }, [
        { id: 'olymp', lbl: '🏆 Грамота олімпіади' },
        { id: 'conf', lbl: '📜 Сертифікат конференції' },
        { id: 'merit', lbl: '🌟 Подяка за успіхи в ІТ' }
      ].map((ct) => h('button', {
        type: 'button',
        class: 'btn btn-small' + (pState.certTemplate === ct.id ? ' btn-primary' : ''),
        text: ct.lbl,
        onclick: () => { pState.certTemplate = ct.id; onRefresh(); }
      }))),
      h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;' }, teacherData.students.slice(0, 5).map((s) =>
        h('button', {
          type: 'button',
          class: 'sample-img-pill',
          text: '👤 ' + s.name + ' (' + s.group + ')',
          onclick: () => { pState.certStudent = s.name + ' (група ' + s.group + ')'; onRefresh(); }
        })
      )),
      h('div', { class: 'portfolio-form-grid' }, [
        h('div', { class: 'field' }, [h('label', { text: 'Кого нагороджуємо (ПІБ та група)' }), stSelectCert]),
        h('div', { class: 'field' }, [h('label', { text: 'Текст формулювання відзнаки' }), reasonArea])
      ])
    ]);

    // 3. Трекер Курсових та Дипломних Проєктів
    const cwSt = h('input', { type: 'text', placeholder: 'Студент (ПІБ)...' });
    const cwGr = h('input', { type: 'text', value: 'К-41', style: 'max-width:110px;' });
    const cwTopic = h('input', { type: 'text', placeholder: 'Тема курсового або індивідуального проєкту...' });

    const cwShell = h('section', { class: 'smart-table-shell' }, [
      h('div', { class: 'smart-table-toolbar' }, [
        h('div', { class: 'smart-toolbar-left' }, [
          h('span', { class: 'smart-table-badge', text: '📚 Курсові та ІТ-проєкти' }),
          h('strong', { style: 'font-size:0.94rem;', text: 'Керівництво курсовими й індивідуальними проєктами студентів' })
        ]),
        h('button', {
          type: 'button',
          class: 'btn btn-small',
          text: '🎲 Підібрати вільну тему з банку',
          onclick: () => {
            cwTopic.value = COURSEWORK_TOPIC_BANK[Math.floor(Math.random() * COURSEWORK_TOPIC_BANK.length)];
          }
        })
      ]),
      h('div', { class: 'smart-quick-add-bar', style: 'grid-template-columns: 1.1fr 110px 2fr auto;' }, [
        cwSt,
        cwGr,
        cwTopic,
        h('button', {
          type: 'button',
          class: 'btn btn-small btn-primary',
          text: '➕ Закріпити тему',
          onclick: () => {
            if (!cwSt.value.trim() || !cwTopic.value.trim()) { toast('Вкажіть ПІБ студента і тему курсової роботи', true); return; }
            pStore.courseworks.unshift({
              id: SP.newId('cw-'),
              student: cwSt.value.trim(),
              group: cwGr.value.trim() || 'К-41',
              course: 'ТСПП / КМ',
              topic: cwTopic.value.trim(),
              progress: 25,
              repoUrl: '',
              score: 85,
              status: 'Погоджено ТЗ'
            });
            savePower('Тему курсового проєкту закріплено за студентом! 📚');
            onRefresh();
          }
        })
      ]),
      h('div', { class: 'smart-table-scroll' }, [
        h('table', { class: 'smart-table is-zebra' }, [
          h('thead', {}, [
            h('tr', {}, [
              h('th', { text: 'Студент / Група' }),
              h('th', { text: 'Тема курсового проєкту' }),
              h('th', { text: 'Готовність етапів (%)' }),
              h('th', { text: 'Бал захисту' }),
              h('th', { text: 'Дія' })
            ])
          ]),
          h('tbody', {}, pStore.courseworks.map((cw) => {
            const rng = h('input', { type: 'range', min: '0', max: '100', step: '5', value: String(cw.progress), style: 'width:110px;' });
            rng.addEventListener('change', () => { cw.progress = Number(rng.value); savePower('Прогрес курсової оновлено: ' + cw.progress + '%'); onRefresh(); });
            const scInp = h('input', { type: 'number', min: '0', max: '100', class: 'grade-num-input score-input', value: String(cw.score) });
            scInp.addEventListener('change', () => { cw.score = Math.max(0, Math.min(100, Number(scInp.value) || 0)); savePower('Оцінку курсової збережено'); });

            return h('tr', { class: 'smart-row' }, [
              h('td', { 'data-label': 'Студент' }, [
                h('strong', { text: cw.student }),
                h('div', { style: 'font-size:0.74rem; color:var(--muted);', text: cw.group + ' • ' + cw.course })
              ]),
              h('td', { 'data-label': 'Тема проєкту', style: 'max-width:340px;' }, [
                h('span', { style: 'font-weight:700; font-size:0.86rem;', text: cw.topic })
              ]),
              h('td', { 'data-label': 'Готовність' }, [
                h('div', { style: 'display:flex; align-items:center; gap:8px;' }, [
                  rng,
                  badge(cw.progress >= 90 ? 'badge-DONE' : 'badge-IN_PROGRESS', cw.progress + '%')
                ])
              ]),
              h('td', { 'data-label': 'Бал' }, [scInp]),
              h('td', { 'data-label': 'Дія' }, [
                h('button', {
                  type: 'button', class: 'table-icon-action danger', text: '🗑️',
                  onclick: () => { pStore.courseworks = pStore.courseworks.filter((x) => x.id !== cw.id); savePower('Запис видалено'); onRefresh(); }
                })
              ])
            ]);
          }))
        ])
      ])
    ]);

    return h('div', {}, [ticketsPanel, certPanel, cwShell]);
  }

  /* ==========================================================================
     РОЗДІЛ В: РОЗКЛАД ПАР, ПРОТОКОЛИ ЦК, ПАСПОРТ КАБІНЕТУ № 55 ТА КУРАТОРСТВО
     ========================================================================== */
  function buildScheduleCommissionCabinetTab(storage, teacherData, opts) {
    const h = SP.DOM.h;
    const badge = SP.DOM.badge;
    const toast = SP.DOM.toast;
    const onRefresh = opts.onRefresh;
    const pStore = getPowerStore(storage);

    const savePower = (msg) => {
      if (storage && storage.setTeacherPower) storage.setTeacherPower(pStore);
      if (msg) toast(msg, false);
    };

    const subNav = [
      { id: 'schedule', label: '📅 Розклад пар (Чисельник / Знаменник)' },
      { id: 'commission', label: '🏛️ Протоколи Голови ЦК (' + pStore.commissionProtocols.length + ')' },
      { id: 'cabinet55', label: '🔑 Паспорт Кабінету № 55 & БЖД' },
      { id: 'curator', label: '👥 Щоденник Куратора групи' }
    ];

    const navBar = h('div', { class: 'smart-hub-tabs', style: 'border-radius:12px; border:1px solid var(--border); margin-bottom:14px;' }, subNav.map((sn) =>
      h('button', {
        type: 'button',
        class: 'smart-hub-tab' + (pState.govSubTab === sn.id ? ' active' : ''),
        text: sn.label,
        onclick: () => { pState.govSubTab = sn.id; onRefresh(); }
      })
    ));

    let contentBox;

    // 1. Тижневий Розклад Пар Викладача
    if (pState.govSubTab === 'schedule') {
      const days = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П’ятниця'];
      const daySel = h('select', {}, days.map((d) => h('option', { value: d, text: d })));
      const pairSel = h('select', {}, [
        { n: 1, t: '08:30–09:50' },
        { n: 2, t: '10:05–11:25' },
        { n: 3, t: '11:55–13:15' },
        { n: 4, t: '13:25–14:45' },
        { n: 5, t: '14:55–16:15' }
      ].map((p) => h('option', { value: p.n + '|' + p.t, text: p.n + '-ша/та пара (' + p.t + ')' })));
      const discInp = h('input', { type: 'text', placeholder: 'Дисципліна (напр. Комп’ютерні мережі)...' });
      const grpInp = h('input', { type: 'text', value: 'К-41', placeholder: 'Група...' });
      const typeSel = h('select', {}, ['Лекція', 'Лабораторна', 'Практична', 'Консультація ЦК'].map((t) => h('option', { value: t, text: t })));
      const roomInp = h('input', { type: 'text', value: 'Каб. № 55', placeholder: 'Аудиторія...' });
      const PAIRS = [{ n: 1, t: '08:30–09:50' }, { n: 2, t: '10:05–11:25' }, { n: 3, t: '11:55–13:15' }, { n: 4, t: '13:25–14:45' }, { n: 5, t: '14:55–16:15' }];
      const TYPE_CLR = { 'Лекція': '#2563eb', 'Лабораторна': '#db2777', 'Практична': '#d97706', 'Консультація ЦК': '#059669' };
      const nowD = new Date();
      const wkNum = Math.max(1, Math.ceil((((nowD - new Date(nowD.getFullYear(), 8, 1)) / 86400000) + 1) / 7));
      const curParity = wkNum % 2 === 1 ? 'odd' : 'even';
      if (!pState.schedParityInit) { pState.schedParity = curParity; pState.schedParityInit = true; }
      const todayName = ['Неділя', 'Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П’ятниця', 'Субота'][nowD.getDay()];
      const nowMin = nowD.getHours() * 60 + nowD.getMinutes();
      const tMin = (t) => { const m = String(t || '').match(/(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : 0; };
      const isNowPair = (it) => { const pt = String(it.time).split(/[–-]/); return it.day === todayName && it.parity === curParity && nowMin >= tMin(pt[0]) && nowMin <= tMin(pt[1]); };
      const discList = 'sched-disc-' + Math.random().toString(36).slice(2, 6);
      discInp.setAttribute('list', discList);
      const discDl = h('datalist', { id: discList }, ((SP.TeacherView && SP.TeacherView.DISCIPLINES) || []).map((d) => h('option', { value: d.title })));
      const conflictOf = (day, num, parity, exceptId) => pStore.schedule.find((x) => x.day === day && x.pairNum === num && x.parity === parity && x.id !== exceptId);
      const openPairEditor = (it) => {
        if (!SP.TeacherLms) return;
        const d = h('select', {}, days.map((x) => h('option', { value: x, text: x, selected: x === it.day })));
        const pr = h('select', {}, PAIRS.map((x) => h('option', { value: String(x.n), text: x.n + ' пара (' + x.t + ')', selected: x.n === it.pairNum })));
        const c = h('input', { type: 'text', value: it.course, list: discList });
        const ty = h('select', {}, Object.keys(TYPE_CLR).map((x) => h('option', { value: x, text: x, selected: x === it.type })));
        const g = h('input', { type: 'text', value: it.group });
        const r = h('input', { type: 'text', value: it.room || 'Каб. № 55' });
        const par = h('select', {}, [['odd', 'Чисельник'], ['even', 'Знаменник']].map((x) => h('option', { value: x[0], text: x[1], selected: x[0] === it.parity })));
        const fld = (l, el) => h('label', { class: 'lms-field' }, [h('span', { text: l }), el]);
        SP.TeacherLms.modal('Редагувати пару', [h('div', { class: 'lms-form-grid' }, [fld('День', d), fld('Пара', pr), fld('Тиждень', par), fld('Дисципліна', c), fld('Вид заняття', ty), fld('Група', g), fld('Аудиторія', r)])], [
          { label: 'Видалити пару', danger: true, onClick: () => { pStore.schedule = pStore.schedule.filter((x) => x.id !== it.id); savePower('Пару видалено'); onRefresh(); } },
          { label: 'Скасувати' },
          { label: 'Зберегти', primary: true, onClick: () => {
            const n = Number(pr.value);
            const cf = conflictOf(d.value, n, par.value, it.id);
            if (cf) { toast('Конфлікт: у цей час уже «' + cf.course + '» (' + cf.group + ')', true); return false; }
            if (!c.value.trim()) { toast('Вкажіть дисципліну', true); return false; }
            Object.assign(it, { day: d.value, pairNum: n, time: (PAIRS.find((x) => x.n === n) || PAIRS[0]).t, parity: par.value, course: c.value.trim(), type: ty.value, group: g.value.trim() || 'К-41', room: r.value.trim() || 'Каб. № 55' });
            savePower('Пару оновлено 📅'); onRefresh(); return true;
          } }
        ]);
      };
      const exportIcs = () => {
        const pad = (n) => String(n).padStart(2, '0');
        const evs = [];
        const base = new Date(); base.setHours(0, 0, 0, 0);
        for (let i = 0; i < 14; i++) {
          const dd = new Date(base); dd.setDate(base.getDate() + i);
          const dn = ['Неділя', 'Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П’ятниця', 'Субота'][dd.getDay()];
          const wn = Math.max(1, Math.ceil((((dd - new Date(dd.getFullYear(), 8, 1)) / 86400000) + 1) / 7));
          const par = wn % 2 === 1 ? 'odd' : 'even';
          pStore.schedule.filter((x) => x.day === dn && x.parity === par).forEach((x) => {
            const pt = String(x.time).split(/[–-]/);
            const st = pt[0].trim().split(':'); const en = (pt[1] || pt[0]).trim().split(':');
            const ymd = dd.getFullYear() + pad(dd.getMonth() + 1) + pad(dd.getDate());
            evs.push('BEGIN:VEVENT\r\nUID:' + x.id + '-' + ymd + '@studyplanner\r\nDTSTAMP:' + ymd + 'T000000\r\nDTSTART:' + ymd + 'T' + pad(st[0]) + st[1] + '00\r\nDTEND:' + ymd + 'T' + pad(en[0]) + en[1] + '00\r\nSUMMARY:' + x.pairNum + ' пара: ' + x.course + ' (' + x.type + ')\r\nLOCATION:' + x.room + '\r\nDESCRIPTION:Група ' + x.group + '\r\nEND:VEVENT');
          });
        }
        const ics = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//StudyPlanner//UA\r\nCALSCALE:GREGORIAN\r\n' + evs.join('\r\n') + '\r\nEND:VCALENDAR';
        if (SP.DOM && SP.DOM.downloadFile) SP.DOM.downloadFile(ics, 'rozklad-2-tyzhni.ics', 'text/calendar;charset=utf-8');
        toast('Календар на 2 тижні (' + evs.length + ' пар) завантажено 📅', false);
      };

      const activeSched = pStore.schedule.filter((x) => x.parity === pState.schedParity);
      const weekLoad = activeSched.length;
      const typeCounts = Object.keys(TYPE_CLR).map((t) => [t, activeSched.filter((x) => x.type === t).length]).filter((x) => x[1]);

      contentBox = h('section', { class: 'panel', style: 'margin:0;' }, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;' }, [
          h('div', { style: 'display:flex; gap:8px; align-items:center;' }, [
            h('button', { type: 'button', class: 'btn btn-small' + (pState.schedParity === 'odd' ? ' btn-primary' : ''), text: '📘 Чисельник' + (curParity === 'odd' ? ' • цей тиждень' : ''), onclick: () => { pState.schedParity = 'odd'; onRefresh(); } }),
            h('button', { type: 'button', class: 'btn btn-small' + (pState.schedParity === 'even' ? ' btn-primary' : ''), text: '📗 Знаменник' + (curParity === 'even' ? ' • цей тиждень' : ''), onclick: () => { pState.schedParity = 'even'; onRefresh(); } }),
            h('span', { class: 'sched-load', text: '⏱ ' + weekLoad + ' пар • ' + Math.round(weekLoad * 80 / 60) + ' год' }),
            ...typeCounts.map((t) => h('span', { class: 'sched-type-chip', style: '--c:' + TYPE_CLR[t[0]], text: t[0] + ': ' + t[1] }))
          ]),
          h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, [
            h('button', { type: 'button', class: 'btn btn-small', text: '📅 Календар .ics', title: 'Завантажити пари на 2 тижні для Google/Outlook-календаря', onclick: exportIcs }),
            h('button', {
              type: 'button', class: 'btn btn-small', text: '🖨️ Друкувати розклад A4',
              onclick: () => {
                const esc = SP.Validator && SP.Validator.escapeHtml ? SP.Validator.escapeHtml : (s) => String(s || '');
                const parTitle = pState.schedParity === 'odd' ? 'ЧИСЕЛЬНИК' : 'ЗНАМЕННИК';
                const rowsHtml = activeSched.slice().sort((a, b) => days.indexOf(a.day) - days.indexOf(b.day) || a.pairNum - b.pairNum).map((it) =>
                  '<tr><td><b>' + esc(it.day) + '</b></td><td>' + it.pairNum + ' (' + esc(it.time) + ')</td><td>' + esc(it.course) + '</td><td>' + esc(it.type) + '</td><td>' + esc(it.group) + ' • ' + esc(it.room) + '</td></tr>'
                ).join('');
                const schHtml = '<!DOCTYPE html><html lang="uk"><head><meta charset="UTF-8"><title>Розклад пар — ' + parTitle + '</title>' +
                  '<style>body{font-family:"Times New Roman",serif;padding:24px;}table{width:100%;border-collapse:collapse;}th,td{border:1px solid #1e293b;padding:7px 9px;font-size:13px;}th{background:#f1f5f9;}</style></head><body>' +
                  '<h2 style="text-align:center;">РОЗКЛАД ЗАНЯТЬ ВИКЛАДАЧА (' + parTitle + ')</h2>' +
                  '<p style="text-align:center;">Солонинко Наталія Миколаївна • Кабінет № 55</p>' +
                  '<table><thead><tr><th>День</th><th>Пара</th><th>Дисципліна</th><th>Вид</th><th>Група / Ауд.</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></body></html>';
                if (SP.DOM && SP.DOM.printHtml) SP.DOM.printHtml(schHtml, 'rozklad-par.html');
              }
            }),
            h('button', {
              type: 'button', class: 'btn btn-small btn-primary', text: '📘 У Word 365',
              onclick: () => {
                if (!SP.WordProcessor || !SP.WordProcessor.createDocument) return;
                const parTitle = pState.schedParity === 'odd' ? 'Чисельник' : 'Знаменник';
                const rows = activeSched.map((it) => '<tr><td><b>' + it.day + '</b></td><td>' + it.pairNum + ' (' + it.time + ')</td><td>' + it.course + '</td><td>' + it.type + '</td><td>' + it.group + '</td></tr>').join('');
                SP.WordProcessor.createDocument('Розклад пар (' + parTitle + ')', '<h2 style="text-align:center">РОЗКЛАД ЗАНЯТЬ (' + parTitle + ')</h2><table style="border-collapse:collapse;width:100%;"><thead><tr><th>День</th><th>Пара</th><th>Дисципліна</th><th>Вид</th><th>Група</th></tr></thead><tbody>' + rows + '</tbody></table>', true);
                toast('Розклад відкрито у Word 365! 📘', false);
              }
            })
          ])
        ]),

        h('div', { style: 'display:grid; grid-template-columns:repeat(auto-fit, minmax(150px,1fr)); gap:8px; margin-bottom:14px; padding:12px; border-radius:12px; background:var(--surface-card); border:1px solid var(--border);' }, [
          daySel, pairSel, discInp, discDl, grpInp, roomInp, typeSel,
          h('button', {
            type: 'button', class: 'btn btn-small btn-primary', text: '➕ Додати в розклад',
            onclick: () => {
              if (!discInp.value.trim()) { toast('Введіть назву дисципліни або заходу', true); return; }
              const sp = pairSel.value.split('|');
              const cf = conflictOf(daySel.value, Number(sp[0]) || 1, pState.schedParity);
              if (cf) { toast('Конфлікт: ' + daySel.value + ', ' + sp[0] + ' пара вже зайнята («' + cf.course + '»). Клацніть по парі, щоб змінити.', true); return; }
              pStore.schedule.push({
                id: SP.newId('sc-'),
                parity: pState.schedParity,
                day: daySel.value,
                pairNum: Number(sp[0]) || 1,
                time: sp[1] || '10:05–11:25',
                course: discInp.value.trim(),
                type: typeSel.value,
                group: grpInp.value.trim() || 'К-41',
                room: roomInp.value.trim() || 'Каб. № 55'
              });
              savePower('Пару додано до розкладу викладача! 📅');
              onRefresh();
            }
          })
        ]),

        h('div', { class: 'sched-toolbar' }, [
          h('div', { class: 'qg-seg' }, [['grid', '▦ Тижнева сітка'], ['cols', '☰ За днями']].map((m) => h('button', {
            type: 'button', class: 'qg-seg-btn' + ((pState.schedView || 'grid') === m[0] ? ' active' : ''), text: m[1], onclick: () => { pState.schedView = m[0]; onRefresh(); }
          }))),
          h('span', { class: 'lms-muted', text: 'Перетягніть пару в іншу клітинку (на зайняту — обмін). Клік по порожній клітинці — додати пару.' }),
          h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; margin-left:auto;' }, [
            h('button', { type: 'button', class: 'btn btn-small', text: '⧉ Копіювати в ' + (pState.schedParity === 'odd' ? 'знаменник' : 'чисельник'), title: 'Скопіювати всі пари цього тижня в інший', onclick: () => {
              const target = pState.schedParity === 'odd' ? 'even' : 'odd';
              const tCount = pStore.schedule.filter((x) => x.parity === target).length;
              if (tCount && !pState.copyConfirmed && SP.TeacherLms) {
                SP.TeacherLms.modal('Замінити ' + (target === 'odd' ? 'чисельник' : 'знаменник') + '?', [h('p', { text: 'В іншому тижні вже є ' + tCount + ' пар. Вони будуть замінені парами цього тижня (' + activeSched.length + '). Дію можна скасувати.' })], [
                  { label: 'Скасувати' },
                  { label: 'Замінити', danger: true, onClick: () => { pState.copyConfirmed = true; global.setTimeout(() => { const b = doc.querySelector('.sched-toolbar .btn'); if (b) b.click(); pState.copyConfirmed = false; }, 0); } }
                ]);
                return;
              }
              const before = JSON.stringify(pStore.schedule);
              pStore.schedule = pStore.schedule.filter((x) => x.parity !== target).concat(activeSched.map((x) => Object.assign({}, x, { id: SP.newId('sch-'), parity: target })));
              savePower(); onRefresh();
              if (SP.TeacherLms && SP.TeacherLms.undoSnack) SP.TeacherLms.undoSnack('Тиждень скопійовано (' + activeSched.length + ' пар)', () => { pStore.schedule = JSON.parse(before); savePower('Копіювання скасовано'); onRefresh(); });
            } }),
            h('button', { type: 'button', class: 'btn btn-small btn-danger', text: '🗑 Очистити тиждень', disabled: !activeSched.length, onclick: () => {
              const before = JSON.stringify(pStore.schedule);
              pStore.schedule = pStore.schedule.filter((x) => x.parity !== pState.schedParity);
              savePower(); onRefresh();
              if (SP.TeacherLms && SP.TeacherLms.undoSnack) SP.TeacherLms.undoSnack('Тиждень очищено', () => { pStore.schedule = JSON.parse(before); savePower('Розклад відновлено ↩'); onRefresh(); });
            } })
          ])
        ]),
        (pState.schedView || 'grid') === 'grid' ? (function () {
          let dragId = null;
          const moveTo = (id, day, num) => {
            const it = pStore.schedule.find((x) => x.id === id);
            if (!it || (it.day === day && it.pairNum === num)) return;
            const other = pStore.schedule.find((x) => x.day === day && x.pairNum === num && x.parity === it.parity && x.id !== id);
            const before = JSON.stringify(pStore.schedule);
            const slot = (n) => (PAIRS.find((x) => x.n === n) || PAIRS[0]).t;
            if (other) { other.day = it.day; other.pairNum = it.pairNum; other.time = slot(it.pairNum); }
            it.day = day; it.pairNum = num; it.time = slot(num);
            savePower(); onRefresh();
            if (SP.TeacherLms && SP.TeacherLms.undoSnack) SP.TeacherLms.undoSnack(other ? 'Пари помінялися місцями' : 'Пару перенесено: ' + day + ', ' + num + ' пара', () => { pStore.schedule = JSON.parse(before); savePower('Перенесення скасовано'); onRefresh(); });
          };
          const quickAdd = (day, num) => {
            const fake = { id: SP.newId('sch-'), day: day, pairNum: num, time: (PAIRS.find((x) => x.n === num) || PAIRS[0]).t, parity: pState.schedParity, course: '', type: 'Лекція', group: 'К-41', room: 'Каб. № 55', isNew: true };
            if (!SP.TeacherLms) return;
            const c = h('input', { type: 'text', list: discList, placeholder: 'Дисципліна' });
            const ty = h('select', {}, Object.keys(TYPE_CLR).map((x) => h('option', { value: x, text: x })));
            const g = h('input', { type: 'text', value: 'К-41' });
            const r = h('input', { type: 'text', value: 'Каб. № 55' });
            const fld = (l, el) => h('label', { class: 'lms-field' }, [h('span', { text: l }), el]);
            SP.TeacherLms.modal('Нова пара • ' + day + ', ' + num + ' пара (' + fake.time + ')', [h('div', { class: 'lms-form-grid' }, [fld('Дисципліна', c), fld('Вид заняття', ty), fld('Група', g), fld('Аудиторія', r)])], [
              { label: 'Скасувати' },
              { label: 'Додати', primary: true, onClick: () => {
                if (!c.value.trim()) { toast('Вкажіть дисципліну', true); return false; }
                delete fake.isNew;
                pStore.schedule.push(Object.assign(fake, { course: c.value.trim(), type: ty.value, group: g.value.trim() || 'К-41', room: r.value.trim() || 'Каб. № 55' }));
                savePower('Пару додано 📅'); onRefresh(); return true;
              } }
            ]);
          };
          const head = [h('div', { class: 'wk-corner', text: '' })].concat(days.map((d) => h('div', { class: 'wk-day' + (d === todayName && pState.schedParity === curParity ? ' is-today' : '') }, [
            h('strong', { text: d }), h('small', { text: activeSched.filter((x) => x.day === d).length + ' пар' })
          ])));
          const cells = [];
          PAIRS.forEach((p) => {
            const pt = p.t.split(/[–-]/);
            const rowNow = pState.schedParity === curParity && nowMin >= tMin(pt[0]) && nowMin <= tMin(pt[1]);
            cells.push(h('div', { class: 'wk-time' + (rowNow ? ' is-now' : '') }, [h('b', { text: p.n + ' пара' }), h('small', { text: p.t })]));
            days.forEach((d) => {
              const it = activeSched.find((x) => x.day === d && x.pairNum === p.n);
              const cell = h('div', { class: 'wk-cell' + (d === todayName && pState.schedParity === curParity ? ' is-today' : '') + (rowNow && d === todayName ? ' is-now' : ''), 'data-day': d, 'data-num': String(p.n) });
              cell.addEventListener('dragover', (e) => { if (!dragId) return; e.preventDefault(); cell.classList.add('is-over'); });
              cell.addEventListener('dragleave', () => cell.classList.remove('is-over'));
              cell.addEventListener('drop', (e) => { e.preventDefault(); cell.classList.remove('is-over'); const id = dragId; dragId = null; if (id) moveTo(id, d, p.n); });
              if (it) {
                const card = h('div', {
                  class: 'wk-pair' + (isNowPair(it) ? ' is-now' : ''), draggable: 'true', tabindex: '0', role: 'button', style: '--c:' + (TYPE_CLR[it.type] || '#64748b'),
                  title: it.course + ' • ' + it.type + ' • ' + it.group + ' • ' + it.room + '\nКлік — редагувати, перетягування — перенести',
                  onclick: (e) => { if (e.target.closest('.wk-del')) return; openPairEditor(it); },
                  onkeydown: (e) => { if (e.key === 'Enter') openPairEditor(it); if (e.key === 'Delete') { const before = JSON.stringify(pStore.schedule); pStore.schedule = pStore.schedule.filter((x) => x.id !== it.id); savePower(); onRefresh(); if (SP.TeacherLms) SP.TeacherLms.undoSnack('Пару видалено', () => { pStore.schedule = JSON.parse(before); savePower(); onRefresh(); }); } }
                }, [
                  h('span', { class: 'wk-type', text: it.type + (isNowPair(it) ? ' • ЗАРАЗ' : '') }),
                  h('strong', { text: it.course }),
                  h('small', { text: it.group + ' • ' + it.room }),
                  h('button', { type: 'button', class: 'wk-del', title: 'Видалити пару (Delete)', text: '✕', onclick: () => {
                    const before = JSON.stringify(pStore.schedule);
                    pStore.schedule = pStore.schedule.filter((x) => x.id !== it.id); savePower(); onRefresh();
                    if (SP.TeacherLms && SP.TeacherLms.undoSnack) SP.TeacherLms.undoSnack('Пару видалено: ' + it.course, () => { pStore.schedule = JSON.parse(before); savePower('Пару відновлено ↩'); onRefresh(); });
                  } })
                ]);
                card.addEventListener('dragstart', (e) => { dragId = it.id; card.classList.add('is-drag'); try { e.dataTransfer.setData('text/plain', it.id); e.dataTransfer.effectAllowed = 'move'; } catch (er) {} });
                card.addEventListener('dragend', () => { card.classList.remove('is-drag'); dragId = null; });
                cell.appendChild(card);
              } else {
                cell.appendChild(h('button', { type: 'button', class: 'wk-add', title: 'Додати пару: ' + d + ', ' + p.n + ' пара', text: '+', onclick: () => quickAdd(d, p.n) }));
              }
              cells.push(cell);
            });
          });
          return h('div', { class: 'wk-grid-wrap' }, [h('div', { class: 'wk-grid' }, head.concat(cells))]);
        })() :
        h('div', { class: 'schedule-days-grid' }, days.map((dayName) => {
          const dayItems = activeSched.filter((x) => x.day === dayName).sort((a, b) => a.pairNum - b.pairNum);
          return h('div', { class: 'schedule-day-col' + (dayName === todayName && pState.schedParity === curParity ? ' is-today' : '') }, [
            h('div', { class: 'schedule-day-head', text: (dayName === todayName && pState.schedParity === curParity ? '🟢 Сьогодні • ' : '📌 ') + dayName + ' (' + dayItems.length + ')' }),
            dayItems.length === 0
              ? h('p', { style: 'margin:8px 0; font-size:0.8rem; color:var(--muted);', text: 'Методичний день / вікно' })
              : h('div', { style: 'display:flex; flex-direction:column; gap:8px;' }, dayItems.map((it) =>
                  h('div', { class: 'schedule-pair-card is-clickable' + (isNowPair(it) ? ' is-now' : ''), style: '--c:' + (TYPE_CLR[it.type] || '#64748b'), title: 'Клацніть, щоб редагувати', tabindex: '0', role: 'button',
                    onclick: (e) => { if (e.target.closest('.smart-drawer-del')) return; openPairEditor(it); },
                    onkeydown: (e) => { if (e.key === 'Enter') openPairEditor(it); } }, [
                    h('div', { style: 'display:flex; justify-content:space-between; align-items:center;' }, [
                      badge('badge-IN_PROGRESS', it.pairNum + ' пара • ' + it.time + (isNowPair(it) ? ' • ЗАРАЗ' : '')),
                      h('button', {
                        type: 'button', class: 'smart-drawer-del', text: '✕', title: 'Видалити пару',
                        onclick: () => { pStore.schedule = pStore.schedule.filter((x) => x.id !== it.id); savePower('Пару видалено'); onRefresh(); }
                      })
                    ]),
                    h('strong', { style: 'display:block; font-size:0.88rem; margin:4px 0 2px;', text: it.course }),
                    h('span', { style: 'font-size:0.76rem; color:var(--muted); font-weight:700;', text: it.type + ' • Група ' + it.group + ' • ' + it.room })
                  ])
                ))
          ]);
        }))
      ]);
    }

    // 2. Книга Протоколів Засідань Циклової Комісії
    else if (pState.govSubTab === 'commission') {
      const prNum = h('input', { type: 'text', value: 'Протокол № ' + (pStore.commissionProtocols.length + 4) });
      const prAgenda = h('input', { type: 'text', placeholder: 'Порядок денний засідання ЦК...' });
      const prDec = h('input', { type: 'text', placeholder: 'Ухвалене рішення комісії...' });

      contentBox = h('section', { class: 'panel', style: 'margin:0;' }, [
        h('h3', { style: 'margin:0 0 10px;', text: '🏛️ Електронна книга протоколів та рішень Голови ЦК «Комп’ютерні науки» (F3)' }),
        h('div', { style: 'display:grid; grid-template-columns:160px 1.4fr 1.4fr auto; gap:8px; margin-bottom:14px;' }, [
          prNum, prAgenda, prDec,
          h('button', {
            type: 'button', class: 'btn btn-small btn-primary', text: '➕ Внести протокол',
            onclick: () => {
              if (!prAgenda.value.trim()) { toast('Вкажіть порядок денний протоколу ЦК', true); return; }
              pStore.commissionProtocols.unshift({
                id: SP.newId('pr-'),
                num: prNum.value.trim() || 'Протокол ЦК',
                date: SP.todayISO(),
                agenda: prAgenda.value.trim(),
                decision: prDec.value.trim() || 'Прийнято одноголосно.',
                done: false
              });
              savePower('Протокол засідання ЦК зареєстровано! 🏛️');
              onRefresh();
            }
          })
        ]),
        h('div', { style: 'display:flex; flex-direction:column; gap:10px;' }, pStore.commissionProtocols.map((pr) =>
          h('div', { class: 'meet-item-card', style: 'border-left:4px solid ' + (pr.done ? 'var(--ok)' : 'var(--primary)') + ';' }, [
            h('div', { style: 'flex:1;' }, [
              h('div', { style: 'display:flex; gap:8px; align-items:center; margin-bottom:4px;' }, [
                badge(pr.done ? 'badge-DONE' : 'badge-IN_PROGRESS', pr.num + ' від ' + SP.Validator.formatDate(pr.date)),
                pr.done ? badge('badge-DONE', '✅ Рішення виконано') : badge('badge-PLANNED', '⏳ Контроль виконання')
              ]),
              h('strong', { style: 'display:block; font-size:0.93rem;', text: 'Порядок денний: ' + pr.agenda }),
              h('span', { style: 'font-size:0.83rem; color:var(--text-secondary);', text: 'Ухвалили: ' + pr.decision })
            ]),
            h('div', { style: 'display:flex; gap:6px;' }, [
              h('button', {
                type: 'button', class: 'btn btn-small', text: pr.done ? '↩️ В роботу' : '✅ Виконано',
                onclick: () => { pr.done = !pr.done; savePower(); onRefresh(); }
              }),
              h('button', {
                type: 'button', class: 'table-icon-action danger', text: '🗑️',
                onclick: () => { pStore.commissionProtocols = pStore.commissionProtocols.filter((x) => x.id !== pr.id); savePower(); onRefresh(); }
              })
            ])
          ])
        ))
      ]);
    }

    // 3. Паспорт Завідувача Кабінету № 55
    else if (pState.govSubTab === 'cabinet55') {
      const invName = h('input', { type: 'text', placeholder: 'Найменування обладнання / ПЗ кабінету № 55...' });
      const invQty = h('input', { type: 'text', value: '1 од.', style: 'max-width:100px;' });
      const invNote = h('input', { type: 'text', placeholder: 'Примітка / конфігурація...' });

      contentBox = h('section', { class: 'smart-table-shell', style: 'margin:0;' }, [
        h('div', { class: 'smart-table-toolbar' }, [
          h('div', { class: 'smart-toolbar-left' }, [
            h('span', { class: 'smart-table-badge', text: '🔑 Завідувач кабінету № 55' }),
            h('strong', { style: 'font-size:0.94rem;', text: 'Матеріально-технічний паспорт, мережеві стенди та БЖД кабінету № 55' })
          ]),
          badge('badge-DONE', 'Готовність лабораторії: 100%')
        ]),
        h('div', { class: 'smart-quick-add-bar', style: 'grid-template-columns: 1.6fr 100px 1.4fr auto;' }, [
          invName, invQty, invNote,
          h('button', {
            type: 'button', class: 'btn btn-small btn-primary', text: '➕ Додати в паспорт',
            onclick: () => {
              if (!invName.value.trim()) return;
              pStore.cabinet55Inventory.push({
                id: SP.newId('inv-'),
                item: invName.value.trim(),
                qty: invQty.value.trim() || '1 од.',
                status: 'Справний',
                note: invNote.value.trim()
              });
              savePower('Обладнання додано до паспорта кабінету № 55!');
              onRefresh();
            }
          })
        ]),
        h('div', { class: 'smart-table-scroll' }, [
          h('table', { class: 'smart-table is-zebra' }, [
            h('thead', {}, [
              h('tr', {}, [
                h('th', { text: 'Обладнання / Програмний комплекс' }),
                h('th', { text: 'Кількість' }),
                h('th', { text: 'Стан' }),
                h('th', { text: 'Примітка та інструктаж БЖД' }),
                h('th', { text: 'Дія' })
              ])
            ]),
            h('tbody', {}, pStore.cabinet55Inventory.map((inv) =>
              h('tr', { class: 'smart-row' }, [
                h('td', { 'data-label': 'Обладнання' }, [h('strong', { text: inv.item })]),
                h('td', { 'data-label': 'Кількість', text: inv.qty }),
                h('td', { 'data-label': 'Стан' }, [badge('badge-DONE', inv.status)]),
                h('td', { 'data-label': 'Примітка', style: 'font-size:0.83rem; color:var(--text-secondary);', text: inv.note }),
                h('td', { 'data-label': 'Дія' }, [
                  h('button', {
                    type: 'button', class: 'table-icon-action danger', text: '🗑️',
                    onclick: () => { pStore.cabinet55Inventory = pStore.cabinet55Inventory.filter((x) => x.id !== inv.id); savePower(); onRefresh(); }
                  })
                ])
              ])
            ))
          ])
        ])
      ]);
    }

    // 4. Щоденник Куратора Групи
    else {
      const curCat = h('select', {}, ['Виховна година', 'Індивідуальна бесіда', 'Збори групи / Старостат', 'Робота з батьками'].map((c) => h('option', { value: c, text: c })));
      const curTitle = h('input', { type: 'text', placeholder: 'Тема виховної години або кураторського заходу...' });
      const curNotes = h('input', { type: 'text', placeholder: 'Підсумок / рішення...' });

      contentBox = h('section', { class: 'panel', style: 'margin:0;' }, [
        h('h3', { style: 'margin:0 0 10px;', text: '👥 Електронний щоденник куратора навчальної групи' }),
        h('div', { style: 'display:grid; grid-template-columns:190px 1.4fr 1.2fr auto; gap:8px; margin-bottom:14px;' }, [
          curCat, curTitle, curNotes,
          h('button', {
            type: 'button', class: 'btn btn-small btn-primary', text: '➕ Додати запис куратора',
            onclick: () => {
              if (!curTitle.value.trim()) return;
              pStore.curatorJournal.unshift({
                id: SP.newId('cur-'),
                date: SP.todayISO(),
                category: curCat.value,
                title: curTitle.value.trim(),
                notes: curNotes.value.trim()
              });
              savePower('Запис внесено до журналу куратора групи! 👥');
              onRefresh();
            }
          })
        ]),
        h('div', { style: 'display:flex; flex-direction:column; gap:10px;' }, pStore.curatorJournal.map((cj) =>
          h('div', { class: 'meet-item-card' }, [
            h('div', { style: 'flex:1;' }, [
              h('div', { style: 'display:flex; gap:8px; margin-bottom:4px;' }, [
                badge('badge-IN_PROGRESS', cj.category),
                h('span', { style: 'font-size:0.78rem; color:var(--muted); font-weight:700;', text: '📅 ' + SP.Validator.formatDate(cj.date) })
              ]),
              h('strong', { style: 'display:block; font-size:0.93rem;', text: cj.title }),
              cj.notes ? h('span', { style: 'font-size:0.83rem; color:var(--text-secondary);', text: cj.notes }) : null
            ]),
            h('button', {
              type: 'button', class: 'table-icon-action danger', text: '🗑️',
              onclick: () => { pStore.curatorJournal = pStore.curatorJournal.filter((x) => x.id !== cj.id); savePower(); onRefresh(); }
            })
          ])
        ))
      ]);
    }

    return h('div', {}, [navBar, contentBox]);
  }

  SP.TeacherPowerTools = {
    getPowerStore: getPowerStore,
    buildClassroomLiveTab: buildClassroomLiveTab,
    buildExamsProjectsCertsTab: buildExamsProjectsCertsTab,
    buildScheduleCommissionCabinetTab: buildScheduleCommissionCabinetTab
  };
})(window);
