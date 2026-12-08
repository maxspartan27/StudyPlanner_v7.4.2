/**
 * modules/focusAudio.js — [UI Subsystem] Фокус-таймер Pomodoro з SVG-кільцем прогресу, прив’язкою завдання, Zen-екраном та біо-акустичним синтезатором Web Audio.
 * Версія 7.1 (build 712) RS6 (Redstone 6) — Автор: Максим Ковалишин.
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const baseTitle = 'StudyPlanner v7.1 (build 712) RS6 — Навчальна екосистема & Портфоліо | Автор: Максим Ковалишин';

  let storage = null;
  let manager = null;
  let onSessionComplete = null;
  let onTaskMutate = null;

  const pomo = {
    totalSeconds: 25 * 60,
    remaining: 25 * 60,
    running: false,
    modeLabel: '25 хв Навчання',
    timerId: null,
    focusTaskId: null
  };

  const ambient = {
    ctx: null,
    activeType: null, // 'rain' | 'ocean' | 'brown' | 'binaural' | null
    gainNode: null,
    nodes: [],
    volume: 0.35
  };

  function ensureAudioCtx() {
    if (!ambient.ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (AudioCtx) ambient.ctx = new AudioCtx();
    }
    if (ambient.ctx && ambient.ctx.state === 'suspended') {
      ambient.ctx.resume();
    }
    return ambient.ctx;
  }

  function stopAmbientSound() {
    for (let i = 0; i < ambient.nodes.length; i++) {
      const n = ambient.nodes[i];
      try { if (typeof n.stop === 'function') n.stop(); } catch (e) {}
      try { if (typeof n.disconnect === 'function') n.disconnect(); } catch (e) {}
    }
    ambient.nodes = [];
    ambient.gainNode = null;
    ambient.activeType = null;
    updateAmbientDOM();
  }

  function toggleAmbientSound(type) {
    if (ambient.activeType === type) {
      stopAmbientSound();
      SP.DOM.toast('Фоновий звук вимкнено 🔇', false);
      return;
    }
    stopAmbientSound();
    const ctx = ensureAudioCtx();
    if (!ctx) {
      SP.DOM.toast('Ваш браузер не підтримує Web Audio API', true);
      return;
    }

    const masterGain = ctx.createGain();
    masterGain.gain.value = ambient.volume;
    masterGain.connect(ctx.destination);
    ambient.gainNode = masterGain;

    if (type === 'binaural') {
      // Бінауральний фокус Бета-ритм 14 Гц (200 Гц лівий канал + 214 Гц правий канал) + м’який гармонічний пад
      const oscL = ctx.createOscillator();
      const oscR = ctx.createOscillator();
      oscL.type = 'sine';
      oscR.type = 'sine';
      oscL.frequency.value = 200;
      oscR.frequency.value = 214;

      const subGain = ctx.createGain();
      subGain.gain.value = 0.28;

      if (typeof ctx.createStereoPanner === 'function') {
        const panL = ctx.createStereoPanner();
        const panR = ctx.createStereoPanner();
        panL.pan.value = -0.8;
        panR.pan.value = 0.8;
        oscL.connect(panL);
        oscR.connect(panR);
        panL.connect(subGain);
        panR.connect(subGain);
        ambient.nodes.push(panL, panR);
      } else {
        oscL.connect(subGain);
        oscR.connect(subGain);
      }
      subGain.connect(masterGain);
      oscL.start();
      oscR.start();
      ambient.nodes.push(oscL, oscR, subGain);
    } else {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 3.2;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filterNode = ctx.createBiquadFilter();
      if (type === 'rain') {
        filterNode.type = 'bandpass';
        filterNode.frequency.value = 950;
        filterNode.Q.value = 0.55;
      } else if (type === 'ocean') {
        filterNode.type = 'lowpass';
        filterNode.frequency.value = 480;
      } else {
        filterNode.type = 'lowpass';
        filterNode.frequency.value = 280;
      }

      if (type === 'ocean') {
        const waveGain = ctx.createGain();
        waveGain.gain.value = 0.55;
        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.14;
        const lfoDepth = ctx.createGain();
        lfoDepth.gain.value = 0.4;
        lfo.connect(lfoDepth);
        lfoDepth.connect(waveGain.gain);
        noise.connect(filterNode);
        filterNode.connect(waveGain);
        waveGain.connect(masterGain);
        lfo.start();
        ambient.nodes.push(lfo, lfoDepth, waveGain);
      } else {
        noise.connect(filterNode);
        filterNode.connect(masterGain);
      }

      noise.start();
      ambient.nodes.push(noise, filterNode);
    }

    ambient.activeType = type;
    updateAmbientDOM();

    const names = {
      rain: '🌧️ М’який дощ',
      ocean: '🌊 Морський прибій',
      brown: '☕ Теплий фокус-шум',
      binaural: '🧠 Бінауральний Бета-фокус (14 Гц)'
    };
    SP.DOM.toast('Увімкнено фокус-аудіо: ' + (names[type] || type), false);
  }

  function playVictoryChime() {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.12;
      g.gain.setValueAtTime(0.001, start);
      g.gain.exponentialRampToValueAtTime(0.18, start + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.6);
    });
  }

  function updateAmbientDOM() {
    doc.querySelectorAll('.ambient-chip[data-sound]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-sound') === ambient.activeType);
    });
    const eq = doc.getElementById('ambient-eq-indicator');
    if (eq) eq.style.display = ambient.activeType ? 'inline-flex' : 'none';
  }

  function formatPomoTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function renderFocusTaskBanner() {
    const h = SP.DOM.h;
    const host = doc.getElementById('pomo-focus-slot');
    if (!host) return;
    host.textContent = '';
    if (!pomo.focusTaskId || !manager) return;
    const t = manager.getTask(pomo.focusTaskId);
    if (!t) {
      pomo.focusTaskId = null;
      return;
    }

    host.appendChild(h('div', { class: 'pomo-focus-banner' }, [
      h('div', { style: 'display:flex; align-items:center; gap:8px; flex-wrap:wrap;' }, [
        SP.DOM.badge('badge-IN_PROGRESS', '🎯 Ціль фокусу'),
        h('a', { href: '#/task/' + t.id, style: 'font-weight:800; color:var(--text); text-decoration:none;', text: t.title }),
        h('span', { style: 'font-size:0.8rem; color:var(--muted);', text: '(' + t.subject + ')' })
      ]),
      h('div', { style: 'display:flex; gap:6px; flex-wrap:wrap;' }, [
        t.status !== 'DONE' ? h('button', {
          type: 'button',
          class: 'btn btn-small btn-celebrate',
          text: '✅ Завершити завдання',
          onclick: () => {
            const res = manager.changeStatus(t.id, 'DONE');
            pomo.focusTaskId = null;
            if (res.ok) {
              playVictoryChime();
              SP.DOM.fireConfetti(2000);
            }
            renderFocusTaskBanner();
            if (onTaskMutate) onTaskMutate(res, 'Фокус-завдання виконано! 🎉');
          }
        }) : null,
        h('button', {
          type: 'button',
          class: 'btn btn-small',
          text: '✕ Зняти фокус',
          onclick: () => {
            pomo.focusTaskId = null;
            renderFocusTaskBanner();
          }
        })
      ])
    ]));
  }

  function setFocusTask(task) {
    if (!task) return;
    pomo.focusTaskId = task.id;
    if (manager && task.status === 'PLANNED') {
      manager.changeStatus(task.id, 'IN_PROGRESS');
      if (onTaskMutate) onTaskMutate({ ok: true }, 'Завдання взято у Фокус Pomodoro 🎯', false);
    } else {
      SP.DOM.toast('🎯 У фокусі таймера: «' + task.title + '»', false);
    }
    renderFocusTaskBanner();
    if (!pomo.running) togglePomo();
    const widget = doc.getElementById('pomo-widget');
    if (widget) widget.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function updatePomoDOM() {
    const formatted = formatPomoTime(pomo.remaining);
    const ratio = pomo.totalSeconds > 0 ? (pomo.remaining / pomo.totalSeconds) : 1;
    const circumference = 2 * Math.PI * 22;
    const dashOffset = circumference * (1 - ratio);

    const timeEl = doc.getElementById('pomo-time-display');
    const zenTimeEl = doc.getElementById('zen-pomo-time');
    const ringCircle = doc.getElementById('pomo-ring-progress');
    const widgetEl = doc.getElementById('pomo-widget');
    const toggleBtn = doc.getElementById('pomo-toggle-btn');
    const zenToggleBtn = doc.getElementById('zen-pomo-toggle');
    const labelEl = doc.getElementById('pomo-mode-label');
    const headerPill = doc.getElementById('header-pomo-pill');

    if (timeEl) timeEl.textContent = formatted;
    if (zenTimeEl) zenTimeEl.textContent = formatted;
    if (ringCircle) ringCircle.setAttribute('stroke-dashoffset', dashOffset.toFixed(1));
    if (labelEl) {
      const stats = storage ? storage.getPomoStats() : { sessions: 0, totalMinutes: 0 };
      labelEl.textContent = pomo.modeLabel + ' • Сесій: ' + stats.sessions + ' (' + stats.totalMinutes + ' хв)';
    }
    if (widgetEl) widgetEl.classList.toggle('is-running', pomo.running);
    if (toggleBtn) toggleBtn.textContent = pomo.running ? '⏸️ Пауза' : '▶️ Старт';
    if (zenToggleBtn) zenToggleBtn.textContent = pomo.running ? '⏸️ Пауза' : '▶️ Старт фокусу';

    if (headerPill) {
      headerPill.classList.toggle('is-active', pomo.running);
      headerPill.textContent = '⏱️ ' + formatted;
    }

    if (pomo.running) {
      doc.title = '⏱️ ' + formatted + ' • StudyPlanner v7.1 RS6';
    } else if (doc.title.indexOf('⏱️') === 0) {
      doc.title = baseTitle;
    }
  }

  function togglePomo() {
    if (pomo.running) {
      pomo.running = false;
      global.clearInterval(pomo.timerId);
      pomo.timerId = null;
      updatePomoDOM();
    } else {
      pomo.running = true;
      updatePomoDOM();
      pomo.timerId = global.setInterval(() => {
        if (pomo.remaining > 0) {
          pomo.remaining--;
          updatePomoDOM();
        } else {
          pomo.running = false;
          global.clearInterval(pomo.timerId);
          pomo.timerId = null;
          const mins = Math.max(1, Math.round(pomo.totalSeconds / 60));
          if (storage) storage.addPomoSession(mins);
          playVictoryChime();
          SP.DOM.fireConfetti(3000);
          SP.DOM.toast('Фокус-сесію завершено! Нараховано +25 XP 🎉', false);
          pomo.remaining = pomo.totalSeconds;
          updatePomoDOM();
          if (onSessionComplete) onSessionComplete();
        }
      }, 1000);
    }
  }

  function setPreset(minutes, label) {
    pomo.running = false;
    if (pomo.timerId) global.clearInterval(pomo.timerId);
    pomo.timerId = null;
    pomo.totalSeconds = minutes * 60;
    pomo.remaining = minutes * 60;
    pomo.modeLabel = label;
    updatePomoDOM();
  }

  function init(opts) {
    storage = opts.storage;
    manager = opts.manager || null;
    onSessionComplete = opts.onSessionComplete || null;
    onTaskMutate = opts.onTaskMutate || null;

    const headerPill = doc.getElementById('header-pomo-pill');
    if (headerPill) {
      headerPill.addEventListener('click', () => {
        if (SP.InteractiveHub && SP.InteractiveHub.openZenMode) {
          SP.InteractiveHub.openZenMode();
        } else {
          const widget = doc.getElementById('pomo-widget');
          if (widget) widget.scrollIntoView({ behavior: 'smooth', block: 'center' });
          else global.location.hash = '#/';
        }
      });
    }
  }

  function buildWidget() {
    const h = SP.DOM.h;
    const svgEl = SP.DOM.svgEl;
    const pomoStats = storage ? storage.getPomoStats() : { sessions: 0, totalMinutes: 0 };
    const circumference = 2 * Math.PI * 22;
    const ratio = pomo.totalSeconds > 0 ? (pomo.remaining / pomo.totalSeconds) : 1;

    const ringSvg = svgEl('svg', { viewBox: '0 0 54 54', class: 'pomo-mini-ring', 'aria-hidden': 'true' }, [
      svgEl('circle', { cx: '27', cy: '27', r: '22', fill: 'none', stroke: 'rgba(148,163,184,0.25)', 'stroke-width': '4.5' }),
      svgEl('circle', {
        id: 'pomo-ring-progress',
        cx: '27', cy: '27', r: '22',
        fill: 'none',
        stroke: 'var(--primary)',
        'stroke-width': '4.5',
        'stroke-linecap': 'round',
        'stroke-dasharray': circumference.toFixed(1),
        'stroke-dashoffset': (circumference * (1 - ratio)).toFixed(1)
      })
    ]);

    const volSlider = h('input', {
      type: 'range',
      min: '5',
      max: '100',
      value: String(Math.round(ambient.volume * 100)),
      title: 'Гучність фонового аудіо для концентрації',
      style: 'width:90px; accent-color:var(--primary); cursor:pointer;'
    });
    volSlider.addEventListener('input', () => {
      ambient.volume = Number(volSlider.value) / 100;
      if (ambient.gainNode) ambient.gainNode.gain.value = ambient.volume;
    });

    const eqBars = h('span', {
      id: 'ambient-eq-indicator',
      class: 'eq-bars',
      style: ambient.activeType ? 'display:inline-flex;' : 'display:none;'
    }, [h('span'), h('span'), h('span')]);

    const focusSlot = h('div', { id: 'pomo-focus-slot' });

    const section = h('section', { id: 'pomo-widget', class: 'pomodoro-widget' + (pomo.running ? ' is-running' : ''), 'aria-label': 'Фокус-таймер Pomodoro та студія звуків RS6' }, [
      h('div', { class: 'pomodoro-top-row' }, [
        h('div', { class: 'pomo-info' }, [
          h('div', { class: 'pomo-ring-box' }, [
            ringSvg,
            h('span', { class: 'pomo-ring-emoji', text: '⏱️' })
          ]),
          h('div', {}, [
            h('strong', { style: 'display:block; font-size:0.96rem;', text: 'Фокус-таймер Pomodoro & Біо-Аудіо RS6' }),
            h('span', { id: 'pomo-mode-label', style: 'font-size:0.8rem; color:var(--muted);', text: pomo.modeLabel + ' • Сесій: ' + pomoStats.sessions + ' (' + pomoStats.totalMinutes + ' хв)' })
          ]),
          h('div', { id: 'pomo-time-display', class: 'pomo-time', text: formatPomoTime(pomo.remaining) })
        ]),
        h('div', { class: 'pomo-controls' }, (function () {
          const customPomoInp = h('input', {
            type: 'number',
            min: '1',
            max: '180',
            value: String(Math.max(1, Math.round(pomo.totalSeconds / 60))),
            title: 'Задати власний час таймера (хвилин)',
            style: 'width:56px; padding:4px 6px; border-radius:8px; border:1px solid var(--border); background:var(--surface); color:var(--text); font-weight:800; font-size:0.82rem; text-align:center;'
          });
          const applyCustomPomo = () => {
            const m = Math.max(1, Math.min(180, Number(customPomoInp.value) || 25));
            customPomoInp.value = String(m);
            setPreset(m, m + ' хв Фокус');
          };
          customPomoInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyCustomPomo(); } });

          return [
            h('button', { type: 'button', id: 'pomo-toggle-btn', class: 'btn btn-small btn-primary', text: pomo.running ? '⏸️ Пауза' : '▶️ Старт', onclick: togglePomo }),
            h('button', {
              type: 'button', class: 'btn btn-small', title: 'Поставити таймер на паузу', text: '⏸️ Пауза',
              onclick: () => { if (pomo.running) togglePomo(); }
            }),
            h('button', {
              type: 'button', class: 'btn btn-small', title: 'Зупинити та збити таймер', text: '⏹️ Стоп',
              onclick: () => setPreset(Math.round(pomo.totalSeconds / 60), pomo.modeLabel)
            }),
            h('button', { type: 'button', class: 'btn btn-small', title: 'Збити таймер на початок', text: '🔄 Збити', onclick: () => setPreset(Math.round(pomo.totalSeconds / 60), pomo.modeLabel) }),
            customPomoInp,
            h('button', { type: 'button', class: 'btn btn-small', title: 'Змінити тривалість таймера', text: '✓ Задати хв', onclick: applyCustomPomo }),
            h('button', { type: 'button', class: 'btn btn-small', text: '📚 25 хв', onclick: () => { customPomoInp.value = '25'; setPreset(25, '25 хв Навчання'); } }),
            h('button', { type: 'button', class: 'btn btn-small', text: '🚀 45 хв', onclick: () => { customPomoInp.value = '45'; setPreset(45, '45 хв Глибокий фокус'); } }),
            h('button', { type: 'button', class: 'btn btn-small', text: '☕ 5 хв', onclick: () => { customPomoInp.value = '5'; setPreset(5, '5 хв Перерва'); } }),
            h('button', {
              type: 'button',
              class: 'btn btn-small',
              title: 'Відкрити повноекранний режим концентрації без відволікань (клавіша Z)',
              text: '🧘 Zen-екран',
              onclick: () => { if (SP.InteractiveHub) SP.InteractiveHub.openZenMode(); }
            })
          ];
        })())
      ]),
      focusSlot,
      h('div', { class: 'ambient-sound-bar' }, [
        h('div', { class: 'ambient-btns' }, [
          h('strong', { style: 'color:var(--text-secondary); margin-right:4px;', text: '🎧 Біо-акустика:' }),
          eqBars,
          h('button', {
            type: 'button',
            class: 'ambient-chip' + (ambient.activeType === 'rain' ? ' active' : ''),
            'data-sound': 'rain',
            text: '🌧️ Дощ',
            onclick: () => toggleAmbientSound('rain')
          }),
          h('button', {
            type: 'button',
            class: 'ambient-chip' + (ambient.activeType === 'ocean' ? ' active' : ''),
            'data-sound': 'ocean',
            text: '🌊 Океан',
            onclick: () => toggleAmbientSound('ocean')
          }),
          h('button', {
            type: 'button',
            class: 'ambient-chip' + (ambient.activeType === 'brown' ? ' active' : ''),
            'data-sound': 'brown',
            text: '☕ Кав’ярня-шум',
            onclick: () => toggleAmbientSound('brown')
          }),
          h('button', {
            type: 'button',
            class: 'ambient-chip' + (ambient.activeType === 'binaural' ? ' active' : ''),
            'data-sound': 'binaural',
            title: 'Стерео бінауральна хвиля 200/214 Гц (Бета-фокус 14 Гц)',
            text: '🧠 14 Гц Фокус',
            onclick: () => toggleAmbientSound('binaural')
          }),
          h('button', {
            type: 'button',
            class: 'ambient-chip',
            text: '🔇 Стоп',
            onclick: stopAmbientSound
          })
        ]),
        h('div', { style: 'display:flex; align-items:center; gap:8px;' }, [
          h('span', { style: 'color:var(--muted); font-size:0.78rem;', text: '🔊 Гучність' }),
          volSlider
        ])
      ])
    ]);

    global.requestAnimationFrame(renderFocusTaskBanner);
    return section;
  }

  SP.FocusHub = {
    init: init,
    togglePomo: togglePomo,
    setPreset: setPreset,
    setFocusTask: setFocusTask,
    getState: () => ({ remaining: pomo.remaining, totalSeconds: pomo.totalSeconds, running: pomo.running, modeLabel: pomo.modeLabel, focusTaskId: pomo.focusTaskId, formatted: formatPomoTime(pomo.remaining), ambientType: ambient.activeType }),
    isRunning: () => pomo.running,
    toggleAmbientSound: toggleAmbientSound,
    stopAmbientSound: stopAmbientSound,
    playVictoryChime: playVictoryChime,
    buildWidget: buildWidget
  };
})(window);
