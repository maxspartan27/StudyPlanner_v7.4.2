/**
 * taskManager.js — [Core Layer] предметна модель, аналітичні індекси та бізнес-логіка (SP.Task, SP.TaskManager).
 * Версія 7.1 (build 712) RS6 (Redstone 6) — Автор: Максим Ковалишин.
 * Архітектурні покращення та оптимізації v7.1 RS6:
 * - O(1) хеш-індекс завдань за ID (Map) та кешований _searchIndex у кожному Task.
 * - Підтримка закріплення завдань (pinned), часового бюджету (estimatedMinutes), готових академічних шаблонів (TEMPLATES).
 * - Автоматична класифікація Матриці Ейзенхауера (2x2), групування Таймлайну та інтелектуальний радник пріоритетів.
 * - Двосторонній стек Undo / Redo (Ctrl+Z / Ctrl+Y, до 20 знімків стану), пакетні дії та експорт .JSON / .CSV / .MD / .ICS.
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});

  const PRIORITY = Object.freeze({
    LOW: { code: 'LOW', label: 'Низький', rank: 0 },
    MEDIUM: { code: 'MEDIUM', label: 'Середній', rank: 1 },
    HIGH: { code: 'HIGH', label: 'Високий', rank: 2 }
  });

  const STATUS = Object.freeze({
    PLANNED: { code: 'PLANNED', label: 'Заплановано' },
    IN_PROGRESS: { code: 'IN_PROGRESS', label: 'У роботі' },
    DONE: { code: 'DONE', label: 'Виконано' }
  });

  const SORT_MODE = Object.freeze({
    BY_DATE: 'BY_DATE',
    BY_PRIORITY: 'BY_PRIORITY',
    BY_STATUS: 'BY_STATUS',
    BY_PROGRESS: 'BY_PROGRESS',
    BY_ESTIMATE: 'BY_ESTIMATE',
    BY_SUBJECT: 'BY_SUBJECT',
    BY_TITLE: 'BY_TITLE',
    BY_NEWEST: 'BY_NEWEST'
  });

  const RANKS = Object.freeze([
    { level: 1, min: 0, title: '🌱 Новачок планування', next: 90 },
    { level: 2, min: 90, title: '📘 Бакалавр фокусу', next: 200 },
    { level: 3, min: 200, title: '⚡ Дослідник дисциплін', next: 340 },
    { level: 4, min: 340, title: '🎓 Магістр продуктивності', next: 520 },
    { level: 5, min: 520, title: '🚀 Інженер систем знань', next: 740 },
    { level: 6, min: 740, title: '🏆 Академічна легенда', next: 1000 },
    { level: 7, min: 1000, title: '💎 Візіонер портфоліо', next: 1350 },
    { level: 8, min: 1350, title: '👑 Грандмайстер RS6', next: 2000 }
  ]);

  const TEMPLATES = Object.freeze([
    {
      id: 'coursework',
      icon: '🎓',
      label: 'Курсова / Наукова робота',
      title: 'Підготовка та захист курсового дослідження',
      subject: 'Фахова дисципліна',
      daysOffset: 10,
      priority: 'HIGH',
      estimatedMinutes: 180,
      tags: ['Курсова', 'Дослідження', 'Захист'],
      imageUrl: 'img/web/photo-literature.jpg',
      description: 'Повний цикл виконання курсової роботи: від затвердження плану та огляду джерел до практичної реалізації й презентації.',
      steps: [
        'Узгодити тему, мету та структуру розділів із керівником',
        'Опрацювати наукові джерела та оформити бібліографію',
        'Написати теоретичний розділ та методологію',
        'Реалізувати практичну / розрахункову частину проєкту',
        'Перевірити унікальність тексту та оформлення за ДСТУ',
        'Створити слайди презентації та виступ на захист'
      ]
    },
    {
      id: 'exam_sprint',
      icon: '🔥',
      label: 'Спринт до іспиту на 90+ (ECTS A)',
      title: 'Інтенсивна підготовка до семестрового іспиту',
      subject: 'Вища математика',
      daysOffset: 4,
      priority: 'HIGH',
      estimatedMinutes: 120,
      tags: ['Іспит', 'ECTS-A', 'Терміново'],
      imageUrl: 'img/web/photo-math.jpg',
      description: 'Систематизація білетів, тренування типових задач і перевірка формул у 3D-тренажері флеш-карток.',
      steps: [
        'Зібрати перелік екзаменаційних питань та критерії оцінювання',
        'Опрацювати ключові теореми та формули у флеш-картках',
        'Розв’язати 5 типових практичних задач підвищеної складності',
        'Провести пробне тестування з таймером Pomodoro',
        'Короткий вечірній повтор конспекту перед іспитом'
      ]
    },
    {
      id: 'portfolio_app',
      icon: '💼',
      label: 'ІТ-проєкт у Портфоліо (Web + Python)',
      title: 'Розробка повнофункціонального проєкту для Портфоліо',
      subject: 'Вебпрограмування та Python',
      daysOffset: 7,
      priority: 'HIGH',
      estimatedMinutes: 150,
      tags: ['Портфоліо', 'Python', 'Web', 'RS6'],
      imageUrl: 'img/web/photo-code.jpg',
      description: 'Проєктування архітектури, реалізація клієнтського UI та Python API, оптимізація швидкодії й публікація кейсу в Портфоліо.',
      steps: [
        'Спроєктувати модульну архітектуру та дизайн-систему UI',
        'Реалізувати ядро бізнес-логіки та інтерактивні компоненти',
        'Написати Python-модуль аналітики та REST-синхронізації',
        'Провести профілювання 60+ FPS та доступності WCAG',
        'Оформити документацію README та додати кейс у Портфоліо'
      ]
    },
    {
      id: 'lab_defense',
      icon: '🧪',
      label: 'Лабораторний практикум і звіт',
      title: 'Виконання та захист лабораторної роботи',
      subject: 'Фізика',
      daysOffset: 3,
      priority: 'MEDIUM',
      estimatedMinutes: 90,
      tags: ['Лабораторна', 'Практикум'],
      imageUrl: 'img/web/photo-physics.jpg',
      description: 'Проведення серії вимірювань, розрахунок похибок, побудова графіків та підготовка відповідей на контрольні запитання.',
      steps: [
        'Ознайомитися з методичними вказівками та теоретичним блоком',
        'Виконати експериментальні заміри / написати програмний код',
        'Побудувати таблиці результатів, графіки та висновки',
        'Підготуватися до усного захисту лабораторної роботи'
      ]
    }
  ]);

  function todayISO(now) {
    const d = now || new Date();
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function shiftIsoDate(iso, deltaDays) {
    const parts = String(iso || '').split('-').map(Number);
    if (parts.length !== 3) return todayISO();
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    d.setDate(d.getDate() + Number(deltaDays || 0));
    return todayISO(d);
  }

  function newId(prefix) {
    return (prefix || 't-') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  class Task {
    constructor(fields) {
      Object.assign(this, fields);
      if (!this.imageUrl) this.imageUrl = '';
      if (!Array.isArray(this.subtasks)) this.subtasks = [];
      if (!Array.isArray(this.tags)) this.tags = [];
      this.pinned = Boolean(this.pinned);
      this.estimatedMinutes = SP.Validator && SP.Validator.sanitizeEstimate
        ? SP.Validator.sanitizeEstimate(this.estimatedMinutes)
        : (Number(this.estimatedMinutes) || 45);
      if (!this.completedAt) this.completedAt = '';
      this._rebuildSearchIndex();
    }

    _rebuildSearchIndex() {
      const subText = this.subtasks.map((s) => s.text).join(' ');
      this._searchIndex = (
        (this.title || '') + '\n' +
        (this.subject || '') + '\n' +
        (this.description || '') + '\n' +
        this.tags.join(' ') + '\n' +
        subText
      ).toLocaleLowerCase('uk-UA');
    }

    clone() {
      return new Task(this.toJSON());
    }

    toJSON() {
      return {
        id: this.id,
        title: this.title,
        subject: this.subject,
        description: this.description,
        dueDate: this.dueDate,
        priority: this.priority,
        status: this.status,
        imageUrl: this.imageUrl || '',
        pinned: Boolean(this.pinned),
        estimatedMinutes: Number(this.estimatedMinutes) || 45,
        completedAt: this.completedAt || '',
        subtasks: this.subtasks.map((s) => ({
          id: s.id || newId('st-'),
          text: String(s.text || ''),
          done: Boolean(s.done)
        })),
        tags: this.tags.slice(),
        createdAt: this.createdAt,
        updatedAt: this.updatedAt
      };
    }

    touch() {
      this.updatedAt = new Date().toISOString();
      this._rebuildSearchIndex();
    }

    update(values) {
      this.title = values.title;
      this.subject = values.subject;
      this.description = values.description;
      this.dueDate = values.dueDate;
      if (values.priority) this.priority = values.priority;
      if (values.status) {
        if (values.status === 'DONE' && this.status !== 'DONE') {
          this.completedAt = new Date().toISOString();
        } else if (values.status !== 'DONE') {
          this.completedAt = '';
        }
        this.status = values.status;
      }
      if (values.imageUrl !== undefined) this.imageUrl = values.imageUrl;
      if (values.subtasks !== undefined) this.subtasks = values.subtasks;
      if (values.tags !== undefined) this.tags = values.tags;
      if (values.estimatedMinutes !== undefined) this.estimatedMinutes = values.estimatedMinutes;
      if (values.pinned !== undefined) this.pinned = Boolean(values.pinned);
      this.touch();
    }

    changePriority(code) { this.priority = code; this.touch(); }
    changeStatus(code) {
      if (code === 'DONE' && this.status !== 'DONE') {
        this.completedAt = new Date().toISOString();
      } else if (code !== 'DONE') {
        this.completedAt = '';
      }
      this.status = code;
      this.touch();
    }

    subtaskProgress() {
      const total = this.subtasks.length;
      if (total === 0) return { total: 0, done: 0, percent: 0 };
      let done = 0;
      for (let i = 0; i < total; i++) {
        if (this.subtasks[i].done) done++;
      }
      return { total, done, percent: Math.round((done / total) * 100) };
    }

    isOverdue(today) {
      return this.status !== 'DONE' && this.dueDate < (today || todayISO());
    }

    daysUntilDue(today) {
      const tStr = today || todayISO();
      const tParts = tStr.split('-').map(Number);
      const dParts = String(this.dueDate).split('-').map(Number);
      if (tParts.length !== 3 || dParts.length !== 3) return 0;
      const tDate = new Date(tParts[0], tParts[1] - 1, tParts[2]);
      const dDate = new Date(dParts[0], dParts[1] - 1, dParts[2]);
      return Math.round((dDate - tDate) / 86400000);
    }
  }

  class TaskManager {
    constructor(storage, validator) {
      this.storage = storage;
      this.validator = validator;
      this.tasks = [];
      this._byId = new Map();
      this._undoStack = [];
      this._redoStack = [];
      this.readError = null;
      this.reload();
    }

    _syncIndex(taskList) {
      this.tasks = taskList;
      this._byId.clear();
      for (let i = 0; i < taskList.length; i++) {
        this._byId.set(taskList[i].id, taskList[i]);
      }
    }

    _pushUndo(actionLabel) {
      if (this._undoStack.length >= 20) this._undoStack.shift();
      this._undoStack.push({
        label: actionLabel,
        snapshot: this.tasks.map((t) => t.toJSON())
      });
      this._redoStack = [];
    }

    canUndo() {
      return this._undoStack.length > 0 && !this.readError;
    }

    canRedo() {
      return this._redoStack.length > 0 && !this.readError;
    }

    undoLast() {
      if (!this.canUndo()) return { ok: false, error: 'Немає дій для скасування.' };
      const entry = this._undoStack.pop();
      const currentSnapshot = this.tasks.map((t) => t.toJSON());
      const restored = entry.snapshot.map((raw) => new Task(raw));
      const res = this._persist(restored);
      if (res.ok) {
        if (this._redoStack.length >= 20) this._redoStack.shift();
        this._redoStack.push({ label: entry.label, snapshot: currentSnapshot });
        return { ok: true, label: entry.label };
      }
      return { ok: false, error: res.error };
    }

    redoLast() {
      if (!this.canRedo()) return { ok: false, error: 'Немає скасованих дій для повтору.' };
      const entry = this._redoStack.pop();
      const currentSnapshot = this.tasks.map((t) => t.toJSON());
      const restored = entry.snapshot.map((raw) => new Task(raw));
      const res = this._persist(restored);
      if (res.ok) {
        if (this._undoStack.length >= 20) this._undoStack.shift();
        this._undoStack.push({ label: entry.label, snapshot: currentSnapshot });
        return { ok: true, label: entry.label };
      }
      return { ok: false, error: res.error };
    }

    reload() {
      const res = this.storage.load();
      if (res.ok) {
        this._syncIndex(res.tasks.map((t) => new Task(t)));
        this.readError = null;
      } else {
        this._syncIndex([]);
        this.readError = res.error;
      }
      return res;
    }

    startEmpty() {
      this.storage.backupRaw();
      this._syncIndex([]);
      this._undoStack = [];
      this._redoStack = [];
      this.readError = null;
    }

    _persist(nextTasks) {
      if (this.readError) return { ok: false, error: 'Збереження вимкнено через помилку читання даних.' };
      const res = this.storage.save(nextTasks.map((t) => t.toJSON()));
      if (res.ok) this._syncIndex(nextTasks);
      return res;
    }

    _log(icon, text, cat) {
      if (this.storage && typeof this.storage.logEvent === 'function') {
        this.storage.logEvent(icon, text, cat);
      }
    }

    _metric(field, delta) {
      if (this.storage && typeof this.storage.recordDailyMetric === 'function') {
        this.storage.recordDailyMetric(todayISO(), field, delta);
      }
    }

    /** Пошук завдання за O(1) через Map-індекс */
    getTask(id) {
      return this._byId.get(id) || null;
    }

    getSubjects() {
      const collator = SP.ukCollator || { compare: (a, b) => a.localeCompare(b, 'uk') };
      return Array.from(new Set(this.tasks.map((t) => t.subject))).sort(collator.compare);
    }

    getTags() {
      const set = new Set();
      for (let i = 0; i < this.tasks.length; i++) {
        const tags = this.tasks[i].tags;
        for (let j = 0; j < tags.length; j++) set.add(tags[j]);
      }
      const collator = SP.ukCollator || { compare: (a, b) => a.localeCompare(b, 'uk') };
      return Array.from(set).sort(collator.compare);
    }

    createTask(data) {
      const check = this.validator.validate(data);
      if (!check.valid) return { ok: false, errors: check.errors };
      this._pushUndo('створення завдання');
      const now = new Date().toISOString();
      const task = new Task({
        id: newId('t-'),
        title: check.values.title,
        subject: check.values.subject,
        description: check.values.description,
        dueDate: check.values.dueDate,
        priority: check.values.priority || 'MEDIUM',
        status: check.values.status || 'PLANNED',
        imageUrl: check.values.imageUrl || '',
        subtasks: check.values.subtasks || [],
        tags: check.values.tags || [],
        estimatedMinutes: check.values.estimatedMinutes || 45,
        pinned: Boolean(check.values.pinned),
        completedAt: check.values.status === 'DONE' ? now : '',
        createdAt: now,
        updatedAt: now
      });
      const res = this._persist(this.tasks.concat([task]));
      if (!res.ok) {
        this._undoStack.pop();
        return { ok: false, error: res.error };
      }
      this._log('➕', 'Додано завдання: «' + task.title.slice(0, 44) + '» (' + task.subject + ')', 'task');
      if (task.status === 'DONE') {
        this._metric('tasksDone', 1);
        this._metric('xp', 50);
      }
      return { ok: true, task: task };
    }

    /** Швидке створення структурованого завдання з академічного шаблону RS6 */
    createFromTemplate(templateId, customSubject) {
      const tpl = TEMPLATES.find((x) => x.id === templateId);
      if (!tpl) return { ok: false, error: 'Шаблон не знайдено.' };
      const due = shiftIsoDate(todayISO(), tpl.daysOffset);
      return this.createTask({
        title: tpl.title,
        subject: (customSubject && customSubject.trim()) ? customSubject.trim() : tpl.subject,
        description: tpl.description,
        dueDate: due,
        priority: tpl.priority,
        status: 'PLANNED',
        imageUrl: tpl.imageUrl || '',
        estimatedMinutes: tpl.estimatedMinutes,
        pinned: true,
        tags: tpl.tags.slice(),
        subtasks: tpl.steps.map((txt, idx) => ({
          id: newId('st-' + idx + '-'),
          text: txt,
          done: false
        }))
      });
    }

    /** Закріплення / відкріплення важливого завдання (📌 Pin) */
    togglePin(id) {
      const current = this.getTask(id);
      if (!current) return { ok: false, error: 'Завдання не знайдено.' };
      this._pushUndo(current.pinned ? 'відкріплення завдання' : 'закріплення завдання');
      const next = current.clone();
      next.pinned = !next.pinned;
      next.touch();
      const res = this._persist(this.tasks.map((t) => (t.id === id ? next : t)));
      if (!res.ok) this._undoStack.pop();
      return res.ok ? { ok: true, task: next } : { ok: false, error: res.error };
    }

    /** Швидке часткове inline-оновлення комірок у Розумній Таблиці */
    patchTask(id, partial) {
      const current = this.getTask(id);
      if (!current) return { ok: false, error: 'Завдання не знайдено.' };
      const merged = {
        title: partial.title !== undefined ? partial.title : current.title,
        subject: partial.subject !== undefined ? partial.subject : current.subject,
        description: partial.description !== undefined ? partial.description : current.description,
        dueDate: partial.dueDate !== undefined ? partial.dueDate : current.dueDate,
        priority: partial.priority !== undefined ? partial.priority : current.priority,
        status: partial.status !== undefined ? partial.status : current.status,
        imageUrl: partial.imageUrl !== undefined ? partial.imageUrl : current.imageUrl,
        subtasks: partial.subtasks !== undefined ? partial.subtasks : current.subtasks,
        tags: partial.tags !== undefined ? partial.tags : current.tags,
        estimatedMinutes: partial.estimatedMinutes !== undefined ? partial.estimatedMinutes : current.estimatedMinutes,
        pinned: partial.pinned !== undefined ? partial.pinned : current.pinned
      };
      const check = this.validator.validate(merged);
      if (!check.valid) {
        const firstErr = Object.values(check.errors)[0] || 'Некоректні дані поля.';
        return { ok: false, error: firstErr, errors: check.errors };
      }
      this._pushUndo('швидке редагування в таблиці');
      const next = current.clone();
      next.update(check.values);
      const res = this._persist(this.tasks.map((t) => (t.id === id ? next : t)));
      if (!res.ok) this._undoStack.pop();
      return res.ok ? { ok: true, task: next } : { ok: false, error: res.error };
    }

    duplicateTask(id) {
      const current = this.getTask(id);
      if (!current) return { ok: false, error: 'Завдання не знайдено.' };
      this._pushUndo('дублювання завдання');
      const now = new Date().toISOString();
      const copy = new Task({
        id: newId('t-'),
        title: (current.title + ' (копія)').slice(0, 120),
        subject: current.subject,
        description: current.description,
        dueDate: current.dueDate,
        priority: current.priority,
        status: 'PLANNED',
        imageUrl: current.imageUrl || '',
        pinned: false,
        estimatedMinutes: current.estimatedMinutes || 45,
        subtasks: current.subtasks.map((s) => ({ id: newId('st-'), text: s.text, done: false })),
        tags: current.tags.slice(),
        createdAt: now,
        updatedAt: now
      });
      const res = this._persist(this.tasks.concat([copy]));
      if (!res.ok) this._undoStack.pop();
      return res.ok ? { ok: true, task: copy } : { ok: false, error: res.error };
    }

    updateTask(id, data) {
      const current = this.getTask(id);
      if (!current) return { ok: false, error: 'Завдання не знайдено.' };
      const check = this.validator.validate(Object.assign({
        status: current.status,
        pinned: current.pinned,
        estimatedMinutes: current.estimatedMinutes
      }, data));
      if (!check.valid) return { ok: false, errors: check.errors };
      this._pushUndo('редагування завдання');
      const next = current.clone();
      const wasDone = current.status === 'DONE';
      next.update(check.values);
      const res = this._persist(this.tasks.map((t) => (t.id === id ? next : t)));
      if (!res.ok) {
        this._undoStack.pop();
        return { ok: false, error: res.error };
      }
      if (!wasDone && next.status === 'DONE') {
        this._metric('tasksDone', 1);
        this._metric('xp', 50);
        this._log('✅', 'Виконано завдання: «' + next.title.slice(0, 44) + '» (+50 XP)', 'done');
      }
      return { ok: true, task: next };
    }

    changePriority(id, code) {
      return this._mutate(id, code, PRIORITY, 'зміну пріоритету', (t) => t.changePriority(code));
    }

    changeStatus(id, code) {
      const current = this.getTask(id);
      const wasDone = current ? current.status === 'DONE' : false;
      const res = this._mutate(id, code, STATUS, 'зміну статусу', (t) => t.changeStatus(code));
      if (res.ok && !wasDone && code === 'DONE') {
        this._metric('tasksDone', 1);
        this._metric('xp', 50);
        this._log('✅', 'Завершено завдання: «' + res.task.title.slice(0, 44) + '» (+50 XP)', 'done');
      }
      return res;
    }

    cycleTaskStatus(id) {
      const current = this.getTask(id);
      if (!current) return { ok: false, error: 'Завдання не знайдено.' };
      const order = ['PLANNED', 'IN_PROGRESS', 'DONE'];
      const nextCode = order[(order.indexOf(current.status) + 1) % order.length];
      return this.changeStatus(id, nextCode);
    }

    toggleSubtask(taskId, subId) {
      const current = this.getTask(taskId);
      if (!current) return { ok: false, error: 'Завдання не знайдено.' };
      const next = current.clone();
      let found = false;
      let checkedNow = false;
      next.subtasks = next.subtasks.map((s) => {
        if (s.id === subId) {
          found = true;
          checkedNow = !s.done;
          return { id: s.id, text: s.text, done: !s.done };
        }
        return s;
      });
      if (!found) return { ok: false, error: 'Етап не знайдено.' };
      next.touch();
      const res = this._persist(this.tasks.map((t) => (t.id === taskId ? next : t)));
      if (res.ok && checkedNow) {
        this._metric('subtasksDone', 1);
        this._metric('xp', 10);
      }
      return res.ok ? { ok: true, task: next } : { ok: false, error: res.error };
    }

    addSubtask(taskId, text) {
      const current = this.getTask(taskId);
      if (!current) return { ok: false, error: 'Завдання не знайдено.' };
      const clean = String(text || '').trim().slice(0, 180);
      if (!clean) return { ok: false, error: 'Введіть текст етапу.' };
      if (current.subtasks.length >= 30) return { ok: false, error: 'Досягнуто ліміт підзавдань (30).' };
      const next = current.clone();
      next.subtasks.push({ id: newId('st-'), text: clean, done: false });
      next.touch();
      const res = this._persist(this.tasks.map((t) => (t.id === taskId ? next : t)));
      return res.ok ? { ok: true, task: next } : { ok: false, error: res.error };
    }

    removeSubtask(taskId, subId) {
      const current = this.getTask(taskId);
      if (!current) return { ok: false, error: 'Завдання не знайдено.' };
      const next = current.clone();
      next.subtasks = next.subtasks.filter((s) => s.id !== subId);
      next.touch();
      const res = this._persist(this.tasks.map((t) => (t.id === taskId ? next : t)));
      return res.ok ? { ok: true, task: next } : { ok: false, error: res.error };
    }

    _mutate(id, code, allowed, undoLabel, apply) {
      const current = this.getTask(id);
      if (!current) return { ok: false, error: 'Завдання не знайдено.' };
      if (!Object.prototype.hasOwnProperty.call(allowed, code)) return { ok: false, error: 'Недопустиме значення.' };
      this._pushUndo(undoLabel);
      const next = current.clone();
      apply(next);
      const res = this._persist(this.tasks.map((t) => (t.id === id ? next : t)));
      if (!res.ok) this._undoStack.pop();
      return res.ok ? { ok: true, task: next } : { ok: false, error: res.error };
    }

    deleteTask(id) {
      const target = this.getTask(id);
      if (!target) return { ok: false, error: 'Завдання не знайдено.' };
      this._pushUndo('видалення «' + target.title.slice(0, 28) + '»');
      const res = this._persist(this.tasks.filter((t) => t.id !== id));
      if (!res.ok) this._undoStack.pop();
      else this._log('🗑️', 'Видалено завдання: «' + target.title.slice(0, 40) + '»', 'delete');
      return res.ok ? { ok: true, undoAvailable: true } : { ok: false, error: res.error };
    }

    /* ---------- Пакетні інструменти для Розумної Таблиці RS6 ---------- */
    bulkChangeStatus(ids, code) {
      if (!Object.prototype.hasOwnProperty.call(STATUS, code)) return { ok: false, error: 'Некоректний статус.' };
      const idSet = new Set(ids || []);
      let changed = 0;
      const preview = this.tasks.map((t) => {
        if (idSet.has(t.id) && t.status !== code) {
          changed++;
          const c = t.clone();
          c.changeStatus(code);
          return c;
        }
        return t;
      });
      if (changed === 0) return { ok: true, count: 0 };
      this._pushUndo('масову зміну статусу (' + changed + ')');
      const res = this._persist(preview);
      if (!res.ok) this._undoStack.pop();
      else if (code === 'DONE') {
        this._metric('tasksDone', changed);
        this._metric('xp', changed * 50);
        this._log('🎉', 'Масово виконано завдань: ' + changed + ' (+' + (changed * 50) + ' XP)', 'done');
      }
      return res.ok ? { ok: true, count: changed } : res;
    }

    bulkChangePriority(ids, code) {
      if (!Object.prototype.hasOwnProperty.call(PRIORITY, code)) return { ok: false, error: 'Некоректний пріоритет.' };
      const idSet = new Set(ids || []);
      let changed = 0;
      const preview = this.tasks.map((t) => {
        if (idSet.has(t.id) && t.priority !== code) {
          changed++;
          const c = t.clone();
          c.changePriority(code);
          return c;
        }
        return t;
      });
      if (changed === 0) return { ok: true, count: 0 };
      this._pushUndo('масову зміну пріоритету (' + changed + ')');
      const res = this._persist(preview);
      if (!res.ok) this._undoStack.pop();
      return res.ok ? { ok: true, count: changed } : res;
    }

    bulkShiftDueDate(ids, deltaDays) {
      const idSet = new Set(ids || []);
      let changed = 0;
      const preview = this.tasks.map((t) => {
        if (idSet.has(t.id)) {
          changed++;
          const c = t.clone();
          c.dueDate = shiftIsoDate(c.dueDate, deltaDays);
          c.touch();
          return c;
        }
        return t;
      });
      if (changed === 0) return { ok: true, count: 0 };
      this._pushUndo('перенесення дедлайнів (' + changed + ')');
      const res = this._persist(preview);
      if (!res.ok) this._undoStack.pop();
      return res.ok ? { ok: true, count: changed } : res;
    }

    bulkDeleteTasks(ids) {
      const idSet = new Set(ids || []);
      const remaining = this.tasks.filter((t) => !idSet.has(t.id));
      const removed = this.tasks.length - remaining.length;
      if (removed === 0) return { ok: true, count: 0 };
      this._pushUndo('масове видалення (' + removed + ' завд.)');
      const res = this._persist(remaining);
      if (!res.ok) this._undoStack.pop();
      return res.ok ? { ok: true, count: removed } : res;
    }

    bulkDuplicateTasks(ids) {
      const idSet = new Set(ids || []);
      const copies = [];
      const now = new Date().toISOString();
      for (let i = 0; i < this.tasks.length; i++) {
        const t = this.tasks[i];
        if (!idSet.has(t.id)) continue;
        copies.push(new Task({
          id: newId('t-'),
          title: (t.title + ' (копія)').slice(0, 120),
          subject: t.subject,
          description: t.description,
          dueDate: t.dueDate,
          priority: t.priority,
          status: 'PLANNED',
          imageUrl: t.imageUrl || '',
          pinned: false,
          estimatedMinutes: t.estimatedMinutes || 45,
          subtasks: t.subtasks.map((s) => ({ id: newId('st-'), text: s.text, done: false })),
          tags: t.tags.slice(),
          createdAt: now,
          updatedAt: now
        }));
      }
      if (copies.length === 0) return { ok: true, count: 0 };
      this._pushUndo('дублювання обраних (' + copies.length + ')');
      const res = this._persist(this.tasks.concat(copies));
      if (!res.ok) this._undoStack.pop();
      return res.ok ? { ok: true, count: copies.length } : res;
    }

    completeAllTasks(ids) {
      return this.bulkChangeStatus(ids, 'DONE');
    }

    clearCompletedTasks() {
      const before = this.tasks.length;
      const remaining = this.tasks.filter((t) => t.status !== 'DONE');
      const removed = before - remaining.length;
      if (removed === 0) return { ok: true, removed: 0 };
      this._pushUndo('очищення виконаних (' + removed + ')');
      const res = this._persist(remaining);
      if (!res.ok) this._undoStack.pop();
      return { ok: res.ok, error: res.error, removed: removed, undoAvailable: res.ok };
    }

    /** Зведена аналітика, Індекс продуктивності 0..100, часовий бюджет і ранг XP v7.1 RS6 */
    getStats(today, extraStats) {
      const day = today || todayISO();
      const total = this.tasks.length;
      let planned = 0, inProgress = 0, done = 0, overdue = 0, dueToday = 0, pinnedCount = 0;
      let high = 0, medium = 0, low = 0;
      let subtasksDone = 0, subtasksTotal = 0, withImages = 0, dueSoon = 0;
      let totalMinutes = 0, remainingMinutes = 0, doneMinutes = 0;

      for (let i = 0; i < total; i++) {
        const t = this.tasks[i];
        const est = Number(t.estimatedMinutes) || 45;
        totalMinutes += est;
        if (t.pinned) pinnedCount++;
        if (t.imageUrl) withImages++;
        if (t.priority === 'HIGH') high++;
        else if (t.priority === 'LOW') low++;
        else medium++;

        const sp = t.subtaskProgress();
        subtasksDone += sp.done;
        subtasksTotal += sp.total;

        if (t.status === 'DONE') {
          done++;
          doneMinutes += est;
        } else {
          remainingMinutes += est;
          if (t.status === 'IN_PROGRESS') inProgress++;
          else planned++;
          if (t.isOverdue(day)) {
            overdue++;
          } else {
            const diff = t.daysUntilDue(day);
            if (diff === 0) dueToday++;
            if (diff >= 0 && diff <= 3) dueSoon++;
          }
        }
      }

      const ex = extraStats || {};
      const pomoSessions = ex.pomoSessions || 0;
      const masteredCards = ex.masteredCards || 0;
      const passedCourses = ex.passedCourses || 0;
      const portfolioProjects = ex.portfolioProjects || 0;
      const habitChecks = ex.habitChecks || 0;
      const streak = ex.streak || 0;

      const percent = total > 0 ? Math.round((done / total) * 100) : 0;
      const subPercent = subtasksTotal > 0 ? Math.round((subtasksDone / subtasksTotal) * 100) : percent;
      const overduePenalty = total > 0 ? Math.min(35, Math.round((overdue / total) * 65)) : 0;
      const focusBonus = Math.min(20, pomoSessions * 3 + Math.min(10, streak * 2));
      const productivityIndex = total === 0
        ? Math.min(100, 45 + focusBonus)
        : Math.max(8, Math.min(100, Math.round(percent * 0.55 + subPercent * 0.25 + 20 + focusBonus - overduePenalty)));

      const xp =
        done * 50 +
        inProgress * 20 +
        planned * 5 +
        subtasksDone * 10 +
        pomoSessions * 25 +
        masteredCards * 15 +
        passedCourses * 30 +
        portfolioProjects * 40 +
        habitChecks * 12;

      let currentRank = RANKS[0];
      for (let r = 0; r < RANKS.length; r++) {
        if (xp >= RANKS[r].min) currentRank = RANKS[r];
      }
      const span = Math.max(1, currentRank.next - currentRank.min);
      const rankProgress = Math.min(100, Math.round(((xp - currentRank.min) / span) * 100));

      return {
        total, planned, inProgress, done, overdue, dueSoon, dueToday, pinnedCount,
        high, medium, low,
        withImages, subtasksDone, subtasksTotal, subPercent,
        totalMinutes, remainingMinutes, doneMinutes,
        percent, productivityIndex, xp,
        rankLevel: currentRank.level,
        rankTitle: currentRank.title,
        nextRankXp: currentRank.next,
        rankProgress
      };
    }

    /** Автоматична класифікація активних завдань у Матрицю Ейзенхауера (2x2) */
    getEisenhowerMatrix(today) {
      const day = today || todayISO();
      const q1 = []; // Терміново + Важливо (Зробити негайно)
      const q2 = []; // Не терміново + Важливо (Стратегічний план)
      const q3 = []; // Терміново + Менш критично (Швидке закриття)
      const q4 = []; // Резерв / Низький пріоритет

      const active = this.tasks.filter((t) => t.status !== 'DONE');
      active.sort((a, b) => a.daysUntilDue(day) - b.daysUntilDue(day));

      for (let i = 0; i < active.length; i++) {
        const t = active[i];
        const diff = t.daysUntilDue(day);
        const isUrgent = diff <= 2; // прострочені, сьогодні, завтра або післязавтра
        const isImportant = t.priority === 'HIGH' || t.pinned || (t.priority === 'MEDIUM' && t.subtasks.length >= 2);

        if (isUrgent && isImportant) q1.push(t);
        else if (!isUrgent && isImportant) q2.push(t);
        else if (isUrgent && !isImportant) q3.push(t);
        else q4.push(t);
      }

      return { q1, q2, q3, q4 };
    }

    /** Хронологічне групування завдань для режиму Таймлайну (Roadmap RS6) */
    getTimelineBuckets(tasks, today) {
      const day = today || todayISO();
      const buckets = [
        { id: 'overdue', icon: '🚨', label: 'Прострочені дедлайни (потребують уваги)', accent: 'danger', items: [] },
        { id: 'today', icon: '🔥', label: 'Сьогодні у фокусі', accent: 'warn', items: [] },
        { id: 'soon', icon: '⚡', label: 'Найближчі 3 дні', accent: 'primary', items: [] },
        { id: 'week', icon: '📅', label: 'Горизонт тижня (4–7 днів)', accent: 'primary', items: [] },
        { id: 'later', icon: '🔭', label: 'Стратегічна перспектива (8+ днів)', accent: 'muted', items: [] },
        { id: 'done', icon: '✅', label: 'Успішно виконані завдання', accent: 'ok', items: [] }
      ];

      for (let i = 0; i < tasks.length; i++) {
        const t = tasks[i];
        if (t.status === 'DONE') {
          buckets[5].items.push(t);
          continue;
        }
        const diff = t.daysUntilDue(day);
        if (diff < 0) buckets[0].items.push(t);
        else if (diff === 0) buckets[1].items.push(t);
        else if (diff <= 3) buckets[2].items.push(t);
        else if (diff <= 7) buckets[3].items.push(t);
        else buckets[4].items.push(t);
      }

      return buckets.filter((b) => b.items.length > 0);
    }

    /** Інтелектуальний радник пріоритетів (евристичний алгоритм Shortest-Slack + ECTS Weight) */
    getSmartRecommendations(today, courses) {
      const day = today || todayISO();
      const creditMap = {};
      if (Array.isArray(courses)) {
        courses.forEach((c) => {
          creditMap[String(c.subject || '').toLocaleLowerCase('uk-UA')] = Number(c.credits) || 4;
        });
      }

      const active = this.tasks.filter((t) => t.status !== 'DONE');
      const scored = active.map((t) => {
        const diff = t.daysUntilDue(day);
        const prioScore = t.priority === 'HIGH' ? 38 : (t.priority === 'MEDIUM' ? 22 : 10);
        let urgencyScore = 0;
        let reason = '';

        if (diff < 0) {
          urgencyScore = 52 + Math.min(20, Math.abs(diff) * 4);
          reason = '🚨 Прострочено на ' + Math.abs(diff) + ' дн. — варто закрити першочергово';
        } else if (diff === 0) {
          urgencyScore = 46;
          reason = '🔥 Дедлайн сьогодні — оптимальна ціль для сесії Pomodoro';
        } else if (diff <= 2) {
          urgencyScore = 34 - diff * 4;
          reason = '⏳ Залишилось ' + diff + ' дн. до здачі';
        } else if (diff <= 6) {
          urgencyScore = 18;
          reason = '📅 Плановий запас часу (' + diff + ' дн.)';
        } else {
          urgencyScore = 8;
          reason = '🔭 Довгостроковий проєкт — зручно рухатися малими етапами';
        }

        const credits = creditMap[t.subject.toLocaleLowerCase('uk-UA')] || 3;
        const ectsBoost = Math.min(15, credits * 2.5);
        const pinBoost = t.pinned ? 14 : 0;
        const quickWinBoost = (Number(t.estimatedMinutes) || 45) <= 35 ? 8 : 0;
        const inProgBoost = t.status === 'IN_PROGRESS' ? 9 : 0;

        const totalScore = Math.round(prioScore + urgencyScore + ectsBoost + pinBoost + quickWinBoost + inProgBoost);
        return {
          task: t,
          score: totalScore,
          reason: reason,
          credits: credits
        };
      });

      scored.sort((a, b) => b.score - a.score);
      return scored.slice(0, 5);
    }

    /** Детальна матриця успішності за предметами для віджетів, графіків і таблиць */
    getSubjectBreakdown(today) {
      const day = today || todayISO();
      const map = {};
      for (let i = 0; i < this.tasks.length; i++) {
        const t = this.tasks[i];
        const s = t.subject;
        if (!map[s]) {
          map[s] = {
            total: 0, planned: 0, inProgress: 0, done: 0, overdue: 0,
            subtasksDone: 0, subtasksTotal: 0, minutesTotal: 0, minutesDone: 0
          };
        }
        const m = map[s];
        const est = Number(t.estimatedMinutes) || 45;
        m.total++;
        m.minutesTotal += est;
        const sp = t.subtaskProgress();
        m.subtasksDone += sp.done;
        m.subtasksTotal += sp.total;
        if (t.status === 'DONE') {
          m.done++;
          m.minutesDone += est;
        } else if (t.status === 'IN_PROGRESS') {
          m.inProgress++;
        } else {
          m.planned++;
        }
        if (t.isOverdue(day)) m.overdue++;
      }
      return Object.keys(map)
        .sort((a, b) => map[b].total - map[a].total)
        .map((s) => ({
          subject: s,
          total: map[s].total,
          planned: map[s].planned,
          inProgress: map[s].inProgress,
          done: map[s].done,
          overdue: map[s].overdue,
          subtasksDone: map[s].subtasksDone,
          subtasksTotal: map[s].subtasksTotal,
          minutesTotal: map[s].minutesTotal,
          minutesDone: map[s].minutesDone,
          percent: map[s].total > 0 ? Math.round((map[s].done / map[s].total) * 100) : 0
        }));
    }

    loadSampleTasks(useSvgDiagrams) {
      this._pushUndo('завантаження демо-завдань RS6');
      const today = new Date();
      const addDays = (n) => {
        const d = new Date(today);
        d.setDate(d.getDate() + n);
        return todayISO(d);
      };
      const now = new Date().toISOString();

      const samples = [
        {
          id: newId('t-'),
          title: 'Архітектура StudyPlanner v7.1 (build 712) RS6: Портфоліо, SVG-Аналітика та Навігація',
          subject: 'Вебпрограмування',
          description: 'Масштабна модернізація платформи до покоління RS6: нова адаптивна навігація, Bento-дашборд, інтерактивне Портфоліо з CV-генератором, радар компетенцій та Python REST-міст.',
          dueDate: addDays(0),
          priority: 'HIGH',
          status: 'IN_PROGRESS',
          pinned: true,
          estimatedMinutes: 120,
          imageUrl: useSvgDiagrams ? 'img/sample-code.svg' : 'img/web/photo-code.jpg',
          tags: ['v7.1', 'RS6', 'Портфоліо', 'Архітектура'],
          subtasks: [
            { id: newId('st-'), text: 'Спроєктувати нову навігацію RS6, швидкий Центр керування та Bento-головну', done: true },
            { id: newId('st-'), text: 'Реалізувати інтерактивне Портфоліо з SVG-радаром навичок та експортом CV', done: true },
            { id: newId('st-'), text: 'Запустити 14-денні сплайн-графіки, теплову карту та Python-сервер на порту 8712', done: false }
          ],
          createdAt: now,
          updatedAt: now
        },
        {
          id: newId('t-'),
          title: 'Аналітичний модуль на Python 3: статистичне моделювання ECTS та оптимізація ресурсів',
          subject: 'Алгоритми і Python',
          description: 'Розробити багатопотоковий локальний сервер Python із Gzip-стисненням, аудитором коду HTML/CSS/JS та алгоритмом пріоритизації дедлайнів.',
          dueDate: addDays(1),
          priority: 'HIGH',
          status: 'IN_PROGRESS',
          pinned: true,
          estimatedMinutes: 95,
          imageUrl: useSvgDiagrams ? 'img/sample-code.svg' : 'img/web/wall-cybergrid.jpg',
          tags: ['Python', 'Аналітика', 'Оптимізація'],
          subtasks: [
            { id: newId('st-'), text: 'Реалізувати HTTP Gzip-сервер та ендпоінти /api/health і /api/sync', done: true },
            { id: newId('st-'), text: 'Написати статистичний розрахунок індексу навантаження та прогнозу GPA', done: true },
            { id: newId('st-'), text: 'Провести CLI-аудит розмірів збірки build 712', done: false }
          ],
          createdAt: now,
          updatedAt: now
        },
        {
          id: newId('t-'),
          title: 'Розрахункова робота: Кратні інтеграли, ряди Фур’є та векторний аналіз',
          subject: 'Вища математика',
          description: 'Побудувати графіки поверхонь другого порядку, обчислити потік векторного поля та перевірити формулу Остроградського — Гаусса.',
          dueDate: addDays(2),
          priority: 'HIGH',
          status: 'IN_PROGRESS',
          pinned: false,
          estimatedMinutes: 110,
          imageUrl: useSvgDiagrams ? 'img/sample-math.svg' : 'img/web/photo-math.jpg',
          tags: ['Колоквіум', 'Розрахункова'],
          subtasks: [
            { id: newId('st-'), text: 'Обчислити подвійний інтеграл у полярних координатах', done: true },
            { id: newId('st-'), text: 'Розкласти періодичну функцію в тригонометричний ряд Фур’є', done: false },
            { id: newId('st-'), text: 'Оформити чистові креслення областей інтегрування', done: false }
          ],
          createdAt: now,
          updatedAt: now
        },
        {
          id: newId('t-'),
          title: 'Експериментальне дослідження електромагнітної індукції та спектра світла',
          subject: 'Фізика',
          description: 'Виміряти ЕРС індукції у котушці, побудувати графік дисперсії світла у скляній призмі та оцінити похибки вимірювань.',
          dueDate: addDays(4),
          priority: 'MEDIUM',
          status: 'PLANNED',
          pinned: false,
          estimatedMinutes: 75,
          imageUrl: useSvgDiagrams ? 'img/sample-physics.svg' : 'img/web/photo-physics.jpg',
          tags: ['Лабораторна', 'Оптика'],
          subtasks: [
            { id: newId('st-'), text: 'Зібрати електричне коло та зняти покази приладів', done: false },
            { id: newId('st-'), text: 'Побудувати таблицю похибок та висновки', done: false }
          ],
          createdAt: now,
          updatedAt: now
        },
        {
          id: newId('t-'),
          title: 'Якісні реакції органічних сполук і спектрофотометрія розчинів',
          subject: 'Органічна хімія',
          description: 'Дослідити властивості ароматичних вуглеводнів, провести титрування та визначити показник кислотності pH буферних систем.',
          dueDate: addDays(-1),
          priority: 'HIGH',
          status: 'PLANNED',
          pinned: false,
          estimatedMinutes: 60,
          imageUrl: useSvgDiagrams ? 'img/sample-chemistry.svg' : 'img/web/photo-chemistry.jpg',
          tags: ['Лабораторна', 'Терміново'],
          subtasks: [
            { id: newId('st-'), text: 'Повторити правила техніки безпеки у хімічній лабораторії', done: true },
            { id: newId('st-'), text: 'Записати рівняння реакцій заміщення та окиснення', done: false }
          ],
          createdAt: now,
          updatedAt: now
        },
        {
          id: newId('t-'),
          title: 'Мікроскопічний аналіз клітинних структур і реплікації подвійної спіралі ДНК',
          subject: 'Біологія та генетика',
          description: 'Описати фази мітозу, комплементарність нуклеотидних пар А-Т, Г-Ц та роль ферментів ДНК-полімерази.',
          dueDate: addDays(3),
          priority: 'MEDIUM',
          status: 'PLANNED',
          pinned: false,
          estimatedMinutes: 50,
          imageUrl: useSvgDiagrams ? 'img/sample-biology.svg' : 'img/web/photo-biology.jpg',
          tags: ['Семінар', 'Генетика'],
          subtasks: [
            { id: newId('st-'), text: 'Підготувати мікропрепарат та замалювати стадії поділу клітини', done: true },
            { id: newId('st-'), text: 'Повторити терміни у 3D-тренажері Флеш-карток', done: false }
          ],
          createdAt: now,
          updatedAt: now
        },
        {
          id: newId('t-'),
          title: 'Спостереження екзопланет та еволюції туманностей у глибокому космосі',
          subject: 'Астрономія та космологія',
          description: 'Розрахувати світність зір за діаграмою Герцшпрунга — Рассела та проаналізувати знімки космічного телескопа.',
          dueDate: addDays(6),
          priority: 'MEDIUM',
          status: 'IN_PROGRESS',
          pinned: false,
          estimatedMinutes: 65,
          imageUrl: 'img/web/photo-astronomy.jpg',
          tags: ['Доповідь', 'Презентація'],
          subtasks: [
            { id: newId('st-'), text: 'Зібрати астрофотографії туманності Оріона', done: true },
            { id: newId('st-'), text: 'Розрахувати парсеки та зоряну величину', done: true },
            { id: newId('st-'), text: 'Підготувати слайди до захисту', done: false }
          ],
          createdAt: now,
          updatedAt: now
        },
        {
          id: newId('t-'),
          title: 'Картографічний аналіз кліматичних поясів та геоінформаційних систем',
          subject: 'Географія',
          description: 'Визначити географічні координати ключових метеостанцій, побудувати розу вітрів та кліматограми.',
          dueDate: addDays(5),
          priority: 'LOW',
          status: 'DONE',
          pinned: false,
          estimatedMinutes: 45,
          completedAt: now,
          imageUrl: useSvgDiagrams ? 'img/sample-geography.svg' : 'img/web/photo-geography.jpg',
          tags: ['Практична', 'ГІС'],
          subtasks: [
            { id: newId('st-'), text: 'Нанести ізотерми на контурну карту', done: true },
            { id: newId('st-'), text: 'Здати роботу на перевірку', done: true }
          ],
          createdAt: now,
          updatedAt: now
        },
        {
          id: newId('t-'),
          title: 'Есе-дослідження модернізму та символізму в українській класиці',
          subject: 'Українська література',
          description: 'Проаналізувати художні образи, підібрати цитати та розкрити філософський зміст творів.',
          dueDate: addDays(1),
          priority: 'LOW',
          status: 'DONE',
          pinned: false,
          estimatedMinutes: 40,
          completedAt: now,
          imageUrl: useSvgDiagrams ? 'img/sample-literature.svg' : 'img/web/photo-literature.jpg',
          tags: ['Есе', 'Читання'],
          subtasks: [
            { id: newId('st-'), text: 'Скласти план і виписати ключові цитати', done: true },
            { id: newId('st-'), text: 'Написати чистовий текст есе', done: true }
          ],
          createdAt: now,
          updatedAt: now
        },
        {
          id: newId('t-'),
          title: 'Модульні Bento дизайн-системи та мікроанімації 60+ FPS без лагів',
          subject: 'Архітектура та дизайн інтерфейсів',
          description: 'Підібрати гармонійні колірні палітри для 18 тем оформлення, оптимізувати контрастність WCAG AAA та GPU-шари.',
          dueDate: addDays(8),
          priority: 'MEDIUM',
          status: 'DONE',
          pinned: false,
          estimatedMinutes: 80,
          completedAt: now,
          imageUrl: 'img/web/photo-art.jpg',
          tags: ['Дизайн', 'UI/UX', 'Bento'],
          subtasks: [
            { id: newId('st-'), text: 'Протестувати 18 кольорових і фото-тем оформлення', done: true },
            { id: newId('st-'), text: 'Додати преміальні теми RS6 Титан та Королівський Індиго', done: true }
          ],
          createdAt: now,
          updatedAt: now
        }
      ].map((s) => new Task(s));

      const res = this._persist(samples);
      if (res.ok) this._log('📸', 'Завантажено демонстраційний набір із 10 завдань StudyPlanner v7.1 RS6', 'system');
      return res;
    }

    exportJSON(subset) {
      const list = Array.isArray(subset) ? subset : this.tasks;
      return JSON.stringify(list.map((t) => t.toJSON()), null, 2);
    }

    exportCSV(subset) {
      const list = Array.isArray(subset) ? subset : this.tasks;
      const esc = (val) => '"' + String(val == null ? '' : val).replace(/"/g, '""') + '"';
      const header = ['ID', 'Закріплено', 'Назва', 'Предмет', 'Дата (ISO)', 'Час (хв)', 'Пріоритет', 'Статус', 'Підзавдання', 'Теги', 'Опис'];
      const rows = [header.map(esc).join(';')];
      list.forEach((t) => {
        const sp = t.subtaskProgress();
        rows.push([
          t.id,
          t.pinned ? 'Так' : 'Ні',
          t.title,
          t.subject,
          t.dueDate,
          t.estimatedMinutes || 45,
          PRIORITY[t.priority] ? PRIORITY[t.priority].label : t.priority,
          STATUS[t.status] ? STATUS[t.status].label : t.status,
          sp.total > 0 ? sp.done + '/' + sp.total : '0/0',
          t.tags.join(', '),
          t.description
        ].map(esc).join(';'));
      });
      return '\uFEFF' + rows.join('\r\n');
    }

    exportMarkdownTable(subset) {
      const list = Array.isArray(subset) ? subset : this.tasks;
      const escMd = (s) => String(s || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
      const lines = [
        '| № | Назва завдання | Предмет | Дедлайн | Час | Пріоритет | Статус | Етапи |',
        '|---:|---|---|---|---:|---|---|---|'
      ];
      list.forEach((t, idx) => {
        const sp = t.subtaskProgress();
        lines.push(
          '| ' + (idx + 1) +
          ' | ' + (t.pinned ? '📌 ' : '') + escMd(t.title) +
          ' | ' + escMd(t.subject) +
          ' | ' + SP.Validator.formatDate(t.dueDate) +
          ' | ' + (t.estimatedMinutes || 45) + ' хв' +
          ' | ' + (PRIORITY[t.priority] ? PRIORITY[t.priority].label : t.priority) +
          ' | ' + (STATUS[t.status] ? STATUS[t.status].label : t.status) +
          ' | ' + (sp.total > 0 ? sp.done + '/' + sp.total : '—') + ' |'
        );
      });
      return lines.join('\n');
    }

    exportMarkdown() {
      const lines = [
        '# 📚 Навчальний план — StudyPlanner v7.1 (build 712) RS6',
        '',
        '> Згенеровано: ' + new Date().toLocaleString('uk-UA') + ' | Автор платформи: Максим Ковалишин',
        ''
      ];
      if (this.tasks.length === 0) {
        lines.push('_Список завдань порожній._');
        return lines.join('\n');
      }
      lines.push('## 📋 Зведена таблиця завдань');
      lines.push('');
      lines.push(this.exportMarkdownTable(this.tasks));
      lines.push('');
      lines.push('## 📝 Деталізація плану');
      lines.push('');
      this.tasks.forEach((t, idx) => {
        const mark = t.status === 'DONE' ? 'x' : ' ';
        lines.push('### ' + (idx + 1) + '. [' + mark + '] ' + (t.pinned ? '📌 ' : '') + t.title);
        lines.push('- **Предмет:** ' + t.subject + ' | **Дедлайн:** ' + t.dueDate + ' | **Оцінка часу:** ' + (t.estimatedMinutes || 45) + ' хв | **Пріоритет:** ' + PRIORITY[t.priority].label + ' | **Статус:** ' + STATUS[t.status].label);
        if (t.tags.length) lines.push('- **Теги:** ' + t.tags.map((x) => '`' + x + '`').join(' '));
        if (t.description) lines.push('- **Опис:** ' + t.description);
        if (t.subtasks.length) {
          lines.push('- **Етапи виконання:**');
          t.subtasks.forEach((s) => lines.push('  - [' + (s.done ? 'x' : ' ') + '] ' + s.text));
        }
        lines.push('');
      });
      return lines.join('\n');
    }

    exportICS() {
      const escIcs = (str) => String(str || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, '\\$&');
      const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
      const out = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//StudyPlanner v7.1 b712 RS6//Maksim Kovalyshyn//UK',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH'
      ];
      this.tasks.forEach((t) => {
        const dt = String(t.dueDate).replace(/-/g, '');
        out.push('BEGIN:VEVENT');
        out.push('UID:' + t.id + '@studyplanner.rs6.local');
        out.push('DTSTAMP:' + stamp);
        out.push('DTSTART;VALUE=DATE:' + dt);
        out.push('SUMMARY:' + escIcs('[' + t.subject + '] ' + t.title));
        out.push('DESCRIPTION:' + escIcs((t.description || '') + (t.tags.length ? '\nТеги: ' + t.tags.join(', ') : '')));
        out.push('STATUS:' + (t.status === 'DONE' ? 'COMPLETED' : 'CONFIRMED'));
        out.push('END:VEVENT');
      });
      out.push('END:VCALENDAR');
      return out.join('\r\n');
    }

    /** Імпорт як масиву завдань, так і повного пакету екосистеми RS6 (.JSON) */
    importJSON(jsonString) {
      try {
        const parsed = JSON.parse(jsonString);
        const isBundle = parsed && !Array.isArray(parsed) && typeof parsed === 'object' && Array.isArray(parsed.tasks);
        const data = isBundle ? parsed.tasks : parsed;

        if (!Array.isArray(data)) {
          return { ok: false, error: 'Файл має містити масив завдань або пакет StudyPlanner RS6.' };
        }
        this._pushUndo('імпорт резервної копії');
        const imported = [];
        for (let i = 0; i < data.length; i++) {
          const item = data[i];
          if (!item || typeof item.title !== 'string' || !item.dueDate) {
            this._undoStack.pop();
            return { ok: false, error: 'Завдання №' + (i + 1) + ' має некоректний формат.' };
          }
          imported.push(new Task({
            id: item.id || newId('t-'),
            title: String(item.title).slice(0, 120),
            subject: String(item.subject || 'Загальне').slice(0, 80),
            description: String(item.description || '').slice(0, 2000),
            dueDate: /^\d{4}-\d{2}-\d{2}$/.test(item.dueDate) ? item.dueDate : todayISO(),
            priority: ['LOW', 'MEDIUM', 'HIGH'].includes(item.priority) ? item.priority : 'MEDIUM',
            status: ['PLANNED', 'IN_PROGRESS', 'DONE'].includes(item.status) ? item.status : 'PLANNED',
            imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : '',
            pinned: Boolean(item.pinned),
            estimatedMinutes: SP.Validator.sanitizeEstimate(item.estimatedMinutes),
            completedAt: typeof item.completedAt === 'string' ? item.completedAt : '',
            subtasks: SP.Validator.sanitizeSubtasks(item.subtasks),
            tags: SP.Validator.sanitizeTags(item.tags),
            createdAt: item.createdAt || new Date().toISOString(),
            updatedAt: item.updatedAt || new Date().toISOString()
          }));
        }
        const res = this._persist(imported);
        if (!res.ok) {
          this._undoStack.pop();
          return res;
        }
        if (isBundle && this.storage && typeof this.storage.importFullSnapshot === 'function') {
          this.storage.importFullSnapshot(parsed);
        }
        return { ok: true, count: imported.length, bundleRestored: isBundle };
      } catch (e) {
        return { ok: false, error: 'Помилка розбору JSON: ' + e.message };
      }
    }

    getVisibleTasks(filter, sortMode, today, sortDir) {
      const day = today || todayISO();
      const compare = SP.createComparator(sortMode, sortDir);
      return this.tasks.filter((t) => filter.matches(t, day)).sort(compare);
    }
  }

  const DEFAULT_FLASHCARDS = [
    {
      id: 'fc-1',
      subject: 'Вища математика',
      front: 'Формула Ньютона — Лейбніца для визначеного інтеграла',
      back: '∫[a..b] f(x) dx = F(b) − F(a), де F′(x) = f(x) — первісна неперервної функції на відрізку [a, b].',
      mastered: false
    },
    {
      id: 'fc-2',
      subject: 'Фізика',
      front: 'Закон електромагнітної індукції Фарадея',
      back: 'ЕРС індукції у замкненому контурі дорівнює швидкості зміни магнітного потоку з протилежним знаком: εᵢ = −dΦ / dt.',
      mastered: false
    },
    {
      id: 'fc-3',
      subject: 'Вебпрограмування',
      front: 'Перевага делегування подій (Event Delegation) у таблиці на 100+ рядків',
      back: 'Замість створення сотень обробників на кожній кнопці рядка використовується один обробник на tbody, що радикально зменшує витрати пам’яті та час рендерингу.',
      mastered: true
    },
    {
      id: 'fc-4',
      subject: 'Алгоритми і Python',
      front: 'Складність операції пошуку ключа в Python dict та JavaScript Map',
      back: 'Амортизована часова складність становить O(1) завдяки хеш-таблиці з відкритою адресацією або ланцюжками.',
      mastered: true
    },
    {
      id: 'fc-5',
      subject: 'Біологія та генетика',
      front: 'Правило комплементарності Чаргаффа у молекулі ДНК',
      back: 'Аденін (А) з’єднується з Тиміном (Т) двома водневими зв’язками, а Гуанін (Г) — із Цитозином (Ц) трьома водневими зв’язками.',
      mastered: false
    },
    {
      id: 'fc-6',
      subject: 'Органічна хімія',
      front: 'Особливість ароматичного зв’язку в молекулі бензену (C₆H₆)',
      back: 'Шість π-електронів утворюють єдину делокалізовану циклічну π-електронну систему (довжина зв’язків однакова — 0,140 нм).',
      mastered: false
    },
    {
      id: 'fc-7',
      subject: 'Астрономія та космологія',
      front: 'Чому дорівнює 1 парсек (пк) у світлових роках?',
      back: '1 парсек ≈ 3,26 світлового року (або 206 265 астрономічних одиниць ≈ 3,086 × 10¹⁶ м).',
      mastered: false
    }
  ];

  SP.TaskManager = TaskManager;
  SP.TaskManager.PRIORITY = PRIORITY;
  SP.TaskManager.STATUS = STATUS;
  SP.TaskManager.SORT_MODE = SORT_MODE;
  SP.TaskManager.RANKS = RANKS;
  SP.TaskManager.TEMPLATES = TEMPLATES;
  SP.Task = Task;
  SP.DEFAULT_FLASHCARDS = DEFAULT_FLASHCARDS;
  SP.todayISO = todayISO;
  SP.shiftIsoDate = shiftIsoDate;
  SP.newId = newId;
})(window);
