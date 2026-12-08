/**
 * modules/teacherCabinet.js — [UI Subsystem] Флагманський Цифровий Кабінет Викладача (#/teacher).
 * Викладач: Солонинко Наталія Миколаївна — спеціаліст вищої категорії, голова циклової комісії спеціальності «Комп’ютерні науки» (F3), завідувач кабінету № 55, куратор групи.
 * Дисципліни: «Комп’ютерні мережі», «Операційні системи», «Інформатика», «Технологія створення програмних продуктів», «Методи і засоби комп’ютерних інформаційних технологій».
 * Версія v7.4.2 (build 754) RS8 — Автор платформи: Максим Ковалишин (студент групи К-41, CEO @MaxNT_Official).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;

  const DISCIPLINES = Object.freeze([
    { id: 'cn', code: 'КМ', icon: '🌐', title: 'Комп’ютерні мережі', plannedHours: 90, lectureHours: 36, labHours: 36, selfHours: 18 },
    { id: 'os', code: 'ОС', icon: '🖥️', title: 'Операційні системи', plannedHours: 90, lectureHours: 34, labHours: 38, selfHours: 18 },
    { id: 'inf', code: 'ІНФ', icon: '💻', title: 'Інформатика', plannedHours: 72, lectureHours: 28, labHours: 30, selfHours: 14 },
    { id: 'tspp', code: 'ТСПП', icon: '🚀', title: 'Технологія створення програмних продуктів', plannedHours: 108, lectureHours: 40, labHours: 44, selfHours: 24 },
    { id: 'mzkit', code: 'МЗКІТ', icon: '📡', title: 'Методи і засоби комп’ютерних інформаційних технологій', plannedHours: 84, lectureHours: 32, labHours: 34, selfHours: 18 }
  ]);

  const BELL_SCHEDULE = Object.freeze([
    { num: 1, start: '08:30', end: '09:50', label: '1-ша академічна пара' },
    { num: 2, start: '10:05', end: '11:25', label: '2-га академічна пара' },
    { num: 3, start: '11:55', end: '13:15', label: '3-тя академічна пара' },
    { num: 4, start: '13:25', end: '14:45', label: '4-та академічна пара' },
    { num: 5, start: '14:55', end: '16:15', label: '5-та пара / Консультації (каб. № 55)' }
  ]);

  const OFFICIAL_BIO =
    'Спеціаліст вищої категорії, голова циклової комісії, завідувач кабінету № 55, куратор групи. ' +
    'Закінчила у 2003 році Дрогобицький державний педагогічний університет імені Івана Франка. ' +
    'Здобула кваліфікацію вчителя математики та інформатики за спеціальністю «Педагогіка і методика середньої освіти. Математика та інформатика». ' +
    'Працює в коледжі з 2009 року. Викладає дисципліни: «Комп’ютерні мережі», «Операційні системи», «Інформатика», «Технологія створення програмних продуктів», «Методи і засоби комп’ютерних інформаційних технологій».';

  const uiState = {
    subTab: 'dashboard', // 'dashboard' | 'gradebook' | 'assignments' | 'events' | 'chrono' | 'studio' | 'ecosystem' | 'settings'
    lastRenderedSubTab: 'dashboard',
    activeCourseId: 'cn',
    editingBio: false,
    groupFilter: 'all',
    studentQuery: '',
    gradeSortBy: 'name', // 'name' | 'finalDesc' | 'attDesc'
    assignCatFilter: 'all',
    editingMaterialId: null,
    editingEventId: null,
    editingPracticeId: null,
    gradeUndoSnapshot: null,
    introPlayedInSession: false,
    introTimers: [],
    clockIntervalId: null,
    lectureTimer: {
      totalSec: 45 * 60,
      remainSec: 45 * 60,
      running: false,
      label: '45 хв Тестування / Контрольна',
      intervalId: null
    },
    stopwatch: {
      elapsedDeci: 0, // десяті частки секунди (100 мс)
      running: false,
      laps: [],
      intervalId: null
    }
  };

  function seedDefaultTeacherData() {
    const today = SP.todayISO ? SP.todayISO() : '2026-11-28';
    const shift = SP.shiftIsoDate || ((d) => d);

    return {
      teacherProfile: {
        fullName: 'Солонинко Наталія Миколаївна',
        shortName: 'Наталія Солонинко',
        avatarUrl: 'img/avatars/teacher-solonynko.jpg',
        badgeRole: 'ГОЛОВА КОМІСІЇ',
        categoryRank: 'Спеціаліст вищої категорії',
        cabinetRoom: 'Кабінет № 55',
        curatorRole: 'Куратор групи',
        university: 'ДДПУ ім. Івана Франка (2003 р.)',
        experienceSince: 'Працює в коледжі з 2009 року',
        position: 'Голова циклової комісії спеціальності «Комп’ютерні науки» (F3)',
        biography: OFFICIAL_BIO,
        email: 'solonynkonm_v@sclnau.com.ua',
        statusText: '🟢 Кабінет № 55 активний • Семестр 2026'
      },
      coursesProgress: {
        cn: {
          readHours: 68,
          plannedHours: 90,
          sequence: [
            { id: 'sq-cn-1', title: 'Модуль 1. Еталонна модель ISO/OSI та архітектура стека TCP/IP', hours: 16, status: 'DONE' },
            { id: 'sq-cn-2', title: 'Модуль 2. Фізичний і канальний рівні. Комутація Ethernet та VLAN (802.1Q)', hours: 18, status: 'DONE' },
            { id: 'sq-cn-3', title: 'Модуль 3. Адресація IPv4/IPv6, підмережі CIDR та протоколи маршрутизації OSPF', hours: 20, status: 'DONE' },
            { id: 'sq-cn-4', title: 'Модуль 4. Транспортний рівень (TCP/UDP), DNS, DHCP та мережева безпека', hours: 20, status: 'CURRENT' },
            { id: 'sq-cn-5', title: 'Модуль 5. Проєктування корпоративної мережі та підсумкове тестування', hours: 16, status: 'PLANNED' }
          ]
        },
        os: {
          readHours: 62,
          plannedHours: 90,
          sequence: [
            { id: 'sq-os-1', title: 'Модуль 1. Архітектура ядер ОС та системні виклики', hours: 16, status: 'DONE' },
            { id: 'sq-os-2', title: 'Модуль 2. Керування процесами, потоками та алгоритми планування CPU', hours: 20, status: 'DONE' },
            { id: 'sq-os-3', title: 'Модуль 3. Синхронізація процесів, семафори, м’ютекси та взаємоблокування', hours: 18, status: 'CURRENT' },
            { id: 'sq-os-4', title: 'Модуль 4. Віртуальна пам’ять та файлові системи Linux / NTFS', hours: 20, status: 'PLANNED' },
            { id: 'sq-os-5', title: 'Модуль 5. Адміністрування, контейнеризація та захист ОС', hours: 16, status: 'PLANNED' }
          ]
        },
        inf: {
          readHours: 54,
          plannedHours: 72,
          sequence: [
            { id: 'sq-in-1', title: 'Модуль 1. Теорія інформації, кодування даних та системи числення', hours: 14, status: 'DONE' },
            { id: 'sq-in-2', title: 'Модуль 2. Логічні основи ЕОМ, булева алгебра та архітектура ПК', hours: 16, status: 'DONE' },
            { id: 'sq-in-3', title: 'Модуль 3. Алгоритмізація, електронні таблиці та обробка даних', hours: 20, status: 'CURRENT' },
            { id: 'sq-in-4', title: 'Модуль 4. Хмарні технології, кібергігієна та основи ШІ', hours: 22, status: 'PLANNED' }
          ]
        },
        tspp: {
          readHours: 80,
          plannedHours: 108,
          sequence: [
            { id: 'sq-ts-1', title: 'Модуль 1. Життєвий цикл ПЗ (SDLC): методології Agile, Scrum, Kanban', hours: 20, status: 'DONE' },
            { id: 'sq-ts-2', title: 'Модуль 2. Інженерія вимог (SRS) та UML-моделювання архітектури', hours: 22, status: 'DONE' },
            { id: 'sq-ts-3', title: 'Модуль 3. Контроль версій Git, патерни GoF та чиста архітектура', hours: 24, status: 'DONE' },
            { id: 'sq-ts-4', title: 'Модуль 4. Автоматизоване тестування (Unit/QA), CI/CD та оптимізація ПЗ', hours: 22, status: 'CURRENT' },
            { id: 'sq-ts-5', title: 'Модуль 5. Публічний захист командних програмних продуктів', hours: 20, status: 'PLANNED' }
          ]
        },
        mzkit: {
          readHours: 58,
          plannedHours: 84,
          sequence: [
            { id: 'sq-mz-1', title: 'Модуль 1. Сучасні методи інформаційних технологій та цифрові комунікації', hours: 20, status: 'DONE' },
            { id: 'sq-mz-2', title: 'Модуль 2. Інструментальні засоби аналізу даних та автоматизації офісу', hours: 22, status: 'DONE' },
            { id: 'sq-mz-3', title: 'Модуль 3. Хмарні платформи, інтелектуальні системи та прикладне моделювання', hours: 22, status: 'CURRENT' },
            { id: 'sq-mz-4', title: 'Модуль 4. Комплексний індивідуальний проєкт з інформаційних технологій', hours: 20, status: 'PLANNED' }
          ]
        }
      },
      students: [
        {
          id: 'st-1', name: 'Ковалишин Максим', group: 'К-41', email: 'maxkovalyshyn2017@gmail.com', attendance: 99,
          grades: {
            cn: { m1: 99, lab: 99, m2: 98, final: 99, note: 'Власник проєкту StudyPlanner, бездоганні знання' },
            os: { m1: 97, lab: 98, m2: 98, final: 98, note: 'Відмінна системна розробка' },
            inf: { m1: 99, lab: 100, m2: 99, final: 99, note: 'Переможець фахових конкурсів' },
            tspp: { m1: 100, lab: 100, m2: 99, final: 100, note: 'Архітектор Full-Stack Web + Python' },
            mzkit: { m1: 98, lab: 99, m2: 98, final: 98, note: 'Інноваційні ІТ-рішення' }
          }
        },
        {
          id: 'st-2', name: 'Коваленко Софія', group: 'К-41', email: 'sofiia.kovalenko@edu.ua', attendance: 96,
          grades: {
            cn: { m1: 92, lab: 94, m2: 93, final: 93, note: 'Глибоке розуміння маршрутизації' },
            os: { m1: 91, lab: 92, m2: 90, final: 91, note: 'Усі практикуми здано вчасно' },
            inf: { m1: 94, lab: 95, m2: 94, final: 94, note: 'Відмінна аналітика' },
            tspp: { m1: 93, lab: 95, m2: 94, final: 94, note: 'Якісні UML-діаграми' },
            mzkit: { m1: 92, lab: 93, m2: 92, final: 92, note: 'Активна робота на парах' }
          }
        },
        {
          id: 'st-3', name: 'Бондаренко Артем', group: 'КН-31', email: 'artem.bondarenko@edu.ua', attendance: 89,
          grades: {
            cn: { m1: 84, lab: 86, m2: 83, final: 85, note: 'Добре володіє конфігурацією VLAN' },
            os: { m1: 82, lab: 85, m2: 82, final: 83, note: 'Стабільний результат' },
            inf: { m1: 88, lab: 87, m2: 86, final: 87, note: 'Добра алгоритмічна база' },
            tspp: { m1: 85, lab: 88, m2: 84, final: 86, note: 'Командний розробник' },
            mzkit: { m1: 84, lab: 85, m2: 84, final: 84, note: 'Вчасна звітність' }
          }
        },
        {
          id: 'st-4', name: 'Мельник Вікторія', group: 'КН-31', email: 'viktoriia.melnyk@edu.ua', attendance: 94,
          grades: {
            cn: { m1: 90, lab: 91, m2: 90, final: 90, note: 'Чіткі розрахунки підмереж' },
            os: { m1: 89, lab: 91, m2: 90, final: 90, note: 'Відмінний захист робіт' },
            inf: { m1: 92, lab: 93, m2: 91, final: 92, note: 'Старанна робота' },
            tspp: { m1: 91, lab: 92, m2: 90, final: 91, note: 'Тімлід підгрупи' },
            mzkit: { m1: 90, lab: 91, m2: 90, final: 90, note: 'Високий рівень' }
          }
        },
        {
          id: 'st-5', name: 'Шевченко Дмитро', group: 'КН-31', email: 'dmytro.shevchenko@edu.ua', attendance: 82,
          grades: {
            cn: { m1: 76, lab: 78, m2: 75, final: 77, note: 'Рекомендовано повторити OSPF' },
            os: { m1: 74, lab: 76, m2: 75, final: 75, note: 'Задовільно-добре' },
            inf: { m1: 80, lab: 82, m2: 79, final: 80, note: 'Позитивна динаміка' },
            tspp: { m1: 78, lab: 80, m2: 77, final: 79, note: 'Допрацювати модульні тести' },
            mzkit: { m1: 76, lab: 78, m2: 77, final: 77, note: 'Здано практикум' }
          }
        },
        {
          id: 'st-6', name: 'Ткаченко Ірина', group: 'КН-21', email: 'iryna.tkachenko@edu.ua', attendance: 92,
          grades: {
            cn: { m1: 87, lab: 89, m2: 88, final: 88, note: 'Акуратні протоколи досліджень' },
            os: { m1: 86, lab: 88, m2: 85, final: 87, note: 'Впевнена робота в терміналі Linux' },
            inf: { m1: 91, lab: 90, m2: 90, final: 90, note: 'Відмінно' },
            tspp: { m1: 88, lab: 90, m2: 89, final: 89, note: 'Якісний UI та тестування' },
            mzkit: { m1: 89, lab: 90, m2: 88, final: 89, note: 'Добре оформлені звіти' }
          }
        },
        {
          id: 'st-7', name: 'Кравчук Олександр', group: 'КН-21', email: 'oleksandr.kravchuk@edu.ua', attendance: 74,
          grades: {
            cn: { m1: 65, lab: 68, m2: 66, final: 67, note: 'Потрібно доздати лаб. № 4' },
            os: { m1: 62, lab: 66, m2: 64, final: 64, note: 'Призначено консультацію в каб. № 55' },
            inf: { m1: 71, lab: 74, m2: 70, final: 72, note: 'Середній рівень' },
            tspp: { m1: 68, lab: 72, m2: 68, final: 70, note: 'Оновити репозиторій проєкту' },
            mzkit: { m1: 69, lab: 70, m2: 68, final: 69, note: 'Очікується звіт' }
          }
        }
      ],
      materials: [
        {
          id: 'mat-1',
          topic: 'Модуль 3. Мережевий рівень та маршрутизація',
          title: 'Підсумкове онлайн-тестування: Адресація IPv4/IPv6 та розрахунок масок CIDR',
          courseId: 'cn',
          type: 'Тестування',
          durationMin: 25,
          reportReq: 'Автоматичний протокол балів + скріншот розрахунку підмережі',
          group: 'К-41, КН-31',
          dueDate: shift(today, 2),
          dueTime: '11:25',
          pinned: true,
          fileName: 'Test_IPv4_CIDR_Variants.pdf',
          fileSize: '640 КБ',
          fileDataUrl: '',
          externalUrl: 'https://docs.google.com/forms/create',
          description: 'Тестування складається з 20 питань (теоретичний блок ISO/OSI та практичний розрахунок діапазону хостів підмережі).'
        },
        {
          id: 'mat-2',
          topic: 'Модуль 3. Керування процесами та синхронізація',
          title: 'Контрольна робота № 2: Планування процесів CPU, семафори та м’ютекси',
          courseId: 'os',
          type: 'Контрольна робота',
          durationMin: 45,
          reportReq: 'Письмовий розв’язок задач + програмний код синхронізації потоків',
          group: 'КН-31',
          dueDate: shift(today, 4),
          dueTime: '13:15',
          pinned: true,
          fileName: 'KR2_Operating_Systems_Tasks.pdf',
          fileSize: '820 КБ',
          fileDataUrl: '',
          externalUrl: 'https://classroom.google.com/',
          description: 'Обчислення середнього часу очікування для алгоритмів FCFS, SJF, Round Robin та аналіз умов взаємоблокування.'
        },
        {
          id: 'mat-3',
          topic: 'Модуль 4. Якість програмного забезпечення (QA)',
          title: 'Лабораторне завдання + Звітність: Модульне тестування та CI/CD конвеєр',
          courseId: 'tspp',
          type: 'Завдання зі звітністю',
          durationMin: 80,
          reportReq: 'Звіт у форматі PDF (мета, хід роботи, діаграма, висновки) + посилання на Git',
          group: 'К-41, КН-31',
          dueDate: shift(today, 6),
          dueTime: '18:00',
          pinned: false,
          fileName: 'Methodical_Guide_TSPP_Lab6.pdf',
          fileSize: '1.2 МБ',
          fileDataUrl: '',
          externalUrl: 'https://classroom.google.com/',
          description: 'Розробити набір автоматизованих Unit-тестів для власного проєкту та оформити звіт за вимогами циклової комісії.'
        }
      ],
      eventsAndOlympiads: [
        {
          id: 'evn-1',
          category: 'Всеукраїнська олімпіада',
          title: 'І етап Всеукраїнської олімпіади з інформатики та комп’ютерних технологій',
          date: shift(today, 5),
          time: '10:00',
          location: 'Кабінет № 55 / Онлайн-платформа',
          participants: 'Ковалишин Максим (К-41), Коваленко Софія (К-41), Мельник Вікторія (КН-31)',
          link: 'https://meet.google.com/new',
          pinned: true,
          description: 'Відбірковий тур серед студентів спеціальності «Комп’ютерні науки» (алгоритмічні задачі, бази даних та мережеві технології).'
        },
        {
          id: 'evn-2',
          category: 'Науково-практична конференція',
          title: 'Студентська наукова конференція «Сучасні ІТ, ШІ та інженерія програмних систем 2026»',
          date: shift(today, 10),
          time: '13:30',
          location: 'Конференц-зала / Google Meet',
          participants: 'Студенти ІІ–IV курсів (К-41, КН-31, КН-21) та викладачі ЦК',
          link: 'https://meet.google.com/new',
          pinned: true,
          description: 'Запрошуємо студентів презентувати власні програмні розробки, дослідження та стартап-проєкти (тези доповідей до 3 сторінок).'
        }
      ],
      practiceReports: [
        {
          id: 'prc-1',
          studentName: 'Ковалишин Максим',
          group: 'К-41',
          practiceType: 'Технологічна / Виробнича ІТ-практика',
          baseCompany: 'Проєкт StudyPlanner R&D Lab',
          submittedDate: today,
          score: 100,
          status: 'Прийнято (Відмінно)',
          fileName: 'Zvit_Praktyka_Kovalyshyn_K41.pdf',
          fileDataUrl: '',
          comment: 'Повний комплект щоденника та звіту, розроблено промислову платформу StudyPlanner.'
        },
        {
          id: 'prc-2',
          studentName: 'Коваленко Софія',
          group: 'К-41',
          practiceType: 'Технологічна практика',
          baseCompany: 'ІТ-відділ коледжу (Каб. № 55)',
          submittedDate: today,
          score: 95,
          status: 'Прийнято (Відмінно)',
          fileName: 'Zvit_Praktyka_Kovalenko.pdf',
          fileDataUrl: '',
          comment: 'Звіт оформлено згідно з ДСТУ, налаштовано локальну мережу.'
        },
        {
          id: 'prc-3',
          studentName: 'Бондаренко Артем',
          group: 'КН-31',
          practiceType: 'Навчальна практика з ОС та мереж',
          baseCompany: 'Навчальна лабораторія № 55',
          submittedDate: today,
          score: 86,
          status: 'На перевірці',
          fileName: 'Shchodennyk_Bondarenko.pdf',
          fileDataUrl: '',
          comment: 'Перевіряється розділ індивідуального завдання.'
        }
      ],
      messageTemplates: [
        {
          id: 'tpl-1',
          title: '🧪 Призначено тестування',
          subject: 'Онлайн-тестування зі спеціальності «Комп’ютерні науки» (F3)',
          body: 'Шановні студенти!\nПовідомляю, що у системі StudyPlanner та Google Classroom опубліковано посилання на контрольний тест. Прошу своєчасно приєднатися та дотримуватися регламенту часу.\n\nЗ повагою,\nСолонинко Наталія Миколаївна, голова ЦК (каб. № 55).'
        },
        {
          id: 'tpl-2',
          title: '🏆 Запрошення на олімпіаду / конференцію',
          subject: 'Запрошення до участі в олімпіаді та науковій конференції ІТ',
          body: 'Вітаю!\nЗапрошую вас узяти участь у фаховій олімпіаді та науково-практичній конференції нашої циклової комісії. Консультація та підготовка учасників відбудеться у кабінеті № 55.\n\nЗ повагою,\nСолонинко Наталія Миколаївна.'
        },
        {
          id: 'tpl-3',
          title: '📑 Здача звітності з практики',
          subject: 'Терміни подання щоденників та звітів із практики',
          body: 'Шановні студенти!\nНагадую про необхідність завантажити підписаний щоденник практики, характеристику та підсумковий звіт для перевірки й допуску до захисту.\n\nЗ повагою, голова ЦК Солонинко Н. М.'
        }
      ],
      sentMessages: []
    };
  }

  /* Група К-41: повний склад (разом з Ковалишиним Максимом і Коваленко Софією) */
  const K41_EXTRA = [
    ['st-k41-3', 'Гнатюк Анна', 'anna.hnatiuk@edu.ua', 97, [95, 96, 94], [93, 95, 94], [96, 97, 95], [94, 96, 95], [95, 95, 94], 'Відмінно, активна на семінарах'],
    ['st-k41-4', 'Петренко Богдан', 'bohdan.petrenko@edu.ua', 93, [86, 88, 85], [84, 87, 85], [88, 89, 87], [87, 90, 86], [85, 87, 86], 'Стабільно добре'],
    ['st-k41-5', 'Савчук Олена', 'olena.savchuk@edu.ua', 95, [90, 92, 91], [89, 91, 90], [92, 93, 92], [91, 93, 90], [90, 92, 91], 'Акуратні звіти'],
    ['st-k41-6', 'Литвин Назар', 'nazar.lytvyn@edu.ua', 86, [78, 80, 77], [76, 79, 77], [81, 83, 80], [80, 82, 79], [78, 80, 78], 'Варто доздати лаб. № 5'],
    ['st-k41-7', 'Романюк Дарина', 'daryna.romaniuk@edu.ua', 98, [96, 97, 96], [94, 96, 95], [97, 98, 97], [96, 98, 97], [95, 97, 96], 'Призерка олімпіади з програмування'],
    ['st-k41-8', 'Олійник Владислав', 'vladyslav.oliinyk@edu.ua', 79, [70, 73, 69], [68, 72, 70], [74, 76, 72], [72, 75, 71], [70, 72, 70], 'Рекомендовано консультацію в каб. № 55']
  ];
  function buildK41Extra() {
    const ids = ['cn', 'os', 'inf', 'tspp', 'mzkit'];
    return K41_EXTRA.map((r) => {
      const grades = {};
      ids.forEach((id, i) => {
        const t = r[4 + i];
        grades[id] = { m1: t[0], lab: t[1], m2: t[2], final: Math.round(t[0] * 0.3 + t[1] * 0.4 + t[2] * 0.3), note: i === 0 ? r[9] : '' };
      });
      return { id: r[0], name: r[1], group: 'К-41', email: r[2], attendance: r[3], grades: grades };
    });
  }

  function getTeacherStore(storage) {
    let saved = storage ? storage.getTeacherData() : null;
    const def = seedDefaultTeacherData();
    def.students.splice(2, 0, ...buildK41Extra());
    def.k41Roster = true;
    if (!saved || !saved.teacherProfile || !Array.isArray(saved.students)) {
      saved = def;
      if (storage) storage.setTeacherData(saved);
      return saved;
    }
    // Плавна міграція до v7.4.2 (build 754) зі збереженням даних користувача
    saved.teacherProfile = Object.assign({}, def.teacherProfile, saved.teacherProfile || {});
    if (!saved.teacherProfile.avatarUrl) saved.teacherProfile.avatarUrl = 'img/avatars/teacher-solonynko.jpg';
    if (!saved.teacherProfile.biography) saved.teacherProfile.biography = OFFICIAL_BIO;
    if (saved.teacherProfile.fullName === 'Наталія Солонинко') {
      saved.teacherProfile.fullName = 'Солонинко Наталія Миколаївна';
    }
    if (!saved.teacherProfile.email || saved.teacherProfile.email === 'nataliia.solonynko@cs-f3.edu.ua') {
      saved.teacherProfile.email = 'solonynkonm_v@sclnau.com.ua';
    }
    // Міграція: повний склад групи К-41 (додається один раз, видалених вручну не повертає)
    if (!saved.k41Roster) {
      const have = new Set(saved.students.map((x) => x.id));
      const haveNames = new Set(saved.students.map((x) => x.name));
      const add = buildK41Extra().filter((x) => !have.has(x.id) && !haveNames.has(x.name));
      const anchorIdx = saved.students.findIndex((x) => x.group === 'К-41');
      let at = anchorIdx === -1 ? 0 : anchorIdx;
      while (at < saved.students.length && saved.students[at].group === 'К-41') at++;
      saved.students.splice(at, 0, ...add);
      saved.k41Roster = true;
      if (storage) storage.setTeacherData(saved);
    }
    if (!saved.coursesProgress) saved.coursesProgress = def.coursesProgress;
    DISCIPLINES.forEach((d) => {
      if (!saved.coursesProgress[d.id]) {
        saved.coursesProgress[d.id] = JSON.parse(JSON.stringify(def.coursesProgress[d.id]));
      }
      saved.students.forEach((st) => {
        if (!st.grades) st.grades = {};
        if (!st.grades[d.id]) {
          st.grades[d.id] = { m1: 85, lab: 86, m2: 85, final: 85, note: '' };
        }
      });
    });
    if (!Array.isArray(saved.materials)) saved.materials = def.materials;
    if (!Array.isArray(saved.eventsAndOlympiads)) saved.eventsAndOlympiads = def.eventsAndOlympiads;
    if (!Array.isArray(saved.practiceReports)) saved.practiceReports = def.practiceReports;
    if (!Array.isArray(saved.messageTemplates)) saved.messageTemplates = def.messageTemplates;
    if (!Array.isArray(saved.sentMessages)) saved.sentMessages = [];
    return saved;
  }

  function scoreToEctsInfo(score) {
    if (score === null || score === undefined || score === '') return { letter: '—', nat: 'Немає оцінки', cls: 'badge-PLANNED' };
    const s = Math.max(0, Math.min(100, Number(score) || 0));
    if (s >= 90) return { letter: 'A', nat: 'Відмінно (5)', cls: 'badge-DONE' };
    if (s >= 82) return { letter: 'B', nat: 'Добре (4+)', cls: 'badge-IN_PROGRESS' };
    if (s >= 74) return { letter: 'C', nat: 'Добре (4)', cls: 'badge-IN_PROGRESS' };
    if (s >= 64) return { letter: 'D', nat: 'Задовільно (3+)', cls: 'badge-PLANNED' };
    if (s >= 60) return { letter: 'E', nat: 'Задовільно (3)', cls: 'badge-PLANNED' };
    return { letter: 'FX', nat: 'Незадовільно (2)', cls: 'badge-overdue' };
  }

  function computeCourseAnalytics(allStudents, courseId) {
    const students = allStudents.filter((st) => st.grades && st.grades[courseId] && st.grades[courseId].final !== null && st.grades[courseId].final !== undefined && st.grades[courseId].final !== '');
    const total = students.length || 1;
    let sum = 0, countA = 0, countBC = 0, countDE = 0, countFail = 0;
    const dist = { A: 0, B: 0, C: 0, D: 0, E: 0, FX: 0 };

    students.forEach((st) => {
      const g = (st.grades && st.grades[courseId]) ? Number(st.grades[courseId].final) || 0 : 0;
      sum += g;
      const info = scoreToEctsInfo(g);
      dist[info.letter] = (dist[info.letter] || 0) + 1;
      if (g >= 90) countA++;
      else if (g >= 74) countBC++;
      else if (g >= 60) countDE++;
      else countFail++;
    });

    const avg = Math.round((sum / total) * 10) / 10;
    const qualityPct = Math.round(((countA + countBC) / total) * 100);
    const absSuccessPct = Math.round(((total - countFail) / total) * 100);
    const souPct = Math.round(((countA * 100 + countBC * 64 + countDE * 36 + countFail * 14) / total));

    return { avg: avg, qualityPct: qualityPct, absSuccessPct: absSuccessPct, souPct: souPct, dist: dist, countAll: students.length };
  }

  /* ==========================================================================
     1. ЧИСТИЙ ТЕКСТОВИЙ OOBE ЕКРАН ПРИВІТАННЯ У СТИЛІ WINDOWS 11
     ========================================================================== */
  let teacherRerenderHook = null;
  function playTeacherDarkIntro(forceReplay, storageRef) {
    if (!forceReplay && uiState.introPlayedInSession) return;
    uiState.introPlayedInSession = true;

    const ownerCfg = (storageRef && storageRef.getOwnerData) ? storageRef.getOwnerData() : null;
    if (!forceReplay && ownerCfg && ownerCfg.permissions && ownerCfg.permissions.teacherOobeEnabled === false) {
      return;
    }

    if (SP.WelcomeSplash && SP.WelcomeSplash.playBlackOOBE) {
      SP.WelcomeSplash.playBlackOOBE({
        variant: 'teacher',
        storage: storageRef,
        setup: forceReplay ? 'force' : undefined,
        force: Boolean(forceReplay),
        speed: (ownerCfg && ownerCfg.systemConfig && ownerCfg.systemConfig.oobeSpeed) || 'smooth',
        ariaLabel: 'Налаштування Кабінету викладача StudyPlanner',
        onDone: (applied) => {
          if (applied && applied.start) uiState.subTab = applied.start;
          if (teacherRerenderHook) teacherRerenderHook();
        }
      });
    }
  }

  /* ==========================================================================
     2. 3 ФОРМАТИ ГОДИННИКА (ЦИФРОВИЙ, АНАЛОГОВИЙ SVG-ЦИФЕРБЛАТ, 00:00:00),
        ТАЙМЕР ТЕСТУВАННЯ (СТАРТ / ЗУПИНИТИ / ПРОДОВЖИТИ / ЗБИТИ / ЗАКРІПИТИ) ТА СЕКУНДОМІР
     ========================================================================== */
  function formatHms(totalSec) {
    const sec = Math.max(0, Math.floor(totalSec));
    const hh = Math.floor(sec / 3600);
    const mm = Math.floor((sec % 3600) / 60);
    const ss = sec % 60;
    return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
  }

  function formatStopwatch(deci) {
    const totalSec = Math.floor(deci / 10);
    const d = deci % 10;
    return formatHms(totalSec) + '.' + d;
  }

  function parseHmToSec(hmStr) {
    const parts = String(hmStr || '00:00').split(':');
    return (Number(parts[0]) || 0) * 3600 + (Number(parts[1]) || 0) * 60;
  }

  function getBellTelemetry(now) {
    const curSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    for (let i = 0; i < BELL_SCHEDULE.length; i++) {
      const b = BELL_SCHEDULE[i];
      const stSec = parseHmToSec(b.start);
      const enSec = parseHmToSec(b.end);
      if (curSec >= stSec && curSec <= enSec) {
        const pct = Math.max(0, Math.min(100, Math.round(((curSec - stSec) / Math.max(1, enSec - stSec)) * 100)));
        const remSec = Math.max(0, enSec - curSec);
        const remTxt = String(Math.floor(remSec / 60)).padStart(2, '0') + ':' + String(remSec % 60).padStart(2, '0');
        return {
          active: true,
          pct: pct,
          num: b.num,
          remSec: remSec,
          text: '🔔 Зараз ' + b.label + ' (' + b.start + '–' + b.end + ') • До дзвінка: ' + remTxt
        };
      }
      if (curSec < stSec) {
        const waitMin = Math.max(1, Math.ceil((stSec - curSec) / 60));
        return {
          active: false,
          pct: 0,
          text: (i === 0 ? '🌅 До початку 1-ї пари: ' : '☕ Перерва • До ' + b.num + '-ї пари: ') + waitMin + ' хв (' + b.start + ')'
        };
      }
    }
    return {
      active: false,
      pct: 100,
      text: '🕒 Позааудиторний час • Методична робота ЦК (каб. № 55)'
    };
  }

  function getCurrentBellStatus(now) {
    return getBellTelemetry(now).text;
  }

  /** Векторний аналоговий годинник зі стрілками (2-й формат годинника) */
  function buildAnalogClockSvg(dateObj, sizePx) {
    const svgEl = SP.DOM.svgEl;
    const s = sizePx || 136;
    const c = s / 2;
    const r = s * 0.44;
    const ticks = [];

    for (let i = 0; i < 12; i++) {
      const ang = (i * 30 - 90) * (Math.PI / 180);
      const rIn = i % 3 === 0 ? r * 0.78 : r * 0.86;
      ticks.push(svgEl('line', {
        x1: (c + Math.cos(ang) * rIn).toFixed(1),
        y1: (c + Math.sin(ang) * rIn).toFixed(1),
        x2: (c + Math.cos(ang) * (r * 0.95)).toFixed(1),
        y2: (c + Math.sin(ang) * (r * 0.95)).toFixed(1),
        stroke: i % 3 === 0 ? 'var(--primary)' : 'rgba(148,163,184,0.6)',
        'stroke-width': i % 3 === 0 ? '2.4' : '1.4',
        'stroke-linecap': 'round'
      }));
    }

    const sec = dateObj.getSeconds();
    const min = dateObj.getMinutes() + sec / 60;
    const hr = (dateObj.getHours() % 12) + min / 60;

    const hrDeg = hr * 30;
    const minDeg = min * 6;
    const secDeg = sec * 6;

    return svgEl('svg', {
      viewBox: '0 0 ' + s + ' ' + s,
      width: String(s),
      height: String(s),
      class: 'analog-clock-svg',
      role: 'img',
      'aria-label': 'Аналоговий годинник-циферблат'
    }, [
      svgEl('circle', { cx: String(c), cy: String(c), r: String(r), fill: 'var(--surface-card)', stroke: 'var(--primary)', 'stroke-width': '3' }),
      svgEl('g', {}, ticks),
      svgEl('line', {
        id: 'analog-hand-hour',
        x1: String(c), y1: String(c), x2: String(c), y2: String(c - r * 0.5),
        stroke: 'var(--text)', 'stroke-width': '3.6', 'stroke-linecap': 'round',
        transform: 'rotate(' + hrDeg.toFixed(1) + ' ' + c + ' ' + c + ')'
      }),
      svgEl('line', {
        id: 'analog-hand-min',
        x1: String(c), y1: String(c), x2: String(c), y2: String(c - r * 0.72),
        stroke: 'var(--primary)', 'stroke-width': '2.6', 'stroke-linecap': 'round',
        transform: 'rotate(' + minDeg.toFixed(1) + ' ' + c + ' ' + c + ')'
      }),
      svgEl('line', {
        id: 'analog-hand-sec',
        x1: String(c), y1: String(c + 6), x2: String(c), y2: String(c - r * 0.82),
        stroke: '#ef4444', 'stroke-width': '1.6', 'stroke-linecap': 'round',
        transform: 'rotate(' + secDeg.toFixed(1) + ' ' + c + ' ' + c + ')'
      }),
      svgEl('circle', { cx: String(c), cy: String(c), r: '4', fill: 'var(--primary)' })
    ]);
  }

  function updateAllLiveClocks() {
    const cur = new Date();
    const hmsStr = String(cur.getHours()).padStart(2, '0') + ':' +
      String(cur.getMinutes()).padStart(2, '0') + ':' +
      String(cur.getSeconds()).padStart(2, '0');
    const hmStr = String(cur.getHours()).padStart(2, '0') + ':' + String(cur.getMinutes()).padStart(2, '0');

    const topClock = doc.getElementById('teacher-live-clock');
    const bStatus = doc.getElementById('teacher-bell-status');
    const bFill = doc.getElementById('teacher-bell-fill');
    const centerDigital = doc.getElementById('chrono-center-digital');
    const centerHms = doc.getElementById('chrono-center-hms');

    if (topClock) {
      const fmt = topClock.getAttribute('data-fmt') || 'digital';
      topClock.textContent = fmt === 'hms' ? hmsStr : (hmStr + ':' + String(cur.getSeconds()).padStart(2, '0'));
    }
    const bellTel = getBellTelemetry(cur);
    if (bStatus) bStatus.textContent = bellTel.text;
    // Сповіщення дзвінків: початок пари, 5 хв до кінця, кінець пари
    if (uiState.lastBellActive !== undefined && uiState.lastBellActive !== bellTel.active) {
      bellNotify(bellTel.active ? '🔔 Почалася ' + (bellTel.num || '') + '-а пара' : '🔔 Дзвінок! Пара завершилась — перерва', bellTel.active ? 2 : 3);
    }
    if (bellTel.active && bellTel.remSec <= 300 && bellTel.remSec > 0 && uiState.bellWarned !== bellTel.num + '@' + cur.toDateString()) {
      uiState.bellWarned = bellTel.num + '@' + cur.toDateString();
      bellNotify('⏰ До кінця ' + bellTel.num + '-ї пари залишилось 5 хвилин', 1);
    }
    uiState.lastBellActive = bellTel.active;
    if (bFill) bFill.style.width = bellTel.pct + '%';
    if (centerDigital) centerDigital.textContent = cur.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    if (centerHms) centerHms.textContent = hmsStr;

    // Оновлення стрілок усіх аналогових циферблатів на сторінці
    const sec = cur.getSeconds();
    const min = cur.getMinutes() + sec / 60;
    const hr = (cur.getHours() % 12) + min / 60;
    doc.querySelectorAll('.analog-clock-svg').forEach((svgNode) => {
      const vb = (svgNode.getAttribute('viewBox') || '0 0 136 136').split(' ');
      const c = Number(vb[2] || 136) / 2;
      const hLine = svgNode.querySelector('#analog-hand-hour');
      const mLine = svgNode.querySelector('#analog-hand-min');
      const sLine = svgNode.querySelector('#analog-hand-sec');
      if (hLine) hLine.setAttribute('transform', 'rotate(' + (hr * 30).toFixed(1) + ' ' + c + ' ' + c + ')');
      if (mLine) mLine.setAttribute('transform', 'rotate(' + (min * 6).toFixed(1) + ' ' + c + ' ' + c + ')');
      if (sLine) sLine.setAttribute('transform', 'rotate(' + (sec * 6).toFixed(1) + ' ' + c + ' ' + c + ')');
    });
  }

  /** Звуковий та візуальний сигнал дзвінка (WebAudio + Notification API, якщо дозволено) */
  function bellNotify(text, beeps) {
    if (SP.DOM && SP.DOM.toast) SP.DOM.toast(text, false);
    if (uiState.bellSound === false) return;
    try {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (AC) {
        const ctx = uiState.audioCtx || (uiState.audioCtx = new AC());
        for (let i = 0; i < (beeps || 1); i++) {
          const o = ctx.createOscillator(); const g = ctx.createGain();
          o.type = 'sine'; o.frequency.value = i % 2 ? 660 : 880;
          const t0 = ctx.currentTime + i * 0.38;
          g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
          o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0 + 0.34);
        }
      }
    } catch (e) {}
    try { if (global.Notification && global.Notification.permission === 'granted' && doc.hidden) new global.Notification('StudyPlanner • Кабінет № 55', { body: text }); } catch (e) {}
  }

  function syncLectureTimerDom() {
    const lt = uiState.lectureTimer;
    const str = formatHms(lt.remainSec);
    const disp = doc.getElementById('teacher-timer-readout');
    const bigDisp = doc.getElementById('calc-big-timer-readout');
    const btn = doc.getElementById('teacher-timer-btn');
    const bigBtn = doc.getElementById('calc-big-timer-btn');
    const lbl = doc.getElementById('teacher-timer-label');
    const isPausedMidway = !lt.running && lt.remainSec < lt.totalSec && lt.remainSec > 0;
    const btnLabel = lt.running ? '⏸️ Зупинити' : (isPausedMidway ? '▶️ Продовжити' : '▶️ Старт');

    if (disp) disp.textContent = str;
    if (bigDisp) bigDisp.textContent = str;
    if (btn) btn.textContent = btnLabel;
    if (bigBtn) bigBtn.textContent = btnLabel;
    if (lbl) lbl.textContent = lt.label;
  }

  function toggleLectureTimer() {
    const lt = uiState.lectureTimer;
    if (lt.running) {
      lt.running = false;
      global.clearInterval(lt.intervalId);
      lt.intervalId = null;
      syncLectureTimerDom();
    } else {
      lt.running = true;
      syncLectureTimerDom();
      lt.intervalId = global.setInterval(() => {
        if (lt.remainSec > 0) {
          lt.remainSec--;
          if (lt.remainSec === 60) bellNotify('⏰ Таймер «' + lt.label + '»: залишилась 1 хвилина', 2);
          if (lt.remainSec === 300 && lt.totalSec > 600) bellNotify('⏰ Таймер «' + lt.label + '»: залишилось 5 хвилин', 1);
          syncLectureTimerDom();
        } else {
          lt.running = false;
          global.clearInterval(lt.intervalId);
          lt.intervalId = null;
          if (SP.FocusHub && SP.FocusHub.playVictoryChime) SP.FocusHub.playVictoryChime();
          SP.DOM.fireConfetti(2200);
          SP.DOM.toast('🔔 Час тестування / таймера вичерпано: «' + lt.label + '»!', false);
          syncLectureTimerDom();
        }
      }, 1000);
    }
  }

  function pauseLectureTimer() {
    const lt = uiState.lectureTimer;
    if (!lt.running) return;
    lt.running = false;
    if (lt.intervalId) global.clearInterval(lt.intervalId);
    lt.intervalId = null;
    syncLectureTimerDom();
    SP.DOM.toast('Таймер поставлено на паузу ⏸️ (' + formatHms(lt.remainSec) + ')', false);
  }

  function stopLectureTimer() {
    const lt = uiState.lectureTimer;
    lt.running = false;
    if (lt.intervalId) global.clearInterval(lt.intervalId);
    lt.intervalId = null;
    lt.remainSec = lt.totalSec;
    syncLectureTimerDom();
    SP.DOM.toast('Таймер зупинено ⏹️', false);
  }

  function resetLectureTimer() {
    const lt = uiState.lectureTimer;
    lt.running = false;
    if (lt.intervalId) global.clearInterval(lt.intervalId);
    lt.intervalId = null;
    lt.remainSec = lt.totalSec;
    syncLectureTimerDom();
    SP.DOM.toast('Таймер збито на початок (' + formatHms(lt.totalSec) + ') 🔄', false);
  }

  function adjustLectureTimerSec(deltaSec) {
    const lt = uiState.lectureTimer;
    lt.remainSec = Math.max(60, Math.min(180 * 60, lt.remainSec + deltaSec));
    if (!lt.running && lt.remainSec > lt.totalSec) lt.totalSec = lt.remainSec;
    syncLectureTimerDom();
  }

  function setLectureTimerPreset(mins, label, autoStart) {
    const lt = uiState.lectureTimer;
    lt.running = false;
    if (lt.intervalId) global.clearInterval(lt.intervalId);
    lt.intervalId = null;
    const clamped = Math.max(1, Math.min(180, Number(mins) || 45));
    lt.totalSec = clamped * 60;
    lt.remainSec = lt.totalSec;
    lt.label = label || (clamped + ' хв Таймер');
    syncLectureTimerDom();
    if (autoStart) toggleLectureTimer();
  }

  /* Секундомір («Засікати час») */
  function syncStopwatchDom() {
    const sw = uiState.stopwatch;
    const el = doc.getElementById('teacher-stopwatch-readout');
    const btn = doc.getElementById('teacher-stopwatch-btn');
    if (el) el.textContent = formatStopwatch(sw.elapsedDeci);
    if (btn) btn.textContent = sw.running ? '⏸️ Зупинити' : (sw.elapsedDeci > 0 ? '▶️ Продовжити' : '▶️ Засікти час');
  }

  function toggleStopwatch() {
    const sw = uiState.stopwatch;
    if (sw.running) {
      sw.running = false;
      global.clearInterval(sw.intervalId);
      sw.intervalId = null;
      syncStopwatchDom();
    } else {
      sw.running = true;
      syncStopwatchDom();
      sw.intervalId = global.setInterval(() => {
        sw.elapsedDeci++;
        syncStopwatchDom();
      }, 100);
    }
  }

  function resetStopwatch(onRefresh) {
    const sw = uiState.stopwatch;
    sw.running = false;
    if (sw.intervalId) global.clearInterval(sw.intervalId);
    sw.intervalId = null;
    sw.elapsedDeci = 0;
    sw.laps = [];
    syncStopwatchDom();
    if (onRefresh) onRefresh();
  }

  /* ==========================================================================
     3. ОБЧИСЛЮВАЛЬНІ ІНСТРУМЕНТИ (МАТЕМАТИКА + МЕРЕЖІ IPv4/CIDR + ЧИСЛЕННЯ)
     ========================================================================== */
  function evaluateMathSafe(rawExpr) {
    let expr = String(rawExpr || '').trim();
    if (!expr) throw new Error('Введіть вираз для обчислення');
    expr = expr
      .replace(/,/g, '.')
      .replace(/π|pi/gi, String(Math.PI))
      .replace(/\^/g, '**')
      .replace(/\bsqrt\s*\(/gi, 'Math.sqrt(')
      .replace(/\bsin\s*\(/gi, 'Math.sin(')
      .replace(/\bcos\s*\(/gi, 'Math.cos(')
      .replace(/\btan\s*\(/gi, 'Math.tan(')
      .replace(/\blog\s*\(/gi, 'Math.log10(')
      .replace(/\bln\s*\(/gi, 'Math.log(')
      .replace(/\babs\s*\(/gi, 'Math.abs(')
      .replace(/\bround\s*\(/gi, 'Math.round(');

    const stripped = expr.replace(/Math\.(sqrt|sin|cos|tan|log10|log|abs|round)/g, '');
    if (/[^0-9+\-*/%().\s]/.test(stripped)) {
      throw new Error('Недопустимі символи у виразі');
    }
    // eslint-disable-next-line no-new-func
    const val = Function('"use strict"; return (' + expr + ');')();
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      throw new Error('Некоректний результат або ділення на нуль');
    }
    return Math.round(val * 100000000) / 100000000;
  }

  function calculateIpv4Subnet(ipStr, prefixLen) {
    const parts = String(ipStr || '').trim().split('.').map(Number);
    if (parts.length !== 4 || parts.some((x) => !Number.isInteger(x) || x < 0 || x > 255)) {
      return { ok: false, error: 'Введіть коректну IPv4-адресу (наприклад, 192.168.10.25)' };
    }
    const cidr = Math.max(8, Math.min(30, Number(prefixLen) || 24));
    const ipInt = (((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]) >>> 0;
    const maskInt = (0xFFFFFFFF << (32 - cidr)) >>> 0;
    const netInt = (ipInt & maskInt) >>> 0;
    const bcastInt = (netInt | (~maskInt >>> 0)) >>> 0;
    const firstHost = (netInt + 1) >>> 0;
    const lastHost = (bcastInt - 1) >>> 0;
    const hostCount = Math.max(0, Math.pow(2, 32 - cidr) - 2);
    const toIp = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');

    return {
      ok: true,
      cidr: cidr,
      mask: toIp(maskInt),
      network: toIp(netInt) + '/' + cidr,
      broadcast: toIp(bcastInt),
      range: toIp(firstHost) + ' — ' + toIp(lastHost),
      hosts: hostCount
    };
  }

  /* ==========================================================================
     4. ПОКРАЩЕНА ВЕКТОРНА ІНФОГРАФІКА ВИЧИТАНИХ ГОДИН ТА ОЦІНОК
     ========================================================================== */
  function buildCoursesComparisonChart(data) {
    const h = SP.DOM.h;
    const svgEl = SP.DOM.svgEl;
    const W = 580;
    const H = 248;
    const nodes = [];

    DISCIPLINES.forEach((d, idx) => {
      const stat = computeCourseAnalytics(data.students, d.id);
      const cp = data.coursesProgress[d.id] || { readHours: 50, plannedHours: d.plannedHours };
      const hoursPct = Math.min(100, Math.round((cp.readHours / Math.max(1, cp.plannedHours)) * 100));

      const yBase = 18 + idx * 45;
      const barMaxW = 290;
      const wScore = Math.max(8, (stat.avg / 100) * barMaxW);
      const wHours = Math.max(8, (hoursPct / 100) * barMaxW);

      nodes.push(svgEl('text', {
        x: '6', y: String(yBase + 12),
        fill: 'currentColor', 'font-size': '11.5', 'font-weight': '800'
      }, [d.icon + ' ' + d.code]));

      nodes.push(svgEl('rect', { x: '92', y: String(yBase), width: String(barMaxW), height: '10', rx: '5', fill: 'rgba(148,163,184,0.2)' }));
      nodes.push(svgEl('rect', { x: '92', y: String(yBase), width: wScore.toFixed(1), height: '10', rx: '5', fill: 'var(--primary)' }, [
        svgEl('title', {}, [d.title + ' — Середній бал: ' + stat.avg])
      ]));
      nodes.push(svgEl('text', {
        x: '392', y: String(yBase + 9),
        fill: 'var(--primary)', 'font-size': '10.5', 'font-weight': '800'
      }, ['Бал: ' + stat.avg + ' • Якість: ' + stat.qualityPct + '%']));

      nodes.push(svgEl('rect', { x: '92', y: String(yBase + 14), width: String(barMaxW), height: '9', rx: '4.5', fill: 'rgba(148,163,184,0.16)' }));
      nodes.push(svgEl('rect', { x: '92', y: String(yBase + 14), width: wHours.toFixed(1), height: '9', rx: '4.5', fill: '#10b981' }, [
        svgEl('title', {}, [d.title + ' — Вичитано: ' + cp.readHours + '/' + cp.plannedHours + ' год'])
      ]));
      nodes.push(svgEl('text', {
        x: '392', y: String(yBase + 22),
        fill: '#10b981', 'font-size': '10', 'font-weight': '800'
      }, ['Вичитано: ' + cp.readHours + '/' + cp.plannedHours + ' год (' + hoursPct + '%)']));
    });

    return h('div', {}, [
      svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, style: 'width:100%; height:auto;', role: 'img', 'aria-label': 'Порівняльна інфографіка 5 дисциплін' }, nodes)
    ]);
  }

  /** Стовпчикова інфографіка поставлених оцінок у поточному курсі */
  function buildGradesHistogramBar(dist, total) {
    const h = SP.DOM.h;
    const tot = Math.max(1, total);
    const items = [
      { key: 'A', label: 'A (90–100)', count: dist.A, color: '#16a34a' },
      { key: 'B', label: 'B (82–89)', count: dist.B, color: '#0284c7' },
      { key: 'C', label: 'C (74–81)', count: dist.C, color: '#6366f1' },
      { key: 'DE', label: 'D–E (60–73)', count: (dist.D || 0) + (dist.E || 0), color: '#d97706' },
      { key: 'FX', label: 'FX (<60)', count: dist.FX || 0, color: '#dc2626' }
    ];

    return h('div', { class: 'grades-infographic-strip' }, [
      h('div', { class: 'ects-stacked-bar', style: 'margin-bottom:8px;' }, items.filter((i) => i.count > 0).map((it) =>
        h('div', {
          class: 'ects-stacked-seg',
          style: 'flex:' + it.count + '; background:' + it.color + ';',
          title: it.label + ': ' + it.count + ' студ.'
        }, [it.key + ': ' + it.count])
      )),
      h('div', { style: 'display:flex; gap:10px; flex-wrap:wrap; font-size:0.78rem; font-weight:750;' }, items.map((it) =>
        h('span', { style: 'display:inline-flex; align-items:center; gap:5px;' }, [
          h('span', { style: 'width:10px; height:10px; border-radius:50%; background:' + it.color + '; display:inline-block;' }),
          it.label + ': ' + it.count + ' (' + Math.round((it.count / tot) * 100) + '%)'
        ])
      ))
    ]);
  }

  /* ==========================================================================
     5. ГОЛОВНИЙ РЕНДЕР КАБІНЕТУ СОЛОНИНКО НАТАЛІЇ МИКОЛАЇВНИ (#/teacher)
     ========================================================================== */
  function render(container, opts) {
    const h = SP.DOM.h;
    const fragment = SP.DOM.fragment;
    const badge = SP.DOM.badge;
    const toast = SP.DOM.toast;

    const storage = opts.storage;
    const manager = opts.manager;
    const cabinetHost = h('div', { class: 'teacher-cabinet-host' });
    container.appendChild(cabinetHost);

    const refresh = () => rerenderCabinet();
    teacherRerenderHook = () => { if (cabinetHost.isConnected) rerenderCabinet(); };
    const startPref = storage.getUiPrefs ? storage.getUiPrefs().teacherStartTab : null;
    if (startPref && !uiState.startApplied) { uiState.subTab = startPref; uiState.startApplied = true; }

    playTeacherDarkIntro(false, storage);

    function rerenderCabinet() {
    const hasExistingDom = cabinetHost.childNodes.length > 0;
    const savedScrollY = hasExistingDom ? (global.scrollY || global.pageYOffset || 0) : 0;
    if (hasExistingDom && cabinetHost.offsetHeight > 0) {
      cabinetHost.style.minHeight = cabinetHost.offsetHeight + 'px';
    }
    cabinetHost.textContent = '';

    const data = getTeacherStore(storage);
    if (SP.PairLog) { try { SP.PairLog.ensure(data); } catch (e) { /* журнал вичитки недоступний */ } }
    const uiPrefs = storage.getUiPrefs();
    const fontScale = uiPrefs.teacherFontScale || 'normal';
    const clockFormat = ['digital', 'analog', 'hms'].indexOf(uiPrefs.clockFormat) !== -1 ? uiPrefs.clockFormat : 'digital';
    const isTimerPinned = Boolean(uiPrefs.timerPinned);
    if (uiPrefs.bellSound === false) uiState.bellSound = false;

    const saveStore = (msg) => {
      storage.setTeacherData(data);
      if (msg) toast(msg, false);
    };

    const pushGradeUndo = (label) => {
      uiState.gradeUndoSnapshot = {
        label: label,
        studentsJson: JSON.stringify(data.students)
      };
    };

    const launchTimedExamMode = (durationMins, examLabel) => {
      storage.setUiPrefs({ timerPinned: true });
      setLectureTimerPreset(durationMins || 25, examLabel || 'Проведення тестування', true);
      toast('⏱️ Режим проведення тестування запущено! Таймер закріплено у верхній панелі.', false);
      refresh();
    };

    const jumpToTeacherTab = (tabId) => {
      // v7.4.2 RS8: жодних примусових прокручувань униз — при зміні розділу показуємо його початок
      const changed = uiState.subTab !== tabId;
      const apply = () => { uiState.subTab = tabId; refresh(); };
      if (changed && SP.Transition) SP.Transition.run(apply, 'tab'); else apply();
      if (changed) scrollCabinetTop();
    };
    const scrollCabinetTop = () => {
      global.requestAnimationFrame(() => {
        const top = Math.max(0, cabinetHost.getBoundingClientRect().top + (global.scrollY || 0) - 76);
        if ((global.scrollY || 0) > top + 4) global.scrollTo({ top: top, behavior: 'auto' });
      });
    };

    // Загальні зведені показники по всіх 5 дисциплінах
    let totalPlannedHours = 0;
    let totalReadHours = 0;
    let totalPlacedGrades = 0;
    let allScoresSum = 0;

    DISCIPLINES.forEach((d) => {
      const cp = data.coursesProgress[d.id] || { readHours: 0, plannedHours: d.plannedHours };
      totalPlannedHours += Number(cp.plannedHours) || d.plannedHours;
      totalReadHours += Number(cp.readHours) || 0;
      data.students.forEach((st) => {
        if (st.grades && st.grades[d.id] && Number(st.grades[d.id].final) > 0) {
          totalPlacedGrades++;
          allScoresSum += Number(st.grades[d.id].final);
        }
      });
    });

    const totalHoursPct = totalPlannedHours > 0 ? Math.round((totalReadHours / totalPlannedHours) * 100) : 0;
    const overallAvgScore = totalPlacedGrades > 0 ? (allScoresSum / totalPlacedGrades).toFixed(1) : '0.0';
    const activeCourse = DISCIPLINES.find((d) => d.id === uiState.activeCourseId) || DISCIPLINES[0];
    /* v7.3.8: вкладки, на які впливає вибір дисципліни (на інших кнопки КМ / ОС / … не показуються) */
    const COURSE_TABS = {
      gradebook: 'Журнал дисципліни', lms: 'Призначення дисципліни', assignments: 'Матеріали дисципліни', stats: 'Статистика дисципліни',
      attendance: 'Відвідуваність дисципліни', classroom: 'Перекличка з дисципліни', studio: 'Документи й малюнки дисципліни',
      calendar: 'Фільтр календаря', exams: 'Білети з дисципліни', pairlog: 'Фільтр журналу вичитки'
    };
    const activeStats = computeCourseAnalytics(data.students, activeCourse.id);

    const rootWrap = h('div', { class: 'teacher-cabinet-root scale-' + fontScale });

    /* ---------- А. Верхня Хроно-Панель (3 формати годинника + Закріплюваний Таймер Тестування) ---------- */
    const now = new Date();
    if (uiState.clockIntervalId) global.clearInterval(uiState.clockIntervalId);
    uiState.clockIntervalId = global.setInterval(() => {
      if (!doc.getElementById('teacher-chrono-bar')) {
        global.clearInterval(uiState.clockIntervalId);
        uiState.clockIntervalId = null;
        return;
      }
      updateAllLiveClocks();
    }, 1000);

    let headerClockWidget;
    if (clockFormat === 'analog') {
      headerClockWidget = h('div', { style: 'display:flex; align-items:center; gap:8px;' }, [
        buildAnalogClockSvg(now, 54),
        h('strong', {
          id: 'teacher-live-clock',
          'data-fmt': 'digital',
          class: 'teacher-digital-clock',
          style: 'font-size:1.18rem; padding:5px 10px;',
          text: now.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        })
      ]);
    } else if (clockFormat === 'hms') {
      headerClockWidget = h('strong', {
        id: 'teacher-live-clock',
        'data-fmt': 'hms',
        class: 'teacher-digital-clock clock-mono-hms',
        text: formatHms(now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds())
      });
    } else {
      headerClockWidget = h('strong', {
        id: 'teacher-live-clock',
        'data-fmt': 'digital',
        class: 'teacher-digital-clock',
        text: now.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      });
    }

    const weekNumber = Math.max(1, Math.min(18, Math.ceil((((now - new Date(now.getFullYear(), 8, 1)) / 86400000) + 1) / 7)));
    const parityLabel = weekNumber % 2 === 1 ? 'Чисельник' : 'Знаменник';
    const lt = uiState.lectureTimer;
    const isPausedMidway = !lt.running && lt.remainSec < lt.totalSec && lt.remainSec > 0;

    const bellInit = getBellTelemetry(now);
    const chronoBar = h('section', {
      id: 'teacher-chrono-bar',
      class: 'teacher-chrono-bar' + (isTimerPinned ? ' is-pinned-chrono' : ''),
      'aria-label': 'Годинник точного часу та таймер тестування'
    }, [
      h('div', { class: 'chrono-left' }, [
        headerClockWidget,
        h('div', {}, [
          h('div', { style: 'font-size:0.8rem; font-weight:800; color:var(--text);', text: now.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' • ' + weekNumber + '-й тиждень (' + parityLabel + ')' }),
          h('span', { id: 'teacher-bell-status', class: 'teacher-bell-pill', text: bellInit.text }),
          h('div', { class: 'teacher-bell-progress', title: 'Прогрес поточної пари' }, [
            h('div', { id: 'teacher-bell-fill', class: 'teacher-bell-fill', style: 'width:' + bellInit.pct + '%;' })
          ])
        ]),
        h('div', { class: 'clock-fmt-pills', title: 'Перемкнути формат годинника (Цифровий / Циферблат / 00:00:00)' }, [
          { id: 'digital', lbl: '🔢 Цифр.' },
          { id: 'analog', lbl: '🕒 Циферблат' },
          { id: 'hms', lbl: '⏱️ 00:00:00' }
        ].map((f) => h('button', {
          type: 'button',
          class: 'smart-chip-toggle' + (clockFormat === f.id ? ' active' : ''),
          text: f.lbl,
          onclick: () => { storage.setUiPrefs({ clockFormat: f.id }); refresh(); }
        })).concat([h('button', {
          type: 'button',
          class: 'smart-chip-toggle' + (uiState.bellSound !== false ? ' active' : ''),
          title: 'Звукові сигнали дзвінків: початок пари, 5 хв до кінця, перерва',
          text: uiState.bellSound !== false ? '🔔 Дзвінки' : '🔕 Дзвінки',
          onclick: () => {
            uiState.bellSound = uiState.bellSound === false;
            storage.setUiPrefs({ bellSound: uiState.bellSound });
            if (uiState.bellSound) { bellNotify('🔔 Сигнали дзвінків увімкнено', 1); try { if (global.Notification && global.Notification.permission === 'default') global.Notification.requestPermission(); } catch (e) {} }
            else toast('Сигнали дзвінків вимкнено', false);
            refresh();
          }
        })]))
      ]),

      h('div', { class: 'chrono-right' }, (function () {
        const customMinsInp = h('input', {
          type: 'number',
          min: '1',
          max: '180',
          value: String(Math.max(1, Math.round(lt.totalSec / 60))),
          title: 'Змінити тривалість таймера (хвилин)',
          style: 'width:58px; padding:4px 6px; border-radius:8px; border:1px solid var(--border); background:var(--surface); color:var(--text); font-weight:800; font-size:0.82rem; text-align:center;'
        });
        const applyCustomMins = () => {
          const m = Math.max(1, Math.min(180, Number(customMinsInp.value) || 45));
          customMinsInp.value = String(m);
          setLectureTimerPreset(m, m + ' хв Таймер', false);
          toast('Час таймера змінено на ' + m + ' хв ⏱️', false);
        };
        customMinsInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyCustomMins(); } });

        return [
          h('div', { class: 'teacher-timer-pill-box' }, [
            h('span', { id: 'teacher-timer-label', style: 'font-size:0.74rem; color:var(--muted); font-weight:750;', text: lt.label }),
            h('strong', { id: 'teacher-timer-readout', class: 'teacher-timer-digits', text: formatHms(lt.remainSec) })
          ]),
          h('div', { style: 'display:inline-flex; align-items:center; gap:4px;' }, [
            customMinsInp,
            h('button', { type: 'button', class: 'btn btn-small', title: 'Задати введений час у хвилинах', text: '✓ хв', onclick: applyCustomMins }),
            h('button', { type: 'button', class: 'btn btn-small', title: 'Зменшити на 5 хв', text: '−5', onclick: () => adjustLectureTimerSec(-300) }),
            h('button', { type: 'button', class: 'btn btn-small', title: 'Додати 5 хв', text: '+5', onclick: () => adjustLectureTimerSec(300) })
          ]),
          h('button', {
            type: 'button',
            id: 'teacher-timer-btn',
            class: 'btn btn-small btn-primary',
            text: lt.running ? '⏸️ Пауза' : (isPausedMidway ? '▶️ Продовжити' : '▶️ Старт'),
            onclick: toggleLectureTimer
          }),
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            title: 'Поставити таймер на паузу',
            text: '⏸️ Пауза',
            onclick: pauseLectureTimer
          }),
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            title: 'Зупинити таймер',
            text: '⏹️ Стоп',
            onclick: stopLectureTimer
          }),
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            title: 'Збити таймер на початок',
            text: '🔄 Збити',
            onclick: resetLectureTimer
          }),
          h('button', {
            type: 'button',
            class: 'btn btn-small' + (isTimerPinned ? ' btn-celebrate' : ''),
            title: 'Закріпити панель годинника й таймера вгорі екрана під час проведення тестування',
            text: isTimerPinned ? '📌 Закріплено' : '📌 Закріпити',
            onclick: () => {
              storage.setUiPrefs({ timerPinned: !isTimerPinned });
              toast(!isTimerPinned ? 'Панель таймера закріплено вгорі екрана! 📌' : 'Закріплення панелі таймера знято', false);
              refresh();
            }
          })
        ];
      })())
    ]);

    /* ---------- Б. Виконавчий Герой-Профіль Викладача з Аватаркою у Рамці ---------- */
    const prof = data.teacherProfile;
    const heroCard = h('section', { class: 'teacher-hero-bento', 'aria-label': 'Профіль викладача Наталії Солонинко' }, [
      h('div', { class: 'teacher-hero-left' }, [
        h('div', { style: 'display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-bottom:12px;' }, [
          h('span', { class: 'commission-head-pill', text: prof.badgeRole || 'ГОЛОВА КОМІСІЇ' }),
          badge('badge-DONE', prof.categoryRank || 'Спеціаліст вищої категорії'),
          badge('badge-IN_PROGRESS', '🏛️ ' + (prof.cabinetRoom || 'Кабінет № 55') + ' • ' + (prof.curatorRole || 'Куратор групи'))
        ]),
        h('div', { class: 'teacher-identity-layout' }, [
          h('div', {
            class: 'avatar-luxury-frame frame-emerald-gold',
            title: 'Натисніть для перегляду портрета викладача у повному розмірі',
            onclick: () => SP.DOM.showLightbox(prof.avatarUrl || 'img/avatars/teacher-solonynko.jpg', prof.fullName + ' — ' + prof.position)
          }, [
            h('div', { class: 'avatar-luxury-ring' }),
            h('img', {
              src: prof.avatarUrl || 'img/avatars/teacher-solonynko.jpg',
              alt: prof.fullName,
              class: 'avatar-luxury-img'
            }),
            h('span', { class: 'avatar-frame-badge', text: 'Каб. № 55' })
          ]),
          h('div', { style: 'flex:1; min-width:230px;' }, [
            h('h1', { style: 'margin:0 0 4px; font-size:1.68rem; letter-spacing:-0.02em;', text: prof.fullName }),
            h('div', { style: 'font-size:0.97rem; font-weight:850; color:var(--primary); margin-bottom:6px;', text: prof.position }),
            h('div', { style: 'font-size:0.82rem; color:var(--muted); font-weight:650; margin-bottom:8px;', text: '🎓 ' + prof.university + ' • ⏳ ' + prof.experienceSince }),
            h('div', { class: 'author-contact-pills' }, [
              h('a', {
                href: 'mailto:' + (prof.email || 'solonynkonm_v@sclnau.com.ua'),
                class: 'contact-social-btn gmail-btn',
                title: 'Пошта викладача для зворотного зв’язку'
              }, [
                h('img', { src: 'img/icons/icon-gmail.svg', alt: 'Gmail', width: '19', height: '19' }),
                h('span', {}, ['Зворотний зв’язок: ', h('strong', { text: prof.email || 'solonynkonm_v@sclnau.com.ua' })])
              ]),
              h('button', {
                type: 'button',
                class: 'btn btn-small',
                text: '✉️ Відкрити у Gmail ↗',
                onclick: () => {
                  if (SP.WorkspaceDock) {
                    SP.WorkspaceDock.openGmailQuickModal(
                      prof.email || 'solonynkonm_v@sclnau.com.ua',
                      'Звернення до викладача • Спеціальність «Комп’ютерні науки» (F3)',
                      'Шановна Наталіє Миколаївно!\n\n'
                    );
                  }
                }
              }),
              h('button', {
                type: 'button',
                class: 'table-icon-action',
                title: 'Скопіювати пошту викладача',
                text: '📋',
                onclick: () => SP.DOM.copyText(prof.email || 'solonynkonm_v@sclnau.com.ua').then(() => toast('Пошту ' + (prof.email || 'solonynkonm_v@sclnau.com.ua') + ' скопійовано!', false))
              })
            ])
          ])
        ]),
        h('div', { class: 'teacher-disciplines-strip' }, DISCIPLINES.map((d) => {
          const isCur = d.id === uiState.activeCourseId;
          const cp = data.coursesProgress[d.id] || { readHours: 0, plannedHours: d.plannedHours };
          return h('button', {
            type: 'button',
            class: 'teacher-course-chip' + (isCur ? ' active' : ''),
            title: 'Перемкнути активну дисципліну: «' + d.title + '»',
            onclick: () => {
              uiState.activeCourseId = d.id;
              refresh();
            }
          }, [
            h('span', { text: d.icon + ' ' + d.title }),
            h('span', { class: 'course-hours-mini', text: cp.readHours + '/' + cp.plannedHours + ' год' })
          ]);
        }))
      ]),

      h('div', { class: 'teacher-hero-right' }, [
        h('div', { class: 'portfolio-mini-metrics' }, [
          h('div', { class: 'p-mini-stat' }, [
            h('strong', { text: totalReadHours + ' / ' + totalPlannedHours + ' год' }),
            h('span', { text: 'Вичитано годин (' + totalHoursPct + '%)' })
          ]),
          h('div', { class: 'p-mini-stat' }, [
            h('strong', { text: totalPlacedGrades + ' оцін.' }),
            h('span', { text: 'Середній бал потоку: ' + overallAvgScore })
          ]),
          h('div', { class: 'p-mini-stat' }, [
            h('strong', { text: activeStats.qualityPct + '% • СОУ ' + activeStats.souPct + '%' }),
            h('span', { text: 'Якість знань (' + activeCourse.code + ')' })
          ]),
          h('div', { class: 'p-mini-stat' }, [
            h('strong', { text: data.materials.length + ' роб. • ' + data.eventsAndOlympiads.length + ' зах.' }),
            h('span', { text: 'Тести, КР та олімпіади' })
          ])
        ]),
        h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;' }, [
          h('button', {
            type: 'button',
            class: 'btn btn-small btn-primary',
            text: '🧪 Призначити тест / КР',
            onclick: () => jumpToTeacherTab('lms')
          }),
          h('a', {
            href: '#/docs',
            class: 'btn btn-small',
            style: 'background:linear-gradient(135deg,#2563eb,#1d4ed8); color:#fff; border-color:transparent;',
            title: 'Перейти в окремий текстовий редактор StudyPlanner Word & Документи (#/docs)',
            text: '📘 Word & Документи ↗'
          }),
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            style: 'background:linear-gradient(135deg,#f97316,#ea580c); color:#fff; border-color:transparent;',
            title: 'Відкрити Студію презентацій у кабінеті викладача',
            text: '📽️ Презентації',
            onclick: () => jumpToTeacherTab('slides', true)
          }),
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            title: 'Сформувати готову відомість поточного курсу та відкрити у StudyPlanner Word',
            text: '📄 Звіт курсу у Word',
            onclick: () => {
              if (!SP.WordProcessor || !SP.WordProcessor.createDocument) return;
              const rowsHtml = data.students.map((st, idx) => {
                const g = (st.grades && st.grades[activeCourse.id]) || { m1: 0, lab: 0, m2: 0, final: 0, note: '' };
                return '<tr><td>' + (idx + 1) + '</td><td>' + st.name + '</td><td>' + st.group + '</td><td>' + g.m1 + '</td><td>' + g.lab + '</td><td>' + g.m2 + '</td><td><b>' + g.final + '</b></td><td>' + (g.note || '') + '</td></tr>';
              }).join('');
              const html = '<p style="text-align:center"><b>ЦИКЛОВА КОМІСІЯ СПЕЦІАЛЬНОСТІ «КОМП’ЮТЕРНІ НАУКИ» (F3)</b></p>' +
                '<h2 style="text-align:center">ЗВЕДЕНА ВІДОМІСТЬ УСПІШНОСТІ</h2>' +
                '<p><b>Дисципліна:</b> «' + activeCourse.title + '»<br><b>Викладач:</b> ' + prof.fullName + ' (Каб. № 55)<br><b>Середній бал:</b> ' + activeStats.avg + ' • <b>Якість знань:</b> ' + activeStats.qualityPct + '% • <b>СОУ:</b> ' + activeStats.souPct + '%</p>' +
                '<table style="border-collapse:collapse;width:100%;"><thead><tr><th>№</th><th>Студент</th><th>Група</th><th>М1</th><th>Лаб.</th><th>М2</th><th>Підсумок</th><th>Примітка</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>' +
                '<p><br></p><p>Голова ЦК _______________ Н. М. Солонинко &nbsp;&nbsp;&nbsp; Дата: ' + new Date().toLocaleDateString('uk-UA') + '</p>';
              SP.WordProcessor.createDocument('Відомість — ' + activeCourse.title, html, true);
              toast('Звіт по курсу «' + activeCourse.title + '» відкрито у StudyPlanner Word! 📘', false);
            }
          }),
          h('button', {
            type: 'button',
            class: 'btn btn-small btn-celebrate',
            title: 'Сформувати повний зведений звіт циклової комісії F3 по всіх 5 дисциплінах і студентах у StudyPlanner Word',
            text: '📑 Повний звіт ЦК у Word',
            onclick: () => {
              if (!SP.WordProcessor || !SP.WordProcessor.createDocument) return;
              const discRows = DISCIPLINES.map((d, idx) => {
                const cp = data.coursesProgress[d.id] || { readHours: 0, plannedHours: d.plannedHours };
                const stStat = computeCourseAnalytics(data.students, d.id);
                const pct = Math.round(((cp.readHours || 0) / Math.max(1, cp.plannedHours || d.plannedHours)) * 100);
                return '<tr><td>' + (idx + 1) + '</td><td>' + d.title + ' (' + d.code + ')</td><td>' + (cp.readHours || 0) + ' / ' + (cp.plannedHours || d.plannedHours) + ' (' + pct + '%)</td><td><b>' + stStat.avg + '</b></td><td>' + stStat.qualityPct + '%</td><td>' + stStat.souPct + '%</td></tr>';
              }).join('');
              const studSummary = data.students.map((st) => {
                let sum = 0;
                DISCIPLINES.forEach((d) => { sum += (st.grades && st.grades[d.id]) ? (Number(st.grades[d.id].final) || 0) : 0; });
                return { st: st, gpa: Math.round((sum / DISCIPLINES.length) * 10) / 10 };
              }).sort((a, b) => b.gpa - a.gpa);
              const topList = studSummary.slice(0, 5).map((x) => '<li><b>' + x.st.name + '</b> (' + x.st.group + ') — середній бал <b>' + x.gpa + '</b> • відвідуваність ' + x.st.attendance + '%</li>').join('');
              const needConsult = studSummary.filter((x) => x.gpa < 75 || x.st.attendance < 82);
              const riskList = needConsult.length
                ? needConsult.map((x) => '<li>' + x.st.name + ' (' + x.st.group + ') — середній бал ' + x.gpa + ', відвідуваність ' + x.st.attendance + '%</li>').join('')
                : '<li>Усі студенти мають стабільний рейтинг понад 75 балів ✅</li>';
              const fullHtml = '<p style="text-align:center"><b>ЦИКЛОВА КОМІСІЯ СПЕЦІАЛЬНОСТІ «КОМП’ЮТЕРНІ НАУКИ» (F3)</b></p>' +
                '<h1 style="text-align:center">ЗВЕДЕНИЙ АНАЛІТИЧНИЙ ЗВІТ ВИКЛАДАЧА ТА ГОЛОВИ ЦК</h1>' +
                '<p style="text-align:center">Викладач: <b>' + prof.fullName + '</b> • ' + (prof.cabinetRoom || 'Кабінет № 55') + ' • Дата: ' + new Date().toLocaleDateString('uk-UA') + '</p><hr/>' +
                '<h3>1. Виконання педагогічного навантаження та якість знань</h3>' +
                '<table style="border-collapse:collapse;width:100%;"><thead><tr><th>№</th><th>Дисципліна</th><th>Вичитано годин</th><th>Сер. бал</th><th>Якість (%)</th><th>СОУ (%)</th></tr></thead><tbody>' + discRows + '</tbody></table>' +
                '<h3>2. Рейтингові лідери потоку (ТОП-5 студентів)</h3><ol>' + topList + '</ol>' +
                '<h3>3. Супровід та рекомендації до консультацій (Каб. № 55)</h3><ul>' + riskList + '</ul>' +
                '<h3>4. Наукова, конкурсна діяльність та тестування</h3>' +
                '<p>Активних публікацій, тестів та КР: <b>' + data.materials.length + '</b> • Конференцій та олімпіад: <b>' + data.eventsAndOlympiads.length + '</b> • Звітів із практики: <b>' + data.practiceReports.length + '</b>.</p>' +
                '<p><br></p><p>Голова ЦК спеціальності F3 _______________ Н. М. Солонинко</p>';
              SP.WordProcessor.createDocument('Повний звіт ЦК F3 — ' + new Date().toLocaleDateString('uk-UA'), fullHtml, true);
              toast('Повний звіт ЦК F3 по всіх 5 дисциплінах відкрито у Word 365! 📑', false);
            }
          }),
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            text: '🛠️ Документи & Paint',
            onclick: () => { jumpToTeacherTab('studio', true); }
          }),
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            title: 'Відкрити консоль викладача та режим розробника (F9)',
            text: '>_ Консоль & Dev',
            onclick: () => { if (SP.DevConsole) SP.DevConsole.openModal('teacher'); }
          }),
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            title: 'Запустити майстер налаштування кабінету (OOBE у стилі Windows 11)',
            text: '⚙️ Налаштування (OOBE)',
            onclick: () => playTeacherDarkIntro(true, storage)
          })
        ])
      ])
    ]);

    /* ---------- В0. Експрес-Пульт Швидких Дій Викладача на Парі ---------- */
    const quickBarActions = [
      { lbl: '📘 Word & Документи ↗', route: '#/docs', accent: 'word' },
      { lbl: '📽️ Презентації & Слайди', tab: 'slides', accent: 'slides' },
      { lbl: '📝 Нотатки викладача', action: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openNotesStudioModal(); } },
      { lbl: '✅ Перекличка групи', tab: 'classroom' },
      { lbl: '🎲 Рулетка опитування', tab: 'classroom' },
      { lbl: '🎟️ Екзаменаційні білети A4', tab: 'exams' },
      { lbl: '🏅 Грамоти & Подяки A4', tab: 'exams' },
      { lbl: '📚 Курсові проєкти', tab: 'exams' },
      { lbl: '📅 Розклад пар', tab: 'governance' },
      { lbl: '🏛️ Протоколи ЦК & Каб. № 55', tab: 'governance' },
      { lbl: '📊 Документи & Таблиці A4', action: () => { if (SP.TeacherStudio && SP.TeacherStudio.setActiveToolTab) SP.TeacherStudio.setActiveToolTab('docs'); jumpToTeacherTab('studio', true); } },
      { lbl: '🎨 Paint (Windows 11)', action: () => { if (SP.TeacherStudio && SP.TeacherStudio.setActiveToolTab) SP.TeacherStudio.setActiveToolTab('paint'); jumpToTeacherTab('studio', true); } },
      { lbl: '>_ Консоль & Dev-режим', tab: 'devconsole' },
      { lbl: '📊 Статистика RS6 ↗', route: '#/analytics' }
    ];
    const legacyQuickStrip = (h('div', { class: 'teacher-quick-action-strip', 'aria-label': 'Швидкий пульт інструментів на парі' }, [
      h('span', { class: 'quick-strip-title', text: '⚡ Швидкий пульт викладача:' }),
      h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; flex:1;' }, quickBarActions.map((qa) =>
        qa.route
          ? h('a', {
              href: qa.route,
              class: 'smart-chip-toggle',
              style: 'background:linear-gradient(135deg,#2563eb,#1d4ed8); color:#fff; border-color:transparent; text-decoration:none;',
              title: 'Відкрити окремий редактор Word & Документи',
              text: qa.lbl
            })
          : h('button', {
              type: 'button',
              class: 'smart-chip-toggle' + (qa.tab && uiState.subTab === qa.tab ? ' active' : ''),
              style: qa.accent === 'slides' ? 'background:linear-gradient(135deg,#f97316,#ea580c); color:#fff; border-color:transparent;' : '',
              text: qa.lbl,
              onclick: () => {
                if (qa.action) { qa.action(); return; }
                jumpToTeacherTab(qa.tab);
              }
            })
      ))
    ]));

    /* ---------- В. Чітко впорядкована 11-секційна навігація Кабінету Викладача ---------- */
    const orderedTabs = [
      { num: '1', id: 'dashboard', label: '📊 Дашборд & Біографія' },
      { num: '2', id: 'gradebook', label: '🎓 Журнал оцінок (' + data.students.length + ')' },
      { num: '3', id: 'classroom', label: '✅ Перекличка, Рулетка & Рубрики' },
      { num: '4', id: 'assignments', label: '📝 Завдання, Тести & КР (' + data.materials.length + ')' },
      { num: '5', id: 'exams', label: '🎟️ Білети A4, Курсові & Грамоти' },
      { num: '6', id: 'governance', label: '📅 Розклад, ЦК, Каб. № 55 & Куратор' },
      { num: '7', id: 'events', label: '🏆 Конференції, Олімпіади & Практика' },
      { num: '8', id: 'chrono', label: '⏱️ Годинник (3 типи), Таймер & Обчисл.' },
      { num: '9', id: 'studio', label: '📘 Word, Документи, Таблиці & Paint' },
      { num: '10', id: 'slides', label: '📽️ Презентації (Слайди & Файли)' },
      { num: '11', id: 'ecosystem', label: '🌐 Google, Gemini, Теми & Підтримка' },
      { num: '12', id: 'devconsole', label: '💻 Консоль, Логи & Dev-режим' }
    ];

    const tabNav = h('nav', { class: 'teacher-subtabs-bar ordered-nav-grid', role: 'tablist', 'aria-label': 'Впорядковані розділи кабінету викладача' },
      orderedTabs.map((tb) => h('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': uiState.subTab === tb.id ? 'true' : 'false',
        class: 'teacher-subtab-btn' + (uiState.subTab === tb.id ? ' active' : ''),
        onclick: () => jumpToTeacherTab(tb.id)
      }, [
        h('span', { class: 'tab-order-idx', text: tb.num }),
        h('span', { text: tb.label })
      ]))
    );

    const didTabSwitch = uiState.lastRenderedSubTab !== uiState.subTab;
    uiState.lastRenderedSubTab = uiState.subTab;
    const tabContentPane = h('div', { id: 'teacher-active-workspace', class: didTabSwitch ? 'tab-pane-anim' : '' });

    /* ======================================================================
       РОЗДІЛ 1: ДАШБОРД, БІОГРАФІЯ ВИКЛАДАЧА, ВИЧИТАНІ ГОДИНИ ТА ІНФОГРАФІКА
       ====================================================================== */
    if (uiState.subTab === 'dashboard') {
      // 1.1 Окрема картка Біографії (опису) Наталії Солонинко з можливістю редагування контексту
      const bioTextarea = h('textarea', { style: 'min-height:96px;', value: prof.biography });
      bioTextarea.value = prof.biography;
      const roomInp = h('input', { type: 'text', value: prof.cabinetRoom || 'Кабінет № 55', placeholder: 'Кабінет...' });
      const posInp = h('input', { type: 'text', value: prof.position || '', placeholder: 'Посада...' });

      const bioCard = h('section', { class: 'teacher-bio-dossier', 'aria-label': 'Біографічна довідка викладача' }, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:10px;' }, [
          h('div', { style: 'display:flex; align-items:center; gap:10px; flex-wrap:wrap;' }, [
            h('span', { class: 'commission-head-pill', text: '📜 БІОГРАФІЯ ТА ПРОФЕСІЙНЕ ДОСЬЄ' }),
            h('strong', { style: 'font-size:1.05rem;', text: prof.fullName })
          ]),
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            text: uiState.editingBio ? '✕ Закрити редактор' : '✏️ Редагувати біографію / контекст',
            onclick: () => { uiState.editingBio = !uiState.editingBio; refresh(); }
          })
        ]),
        uiState.editingBio
          ? h('div', { style: 'display:flex; flex-direction:column; gap:10px;' }, [
              h('div', { class: 'portfolio-form-grid' }, [
                h('div', { class: 'field' }, [h('label', { text: 'Посада та комісія' }), posInp]),
                h('div', { class: 'field' }, [h('label', { text: 'Закріплений кабінет' }), roomInp])
              ]),
              h('div', { class: 'field' }, [h('label', { text: 'Біографічний опис викладача' }), bioTextarea]),
              h('div', { style: 'display:flex; gap:8px;' }, [
                h('button', {
                  type: 'button',
                  class: 'btn btn-small btn-primary',
                  text: '💾 Зберегти біографію та контекст',
                  onclick: () => {
                    prof.position = posInp.value.trim() || prof.position;
                    prof.cabinetRoom = roomInp.value.trim() || 'Кабінет № 55';
                    prof.biography = bioTextarea.value.trim() || OFFICIAL_BIO;
                    uiState.editingBio = false;
                    saveStore('Біографію та контекст профілю оновлено! ✅');
                    refresh();
                  }
                }),
                h('button', {
                  type: 'button',
                  class: 'btn btn-small',
                  text: '↩️ Відновити еталонний опис',
                  onclick: () => {
                    prof.biography = OFFICIAL_BIO;
                    uiState.editingBio = false;
                    saveStore('Відновлено офіційну біографію');
                    refresh();
                  }
                })
              ])
            ])
          : h('p', { class: 'teacher-bio-paragraph', text: prof.biography }),
        h('div', { class: 'bio-highlights-row' }, [
          h('span', { class: 'bio-fact-pill', text: '🏛️ ДДПУ імені Івана Франка (2003 р.)' }),
          h('span', { class: 'bio-fact-pill', text: '📐 Педагогіка і методика середньої освіти. Математика та інформатика' }),
          h('span', { class: 'bio-fact-pill', text: '🏅 Спеціаліст вищої категорії • У коледжі з 2009 року' }),
          h('span', { class: 'bio-fact-pill', text: '🔑 Завідувач кабінету № 55 • Куратор групи' }),
          h('a', {
            href: 'mailto:' + (prof.email || 'solonynkonm_v@sclnau.com.ua'),
            class: 'contact-social-btn gmail-btn'
          }, [
            h('img', { src: 'img/icons/icon-gmail.svg', alt: 'Gmail', width: '16', height: '16' }),
            h('span', {}, ['Пошта: ', h('strong', { text: prof.email || 'solonynkonm_v@sclnau.com.ua' })])
          ])
        ])
      ]);
      tabContentPane.appendChild(bioCard);

      // 1.2 Таблиця обліку вичитаних годин за всіма 5 дисциплінами
      const hoursRows = DISCIPLINES.map((d) => {
        const cp = data.coursesProgress[d.id];
        const rem = Math.max(0, cp.plannedHours - cp.readHours);
        const pct = Math.min(100, Math.round((cp.readHours / Math.max(1, cp.plannedHours)) * 100));
        const stCourse = computeCourseAnalytics(data.students, d.id);

        const numInp = h('input', {
          type: 'number', min: '0', max: '300',
          class: 'grade-num-input score-input',
          value: String(cp.readHours),
          'aria-label': 'Вичитано годин з ' + d.title
        });
        numInp.addEventListener('change', () => {
          const nv = Math.max(0, Math.min(300, Number(numInp.value) || 0));
          if (SP.PairLog) SP.PairLog.setReadHours(data, d.id, nv); else cp.readHours = nv;
          saveStore('Оновлено вичитані години: «' + d.title + '» (' + cp.readHours + ' год)');
          refresh();
        });

        return h('tr', { class: 'smart-row' }, [
          h('td', { 'data-label': 'Дисципліна' }, [
            h('strong', { text: d.icon + ' ' + d.title }),
            h('div', { style: 'font-size:0.74rem; color:var(--muted);', text: 'Лекції: ' + d.lectureHours + ' год • Лаб.: ' + d.labHours + ' год • СРС: ' + d.selfHours + ' год' })
          ]),
          h('td', { 'data-label': 'План', style: 'font-weight:800;', text: cp.plannedHours + ' год' }),
          h('td', { 'data-label': 'Вичитано' }, [numInp]),
          h('td', { 'data-label': 'Залишок', text: rem + ' год' }),
          h('td', { 'data-label': 'Середній бал', style: 'font-weight:800; color:var(--primary);', text: stCourse.avg + ' б. (' + stCourse.qualityPct + '%)' }),
          h('td', { 'data-label': 'Виконання', style: 'min-width:150px;' }, [
            h('div', { style: 'display:flex; align-items:center; gap:8px;' }, [
              h('div', { class: 'subject-stat-bar', style: 'flex:1;' }, [
                h('div', { class: 'subject-stat-fill', style: 'width:' + pct + '%;' })
              ]),
              h('strong', { style: 'font-size:0.82rem;', text: pct + '%' })
            ])
          ]),
          h('td', { class: 'actions-cell', 'data-label': 'Облік пар' }, [
            h('div', { class: 'cell-actions-wrap' }, [
              h('button', {
                type: 'button',
                class: 'btn btn-small btn-primary',
                title: 'Зарахувати проведену пару (+2 акад. години)',
                text: '+2 год',
                onclick: () => {
                  if (SP.PairLog) {
                    const r = SP.PairLog.quickAdd(d.id);
                    toast(r && r.dup ? 'Сьогоднішню пару «' + d.code + '» вже внесено у вичитку' : 'Пару «' + d.code + '» внесено у вичитку (+2 год) ✅', !!(r && r.dup));
                    refresh(); return;
                  }
                  cp.readHours = Math.min(cp.plannedHours + 20, cp.readHours + 2);
                  saveStore('Зараховано +2 вичитані години («' + d.code + '») ✅');
                  refresh();
                }
              }),
              h('button', {
                type: 'button',
                class: 'btn btn-small',
                text: '−2',
                onclick: () => {
                  if (SP.PairLog) {
                    const r = SP.PairLog.removeLast(d.id);
                    toast(r ? (r.entry ? 'Видалено останній запис вичитки «' + d.code + '» (' + r.entry.date + ')' : 'Скориговано години «' + d.code + '» (−2)') : 'Немає що віднімати', !r);
                    refresh(); return;
                  }
                  cp.readHours = Math.max(0, cp.readHours - 2);
                  saveStore('Скориговано години («' + d.code + '»)');
                  refresh();
                }
              })
            ])
          ])
        ]);
      });

      tabContentPane.appendChild(h('section', { class: 'smart-table-shell', style: 'margin-bottom:18px;' }, [
        h('div', { class: 'smart-table-toolbar' }, [
          h('div', { class: 'smart-toolbar-left' }, [
            h('span', { class: 'smart-table-badge', text: '⏱️ Навантаження викладача' }),
            h('strong', { style: 'font-size:0.95rem;', text: 'Статистика вичитаних годин та успішності за дисциплінами' }),
            SP.PairLog ? h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '⏱️ Журнал вичитки →', onclick: () => jumpToTeacherTab('pairlog') }) : null
          ]),
          badge('badge-DONE', 'Разом вичитано: ' + totalReadHours + ' із ' + totalPlannedHours + ' год (' + totalHoursPct + '%)')
        ]),
        h('div', { class: 'smart-table-scroll' }, [
          h('table', { class: 'smart-table is-zebra' }, [
            h('thead', {}, [
              h('tr', {}, [
                h('th', { text: 'Навчальна дисципліна' }),
                h('th', { text: 'План' }),
                h('th', { text: 'Вичитано (год)' }),
                h('th', { text: 'Залишок' }),
                h('th', { text: 'Успішність / Якість' }),
                h('th', { text: 'Прогрес вичитки' }),
                h('th', { text: 'Швидко (+пара)' })
              ])
            ]),
            h('tbody', {}, hoursRows)
          ])
        ])
      ]));

      // 1.3 Візуальна інфографіка вичитаних годин та поставлених оцінок
      const donutChart = SP.AnalyticsView.buildDonutChart([
        { label: 'Відмінно A (90–100)', value: activeStats.dist.A, color: '#16a34a' },
        { label: 'Добре B–C (74–89)', value: activeStats.dist.B + activeStats.dist.C, color: '#2563eb' },
        { label: 'Задовільно D–E (60–73)', value: activeStats.dist.D + activeStats.dist.E, color: '#d97706' },
        { label: 'Борг FX (<60)', value: activeStats.dist.FX, color: '#dc2626' }
      ], activeStats.qualityPct + '%', 'Якість знань', ' студ.');

      const sortedByScore = data.students.slice().sort((a, b) => {
        const sa = a.grades[activeCourse.id] ? a.grades[activeCourse.id].final : 0;
        const sb = b.grades[activeCourse.id] ? b.grades[activeCourse.id].final : 0;
        return sb - sa;
      });

      tabContentPane.appendChild(h('div', { class: 'analytics-grid' }, [
        h('section', { class: 'analytics-card' }, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center;' }, [
            h('h3', { style: 'margin:0; font-size:1.02rem;', text: '📊 Інфографіка 5 дисциплін: Оцінки та Години' }),
            badge('badge-IN_PROGRESS', 'ЦК F3')
          ]),
          buildCoursesComparisonChart(data)
        ]),
        h('section', { class: 'analytics-card' }, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:center;' }, [
            h('h3', { style: 'margin:0; font-size:1.02rem;', text: '🎓 Розподіл оцінок: ' + activeCourse.code }),
            badge('badge-DONE', 'СОУ: ' + activeStats.souPct + '%')
          ]),
          donutChart,
          h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; font-size:0.79rem;' }, [
            badge('badge-DONE', 'Абс. успішність: ' + activeStats.absSuccessPct + '%'),
            badge('badge-IN_PROGRESS', 'Середній бал: ' + activeStats.avg)
          ])
        ]),
        h('section', { class: 'analytics-card' }, [
          h('h3', { style: 'margin:0; font-size:1.02rem;', text: '🌟 Лідери рейтингу та індивідуальний контроль (' + activeCourse.code + ')' }),
          h('div', {}, [
            h('strong', { style: 'font-size:0.82rem; color:var(--ok); display:block; margin-bottom:5px;', text: '🏆 Топ-3 студенти за балом:' }),
            h('div', { style: 'display:flex; flex-direction:column; gap:5px; margin-bottom:10px;' }, sortedByScore.slice(0, 3).map((st, idx) =>
              h('div', { style: 'display:flex; justify-content:space-between; font-size:0.84rem; background:var(--surface-card); padding:5px 9px; border-radius:8px;' }, [
                h('span', { text: (idx + 1) + '. ' + st.name + ' (' + st.group + ')' }),
                h('strong', { style: 'color:var(--ok);', text: st.grades[activeCourse.id].final + ' б.' })
              ])
            )),
            h('strong', { style: 'font-size:0.82rem; color:var(--warn); display:block; margin-bottom:5px;', text: '⚠️ Рекомендовано консультацію (<74 б.):' }),
            sortedByScore.filter((s) => (s.grades[activeCourse.id] ? s.grades[activeCourse.id].final : 0) < 74).length === 0
              ? h('span', { style: 'font-size:0.82rem; color:var(--muted);', text: 'Усі студенти демонструють оцінки рівня B–A!' })
              : h('div', { style: 'display:flex; flex-direction:column; gap:5px;' },
                  sortedByScore.filter((s) => (s.grades[activeCourse.id] ? s.grades[activeCourse.id].final : 0) < 74).map((st) =>
                    h('div', { style: 'display:flex; justify-content:space-between; font-size:0.82rem; background:var(--danger-light); padding:5px 9px; border-radius:8px;' }, [
                      h('span', { text: st.name + ' (' + st.group + ')' }),
                      h('strong', { style: 'color:var(--danger);', text: st.grades[activeCourse.id].final + ' б.' })
                    ])
                  )
                )
          ])
        ])
      ]));

      // 1.4 Тематична послідовність викладання модулів
      const cpActive = data.coursesProgress[activeCourse.id];
      const newTopicTitle = h('input', { type: 'text', placeholder: 'Додати новий модуль або тему в послідовність курсу «' + activeCourse.title + '»...', style: 'flex:1; min-width:220px;' });
      const newTopicHours = h('input', { type: 'number', min: '2', max: '60', value: '12', style: 'width:84px;' });

      tabContentPane.appendChild(h('section', { class: 'panel', style: 'margin-top:4px;' }, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;' }, [
          h('div', {}, [
            h('h3', { style: 'margin:0; font-size:1.08rem;', text: '🔗 Послідовність викладання модулів і тем: ' + activeCourse.icon + ' ' + activeCourse.title }),
            h('span', { style: 'font-size:0.82rem; color:var(--muted);', text: 'Клікніть по статусу модуля для зміни етапу або впорядковуйте стрілками ↑ / ↓.' })
          ]),
          h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, DISCIPLINES.map((d) =>
            h('button', {
              type: 'button',
              class: 'smart-chip-toggle' + (d.id === activeCourse.id ? ' active' : ''),
              text: d.icon + ' ' + d.code,
              onclick: () => { uiState.activeCourseId = d.id; refresh(); }
            })
          ))
        ]),
        h('div', { class: 'sequence-chain-list' }, cpActive.sequence.map((item, idx) => {
          const statusMeta = item.status === 'DONE'
            ? { lbl: '✅ Вичитано' }
            : (item.status === 'CURRENT' ? { lbl: '🎯 Викладається зараз' } : { lbl: '🗓️ Заплановано' });
          return h('div', { class: 'sequence-step-card state-' + item.status }, [
            h('div', { class: 'sequence-step-num', text: String(idx + 1) }),
            h('div', { style: 'flex:1; min-width:200px;' }, [
              h('strong', { style: 'font-size:0.94rem; display:block;', text: item.title }),
              h('span', { style: 'font-size:0.78rem; color:var(--muted);', text: 'Обсяг модуля: ' + item.hours + ' акад. год.' })
            ]),
            h('div', { style: 'display:flex; align-items:center; gap:6px; flex-wrap:wrap;' }, [
              h('button', {
                type: 'button',
                class: 'btn btn-small',
                text: statusMeta.lbl,
                onclick: () => {
                  const order = ['PLANNED', 'CURRENT', 'DONE'];
                  item.status = order[(order.indexOf(item.status) + 1) % order.length];
                  saveStore('Статус теми оновлено!');
                  refresh();
                }
              }),
              idx > 0 ? h('button', {
                type: 'button', class: 'table-icon-action', text: '↑',
                onclick: () => {
                  const tmp = cpActive.sequence[idx - 1];
                  cpActive.sequence[idx - 1] = cpActive.sequence[idx];
                  cpActive.sequence[idx] = tmp;
                  saveStore(); refresh();
                }
              }) : null,
              idx < cpActive.sequence.length - 1 ? h('button', {
                type: 'button', class: 'table-icon-action', text: '↓',
                onclick: () => {
                  const tmp = cpActive.sequence[idx + 1];
                  cpActive.sequence[idx + 1] = cpActive.sequence[idx];
                  cpActive.sequence[idx] = tmp;
                  saveStore(); refresh();
                }
              }) : null,
              cpActive.sequence.length > 1 ? h('button', {
                type: 'button', class: 'table-icon-action danger', text: '✕',
                onclick: () => {
                  cpActive.sequence = cpActive.sequence.filter((x) => x.id !== item.id);
                  saveStore('Тему видалено'); refresh();
                }
              }) : null
            ])
          ]);
        })),
        h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;' }, [
          newTopicTitle,
          newTopicHours,
          h('button', {
            type: 'button',
            class: 'btn btn-small btn-primary',
            text: '➕ Додати модуль у послідовність',
            onclick: () => {
              if (!newTopicTitle.value.trim()) { toast('Введіть назву модуля або теми', true); return; }
              cpActive.sequence.push({
                id: SP.newId('sq-'),
                title: newTopicTitle.value.trim().slice(0, 140),
                hours: Math.max(2, Number(newTopicHours.value) || 10),
                status: 'PLANNED'
              });
              saveStore('Нову тему додано в послідовність курсу!');
              refresh();
            }
          })
        ])
      ]));

      /* ---------- 1.5 Модернізований Чекліст аудиторної пари + Журнал консультацій (локальний рендер без стрибків!) ---------- */
      if (!Array.isArray(data.lessonChecklist) || !data.lessonChecklist.length) {
        data.lessonChecklist = [
          { id: 'lc-1', text: 'Провести перекличку групи та відмітити присутніх', done: false, tab: 'classroom' },
          { id: 'lc-2', text: 'Продемонструвати лекційну презентацію у PowerPoint 365', done: false, tab: 'slides' },
          { id: 'lc-3', text: 'Провести експрес-тестування / контрольну з таймером', done: false, tab: 'assignments' },
          { id: 'lc-4', text: 'Виставити поточні оцінки в електронний журнал', done: false, tab: 'gradebook' },
          { id: 'lc-5', text: 'Оформити протокол або відомість у Word 365', done: false, route: '#/docs' }
        ];
      }
      if (!Array.isArray(data.consultations)) {
        data.consultations = [
          { id: 'cs-1', student: 'Кравчук Олександр', group: 'КН-21', topic: 'Доздача лаб. № 4 (Комп’ютерні мережі)', date: SP.todayISO(), time: '14:30', format: '🏛️ Каб. № 55', done: false },
          { id: 'cs-2', student: 'Ковалишин Максим', group: 'К-41', topic: 'Підготовка до олімпіади та захист StudyPlanner RS6', date: SP.todayISO(), time: '15:15', format: '🏛️ Каб. № 55', done: true }
        ];
      }

      const createRatingPresentation = () => {
        if (!SP.PresentationsStudio || !SP.PresentationsStudio.load) return;
        const decks = SP.PresentationsStudio.load();
        const chartPts = data.students.map((st) => {
          const g = (st.grades && st.grades[activeCourse.id]) ? Number(st.grades[activeCourse.id].final) || 0 : 0;
          return { label: st.name.split(' ')[0], value: g };
        });
        const topList = data.students.slice().sort((a, b) => ((b.grades && b.grades[activeCourse.id] ? b.grades[activeCourse.id].final : 0) - (a.grades && a.grades[activeCourse.id] ? a.grades[activeCourse.id].final : 0)));
        const nd = {
          id: SP.newId('prs-'),
          title: 'Аналітика успішності — ' + activeCourse.title,
          course: activeCourse.title,
          author: prof.fullName + ' • Каб. № 55',
          theme: 'photo-cyber',
          pinned: true,
          updatedAt: new Date().toISOString(),
          attachments: [],
          slides: [
            { id: SP.newId('sl-'), layout: 'title', font: 'Inter', align: 'center', fontSize: 100, title: 'Аналітика успішності потоку', subtitle: activeCourse.title + ' • Середній бал: ' + activeStats.avg, body: 'Якість знань: ' + activeStats.qualityPct + '% • СОУ: ' + activeStats.souPct + '%\nГолова ЦК: ' + prof.fullName, col2: '', imageUrl: '', videoUrl: '', links: [], extraBlocks: [], notes: '' },
            { id: SP.newId('sl-'), layout: 'content', font: 'Inter', align: 'left', fontSize: 100, title: 'Рейтинг студентів (' + activeCourse.code + ')', subtitle: 'Розподіл підсумкових балів', body: topList.map((s, i) => (i + 1) + '. ' + s.name + ' (' + s.group + ') — ' + ((s.grades && s.grades[activeCourse.id]) ? s.grades[activeCourse.id].final : 0) + ' б.').join('\n'), col2: '', imageUrl: '', videoUrl: '', chartData: chartPts, links: [], extraBlocks: [], notes: '' }
          ]
        };
        decks.unshift(nd);
        try { global.localStorage.setItem('studyplanner.presentations', JSON.stringify(decks)); } catch (e) {}
        toast('Презентацію рейтингу створено у PowerPoint 365! 📽️', false);
        global.location.hash = '#/slides';
      };

      const checklistHost = h('section', { class: 'panel', style: 'margin:0;' });
      const consultHost = h('section', { class: 'panel', style: 'margin:0;' });
      let consultFilter = 'all'; // 'all' | 'pending' | 'done'

      function renderChecklistPanel() {
        checklistHost.textContent = '';
        const lcDone = data.lessonChecklist.filter((x) => x.done).length;
        const lcTot = Math.max(1, data.lessonChecklist.length);
        const lcPct = Math.round((lcDone / lcTot) * 100);
        const addLcInp = h('input', { type: 'text', placeholder: 'Додати власний пункт плану пари...', style: 'flex:1; min-width:170px;' });
        const doAddLc = () => {
          const v = addLcInp.value.trim();
          if (!v) return;
          data.lessonChecklist.push({ id: SP.newId('lc-'), text: v, done: false });
          saveStore('Пункт додано до чеклісту пари ✅');
          renderChecklistPanel();
        };
        addLcInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doAddLc(); } });

        checklistHost.appendChild(h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;' }, [
          h('h3', { style: 'margin:0; font-size:1rem;', text: '🎯 Чекліст аудиторної пари (Каб. № 55)' }),
          badge(lcPct === 100 ? 'badge-DONE' : 'badge-IN_PROGRESS', lcDone + '/' + data.lessonChecklist.length + ' (' + lcPct + '%)')
        ]));
        checklistHost.appendChild(h('div', { class: 'progress-track', style: 'height:8px; margin-bottom:10px;' }, [
          h('div', { class: 'progress-fill', style: 'width:' + lcPct + '%;' })
        ]));
        checklistHost.appendChild(h('div', { class: 'teacher-pair-checklist' }, data.lessonChecklist.map((it) =>
          h('div', { class: 'teacher-check-item' + (it.done ? ' is-done' : '') }, [
            h('label', { style: 'display:flex; align-items:center; gap:8px; flex:1; cursor:pointer;' }, [
              h('input', {
                type: 'checkbox', checked: Boolean(it.done),
                onchange: () => {
                  it.done = !it.done;
                  saveStore();
                  if (data.lessonChecklist.every((x) => x.done)) {
                    SP.DOM.fireConfetti(1400);
                    toast('🎉 Усі пункти аудиторної пари виконано на 100%!', false);
                  }
                  renderChecklistPanel();
                }
              }),
              h('span', { text: it.text })
            ]),
            h('div', { style: 'display:flex; gap:4px; align-items:center;' }, [
              it.route
                ? h('a', { href: it.route, class: 'btn btn-small', text: 'Відкрити ↗' })
                : it.tab
                  ? h('button', { type: 'button', class: 'btn btn-small', text: 'Перейти →', onclick: () => jumpToTeacherTab(it.tab) })
                  : null,
              data.lessonChecklist.length > 1 ? h('button', {
                type: 'button', class: 'table-icon-action danger', title: 'Видалити пункт', text: '✕',
                onclick: () => { data.lessonChecklist = data.lessonChecklist.filter((x) => x.id !== it.id); saveStore(); renderChecklistPanel(); }
              }) : null
            ])
          ])
        )));
        checklistHost.appendChild(h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; margin-top:10px;' }, [
          addLcInp,
          h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '➕ Додати', onclick: doAddLc })
        ]));
        checklistHost.appendChild(h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;' }, [
          h('button', {
            type: 'button', class: 'btn btn-small', text: '✅ Виконати всі',
            onclick: () => { data.lessonChecklist.forEach((x) => { x.done = true; }); saveStore('Усі пункти виконано!'); SP.DOM.fireConfetti(1200); renderChecklistPanel(); }
          }),
          h('button', {
            type: 'button', class: 'btn btn-small', text: '↺ Скинути',
            onclick: () => { data.lessonChecklist.forEach((x) => { x.done = false; }); saveStore('Чекліст скинуто на нову пару'); renderChecklistPanel(); }
          }),
          h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '📽️ Презентація рейтингу', onclick: createRatingPresentation })
        ]));
      }

      function renderConsultationsPanel() {
        consultHost.textContent = '';
        const pendingCnt = data.consultations.filter((c) => !c.done).length;
        const doneCnt = data.consultations.filter((c) => c.done).length;

        const dlId = 'teacher-consult-students-dl';
        const studDatalist = h('datalist', { id: dlId }, data.students.map((st) => h('option', { value: st.name })));
        const csStudInp = h('input', { type: 'text', list: dlId, placeholder: 'Оберіть або введіть студента...', style: 'flex:1.4; min-width:160px;' });
        const csGrpInp = h('input', { type: 'text', value: 'К-41', style: 'width:82px;', placeholder: 'Група' });
        csStudInp.addEventListener('change', () => {
          const found = data.students.find((s) => s.name === csStudInp.value.trim());
          if (found) csGrpInp.value = found.group;
        });
        const csDateInp = h('input', { type: 'date', value: SP.todayISO(), style: 'width:136px;' });
        const csTimeInp = h('input', { type: 'time', value: '14:30', style: 'width:94px;' });
        const csFmtSel = h('select', { style: 'width:135px;' }, ['🏛️ Каб. № 55', '📹 Google Meet', '🏫 Classroom'].map((f) => h('option', { value: f, text: f })));
        const csTopicInp = h('input', { type: 'text', placeholder: 'Тема консультації, лабораторної або доздачі...', style: 'flex:1; min-width:190px;' });

        const doAddConsult = () => {
          if (!csStudInp.value.trim()) { toast('Введіть прізвище студента', true); csStudInp.focus({ preventScroll: true }); return; }
          data.consultations.unshift({
            id: SP.newId('cs-'),
            student: csStudInp.value.trim(),
            group: csGrpInp.value.trim() || 'К-41',
            topic: csTopicInp.value.trim() || 'Індивідуальна консультація',
            date: csDateInp.value || SP.todayISO(),
            time: csTimeInp.value || '14:30',
            format: csFmtSel.value,
            done: false
          });
          saveStore('Консультацію заплановано! 🗓️');
          renderConsultationsPanel();
        };

        const shownList = data.consultations.filter((c) => {
          if (consultFilter === 'pending') return !c.done;
          if (consultFilter === 'done') return Boolean(c.done);
          return true;
        });

        consultHost.appendChild(studDatalist);
        consultHost.appendChild(h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;' }, [
          h('h3', { style: 'margin:0; font-size:1rem;', text: '🗓️ Журнал консультацій (' + data.consultations.length + ')' }),
          h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, [
            h('button', { type: 'button', class: 'btn btn-small', text: '📹 Meet ↗', onclick: () => global.open('https://meet.google.com/new', '_blank', 'noopener,noreferrer') }),
            h('button', {
              type: 'button', class: 'btn btn-small', text: '📘 Протокол у Word',
              onclick: () => {
                if (!SP.WordProcessor || !SP.WordProcessor.createDocument) return;
                const rows = data.consultations.map((c, i) => '<tr><td>' + (i + 1) + '</td><td>' + c.student + '</td><td>' + c.group + '</td><td>' + c.topic + '</td><td>' + SP.Validator.formatDate(c.date) + ' ' + (c.time || '') + '</td><td>' + (c.format || 'Каб. № 55') + '</td><td>' + (c.done ? 'Проведено' : 'Заплановано') + '</td></tr>').join('');
                SP.WordProcessor.createDocument('Журнал консультацій (Каб. № 55)', '<h2 style="text-align:center">ЖУРНАЛ ІНДИВІДУАЛЬНИХ КОНСУЛЬТАЦІЙ</h2><p>Викладач: ' + prof.fullName + ' (Каб. № 55)</p><table style="border-collapse:collapse;width:100%;"><thead><tr><th>№</th><th>Студент</th><th>Група</th><th>Тема</th><th>Дата / Час</th><th>Формат</th><th>Статус</th></tr></thead><tbody>' + rows + '</tbody></table>', true);
                toast('Журнал консультацій відкрито у Word 365! 📘', false);
              }
            })
          ])
        ]));

        consultHost.appendChild(h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; margin-bottom:6px;' }, [csStudInp, csGrpInp, csDateInp, csTimeInp, csFmtSel]));
        consultHost.appendChild(h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;' }, [
          csTopicInp,
          h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '➕ Записати', onclick: doAddConsult })
        ]));
        consultHost.appendChild(h('div', { style: 'display:flex; gap:5px; flex-wrap:wrap; margin-bottom:8px;' }, [
          ['all', 'Усі (' + data.consultations.length + ')'],
          ['pending', '⏳ Заплановані (' + pendingCnt + ')'],
          ['done', '✅ Проведені (' + doneCnt + ')']
        ].map((f) => h('button', {
          type: 'button', class: 'smart-chip-toggle' + (consultFilter === f[0] ? ' active' : ''), text: f[1],
          onclick: () => { consultFilter = f[0]; renderConsultationsPanel(); }
        }))));

        consultHost.appendChild(h('div', { class: 'student-pairs-list' }, shownList.length
          ? shownList.map((c) => {
              const stObj = data.students.find((s) => s.name === c.student);
              return h('div', { class: 'student-pair-row' }, [
                h('div', { style: 'flex:1; min-width:0;' }, [
                  h('strong', { style: 'font-size:0.84rem;', text: (c.done ? '✅ ' : '⏳ ') + c.student + ' (' + c.group + ')' }),
                  h('div', { style: 'font-size:0.74rem; color:var(--muted);', text: c.topic + ' • ' + SP.Validator.formatDate(c.date) + (c.time ? ' о ' + c.time : '') + ' • ' + (c.format || '🏛️ Каб. № 55') })
                ]),
                h('div', { style: 'display:flex; gap:4px; align-items:center; flex-wrap:wrap;' }, [
                  h('button', {
                    type: 'button', class: 'table-icon-action', title: 'Надіслати нагадування студенту в Gmail', text: '✉️',
                    onclick: () => {
                      if (SP.WorkspaceDock) {
                        SP.WorkspaceDock.openGmailQuickModal(
                          stObj ? stObj.email : '',
                          'Нагадування про консультацію: ' + c.topic,
                          'Вітаю, ' + c.student + '!\nНагадую про індивідуальну консультацію (' + c.topic + ').\nДата та час: ' + SP.Validator.formatDate(c.date) + ' о ' + (c.time || '14:30') + ' (' + (c.format || 'Каб. № 55') + ').\n\nЗ повагою,\n' + prof.fullName
                        );
                      }
                    }
                  }),
                  h('button', { type: 'button', class: 'btn btn-small', text: c.done ? 'Повернути' : 'Проведено', onclick: () => { c.done = !c.done; saveStore(); renderConsultationsPanel(); } }),
                  h('button', { type: 'button', class: 'table-icon-action danger', text: '✕', onclick: () => { data.consultations = data.consultations.filter((x) => x.id !== c.id); saveStore(); renderConsultationsPanel(); } })
                ])
              ]);
            })
          : [h('div', { style: 'font-size:0.82rem; color:var(--muted); text-align:center; padding:10px;', text: 'Записів у цій категорії поки немає.' })]
        ));
      }

      renderChecklistPanel();
      renderConsultationsPanel();
      tabContentPane.appendChild(h('div', { class: 'student-live-bento-grid', style: 'margin-top:16px;' }, [checklistHost, consultHost]));
    }

    /* ======================================================================
       РОЗДІЛ 2: ПОКРАЩЕНИЙ ЕЛЕКТРОННИЙ ЖУРНАЛ ОЦІНОК ТА СТАТИСТИКА БАЛІВ
       ====================================================================== */
    else if (uiState.subTab === 'gradebook') {
      const groups = Array.from(new Set(data.students.map((s) => s.group)));
      const qLow = uiState.studentQuery.trim().toLocaleLowerCase('uk-UA');

      const visibleStudents = data.students.filter((s) => {
        if (uiState.groupFilter !== 'all' && s.group !== uiState.groupFilter) return false;
        if (qLow && s.name.toLocaleLowerCase('uk-UA').indexOf(qLow) === -1) return false;
        return true;
      });

      visibleStudents.sort((a, b) => {
        if (uiState.gradeSortBy === 'finalDesc') {
          return ((b.grades[activeCourse.id] || {}).final || 0) - ((a.grades[activeCourse.id] || {}).final || 0);
        }
        if (uiState.gradeSortBy === 'attDesc') {
          return (b.attendance || 0) - (a.attendance || 0);
        }
        return a.name.localeCompare(b.name, 'uk');
      });

      const repFromInp = h('input', { type: 'number', min: '0', max: '100', placeholder: 'Стара', style: 'width:82px; min-height:34px;' });
      const repToInp = h('input', { type: 'number', min: '0', max: '100', placeholder: 'Нова', style: 'width:82px; min-height:34px;' });
      const newStName = h('input', { type: 'text', placeholder: '➕ Прізвище та ім’я нового студента...' });
      const newStGroup = h('input', { type: 'text', value: 'К-41', style: 'max-width:130px;' });

      tabContentPane.appendChild(h('section', { class: 'panel', style: 'margin-bottom:16px;' }, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;' }, [
          h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, DISCIPLINES.map((d) =>
            h('button', {
              type: 'button',
              class: 'btn btn-small' + (d.id === activeCourse.id ? ' btn-primary' : ''),
              text: d.icon + ' ' + d.code + ' — ' + d.title,
              onclick: () => { uiState.activeCourseId = d.id; refresh(); }
            })
          )),
          h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, [
            uiState.gradeUndoSnapshot ? h('button', {
              type: 'button',
              class: 'btn btn-small',
              text: '↩️ Скасувати (' + uiState.gradeUndoSnapshot.label + ')',
              onclick: () => {
                data.students = JSON.parse(uiState.gradeUndoSnapshot.studentsJson);
                uiState.gradeUndoSnapshot = null;
                saveStore('Попередні оцінки відновлено! ↩️');
                refresh();
              }
            }) : null,
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              text: '🖨️ Друк відомості',
              onclick: () => global.print()
            }),
            SP.XlsxExport ? h('button', {
              type: 'button',
              class: 'btn btn-small btn-primary xl-btn',
              title: 'Повний журнал у Microsoft Excel: зведення + аркуш на кожну дисципліну, кольори оцінок, формули середнього і якості',
              onclick: () => { const r = SP.XlsxExport.download(SP.XlsxExport.gradebookBook(data), 'Журнал оцінок ЦК F3 ' + SP.todayISO()); SP.DOM.toast('Excel-журнал збережено: ' + r.name + ' 📗', false); }
            }, [SP.AppIcons ? SP.AppIcons.el('stats', 18) : null, h('span', { text: '📗 Excel (.xlsx)' })]) : null,
            SP.GradeImport ? h('button', {
              type: 'button', class: 'btn btn-small gi-btn', title: 'Імпорт студентів і оцінок з Excel (.xlsx) або CSV у дисципліну «' + activeCourse.title + '»',
              onclick: () => SP.GradeImport.open(data, activeCourse, (msg) => { saveStore(msg || undefined); refresh(); })
            }, [h('span', { text: '📥 Імпорт з Excel' })]) : null,
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              text: '📊 Експорт .CSV',
              onclick: () => {
                const esc = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
                const rows = [['№', 'Студент', 'Група', 'Дисципліна', 'Модуль 1', 'Лабораторні', 'Модуль 2', 'Підсумок', 'ECTS', 'Відвідуваність %', 'Коментар'].map(esc).join(';')];
                visibleStudents.forEach((s, idx) => {
                  const g = s.grades[activeCourse.id] || { m1: 0, lab: 0, m2: 0, final: 0, note: '' };
                  rows.push([idx + 1, s.name, s.group, activeCourse.title, g.m1, g.lab, g.m2, g.final, scoreToEctsInfo(g.final).letter, s.attendance, g.note || ''].map(esc).join(';'));
                });
                SP.DOM.downloadFile('\uFEFF' + rows.join('\r\n'), 'vidomist-' + activeCourse.id + '.csv', 'text/csv;charset=utf-8');
                toast('Екзаменаційну відомість завантажено у CSV!', false);
              }
            })
          ])
        ]),

        buildGradesHistogramBar(activeStats.dist, activeStats.countAll),

        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; padding-top:12px; margin-top:12px; border-top:1px dashed var(--border);' }, [
          h('div', { style: 'display:flex; align-items:center; gap:6px; flex-wrap:wrap;' }, [
            h('strong', { style: 'font-size:0.82rem;', text: '🔄 Заміна оцінок:' }),
            repFromInp,
            h('span', { text: '→' }),
            repToInp,
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              text: 'Замінити',
              onclick: () => {
                if (repFromInp.value === '' || repToInp.value === '') { toast('Вкажіть стару та нову оцінку', true); return; }
                const fVal = Number(repFromInp.value);
                const tVal = Math.max(0, Math.min(100, Number(repToInp.value)));
                pushGradeUndo('заміна оцінок');
                let cnt = 0;
                visibleStudents.forEach((s) => {
                  const g = s.grades[activeCourse.id];
                  if (g && Number(g.final) === fVal) { g.final = tVal; cnt++; }
                });
                saveStore(cnt > 0 ? ('Замінено оцінок: ' + cnt) : 'Збігів з оцінкою ' + fVal + ' не знайдено');
                refresh();
              }
            }),
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              text: 'Підтягнути <60 → 60',
              onclick: () => {
                pushGradeUndo('перездача <60');
                let cnt = 0;
                visibleStudents.forEach((s) => {
                  const g = s.grades[activeCourse.id];
                  if (g && Number(g.final) < 60) { g.final = 60; cnt++; }
                });
                saveStore('Закрито перездач: ' + cnt);
                refresh();
              }
            })
          ]),
          h('div', { style: 'display:flex; align-items:center; gap:6px; flex-wrap:wrap;' }, [
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              text: '🧮 Перерахувати з модулів',
              onclick: () => {
                pushGradeUndo('авторозрахунок');
                visibleStudents.forEach((s) => {
                  const g = s.grades[activeCourse.id];
                  if (g) g.final = (SP.TeacherLms ? SP.TeacherLms.computeFinal(g, data) : Math.min(100, Math.round(Number(g.m1 || 0) * 0.3 + Number(g.lab || 0) * 0.4 + Number(g.m2 || 0) * 0.3)));
                });
                saveStore('Підсумкові оцінки перераховано!');
                refresh();
              }
            }),
            h('button', {
              type: 'button',
              class: 'btn btn-small btn-celebrate',
              text: '🎁 +2 бали групі',
              onclick: () => {
                pushGradeUndo('бонус +2');
                visibleStudents.forEach((s) => {
                  const g = s.grades[activeCourse.id];
                  if (g) g.final = Math.min(100, Number(g.final || 0) + 2);
                });
                SP.DOM.fireConfetti(1000);
                saveStore('Нараховано +2 бонусні бали! 🎁');
                refresh();
              }
            })
          ])
        ])
      ]));

      if (SP.TeacherLms && SP.TeacherLms.buildQuickGradePanel) {
        tabContentPane.appendChild(SP.TeacherLms.buildQuickGradePanel(data, { course: activeCourse, students: visibleStudents, onSaved: (msg) => { saveStore(msg || undefined); refresh(); } }));
      }

      const gFilterSel = h('select', { class: 'smart-tool-select' }, [
        h('option', { value: 'all', text: '👥 Усі групи (' + data.students.length + ')', selected: uiState.groupFilter === 'all' })
      ].concat(groups.map((gr) => h('option', { value: gr, text: '🎓 ' + gr + ' (' + data.students.filter((x) => x.group === gr).length + ' студ.)', selected: uiState.groupFilter === gr }))));
      gFilterSel.addEventListener('change', () => { uiState.groupFilter = gFilterSel.value; refresh(); });

      const sortSel = h('select', { class: 'smart-tool-select' }, [
        { v: 'name', t: 'Сортування: за алфавітом (А–Я)' },
        { v: 'finalDesc', t: 'Сортування: за рейтингом балів ↓' },
        { v: 'attDesc', t: 'Сортування: за відвідуваністю ↓' }
      ].map((o) => h('option', { value: o.v, text: o.t, selected: uiState.gradeSortBy === o.v })));
      sortSel.addEventListener('change', () => { uiState.gradeSortBy = sortSel.value; refresh(); });

      const stSearch = h('input', { type: 'search', value: uiState.studentQuery, placeholder: '🔍 Пошук студента...', style: 'max-width:220px; min-height:34px;' });
      stSearch.addEventListener('input', SP.DOM.debounce(() => { uiState.studentQuery = stSearch.value; refresh(); }, 120));

      const openStudentDossierModal = (st) => {
        const closeMod = () => { if (ov.parentNode) ov.parentNode.removeChild(ov); };
        let sumAll = 0;
        const rows = DISCIPLINES.map((d) => {
          const g = (st.grades && st.grades[d.id]) || { m1: 0, lab: 0, m2: 0, final: 0, note: '' };
          sumAll += Number(g.final) || 0;
          const ec = scoreToEctsInfo(g.final);
          return h('tr', {}, [
            h('td', { text: d.icon + ' ' + d.title }),
            h('td', { style: 'text-align:center;', text: String(g.m1 || 0) }),
            h('td', { style: 'text-align:center;', text: String(g.lab || 0) }),
            h('td', { style: 'text-align:center;', text: String(g.m2 || 0) }),
            h('td', { style: 'text-align:center; font-weight:800;', text: String(g.final || 0) }),
            h('td', {}, [badge(ec.cls, ec.letter + ' • ' + ec.nat)])
          ]);
        });
        const gpa = (sumAll / DISCIPLINES.length).toFixed(1);
        const stConsults = (data.consultations || []).filter((c) => c.student === st.name);
        const stPractice = (data.practiceReports || []).filter((p) => p.student === st.name);

        const ov = h('div', { class: 'teacher-modal-overlay', role: 'dialog', 'aria-label': 'Досьє студента ' + st.name }, [
          h('div', { class: 'teacher-dossier-modal' }, [
            h('div', { class: 'teacher-dossier-head' }, [
              h('div', {}, [
                h('div', { style: 'display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-bottom:4px;' }, [
                  badge('badge-IN_PROGRESS', 'Група ' + st.group),
                  badge(st.attendance >= 85 ? 'badge-DONE' : 'badge-PLANNED', 'Відвідуваність: ' + st.attendance + '%'),
                  badge('badge-DONE', 'Середній бал (5 дисц.): ' + gpa)
                ]),
                h('h2', { style: 'margin:0;', text: '📊 Академічне досьє: ' + st.name })
              ]),
              h('button', { type: 'button', class: 'smart-drawer-del', text: '✕', onclick: closeMod })
            ]),
            h('table', { class: 'teacher-dossier-table' }, [
              h('thead', {}, [
                h('tr', {}, [
                  h('th', { text: 'Дисципліна ЦК F3' }),
                  h('th', { text: 'М1' }),
                  h('th', { text: 'Лаб.' }),
                  h('th', { text: 'М2' }),
                  h('th', { text: 'Підс.' }),
                  h('th', { text: 'ECTS' })
                ])
              ]),
              h('tbody', {}, rows)
            ]),
            h('div', { class: 'teacher-dossier-extra' }, [
              h('div', { class: 'teacher-dossier-box' }, [
                h('strong', { text: '🗓️ Консультації (' + stConsults.length + ')' }),
                stConsults.length
                  ? h('ul', {}, stConsults.map((c) => h('li', { text: (c.done ? '✅ ' : '⏳ ') + c.topic + ' (' + c.date + ')' })))
                  : h('p', { style: 'margin:6px 0 0; font-size:0.82rem; color:var(--muted);', text: 'Запланованих індивідуальних консультацій немає.' })
              ]),
              h('div', { class: 'teacher-dossier-box' }, [
                h('strong', { text: '💼 Звітність із практики (' + stPractice.length + ')' }),
                stPractice.length
                  ? h('ul', {}, stPractice.map((p) => h('li', { text: p.base + ' — ' + p.status + ' (' + p.score + ' б.)' })))
                  : h('p', { style: 'margin:6px 0 0; font-size:0.82rem; color:var(--muted);', text: 'Записи практики за цим ПІБ не знайдено.' })
              ])
            ]),
            h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap; justify-content:flex-end; margin-top:14px;' }, [
              h('button', {
                type: 'button', class: 'btn btn-small', text: '🗓️ Додати консультацію',
                onclick: () => {
                  data.consultations = data.consultations || [];
                  data.consultations.unshift({
                    id: SP.newId('cs-'), student: st.name, group: st.group,
                    topic: 'Індивідуальна робота (' + activeCourse.code + ')',
                    date: SP.todayISO(), time: '14:30', format: '🏛️ Каб. № 55', done: false
                  });
                  saveStore('Консультацію для ' + st.name + ' додано в журнал! 🗓️');
                  closeMod();
                  refresh();
                }
              }),
              h('button', {
                type: 'button', class: 'btn btn-small', text: '✉️ Повідомити у Gmail',
                onclick: () => {
                  if (SP.WorkspaceDock) {
                    SP.WorkspaceDock.openGmailQuickModal('', 'Успішність та завдання — ' + st.name + ' (' + st.group + ')', 'Вітаю, ' + st.name + '!\nВаш поточний середній рейтинг по 5 дисциплінах: ' + gpa + ' б.\n\nЗ повагою,\nСолонинко Наталія Миколаївна (Каб. № 55).');
                  }
                }
              }),
              h('button', {
                type: 'button', class: 'btn btn-small btn-primary', text: '📘 Картка студента у Word',
                onclick: () => {
                  if (!SP.WordProcessor || !SP.WordProcessor.createDocument) return;
                  const tr = DISCIPLINES.map((d) => {
                    const g = (st.grades && st.grades[d.id]) || { m1: 0, lab: 0, m2: 0, final: 0 };
                    const ec = scoreToEctsInfo(g.final);
                    return '<tr><td>' + d.title + '</td><td>' + g.m1 + '</td><td>' + g.lab + '</td><td>' + g.m2 + '</td><td><b>' + g.final + '</b></td><td>' + ec.letter + ' (' + ec.nat + ')</td></tr>';
                  }).join('');
                  const cardHtml = '<p style="text-align:center"><b>ЦИКЛОВА КОМІСІЯ «КОМП’ЮТЕРНІ НАУКИ» (F3)</b></p><h2 style="text-align:center">ІНДИВІДУАЛЬНА КАРТКА УСПІШНОСТІ СТУДЕНТА</h2>' +
                    '<p><b>Студент:</b> ' + st.name + '<br><b>Група:</b> ' + st.group + '<br><b>Відвідуваність:</b> ' + st.attendance + '%<br><b>Загальний середній бал:</b> ' + gpa + '</p>' +
                    '<table style="border-collapse:collapse;width:100%;"><thead><tr><th>Дисципліна</th><th>М1</th><th>Лаб.</th><th>М2</th><th>Підсумок</th><th>ECTS</th></tr></thead><tbody>' + tr + '</tbody></table>' +
                    '<p><br></p><p>Викладач _______________ ' + prof.fullName + '</p>';
                  closeMod();
                  SP.WordProcessor.createDocument('Досьє — ' + st.name, cardHtml, true);
                  toast('Персональну картку «' + st.name + '» відкрито у Word 365! 📘', false);
                }
              }),
              h('button', { type: 'button', class: 'btn btn-small', text: 'Закрити', onclick: closeMod })
            ])
          ])
        ]);
        ov.addEventListener('click', (e) => { if (e.target === ov) closeMod(); });
        doc.body.appendChild(ov);
      };

      const GC = SP.TeacherLms && SP.TeacherLms.gradeCols;
      const extraCols = GC ? GC.get(data, activeCourse.id) : [];
      if (uiState.showGradeCols === undefined) uiState.showGradeCols = true;
      const shownCols = uiState.showGradeCols ? extraCols : [];
      const gcSaved = (msg) => { saveStore(msg || undefined); refresh(); };
      const tbody = h('tbody', {}, visibleStudents.map((st, idx) => {
        const g = st.grades[activeCourse.id];
        const ects = scoreToEctsInfo(g.final);

        const mkScoreCell = (field) => {
          const inp = h('input', {
            type: 'number', min: '0', max: '100',
            class: 'grade-num-input' + (field === 'final' ? ' score-input' : ''),
            value: g[field] === null || g[field] === undefined ? '' : String(g[field]),
            placeholder: '—'
          });
          inp.addEventListener('change', () => {
            pushGradeUndo('оцінка ' + st.name);
            const prevVal = g[field] === undefined ? null : g[field];
            g[field] = inp.value.trim() === '' ? null : Math.max(0, Math.min(100, Math.round(Number(inp.value) || 0)));
            if (SP.TeacherLms && prevVal !== g[field]) SP.TeacherLms.logGrade(data, { studentId: st.id, student: st.name, courseId: activeCourse.id, field: field, from: prevVal, to: g[field], reason: 'Редагування в журналі' });
            if (field === 'final') g.manualFinal = g[field] !== null;
            if (field !== 'final' && !g.manualFinal) {
              const prevFinal = g.final;
              g.final = (SP.TeacherLms ? SP.TeacherLms.computeFinal(g, data) : Math.min(100, Math.round(Number(g.m1 || 0) * 0.3 + Number(g.lab || 0) * 0.4 + Number(g.m2 || 0) * 0.3)));
              if (SP.TeacherLms && prevFinal !== g.final) SP.TeacherLms.logGrade(data, { studentId: st.id, student: st.name, courseId: activeCourse.id, field: 'final', from: prevFinal, to: g.final, reason: 'Автоперерахунок' });
            }
            if (g[field] === null && SP.TeacherLms && SP.TeacherLms.undoSnack) {
              saveStore();
              SP.TeacherLms.undoSnack('Оцінку видалено: ' + st.name, () => { g[field] = prevVal; if (field !== 'final' && !g.manualFinal) g.final = SP.TeacherLms.computeFinal(g, data); saveStore('Оцінку відновлено ↩'); refresh(); });
            } else saveStore('Оцінку оновлено: ' + st.name + ' → ' + (g.final === null ? '—' : g.final) + ' б.');
            refresh();
          });
          return inp;
        };

        const nameInp = h('input', { type: 'text', class: 'grade-inline-text', value: st.name });
        nameInp.addEventListener('change', () => {
          if (nameInp.value.trim()) { st.name = nameInp.value.trim(); saveStore('ПІБ студента оновлено'); }
        });

        const noteInp = h('input', { type: 'text', class: 'grade-inline-text', value: g.note || '', placeholder: 'Коментар викладача...' });
        noteInp.addEventListener('change', () => { g.note = noteInp.value.trim(); saveStore('Коментар збережено'); });

        return h('tr', { class: 'smart-row' }, [
          h('td', { 'data-label': '№', style: 'font-weight:800; color:var(--muted);', text: String(idx + 1) }),
          h('td', { 'data-label': 'Студент' }, [
            nameInp,
            h('span', { style: 'display:block; font-size:0.73rem; color:var(--muted); padding-left:10px;', text: 'Група ' + st.group + ' • Відвідуваність: ' + st.attendance + '%' })
          ]),
          h('td', { 'data-label': 'Модуль 1' }, [mkScoreCell('m1')]),
          h('td', { 'data-label': 'Лаб. роб.' }, [mkScoreCell('lab')]),
          h('td', { 'data-label': 'Модуль 2' }, [mkScoreCell('m2')]),
          ...shownCols.map((col) => { const c = GC.cell(data, st, col, gcSaved); c.setAttribute('data-col', col.id); return h('td', { class: 'gc-td', 'data-label': col.title, style: '--gc:' + col.color }, [c]); }),
          h('td', { 'data-label': 'Підсумок' }, [mkScoreCell('final')]),
          h('td', { 'data-label': 'Шкала ECTS' }, [badge(ects.cls, ects.letter + ' • ' + ects.nat)]),
          h('td', { 'data-label': 'Примітка' }, [noteInp]),
          h('td', { class: 'actions-cell', 'data-label': 'Дії' }, [
            h('div', { class: 'cell-actions-wrap' }, [
              h('button', {
                type: 'button', class: 'table-icon-action', title: 'Академічне досьє студента (усі 5 дисциплін, ECTS та Word)', text: '📊',
                onclick: () => openStudentDossierModal(st)
              }),
              h('button', {
                type: 'button', class: 'table-icon-action', title: 'Редагувати / видалити оцінки (з причиною та історією)', text: '✏️',
                onclick: () => { if (SP.TeacherLms) SP.TeacherLms.openGradeEditor(data, st, activeCourse, (msg) => { saveStore(msg); refresh(); }); }
              }),
              h('button', {
                type: 'button', class: 'table-icon-action', title: 'Додати +2 бали', text: '+2',
                onclick: () => { pushGradeUndo('+2 бали'); g.final = Math.min(100, Number(g.final || 0) + 2); saveStore(); refresh(); }
              }),
              h('button', {
                type: 'button', class: 'table-icon-action', title: 'Поставити 95 (A — Автомат)', text: '🌟',
                onclick: () => { pushGradeUndo('автомат 95'); g.final = 95; g.note = 'Автомат (відмінно)'; SP.DOM.fireConfetti(900); saveStore(); refresh(); }
              }),
              data.students.length > 1 ? h('button', {
                type: 'button', class: 'table-icon-action danger', title: 'Видалити студента', text: '🗑️',
                onclick: () => { pushGradeUndo('видалення'); data.students = data.students.filter((x) => x.id !== st.id); saveStore(); refresh(); }
              }) : null
            ])
          ])
        ]);
      }));

      tabContentPane.appendChild(h('section', { class: 'smart-table-shell' }, [
        h('div', { class: 'smart-table-toolbar' }, [
          h('div', { class: 'smart-toolbar-left' }, [
            h('span', { class: 'smart-table-badge', text: activeCourse.icon + ' ' + activeCourse.code }),
            gFilterSel,
            sortSel,
            stSearch
          ]),
          h('div', { class: 'smart-toolbar-right' }, [
            GC ? h('button', { type: 'button', class: 'btn btn-small btn-primary gc-add-btn', title: 'Додати окрему графу оцінок (колоквіум, ПР, самостійна, присутність)', onclick: () => GC.openDialog(data, activeCourse, null, (msg) => { uiState.showGradeCols = true; gcSaved(msg); }) }, [SP.AppIcons ? SP.AppIcons.el('grades', 18) : null, h('span', { text: '➕ Графа оцінок' })]) : null,
            extraCols.length ? h('button', { type: 'button', class: 'btn btn-small gc-toggle' + (uiState.showGradeCols ? ' is-on' : ''), text: (uiState.showGradeCols ? '👁 Сховати графи (' : '👁‍🗨 Показати графи (') + extraCols.length + ')', onclick: () => { uiState.showGradeCols = !uiState.showGradeCols; refresh(); } }) : null,
            badge('badge-DONE', 'Якість знань: ' + activeStats.qualityPct + '%'),
            badge('badge-IN_PROGRESS', 'Середній бал: ' + activeStats.avg)
          ])
        ]),
        h('div', { class: 'smart-quick-add-bar', style: 'grid-template-columns: 2fr 1fr auto;' }, [
          newStName,
          newStGroup,
          h('button', {
            type: 'button', class: 'btn btn-small btn-primary', text: '➕ Додати студента до відомості',
            onclick: () => {
              const nm = newStName.value.trim();
              if (!nm) { toast('Введіть прізвище та ім’я студента', true); return; }
              pushGradeUndo('додавання студента');
              const emptyGrades = {};
              DISCIPLINES.forEach((d) => { emptyGrades[d.id] = { m1: 82, lab: 84, m2: 82, final: 83, note: '' }; });
              data.students.push({ id: SP.newId('st-'), name: nm.slice(0, 80), group: newStGroup.value.trim() || 'К-41', email: '', attendance: 92, grades: emptyGrades });
              saveStore('Студента «' + nm + '» додано до журналу! 🎓');
              refresh();
            }
          })
        ]),
        h('div', { class: 'smart-table-scroll' }, [
          h('table', { class: 'smart-table is-zebra is-gridlines' }, [
            h('thead', {}, [
              h('tr', {}, [
                h('th', { text: '№' }),
                h('th', { text: 'Студент та група' }),
                h('th', { text: 'М1' }),
                h('th', { text: 'Лаб.' }),
                h('th', { text: 'М2' }),
                ...shownCols.map((col) => GC.header(data, activeCourse, col, visibleStudents, gcSaved)),
                h('th', { text: 'Підсумок' }),
                h('th', { text: 'ECTS' }),
                h('th', { text: 'Коментар викладача' }),
                h('th', { text: 'Дії' })
              ])
            ]),
            tbody,
            visibleStudents.length ? h('tfoot', {}, [h('tr', { class: 'gc-avg-row' }, (() => {
              const avgOf = (f) => { const v = visibleStudents.map((x) => x.grades[activeCourse.id][f]).filter((n) => n !== null && n !== undefined && n !== ''); return v.length ? (v.reduce((a, b) => a + Number(b), 0) / v.length).toFixed(1) : '—'; };
              return [h('td', {}), h('td', { text: 'Середнє по ' + visibleStudents.length + ' студ.' }), h('td', { text: avgOf('m1') }), h('td', { text: avgOf('lab') }), h('td', { text: avgOf('m2') })]
                .concat(shownCols.map((col) => h('td', { style: '--gc:' + col.color, class: 'gc-td', text: GC.stats(data, col, visibleStudents).avg })))
                .concat([h('td', { text: avgOf('final') }), h('td', { text: 'Якість ' + activeStats.qualityPct + '%' }), h('td', {}), h('td', {})]);
            })())]) : null
          ])
        ])
      ]));
      if (SP.TeacherLms) tabContentPane.appendChild(SP.TeacherLms.buildGradeToolsPanel(data, { course: activeCourse, onSaved: (msg) => { saveStore(msg); refresh(); } }));
    }

    /* ======================================================================
       РОЗДІЛ 3: ПРИЗНАЧЕННЯ ТЕСТУВАНЬ, КОНТРОЛЬНИХ РОБІТ, ЗАВДАНЬ ТА ФАЙЛІВ
       ====================================================================== */
    else if (uiState.subTab === 'assignments') {
      const editingMat = uiState.editingMaterialId
        ? data.materials.find((m) => m.id === uiState.editingMaterialId)
        : null;

      // Інтерактивний запуск тесту / КР із таймером та автооцінюванням ECTS
      const openInteractiveTestRunner = (mat) => {
        const qs = (Array.isArray(mat.questions) && mat.questions.length) ? mat.questions : [
          { q: 'Скільки рівнів має еталонна модель взаємодії відкритих систем ISO/OSI?', opts: ['4 рівні', '5 рівнів', '7 рівнів', '8 рівнів'], correct: 2 },
          { q: 'Який протокол транспортного рівня гарантує надійну доставку пакетів?', opts: ['UDP', 'TCP', 'ICMP', 'ARP'], correct: 1 },
          { q: 'Скільки придатних хостів містить IPv4-підмережа з маскою /24?', opts: ['256', '254', '126', '510'], correct: 1 }
        ];
        let qIdx = 0;
        let remain = Math.max(60, (Number(mat.durationMin) || 25) * 60);
        const answers = new Array(qs.length).fill(-1);
        const overlay = h('div', { class: 'slides-viewer-overlay', role: 'dialog', 'aria-label': 'Онлайн-тестування: ' + mat.title });
        const bodyBox = h('div', { class: 'test-runner-card' });
        const timerLbl = h('span', { class: 'slides-viewer-timer', text: '⏱️ ' + formatHms(remain) });
        const tid = global.setInterval(() => {
          remain = Math.max(0, remain - 1);
          timerLbl.textContent = '⏱️ ' + formatHms(remain);
          if (remain === 0) { global.clearInterval(tid); renderSummary(); }
        }, 1000);
        const closeRunner = () => { global.clearInterval(tid); if (overlay.parentNode) overlay.parentNode.removeChild(overlay); };

        function renderSummary() {
          global.clearInterval(tid);
          let right = 0;
          qs.forEach((item, i) => { if (answers[i] === item.correct) right++; });
          const score = Math.round((right / qs.length) * 100);
          const ects = score >= 90 ? 'A (Відмінно)' : score >= 82 ? 'B (Добре)' : score >= 74 ? 'C (Добре)' : score >= 60 ? 'D–E (Задовільно)' : 'FX (Потрібне доопрацювання)';
          if (score >= 74) SP.DOM.fireConfetti(1600);
          bodyBox.textContent = '';
          bodyBox.appendChild(h('h2', { style: 'margin:0 0 8px;', text: '🏁 Результат тестування' }));
          bodyBox.appendChild(h('div', { style: 'font-size:2.2rem; font-weight:900; color:var(--primary); margin:8px 0;', text: score + ' / 100 балів • ' + ects }));
          bodyBox.appendChild(h('p', { style: 'color:var(--muted); margin:0 0 14px;', text: 'Правильних відповідей: ' + right + ' з ' + qs.length + ' • Робота: «' + mat.title + '»' }));
          bodyBox.appendChild(h('div', { style: 'display:flex; flex-direction:column; gap:6px; max-height:240px; overflow:auto; margin-bottom:14px;' }, qs.map((item, i) => {
            const ok = answers[i] === item.correct;
            return h('div', { style: 'padding:8px 10px; border-radius:8px; border:1px solid ' + (ok ? '#16a34a' : '#dc2626') + '; font-size:0.84rem;' }, [
              h('strong', { text: (ok ? '✅ ' : '❌ ') + (i + 1) + '. ' + item.q }),
              h('div', { style: 'font-size:0.78rem; color:var(--muted); margin-top:2px;', text: 'Правильна відповідь: ' + item.opts[item.correct] })
            ]);
          })));
          bodyBox.appendChild(h('button', { type: 'button', class: 'btn btn-primary', text: '✕ Завершити та повернутися', onclick: closeRunner }));
        }

        function renderQ() {
          const item = qs[qIdx];
          bodyBox.textContent = '';
          bodyBox.appendChild(h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;' }, [
            badge('badge-IN_PROGRESS', 'Питання ' + (qIdx + 1) + ' з ' + qs.length),
            timerLbl
          ]));
          bodyBox.appendChild(h('h3', { style: 'margin:0 0 14px; font-size:1.18rem;', text: item.q }));
          bodyBox.appendChild(h('div', { style: 'display:flex; flex-direction:column; gap:8px; margin-bottom:16px;' }, item.opts.map((opt, oi) =>
            h('button', {
              type: 'button',
              class: 'test-runner-opt' + (answers[qIdx] === oi ? ' selected' : ''),
              text: String.fromCharCode(65 + oi) + ') ' + opt,
              onclick: () => { answers[qIdx] = oi; renderQ(); }
            })
          )));
          bodyBox.appendChild(h('div', { style: 'display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;' }, [
            h('button', { type: 'button', class: 'btn btn-small', text: '← Назад', disabled: qIdx === 0, onclick: () => { qIdx = Math.max(0, qIdx - 1); renderQ(); } }),
            qIdx < qs.length - 1
              ? h('button', { type: 'button', class: 'btn btn-small btn-primary', text: 'Наступне питання →', onclick: () => { qIdx++; renderQ(); } })
              : h('button', { type: 'button', class: 'btn btn-small btn-celebrate', text: '✅ Завершити і перевірити', onclick: renderSummary }),
            h('button', { type: 'button', class: 'btn btn-small btn-danger', text: '✕ Закрити', onclick: closeRunner })
          ]));
        }

        overlay.appendChild(h('div', { style: 'flex:1; display:flex; align-items:center; justify-content:center; padding:20px;' }, [bodyBox]));
        renderQ();
        doc.body.appendChild(overlay);
      };

      const addQuestionToMat = (mat) => {
        const qText = global.prompt('Текст питання для тесту / КР:');
        if (!qText || !qText.trim()) return;
        const o1 = global.prompt('Варіант A:', '') || 'Варіант A';
        const o2 = global.prompt('Варіант B:', '') || 'Варіант B';
        const o3 = global.prompt('Варіант C:', '') || 'Варіант C';
        const o4 = global.prompt('Варіант D:', '') || 'Варіант D';
        const corrNum = Math.max(1, Math.min(4, Number(global.prompt('Номер правильної відповіді (1=A, 2=B, 3=C, 4=D):', '1')) || 1)) - 1;
        mat.questions = Array.isArray(mat.questions) ? mat.questions : [];
        mat.questions.push({ q: qText.trim(), opts: [o1, o2, o3, o4], correct: corrNum });
        saveStore('Питання додано до тесту («' + mat.questions.length + '» шт.)! ❓');
        refresh();
      };

      const exportMatToWord = (mat, cObj) => {
        if (!SP.WordProcessor || !SP.WordProcessor.createDocument) return;
        const qs = (Array.isArray(mat.questions) && mat.questions.length) ? mat.questions : [];
        const qsHtml = qs.length
          ? '<h3>Тестові завдання:</h3><ol>' + qs.map((item) => '<li><b>' + item.q + '</b><br>A) ' + item.opts[0] + ' &nbsp; B) ' + item.opts[1] + ' &nbsp; C) ' + item.opts[2] + ' &nbsp; D) ' + item.opts[3] + '</li>').join('') + '</ol>'
          : '<h3>Завдання до виконання:</h3><p>' + (mat.description || '...') + '</p>';
        const html = '<p style="text-align:center"><b>ЦИКЛОВА КОМІСІЯ СПЕЦІАЛЬНОСТІ «КОМП’ЮТЕРНІ НАУКИ» (F3)</b></p>' +
          '<h2 style="text-align:center">' + mat.type.toUpperCase() + '</h2>' +
          '<p><b>Назва:</b> ' + mat.title + '<br><b>Дисципліна:</b> «' + cObj.title + '» • <b>Групи:</b> ' + mat.group + '<br><b>Регламент:</b> ' + (mat.durationMin || 45) + ' хв • <b>Дедлайн:</b> ' + SP.Validator.formatDate(mat.dueDate) + '</p>' +
          (mat.topic ? '<p><b>Тема:</b> ' + mat.topic + '</p>' : '') + qsHtml +
          '<p><b>Вимоги до звітності:</b> ' + (mat.reportReq || 'Письмовий звіт / протокол') + '</p>' +
          '<p><br></p><p>Викладач _______________ ' + prof.fullName + '</p>';
        SP.WordProcessor.createDocument(mat.type + ' — ' + mat.title, html, true);
        toast('Бланк тесту / КР відкрито у StudyPlanner Word! 📘', false);
      };

      const testsCnt = data.materials.filter((m) => m.type === 'Тестування' || m.type === 'Контрольна робота').length;
      const withFilesCnt = data.materials.filter((m) => Boolean(m.fileName || m.externalUrl)).length;
      const totalQuestionsCnt = data.materials.reduce((s, m) => s + (Array.isArray(m.questions) ? m.questions.length : 0), 0);

      tabContentPane.appendChild(h('div', { class: 'portfolio-mini-metrics', style: 'margin-bottom:14px;' }, [
        h('div', { class: 'p-mini-stat' }, [h('strong', { text: String(data.materials.length) }), h('span', { text: 'Усього публікацій' })]),
        h('div', { class: 'p-mini-stat' }, [h('strong', { text: String(testsCnt) }), h('span', { text: 'Тестів та КР' })]),
        h('div', { class: 'p-mini-stat' }, [h('strong', { text: String(withFilesCnt) }), h('span', { text: 'Із файлами / формами' })]),
        h('div', { class: 'p-mini-stat' }, [h('strong', { text: String(totalQuestionsCnt) + ' пит.' }), h('span', { text: 'Інтерактивних питань' })])
      ]));

      const mTopic = h('input', { type: 'text', value: editingMat ? (editingMat.topic || '') : '', placeholder: 'Тема / Модуль (напр.: Модуль 3. Маршрутизація в IP-мережах)...' });
      const mTitle = h('input', { type: 'text', value: editingMat ? editingMat.title : '', placeholder: 'Назва тестування, контрольної роботи або завдання *...' });
      const mCourseSel = h('select', {}, DISCIPLINES.map((d) =>
        h('option', { value: d.id, text: d.icon + ' ' + d.title, selected: editingMat ? editingMat.courseId === d.id : d.id === activeCourse.id })
      ));
      const mType = h('select', {}, [
        'Тестування',
        'Контрольна робота',
        'Завдання зі звітністю',
        'Лабораторна робота',
        'Методичні матеріали'
      ].map((tp) => h('option', { value: tp, text: tp, selected: editingMat ? editingMat.type === tp : false })));

      const mDur = h('input', { type: 'number', min: '5', max: '180', value: editingMat ? String(editingMat.durationMin || 45) : '45' });
      const mGroup = h('input', { type: 'text', value: editingMat ? editingMat.group : 'К-41, КН-31', placeholder: 'Групи...' });
      const mDate = h('input', { type: 'date', value: editingMat ? editingMat.dueDate : SP.shiftIsoDate(SP.todayISO(), 5) });
      const mTime = h('input', { type: 'time', value: editingMat ? (editingMat.dueTime || '13:15') : '13:15' });
      const mReport = h('input', { type: 'text', value: editingMat ? (editingMat.reportReq || '') : 'Протокол тестування / Звіт у форматі PDF', placeholder: 'Форма звітності студента...' });
      const mExtUrl = h('input', { type: 'url', value: editingMat ? (editingMat.externalUrl || '') : '', placeholder: 'Посилання (Google Форма тесту, Classroom, Google Диск)...' });
      const mDesc = h('textarea', { style: 'min-height:78px;', placeholder: 'Детальний опис завдання, критерії оцінювання, варіанти...' });
      mDesc.value = editingMat ? (editingMat.description || '') : '';

      const applyPreset = (type, dur, title, desc, rep) => {
        mType.value = type; mDur.value = String(dur); mTitle.value = title; mDesc.value = desc; mReport.value = rep;
        mTitle.focus({ preventScroll: true });
        toast('Шаблон «' + type + '» підставлено у форму ✨', false);
      };

      let pickedFileName = editingMat ? (editingMat.fileName || '') : '';
      let pickedFileSize = editingMat ? (editingMat.fileSize || '') : '';
      let pickedDataUrl = editingMat ? (editingMat.fileDataUrl || '') : '';

      const fileBadgeInfo = h('span', {
        style: 'font-size:0.82rem; color:var(--primary); font-weight:750;',
        text: pickedFileName ? ('📎 Прикріплено: ' + pickedFileName + (pickedFileSize ? ' (' + pickedFileSize + ')' : '')) : 'Локальний файл не обрано (до 2 МБ)'
      });
      const fileInp = h('input', { type: 'file', style: 'display:none;' });
      fileInp.addEventListener('change', () => {
        const f = fileInp.files && fileInp.files[0];
        if (!f) return;
        pickedFileName = f.name;
        pickedFileSize = Math.max(1, Math.round(f.size / 1024)) + ' КБ';
        fileBadgeInfo.textContent = '📎 Обрано: ' + pickedFileName + ' (' + pickedFileSize + ')';
        if (f.size <= 1.8 * 1024 * 1024) {
          const reader = new FileReader();
          reader.onload = (ev) => { pickedDataUrl = ev.target.result; };
          reader.readAsDataURL(f);
        }
      });

      const saveAssignment = () => {
        const tVal = mTitle.value.trim();
        if (!tVal) { toast('Введіть назву тестування, контрольної або завдання', true); mTitle.focus({ preventScroll: true }); return; }
        const payload = {
          topic: mTopic.value.trim() || 'Поточна тема курсу',
          title: tVal,
          courseId: mCourseSel.value,
          type: mType.value,
          durationMin: Math.max(5, Number(mDur.value) || 45),
          reportReq: mReport.value.trim(),
          group: mGroup.value.trim() || 'Усі групи F3',
          dueDate: mDate.value || SP.todayISO(),
          dueTime: mTime.value || '23:59',
          externalUrl: mExtUrl.value.trim(),
          description: mDesc.value.trim(),
          fileName: pickedFileName,
          fileSize: pickedFileSize,
          fileDataUrl: pickedDataUrl
        };

        if (editingMat) {
          Object.assign(editingMat, payload);
          uiState.editingMaterialId = null;
          saveStore('Публікацію та терміни успішно оновлено! ✏️');
        } else {
          data.materials.unshift(Object.assign({ id: SP.newId('mat-'), pinned: true, questions: [] }, payload));
          SP.DOM.fireConfetti(1400);
          saveStore('Призначено нову публікацію («' + payload.type + '»)! 🚀');
        }
        refresh();
      };

      tabContentPane.appendChild(h('section', { id: 'teacher-assign-editor', class: 'panel' }, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;' }, [
          h('h3', { style: 'margin:0;', text: editingMat ? '✏️ Редагування тестування, КР, файлів та термінів' : '🧪 Центр призначення тестувань, контрольних робіт та завдань' }),
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            text: '📝 Створити тест у Google Формах ↗',
            onclick: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openExternalSafe('https://docs.google.com/forms/create'); }
          })
        ]),
        h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px;' }, [
          h('span', { style: 'font-size:0.78rem; font-weight:800; color:var(--muted); align-self:center;', text: '⚡ Швидкі шаблони:' }),
          h('button', { type: 'button', class: 'smart-chip-toggle', text: '⚡ Бліц-тест (15 хв)', onclick: () => applyPreset('Тестування', 15, 'Експрес-тестування з поточної теми (' + activeCourse.code + ')', '10 тестових питань на закріплення базових понять.', 'Автоматичний протокол балів') }),
          h('button', { type: 'button', class: 'smart-chip-toggle', text: '📝 Модульна КР (45 хв)', onclick: () => applyPreset('Контрольна робота', 45, 'Модульна контрольна робота № 2 (' + activeCourse.title + ')', '2 теоретичні питання + 2 практичні задачі за варіантами.', 'Письмова робота / PDF-файл') }),
          h('button', { type: 'button', class: 'smart-chip-toggle', text: '🧪 Лабораторна (80 хв)', onclick: () => applyPreset('Лабораторна робота', 80, 'Лабораторна робота: Практикум (' + activeCourse.code + ')', 'Виконати практичну частину, додати скріншоти та висновки.', 'Звіт у Word / PDF + код') }),
          h('button', { type: 'button', class: 'smart-chip-toggle', text: '🎓 Підсумковий залік (80 хв)', onclick: () => applyPreset('Контрольна робота', 80, 'Підсумковий семестровий контроль (' + activeCourse.title + ')', 'Комплексне завдання за всіма модулями дисципліни.', 'Залікова відомість') })
        ]),
        h('div', { class: 'portfolio-form-grid' }, [
          h('div', { class: 'field' }, [h('label', { text: 'Тема / Навчальний модуль' }), mTopic]),
          h('div', { class: 'field' }, [h('label', { text: 'Назва роботи / публікації *' }), mTitle]),
          h('div', { class: 'field' }, [h('label', { text: 'Дисципліна' }), mCourseSel]),
          h('div', { class: 'field' }, [h('label', { text: 'Вид контролю / публікації' }), mType]),
          h('div', { class: 'field' }, [h('label', { text: 'Регламент часу (хв для таймера)' }), mDur]),
          h('div', { class: 'field' }, [h('label', { text: 'Цільові групи' }), mGroup]),
          h('div', { class: 'field' }, [h('label', { text: 'Термін виконання (дедлайн)' }), mDate]),
          h('div', { class: 'field' }, [h('label', { text: 'Час здачі' }), mTime]),
          h('div', { class: 'field' }, [h('label', { text: 'Вимоги до звітності' }), mReport]),
          h('div', { class: 'field' }, [h('label', { text: 'Посилання (Google Форма / Classroom / Drive)' }), mExtUrl])
        ]),
        h('div', { style: 'display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin:12px 0;' }, [
          h('button', { type: 'button', class: 'btn btn-small', text: '📎 Прикріпити файл / методичку / схему', onclick: () => fileInp.click() }),
          fileInp,
          fileBadgeInfo
        ]),
        mDesc,
        h('div', { style: 'display:flex; gap:10px; flex-wrap:wrap; margin-top:12px;' }, [
          h('button', { type: 'button', class: 'btn btn-primary', text: editingMat ? '💾 Оновити публікацію' : '🚀 Опублікувати завдання / тест', onclick: saveAssignment }),
          editingMat ? h('button', {
            type: 'button', class: 'btn', text: 'Скасувати редагування',
            onclick: () => { uiState.editingMaterialId = null; refresh(); }
          }) : null
        ])
      ]));

      const filterTypes = ['all', 'Тестування', 'Контрольна робота', 'Завдання зі звітністю', 'Лабораторна робота', 'Методичні матеріали'];
      tabContentPane.appendChild(h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px;' }, filterTypes.map((ft) =>
        h('button', {
          type: 'button',
          class: 'smart-chip-toggle' + (uiState.assignCatFilter === ft ? ' active' : ''),
          text: ft === 'all' ? '🗂️ Усі публікації (' + data.materials.length + ')' : ft,
          onclick: () => { uiState.assignCatFilter = ft; refresh(); }
        })
      )));

      const sortedMats = data.materials
        .filter((m) => uiState.assignCatFilter === 'all' || m.type === uiState.assignCatFilter)
        .slice()
        .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

      tabContentPane.appendChild(h('div', { style: 'display:flex; flex-direction:column; gap:12px;' }, sortedMats.map((m) => {
        const cObj = DISCIPLINES.find((d) => d.id === m.courseId) || DISCIPLINES[0];
        const qCount = Array.isArray(m.questions) ? m.questions.length : 0;
        return h('article', { class: 'panel', style: 'margin:0; border-left: 4px solid ' + (m.pinned ? 'var(--primary)' : 'var(--border-hover)') + ';' }, [
          h('div', { style: 'display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap;' }, [
            h('div', { style: 'flex:1; min-width:250px;' }, [
              h('div', { style: 'display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:6px;' }, [
                m.pinned ? badge('badge-DONE', '📌 Закріплено') : null,
                badge('badge-IN_PROGRESS', cObj.icon + ' ' + cObj.title),
                badge('badge-PLANNED', m.type),
                badge('badge-soon', '📅 Термін: ' + SP.Validator.formatDate(m.dueDate) + ' до ' + (m.dueTime || '23:59')),
                m.durationMin ? h('span', { style: 'font-size:0.78rem; font-weight:800; color:var(--primary);', text: '⏱️ ' + m.durationMin + ' хв' }) : null,
                qCount > 0 ? badge('badge-DONE', '❓ ' + qCount + ' пит.') : null
              ]),
              m.topic ? h('div', { style: 'font-size:0.78rem; font-weight:800; color:var(--muted); text-transform:uppercase; margin-bottom:2px;', text: 'Тема: ' + m.topic }) : null,
              h('h3', { style: 'margin:0 0 6px; font-size:1.08rem;', text: m.title }),
              m.description ? h('p', { style: 'margin:0 0 8px; font-size:0.88rem; color:var(--text-secondary);', text: m.description }) : null,
              h('div', { style: 'display:flex; gap:12px; flex-wrap:wrap; font-size:0.8rem;' }, [
                h('span', { style: 'color:var(--muted); font-weight:700;', text: '👥 Групи: ' + m.group }),
                m.reportReq ? h('span', { style: 'color:var(--ok); font-weight:750;', text: '📑 Звітність: ' + m.reportReq }) : null,
                m.fileName ? h('span', { style: 'color:var(--primary); font-weight:800;', text: '📎 Файл: ' + m.fileName }) : null
              ])
            ]),
            h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; align-items:center;' }, [
              h('button', {
                type: 'button',
                class: 'btn btn-small btn-primary',
                title: 'Запустити інтерактивне онлайн-тестування з таймером та автооцінюванням',
                text: '▶️ Пройти тест',
                onclick: () => openInteractiveTestRunner(m)
              }),
              h('button', {
                type: 'button',
                class: 'btn btn-small',
                title: 'Додати тестове питання з варіантами відповідей',
                text: '➕ Питання',
                onclick: () => addQuestionToMat(m)
              }),
              h('button', {
                type: 'button',
                class: 'btn btn-small btn-celebrate',
                title: 'Запустити таймер проведення цього тестування / контрольної в аудиторії',
                text: '⏱️ Таймер (' + (m.durationMin || 45) + ' хв)',
                onclick: () => launchTimedExamMode(m.durationMin || 45, m.type + ': ' + m.title.slice(0, 34))
              }),
              h('button', {
                type: 'button', class: 'btn btn-small', title: 'Сформувати бланк тесту/КР та відкрити у StudyPlanner Word', text: '📘 У Word',
                onclick: () => exportMatToWord(m, cObj)
              }),
              h('button', {
                type: 'button', class: 'btn btn-small', title: 'Перенести дедлайн на +3 дні', text: '⏳ +3 дн.',
                onclick: () => { m.dueDate = SP.shiftIsoDate(m.dueDate, 3); saveStore('Термін перенесено на ' + SP.Validator.formatDate(m.dueDate)); refresh(); }
              }),
              h('button', {
                type: 'button', class: 'btn btn-small', title: 'Передати у студентський планувальник завдань', text: '📋 У план студента',
                onclick: () => {
                  if (manager) {
                    manager.createTask({
                      title: '[' + m.type + '] ' + m.title,
                      subject: cObj.title,
                      dueDate: m.dueDate,
                      priority: 'HIGH',
                      status: 'PLANNED',
                      estimatedMinutes: m.durationMin || 45,
                      pinned: Boolean(m.pinned),
                      description: (m.topic ? 'Тема: ' + m.topic + '\n' : '') + (m.description || '') + (m.reportReq ? '\nЗвітність: ' + m.reportReq : ''),
                      tags: ['ЦК-F3', m.type]
                    });
                    toast('Завдання передано у кабінет студента! 📋', false);
                  }
                }
              }),
              (m.fileDataUrl || m.externalUrl) ? h('button', {
                type: 'button', class: 'btn btn-small btn-primary',
                text: m.fileDataUrl ? '📥 Файл' : '🌐 Посилання ↗',
                onclick: () => {
                  if (m.fileDataUrl) {
                    const a = doc.createElement('a'); a.href = m.fileDataUrl; a.download = m.fileName || 'material'; a.click();
                  } else if (m.externalUrl && SP.WorkspaceDock) {
                    SP.WorkspaceDock.openExternalSafe(m.externalUrl);
                  }
                }
              }) : null,
              h('button', {
                type: 'button',
                class: 'table-icon-action' + (m.pinned ? ' is-pinned-btn' : ''),
                title: m.pinned ? 'Відкріпити публікацію' : 'Закріпити вгорі списку',
                text: '📌',
                onclick: () => { m.pinned = !m.pinned; saveStore(m.pinned ? 'Публікацію закріплено 📌' : 'Закріплення знято'); refresh(); }
              }),
              h('button', {
                type: 'button', class: 'table-icon-action', title: 'Редагувати опис, файли та терміни', text: '✏️',
                onclick: () => {
                  uiState.editingMaterialId = m.id;
                  refresh();
                  global.requestAnimationFrame(() => {
                    const ed = doc.getElementById('teacher-assign-editor');
                    if (ed && ed.scrollIntoView) ed.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                  });
                }
              }),
              h('button', {
                type: 'button', class: 'table-icon-action danger', title: 'Видалити публікацію', text: '🗑️',
                onclick: () => { data.materials = data.materials.filter((x) => x.id !== m.id); saveStore('Публікацію видалено'); refresh(); }
              })
            ])
          ])
        ]);
      })));
    }

    /* ======================================================================
       РОЗДІЛ 4: ЗАПРОШЕННЯ НА КОНФЕРЕНЦІЇ, ОЛІМПІАДИ ТА ЗВІТНІСТЬ З ПРАКТИКИ
       ====================================================================== */
    else if (uiState.subTab === 'events') {
      // 4.1 Блок Конференцій, Олімпіад та Конкурсів
      const editEv = uiState.editingEventId ? data.eventsAndOlympiads.find((x) => x.id === uiState.editingEventId) : null;
      const evCat = h('select', {}, [
        'Всеукраїнська олімпіада',
        'Науково-практична конференція',
        'ІТ-Хакатон / Конкурс проєктів',
        'Фаховий семінар ЦК'
      ].map((c) => h('option', { value: c, text: c, selected: editEv ? editEv.category === c : false })));
      const evTitle = h('input', { type: 'text', value: editEv ? editEv.title : '', placeholder: 'Назва конференції, олімпіади або конкурсу *...' });
      const evDate = h('input', { type: 'date', value: editEv ? editEv.date : SP.shiftIsoDate(SP.todayISO(), 7) });
      const evTime = h('input', { type: 'time', value: editEv ? editEv.time : '11:00' });
      const evLoc = h('input', { type: 'text', value: editEv ? editEv.location : 'Кабінет № 55 / Google Meet', placeholder: 'Місце проведення...' });
      const evPart = h('input', { type: 'text', value: editEv ? editEv.participants : 'Студенти груп К-41, КН-31', placeholder: 'Запрошені студенти або групи...' });
      const evLink = h('input', { type: 'url', value: editEv ? (editEv.link || '') : 'https://meet.google.com/new', placeholder: 'Посилання на реєстрацію або Meet...' });
      const evDesc = h('textarea', { style: 'min-height:66px;', placeholder: 'Умови участі, напрями секцій або вимоги до тез...' });
      evDesc.value = editEv ? (editEv.description || '') : '';

      tabContentPane.appendChild(h('section', { class: 'panel', style: 'margin-bottom:18px;' }, [
        h('h3', { style: 'margin:0 0 12px;', text: editEv ? '✏️ Редагування заходу / запрошення' : '🏆 Запросити студентів на наукову конференцію, олімпіаду або хакатон' }),
        h('div', { class: 'portfolio-form-grid' }, [
          h('div', { class: 'field' }, [h('label', { text: 'Категорія заходу' }), evCat]),
          h('div', { class: 'field', style: 'grid-column: span 2;' }, [h('label', { text: 'Назва конференції / олімпіади *' }), evTitle]),
          h('div', { class: 'field' }, [h('label', { text: 'Дата проведення' }), evDate]),
          h('div', { class: 'field' }, [h('label', { text: 'Час початку' }), evTime]),
          h('div', { class: 'field' }, [h('label', { text: 'Локація / Формат' }), evLoc]),
          h('div', { class: 'field' }, [h('label', { text: 'Запрошені учасники' }), evPart]),
          h('div', { class: 'field' }, [h('label', { text: 'Посилання (Meet / Форма реєстрації)' }), evLink])
        ]),
        h('div', { style: 'margin-top:10px;' }, [evDesc]),
        h('div', { style: 'display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;' }, [
          h('button', {
            type: 'button',
            class: 'btn btn-primary',
            text: editEv ? '💾 Зберегти зміни' : '📨 Створити та опублікувати запрошення',
            onclick: () => {
              if (!evTitle.value.trim()) { toast('Введіть назву олімпіади або конференції', true); return; }
              const obj = {
                category: evCat.value,
                title: evTitle.value.trim(),
                date: evDate.value || SP.todayISO(),
                time: evTime.value || '10:00',
                location: evLoc.value.trim() || 'Кабінет № 55',
                participants: evPart.value.trim() || 'Студенти КН',
                link: evLink.value.trim(),
                description: evDesc.value.trim()
              };
              if (editEv) {
                Object.assign(editEv, obj);
                uiState.editingEventId = null;
                saveStore('Захід оновлено!');
              } else {
                data.eventsAndOlympiads.unshift(Object.assign({ id: SP.newId('evn-'), pinned: true }, obj));
                SP.DOM.fireConfetti(1400);
                saveStore('Офіційне запрошення на захід створено! 🏆');
              }
              refresh();
            }
          }),
          editEv ? h('button', { type: 'button', class: 'btn', text: 'Скасувати', onclick: () => { uiState.editingEventId = null; refresh(); } }) : null
        ]),

        h('div', { style: 'display:flex; flex-direction:column; gap:10px; margin-top:16px;' }, data.eventsAndOlympiads.map((ev) => {
          const inviteText = '🏆 ЗАПРОШЕННЯ (' + ev.category + ')\n«' + ev.title + '»\n📅 Дата: ' + SP.Validator.formatDate(ev.date) + ' о ' + ev.time + '\n📍 Місце: ' + ev.location + '\n👥 Учасники: ' + ev.participants + (ev.link ? '\n🔗 Посилання: ' + ev.link : '') + '\nОрганізатор: голова ЦК Солонинко Н. М.';
          return h('div', { class: 'meet-item-card', style: 'border-left:4px solid var(--ok);' }, [
            h('div', { style: 'flex:1; min-width:240px;' }, [
              h('div', { style: 'display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:4px;' }, [
                badge('badge-DONE', '🏆 ' + ev.category),
                badge('badge-IN_PROGRESS', '📅 ' + SP.Validator.formatDate(ev.date) + ' о ' + ev.time),
                h('span', { style: 'font-size:0.78rem; color:var(--muted); font-weight:700;', text: '📍 ' + ev.location })
              ]),
              h('strong', { style: 'display:block; font-size:0.98rem; margin-bottom:3px;', text: ev.title }),
              ev.description ? h('p', { style: 'margin:0 0 4px; font-size:0.84rem; color:var(--text-secondary);', text: ev.description }) : null,
              h('div', { style: 'font-size:0.79rem; color:var(--primary); font-weight:750;', text: '👥 Запрошені: ' + ev.participants })
            ]),
            h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, [
              h('button', {
                type: 'button', class: 'btn btn-small btn-primary', text: '✉️ Надіслати запрошення (Gmail)',
                onclick: () => {
                  if (SP.WorkspaceDock) SP.WorkspaceDock.openGmailQuickModal('', 'Запрошення: ' + ev.title, inviteText);
                }
              }),
              h('button', {
                type: 'button', class: 'btn btn-small', text: '📋 Копіювати запрошення',
                onclick: () => SP.DOM.copyText(inviteText).then(() => toast('Текст запрошення скопійовано!', false))
              }),
              h('button', {
                type: 'button', class: 'table-icon-action', text: '✏️',
                onclick: () => { uiState.editingEventId = ev.id; refresh(); }
              }),
              h('button', {
                type: 'button', class: 'table-icon-action danger', text: '🗑️',
                onclick: () => { data.eventsAndOlympiads = data.eventsAndOlympiads.filter((x) => x.id !== ev.id); saveStore('Захід видалено'); refresh(); }
              })
            ])
          ]);
        }))
      ]));

      // 4.2 Блок Звітності з практики студентів
      const pStName = h('input', { type: 'text', placeholder: 'Прізвище та ім’я студента *...' });
      const pGroup = h('input', { type: 'text', value: 'К-41', placeholder: 'Група...' });
      const pType = h('select', {}, [
        'Навчальна практика з ІТ та мереж',
        'Технологічна практика',
        'Переддипломна практика'
      ].map((t) => h('option', { value: t, text: t })));
      const pBase = h('input', { type: 'text', value: 'ІТ-лабораторія (каб. № 55)', placeholder: 'База практики / Підприємство...' });
      const pScore = h('input', { type: 'number', min: '0', max: '100', value: '92', placeholder: 'Бал' });
      const pComment = h('input', { type: 'text', placeholder: 'Висновок керівника практики / зауваження до звіту...' });

      let prcFileName = '';
      let prcDataUrl = '';
      const prcFileInp = h('input', { type: 'file', style: 'display:none;' });
      const prcFileLbl = h('span', { style: 'font-size:0.8rem; color:var(--muted);', text: 'Файл звіту не прикріплено' });
      prcFileInp.addEventListener('change', () => {
        const f = prcFileInp.files && prcFileInp.files[0];
        if (!f) return;
        prcFileName = f.name;
        prcFileLbl.textContent = '📎 ' + prcFileName;
        if (f.size <= 1.8 * 1024 * 1024) {
          const rd = new FileReader();
          rd.onload = (e) => { prcDataUrl = e.target.result; };
          rd.readAsDataURL(f);
        }
      });

      tabContentPane.appendChild(h('section', { class: 'smart-table-shell' }, [
        h('div', { class: 'smart-table-toolbar' }, [
          h('div', { class: 'smart-toolbar-left' }, [
            h('span', { class: 'smart-table-badge', text: '📑 Звітність з практики' }),
            h('strong', { style: 'font-size:0.95rem;', text: 'Реєстр щоденників, характеристик та звітів із практики студентів' })
          ]),
          h('button', {
            type: 'button',
            class: 'btn btn-small',
            text: '📊 Вивантажити реєстр практики (.CSV)',
            onclick: () => {
              const esc = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
              const rows = [['№', 'Студент', 'Група', 'Вид практики', 'База практики', 'Бал', 'Статус', 'Коментар'].map(esc).join(';')];
              data.practiceReports.forEach((pr, idx) => {
                rows.push([idx + 1, pr.studentName, pr.group, pr.practiceType, pr.baseCompany, pr.score, pr.status, pr.comment || ''].map(esc).join(';'));
              });
              SP.DOM.downloadFile('\uFEFF' + rows.join('\r\n'), 'zvitnist-praktyka-f3.csv', 'text/csv;charset=utf-8');
              toast('Звітність з практики вивантажено у CSV!', false);
            }
          })
        ]),
        h('div', { style: 'padding:14px 16px; border-bottom:1px solid var(--border); background:var(--surface-card);' }, [
          h('div', { style: 'display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:8px; margin-bottom:8px;' }, [
            pStName, pGroup, pType, pBase, pScore, pComment
          ]),
          h('div', { style: 'display:flex; align-items:center; gap:10px; flex-wrap:wrap;' }, [
            h('button', { type: 'button', class: 'btn btn-small', text: '📎 Прикріпити скан / PDF звіту', onclick: () => prcFileInp.click() }),
            prcFileInp,
            prcFileLbl,
            h('button', {
              type: 'button',
              class: 'btn btn-small btn-primary',
              text: '➕ Додати звіт із практики',
              onclick: () => {
                if (!pStName.value.trim()) { toast('Введіть прізвище та ім’я студента', true); return; }
                data.practiceReports.unshift({
                  id: SP.newId('prc-'),
                  studentName: pStName.value.trim(),
                  group: pGroup.value.trim() || 'К-41',
                  practiceType: pType.value,
                  baseCompany: pBase.value.trim() || 'Каб. № 55',
                  submittedDate: SP.todayISO(),
                  score: Math.max(0, Math.min(100, Number(pScore.value) || 90)),
                  status: 'Прийнято',
                  fileName: prcFileName || 'Zvit_Praktyka.pdf',
                  fileDataUrl: prcDataUrl,
                  comment: pComment.value.trim()
                });
                saveStore('Звіт із практики зареєстровано! 📑');
                refresh();
              }
            })
          ])
        ]),
        h('div', { class: 'smart-table-scroll' }, [
          h('table', { class: 'smart-table is-zebra' }, [
            h('thead', {}, [
              h('tr', {}, [
                h('th', { text: 'Студент / Група' }),
                h('th', { text: 'Вид та база практики' }),
                h('th', { text: 'Файл звітності' }),
                h('th', { text: 'Оцінка' }),
                h('th', { text: 'Статус перевірки' }),
                h('th', { text: 'Дії' })
              ])
            ]),
            h('tbody', {}, data.practiceReports.map((pr) => {
              const stSel = h('select', { class: 'smart-pill-select' }, [
                'Прийнято (Відмінно)',
                'Прийнято',
                'На перевірці',
                'На доопрацюванні'
              ].map((s) => h('option', { value: s, text: s, selected: pr.status === s })));
              stSel.addEventListener('change', () => { pr.status = stSel.value; saveStore('Статус звіту оновлено'); });

              const scInp = h('input', { type: 'number', min: '0', max: '100', class: 'grade-num-input score-input', value: String(pr.score) });
              scInp.addEventListener('change', () => { pr.score = Math.max(0, Math.min(100, Number(scInp.value) || 0)); saveStore('Оцінку за практику збережено'); });

              return h('tr', { class: 'smart-row' }, [
                h('td', { 'data-label': 'Студент' }, [
                  h('strong', { text: pr.studentName }),
                  h('div', { style: 'font-size:0.75rem; color:var(--muted);', text: 'Група ' + pr.group + ' • ' + SP.Validator.formatDate(pr.submittedDate) })
                ]),
                h('td', { 'data-label': 'Практика' }, [
                  h('div', { style: 'font-weight:750;', text: pr.practiceType }),
                  h('div', { style: 'font-size:0.76rem; color:var(--muted);', text: '🏢 ' + pr.baseCompany + (pr.comment ? ' • ' + pr.comment : '') })
                ]),
                h('td', { 'data-label': 'Файл' }, [
                  pr.fileDataUrl
                    ? h('button', {
                        type: 'button', class: 'btn btn-small', text: '📥 ' + (pr.fileName || 'Звіт'),
                        onclick: () => { const a = doc.createElement('a'); a.href = pr.fileDataUrl; a.download = pr.fileName || 'practice-report'; a.click(); }
                      })
                    : h('span', { style: 'font-size:0.82rem; color:var(--primary); font-weight:750;', text: '📎 ' + (pr.fileName || 'Подано паперово') })
                ]),
                h('td', { 'data-label': 'Бал' }, [scInp]),
                h('td', { 'data-label': 'Статус' }, [stSel]),
                h('td', { 'data-label': 'Дії' }, [
                  h('button', {
                    type: 'button', class: 'table-icon-action danger', text: '🗑️',
                    onclick: () => { data.practiceReports = data.practiceReports.filter((x) => x.id !== pr.id); saveStore('Запис видалено'); refresh(); }
                  })
                ])
              ]);
            }))
          ])
        ])
      ]));
    }

    /* ======================================================================
       РОЗДІЛ 5: 3 ФОРМАТИ ГОДИННИКА, ТАЙМЕР ТЕСТУВАННЯ, СЕКУНДОМІР ТА ОБЧИСЛЕННЯ
       ====================================================================== */
    else if (uiState.subTab === 'chrono') {
      const customMinInp = h('input', { type: 'number', min: '1', max: '240', value: '30', style: 'width:84px;' });

      // Вітрина всіх 3 форматів годинника одночасно + вибір активного формату для верхньої шапки
      const threeClocksShowcase = h('section', { class: 'panel', style: 'margin-bottom:18px;' }, [
        h('div', { style: 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;' }, [
          h('div', {}, [
            h('h3', { style: 'margin:0;', text: '🕒 Центр Точного Часу — 3 Формати Годинника (Цифровий, Циферблат, 00:00:00)' }),
            h('span', { style: 'font-size:0.82rem; color:var(--muted);', text: 'Оберіть основний формат відображення у закріпленій панелі кабінету під час проведення пар або тестувань.' })
          ]),
          h('button', {
            type: 'button',
            class: 'btn btn-small' + (isTimerPinned ? ' btn-celebrate' : ' btn-primary'),
            text: isTimerPinned ? '📌 Панель часу закріплена вгорі' : '📌 Закріпити годинник і таймер вгорі',
            onclick: () => { storage.setUiPrefs({ timerPinned: !isTimerPinned }); refresh(); }
          })
        ]),

        h('div', { class: 'three-clocks-grid' }, [
          h('div', {
            class: 'clock-format-card' + (clockFormat === 'digital' ? ' active' : ''),
            onclick: () => { storage.setUiPrefs({ clockFormat: 'digital' }); refresh(); }
          }, [
            badge(clockFormat === 'digital' ? 'badge-DONE' : 'badge-PLANNED', 'Формат 1 • Цифровий табло-годинник'),
            h('div', { id: 'chrono-center-digital', class: 'clock-big-readout', text: now.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) }),
            h('span', { style: 'font-size:0.8rem; color:var(--muted);', text: now.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' }) })
          ]),

          h('div', {
            class: 'clock-format-card' + (clockFormat === 'analog' ? ' active' : ''),
            onclick: () => { storage.setUiPrefs({ clockFormat: 'analog' }); refresh(); }
          }, [
            badge(clockFormat === 'analog' ? 'badge-DONE' : 'badge-PLANNED', 'Формат 2 • Класичний циферблат'),
            buildAnalogClockSvg(now, 128),
            h('span', { style: 'font-size:0.8rem; color:var(--muted);', text: 'Плавний хід годинної, хвилинної та секундної стрілок' })
          ]),

          h('div', {
            class: 'clock-format-card' + (clockFormat === 'hms' ? ' active' : ''),
            onclick: () => { storage.setUiPrefs({ clockFormat: 'hms' }); refresh(); }
          }, [
            badge(clockFormat === 'hms' ? 'badge-DONE' : 'badge-PLANNED', 'Формат 3 • Строгий хронометр 00:00:00'),
            h('div', { id: 'chrono-center-hms', class: 'clock-big-readout clock-mono-hms', text: formatHms(now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) }),
            h('span', { style: 'font-size:0.8rem; color:var(--muted);', text: 'Ідеальний для іспитів та регламентованих тестів' })
          ])
        ])
      ]);
      tabContentPane.appendChild(threeClocksShowcase);

      // Таймер тестування + Секундомір («Засікати час»)
      const sw = uiState.stopwatch;
      const timerAndStopwatchRow = h('div', { class: 'extra-widgets-grid', style: 'margin-top:0; margin-bottom:18px;' }, [
        h('section', { class: 'panel', style: 'margin:0; text-align:center;' }, [
          h('h3', { style: 'margin:0 0 6px;', text: '⏱️ Таймер проведення тестування, контрольної та пари' }),
          h('div', { style: 'font-size:0.82rem; color:var(--primary); font-weight:800;', text: lt.label }),
          h('div', { id: 'calc-big-timer-readout', class: 'zen-giant-clock', style: 'font-size:3.1rem; margin:8px 0;', text: formatHms(lt.remainSec) }),
          h('div', { style: 'display:flex; gap:8px; justify-content:center; flex-wrap:wrap; margin-bottom:10px;' }, [
            h('button', {
              type: 'button',
              id: 'calc-big-timer-btn',
              class: 'btn btn-small btn-primary',
              text: lt.running ? '⏸️ Зупинити (Пауза)' : (isPausedMidway ? '▶️ Продовжити відлік' : '▶️ Запустити таймер'),
              onclick: () => { toggleLectureTimer(); refresh(); }
            }),
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              text: '🔄 Збити (Скинути)',
              onclick: () => { resetLectureTimer(); refresh(); }
            })
          ]),
          h('div', { style: 'display:flex; gap:6px; justify-content:center; flex-wrap:wrap; margin-bottom:10px;' }, [
            h('button', { type: 'button', class: 'btn btn-small', text: '🧪 Тест 20 хв', onclick: () => { setLectureTimerPreset(20, '20 хв Онлайн-тестування'); refresh(); } }),
            h('button', { type: 'button', class: 'btn btn-small', text: '📝 КР 45 хв', onclick: () => { setLectureTimerPreset(45, '45 хв Контрольна робота'); refresh(); } }),
            h('button', { type: 'button', class: 'btn btn-small', text: '🎓 Пара 80 хв', onclick: () => { setLectureTimerPreset(80, '80 хв Академічна пара'); refresh(); } }),
            h('button', { type: 'button', class: 'btn btn-small', text: '⚡ Бліц 10 хв', onclick: () => { setLectureTimerPreset(10, '10 хв Бліц-опитування'); refresh(); } })
          ]),
          h('div', { style: 'display:flex; gap:6px; justify-content:center; align-items:center;' }, [
            h('span', { style: 'font-size:0.82rem; color:var(--muted);', text: 'Власний час (хв):' }),
            customMinInp,
            h('button', {
              type: 'button', class: 'btn btn-small', text: 'Встановити',
              onclick: () => { setLectureTimerPreset(Number(customMinInp.value) || 30, (customMinInp.value || 30) + ' хв Тестування'); refresh(); }
            })
          ])
        ]),

        h('section', { class: 'panel', style: 'margin:0; text-align:center;' }, [
          h('h3', { style: 'margin:0 0 6px;', text: '🏁 Секундомір — Засікати час (доповіді, захист проєктів)' }),
          h('span', { style: 'font-size:0.8rem; color:var(--muted);', text: 'Точний облік часу виступів на конференціях, олімпіадах і захистах практики' }),
          h('div', { id: 'teacher-stopwatch-readout', class: 'zen-giant-clock clock-mono-hms', style: 'font-size:3.1rem; margin:8px 0;', text: formatStopwatch(sw.elapsedDeci) }),
          h('div', { style: 'display:flex; gap:8px; justify-content:center; flex-wrap:wrap; margin-bottom:10px;' }, [
            h('button', {
              type: 'button',
              id: 'teacher-stopwatch-btn',
              class: 'btn btn-small btn-primary',
              text: sw.running ? '⏸️ Зупинити' : (sw.elapsedDeci > 0 ? '▶️ Продовжити' : '▶️ Засікти час'),
              onclick: toggleStopwatch
            }),
            h('button', {
              type: 'button',
              class: 'btn btn-small btn-celebrate',
              text: '🏁 Інтервал / Коло',
              onclick: () => {
                if (sw.elapsedDeci === 0) return;
                sw.laps.unshift({ num: sw.laps.length + 1, time: formatStopwatch(sw.elapsedDeci) });
                refresh();
              }
            }),
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              text: '🔄 Збити в 00:00:00',
              onclick: () => resetStopwatch(refresh)
            })
          ]),
          sw.laps.length > 0 ? h('div', { style: 'max-height:110px; overflow-y:auto; text-align:left; padding:8px 12px; border-radius:10px; background:var(--surface-card); border:1px solid var(--border); font-size:0.82rem;' },
            sw.laps.map((lp) => h('div', { style: 'display:flex; justify-content:space-between; padding:2px 0;' }, [
              h('span', { text: 'Відсічка № ' + lp.num }),
              h('strong', { style: 'font-family:monospace; color:var(--primary);', text: lp.time })
            ]))
          ) : null
        ])
      ]);
      tabContentPane.appendChild(timerAndStopwatchRow);

      // Інженерні обчислення викладача (Математика + IPv4/CIDR + Системи числення)
      const exprInp = h('input', { type: 'text', placeholder: 'Напр.: (98*5 + 93*6 + 85*4) / 15  або  sqrt(256) + 2^10', style: 'font-family:monospace;' });
      const exprResBox = h('div', { class: 'calc-result-readout', text: '= Готово до обчислень' });
      const runMath = () => {
        try { exprResBox.textContent = '= ' + evaluateMathSafe(exprInp.value); }
        catch (err) { exprResBox.textContent = '⚠️ ' + err.message; }
      };
      exprInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); runMath(); } });

      const ipInp = h('input', { type: 'text', value: '192.168.55.10' });
      const cidrInp = h('input', { type: 'number', min: '8', max: '30', value: '26', style: 'width:86px;' });
      const subnetOut = h('div', { class: 'drawer-card', style: 'margin-top:10px; font-size:0.84rem; line-height:1.55;' });
      const updateSubnet = () => {
        subnetOut.textContent = '';
        const r = calculateIpv4Subnet(ipInp.value, cidrInp.value);
        if (!r.ok) { subnetOut.textContent = '⚠️ ' + r.error; return; }
        subnetOut.appendChild(fragment([
          h('div', {}, [h('strong', { text: 'Маска підмережі: ' }), r.mask]),
          h('div', {}, [h('strong', { text: 'Мережа / Broadcast: ' }), r.network + ' • ' + r.broadcast]),
          h('div', {}, [h('strong', { text: 'Діапазон хостів: ' }), r.range + ' (' + r.hosts + ' вузлів)'])
        ]));
      };
      ipInp.addEventListener('input', updateSubnet);
      cidrInp.addEventListener('input', updateSubnet);
      updateSubnet();

      const decInp = h('input', { type: 'number', min: '0', max: '4294967295', value: '255' });
      const baseOut = h('div', { class: 'drawer-card', style: 'margin-top:10px; font-family:monospace; font-size:0.85rem; line-height:1.6;' });
      const updateBases = () => {
        const n = Math.max(0, Math.floor(Number(decInp.value) || 0));
        baseOut.textContent = '';
        baseOut.appendChild(fragment([
          h('div', { text: 'DEC (10) : ' + n + '   |   OCT (8) : 0o' + n.toString(8) }),
          h('div', { text: 'BIN (2)  : ' + n.toString(2) }),
          h('div', { text: 'HEX (16) : 0x' + n.toString(16).toUpperCase() })
        ]));
      };
      decInp.addEventListener('input', updateBases);
      updateBases();

      tabContentPane.appendChild(h('div', { class: 'analytics-grid' }, [
        h('section', { class: 'analytics-card' }, [
          h('h3', { style: 'margin:0; font-size:1rem;', text: '🧮 Науковий калькулятор формул' }),
          h('div', { style: 'display:flex; gap:6px;' }, [
            exprInp,
            h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '=', onclick: runMath })
          ]),
          exprResBox
        ]),
        h('section', { class: 'analytics-card' }, [
          h('h3', { style: 'margin:0; font-size:1rem;', text: '🌐 Підмережі IPv4 / CIDR («КМ»)' }),
          h('div', { style: 'display:flex; gap:6px; align-items:center;' }, [ipInp, h('strong', { text: '/' }), cidrInp]),
          subnetOut
        ]),
        h('section', { class: 'analytics-card' }, [
          h('h3', { style: 'margin:0; font-size:1rem;', text: '💻 Системи числення («ІНФ» & «ОС»)' }),
          decInp,
          baseOut
        ])
      ]));
    }

    /* ======================================================================
       РОЗДІЛ 6: ТВОРЧА СТУДІЯ ВИКЛАДАЧА (ДОКУМЕНТИ, ТАБЛИЦІ, NOTEPAD & PAINT)
       ====================================================================== */
    else if (uiState.subTab === 'studio' && SP.TeacherStudio) {
      tabContentPane.appendChild(SP.TeacherStudio.buildCreativeStudioTab(storage, {
        onRefresh: refresh,
        activeCourse: activeCourse,
        disciplines: DISCIPLINES,
        onAttachSketch: (pngDataUrl) => {
          data.materials.unshift({
            id: SP.newId('mat-'),
            topic: 'Графічна ілюстрація з дошки Paint',
            title: 'Авторська схема до заняття («' + activeCourse.title + '»)',
            courseId: activeCourse.id,
            type: 'Методичні матеріали',
            durationMin: 45,
            reportReq: 'Опрацювати схему у конспекті',
            group: 'К-41, КН-31',
            dueDate: SP.shiftIsoDate(SP.todayISO(), 3),
            dueTime: '14:00',
            pinned: true,
            fileName: 'Skhema_Paint_F3.png',
            fileSize: 'PNG Схема',
            fileDataUrl: pngDataUrl,
            externalUrl: '',
            description: 'Схема, створена викладачем на інтерактивній графічній дошці Paint у StudyPlanner.'
          });
          saveStore('Схему з Paint опубліковано у розділі завдань та матеріалів! 🎨');
          uiState.subTab = 'assignments';
          refresh();
        }
      }));
    }

    /* ======================================================================
       РОЗДІЛИ 3, 5, 6: РОЗШИРЕНИЙ АРСЕНАЛ ВИКЛАДАЧА (ПЕРЕКЛИЧКА, РУЛЕТКА, БІЛЕТИ, ГРАМОТИ, РОЗКЛАД, ЦК, КАБ. № 55)
       ====================================================================== */
    else if (uiState.subTab === 'calendar' && SP.TeacherCalendar) {
      tabContentPane.appendChild(SP.TeacherCalendar.buildTab(storage, data, { onRefresh: refresh, activeCourse: activeCourse }));
    }
    else if (uiState.subTab === 'pairlog' && SP.PairLog) {
      tabContentPane.appendChild(SP.PairLog.buildTab(storage, data, { activeCourse: activeCourse, onRefresh: refresh }));
    }
    else if (uiState.subTab === 'attendance' && SP.AttendanceJournal) {
      tabContentPane.appendChild(SP.AttendanceJournal.buildTab(storage, data, { disciplines: DISCIPLINES, activeCourse: activeCourse, onRefresh: refresh }));
    }
    else if (uiState.subTab === 'classroom' && SP.TeacherPowerTools) {
      tabContentPane.appendChild(SP.TeacherPowerTools.buildClassroomLiveTab(storage, data, {
        activeCourse: activeCourse,
        onRefresh: refresh
      }));
    }
    else if (uiState.subTab === 'exams' && SP.TeacherPowerTools) {
      tabContentPane.appendChild(SP.TeacherPowerTools.buildExamsProjectsCertsTab(storage, data, {
        disciplines: DISCIPLINES,
        activeCourse: activeCourse,
        onCourseChange: (id) => { uiState.activeCourseId = id; },
        onRefresh: refresh
      }));
    }
    else if (uiState.subTab === 'governance' && SP.TeacherPowerTools) {
      tabContentPane.appendChild(SP.TeacherPowerTools.buildScheduleCommissionCabinetTab(storage, data, {
        disciplines: DISCIPLINES,
        onRefresh: refresh
      }));
    }

    /* ======================================================================
       РОЗДІЛ 10: CLASSROOM, GOOGLE ФОРМИ, MEET, GEMINI, РОЗСИЛКИ, 20 ТЕМ & ПІДТРИМКА
       ====================================================================== */
    else if (uiState.subTab === 'ecosystem' || uiState.subTab === 'settings') {
      if (SP.TeacherStudio) {
        tabContentPane.appendChild(SP.TeacherStudio.buildEcosystemAndFormsTab(storage, {
          disciplines: DISCIPLINES,
          onRefresh: refresh,
          onLaunchTimedTest: launchTimedExamMode
        }));
      }

      const recSel = h('select', {}, [
        h('option', { value: 'Група К-41', text: '👥 Група К-41' }),
        h('option', { value: 'Група КН-31', text: '👥 Група КН-31' }),
        h('option', { value: 'Усі студенти спеціальності F3', text: '🎓 Усі студенти спеціальності F3' }),
        h('option', { value: 'Викладачі ЦК «Комп’ютерні науки»', text: '🏛️ Викладачі циклової комісії' })
      ].concat(data.students.map((s) => h('option', { value: s.name, text: '👤 Студент: ' + s.name }))));

      const msgSubj = h('input', { type: 'text', placeholder: 'Тема оголошення або листа...' });
      const msgBody = h('textarea', { style: 'min-height:92px;', placeholder: 'Оберіть шаблон або введіть власне повідомлення...' });

      tabContentPane.appendChild(h('section', { class: 'panel', style: 'margin-top:16px; margin-bottom:18px;' }, [
        h('h3', { style: 'margin:0 0 8px;', text: '✉️ Швидкі шаблони повідомлень та оголошень викладача' }),
        h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;' }, data.messageTemplates.map((tpl) =>
          h('button', {
            type: 'button', class: 'sample-img-pill', text: tpl.title,
            onclick: () => { msgSubj.value = tpl.subject; msgBody.value = tpl.body; toast('Шаблон підставлено!', false); }
          })
        )),
        h('div', { class: 'portfolio-form-grid', style: 'margin-bottom:8px;' }, [
          h('div', { class: 'field' }, [h('label', { text: 'Отримувач' }), recSel]),
          h('div', { class: 'field' }, [h('label', { text: 'Тема повідомлення' }), msgSubj])
        ]),
        msgBody,
        h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;' }, [
          h('button', {
            type: 'button', class: 'btn btn-small btn-primary', text: '📨 Зафіксувати та надіслати',
            onclick: () => {
              if (!msgBody.value.trim()) { toast('Введіть текст повідомлення', true); return; }
              data.sentMessages.unshift({
                id: SP.newId('smsg-'),
                recipient: recSel.value,
                subject: msgSubj.value.trim() || 'Оголошення ЦК F3',
                body: msgBody.value.trim(),
                sentAt: new Date().toISOString()
              });
              saveStore('Оголошення збережено та надіслано! ✉️');
              refresh();
            }
          }),
          h('button', {
            type: 'button', class: 'btn btn-small', text: '✉️ Відкрити в Gmail ↗',
            onclick: () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openGmailQuickModal('', msgSubj.value, msgBody.value); }
          })
        ])
      ]));

      const scaleOpts = [
        { id: 'compact', label: '📋 Компактний журнал (95%)' },
        { id: 'normal', label: '✨ Стандартний баланс (100%)' },
        { id: 'large', label: '📽️ Збільшений шрифт для аудиторного проєктора (107%)' }
      ];

      tabContentPane.appendChild(h('section', { class: 'panel', style: 'margin-bottom:18px;' }, [
        h('h3', { style: 'margin:0 0 8px;', text: '🎛️ Персоналізація інтерфейсу та 20 тем на смак викладача' }),
        h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;' }, scaleOpts.map((sc) =>
          h('button', {
            type: 'button',
            class: 'btn btn-small' + (fontScale === sc.id ? ' btn-primary' : ''),
            text: sc.label,
            onclick: () => { storage.setUiPrefs({ teacherFontScale: sc.id }); refresh(); }
          })
        )),
        h('div', { style: 'display:flex; gap:8px; flex-wrap:wrap;' }, [
          h('button', { type: 'button', class: 'btn btn-small', text: '👩‍🏫 Тема «Академічний Смарагд ЦК F3»', onclick: () => SP.ThemeEngine.selectTheme('faculty', true) }),
          h('button', { type: 'button', class: 'btn btn-small', text: '🏛️ Тема «Університет Слонова Кістка»', onclick: () => SP.ThemeEngine.selectTheme('ivory', true) }),
          h('button', { type: 'button', class: 'btn btn-small', text: '👑 Тема «Королівський Індиго»', onclick: () => SP.ThemeEngine.selectTheme('royal', true) }),
          h('button', { type: 'button', class: 'btn btn-small', text: '🖼️ Перемкнути Фото / Чистий колір / Градієнт', onclick: () => SP.ThemeEngine.cycleVisualMode() })
        ])
      ]));

      if (SP.TeacherStudio) {
        tabContentPane.appendChild(SP.TeacherStudio.buildSupportAndAuthorBlock(storage, 'Викладач ЦК F3', refresh));
      }
      tabContentPane.appendChild(h('div', { style: 'margin-top:18px;' }, [SP.ThemeEngine.buildThemesShowcase(true)]));
    }

    /* ======================================================================
       РОЗДІЛ 10: СТУДІЯ ПРЕЗЕНТАЦІЙ ВИКЛАДАЧА (СТВОРЕННЯ, ПРИКРІПЛЕННЯ, ПЕРЕГЛЯД)
       ====================================================================== */
    if (uiState.subTab === 'slides') {
      tabContentPane.appendChild(h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:12px;' }, [
        h('div', {}, [
          h('h2', { style: 'margin:0;', text: '📽️ Студія презентацій викладача (Кабінет № 55)' }),
          h('p', { style: 'margin:4px 0 0; font-size:0.86rem; color:var(--muted);', text: 'Створюйте власні лекційні слайди, змінюйте та додавайте текст, прикріплюйте файли .PPTX / .PDF / Google Slides і запускайте повноекранний показ.' })
        ]),
        h('a', { href: '#/slides', class: 'btn btn-small btn-primary', text: '📽️ Відкрити презентації на весь екран (#/slides) ↗' })
      ]));
      if (SP.PresentationsStudio && SP.PresentationsStudio.render) {
        SP.PresentationsStudio.render(tabContentPane, { embedded: true, onRouteRefresh: refresh });
      }
    }

    if (uiState.subTab === 'lms' && SP.TeacherLms) {
      tabContentPane.appendChild(SP.TeacherLms.buildTeacherCenter(storage, data, { onRefresh: refresh, saveTeacher: () => storage.setTeacherData(data) }));
    }
    if (uiState.subTab === 'stats' && SP.TeacherLms) {
      if (SP.SemesterReport) tabContentPane.appendChild(h('div', { class: 'srp-banner' }, [
        SP.AppIcons ? SP.AppIcons.el('stats', 44) : null,
        h('div', {}, [h('strong', { text: 'Звіт за семестр одним кліком' }), h('span', { text: '9 розділів: показники, графіки, дисципліни, групи, ECTS, рейтинг, відвідуваність, зона ризику, LMS і висновки' })]),
        h('button', { type: 'button', class: 'btn btn-primary', text: '📊 Сформувати звіт', onclick: () => SP.SemesterReport.openDialog(storage) })
      ]));
      tabContentPane.appendChild(SP.TeacherLms.buildStatsTab(storage, data, { course: activeCourse }));
    }

    /* ======================================================================
       РОЗДІЛ 12: КОНСОЛЬ ВИКЛАДАЧА, ЖУРНАЛ ПОДІЙ ТА РЕЖИМ РОЗРОБНИКА
       ====================================================================== */
    if (uiState.subTab === 'devconsole') {
      if (SP.DevConsole && SP.DevConsole.renderEmbedded) {
        SP.DevConsole.renderEmbedded(tabContentPane, { storage: storage, manager: manager, role: 'teacher', refresh: refresh });
      }
    }

    /* ---------- Г. Оболонка v8.0: бічна навігація + сторінки (домашня з застосунками та нещодавніми файлами) ---------- */
    const oobeProf = (SP.WelcomeSplash && SP.WelcomeSplash.getOobeProfile) ? SP.WelcomeSplash.getOobeProfile('teacher') : null;
    const greetName = (oobeProf && oobeProf.name) || 'Наталіє Миколаївно';
    const navGroups = [
      { sec: 'Головне', items: [
        { id: 'dashboard', ico: '🏠', app: 'home', lbl: 'Головна' },
        { id: 'lms', ico: '📚', app: 'lms', lbl: 'Призначення студентам', count: SP.TeacherLms ? (SP.TeacherLms.countPending() || undefined) : undefined },
        { id: 'gradebook', ico: '🎓', app: 'gradebook', lbl: 'Журнал оцінок', count: data.students.length },
        { id: 'stats', ico: '📊', app: 'stats', lbl: 'Статистика й графіки' },
        { id: 'classroom', ico: '✅', app: 'classroom', lbl: 'Перекличка й опитування' },
        { id: 'attendance', ico: '📅', app: 'attendance', lbl: 'Журнал відвідуваності', count: SP.AttendanceJournal ? SP.AttendanceJournal.journal(data).lessons.length : 0 },
        { id: 'assignments', ico: '🗂️', app: 'files', lbl: 'Матеріали й КР (архів)', count: data.materials.length }
      ] },
      { sec: 'Навчальний процес', items: [
        { id: 'pairlog', ico: '⏱️', app: 'pairlog', lbl: 'Вичитка пар', count: (() => { try { const S = SP.PairLog ? SP.PairLog.summary(data) : null; return S ? (S.missing + S.unmarkedToday) || undefined : undefined; } catch (e) { return undefined; } })() },
        { id: 'exams', ico: '🎟️', app: 'exams', lbl: 'Білети, курсові, грамоти' },
        { id: 'calendar', ico: '🗓️', app: 'calendar', lbl: 'Календар викладача' },
        { id: 'governance', ico: '📅', app: 'schedule', lbl: 'Розклад, ЦК, кабінет' },
        { id: 'events', ico: '🏆', app: 'events', lbl: 'Конференції й практика', count: data.eventsAndOlympiads.length }
      ] },
      { sec: 'Застосунки', items: [
        { route: '#/docs', ico: '📘', app: 'word', lbl: 'Word', ext: '↗' },
        { id: 'slides', ico: '📽️', app: 'ppt', lbl: 'PowerPoint' },
        { id: 'studio', ico: '🎨', app: 'paint', lbl: 'Документи A4 і Paint' },
        { id: 'chrono', ico: '⏱️', app: 'clock', lbl: 'Годинник і таймер' },
        { id: 'ecosystem', ico: '🌐', app: 'ecosystem', lbl: 'Google, Gemini, теми' }
      ] },
      { sec: 'Система', items: [
        { id: 'devconsole', ico: '💻', app: 'console', lbl: 'Консоль і журнали' },
        { action: () => playTeacherDarkIntro(true, storage), ico: '⚙️', app: 'settings', lbl: 'Налаштування (OOBE)' }
      ] }
    ];
    const allNavItems = navGroups.reduce((a, g) => a.concat(g.items), []);
    const curNav = allNavItems.find((it) => it.id === uiState.subTab) || allNavItems[0];
    const isRail = Boolean(uiPrefs.teacherNavRail);
    const navEl = h('nav', { class: 'tc-nav', 'aria-label': 'Розділи кабінету викладача' }, [
      h('div', { class: 'tc-nav-profile' }, [
        h('img', { src: prof.avatarUrl || 'img/avatars/teacher-solonynko.jpg', alt: '' }),
        h('div', {}, [h('strong', { text: 'Солонинко Н. М.' }), h('span', { text: (prof.cabinetRoom || 'Кабінет № 55') + ' • ЦК F3' })])
      ])
    ].concat(navGroups.reduce((acc, g) => acc.concat([h('div', { class: 'tc-nav-sec', text: g.sec })]).concat(g.items.map((it) => {
      const kids = [(SP.AppIcons && it.app) ? h('span', { class: 'tc-ni-ico is-app' }, [SP.AppIcons.el(it.app, 24)]) : h('span', { class: 'tc-ni-ico', text: it.ico }), h('span', { class: 'tc-ni-lbl', text: it.lbl }),
        it.count !== undefined ? h('span', { class: 'tc-ni-count', text: String(it.count) }) : null,
        it.ext ? h('span', { class: 'tc-ni-ext', text: it.ext }) : null];
      if (it.route) return h('a', { href: it.route, class: 'tc-nav-item', title: it.lbl }, kids);
      return h('button', {
        type: 'button', class: 'tc-nav-item' + (it.id && uiState.subTab === it.id ? ' active' : ''), title: it.lbl,
        'aria-current': it.id && uiState.subTab === it.id ? 'page' : null,
        onclick: () => { if (it.action) { it.action(); return; } jumpToTeacherTab(it.id); }
      }, kids);
    })), [])).concat([
      h('button', { type: 'button', class: 'tc-nav-item tc-nav-toggle', title: isRail ? 'Розгорнути меню' : 'Згорнути меню', onclick: () => { storage.setUiPrefs({ teacherNavRail: !isRail }); refresh(); } }, [h('span', { class: 'tc-ni-ico', text: isRail ? '»' : '«' }), h('span', { class: 'tc-ni-lbl', text: 'Згорнути меню' })])
    ]));

    const mainCol = h('div', { class: 'tc-main' });
    mainCol.appendChild(chronoBar);
    if (uiState.subTab === 'dashboard') {
      const hr = now.getHours();
      const dayPart = hr < 5 ? 'Доброї ночі' : hr < 12 ? 'Доброго ранку' : hr < 18 ? 'Доброго дня' : 'Доброго вечора';
      mainCol.appendChild(h('section', { class: 'tc-greet' }, [
        h('div', {}, [
          h('h1', { text: dayPart + ', ' + greetName + '!' }),
          h('p', { text: now.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' }) + ' • ' + weekNumber + '-й тиждень (' + parityLabel + ') • ' + bellInit.text })
        ]),
        h('div', { class: 'tc-greet-actions' }, [
          h('button', { type: 'button', class: 'btn btn-small btn-primary', text: '📚 Призначити завдання', onclick: () => { if (SP.TeacherLms) SP.TeacherLms.openItemEditor(data, 'homework', (m) => { toast(m, false); jumpToTeacherTab('lms'); }); } }),
          h('button', { type: 'button', class: 'btn btn-small', text: '✅ Перекличка', onclick: () => jumpToTeacherTab('classroom', true) })
        ])
      ]));

      // v7.2.5: «Потребує уваги» — що зробити сьогодні
      (() => {
        const LMS = SP.TeacherLms;
        const todayIso = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString().slice(0, 10);
        let toReview = 0; let deadlines = [];
        if (LMS && LMS.load) {
          try {
            const db = LMS.load();
            const studs = data.students || [];
            db.items.filter((it) => it.status === 'published').forEach((it) => {
              const targets = studs.filter((s2) => (it.students || []).indexOf(s2.id) !== -1 || (it.groups || []).indexOf(s2.group) !== -1);
              const subs = targets.map((s2) => db.submissions.filter((x) => x.itemId === it.id && x.studentId === s2.id).pop()).filter(Boolean);
              toReview += subs.filter((x) => x.status === 'submitted').length;
              if (it.dueDate && it.dueDate >= todayIso) deadlines.push({ it: it, left: targets.length - subs.length });
            });
            deadlines.sort((a, b) => (a.it.dueDate + (a.it.dueTime || '')).localeCompare(b.it.dueDate + (b.it.dueTime || '')));
          } catch (e) {}
        }
        const risk = [];
        let empty = 0;
        (data.students || []).forEach((s2) => {
          let worst = null;
          DISCIPLINES.forEach((d) => {
            const g = s2.grades && s2.grades[d.id]; if (!g) return;
            ['m1', 'lab', 'm2'].forEach((f) => { if (g[f] === null || g[f] === undefined || g[f] === '') empty++; });
            if (g.final !== null && g.final !== undefined && g.final < 60 && (!worst || g.final < worst.v)) worst = { v: g.final, d: d };
          });
          if (worst || s2.attendance < 75) risk.push({ st: s2, worst: worst });
        });
        const daysLeft = (iso) => { const d = Math.round((new Date(iso + 'T00:00:00') - new Date(todayIso + 'T00:00:00')) / 86400000); return d === 0 ? 'сьогодні' : d === 1 ? 'завтра' : 'через ' + d + ' дн.'; };
        const AIc = SP.AppIcons;
        const card = (ico, tone, num, title, sub, btn, fn) => h('div', { class: 'tc-att-card is-' + tone }, [
          h('div', { class: 'tc-att-top' }, [AIc ? AIc.el(ico, 34) : null, h('b', { class: 'tc-att-num', text: String(num) })]),
          h('strong', { text: title }),
          h('div', { class: 'tc-att-sub' }, sub),
          h('button', { type: 'button', class: 'btn btn-small tc-att-btn', text: btn, onclick: fn })
        ]);
        const dl = deadlines[0];
        // v7.2.9: святковий віджет і привітання студентів
        if (SP.Winter && SP.Prefs && SP.Prefs.winterOn()) {
          const openXmasGreeter = () => {
            const LM = SP.TeacherLms;
            if (!LM || !LM.modal) return;
            const groupsAll = Array.from(new Set((data.students || []).map((x) => x.group)));
            const gSel = h('select', {}, [h('option', { value: 'all', text: 'Усі групи (' + (data.students || []).length + ' студ.)' })].concat(groupsAll.map((g) => h('option', { value: g, text: g + ' (' + data.students.filter((x) => x.group === g).length + ' студ.)' }))));
            const styles = { warm: 'Тепле', official: 'Офіційне', fun: 'Веселе' };
            const stSel = h('select', {}, Object.keys(styles).map((k) => h('option', { value: k, text: styles[k] })));
            const area = h('textarea', { rows: '9', style: 'width:100%;font:inherit;padding:10px;border-radius:10px;border:1px solid var(--border);' });
            const ny = new Date().getMonth() === 0 ? new Date().getFullYear() : new Date().getFullYear() + 1;
            const gen = () => {
              const g = gSel.value === 'all' ? 'груп ' + groupsAll.join(', ') : 'групи ' + gSel.value;
              const best = (data.students || []).filter((x) => gSel.value === 'all' || x.group === gSel.value).map((x) => ({ n: x.name, v: DISCIPLINES.reduce((a, d) => a + (Number(x.grades && x.grades[d.id] && x.grades[d.id].final) || 0), 0) / DISCIPLINES.length })).sort((a, b) => b.v - a.v)[0];
              const T = {
                warm: 'Христос Народився!\n\nДорогі студенти ' + g + '!\nЩиро вітаю вас із Різдвом Христовим та Новим ' + ny + ' роком! Нехай Різдвяна зоря освітлює ваш шлях, у домівках панують мир і затишок, а нові знання приносять радість.\n' + (best ? 'Окремо дякую ' + best.n + ' за найкращий результат семестру!\n' : '') + 'Успішної сесії та гарного відпочинку на канікулах!\n\nЗ любов’ю, Н. М. Солонинко',
                official: 'Шановні студенти ' + g + '!\n\nВід імені циклової комісії «Комп’ютерні науки» (F3) щиро вітаю вас із Різдвом Христовим та Новим ' + ny + ' роком. Бажаю міцного здоров’я, наполегливості в навчанні та високих результатів під час зимової екзаменаційної сесії.\n\nГолова ЦК F3 Н. М. Солонинко',
                fun: '🎄 Ho-ho-ho, ' + g + '! 🎅\n\nХристос Народився! Нехай у новому ' + ny + ' році всі тести проходять з першої спроби, лабораторні компілюються без помилок, а дедлайни самі себе переносять 😄\nВеселих свят, смачної куті та багато подарунків!\n\nВаша Н. М. Солонинко ❄️'
              };
              area.value = T[stSel.value];
            };
            gSel.addEventListener('change', gen); stSel.addEventListener('change', gen); gen();
            LM.modal('🎄 Привітати студентів', [
              h('div', { class: 'lms-grid2' }, [h('label', { class: 'lms-field' }, [h('span', { text: 'Кому' }), gSel]), h('label', { class: 'lms-field' }, [h('span', { text: 'Стиль' }), stSel])]),
              area
            ], [
              { label: '📋 Копіювати', onClick: () => { try { global.navigator.clipboard.writeText(area.value); SP.DOM.toast('Привітання скопійовано 📋', false); } catch (e) { area.select(); doc.execCommand('copy'); } return false; } },
              { label: '✉️ Gmail', onClick: () => { if (SP.WorkspaceDock && SP.WorkspaceDock.openGmailQuickModal) SP.WorkspaceDock.openGmailQuickModal('', 'Вітання з Різдвом Христовим та Новим роком!', area.value); return true; } },
              { label: '📘 У Word', onClick: () => { try { global.localStorage.setItem('studyplanner.wordPendingTemplate', 'xmas-card'); } catch (e) {} global.location.hash = '#/docs'; return true; } },
              { label: '🎆 Надіслати з салютом', primary: true, onClick: () => { try { global.navigator.clipboard.writeText(area.value); } catch (e) {} SP.Winter.fireworks(3600); SP.DOM.toast('Привітання скопійовано — веселих свят! 🎄', false); return true; } }
            ]);
          };
          mainCol.appendChild(SP.Winter.countdownWidget({
            title: 'Христос Народився! Веселих свят, ' + (data.teacherProfile && /Солонинко/.test(data.teacherProfile.fullName || '') ? 'Наталіє Миколаївно' : 'викладачу') + '! 🎄',
            actions: [h('button', { type: 'button', class: 'btn btn-small', text: '💌 Привітати студентів', onclick: openXmasGreeter })]
          }));
        }
        mainCol.appendChild(h('div', { class: 'tc-section-title' }, [h('h2', { text: '🎯 Потребує уваги' })]));
        mainCol.appendChild(h('div', { class: 'tc-attention' }, [
          card('homework', toReview ? 'warn' : 'ok', toReview, toReview ? 'Роботи на перевірку' : 'Усе перевірено', [h('span', { text: toReview ? 'Студенти здали роботи — оцініть їх, і бали потраплять у журнал' : 'Нових здач немає' })], 'Перевірити →', () => jumpToTeacherTab('lms')),
          card('calendar', dl ? 'info' : 'ok', deadlines.length, dl ? 'Найближчий термін' : 'Немає термінів', dl ? [h('span', { text: '«' + dl.it.title + '» — ' + daysLeft(dl.it.dueDate) + (dl.it.dueTime ? ' о ' + dl.it.dueTime : '') }), h('span', { class: 'tc-att-muted', text: dl.left > 0 ? 'Ще не здали: ' + dl.left : 'Здали всі ✅' })] : [h('span', { text: 'Призначте ДЗ чи тест — термін з’явиться тут' })], 'Призначення →', () => jumpToTeacherTab('lms')),
          card('students', risk.length ? 'bad' : 'ok', risk.length, risk.length ? 'Зона ризику' : 'Ризиків немає', risk.length ? risk.slice(0, 3).map((r) => h('span', { text: r.st.name + (r.worst ? ' — ' + r.worst.d.code + ': ' + r.worst.v : '') + (r.st.attendance < 75 ? ' • відв. ' + r.st.attendance + '%' : '') })) : [h('span', { text: 'Усі студенти мають ≥ 60 балів і відвідуваність ≥ 75%' })], 'Журнал →', () => jumpToTeacherTab('gradebook')),
          card('grades', empty ? 'warn' : 'ok', empty, empty ? 'Порожні оцінки' : 'Журнал заповнено', [h('span', { text: empty ? 'Комірок М1 / Лаб / М2 без балів. Заповніть їх через «Швидке оцінювання»' : 'Усі модулі мають оцінки' })], 'Виставити →', () => jumpToTeacherTab('gradebook'))
        ]));
      })();

      // Застосунки
      const OI = SP.OfficeIcons;
      const appTile = (icoNode, bg, label, fn, href) => h(href ? 'a' : 'button', Object.assign({ class: 'tc-app', title: label }, href ? { href: href } : { type: 'button', onclick: fn }), [
        h('span', { class: 'tc-app-ico', style: 'background:' + bg + ';' }, [icoNode]), h('span', { text: label })
      ]);
      const emo = (t) => h('span', { text: t });
      const AI = SP.AppIcons;
      const appTile2 = (id, label, sub, fn, href) => h(href ? 'a' : 'button', Object.assign({ class: 'tc-app tc-app2', title: label + (sub ? ' — ' + sub : '') }, href ? { href: href } : { type: 'button', onclick: fn }), [
        AI ? AI.el(id, 52) : h('span', { text: '•' }), h('strong', { text: label }), sub ? h('small', { text: sub }) : null
      ]);
      const openStudioTool = (tool) => { if (SP.TeacherStudio && SP.TeacherStudio.setActiveToolTab) SP.TeacherStudio.setActiveToolTab(tool); jumpToTeacherTab('studio'); };
      const apps = [
        appTile2('word', 'Word', 'Документи, протоколи', null, '#/docs'),
        appTile2('ppt', 'PowerPoint', 'Лекційні слайди', () => jumpToTeacherTab('slides')),
        appTile2('paint', 'Paint', 'Схеми й малюнки', () => openStudioTool('paint')),
        appTile2('docs', 'Документи A4', 'Таблиці й друк', () => openStudioTool('docs')),
        appTile2('notepad', 'Блокнот', 'Швидкий текст .txt', () => openStudioTool('notepad')),
        appTile2('lms', 'Призначення', 'Тести, ДЗ, лекції', () => jumpToTeacherTab('lms')),
        appTile2('gradebook', 'Журнал', 'Оцінки ECTS', () => jumpToTeacherTab('gradebook')),
        appTile2('stats', 'Статистика', 'Графіки й рейтинг', () => jumpToTeacherTab('stats')),
        appTile2('classroom', 'Перекличка', 'Присутність', () => jumpToTeacherTab('classroom')),
        appTile2('schedule', 'Розклад', 'Пари тижня', () => jumpToTeacherTab('governance')),
        appTile2('clock', 'Таймер', 'Годинник і дзвінки', () => jumpToTeacherTab('chrono')),
        appTile2('exams', 'Білети', 'Білети й грамоти', () => jumpToTeacherTab('exams')),
        appTile2('notes', 'Нотатки', 'Нотатки Pro', () => { if (SP.WorkspaceDock) SP.WorkspaceDock.openNotesStudioModal(); }),
        appTile2('console', 'Консоль', 'Команди й журнали', () => jumpToTeacherTab('devconsole'))
      ];
      mainCol.appendChild(h('div', { class: 'tc-section-title' }, [h('h2', { text: 'Застосунки' })]));
      mainCol.appendChild(h('div', { class: 'tc-apps' }, apps));

      // Нещодавні файли Word і PowerPoint
      const recent = [];
      try { (SP.WordProcessor && SP.WordProcessor.load ? SP.WordProcessor.load() : []).forEach((d) => recent.push({ kind: 'word', id: d.id, title: d.title, at: d.updatedAt, pinned: d.pinned })); } catch (e) {}
      try { (SP.PresentationsStudio && SP.PresentationsStudio.load ? SP.PresentationsStudio.load() : []).forEach((d) => recent.push({ kind: 'ppt', id: d.id, title: d.title, at: d.updatedAt, n: (d.slides || []).length })); } catch (e) {}
      recent.sort((a, b) => String(b.at).localeCompare(String(a.at)));
      mainCol.appendChild(h('div', { class: 'tc-section-title' }, [
        h('h2', { text: 'Нещодавні файли' }),
        h('div', { style: 'display:flex;gap:6px;' }, [
          h('button', { type: 'button', class: 'btn btn-small', text: '+ Документ', onclick: () => { if (SP.WordProcessor) SP.WordProcessor.createDocument('Новий документ', '<p><br></p>', true); } }),
          h('button', { type: 'button', class: 'btn btn-small', text: '+ Презентація', onclick: () => { if (SP.PresentationsStudio && SP.PresentationsStudio.createDeck) { const d = SP.PresentationsStudio.createDeck(); SP.PresentationsStudio.openDeck(d.id); } } })
        ])
      ]));
      mainCol.appendChild(recent.length ? h('div', { class: 'tc-recent' }, recent.slice(0, 6).map((r) => h('button', {
        type: 'button', class: 'tc-file', title: 'Відкрити «' + r.title + '»',
        onclick: () => { if (r.kind === 'word') SP.WordProcessor.openDocument(r.id); else SP.PresentationsStudio.openDeck(r.id); }
      }, [
        h('span', { class: 'tc-file-ico' }, [SP.AppIcons ? SP.AppIcons.el(r.kind === 'word' ? 'word' : 'ppt', 36) : h('span', { text: r.kind === 'word' ? 'W' : 'P' })]),
        h('div', {}, [h('strong', { text: r.title }), h('span', { text: (r.kind === 'word' ? 'Документ Word' : 'Презентація • ' + r.n + ' сл.') + ' • ' + (r.at ? new Date(r.at).toLocaleString('uk-UA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '') })])
      ]))) : h('p', { style: 'color:var(--muted);margin:0;', text: 'Поки немає файлів. Створіть документ або презентацію.' }));

      // Пари сьогодні
      const dayNames = ['Неділя', 'Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П’ятниця', 'Субота'];
      let todays = [];
      try {
        const ps = SP.TeacherPowerTools && SP.TeacherPowerTools.getPowerStore ? SP.TeacherPowerTools.getPowerStore(storage) : null;
        const parity = weekNumber % 2 === 1 ? 'odd' : 'even';
        todays = ps && Array.isArray(ps.schedule) ? ps.schedule.filter((x) => x.parity === parity && x.day === dayNames[now.getDay()]).sort((a, b) => a.pairNum - b.pairNum) : [];
      } catch (e) {}
      const nowMin = now.getHours() * 60 + now.getMinutes();
      const toMin = (t) => { const m = String(t || '').match(/(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : 0; };
      mainCol.appendChild(h('div', { class: 'tc-section-title' }, [
        h('h2', { text: 'Сьогодні • ' + dayNames[now.getDay()] + ' (' + parityLabel.toLowerCase() + ')' }),
        h('button', { type: 'button', class: 'btn btn-small', text: 'Увесь розклад →', onclick: () => jumpToTeacherTab('governance', true) })
      ]));
      mainCol.appendChild(todays.length ? h('div', { class: 'tc-today' }, todays.map((pr) => {
        const parts = String(pr.time || '').split(/[–-]/);
        const st = toMin(parts[0]); const en = toMin(parts[1]);
        const cls = nowMin >= st && nowMin <= en ? ' is-now' : (nowMin > en ? ' is-past' : '');
        return h('div', { class: 'tc-pair' + cls }, [
          h('span', { class: 'tc-pair-time', text: pr.pairNum + ' пара • ' + pr.time + (cls === ' is-now' ? ' • зараз' : '') }),
          h('strong', { text: pr.course }),
          h('span', { style: 'color:var(--muted);', text: pr.type + ' • ' + pr.group + ' • ' + pr.room })
        ]);
      })) : h('p', { style: 'color:var(--muted);margin:0;', text: 'На сьогодні пар у розкладі немає — час для методичної роботи 📚' }));

      // Фішки кабінету v7.2.5: кожна функція — з власною піктограмою
      const FEATURES = [
        ['lms', 'Призначення студентам', 'Тести, ДЗ, лекції, практичні з файлами й термінами', () => jumpToTeacherTab('lms')],
        ['test', 'Конструктор тестів', 'Питання з автоперевіркою, таймер, імпорт списком', () => { if (SP.TeacherLms) SP.TeacherLms.openItemEditor(data, 'test', (m) => { toast(m, false); jumpToTeacherTab('lms'); }); }],
        ['grades', 'Швидке виставлення оцінок', 'Масові оцінки, пресети балів, видалення зі скасуванням', () => jumpToTeacherTab('gradebook')],
        ['gradebook', 'Журнал з історією', 'Ваги М1/Лаб/М2, причини змін, відкат', () => jumpToTeacherTab('gradebook')],
        ['home', 'Меню «Пуск» (Alt+S)', 'Програми, пошук студентів і файлів, ролі, блокування', () => { if (SP.Shell) SP.Shell.openStart(); }],
        ['bell', 'Центр сповіщень (Alt+N)', 'Швидкі налаштування, календар, терміни, історія', () => { if (SP.Shell) SP.Shell.openNotifications(); }],
        ['word', 'Справжній .docx', 'Word зберігає і відкриває файли Microsoft Word', null, '#/docs'],
        ['ppt', 'Режим доповідача', 'Наступний слайд, нотатки, таймер, репетиція часу', null, '#/slides'],
        ['xmas_tree', 'Зимовий режим і свята', 'Сніг, гірлянда, листівка, салют і «Щедрик» — ❄️ угорі', () => { if (SP.Winter) SP.Winter.showGreeting(true); }],
        ['settings', 'Центр налаштувань', 'Тема, переходи, шрифт, щільність, дані — ⚙️ угорі', () => { if (SP.Settings) SP.Settings.open(); }],
        ['stats', 'Звіт за семестр', 'Документ Word / .docx: графіки, рейтинг, ризики, висновки', () => { if (SP.SemesterReport) SP.SemesterReport.openDialog(storage); }],
        ['test', 'Тести 2.0', '5 типів питань, бали, перемішування, аналітика', () => jumpToTeacherTab('lms')],
        ['schedule', 'Календар викладача', 'Пари, терміни, заняття, заходи, свята і мої події', () => jumpToTeacherTab('calendar')],
        ['pairlog', 'Вичитка пар', 'Журнал проведених пар, автозаповнення з розкладу, прогноз, звіт Word / Excel', () => jumpToTeacherTab('pairlog')],
        ['lessonplan', 'План заняття', 'Етапи пари, експорт у Word і режим «Провести заняття»', () => { if (SP.LessonPlanner) SP.LessonPlanner.open(); }],
        ['radar', 'Ризик-радар', 'Студенти під ризиком, листи, індивідуальні плани', () => { if (SP.RiskRadar) SP.RiskRadar.open(); }],
        ['widgets', 'Віджети (Alt+W)', 'Наступна пара, терміни, фокус-таймер, нотатка', () => { if (SP.Widgets) SP.Widgets.open(); }],
        ['attendance', 'Журнал відвідуваності', '✓ / Н / З / П по датах, відсотки, Excel', () => jumpToTeacherTab('attendance')],
        ['stats', 'Excel-журнал (.xlsx)', 'Зведення + аркуш на дисципліну з формулами', () => jumpToTeacherTab('gradebook')],
        ['exams', 'Окремі графи оцінок', 'Колоквіум, ПР, присутність — кнопкою «➕ Графа оцінок»', () => jumpToTeacherTab('gradebook')],
        ['docs', 'Графа з оцінками у Word', 'Стовпець балів до будь-якої таблиці зі студентами', null, '#/docs'],
        ['stats', 'Статистика й інфографіка', 'ECTS, середні бали, відвідуваність, рейтинг', () => jumpToTeacherTab('stats')],
        ['schedule', 'Тижнева сітка розкладу', 'Перетягування пар, конфлікти, копіювання тижня', () => jumpToTeacherTab('governance')],
        ['bell', 'Дзвінки й таймер', 'Відлік до дзвінка, звук, сповіщення', () => jumpToTeacherTab('chrono')],
        ['calendar', 'Експорт у календар', 'Пари на 2 тижні у Google / Outlook (.ics)', () => jumpToTeacherTab('governance')],
        ['word', 'Word із шаблонами', 'Конспект, КР, характеристика, протокол', null, '#/docs'],
        ['ppt', 'PowerPoint → .pptx', '30 тем, показ із лазером і пером', () => jumpToTeacherTab('slides')],
        ['paint', 'Paint зі шарами', 'Схеми для лекцій, експорт PNG', () => openStudioTool('paint')],
        ['console', 'Консоль адміністратора', 'grade, lms, backup, logs — з автодоповненням', () => jumpToTeacherTab('devconsole')]
      ];
      mainCol.appendChild(h('div', { class: 'tc-section-title' }, [h('h2', { text: '✨ Фішки кабінету v7.4.2' })]));
      mainCol.appendChild(h('div', { class: 'tc-features' }, FEATURES.map((f) => h(f[4] ? 'a' : 'button', Object.assign({ class: 'tc-feature', style: '--fc:' + (AI ? AI.color(f[0]) : 'var(--primary)') }, f[4] ? { href: f[4] } : { type: 'button', onclick: f[3] }), [
        AI ? AI.el(f[0], 40) : null,
        h('div', {}, [h('strong', { text: f[1] }), h('span', { text: f[2] })]),
        h('i', { class: 'tc-feature-go', text: '→' })
      ]))));

      mainCol.appendChild(h('div', { class: 'tc-section-title' }, [h('h2', { text: 'Профіль і показники' })]));
      mainCol.appendChild(heroCard);
    } else {
      mainCol.appendChild(h('div', { class: 'tc-pagehead' }, [
        h('div', {}, [
          h('div', { class: 'tc-crumbs', text: 'Кабінет викладача › ' + (curNav ? curNav.lbl : '') }),
          h('h1', { class: 'tc-pagehead-title' }, [(SP.AppIcons && curNav && curNav.app) ? SP.AppIcons.el(curNav.app, 40) : h('span', { text: curNav ? curNav.ico : '' }), h('span', { text: curNav ? curNav.lbl : '' })])
        ]),
        COURSE_TABS[uiState.subTab] ? h('div', { class: 'tc-course-pick' }, [
          h('span', { class: 'tc-course-hint', text: COURSE_TABS[uiState.subTab] }),
          h('div', { class: 'teacher-disciplines-strip', style: 'margin:0;', role: 'radiogroup', 'aria-label': 'Дисципліна' }, DISCIPLINES.map((d) => h('button', {
            type: 'button', role: 'radio', 'aria-checked': d.id === uiState.activeCourseId ? 'true' : 'false',
            class: 'teacher-course-chip' + (d.id === uiState.activeCourseId ? ' active' : ''), title: d.title + ' — ' + COURSE_TABS[uiState.subTab].toLowerCase(),
            onclick: () => { if (uiState.activeCourseId === d.id) return; uiState.activeCourseId = d.id; refresh(); SP.DOM.toast(d.icon + ' Дисципліна: ' + d.title, false); }
          }, [h('span', { text: d.icon + ' ' + d.code })])))
        ]) : null
      ]));
    }
    mainCol.appendChild(tabContentPane);
    rootWrap.appendChild(h('div', { class: 'tc-shell' + (isRail ? ' is-rail' : '') }, [navEl, mainCol]));
    void legacyQuickStrip; void tabNav;
    cabinetHost.appendChild(rootWrap);

    if (hasExistingDom) {
      global.scrollTo(0, savedScrollY);
      global.requestAnimationFrame(() => {
        cabinetHost.style.minHeight = '';
        global.scrollTo(0, savedScrollY);
      });
    } else {
      cabinetHost.style.minHeight = '';
    }
    }

    rerenderCabinet();
  }

  /** Публічна вітрина активних тестів, контрольних та олімпіад для Кабінету студента (#/) */
  function getPublicFeed(storage) {
    const d = getTeacherStore(storage);
    return {
      teacher: d.teacherProfile,
      pinnedMaterials: d.materials.slice(0, 4),
      events: d.eventsAndOlympiads.slice(0, 3)
    };
  }

  function resetSessionIntroOnLeave() {
    uiState.introPlayedInSession = false;
    uiState.startApplied = false;
  }

  /** v7.3.0: відкрити вкладку кабінету ззовні (меню «Пуск», пошук) */
  function openTab(tabId, studioTool) {
    if (studioTool && SP.TeacherStudio && SP.TeacherStudio.setActiveToolTab) SP.TeacherStudio.setActiveToolTab(studioTool, true);
    uiState.subTab = tabId || 'dashboard';
    uiState.startApplied = true;
    if (/^#\/teacher/.test(global.location.hash || '')) { if (SP.appRoute) SP.appRoute(); }
    else global.location.hash = '#/teacher';
  }
  SP.TeacherView = {
    openTab: openTab,
    DISCIPLINES: DISCIPLINES,
    getTeacherStore: getTeacherStore,
    getPublicFeed: getPublicFeed,
    playTeacherDarkIntro: playTeacherDarkIntro,
    resetSessionIntroOnLeave: resetSessionIntroOnLeave,
    render: render
  };
})(window);
