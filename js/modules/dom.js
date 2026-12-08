/**
 * modules/dom.js — [UI Layer] високопродуктивні утиліти DOM, DocumentFragment, SVG, Markdown-Lite, FPS-монітор, Toast з Undo та Confetti.
 * Версія 7.1 (build 712) RS6 (Redstone 6) — Автор: Максим Ковалишин.
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /** Створення HTML-елемента з автоматичним декодуванням зображень async */
  function h(tag, attrs, children) {
    const el = doc.createElement(tag);
    if (tag === 'img' && (!attrs || attrs.decoding === undefined)) {
      el.decoding = 'async';
    }
    const keys = attrs ? Object.keys(attrs) : [];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = attrs[k];
      if (v === false || v === null || v === undefined) continue;
      if (k === 'text') el.textContent = v;
      else if (k === 'class') el.className = v;
      else if (k === 'checked' && tag === 'input') el.checked = Boolean(v);
      else if (k === 'selected' && tag === 'option') el.selected = Boolean(v);
      else if (k === 'disabled') el.disabled = Boolean(v);
      else if (k === 'value' && (tag === 'input' || tag === 'textarea' || tag === 'select')) el.value = String(v);
      else if (k.charCodeAt(0) === 111 && k.charCodeAt(1) === 110 && typeof v === 'function') {
        el.addEventListener(k.slice(2), v);
      } else {
        el.setAttribute(k, v === true ? '' : v);
      }
    }
    appendChildren(el, children);
    return el;
  }

  /** Створення векторного SVG-елемента (для діаграм, радарів і теплових карт v7.1 RS6) */
  function svgEl(tag, attrs, children) {
    const el = doc.createElementNS(SVG_NS, tag);
    const keys = attrs ? Object.keys(attrs) : [];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = attrs[k];
      if (v === false || v === null || v === undefined) continue;
      el.setAttribute(k, String(v));
    }
    appendChildren(el, children);
    return el;
  }

  function appendChildren(parent, children) {
    if (!children) return;
    for (let i = 0; i < children.length; i++) {
      const c = children[i];
      if (c === null || c === undefined || c === false) continue;
      if (Array.isArray(c)) appendChildren(parent, c);
      else parent.appendChild(typeof c === 'string' ? doc.createTextNode(c) : c);
    }
  }

  /** Пакетне вставлення вузлів через DocumentFragment без зайвих перерахунків макета (Reflow) */
  function fragment(nodes) {
    const frag = doc.createDocumentFragment();
    appendChildren(frag, nodes);
    return frag;
  }

  function debounce(fn, delayMs) {
    let timer = null;
    return function () {
      const ctx = this;
      const args = arguments;
      global.clearTimeout(timer);
      timer = global.setTimeout(function () {
        fn.apply(ctx, args);
      }, delayMs);
    };
  }

  function rafThrottle(fn) {
    let queued = false;
    let lastArgs = null;
    let lastCtx = null;
    return function () {
      lastCtx = this;
      lastArgs = arguments;
      if (queued) return;
      queued = true;
      global.requestAnimationFrame(function () {
        queued = false;
        fn.apply(lastCtx, lastArgs);
      });
    };
  }

  function badge(cls, text) {
    return h('span', { class: 'badge ' + cls, text: text });
  }

  function dueRelativeBadge(task, today) {
    if (task.status === 'DONE') return badge('badge-DONE', 'Виконано');
    const diff = task.daysUntilDue(today);
    if (diff < 0) return badge('badge-overdue', 'Прострочено (' + Math.abs(diff) + ' дн.)');
    if (diff === 0) return badge('badge-today', '🔥 Сьогодні!');
    if (diff === 1) return badge('badge-soon', '⏳ Завтра');
    if (diff <= 3) return badge('badge-soon', 'Ще ' + diff + ' дн.');
    return null;
  }

  function subtaskBadge(task) {
    const sp = task.subtaskProgress();
    if (sp.total === 0) return null;
    const cls = sp.done === sp.total ? 'badge-DONE' : 'badge-IN_PROGRESS';
    return badge(cls, '☑️ ' + sp.done + '/' + sp.total);
  }

  function optionList(map, selected) {
    return Object.keys(map).map((k) =>
      h('option', { value: k, text: map[k].label, selected: k === selected })
    );
  }

  /** Безпечний швидкий рендерер Markdown-Lite у DOM-вузли (без innerHTML та ризиків XSS) */
  function parseInlineMd(line) {
    const out = [];
    const re = /(\*\*([^*]+)\*\*|`([^`]+)`)/g;
    let last = 0;
    let m;
    while ((m = re.exec(line)) !== null) {
      if (m.index > last) out.push(line.slice(last, m.index));
      if (m[2] !== undefined) out.push(h('strong', { text: m[2] }));
      else if (m[3] !== undefined) out.push(h('code', { class: 'md-inline-code', text: m[3] }));
      last = re.lastIndex;
    }
    if (last < line.length) out.push(line.slice(last));
    return out.length ? out : [line];
  }

  function renderMarkdownLite(rawText) {
    const text = String(rawText || '').trim();
    const wrap = h('div', { class: 'md-preview-box' });
    if (!text) {
      wrap.appendChild(h('p', { style: 'color:var(--muted); margin:0;', text: 'Нотатник порожній — перемкніться у режим Редагування, щоб записати формули, ідеї чи чек-лист.' }));
      return wrap;
    }

    const lines = text.split(/\r?\n/);
    let listEl = null;
    const flushList = () => {
      if (listEl) {
        wrap.appendChild(listEl);
        listEl = null;
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      if (!trimmed) {
        flushList();
        continue;
      }
      if (trimmed.indexOf('### ') === 0) {
        flushList();
        wrap.appendChild(h('h4', { class: 'md-h', text: trimmed.slice(4) }));
      } else if (trimmed.indexOf('## ') === 0) {
        flushList();
        wrap.appendChild(h('h3', { class: 'md-h', text: trimmed.slice(3) }));
      } else if (trimmed.indexOf('# ') === 0) {
        flushList();
        wrap.appendChild(h('h3', { class: 'md-h', text: trimmed.slice(2) }));
      } else if (trimmed.indexOf('> ') === 0) {
        flushList();
        wrap.appendChild(h('blockquote', { class: 'md-quote' }, parseInlineMd(trimmed.slice(2))));
      } else if (/^[-*]\s+/.test(trimmed)) {
        if (!listEl) listEl = h('ul', { class: 'md-list' });
        const body = trimmed.replace(/^[-*]\s+/, '');
        if (body.indexOf('[x] ') === 0 || body.indexOf('[X] ') === 0) {
          listEl.appendChild(h('li', { class: 'md-check done' }, ['✅ '].concat(parseInlineMd(body.slice(4)))));
        } else if (body.indexOf('[ ] ') === 0) {
          listEl.appendChild(h('li', { class: 'md-check' }, ['⬜ '].concat(parseInlineMd(body.slice(4)))));
        } else {
          listEl.appendChild(h('li', {}, parseInlineMd(body)));
        }
      } else {
        flushList();
        wrap.appendChild(h('p', { class: 'md-p' }, parseInlineMd(trimmed)));
      }
    }
    flushList();
    return wrap;
  }

  /** Живий легкий монітор частоти кадрів (FPS) через requestAnimationFrame */
  function startFpsProbe(targetEl) {
    if (!targetEl || !global.requestAnimationFrame) return function () {};
    let active = true;
    let frames = 0;
    let lastTime = global.performance ? global.performance.now() : Date.now();

    function tick(now) {
      if (!active || !doc.body.contains(targetEl)) return;
      frames++;
      const t = now || Date.now();
      const elapsed = t - lastTime;
      if (elapsed >= 750) {
        const fps = Math.min(144, Math.max(24, Math.round((frames * 1000) / elapsed)));
        targetEl.textContent = fps + ' FPS';
        frames = 0;
        lastTime = t;
      }
      global.requestAnimationFrame(tick);
    }
    global.requestAnimationFrame(tick);
    return function stop() { active = false; };
  }

  /** Спливаюче повідомлення з опціональною кнопкою миттєвої дії */
  let toastTimer = null;
  function toast(message, isError, opts) {
    const el = doc.getElementById('toast');
    if (!el) return;
    el.textContent = '';
    el.appendChild(h('span', { text: (isError ? '⚠️ ' : '✅ ') + message }));

    if (opts && typeof opts.onAction === 'function') {
      el.appendChild(h('button', {
        type: 'button',
        class: 'toast-undo-btn',
        text: opts.actionLabel || '↩️ Скасувати',
        onclick: () => {
          global.clearTimeout(toastTimer);
          el.className = 'toast';
          opts.onAction();
        }
      }));
    }

    el.className = 'toast show ' + (isError ? 'error' : 'success');
    global.clearTimeout(toastTimer);
    const prefSec = SP.Prefs ? Number(SP.Prefs.get('ui.toastSec')) || 4 : 3.4;
    const duration = (opts && opts.duration) ? opts.duration : (opts && opts.onAction ? Math.max(5200, prefSec * 1300) : prefSec * 1000);
    toastTimer = global.setTimeout(() => {
      el.className = 'toast';
    }, duration);
  }

  function confirmDelete(taskOrTitle, customMessage) {
    return new Promise((resolve) => {
      const dlg = doc.getElementById('confirm-dialog');
      if (!dlg) { resolve(true); return; }
      if (dlg.open) dlg.close('cancel');

      const titleEl = doc.getElementById('confirm-title');
      const txt = doc.getElementById('confirm-text');
      const isObj = taskOrTitle && typeof taskOrTitle === 'object';

      if (titleEl) {
        titleEl.textContent = isObj ? 'Видалити завдання?' : String(taskOrTitle || 'Підтвердження дії');
      }
      if (txt) {
        txt.textContent = customMessage || (isObj
          ? 'Завдання «' + taskOrTitle.title + '» буде видалено (ви завжди зможете повернути його через Undo Ctrl+Z).'
          : 'Ви впевнені, що бажаєте виконати цю дію?');
      }

      const onBackdropClick = (e) => {
        if (e.target === dlg) dlg.close('cancel');
      };
      const onClose = () => {
        dlg.removeEventListener('close', onClose);
        dlg.removeEventListener('click', onBackdropClick);
        resolve(dlg.returnValue === 'ok');
      };

      dlg.returnValue = 'cancel';
      dlg.addEventListener('close', onClose);
      dlg.addEventListener('click', onBackdropClick);
      dlg.showModal();
      const cancelBtn = doc.getElementById('confirm-cancel');
      if (cancelBtn) cancelBtn.focus();
    });
  }

  function showLightbox(imageUrl, title) {
    const dlg = doc.getElementById('lightbox-dialog');
    const img = doc.getElementById('lightbox-img');
    const headerTitle = doc.getElementById('lightbox-title');
    if (!dlg || !img) return;
    img.src = imageUrl;
    if (headerTitle) headerTitle.textContent = title ? '🖼️ ' + title : 'Прикріплене зображення';
    if (!dlg.open) dlg.showModal();
  }

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = doc.createElement('a');
    a.href = url;
    a.download = filename;
    doc.body.appendChild(a);
    a.click();
    doc.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function copyText(text) {
    if (global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === 'function') {
      return global.navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      const ta = doc.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      ta.style.left = '-9999px';
      doc.body.appendChild(ta);
      ta.select();
      const ok = doc.execCommand('copy');
      doc.body.removeChild(ta);
      return Boolean(ok);
    } catch (e) {
      return false;
    }
  }

  let confettiRafId = null;
  function fireConfetti(durationMs) {
    if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const canvas = doc.getElementById('confetti-canvas');
    if (!canvas) return;
    if (confettiRafId) {
      global.cancelAnimationFrame(confettiRafId);
      confettiRafId = null;
    }

    const ctx = canvas.getContext('2d');
    const width = (canvas.width = global.innerWidth);
    const height = (canvas.height = global.innerHeight);

    const colors = [
      '#10b981', '#34d399', '#ef4444', '#f43f5e',
      '#3b82f6', '#06b6d4', '#0284c7', '#f59e0b',
      '#fbbf24', '#8b5cf6', '#a855f7', '#ec4899'
    ];

    const particles = [];
    for (let i = 0; i < 130; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height * 0.38 - height * 0.08,
        w: Math.random() * 9 + 4,
        h: Math.random() * 9 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 6.4,
        vy: Math.random() * 4.5 + 2.8,
        rot: Math.random() * 360,
        vRot: (Math.random() - 0.5) * 10,
        shape: i % 3 === 0 ? 'circle' : 'rect'
      });
    }

    const startTime = Date.now();
    const duration = durationMs || 2300;

    function render() {
      ctx.clearRect(0, 0, width, height);
      const progress = (Date.now() - startTime) / duration;
      if (progress >= 1) {
        confettiRafId = null;
        return;
      }
      const alpha = Math.max(0, 1 - progress * 1.18);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }
      confettiRafId = global.requestAnimationFrame(render);
    }

    confettiRafId = global.requestAnimationFrame(render);
  }

  /** Надійний автономний друк HTML-документа без блокування спливаючих вікон (iframe + .html fallback) */
  function printHtml(htmlDoc, fallbackFilename) {
    try {
      const iframe = doc.createElement('iframe');
      iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
      doc.body.appendChild(iframe);
      const idoc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
      if (idoc) {
        const cleanHtml = String(htmlDoc || '').replace(/<script>window\.onload=function\(\)\{window\.print\(\);\};<\/script>/gi, '');
        idoc.open();
        idoc.write(cleanHtml);
        idoc.close();
        global.setTimeout(() => {
          try {
            if (iframe.contentWindow) {
              iframe.contentWindow.focus();
              iframe.contentWindow.print();
            }
          } catch (e) {
            if (fallbackFilename) downloadFile(cleanHtml, fallbackFilename, 'text/html;charset=utf-8');
          }
          global.setTimeout(() => {
            if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
          }, 2500);
        }, 220);
        return;
      }
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    } catch (err) {}
    if (fallbackFilename) {
      downloadFile(String(htmlDoc || ''), fallbackFilename, 'text/html;charset=utf-8');
      toast('Завантажено готовий до друку файл (.HTML) 🖨️', false);
    }
  }

  SP.DOM = {
    h: h,
    svgEl: svgEl,
    fragment: fragment,
    debounce: debounce,
    rafThrottle: rafThrottle,
    badge: badge,
    dueRelativeBadge: dueRelativeBadge,
    subtaskBadge: subtaskBadge,
    optionList: optionList,
    renderMarkdownLite: renderMarkdownLite,
    startFpsProbe: startFpsProbe,
    toast: toast,
    confirmDelete: confirmDelete,
    showLightbox: showLightbox,
    downloadFile: downloadFile,
    copyText: copyText,
    fireConfetti: fireConfetti,
    printHtml: printHtml
  };
})(window);
