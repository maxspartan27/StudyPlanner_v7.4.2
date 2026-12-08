/**
 * modules/quizEngine.js — [LMS] Конструктор тестів 2.0: типи питань, бали, перемішування, перевірка, аналітика.
 * Типи: single (одна відповідь), multi (кілька, часткове зарахування), tf (так / ні), short (коротка відповідь,
 * кілька прийнятних варіантів, без урахування регістру та зайвих пробілів), match (відповідність, бали за кожну пару).
 * Сумісність: старі питання { q, opts, correct } — це тип single з 1 балом.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const TYPES = {
    single: { ico: '◉', name: 'Одна відповідь' },
    multi: { ico: '☑', name: 'Кілька відповідей' },
    tf: { ico: '⚖', name: 'Так / ні' },
    short: { ico: '✎', name: 'Коротка відповідь' },
    match: { ico: '⇄', name: 'Відповідність' }
  };
  const typeOf = (q) => (q && TYPES[q.type] ? q.type : 'single');
  const pts = (q) => Math.max(1, Number(q && q.points) || 1);
  const normTxt = (t) => String(t == null ? '' : t).toLowerCase().replace(/[’'`ʼ]/g, '’').replace(/\s+/g, ' ').trim().replace(/[.,;!?]+$/, '').trim();

  function blank(type) {
    if (type === 'multi') return { type: 'multi', q: '', opts: ['', '', '', ''], correctMulti: [0], points: 2 };
    if (type === 'tf') return { type: 'tf', q: '', opts: ['Правда', 'Неправда'], correct: 0, points: 1 };
    if (type === 'short') return { type: 'short', q: '', answers: [''], points: 2 };
    if (type === 'match') return { type: 'match', q: 'Установіть відповідність', pairs: [['', ''], ['', ''], ['', '']], points: 3 };
    return { type: 'single', q: '', opts: ['', '', '', ''], correct: 0, points: 1 };
  }
  /** Частка правильності 0..1 */
  function gradeQ(q, a) {
    const t = typeOf(q);
    if (a === null || a === undefined || a === -1) return 0;
    if (t === 'single' || t === 'tf') return a === q.correct ? 1 : 0;
    if (t === 'multi') {
      const corr = q.correctMulti || []; const sel = Array.isArray(a) ? a : [];
      if (!corr.length) return 0;
      const good = sel.filter((x) => corr.indexOf(x) !== -1).length; const bad = sel.filter((x) => corr.indexOf(x) === -1).length;
      return Math.max(0, (good - bad) / corr.length);
    }
    if (t === 'short') { const v = normTxt(a); return v && (q.answers || []).some((x) => normTxt(x) === v) ? 1 : 0; }
    if (t === 'match') {
      const pairs = q.pairs || []; if (!pairs.length || !Array.isArray(a)) return 0;
      return pairs.filter((p, i) => a[i] === i).length / pairs.length;
    }
    return 0;
  }
  function isAnswered(q, a) {
    const t = typeOf(q);
    if (a === null || a === undefined || a === -1) return false;
    if (t === 'multi') return Array.isArray(a) && a.length > 0;
    if (t === 'short') return String(a).trim() !== '';
    if (t === 'match') return Array.isArray(a) && a.some((x) => x !== null && x !== undefined && x !== -1);
    return true;
  }
  /** Підсумок: earned / total балів, кількість повністю правильних, автооцінка за maxScore */
  function score(qs, answers, maxScore) {
    let earned = 0, total = 0, right = 0;
    (qs || []).forEach((q, i) => { const g = gradeQ(q, answers ? answers[i] : null); total += pts(q); earned += g * pts(q); if (g >= 0.999) right++; });
    return { earned: Math.round(earned * 10) / 10, total: total, right: right, count: (qs || []).length, auto: total ? Math.round(earned / total * (maxScore || 100)) : 0 };
  }
  function answerText(q, a) {
    const t = typeOf(q);
    if (!isAnswered(q, a)) return '—';
    if (t === 'single' || t === 'tf') return (q.opts || [])[a] || '—';
    if (t === 'multi') return a.map((i) => q.opts[i]).join('; ');
    if (t === 'short') return String(a);
    if (t === 'match') return (q.pairs || []).map((p, i) => p[0] + ' → ' + (a[i] !== null && a[i] !== undefined && a[i] !== -1 && q.pairs[a[i]] ? q.pairs[a[i]][1] : '—')).join('; ');
    return '—';
  }
  function correctText(q) {
    const t = typeOf(q);
    if (t === 'single' || t === 'tf') return (q.opts || [])[q.correct] || '';
    if (t === 'multi') return (q.correctMulti || []).map((i) => q.opts[i]).join('; ');
    if (t === 'short') return (q.answers || []).filter(Boolean).join(' / ');
    if (t === 'match') return (q.pairs || []).map((p) => p[0] + ' → ' + p[1]).join('; ');
    return '';
  }
  function validate(q, i) {
    const t = typeOf(q); const n = 'Питання ' + (i + 1) + ': ';
    if (!String(q.q || '').trim()) return n + 'порожній текст';
    if (t === 'single' || t === 'multi' || t === 'tf') { if ((q.opts || []).some((o) => !String(o).trim())) return n + 'є порожні варіанти'; }
    if (t === 'multi' && !(q.correctMulti || []).length) return n + 'позначте хоча б одну правильну відповідь';
    if (t === 'short' && !(q.answers || []).some((x) => String(x).trim())) return n + 'вкажіть правильну відповідь';
    if (t === 'match' && ((q.pairs || []).length < 2 || q.pairs.some((p) => !String(p[0]).trim() || !String(p[1]).trim()))) return n + 'заповніть усі пари (мінімум 2)';
    return '';
  }
  function shuffled(n, seed) {
    const arr = Array.from({ length: n }, (_, i) => i);
    let s = seed || Date.now(); const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }

  /* ==========================================================================
     Редактор питання (для викладача)
     ========================================================================== */
  function editor(q, ctx) {
    const h = SP.DOM.h;
    const t = typeOf(q); const qi = ctx.index;
    const rerender = ctx.onChange;
    const typeSel = h('select', { class: 'qz-type', title: 'Тип питання' }, Object.keys(TYPES).map((k) => h('option', { value: k, text: TYPES[k].ico + ' ' + TYPES[k].name, selected: k === t })));
    typeSel.addEventListener('change', () => {
      const nb = blank(typeSel.value); const keepQ = q.q;
      Object.keys(q).forEach((k) => delete q[k]); Object.assign(q, nb); if (keepQ && typeSel.value !== 'match') q.q = keepQ;
      rerender();
    });
    const qInp = h('input', { type: 'text', value: q.q || '', placeholder: 'Текст питання ' + (qi + 1) });
    qInp.addEventListener('input', () => { q.q = qInp.value; });
    const ptsInp = h('input', { type: 'number', min: '1', max: '20', value: String(pts(q)), class: 'qz-pts', title: 'Бали за питання' });
    ptsInp.addEventListener('change', () => { q.points = Math.max(1, Math.min(20, Number(ptsInp.value) || 1)); });
    const top = h('div', { class: 'lms-q-top' }, [h('b', { text: (qi + 1) + '.' }), typeSel, qInp, h('label', { class: 'qz-pts-l', title: 'Бали' }, [ptsInp, h('span', { text: 'б.' })]),
      h('button', { type: 'button', class: 'lms-x', title: 'Вгору', text: '↑', disabled: qi === 0, onclick: ctx.onUp }),
      h('button', { type: 'button', class: 'lms-x', title: 'Дублювати питання', text: '⧉', onclick: ctx.onDup }),
      h('button', { type: 'button', class: 'lms-x', title: 'Видалити питання', text: '✕', onclick: ctx.onDel })]);
    let body;
    if (t === 'single' || t === 'multi' || t === 'tf') {
      const isMulti = t === 'multi';
      body = h('div', { class: 'lms-q-opts' }, q.opts.map((op, oi) => {
        const isC = isMulti ? (q.correctMulti || []).indexOf(oi) !== -1 : q.correct === oi;
        const mark = h('input', { type: isMulti ? 'checkbox' : 'radio', name: 'q-' + ctx.uid + '-' + qi, checked: isC, title: 'Правильна відповідь' });
        mark.addEventListener('change', () => {
          if (isMulti) { const s = new Set(q.correctMulti || []); if (mark.checked) s.add(oi); else s.delete(oi); q.correctMulti = Array.from(s).sort(); }
          else q.correct = oi;
          rerender();
        });
        const oInp = h('input', { type: 'text', value: op, placeholder: 'Варіант ' + String.fromCharCode(65 + oi), disabled: t === 'tf' });
        oInp.addEventListener('input', () => { q.opts[oi] = oInp.value; });
        return h('label', { class: 'lms-opt' + (isC ? ' is-correct' : '') }, [mark, h('span', { text: String.fromCharCode(65 + oi) }), oInp,
          t !== 'tf' && q.opts.length > 2 ? h('button', { type: 'button', class: 'lms-x', text: '−', title: 'Прибрати варіант', onclick: (e) => { e.preventDefault(); q.opts.splice(oi, 1); if (isMulti) q.correctMulti = (q.correctMulti || []).filter((x) => x !== oi).map((x) => (x > oi ? x - 1 : x)); else if (q.correct >= q.opts.length) q.correct = 0; rerender(); } }) : null]);
      }).concat(t !== 'tf' && q.opts.length < 8 ? [h('button', { type: 'button', class: 'btn btn-small', text: '+ варіант', onclick: () => { q.opts.push(''); rerender(); } })] : []));
      if (isMulti) body.appendChild(h('p', { class: 'qz-hint', text: 'Часткове зарахування: (правильні вибрані − неправильні вибрані) / кількість правильних.' }));
    } else if (t === 'short') {
      body = h('div', { class: 'qz-short' }, (q.answers || ['']).map((a, ai) => {
        const inp = h('input', { type: 'text', value: a, placeholder: ai ? 'Ще один прийнятний варіант' : 'Правильна відповідь' });
        inp.addEventListener('input', () => { q.answers[ai] = inp.value; });
        return h('div', { class: 'qz-short-row' }, [h('span', { text: ai ? 'або' : '✔' }), inp, q.answers.length > 1 ? h('button', { type: 'button', class: 'lms-x', text: '−', onclick: () => { q.answers.splice(ai, 1); rerender(); } }) : null]);
      }).concat([h('button', { type: 'button', class: 'btn btn-small', text: '+ ще варіант відповіді', onclick: () => { q.answers.push(''); rerender(); } }), h('p', { class: 'qz-hint', text: 'Регістр, зайві пробіли й кінцеві розділові знаки не враховуються.' })]));
    } else {
      body = h('div', { class: 'qz-match' }, (q.pairs || []).map((p, pi) => {
        const l = h('input', { type: 'text', value: p[0], placeholder: 'Ліворуч ' + (pi + 1) });
        const r = h('input', { type: 'text', value: p[1], placeholder: 'Відповідає ' + (pi + 1) });
        l.addEventListener('input', () => { p[0] = l.value; }); r.addEventListener('input', () => { p[1] = r.value; });
        return h('div', { class: 'qz-match-row' }, [l, h('span', { text: '⇄' }), r, q.pairs.length > 2 ? h('button', { type: 'button', class: 'lms-x', text: '−', onclick: () => { q.pairs.splice(pi, 1); rerender(); } }) : null]);
      }).concat(q.pairs.length < 8 ? [h('button', { type: 'button', class: 'btn btn-small', text: '+ пара', onclick: () => { q.pairs.push(['', '']); rerender(); } })] : []).concat([h('p', { class: 'qz-hint', text: 'Студент побачить праві частини в перемішаному порядку. Бали — пропорційно правильним парам.' })]));
    }
    return h('div', { class: 'lms-q qz-q is-' + t }, [top, body]);
  }

  /* ==========================================================================
     Відповідь студента (екран проходження)
     ========================================================================== */
  function answerUI(q, current, onChange, opts) {
    const h = SP.DOM.h;
    const t = typeOf(q); const o = opts || {};
    const optOrder = o.optOrder || (q.opts || []).map((_, i) => i);
    if (t === 'single' || t === 'tf' || t === 'multi') {
      const isMulti = t === 'multi';
      return h('div', { class: 'lms-test-opts' + (t === 'tf' ? ' is-tf' : '') }, optOrder.map((oi, k) => {
        const sel = isMulti ? Array.isArray(current) && current.indexOf(oi) !== -1 : current === oi;
        return h('button', { type: 'button', class: 'lms-test-opt' + (sel ? ' sel' : '') + (isMulti ? ' is-multi' : ''), onclick: () => {
          if (isMulti) { const s = new Set(Array.isArray(current) ? current : []); if (s.has(oi)) s.delete(oi); else s.add(oi); onChange(Array.from(s).sort()); } else onChange(oi);
        } }, [h('b', { text: isMulti ? (sel ? '☑' : '☐') : String.fromCharCode(65 + k) }), h('span', { text: q.opts[oi] })]);
      }).concat(isMulti ? [h('p', { class: 'qz-hint', text: 'Оберіть усі правильні варіанти.' })] : []));
    }
    if (t === 'short') {
      const inp = h('input', { type: 'text', class: 'qz-short-inp', value: current || '', placeholder: 'Введіть відповідь…', autocomplete: 'off' });
      inp.addEventListener('input', () => onChange(inp.value, true));
      global.setTimeout(() => inp.focus({ preventScroll: true }), 30);
      return h('div', { class: 'qz-short-answer' }, [inp]);
    }
    // match
    const order = o.matchOrder || (q.pairs || []).map((_, i) => i);
    const cur = Array.isArray(current) ? current.slice() : (q.pairs || []).map(() => -1);
    return h('div', { class: 'qz-match-answer' }, (q.pairs || []).map((p, i) => {
      const se = h('select', {}, [h('option', { value: '-1', text: '— оберіть —' })].concat(order.map((ri) => h('option', { value: String(ri), text: q.pairs[ri][1], selected: cur[i] === ri }))));
      se.addEventListener('change', () => { cur[i] = Number(se.value); onChange(cur.slice(), true); });
      return h('div', { class: 'qz-match-a-row' + (cur[i] >= 0 ? ' is-set' : '') }, [h('span', { class: 'qz-left', text: p[0] }), h('i', { text: '→' }), se]);
    }));
  }

  /* ==========================================================================
     Аналітика тесту по питаннях
     ========================================================================== */
  function analytics(it, submissions) {
    const qs = it.questions || [];
    const subs = (submissions || []).filter((s) => Array.isArray(s.answers));
    const perQ = qs.map((q, i) => {
      const vals = subs.map((s) => gradeQ(q, s.answers[i]));
      const skipped = subs.filter((s) => !isAnswered(q, s.answers[i])).length;
      const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
      // найпоширеніша неправильна відповідь (для single / tf)
      let trap = null;
      if ((typeOf(q) === 'single' || typeOf(q) === 'tf') && subs.length) {
        const cnt = {}; subs.forEach((s) => { const a = s.answers[i]; if (a !== q.correct && a !== -1 && a !== null && a !== undefined) cnt[a] = (cnt[a] || 0) + 1; });
        const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
        if (top !== undefined) trap = { text: q.opts[top], n: cnt[top] };
      }
      return { i: i, q: q, pct: avg === null ? null : Math.round(avg * 100), skipped: skipped, trap: trap };
    });
    const scores = subs.map((s) => score(qs, s.answers, it.maxScore).auto);
    const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
    const bins = [0, 0, 0, 0, 0]; const mx = it.maxScore || 100;
    scores.forEach((v) => { const p = v / mx * 100; bins[p >= 90 ? 4 : p >= 74 ? 3 : p >= 60 ? 2 : p >= 35 ? 1 : 0]++; });
    return { perQ: perQ, n: subs.length, avgScore: avgScore, bins: bins, hardest: perQ.filter((x) => x.pct !== null).sort((a, b) => a.pct - b.pct)[0] || null };
  }
  function analyticsView(it, submissions) {
    const h = SP.DOM.h;
    const A = analytics(it, submissions);
    if (!A.n) return h('p', { class: 'lms-muted', text: 'Ще ніхто не пройшов цей тест — аналітика з’явиться після перших здач.' });
    const mx = it.maxScore || 100;
    const binLbl = ['< 35%', '35–59%', '60–73%', '74–89%', '≥ 90%']; const binMax = Math.max(1, ...A.bins);
    return h('div', { class: 'qz-an' }, [
      h('div', { class: 'qz-an-kpis' }, [
        h('div', {}, [h('b', { text: String(A.n) }), h('small', { text: 'спроб' })]),
        h('div', {}, [h('b', { text: A.avgScore + ' / ' + mx }), h('small', { text: 'середній бал' })]),
        h('div', {}, [h('b', { text: A.hardest ? '№ ' + (A.hardest.i + 1) : '—' }), h('small', { text: 'найскладніше питання' + (A.hardest ? ' (' + A.hardest.pct + '%)' : '') })])
      ]),
      h('div', { class: 'qz-an-sec', text: 'Розподіл результатів' }),
      h('div', { class: 'qz-an-bins' }, A.bins.map((n, i) => h('div', { class: 'qz-an-bin' }, [h('span', { class: 'qz-an-col b' + i, style: 'height:' + Math.round(n / binMax * 100) + '%' }, [h('em', { text: n ? String(n) : '' })]), h('small', { text: binLbl[i] })]))),
      h('div', { class: 'qz-an-sec', text: 'Правильність по питаннях' }),
      h('div', { class: 'qz-an-list' }, A.perQ.map((x) => h('div', { class: 'qz-an-row' }, [
        h('span', { class: 'qz-an-q', title: x.q.q, text: (x.i + 1) + '. ' + TYPES[typeOf(x.q)].ico + ' ' + x.q.q }),
        h('i', { class: 'qz-an-bar' }, [h('b', { class: x.pct >= 74 ? 'is-good' : x.pct >= 50 ? 'is-mid' : 'is-bad', style: 'width:' + (x.pct || 0) + '%' })]),
        h('em', { text: (x.pct === null ? '—' : x.pct + '%') }),
        x.trap ? h('small', { class: 'qz-an-trap', text: '⚠ часта помилка: «' + x.trap.text + '» (' + x.trap.n + ')' }) : (x.skipped ? h('small', { class: 'qz-an-trap', text: 'без відповіді: ' + x.skipped }) : null)
      ])))
    ]);
  }

  SP.Quiz = { TYPES: TYPES, typeOf: typeOf, blank: blank, gradeQ: gradeQ, isAnswered: isAnswered, score: score, answerText: answerText, correctText: correctText, validate: validate, shuffled: shuffled, editor: editor, answerUI: answerUI, analytics: analytics, analyticsView: analyticsView, points: pts };
})(window);
