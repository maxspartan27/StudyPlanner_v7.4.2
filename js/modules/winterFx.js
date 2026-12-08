/**
 * modules/winterFx.js — [Seasonal FX] Зимовий святковий режим StudyPlanner.
 * Сніг на canvas (паралакс, вітер, реакція на курсор, 3 сили), гірлянда під заголовком, шапочка на логотипі,
 * святкова листівка «Христос Народився!» з відліком до Різдва та Нового року, салют і мелодія «Щедрика» (WebAudio).
 * Усе вмикається / вимикається кнопкою ❄️ у заголовку, у Центрі налаштувань і в OOBE.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const P = () => SP.Prefs;
  const reducedMotion = () => (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) || (P() && P().get('motion.reduce'));

  /* ==========================================================================
     1. СНІГ
     ========================================================================== */
  let canvas = null; let ctx = null; let flakes = []; let raf = 0; let running = false;
  let W = 0; let H = 0; let DPR = 1; let t0 = 0; let lastT = 0;
  let mouse = { x: -9999, y: -9999, vx: 0 };
  let previewOverride = null;
  const DENSITY = { light: 38, medium: 95, blizzard: 230 }; // на мегапіксель
  const sprites = [];

  function makeSprite(size, arms, variant) {
    const c = doc.createElement('canvas');
    c.width = c.height = size * 2;
    const g = c.getContext('2d');
    g.translate(size, size);
    g.strokeStyle = 'rgba(255,255,255,0.95)';
    g.lineCap = 'round';
    g.lineWidth = Math.max(1, size / 9);
    g.shadowColor = 'rgba(180,220,255,0.9)'; g.shadowBlur = size / 3;
    for (let i = 0; i < arms; i++) {
      g.save(); g.rotate((Math.PI * 2 * i) / arms);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -size * 0.92); g.stroke();
      const b1 = variant === 1 ? 0.5 : 0.42; const b2 = 0.72;
      [b1, b2].forEach((b, k) => {
        const len = size * (k ? 0.22 : 0.3);
        g.beginPath(); g.moveTo(0, -size * b); g.lineTo(-len, -size * b - len); g.moveTo(0, -size * b); g.lineTo(len, -size * b - len); g.stroke();
      });
      g.restore();
    }
    g.beginPath(); g.fillStyle = 'rgba(255,255,255,0.95)'; g.arc(0, 0, size / 7, 0, Math.PI * 2); g.fill();
    return c;
  }
  function ensureSprites() { if (!sprites.length) { sprites.push(makeSprite(14, 6, 0), makeSprite(18, 6, 1), makeSprite(11, 6, 1)); } }

  function settings() {
    const pr = P();
    const base = { enabled: pr ? pr.winterOn() : true, snow: pr ? pr.get('winter.snow') !== false : true, intensity: pr ? pr.get('winter.intensity') : 'medium', interactive: pr ? pr.get('winter.interactive') !== false : true };
    return previewOverride ? Object.assign(base, previewOverride) : base;
  }
  function targetCount() {
    const s = settings();
    const mp = (W * H) / 1e6;
    return Math.min(420, Math.round((DENSITY[s.intensity] || DENSITY.medium) * Math.max(0.6, mp)));
  }
  function newFlake(anywhere) {
    const depth = Math.random() * 0.75 + 0.25; // 0.25 далеко … 1 близько
    const crystal = Math.random() < 0.28 * depth;
    return {
      x: Math.random() * W, y: anywhere ? Math.random() * H : -20 - Math.random() * 80,
      r: crystal ? 4 + depth * 7 : 0.8 + depth * 2.6, depth: depth,
      vy: 18 + depth * 52 + Math.random() * 14, sway: Math.random() * Math.PI * 2, swaySp: 0.6 + Math.random() * 1.2,
      rot: Math.random() * Math.PI, rotSp: (Math.random() - 0.5) * 1.4, crystal: crystal, sprite: (Math.random() * 3) | 0,
      o: crystal ? 0.3 + depth * 0.45 : 0.45 + depth * 0.55, pushX: 0, pushY: 0
    };
  }
  function resize() {
    if (!canvas) return;
    DPR = Math.min(2, global.devicePixelRatio || 1);
    W = global.innerWidth; H = global.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const need = targetCount();
    while (flakes.length < need) flakes.push(newFlake(true));
    if (flakes.length > need) flakes.length = need;
  }
  function frame(now) {
    if (!running) return;
    raf = global.requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
    const t = (now - t0) / 1000;
    const s = settings();
    const gust = s.intensity === 'blizzard' ? 70 : s.intensity === 'light' ? 14 : 30;
    const wind = Math.sin(t * 0.23) * gust + Math.sin(t * 0.71 + 1.3) * gust * 0.35 + mouse.vx * 0.6;
    mouse.vx *= 0.92;
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.sway += f.swaySp * dt;
      f.y += (f.vy + f.pushY) * dt;
      f.x += (Math.sin(f.sway) * 16 * f.depth + wind * f.depth + f.pushX) * dt;
      f.pushX *= 0.94; f.pushY *= 0.94;
      if (s.interactive && mouse.x > -999) {
        const dx = f.x - mouse.x; const dy = f.y - mouse.y; const d2 = dx * dx + dy * dy;
        if (d2 < 9000) { const d = Math.sqrt(d2) || 1; const k = (95 - d) * 5; f.pushX += (dx / d) * k * dt * 8; f.pushY += (dy / d) * k * dt * 4; }
      }
      if (f.y > H + 20 || f.x < -40 || f.x > W + 40) { flakes[i] = newFlake(false); if (f.x < -40) flakes[i].x = W + 20; else if (f.x > W + 40) flakes[i].x = -20; continue; }
      if (f.crystal) {
        f.rot += f.rotSp * dt;
        const sp = sprites[f.sprite]; const sz = f.r * 2;
        ctx.globalAlpha = f.o;
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.drawImage(sp, -sz, -sz, sz * 2, sz * 2); ctx.restore();
      } else {
        ctx.globalAlpha = f.o;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  function onMove(e) { mouse.vx += (e.clientX - (mouse.x > -999 ? mouse.x : e.clientX)) * 0.5; mouse.x = e.clientX; mouse.y = e.clientY; }
  function onLeave() { mouse.x = mouse.y = -9999; }
  function onVis() { if (doc.hidden) stopLoop(); else if (canvas) startLoop(); }
  function startLoop() { if (running) return; running = true; lastT = 0; raf = global.requestAnimationFrame(frame); }
  function stopLoop() { running = false; global.cancelAnimationFrame(raf); }
  function startSnow() {
    if (canvas) { resize(); return; }
    ensureSprites();
    canvas = doc.createElement('canvas');
    canvas.id = 'sp-snow'; canvas.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    flakes = []; t0 = global.performance.now();
    resize();
    global.addEventListener('resize', resize);
    global.addEventListener('pointermove', onMove, { passive: true });
    doc.addEventListener('pointerleave', onLeave);
    doc.addEventListener('visibilitychange', onVis);
    canvas.style.opacity = '0';
    global.requestAnimationFrame(() => { if (canvas) canvas.style.opacity = '1'; });
    startLoop();
  }
  function stopSnow() {
    if (!canvas) return;
    stopLoop();
    global.removeEventListener('resize', resize);
    global.removeEventListener('pointermove', onMove);
    doc.removeEventListener('pointerleave', onLeave);
    doc.removeEventListener('visibilitychange', onVis);
    const c = canvas; canvas = null; ctx = null; flakes = [];
    c.style.opacity = '0';
    global.setTimeout(() => c.remove(), 600);
  }

  /* ==========================================================================
     2. ГІРЛЯНДА та ШАПОЧКА
     ========================================================================== */
  const BULBS = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ec4899', '#f97316', '#a855f7'];
  function buildGarland() {
    const header = doc.querySelector('.site-header');
    if (!header || doc.getElementById('sp-garland')) return;
    const g = doc.createElement('div');
    g.id = 'sp-garland'; g.setAttribute('aria-hidden', 'true');
    const n = Math.max(12, Math.round(global.innerWidth / 46));
    for (let i = 0; i < n; i++) {
      const b = doc.createElement('i');
      b.style.setProperty('--c', BULBS[i % BULBS.length]);
      b.style.setProperty('--d', ((i % 3) * 0.5 + (i % 2) * 0.17).toFixed(2) + 's');
      b.style.left = ((i + 0.5) / n * 100).toFixed(3) + '%';
      b.style.top = (Math.sin(((i + 0.5) / n) * Math.PI * (n / 4)) * 4 + 6).toFixed(1) + 'px';
      g.appendChild(b);
    }
    header.appendChild(g);
  }
  function removeGarland() { const g = doc.getElementById('sp-garland'); if (g) g.remove(); }
  const HAT = '<svg viewBox="0 0 64 52" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="sphat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f87171"/><stop offset="1" stop-color="#b91c1c"/></linearGradient></defs>' +
    '<path d="M8 40C12 22 24 6 42 6c8 0 13 6 15 14-6-4-11-4-14 0 4 6 4 14 3 20z" fill="url(#sphat)"/>' +
    '<rect x="3" y="36" width="50" height="12" rx="6" fill="#fff"/><circle cx="56" cy="22" r="6.5" fill="#fff"/>' +
    '<path d="M18 22c4-6 10-10 17-11" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
  function addHat() {
    const brand = doc.querySelector('.brand-group');
    if (!brand || brand.querySelector('.sp-hat')) return;
    const s = doc.createElement('span'); s.className = 'sp-hat'; s.innerHTML = HAT;
    brand.appendChild(s);
  }
  function removeHat() { const s = doc.querySelector('.sp-hat'); if (s) s.remove(); }

  /* ==========================================================================
     3. КНОПКА ❄️ У ЗАГОЛОВКУ
     ========================================================================== */
  function buildHeaderButtons() {
    const backup = doc.getElementById('btn-backup');
    if (!backup || doc.getElementById('btn-winter')) return;
    const mk = (id, txt, label) => { const b = doc.createElement('button'); b.type = 'button'; b.className = 'icon-btn'; b.id = id; b.textContent = txt; b.setAttribute('aria-label', label); b.title = label; return b; };
    const wb = mk('btn-winter', '❄️', 'Зимовий режим: сніг і гірлянда (клік — увімк/вимк, правий клік — налаштування)');
    wb.addEventListener('click', () => toggleWinter());
    wb.addEventListener('contextmenu', (e) => { e.preventDefault(); if (SP.Settings) SP.Settings.open('winter'); });
    const gb = mk('btn-greeting', '🎄', 'Святкова листівка: Христос Народився! Веселих свят!');
    gb.addEventListener('click', () => showGreeting(true));
    const sb = mk('btn-settings', '⚙️', 'Центр налаштувань StudyPlanner');
    sb.addEventListener('click', () => { if (SP.Settings) SP.Settings.open(); });
    backup.parentNode.insertBefore(wb, backup);
    backup.parentNode.insertBefore(gb, backup);
    backup.parentNode.insertBefore(sb, backup);
    paintHeaderBtn();
  }
  function paintHeaderBtn() {
    const wb = doc.getElementById('btn-winter');
    if (!wb) return;
    const on = P() ? P().winterOn() : false;
    wb.classList.toggle('is-active', on);
    wb.setAttribute('aria-pressed', on ? 'true' : 'false');
    const gb = doc.getElementById('btn-greeting');
    if (gb) gb.style.display = on ? '' : 'none';
  }

  /* ==========================================================================
     4. СИНХРОНІЗАЦІЯ
     ========================================================================== */
  function sync() {
    if (!doc || !doc.body) return;
    const s = settings();
    const pr = P();
    if (pr) pr.applyUi();
    if (s.enabled && s.snow && !reducedMotion()) startSnow(); else stopSnow();
    if (s.enabled && (!pr || pr.get('winter.garland') !== false)) buildGarland(); else removeGarland();
    if (s.enabled && (!pr || pr.get('winter.hat') !== false)) addHat(); else removeHat();
    paintHeaderBtn();
  }
  function toggleWinter(force) {
    const pr = P(); if (!pr) return;
    const nv = typeof force === 'boolean' ? force : !pr.winterOn();
    pr.set('winter.enabled', nv);
    sync();
    if (nv && pr.get('winter.sound') !== false) jingle();
    if (SP.DOM) SP.DOM.toast(nv ? '❄️ Зимовий режим увімкнено — веселих свят!' : 'Зимовий режим вимкнено', false);
  }
  function preview(over) { previewOverride = over; if (canvas) { const need = targetCount(); while (flakes.length < need) flakes.push(newFlake(true)); if (flakes.length > need) flakes.length = need; } sync(); }
  function endPreview() { previewOverride = null; sync(); }

  /* ==========================================================================
     5. ЗВУКИ: дзвіночок і «Щедрик» (М. Леонтович, 1916 — суспільне надбання)
     ========================================================================== */
  let actx = null;
  function audio() { if (!actx) { const AC = global.AudioContext || global.webkitAudioContext; if (AC) actx = new AC(); } if (actx && actx.state === 'suspended') actx.resume(); return actx; }
  function bell(a, freq, at, dur, vol) {
    const out = a.createGain(); out.gain.setValueAtTime(0.0001, at); out.gain.exponentialRampToValueAtTime(vol, at + 0.012); out.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    out.connect(a.destination);
    [[1, 1], [2.01, 0.45], [3.02, 0.22], [4.2, 0.1]].forEach((p) => {
      const o = a.createOscillator(); const g = a.createGain();
      o.type = 'sine'; o.frequency.value = freq * p[0]; g.gain.value = p[1];
      o.connect(g); g.connect(out); o.start(at); o.stop(at + dur + 0.05);
    });
  }
  function jingle() {
    const a = audio(); if (!a) return;
    const t = a.currentTime + 0.02;
    [1568, 1976, 2349, 3136].forEach((f, i) => bell(a, f, t + i * 0.07, 0.9, 0.05));
  }
  let shchedrykPlaying = false;
  function playShchedryk() {
    const a = audio(); if (!a || shchedrykPlaying) return;
    shchedrykPlaying = true;
    const N = { G4: 392, A4: 440, Bb4: 466.16, C5: 523.25, D5: 587.33, Eb5: 622.25, F5: 698.46, G5: 783.99, G3: 196, D4: 293.66, Eb4: 311.13, C4: 261.63, Bb3: 233.08, F4: 349.23 };
    const beat = 0.36;
    const motif = (hi) => (hi ? [['D5', 1], ['C5', 0.5], ['D5', 0.5], ['Bb4', 1]] : [['Bb4', 1], ['A4', 0.5], ['Bb4', 0.5], ['G4', 1]]);
    let seq = [];
    for (let i = 0; i < 4; i++) seq = seq.concat(motif(false));
    for (let i = 0; i < 2; i++) seq = seq.concat(motif(true));
    seq = seq.concat([['G5', 1], ['F5', 0.5], ['Eb5', 0.5], ['D5', 1], ['C5', 1], ['Bb4', 0.5], ['A4', 0.5], ['G4', 1]]);
    for (let i = 0; i < 2; i++) seq = seq.concat(motif(false));
    const bass = ['G3', 'G3', 'Eb4', 'D4', 'G3', 'G3', 'C4', 'D4', 'G3', 'G3', 'Bb3', 'D4', 'G3', 'G3'];
    let t = a.currentTime + 0.05;
    seq.forEach((n, i) => { bell(a, N[n[0]], t, beat * n[1] * 2.6, 0.085); t += beat * n[1]; });
    bass.forEach((b, i) => bell(a, N[b], a.currentTime + 0.05 + i * beat * 3, beat * 3.2, 0.05));
    global.setTimeout(() => { shchedrykPlaying = false; }, (t - a.currentTime) * 1000 + 600);
    if (SP.DOM) SP.DOM.toast('🎵 «Щедрик» Миколи Леонтовича', false);
  }

  /* ==========================================================================
     6. САЛЮТ
     ========================================================================== */
  function fireworks(ms) {
    if (reducedMotion()) { if (SP.DOM) SP.DOM.toast('🎆 Салют вимкнено режимом «Зменшити рух»', false); return; }
    const c = doc.createElement('canvas'); c.className = 'sp-fireworks'; c.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(c);
    const g = c.getContext('2d'); const dpr = Math.min(2, global.devicePixelRatio || 1);
    const w = global.innerWidth; const hgt = global.innerHeight;
    c.width = w * dpr; c.height = hgt * dpr; g.scale(dpr, dpr);
    const COLORS = ['#facc15', '#f472b6', '#60a5fa', '#34d399', '#f87171', '#c084fc', '#ffffff', '#fb923c'];
    const rockets = []; const parts = [];
    const end = global.performance.now() + (ms || 4500);
    let last = 0; let nextLaunch = 0;
    const launch = (now) => { rockets.push({ x: w * (0.15 + Math.random() * 0.7), y: hgt + 10, vx: (Math.random() - 0.5) * 60, vy: -(hgt * 0.75 + Math.random() * hgt * 0.35), ty: hgt * (0.12 + Math.random() * 0.35), col: COLORS[(Math.random() * COLORS.length) | 0] }); nextLaunch = now + 220 + Math.random() * 380; };
    const burst = (r) => {
      const n = 70 + ((Math.random() * 50) | 0); const ring = Math.random() < 0.35; const col2 = COLORS[(Math.random() * COLORS.length) | 0];
      for (let i = 0; i < n; i++) { const a = (Math.PI * 2 * i) / n; const sp = ring ? 230 : 60 + Math.random() * 220; parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, decay: 0.55 + Math.random() * 0.5, col: i % 3 === 0 ? col2 : r.col, s: 1.4 + Math.random() * 1.6 }); }
      if (P() && P().get('winter.sound') !== false) { const a = audio(); if (a) { const nb = a.createBufferSource(); const buf = a.createBuffer(1, a.sampleRate * 0.4, a.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); nb.buffer = buf; const gg = a.createGain(); gg.gain.value = 0.06; nb.connect(gg); gg.connect(a.destination); nb.start(); } }
    };
    const step = (now) => {
      const dt = Math.min(0.04, (now - (last || now)) / 1000); last = now;
      if (now < end && now > nextLaunch) launch(now);
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, 0, w, hgt);
      g.globalCompositeOperation = 'lighter';
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]; r.vy += 380 * dt; r.x += r.vx * dt; r.y += r.vy * dt;
        g.fillStyle = r.col; g.beginPath(); g.arc(r.x, r.y, 2.2, 0, Math.PI * 2); g.fill();
        if (r.y <= r.ty || r.vy >= -40) { burst(r); rockets.splice(i, 1); }
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.vx *= 0.985; p.vy = p.vy * 0.985 + 160 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= p.decay * dt;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.s, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
      if (now < end || rockets.length || parts.length) global.requestAnimationFrame(step);
      else { c.style.opacity = '0'; global.setTimeout(() => c.remove(), 500); }
    };
    global.requestAnimationFrame(step);
  }

  /* ==========================================================================
     7. ВІДЛІК І ПРИВІТАННЯ
     ========================================================================== */
  function dayDiff(target, now) { const a = new Date(now.getFullYear(), now.getMonth(), now.getDate()); return Math.round((target - a) / 86400000); }
  function holidays(now) {
    now = now || new Date();
    const y = now.getFullYear();
    const pick = (m, d) => { let t = new Date(y, m, d); if (dayDiff(t, now) < -1) t = new Date(y + 1, m, d); return t; };
    return [
      { id: 'nicholas', ico: 'gift', name: 'День святого Миколая', date: pick(11, 6) },
      { id: 'xmas', ico: 'star', name: 'Різдво Христове', date: pick(11, 25) },
      { id: 'ny', ico: 'fireworks', name: 'Новий рік', date: pick(0, 1) },
      { id: 'theophany', ico: 'snowflake', name: 'Водохреще (Богоявлення)', date: pick(0, 6) }
    ].map((x) => Object.assign(x, { days: dayDiff(x.date, now) })).sort((a, b) => a.days - b.days);
  }
  function plural(n, a, b, c) { const m10 = n % 10; const m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; }
  function daysText(d) { return d === 0 ? 'сьогодні! 🎉' : d === 1 ? 'завтра' : 'через ' + d + ' ' + plural(d, 'день', 'дні', 'днів'); }
  function status() {
    const hs = holidays().filter((x) => x.days >= 0);
    const next = hs[0];
    return { next: next, list: hs, countdown: next ? next.name + ' — ' + daysText(next.days) : '' };
  }
  function role() {
    const hsh = global.location.hash || '';
    if (/^#\/teacher/.test(hsh)) return 'teacher';
    if (/^#\/owner/.test(hsh)) return 'owner';
    return 'student';
  }
  const NEXT_YEAR = () => { const n = new Date(); return n.getMonth() === 0 ? n.getFullYear() : n.getFullYear() + 1; };
  const WISHES = {
    teacher: [
      'Нехай Різдвяна зоря освітлює кожен ваш урок, а студенти радують глибокими знаннями й щирою вдячністю!',
      'Бажаємо міцного здоров’я, натхнення та затишних свят у колі рідних. Нехай кожна лекція в новому році буде ще яскравішою!',
      'Дякуємо за терпіння, мудрість і щоденну працю. Нехай Новий рік принесе мир, спокій і нові професійні перемоги!',
      'Хай у ваших журналах будуть лише A та B, а в серці — Різдвяна радість і тепло!'
    ],
    owner: [
      'Нехай StudyPlanner у новому році підкорить ще більше аудиторій, а кожен реліз буде без жодного бага!',
      'Бажаємо натхнення, сміливих ідей і стабільних білдів. Нехай Різдво принесе мир та радість!'
    ],
    student: [
      'Нехай зимова сесія буде легкою, канікули — веселими, а Різдво — теплим і родинним!',
      'Бажаємо відмінних оцінок, нових друзів і здійснення найзаповітніших мрій у новому році!',
      'Нехай кожен дедлайн буде виконано вчасно, а свята подарують сили на нові звершення!'
    ]
  };
  function teacherAddress() {
    try {
      const st = SP.TeacherView && SP.TeacherView.getTeacherStore && SP.appStorage ? SP.TeacherView.getTeacherStore(SP.appStorage) : null;
      const n = st && st.teacherProfile && st.teacherProfile.fullName ? st.teacherProfile.fullName : '';
      if (/Солонинко/.test(n) || !n) return 'Шановна Наталіє Миколаївно!';
      return 'Шановна(ий) ' + n.split(' ').slice(1).join(' ') + '!';
    } catch (e) { return 'Шановна Наталіє Миколаївно!'; }
  }
  const SCENE = () => '<svg class="wg-scene" viewBox="0 0 640 260" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<defs><linearGradient id="wgsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1440"/><stop offset=".6" stop-color="#1e3a8a"/><stop offset="1" stop-color="#3b5bb5"/></linearGradient>' +
    '<radialGradient id="wgstar" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff7d6"/><stop offset=".3" stop-color="#fde68a" stop-opacity=".8"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="wgtree" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22c55e"/><stop offset="1" stop-color="#065f46"/></linearGradient></defs>' +
    '<rect width="640" height="260" fill="url(#wgsky)"/>' +
    Array.from({ length: 46 }, (_, i) => '<circle class="wg-tw" style="animation-delay:' + ((i * 0.37) % 3).toFixed(2) + 's" cx="' + ((i * 137) % 640) + '" cy="' + ((i * 71) % 150) + '" r="' + (i % 4 === 0 ? 1.6 : 0.9) + '" fill="#fff"/>').join('') +
    '<circle cx="470" cy="58" r="58" fill="url(#wgstar)" class="wg-glow"/>' +
    '<path d="M470 22l6 28 28 8-28 8-6 28-6-28-28-8 28-8z" fill="#fffbeb"/><path d="M470 66v60" stroke="#fde68a" stroke-opacity=".35" stroke-width="2"/>' +
    '<path d="M0 214c80-30 170-36 250-14s170 18 240-6 120-16 150-6v72H0z" fill="#dbeafe"/>' +
    '<path d="M0 232c120-24 220-16 330 0s200 10 310-8v36H0z" fill="#fff"/>' +
    // хатки з вогниками
    '<g><path d="M70 205v-30l26-20 26 20v30z" fill="#7c2d12"/><path d="M62 177l34-27 34 27-6 3-28-22-28 22z" fill="#fff"/><rect x="86" y="182" width="12" height="12" fill="#fcd34d" class="wg-win"/><rect x="104" y="186" width="9" height="19" fill="#451a03"/></g>' +
    '<g><path d="M150 210v-24l20-15 20 15v24z" fill="#92400e"/><path d="M144 188l26-21 26 21-5 2-21-17-21 17z" fill="#fff"/><rect x="164" y="190" width="11" height="10" fill="#fcd34d" class="wg-win" style="animation-delay:.8s"/></g>' +
    // церква
    '<g><rect x="232" y="160" width="46" height="48" fill="#e0e7ff"/><path d="M226 162l29-26 29 26z" fill="#fff"/><rect x="246" y="118" width="18" height="30" fill="#e0e7ff"/><path d="M243 120l12-16 12 16z" fill="#fde68a"/><path d="M255 92v12M250 97h10" stroke="#fde68a" stroke-width="2.4"/><rect x="249" y="184" width="12" height="24" rx="6" fill="#fcd34d" class="wg-win" style="animation-delay:1.3s"/></g>' +
    // ялинка
    '<g class="wg-tree"><path d="M560 96l26 34h-14l22 28h-14l24 32h-88l24-32h-14l22-28h-14z" fill="url(#wgtree)"/><rect x="553" y="190" width="14" height="14" fill="#78350f"/>' +
    '<path d="M560 86l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#facc15"/>' +
    ['#ef4444:548:128', '#3b82f6:572:136', '#facc15:540:160', '#ec4899:566:166', '#22c55e:582:178', '#f97316:532:184', '#a855f7:556:150'].map((d, i) => { const q = d.split(':'); return '<circle class="wg-bulb" style="animation-delay:' + (i * 0.3).toFixed(1) + 's" cx="' + q[1] + '" cy="' + q[2] + '" r="3.6" fill="' + q[0] + '"/>'; }).join('') + '</g>' +
    '</svg>';
  let greetEl = null; let wishIdx = 0;
  function showGreeting(force) {
    const pr = P();
    if (!force) {
      if (!pr || !pr.winterOn()) return;
      const mode = pr.get('winter.greeting');
      if (mode === 'never') return;
      const today = new Date().toISOString().slice(0, 10);
      let seen = null; try { seen = global.localStorage.getItem('studyplanner.greetSeen'); } catch (e) {}
      if (mode === 'daily' && seen === today) return;
      if (mode === 'session') { try { if (global.sessionStorage.getItem('studyplanner.greetSession')) return; global.sessionStorage.setItem('studyplanner.greetSession', '1'); } catch (e) {} }
    }
    if (greetEl || doc.querySelector('.w11-oobe, #teacher-dark-intro')) return;
    const h = SP.DOM.h;
    const r = role();
    const st = status();
    const list = WISHES[r];
    wishIdx = (Math.random() * list.length) | 0;
    const wishP = h('p', { class: 'wg-wish', text: list[wishIdx] });
    const addr = r === 'teacher' ? teacherAddress() : r === 'owner' ? 'Дорогий Максиме!' : 'Дорогі студенти!';
    const AI = SP.AppIcons;
    const countdown = h('div', { class: 'wg-count' }, st.list.slice(0, 4).map((x) => h('div', { class: 'wg-count-item' + (x.days === 0 ? ' is-today' : '') }, [
      AI ? AI.el(x.ico, 34) : null,
      h('div', {}, [h('b', { text: x.days === 0 ? 'Сьогодні!' : String(x.days) }), h('small', { text: x.days === 0 ? x.name : plural(x.days, 'день', 'дні', 'днів') + ' до: ' + x.name })])
    ])));
    const dontShow = h('input', { type: 'checkbox' });
    const close = () => {
      if (!greetEl) return;
      try { global.localStorage.setItem('studyplanner.greetSeen', new Date().toISOString().slice(0, 10)); } catch (e) {}
      if (dontShow.checked && pr) pr.set('winter.greeting', 'never');
      const el = greetEl; greetEl = null;
      el.classList.remove('is-open');
      doc.removeEventListener('keydown', onKey);
      global.setTimeout(() => el.remove(), 380);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const snowBtn = h('button', { type: 'button', class: 'wg-btn', text: (pr && pr.get('winter.snow') !== false) ? '❄️ Сніг: увімк.' : '❄️ Сніг: вимк.', onclick: (e) => { if (!pr) return; const nv = pr.get('winter.snow') === false; pr.set('winter.snow', nv); sync(); e.currentTarget.textContent = nv ? '❄️ Сніг: увімк.' : '❄️ Сніг: вимк.'; } });
    greetEl = h('div', { class: 'wg-overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Святкове привітання' }, [
      h('div', { class: 'wg-card' }, [
        (() => { const d = h('div', { class: 'wg-top' }); d.innerHTML = SCENE(); return d; })(),
        h('div', { class: 'wg-flakes', 'aria-hidden': 'true' }, Array.from({ length: 18 }, (_, i) => h('i', { style: 'left:' + ((i * 53) % 100) + '%;animation-delay:' + ((i * 0.41) % 6).toFixed(2) + 's;animation-duration:' + (5 + (i % 5)) + 's;font-size:' + (10 + (i % 4) * 4) + 'px', text: i % 3 ? '❄' : '✦' }))),
        h('button', { type: 'button', class: 'wg-close', 'aria-label': 'Закрити', text: '✕', onclick: close }),
        h('div', { class: 'wg-body' }, [
          h('div', { class: 'wg-icons' }, ['xmas_tree', 'star', 'gift', 'bells', 'candle', 'didukh', 'ornament', 'snowflake'].map((id, i) => { const e = AI ? AI.el(id, 46) : h('span'); if (e) e.style.animationDelay = (i * 0.08) + 's'; return e; })),
          h('h2', { class: 'wg-title' }, [h('span', { text: 'Христос Народився!' }), h('em', { text: 'Славімо Його!' })]),
          h('p', { class: 'wg-sub', text: 'Веселих свят, щасливого Різдва Христового та Нового ' + NEXT_YEAR() + ' року!' }),
          h('div', { class: 'wg-letter' }, [h('strong', { text: addr }), wishP, h('span', { class: 'wg-sign', text: '— з любов’ю, команда StudyPlanner ✨' })]),
          countdown,
          h('div', { class: 'wg-actions' }, [
            h('button', { type: 'button', class: 'wg-btn', text: '🔄 Інше побажання', onclick: () => { wishIdx = (wishIdx + 1) % list.length; wishP.classList.remove('wg-pop'); void wishP.offsetWidth; wishP.textContent = list[wishIdx]; wishP.classList.add('wg-pop'); } }),
            h('button', { type: 'button', class: 'wg-btn', text: '🎵 Щедрик', onclick: playShchedryk }),
            h('button', { type: 'button', class: 'wg-btn', text: '🎆 Салют', onclick: () => fireworks(5000) }),
            snowBtn,
            h('button', { type: 'button', class: 'wg-btn', text: '⚙️', title: 'Налаштування свят', onclick: () => { close(); if (SP.Settings) SP.Settings.open('winter'); } })
          ]),
          h('div', { class: 'wg-foot' }, [
            h('label', { class: 'wg-chk' }, [dontShow, h('span', { text: 'Більше не показувати автоматично' })]),
            h('button', { type: 'button', class: 'wg-btn wg-primary', text: 'Дякую, і вас зі святами! 🎄', onclick: () => { close(); fireworks(2600); } })
          ])
        ])
      ])
    ]);
    greetEl.addEventListener('mousedown', (e) => { if (e.target === greetEl) close(); });
    doc.body.appendChild(greetEl);
    doc.addEventListener('keydown', onKey);
    global.requestAnimationFrame(() => greetEl && greetEl.classList.add('is-open'));
    if (pr && pr.get('winter.sound') !== false && force) jingle();
  }

  /** Віджет відліку для кабінетів */
  function countdownWidget(opts) {
    const h = SP.DOM.h; const AI = SP.AppIcons;
    const st = status();
    const o = opts || {};
    return h('div', { class: 'wg-widget' }, [
      h('div', { class: 'wg-widget-head' }, [AI ? AI.el('xmas_tree', 40) : null, h('div', {}, [h('strong', { text: o.title || 'Христос Народився! 🎄' }), h('span', { text: o.sub || st.countdown })])]),
      h('div', { class: 'wg-widget-list' }, st.list.slice(0, 4).map((x) => h('div', { class: 'wg-widget-item' + (x.days === 0 ? ' is-today' : '') }, [AI ? AI.el(x.ico, 28) : null, h('span', { text: x.name }), h('b', { text: x.days === 0 ? 'сьогодні' : x.days + ' ' + plural(x.days, 'день', 'дні', 'днів') })]))),
      h('div', { class: 'wg-widget-actions' }, (o.actions || []).concat([
        h('button', { type: 'button', class: 'btn btn-small', text: '🎄 Листівка', onclick: () => showGreeting(true) }),
        h('button', { type: 'button', class: 'btn btn-small', text: '🎆 Салют', onclick: () => fireworks(4200) })
      ]))
    ]);
  }

  function init() {
    if (!doc || !doc.body) return;
    buildHeaderButtons();
    sync();
    global.addEventListener('resize', () => { if (doc.getElementById('sp-garland')) { removeGarland(); buildGarland(); } });
    global.setTimeout(() => showGreeting(false), 2600);
  }
  SP.Winter = { init: init, sync: sync, toggle: toggleWinter, preview: preview, endPreview: endPreview, showGreeting: showGreeting, fireworks: fireworks, playShchedryk: playShchedryk, jingle: jingle, status: status, holidays: holidays, countdownWidget: countdownWidget, isRunning: () => Boolean(canvas) };
  if (doc) { if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else global.setTimeout(init, 0); }
})(window);
