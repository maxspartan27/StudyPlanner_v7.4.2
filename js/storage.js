/**
 * storage.js — [Core Layer] безпечний шар збереження стану в localStorage (SP.TaskStorage).
 * Помилка читання ніколи не призводить до автоматичного перезапису сховища порожнім списком.
 * Версія v7.4.2 (build 754) RS8 — Автор платформи: Максим Ковалишин (студент групи К-41, власник проєкту StudyPlanner, CEO @MaxNT_Official).
 * Оптимізації v7.4.2 (build 754): розширене сховище Кабінету викладача Наталії Солонинко (біографія, тести, олімпіади, практика), Студії викладача (документи, таблиці, блокнот, графічний редактор Paint, реєстр Google Форм) та Центру підтримки.
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});

  const KEYS = Object.freeze({
    TASKS: 'studyplanner.tasks',
    BACKUP: 'studyplanner.tasks.backup',
    THEME: 'studyplanner.theme',
    THEME_CONFIG: 'studyplanner.themeConfig',
    THEME_CONFIG_LEGACY: 'studyplanner.themeConfig.rs3',
    VIEW_MODE: 'studyplanner.viewMode',
    TABLE_PREFS: 'studyplanner.tablePrefs',
    GRADES: 'studyplanner.grades',
    NOTES: 'studyplanner.notes',
    FLASHCARDS: 'studyplanner.flashcards',
    POMO_STATS: 'studyplanner.pomoStats',
    PORTFOLIO: 'studyplanner.portfolio',
    HABITS: 'studyplanner.habits',
    ACTIVITY_LOG: 'studyplanner.activityLog',
    UI_PREFS: 'studyplanner.uiPrefs',
    TEACHER_DATA: 'studyplanner.teacherData',
    TEACHER_STUDIO: 'studyplanner.teacherStudio',
    TEACHER_POWER: 'studyplanner.teacherPower',
    WORD_DOCS: 'studyplanner.wordDocs',
    PRESENTATIONS: 'studyplanner.presentations',
    SUPPORT_TICKETS: 'studyplanner.supportTickets',
    MULTI_NOTES: 'studyplanner.multiNotes',
    MEET_SCHEDULE: 'studyplanner.meetSchedule',
    AI_CONFIG: 'studyplanner.aiConfig',
    OWNER_DATA: 'studyplanner.ownerData'
  });

  const DEFAULT_THEME_CONFIG = Object.freeze({
    visualMode: 'photo', // 'photo' | 'color' | 'mesh'
    thumbStyle: 'photo', // 'photo' | 'svg'
    perfMode: 'smooth',  // 'smooth' (60+ FPS GPU) | 'turbo' (миттєвий)
    customWallpaper: '',
    wallpaperDim: 56,
    wallpaperBlur: 3,
    glassAlpha: 88,
    customColors: {
      enabled: false,
      primary: '#2563eb',
      bg: '#0f172a',
      surface: '#1e293b',
      text: '#f8fafc'
    },
    savedPresets: []
  });

  const DEFAULT_TABLE_PREFS = Object.freeze({
    density: 'comfortable',
    zebra: true,
    gridLines: false,
    groupBy: 'none',
    pageSize: 25,
    sortDir: 'asc',
    showQuickAdd: true
  });

  const DEFAULT_UI_PREFS = Object.freeze({
    homeHubTab: 'pomo',
    notesPreview: false,
    dailyGoalTasks: 3,
    teacherFontScale: 'normal', // 'normal' | 'large' | 'compact'
    clockFormat: 'digital',     // 'digital' | 'analog' | 'hms'
    timerPinned: false,
    pythonEndpoint: 'http://127.0.0.1:8712',
    devMode: false,
    devOutline: false,
    devPerfHud: false
  });

  const DEFAULT_AI_CONFIG = Object.freeze({
    geminiUrl: 'https://gemini.google.com/app',
    gemBotName: 'Gem-Бот ЦК «Комп’ютерні науки» (F3)',
    gemBotUrl: 'https://gemini.google.com/gems/view',
    calcHistory: []
  });

  const DEFAULT_HABITS = Object.freeze([
    { id: 'hb-1', icon: '📚', title: 'Огляд навчального плану та дедлайнів', xp: 10 },
    { id: 'hb-2', icon: '⏱️', title: '2 глибокі фокус-сесії Pomodoro (50 хв)', xp: 20 },
    { id: 'hb-3', icon: '💻', title: 'Практика коду / розв’язання задач (Python/Web)', xp: 20 },
    { id: 'hb-4', icon: '🧠', title: 'Повторення 5 термінів у 3D Флеш-картках', xp: 15 },
    { id: 'hb-5', icon: '📝', title: 'Конспектування ключових ідей лекції', xp: 10 }
  ]);

  const RE_ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

  function localIso(d) {
    const dt = d || new Date();
    const p = (n) => String(n).padStart(2, '0');
    return dt.getFullYear() + '-' + p(dt.getMonth() + 1) + '-' + p(dt.getDate());
  }

  function cloneDefaultThemeConfig() {
    return {
      visualMode: DEFAULT_THEME_CONFIG.visualMode,
      thumbStyle: DEFAULT_THEME_CONFIG.thumbStyle,
      perfMode: DEFAULT_THEME_CONFIG.perfMode,
      customWallpaper: DEFAULT_THEME_CONFIG.customWallpaper,
      wallpaperDim: DEFAULT_THEME_CONFIG.wallpaperDim,
      wallpaperBlur: DEFAULT_THEME_CONFIG.wallpaperBlur,
      glassAlpha: DEFAULT_THEME_CONFIG.glassAlpha,
      customColors: Object.assign({}, DEFAULT_THEME_CONFIG.customColors),
      savedPresets: []
    };
  }

  function looksLikeTask(t) {
    return Boolean(
      t && typeof t === 'object' &&
      typeof t.id === 'string' &&
      typeof t.title === 'string' &&
      typeof t.subject === 'string' &&
      typeof t.description === 'string' &&
      RE_ISO_DATE.test(String(t.dueDate)) &&
      typeof t.priority === 'string' &&
      typeof t.status === 'string' &&
      typeof t.createdAt === 'string' &&
      typeof t.updatedAt === 'string' &&
      (t.imageUrl === undefined || typeof t.imageUrl === 'string') &&
      (t.subtasks === undefined || Array.isArray(t.subtasks)) &&
      (t.tags === undefined || Array.isArray(t.tags))
    );
  }

  class TaskStorage {
    constructor(storageKey) {
      this.storageKey = storageKey || KEYS.TASKS;
    }

    _readRaw(key) {
      try {
        return { ok: true, value: global.localStorage.getItem(key) };
      } catch (e) {
        return { ok: false, value: null };
      }
    }

    _writeRaw(key, value) {
      try {
        global.localStorage.setItem(key, value);
        return true;
      } catch (e) {
        return false;
      }
    }

    load() {
      const rawRes = this._readRaw(this.storageKey);
      if (!rawRes.ok) {
        return { ok: false, tasks: [], error: 'Локальне сховище браузера недоступне.' };
      }
      if (rawRes.value === null) return { ok: true, tasks: [] };

      let data;
      try {
        data = JSON.parse(rawRes.value);
      } catch (e) {
        return { ok: false, tasks: [], error: 'Збережені дані пошкоджено й не можуть бути прочитані.' };
      }
      if (!Array.isArray(data) || !data.every(looksLikeTask)) {
        return { ok: false, tasks: [], error: 'Збережені дані мають невідомий формат.' };
      }
      return { ok: true, tasks: data };
    }

    save(tasks) {
      const ok = this._writeRaw(this.storageKey, JSON.stringify(tasks));
      return ok
        ? { ok: true }
        : { ok: false, error: 'Не вдалося зберегти дані (можливо, перевищено квоту локального сховища).' };
    }

    backupRaw() {
      const rawRes = this._readRaw(this.storageKey);
      if (rawRes.ok && rawRes.value !== null) {
        return this._writeRaw(KEYS.BACKUP, rawRes.value);
      }
      return false;
    }

    getTheme() {
      const r = this._readRaw(KEYS.THEME);
      return (r.ok && r.value) ? r.value : 'light';
    }

    setTheme(theme) {
      return this._writeRaw(KEYS.THEME, String(theme || 'light'));
    }

    getThemeConfig() {
      let r = this._readRaw(KEYS.THEME_CONFIG);
      if (!r.value) {
        const legacy = this._readRaw(KEYS.THEME_CONFIG_LEGACY);
        if (legacy.ok && legacy.value) {
          this._writeRaw(KEYS.THEME_CONFIG, legacy.value);
          r = legacy;
        }
      }
      if (!r.ok || !r.value) return cloneDefaultThemeConfig();

      try {
        const parsed = JSON.parse(r.value);
        const base = cloneDefaultThemeConfig();
        return Object.assign(base, parsed, {
          perfMode: parsed.perfMode === 'turbo' ? 'turbo' : 'smooth',
          customColors: Object.assign(base.customColors, parsed.customColors || {}),
          savedPresets: Array.isArray(parsed.savedPresets) ? parsed.savedPresets : []
        });
      } catch (e) {
        return cloneDefaultThemeConfig();
      }
    }

    setThemeConfig(cfg) {
      return this._writeRaw(KEYS.THEME_CONFIG, JSON.stringify(cfg));
    }

    getViewMode() {
      const r = this._readRaw(KEYS.VIEW_MODE);
      const valid = ['cards', 'table', 'kanban', 'timeline', 'calendar'];
      return (r.ok && r.value && valid.indexOf(r.value) !== -1) ? r.value : 'cards';
    }

    setViewMode(mode) {
      return this._writeRaw(KEYS.VIEW_MODE, String(mode || 'cards'));
    }

    getTablePrefs() {
      const r = this._readRaw(KEYS.TABLE_PREFS);
      const base = Object.assign({}, DEFAULT_TABLE_PREFS);
      if (!r.ok || !r.value) return base;
      try {
        const parsed = JSON.parse(r.value);
        return {
          density: ['compact', 'comfortable', 'spacious'].indexOf(parsed.density) !== -1 ? parsed.density : base.density,
          zebra: parsed.zebra !== undefined ? Boolean(parsed.zebra) : base.zebra,
          gridLines: Boolean(parsed.gridLines),
          groupBy: ['none', 'status', 'subject', 'priority'].indexOf(parsed.groupBy) !== -1 ? parsed.groupBy : 'none',
          pageSize: [0, 10, 25, 50].indexOf(Number(parsed.pageSize)) !== -1 ? Number(parsed.pageSize) : 25,
          sortDir: parsed.sortDir === 'desc' ? 'desc' : 'asc',
          showQuickAdd: parsed.showQuickAdd !== undefined ? Boolean(parsed.showQuickAdd) : true
        };
      } catch (e) {
        return base;
      }
    }

    setTablePrefs(prefs) {
      return this._writeRaw(KEYS.TABLE_PREFS, JSON.stringify(prefs));
    }

    getUiPrefs() {
      const r = this._readRaw(KEYS.UI_PREFS);
      const base = Object.assign({}, DEFAULT_UI_PREFS);
      if (!r.ok || !r.value) return base;
      try {
        const parsed = JSON.parse(r.value);
        return Object.assign(base, parsed);
      } catch (e) {
        return base;
      }
    }

    setUiPrefs(patch) {
      const next = Object.assign(this.getUiPrefs(), patch || {});
      this._writeRaw(KEYS.UI_PREFS, JSON.stringify(next));
      return next;
    }

    getGrades() {
      const r = this._readRaw(KEYS.GRADES);
      if (!r.ok || r.value === null) return null;
      try {
        const arr = JSON.parse(r.value);
        return Array.isArray(arr) ? arr : null;
      } catch (e) {
        return null;
      }
    }

    setGrades(grades) {
      return this._writeRaw(KEYS.GRADES, JSON.stringify(grades));
    }

    getNotes() {
      const r = this._readRaw(KEYS.NOTES);
      return (r.ok && r.value) ? r.value : '';
    }

    setNotes(text) {
      return this._writeRaw(KEYS.NOTES, String(text || ''));
    }

    /** Дані Кабінету Викладача Наталії Солонинко (v7.2 build 721) */
    getTeacherData() {
      const r = this._readRaw(KEYS.TEACHER_DATA);
      if (!r.ok || !r.value) return null;
      try {
        const obj = JSON.parse(r.value);
        return (obj && typeof obj === 'object') ? obj : null;
      } catch (e) {
        return null;
      }
    }

    setTeacherData(data) {
      return this._writeRaw(KEYS.TEACHER_DATA, JSON.stringify(data));
    }

    /** Студія викладача (Документи, Таблиці, Блокнот Notepad, Графічна дошка Paint, Google Форми) */
    getTeacherStudio() {
      const r = this._readRaw(KEYS.TEACHER_STUDIO);
      if (r.ok && r.value) {
        try {
          const obj = JSON.parse(r.value);
          if (obj && typeof obj === 'object') return obj;
        } catch (e) {}
      }
      return null;
    }

    setTeacherStudio(studioData) {
      return this._writeRaw(KEYS.TEACHER_STUDIO, JSON.stringify(studioData));
    }

    /** Розширений арсенал фішок викладача (Відвідуваність, Білети, Курсові, Грамоти, Розклад, Протоколи ЦК, Паспорт каб. № 55, Кураторство) */
    getTeacherPower() {
      const r = this._readRaw(KEYS.TEACHER_POWER);
      if (r.ok && r.value) {
        try {
          const obj = JSON.parse(r.value);
          if (obj && typeof obj === 'object') return obj;
        } catch (e) {}
      }
      return null;
    }

    setTeacherPower(powerData) {
      return this._writeRaw(KEYS.TEACHER_POWER, JSON.stringify(powerData));
    }

    /** Дані Кабінету Власника та прав Root-адміністратора (Максим Ковалишин, К-41) */
    getOwnerData() {
      const r = this._readRaw(KEYS.OWNER_DATA);
      const nowIso = new Date().toISOString();
      const defaults = {
        profile: {
          fullName: 'Максим Ковалишин',
          roleTitle: 'Власник платформи • Root-Адміністратор & Архітектор RS6',
          group: 'К-41',
          handle: '@MaxNT_Official',
          email: 'maxkovalyshyn2017@gmail.com',
          avatarUrl: 'img/avatars/author-kovalyshyn.jpg',
          motto: 'Інженерна досконалість, швидкодія 60+ FPS та автономність 100% file://'
        },
        permissions: {
          ownerRootAccess: true,
          teacherConsoleAccess: true,
          teacherDevModeAccess: true,
          studentDevModeAccess: false,
          allowConsoleEval: true,
          teacherOobeEnabled: true,
          ownerOobeEnabled: true,
          pythonSyncEnabled: true
        },
        systemConfig: {
          platformName: 'StudyPlanner RS6',
          oobeSpeed: 'smooth',
          announcementEnabled: false,
          announcementText: '⚡ Планове оновлення StudyPlanner v7.4.2 RS8 успішно активовано!',
          autoAuditOnBoot: true
        },
        auditLog: [
          { id: 'aud-init', ts: nowIso, actor: 'Максим Ковалишин (Root)', action: 'Ініціалізовано ядро адміністрування та системну консоль RS6', level: 'OK' }
        ]
      };
      if (r.ok && r.value) {
        try {
          const parsed = JSON.parse(r.value);
          if (parsed && typeof parsed === 'object') {
            return {
              profile: Object.assign({}, defaults.profile, parsed.profile || {}),
              permissions: Object.assign({}, defaults.permissions, parsed.permissions || {}),
              systemConfig: Object.assign({}, defaults.systemConfig, parsed.systemConfig || {}),
              auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : defaults.auditLog
            };
          }
        } catch (e) {}
      }
      return defaults;
    }

    setOwnerData(ownerData) {
      return this._writeRaw(KEYS.OWNER_DATA, JSON.stringify(ownerData));
    }

    appendOwnerAudit(actor, action, level) {
      const cur = this.getOwnerData();
      cur.auditLog.unshift({
        id: 'aud-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
        ts: new Date().toISOString(),
        actor: actor || 'Адміністратор',
        action: String(action || ''),
        level: level || 'INFO'
      });
      if (cur.auditLog.length > 60) cur.auditLog = cur.auditLog.slice(0, 60);
      this.setOwnerData(cur);
      return cur;
    }

    /** Звернення та запити у Центрі підтримки студента й викладача */
    getSupportTickets() {
      const r = this._readRaw(KEYS.SUPPORT_TICKETS);
      if (r.ok && r.value) {
        try {
          const arr = JSON.parse(r.value);
          if (Array.isArray(arr)) return arr;
        } catch (e) {}
      }
      return [
        {
          id: 'sup-1',
          role: 'Викладач ЦК F3',
          author: 'Солонинко Наталія Миколаївна',
          topic: 'Синхронізація тестових завдань із Google Формами',
          status: 'Вирішено',
          createdAt: new Date().toISOString()
        }
      ];
    }

    setSupportTickets(list) {
      return this._writeRaw(KEYS.SUPPORT_TICKETS, JSON.stringify(list));
    }

    /** Багатосторінкові нотатки (додавання, редагування, кольорові мітки) */
    getMultiNotes() {
      const r = this._readRaw(KEYS.MULTI_NOTES);
      if (r.ok && r.value) {
        try {
          const arr = JSON.parse(r.value);
          if (Array.isArray(arr)) return arr;
        } catch (e) {}
      }
      const seeded = [
        {
          id: 'mn-1',
          title: '📌 План засідання ЦК спеціальності F3 «Комп’ютерні науки»',
          category: 'ЦК F3',
          color: 'blue',
          pinned: true,
          content: '1. Затвердження тем курсових проєктів із ТСПП.\n2. Аналіз успішності та відвідуваності груп КН-21 та КН-31.\n3. Інтеграція ШІ-інструментів (Google Gemini & Gem-ботів) у лабораторний практикум.',
          updatedAt: new Date().toISOString()
        },
        {
          id: 'mn-2',
          title: '🌐 Тези до лекції з «Комп’ютерних мереж» (Модель OSI та маршрутизація)',
          category: 'Комп’ютерні мережі',
          color: 'emerald',
          pinned: false,
          content: 'Розглянути інкапсуляцію пакетів, розрахунок масок підмереж CIDR (/24, /26, /28) та налаштування таблиць маршрутизації.',
          updatedAt: new Date().toISOString()
        }
      ];
      this._writeRaw(KEYS.MULTI_NOTES, JSON.stringify(seeded));
      return seeded;
    }

    setMultiNotes(notesList) {
      return this._writeRaw(KEYS.MULTI_NOTES, JSON.stringify(notesList));
    }

    /** Заплановані онлайн-зустрічі, лекції та консультації у Google Meet */
    getMeetSchedule() {
      const r = this._readRaw(KEYS.MEET_SCHEDULE);
      if (r.ok && r.value) {
        try {
          const arr = JSON.parse(r.value);
          if (Array.isArray(arr)) return arr;
        } catch (e) {}
      }
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const dayAfter = new Date();
      dayAfter.setDate(dayAfter.getDate() + 3);

      const seeded = [
        {
          id: 'mt-1',
          title: 'Онлайн-лекція та розбір лабораторної: Комп’ютерні мережі (TCP/IP)',
          course: 'Комп’ютерні мережі',
          audience: 'Група КН-31 (F3)',
          date: localIso(tomorrow),
          time: '10:05',
          durationMin: 80,
          meetUrl: 'https://meet.google.com/new',
          notes: 'Демонстрація аналізу трафіку та підмереж IPv4'
        },
        {
          id: 'mt-2',
          title: 'Координаційна нарада ЦК спеціальності «Комп’ютерні науки» (F3)',
          course: 'ЦК Комп’ютерні науки (F3)',
          audience: 'Викладачі ЦК F3',
          date: localIso(dayAfter),
          time: '14:00',
          durationMin: 60,
          meetUrl: 'https://meet.google.com/new',
          notes: 'Узгодження графіка модульного контролю та захисту проєктів'
        }
      ];
      this._writeRaw(KEYS.MEET_SCHEDULE, JSON.stringify(seeded));
      return seeded;
    }

    setMeetSchedule(list) {
      return this._writeRaw(KEYS.MEET_SCHEDULE, JSON.stringify(list));
    }

    /** Налаштування AI (Gemini, Gem-бот та історія обчислень) */
    getAiConfig() {
      const r = this._readRaw(KEYS.AI_CONFIG);
      const base = {
        geminiUrl: DEFAULT_AI_CONFIG.geminiUrl,
        gemBotName: DEFAULT_AI_CONFIG.gemBotName,
        gemBotUrl: DEFAULT_AI_CONFIG.gemBotUrl,
        calcHistory: []
      };
      if (!r.ok || !r.value) return base;
      try {
        const parsed = JSON.parse(r.value);
        return Object.assign(base, parsed, {
          calcHistory: Array.isArray(parsed.calcHistory) ? parsed.calcHistory.slice(0, 20) : []
        });
      } catch (e) {
        return base;
      }
    }

    setAiConfig(patch) {
      const next = Object.assign(this.getAiConfig(), patch || {});
      this._writeRaw(KEYS.AI_CONFIG, JSON.stringify(next));
      return next;
    }

    getFlashcards() {
      const r = this._readRaw(KEYS.FLASHCARDS);
      if (!r.ok || r.value === null) return null;
      try {
        const arr = JSON.parse(r.value);
        return Array.isArray(arr) ? arr : null;
      } catch (e) {
        return null;
      }
    }

    setFlashcards(cards) {
      return this._writeRaw(KEYS.FLASHCARDS, JSON.stringify(cards));
    }

    getPortfolio() {
      const r = this._readRaw(KEYS.PORTFOLIO);
      if (!r.ok || !r.value) return null;
      try {
        const obj = JSON.parse(r.value);
        return (obj && typeof obj === 'object') ? obj : null;
      } catch (e) {
        return null;
      }
    }

    setPortfolio(portfolioData) {
      return this._writeRaw(KEYS.PORTFOLIO, JSON.stringify(portfolioData));
    }

    getHabitsState() {
      const r = this._readRaw(KEYS.HABITS);
      if (r.ok && r.value) {
        try {
          const parsed = JSON.parse(r.value);
          if (parsed && Array.isArray(parsed.items)) {
            return {
              items: parsed.items,
              history: (parsed.history && typeof parsed.history === 'object') ? parsed.history : {}
            };
          }
        } catch (e) {}
      }
      const seeded = {
        items: DEFAULT_HABITS.map((h) => Object.assign({}, h)),
        history: {}
      };
      const now = new Date();
      for (let d = 1; d <= 2; d++) {
        const prev = new Date(now);
        prev.setDate(prev.getDate() - d);
        seeded.history[localIso(prev)] = ['hb-1', 'hb-3'];
      }
      this._writeRaw(KEYS.HABITS, JSON.stringify(seeded));
      return seeded;
    }

    setHabitsState(state) {
      return this._writeRaw(KEYS.HABITS, JSON.stringify(state));
    }

    toggleHabit(habitId, dateIso) {
      const day = dateIso || localIso();
      const st = this.getHabitsState();
      const list = Array.isArray(st.history[day]) ? st.history[day].slice() : [];
      const idx = list.indexOf(habitId);
      let completed = false;
      if (idx === -1) {
        list.push(habitId);
        completed = true;
      } else {
        list.splice(idx, 1);
      }
      st.history[day] = list;
      this.setHabitsState(st);
      if (completed) {
        const item = st.items.find((x) => x.id === habitId);
        this.recordDailyMetric(day, 'xp', item ? (item.xp || 10) : 10);
        this.logEvent('🔥', 'Виконано звичку: «' + (item ? item.title : habitId) + '»', 'habit');
      }
      return { completed: completed, state: st };
    }

    getHabitStats(todayIso) {
      const today = todayIso || localIso();
      const st = this.getHabitsState();
      const todayDone = Array.isArray(st.history[today]) ? st.history[today].length : 0;
      let totalChecks = 0;
      const keys = Object.keys(st.history);
      for (let i = 0; i < keys.length; i++) {
        const arr = st.history[keys[i]];
        if (Array.isArray(arr)) totalChecks += arr.length;
      }
      let streak = 0;
      const baseParts = today.split('-').map(Number);
      const cursor = new Date(baseParts[0], baseParts[1] - 1, baseParts[2]);
      const act = this.getActivityLog();
      const hasTodayAny = todayDone > 0 || Boolean(act.daily[today] && (act.daily[today].tasksDone > 0 || act.daily[today].pomoMinutes > 0));
      if (!hasTodayAny) {
        cursor.setDate(cursor.getDate() - 1);
      }
      for (let step = 0; step < 365; step++) {
        const iso = localIso(cursor);
        const hArr = st.history[iso];
        const dRec = act.daily[iso];
        const activeDay = (Array.isArray(hArr) && hArr.length > 0) ||
          (dRec && (dRec.tasksDone > 0 || dRec.pomoMinutes > 0 || dRec.subtasksDone > 0));
        if (activeDay) {
          streak++;
          cursor.setDate(cursor.getDate() - 1);
        } else {
          break;
        }
      }
      return {
        totalHabits: st.items.length,
        todayDone: todayDone,
        totalChecks: totalChecks,
        streak: streak
      };
    }

    getActivityLog() {
      const r = this._readRaw(KEYS.ACTIVITY_LOG);
      if (r.ok && r.value) {
        try {
          const parsed = JSON.parse(r.value);
          if (parsed && typeof parsed === 'object') {
            return {
              events: Array.isArray(parsed.events) ? parsed.events : [],
              daily: (parsed.daily && typeof parsed.daily === 'object') ? parsed.daily : {}
            };
          }
        } catch (e) {}
      }
      const now = new Date();
      const seedDaily = {};
      const demoPattern = [1, 2, 1, 3, 2, 0, 2, 3, 1, 2, 4, 2, 3, 2];
      const pomoPattern = [25, 50, 25, 75, 50, 0, 25, 50, 25, 50, 75, 50, 50, 25];
      for (let i = 13; i >= 1; i--) {
        const dt = new Date(now);
        dt.setDate(dt.getDate() - i);
        const iso = localIso(dt);
        const idx = 13 - i;
        seedDaily[iso] = {
          tasksDone: demoPattern[idx] || 1,
          subtasksDone: (demoPattern[idx] || 1) * 2,
          pomoMinutes: pomoPattern[idx] || 25,
          xp: (demoPattern[idx] || 1) * 55 + 25
        };
      }
      const initial = {
        events: [
          {
            id: 'ev-init',
            time: new Date().toISOString(),
            icon: '🚀',
            text: 'Запущено екосистему StudyPlanner v7.4.2 (build 754) RS8 + Кабінет викладача F3',
            category: 'system'
          }
        ],
        daily: seedDaily
      };
      this._writeRaw(KEYS.ACTIVITY_LOG, JSON.stringify(initial));
      return initial;
    }

    logEvent(icon, text, category) {
      const log = this.getActivityLog();
      log.events.unshift({
        id: 'ev-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        time: new Date().toISOString(),
        icon: icon || '✨',
        text: String(text || '').slice(0, 160),
        category: category || 'task'
      });
      if (log.events.length > 45) log.events.length = 45;
      this._writeRaw(KEYS.ACTIVITY_LOG, JSON.stringify(log));
    }

    recordDailyMetric(dateIso, field, delta) {
      const day = dateIso || localIso();
      const log = this.getActivityLog();
      if (!log.daily[day]) {
        log.daily[day] = { tasksDone: 0, subtasksDone: 0, pomoMinutes: 0, xp: 0 };
      }
      const cur = Number(log.daily[day][field]) || 0;
      log.daily[day][field] = Math.max(0, cur + (Number(delta) || 0));

      const keys = Object.keys(log.daily).sort();
      while (keys.length > 90) {
        const oldest = keys.shift();
        delete log.daily[oldest];
      }
      this._writeRaw(KEYS.ACTIVITY_LOG, JSON.stringify(log));
    }

    getPomoStats() {
      const r = this._readRaw(KEYS.POMO_STATS);
      if (!r.ok || !r.value) return { sessions: 4, totalMinutes: 100 };
      try {
        const parsed = JSON.parse(r.value);
        return {
          sessions: Number(parsed.sessions) || 0,
          totalMinutes: Number(parsed.totalMinutes) || 0
        };
      } catch (e) {
        return { sessions: 0, totalMinutes: 0 };
      }
    }

    addPomoSession(minutes) {
      const mins = Math.max(1, Number(minutes) || 25);
      const cur = this.getPomoStats();
      cur.sessions += 1;
      cur.totalMinutes += mins;
      this._writeRaw(KEYS.POMO_STATS, JSON.stringify(cur));
      this.recordDailyMetric(localIso(), 'pomoMinutes', mins);
      this.recordDailyMetric(localIso(), 'xp', 25);
      this.logEvent('⏱️', 'Завершено фокус-сесію Pomodoro (' + mins + ' хв, +25 XP)', 'pomo');
      return cur;
    }

    exportFullSnapshot(tasksJsonArray) {
      return {
        schema: 'studyplanner.rs6.bundle',
        version: '7.2.2',
        build: 724,
        exportedAt: new Date().toISOString(),
        author: 'Максим Ковалишин (К-41 • @MaxNT_Official)',
        tasks: Array.isArray(tasksJsonArray) ? tasksJsonArray : (this.load().tasks || []),
        grades: this.getGrades() || [],
        portfolio: this.getPortfolio() || null,
        teacherData: this.getTeacherData() || null,
        teacherStudio: this.getTeacherStudio() || null,
        teacherPower: this.getTeacherPower() || null,
        ownerData: this.getOwnerData() || null,
        uiPrefs: this.getUiPrefs() || null,
        wordDocs: (SP.WordProcessor && SP.WordProcessor.load) ? SP.WordProcessor.load() : null,
        presentations: (SP.PresentationsStudio && SP.PresentationsStudio.load) ? SP.PresentationsStudio.load() : null,
        supportTickets: this.getSupportTickets() || [],
        multiNotes: this.getMultiNotes() || [],
        meetSchedule: this.getMeetSchedule() || [],
        aiConfig: this.getAiConfig(),
        flashcards: this.getFlashcards() || [],
        habits: this.getHabitsState(),
        notes: this.getNotes(),
        pomoStats: this.getPomoStats(),
        theme: this.getTheme(),
        themeConfig: this.getThemeConfig()
      };
    }

    importFullSnapshot(bundle) {
      if (!bundle || typeof bundle !== 'object') return false;
      if (Array.isArray(bundle.grades)) this.setGrades(bundle.grades);
      if (bundle.portfolio && typeof bundle.portfolio === 'object') this.setPortfolio(bundle.portfolio);
      if (bundle.teacherData && typeof bundle.teacherData === 'object') this.setTeacherData(bundle.teacherData);
      if (bundle.teacherStudio && typeof bundle.teacherStudio === 'object') this.setTeacherStudio(bundle.teacherStudio);
      if (bundle.teacherPower && typeof bundle.teacherPower === 'object') this.setTeacherPower(bundle.teacherPower);
      if (bundle.ownerData && typeof bundle.ownerData === 'object') this.setOwnerData(bundle.ownerData);
      if (bundle.uiPrefs && typeof bundle.uiPrefs === 'object') this.setUiPrefs(bundle.uiPrefs);
      if (Array.isArray(bundle.wordDocs)) this._writeRaw(KEYS.WORD_DOCS, JSON.stringify(bundle.wordDocs));
      if (Array.isArray(bundle.presentations)) this._writeRaw(KEYS.PRESENTATIONS, JSON.stringify(bundle.presentations));
      if (Array.isArray(bundle.supportTickets)) this.setSupportTickets(bundle.supportTickets);
      if (Array.isArray(bundle.multiNotes)) this.setMultiNotes(bundle.multiNotes);
      if (Array.isArray(bundle.meetSchedule)) this.setMeetSchedule(bundle.meetSchedule);
      if (bundle.aiConfig && typeof bundle.aiConfig === 'object') this.setAiConfig(bundle.aiConfig);
      if (Array.isArray(bundle.flashcards)) this.setFlashcards(bundle.flashcards);
      if (bundle.habits && Array.isArray(bundle.habits.items)) this.setHabitsState(bundle.habits);
      if (typeof bundle.notes === 'string') this.setNotes(bundle.notes);
      if (bundle.pomoStats && typeof bundle.pomoStats === 'object') {
        this._writeRaw(KEYS.POMO_STATS, JSON.stringify(bundle.pomoStats));
      }
      this.logEvent('📦', 'Відновлено комплексний знімок екосистеми StudyPlanner v7.4.2 (b728)', 'system');
      return true;
    }

    getDiagnostics() {
      let bytes = 0;
      const quotaBytes = 5 * 1024 * 1024;
      const segments = {
        tasks: 0,
        portfolio: 0,
        grades: 0,
        flashcards: 0,
        themes: 0,
        analytics: 0
      };

      try {
        for (let i = 0; i < global.localStorage.length; i++) {
          const k = global.localStorage.key(i);
          if (k && k.indexOf('studyplanner.') === 0) {
            const val = global.localStorage.getItem(k) || '';
            const itemBytes = (k.length + val.length) * 2;
            bytes += itemBytes;

            if (k === KEYS.TASKS || k === KEYS.BACKUP) segments.tasks += itemBytes;
            else if (k === KEYS.PORTFOLIO || k === KEYS.TEACHER_DATA) segments.portfolio += itemBytes;
            else if (k === KEYS.GRADES) segments.grades += itemBytes;
            else if (k === KEYS.FLASHCARDS || k === KEYS.MULTI_NOTES) segments.flashcards += itemBytes;
            else if (k === KEYS.THEME || k === KEYS.THEME_CONFIG || k === KEYS.THEME_CONFIG_LEGACY) segments.themes += itemBytes;
            else segments.analytics += itemBytes;
          }
        }
      } catch (e) {
        bytes = 0;
      }

      const toKB = (b) => Math.round((b / 1024) * 10) / 10;
      const usedKB = toKB(bytes);
      const percent = Math.min(100, Math.round((bytes / quotaBytes) * 1000) / 10);
      return {
        bytes: bytes,
        usedKB: usedKB,
        percent: percent,
        breakdownKB: {
          tasks: toKB(segments.tasks),
          portfolio: toKB(segments.portfolio),
          grades: toKB(segments.grades),
          flashcards: toKB(segments.flashcards),
          themes: toKB(segments.themes),
          analytics: toKB(segments.analytics)
        }
      };
    }
  }

  SP.TaskStorage = TaskStorage;
  SP.DEFAULT_THEME_CONFIG = DEFAULT_THEME_CONFIG;
  SP.DEFAULT_TABLE_PREFS = DEFAULT_TABLE_PREFS;
  SP.DEFAULT_HABITS = DEFAULT_HABITS;
  SP.STORAGE_KEYS = KEYS;
  SP.STORAGE_KEY = KEYS.TASKS;
})(window);
