/**
 * modules/pptxExport.js — [Export] Генерація справжнього файлу Microsoft PowerPoint (.pptx) без сторонніх бібліотек.
 * Пакування ZIP (метод STORE + CRC-32) та розмітка Office Open XML (PresentationML / DrawingML):
 * фони тем (колір / градієнт / фото, якщо доступне), текст із маркерами, жирним, курсивом і кольором, таблиці,
 * стовпчикові діаграми з фігур, текстові фігури, гіперпосилання, зображення, нотатки доповідача, переходи, приховані слайди.
 * Логічний слайд 960 px = 12 192 000 EMU, тобто 1 px = 12 700 EMU = 1 pt.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const EMU = 12700;

  /* ---------------- ZIP (STORE) ---------------- */
  const CRC_TABLE = (function () {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  const enc = new TextEncoder();
  function zip(files) {
    const parts = [];
    const central = [];
    let offset = 0;
    const now = new Date();
    const dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xFFFF;
    const dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;
    files.forEach((f) => {
      const name = enc.encode(f.name);
      const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
      const crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true); lh.setUint32(14, crc, true);
      lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
      ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true);
      ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true);
      ch.setUint16(30, 0, true); ch.setUint16(32, 0, true); ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, 0, true);
      ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + data.length;
    });
    const cdSize = central.reduce((n, p) => n + p.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
  }

  /* ---------------- Утиліти ---------------- */
  const x = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
  const XMLH = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const e = (px) => Math.max(0, Math.round(px * EMU));
  function hex6(c) {
    c = String(c || '').trim();
    let m = c.match(/^#([0-9a-f]{3})$/i);
    if (m) return m[1].split('').map((ch) => ch + ch).join('').toUpperCase();
    m = c.match(/^#([0-9a-f]{6})/i);
    if (m) return m[1].toUpperCase();
    m = c.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
    if (m) return [m[1], m[2], m[3]].map((v) => Math.max(0, Math.min(255, Number(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
    return null;
  }
  function cssColors(bg) {
    const out = [];
    const re = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi;
    let m;
    while ((m = re.exec(String(bg || '')))) {
      const am = /rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/i.exec(m[0]);
      if (am && Number(am[1]) < 0.5) continue; // напівпрозорі «сніжинки» не є кольором фону
      const hx = hex6(m[0]); if (hx) out.push(hx);
    }
    return out;
  }
  function luminance(hx) {
    const n = parseInt(hx || '000000', 16);
    return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  }

  /** HTML основного тексту → абзаци з рунами */
  function htmlToParas(html, text) {
    const paras = [];
    if (!html || !String(html).trim()) {
      String(text || '').split('\n').forEach((line) => {
        const m = line.match(/^\s*([•\-–*●▪])\s+(.*)$/);
        paras.push(m ? { bullet: '•', runs: [{ t: m[2] }] } : { bullet: null, runs: [{ t: line }] });
      });
      return paras;
    }
    const tpl = doc.createElement('template');
    tpl.innerHTML = html;
    let cur = null;
    const flush = () => { if (cur) { paras.push(cur); cur = null; } };
    const ensure = (bullet) => { if (!cur) cur = { bullet: bullet || null, runs: [] }; return cur; };
    const walk = (node, st, bullet) => {
      node.childNodes.forEach((n) => {
        if (n.nodeType === 3) {
          if (!n.nodeValue) return;
          ensure(bullet).runs.push(Object.assign({ t: n.nodeValue.replace(/\s+/g, ' ') }, st));
          return;
        }
        if (n.nodeType !== 1) return;
        const tag = n.tagName;
        const ns = Object.assign({}, st);
        if (tag === 'B' || tag === 'STRONG') ns.b = 1;
        if (tag === 'I' || tag === 'EM') ns.i = 1;
        if (tag === 'U') ns.u = 1;
        if (tag === 'S' || tag === 'STRIKE') ns.s = 1;
        if (n.style) {
          if (/bold|[6-9]00/.test(n.style.fontWeight)) ns.b = 1;
          if (n.style.fontStyle === 'italic') ns.i = 1;
          if (/underline/.test(n.style.textDecoration || n.style.textDecorationLine)) ns.u = 1;
          if (/line-through/.test(n.style.textDecoration || n.style.textDecorationLine)) ns.s = 1;
          const c = hex6(n.style.color); if (c) ns.color = c;
        }
        if (tag === 'FONT' && n.getAttribute('color')) { const c = hex6(n.getAttribute('color')); if (c) ns.color = c; }
        if (tag === 'BR') { ensure(bullet); flush(); return; }
        if (tag === 'UL' || tag === 'OL') {
          flush();
          n.childNodes.forEach((li) => {
            if (li.nodeType === 1 && li.tagName === 'LI') { flush(); walk(li, ns, tag === 'OL' ? 'num' : '•'); flush(); }
          });
          return;
        }
        if (tag === 'DIV' || tag === 'P' || tag === 'LI') { flush(); walk(n, ns, bullet); flush(); return; }
        walk(n, ns, bullet);
      });
    };
    walk(tpl.content, {}, null);
    flush();
    // Рядки, що починаються з «• », стають маркованими
    paras.forEach((p) => {
      if (!p.bullet && p.runs.length && /^\s*[•●▪]\s+/.test(p.runs[0].t)) { p.bullet = '•'; p.runs[0].t = p.runs[0].t.replace(/^\s*[•●▪]\s+/, ''); }
    });
    return paras.length ? paras : [{ bullet: null, runs: [{ t: '' }] }];
  }

  function runXml(r, base) {
    const sz = Math.round((base.sz || 18) * 100);
    const color = r.color || base.color || 'FFFFFF';
    const attrs = ' lang="uk-UA" sz="' + sz + '"' + ((r.b || base.b) ? ' b="1"' : '') + ((r.i || base.i) ? ' i="1"' : '') + (r.u ? ' u="sng"' : '') + (r.s ? ' strike="sngStrike"' : '') + ' dirty="0"';
    return '<a:r><a:rPr' + attrs + '><a:solidFill><a:srgbClr val="' + color + '"/></a:solidFill><a:latin typeface="' + x(base.font || 'Calibri') + '"/><a:cs typeface="' + x(base.font || 'Calibri') + '"/>' +
      (r.link ? '<a:hlinkClick r:id="' + r.link + '"/>' : '') + '</a:rPr><a:t>' + x(r.t) + '</a:t></a:r>';
  }
  function parasXml(paras, base) {
    return paras.map((p) => {
      const algn = base.algn ? ' algn="' + base.algn + '"' : '';
      let ppr;
      if (p.bullet === 'num') ppr = '<a:pPr marL="457200" indent="-457200"' + algn + '><a:buFont typeface="+mj-lt"/><a:buAutoNum type="arabicPeriod"/></a:pPr>';
      else if (p.bullet) ppr = '<a:pPr marL="342900" indent="-342900"' + algn + '><a:buFont typeface="Arial"/><a:buChar char="•"/></a:pPr>';
      else ppr = '<a:pPr' + algn + '><a:buNone/></a:pPr>';
      const runs = p.runs.filter((r) => r.t !== '').map((r) => runXml(r, base)).join('');
      return '<a:p>' + ppr + runs + '<a:endParaRPr lang="uk-UA" sz="' + Math.round((base.sz || 18) * 100) + '" dirty="0"/></a:p>';
    }).join('');
  }

  function grp() {
    return '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
  }

  /* ---------------- Тема Office (theme1/theme2) ---------------- */
  function themeXml(name, accent) {
    const acc = accent || '4472C4';
    return XMLH + '<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="' + x(name) + '"><a:themeElements>' +
      '<a:clrScheme name="StudyPlanner"><a:dk1><a:srgbClr val="000000"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="1F2937"/></a:dk2><a:lt2><a:srgbClr val="E7E6E6"/></a:lt2>' +
      '<a:accent1><a:srgbClr val="' + acc + '"/></a:accent1><a:accent2><a:srgbClr val="ED7D31"/></a:accent2><a:accent3><a:srgbClr val="A5A5A5"/></a:accent3><a:accent4><a:srgbClr val="FFC000"/></a:accent4>' +
      '<a:accent5><a:srgbClr val="5B9BD5"/></a:accent5><a:accent6><a:srgbClr val="70AD47"/></a:accent6><a:hlink><a:srgbClr val="0563C1"/></a:hlink><a:folHlink><a:srgbClr val="954F72"/></a:folHlink></a:clrScheme>' +
      '<a:fontScheme name="StudyPlanner"><a:majorFont><a:latin typeface="Calibri Light"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>' +
      '<a:fmtScheme name="Office"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>' +
      '<a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>' +
      '<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>' +
      '<a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>' +
      '</a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>';
  }
  const CLRMAP = '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>';

  /* ---------------- Отримання байтів зображення ---------------- */
  function dataUrlToBytes(u) {
    const m = String(u).match(/^data:([^;,]+)(;base64)?,(.*)$/);
    if (!m) return null;
    const mime = m[1].toLowerCase();
    let bytes;
    if (m[2]) {
      const bin = global.atob(m[3]);
      bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    } else bytes = enc.encode(decodeURIComponent(m[3]));
    return { mime: mime, bytes: bytes };
  }
  function fetchBytes(url) {
    if (/^data:/i.test(url)) return Promise.resolve(dataUrlToBytes(url));
    return global.fetch(url).then((r) => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const mime = (r.headers.get('content-type') || '').split(';')[0].toLowerCase();
      return r.arrayBuffer().then((b) => ({ mime: mime || (/\.png/i.test(url) ? 'image/png' : 'image/jpeg'), bytes: new Uint8Array(b) }));
    }).catch(() => null);
  }
  function imageSize(bytes, mime) {
    try {
      if (/png/.test(mime) && bytes.length > 24) return { w: (bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19], h: (bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23] };
      if (/gif/.test(mime) && bytes.length > 10) return { w: bytes[6] | (bytes[7] << 8), h: bytes[8] | (bytes[9] << 8) };
      if (/jpe?g/.test(mime)) {
        let i = 2;
        while (i < bytes.length) {
          if (bytes[i] !== 0xFF) { i++; continue; }
          const mk = bytes[i + 1];
          if (mk >= 0xC0 && mk <= 0xCF && mk !== 0xC4 && mk !== 0xC8 && mk !== 0xCC) return { h: (bytes[i + 5] << 8) | bytes[i + 6], w: (bytes[i + 7] << 8) | bytes[i + 8] };
          i += 2 + ((bytes[i + 2] << 8) | bytes[i + 3]);
        }
      }
    } catch (er) {}
    return null;
  }
  const EXT = { 'image/png': 'png', 'image/jpeg': 'jpeg', 'image/jpg': 'jpeg', 'image/gif': 'gif', 'image/bmp': 'bmp' };

  /* ---------------- Побудова пакета ---------------- */
  function build(deck, prefs) {
    prefs = prefs || {};
    const PS = SP.PresentationsStudio;
    const getTheme = PS && PS.getTheme ? PS.getTheme : () => ({ bg: '#1d4ed8', text: '#ffffff', accent: '#93c5fd', name: 'Тема' });
    const th = getTheme(deck.theme);
    const is43 = prefs.aspect === '4:3';
    const W = 960;
    const H = is43 ? 720 : 540;
    const slides = deck.slides || [];

    // Збір зображень (фото тем та зображення слайдів)
    const jobs = [];
    const photoUrl = (bg) => { const m = String(bg || '').match(/url\((["']?)([^"')]+)\1\)/); return m ? m[2] : null; };
    const bgKeys = {};
    slides.forEach((sl) => {
      const bg = sl.customBg || th.bg;
      const pu = photoUrl(bg);
      if (pu && !bgKeys[pu] && /^https?:/.test(global.location.protocol)) { bgKeys[pu] = true; jobs.push(fetchBytes(new URL(pu, global.location.href).href).then((r) => ({ key: pu, r: r }))); }
      if (sl.imageUrl && !bgKeys[sl.imageUrl] && (/^data:/i.test(sl.imageUrl) || /^https?:/.test(global.location.protocol))) { bgKeys[sl.imageUrl] = true; jobs.push(fetchBytes(sl.imageUrl).then((r) => ({ key: sl.imageUrl, r: r }))); }
    });

    return Promise.all(jobs).then((results) => {
      const media = {};
      let mediaN = 0;
      const files = [];
      results.forEach((it) => {
        if (it.r && EXT[it.r.mime]) {
          mediaN++;
          const name = 'image' + mediaN + '.' + EXT[it.r.mime];
          media[it.key] = { name: name, size: imageSize(it.r.bytes, it.r.mime) };
          files.push({ name: 'ppt/media/' + name, data: it.r.bytes });
        }
      });

      const textHex = hex6(th.text) || 'FFFFFF';
      const accentHex = hex6(th.accent) || 'FFC000';
      const slideXml = [];
      const slideRels = [];
      const notesXml = [];
      const usedExt = {};
      Object.keys(media).forEach((k) => { usedExt[media[k].name.split('.').pop()] = true; });

      slides.forEach((sl, idx) => {
        const rels = [['rId1', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout', '../slideLayouts/slideLayout1.xml']];
        let rid = 2;
        const addRel = (type, target, ext) => { const id = 'rId' + (rid++); rels.push([id, type, target, ext]); return id; };
        let spId = 2;
        const shapes = [];
        const lay = sl.layout || 'content';
        const scale = (Number(sl.fontSize) || 100) / 100;
        const font = sl.font || 'Inter';
        const algnMap = { left: 'l', center: 'ctr', right: 'r', justify: 'just' };
        const algn = algnMap[sl.align || 'left'] || 'l';

        // Фон
        const bgCss = sl.customBg || th.bg;
        const pu = photoUrl(bgCss);
        const cols = cssColors(bgCss);
        let bgXml;
        if (pu && media[pu]) {
          const r = addRel('http://schemas.openxmlformats.org/officeDocument/2006/relationships/image', '../media/' + media[pu].name);
          const ov = cols[0] || '000000';
          bgXml = '<p:bg><p:bgPr><a:blipFill dpi="0" rotWithShape="1"><a:blip r:embed="' + r + '"><a:alphaModFix amt="100000"/></a:blip><a:srcRect/><a:stretch><a:fillRect/></a:stretch></a:blipFill><a:effectLst/></p:bgPr></p:bg>';
          // Напівпрозоре затемнення поверх фото, як у темі
          shapes.push('<p:sp><p:nvSpPr><p:cNvPr id="' + (spId++) + '" name="Затемнення фону"/><p:cNvSpPr/><p:nvPr userDrawn="1"/></p:nvSpPr><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + e(W) + '" cy="' + e(H) + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>' +
            '<a:gradFill rotWithShape="1"><a:gsLst><a:gs pos="0"><a:srgbClr val="' + ov + '"><a:alpha val="74000"/></a:srgbClr></a:gs><a:gs pos="100000"><a:srgbClr val="' + (cols[1] || ov) + '"><a:alpha val="60000"/></a:srgbClr></a:gs></a:gsLst><a:lin ang="2700000" scaled="0"/></a:gradFill><a:ln><a:noFill/></a:ln></p:spPr></p:sp>');
        } else if (cols.length >= 2) {
          bgXml = '<p:bg><p:bgPr><a:gradFill rotWithShape="1"><a:gsLst>' + cols.slice(0, 3).map((c, i, arr) => '<a:gs pos="' + Math.round((i / Math.max(1, arr.length - 1)) * 100000) + '"><a:srgbClr val="' + c + '"/></a:gs>').join('') +
            '</a:gsLst><a:lin ang="2700000" scaled="0"/></a:gradFill><a:effectLst/></p:bgPr></p:bg>';
        } else {
          bgXml = '<p:bg><p:bgPr><a:solidFill><a:srgbClr val="' + (cols[0] || 'FFFFFF') + '"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>';
        }
        const txt = textHex;

        const textBox = (name, px, py, pw, ph, parasX, anchor) => {
          shapes.push('<p:sp><p:nvSpPr><p:cNvPr id="' + (spId++) + '" name="' + x(name) + '"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>' +
            '<p:spPr><a:xfrm><a:off x="' + e(px) + '" y="' + e(py) + '"/><a:ext cx="' + e(pw) + '" cy="' + e(ph) + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>' +
            '<p:txBody><a:bodyPr wrap="square" lIns="91440" tIns="45720" rIns="91440" bIns="45720" anchor="' + (anchor || 't') + '"><a:normAutofit/></a:bodyPr><a:lstStyle/>' + parasX + '</p:txBody></p:sp>');
        };
        const plain = (t, base) => parasXml(String(t || '').split('\n').map((l) => ({ bullet: null, runs: [{ t: l }] })), base);

        // Геометрія розмітки (у px логічного слайда)
        const L = 64; const CW = W - 128;
        const hasSub = Boolean((sl.subtitle || '').trim());
        const objCount = (sl.tableData ? 1 : 0) + (sl.chartData && sl.chartData.length ? 1 : 0) + (sl.extraBlocks || []).length + ((sl.links || []).length ? 1 : 0);
        const hasMedia = Boolean(sl.imageUrl || sl.videoUrl);
        let y = 48;
        const bodyBase = { sz: 22 * scale, color: txt, font: font, algn: algn };
        const mediaBox = (mx, my, mw, mh) => {
          if (sl.imageUrl && media[sl.imageUrl]) {
            const m = media[sl.imageUrl];
            let iw = mw; let ih = mh;
            if (m.size && m.size.w && m.size.h) { const k = Math.min(mw / m.size.w, mh / m.size.h); iw = m.size.w * k; ih = m.size.h * k; }
            const r = addRel('http://schemas.openxmlformats.org/officeDocument/2006/relationships/image', '../media/' + m.name);
            shapes.push('<p:pic><p:nvPicPr><p:cNvPr id="' + (spId++) + '" name="Зображення"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>' +
              '<p:blipFill><a:blip r:embed="' + r + '"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="' + e(mx + (mw - iw) / 2) + '" y="' + e(my + (mh - ih) / 2) + '"/><a:ext cx="' + e(iw) + '" cy="' + e(ih) + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>');
            my += mh + 6;
          } else if (sl.imageUrl) {
            textBox('Зображення', mx, my, mw, 40, plain('[Зображення: ' + sl.imageUrl.slice(0, 120) + ']', { sz: 12, color: txt, font: font }));
          }
          if (sl.videoUrl) {
            const isData = /^data:/i.test(sl.videoUrl);
            const runs = isData ? [{ t: '▶ Відео (вбудоване у StudyPlanner, у .pptx не переноситься)' }] : [{ t: '▶ Відео: ' + sl.videoUrl, link: addRel('http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink', sl.videoUrl, true) }];
            textBox('Відео', mx, Math.min(H - 80, my), mw, 40, parasXml([{ bullet: null, runs: runs }], { sz: 14, color: txt, font: font }));
          }
        };

        if (lay === 'title') {
          const ty = H * 0.28;
          textBox('Заголовок', L, ty, CW, 130, plain(sl.title, { sz: 52 * scale, b: 1, color: txt, font: font, algn: algn }), 'b');
          if (hasSub) textBox('Підзаголовок', L, ty + 136, CW, 50, plain(sl.subtitle, { sz: 24 * scale, b: 1, color: accentHex, font: font, algn: algn }));
          if ((sl.body || '').trim()) textBox('Текст', L, ty + (hasSub ? 196 : 146), CW, 90, parasXml(htmlToParas(sl.bodyHtml, sl.body), Object.assign({}, bodyBase, { sz: 20 * scale })));
          y = H - 120;
          if (hasMedia) mediaBox(L + CW / 2 - 150, Math.min(H - 200, ty + 290), 300, 140);
        } else if (lay === 'section') {
          textBox('Заголовок', L, H - 90 - 190, CW, 110, plain(sl.title, { sz: 50 * scale, b: 1, color: txt, font: font, algn: algn }), 'b');
          if (hasSub) textBox('Підзаголовок', L, H - 90 - 72, CW, 50, plain(sl.subtitle, { sz: 22 * scale, b: 1, color: accentHex, font: font, algn: algn }));
          y = H - 60;
        } else if (lay === 'quote') {
          if ((sl.title || '').trim()) textBox('Заголовок', L, H * 0.16, CW, 70, plain(sl.title, { sz: 36 * scale, b: 1, color: txt, font: font, algn: 'ctr' }));
          if (hasSub) textBox('Підзаголовок', L, H * 0.16 + 72, CW, 44, plain(sl.subtitle, { sz: 22 * scale, b: 1, color: accentHex, font: font, algn: 'ctr' }));
          const qh = objCount ? H * 0.28 : H * 0.4;
          textBox('Цитата', L + 40, H * 0.16 + (hasSub ? 130 : 90), CW - 80, qh, parasXml(htmlToParas(sl.bodyHtml, sl.body), { sz: 30 * scale, i: 1, color: txt, font: font, algn: 'ctr' }), 'ctr');
          y = H * 0.16 + (hasSub ? 130 : 90) + qh + 10;
        } else if (lay !== 'blank') {
          textBox('Заголовок', L, 40, CW, 66, plain(sl.title, { sz: 40 * scale, b: 1, color: txt, font: font, algn: algn }), 'b');
          y = 110;
          if (hasSub) { textBox('Підзаголовок', L, y, CW, 40, plain(sl.subtitle, { sz: 22 * scale, b: 1, color: accentHex, font: font, algn: algn })); y += 50; }
          const avail = H - 56 - y;
          const bodyEmpty = !String(sl.body || '').trim() && !(lay === 'two-col' && String(sl.col2 || '').trim()) && !(lay === 'image' || hasMedia);
          const bodyH = bodyEmpty && objCount ? 0 : (objCount ? Math.max(110, avail * 0.46) : avail);
          const colW = (CW - 34) / 2;
          if (lay === 'two-col') {
            textBox('Текст 1', L, y, colW, bodyH, parasXml(htmlToParas(sl.bodyHtml, sl.body), Object.assign({}, bodyBase, { sz: 20 * scale })));
            textBox('Текст 2', L + colW + 34, y, colW, bodyH, parasXml(htmlToParas(sl.col2Html, sl.col2), Object.assign({}, bodyBase, { sz: 20 * scale })));
            y += bodyH + 8;
            if (hasMedia) { mediaBox(L, y, CW, Math.max(60, H - 56 - y)); y = H - 56; }
          } else if (lay === 'image' || hasMedia) {
            const imgFirst = lay === 'image';
            mediaBox(imgFirst ? L : L + colW + 34, y, colW, bodyH);
            textBox('Текст', imgFirst ? L + colW + 34 : L, y, colW, bodyH, parasXml(htmlToParas(sl.bodyHtml, sl.body), Object.assign({}, bodyBase, { sz: 20 * scale })));
            y += bodyH + 8;
          } else if (bodyH > 0) {
            textBox('Текст', L, y, CW, bodyH, parasXml(htmlToParas(sl.bodyHtml, sl.body), bodyBase));
            y += bodyH + 8;
          }
        }

        // Об'єкти: таблиця, діаграма, фігури, посилання
        const room = Math.max(40, H - 46 - y);
        const share = objCount ? room / objCount : 0;
        if (sl.tableData && Array.isArray(sl.tableData.headers) && sl.tableData.headers.length) {
          const nC = sl.tableData.headers.length;
          const rows = [sl.tableData.headers].concat(sl.tableData.rows || []);
          const rowH = Math.max(22, Math.min(34, share / rows.length));
          const colWpx = CW / nC;
          const ln = (tag) => '<a:' + tag + ' w="9525"><a:solidFill><a:srgbClr val="' + (luminance(cols[0]) > 0.6 ? '7F7F7F' : 'BFBFBF') + '"/></a:solidFill></a:' + tag + '>';
          const cellXml = (t, head) => '<a:tc><a:txBody><a:bodyPr/><a:lstStyle/>' + parasXml([{ bullet: null, runs: [{ t: t || '' }] }], { sz: Math.max(10, Math.min(17, rowH * 0.5)) * scale, b: head ? 1 : 0, color: txt, font: font }) + '</a:txBody>' +
            '<a:tcPr marL="91440" marR="91440" marT="22860" marB="22860" anchor="ctr">' + ln('lnL') + ln('lnR') + ln('lnT') + ln('lnB') +
            (head ? '<a:solidFill><a:srgbClr val="7F7F7F"><a:alpha val="35000"/></a:srgbClr></a:solidFill>' : '<a:noFill/>') + '</a:tcPr></a:tc>';
          shapes.push('<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="' + (spId++) + '" name="Таблиця"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>' +
            '<p:xfrm><a:off x="' + e(L) + '" y="' + e(y) + '"/><a:ext cx="' + e(CW) + '" cy="' + e(rowH * rows.length) + '"/></p:xfrm>' +
            '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="1" bandRow="1"/><a:tblGrid>' +
            Array.from({ length: nC }, () => '<a:gridCol w="' + e(colWpx) + '"/>').join('') + '</a:tblGrid>' +
            rows.map((row, ri) => '<a:tr h="' + e(rowH) + '">' + Array.from({ length: nC }, (_, ci) => cellXml(row[ci], ri === 0)).join('') + '</a:tr>').join('') +
            '</a:tbl></a:graphicData></a:graphic></p:graphicFrame>');
          y += rowH * rows.length + 12;
        }
        if (Array.isArray(sl.chartData) && sl.chartData.length) {
          const chH = Math.max(90, Math.min(190, share - 30));
          const n = sl.chartData.length;
          const gap = 18;
          const bw = Math.min(90, (CW - gap * (n - 1)) / n);
          const totalW = bw * n + gap * (n - 1);
          const x0 = L + (CW - totalW) / 2;
          const maxV = Math.max(1, ...sl.chartData.map((d) => Number(d.value) || 0));
          const base = y + chH;
          sl.chartData.forEach((d, i) => {
            const bh = Math.max(3, ((Number(d.value) || 0) / maxV) * (chH - 26));
            const bx = x0 + i * (bw + gap);
            shapes.push('<p:sp><p:nvSpPr><p:cNvPr id="' + (spId++) + '" name="Стовпець ' + (i + 1) + '"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="' + e(bx) + '" y="' + e(base - bh) + '"/><a:ext cx="' + e(bw) + '" cy="' + e(bh) + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="' + accentHex + '"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr></p:sp>');
            textBox('Значення ' + (i + 1), bx - 10, base - bh - 26, bw + 20, 24, plain(String(d.value), { sz: 14, b: 1, color: txt, font: font, algn: 'ctr' }), 'b');
            textBox('Підпис ' + (i + 1), bx - 14, base + 2, bw + 28, 24, plain(d.label, { sz: 13, color: txt, font: font, algn: 'ctr' }));
          });
          shapes.push('<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="' + (spId++) + '" name="Вісь"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr><p:spPr><a:xfrm><a:off x="' + e(L) + '" y="' + e(base) + '"/><a:ext cx="' + e(CW) + '" cy="0"/></a:xfrm><a:prstGeom prst="line"><a:avLst/></a:prstGeom><a:ln w="19050"><a:solidFill><a:srgbClr val="' + txt + '"><a:alpha val="60000"/></a:srgbClr></a:solidFill></a:ln></p:spPr></p:cxnSp>');
          y += chH + 34;
        }
        (sl.extraBlocks || []).forEach((blk, i) => {
          const bh = Math.max(44, Math.min(80, share));
          shapes.push('<p:sp><p:nvSpPr><p:cNvPr id="' + (spId++) + '" name="Фігура ' + (i + 1) + '"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="' + e(L) + '" y="' + e(y) + '"/><a:ext cx="' + e(CW) + '" cy="' + e(bh) + '"/></a:xfrm><a:prstGeom prst="roundRect"><a:avLst/></a:prstGeom>' +
            '<a:solidFill><a:srgbClr val="FFFFFF"><a:alpha val="16000"/></a:srgbClr></a:solidFill><a:ln w="25400"><a:solidFill><a:srgbClr val="FFFFFF"><a:alpha val="40000"/></a:srgbClr></a:solidFill></a:ln></p:spPr>' +
            '<p:txBody><a:bodyPr wrap="square" lIns="182880" rIns="182880" anchor="ctr"><a:normAutofit/></a:bodyPr><a:lstStyle/>' + plain(blk, { sz: 19 * scale, color: txt, font: font }) + '</p:txBody></p:sp>');
          y += bh + 10;
        });
        if ((sl.links || []).length) {
          const runs = [];
          sl.links.forEach((lk, i) => {
            if (i) runs.push({ t: '     ' });
            runs.push({ t: '🔗 ' + lk.label, link: addRel('http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink', lk.url, true), u: 1 });
          });
          textBox('Посилання', L, Math.min(y, H - 80), CW, 36, parasXml([{ bullet: null, runs: runs }], { sz: 15, b: 1, color: txt, font: font }));
        }
        // Нижній колонтитул
        textBox('Колонтитул', L, H - 34, CW / 2, 24, plain(deck.author || '', { sz: 11, color: txt, font: font }));
        textBox('Номер слайда', L + CW / 2, H - 34, CW / 2, 24, plain((idx + 1) + ' / ' + slides.length, { sz: 11, color: txt, font: font, algn: 'r' }));

        // Перехід
        const tmap = { fade: '<p:fade/>', slide: '<p:push dir="u"/>', zoom: '<p:zoom/>', wipe: '<p:wipe dir="r"/>', flip: '<p:split orient="vert" dir="out"/>' };
        const dur = parseFloat(prefs.transitionDur || '0.4');
        const spd = dur <= 0.3 ? 'fast' : dur <= 0.6 ? 'med' : 'slow';
        const adv = Number(prefs.autoPlaySec) > 0 ? ' advTm="' + (Number(prefs.autoPlaySec) * 1000) + '"' : '';
        const transXml = (tmap[prefs.transition] || adv) ? '<p:transition spd="' + spd + '"' + adv + '>' + (tmap[prefs.transition] || '') + '</p:transition>' : '';

        // Нотатки доповідача
        const nIdx = idx + 1;
        addRel('http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide', '../notesSlides/notesSlide' + nIdx + '.xml');
        notesXml.push({
          xml: XMLH + '<p:notes ' + NS + '><p:cSld><p:spTree>' + grp() +
            '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Нотатки"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr/>' +
            '<p:txBody><a:bodyPr/><a:lstStyle/>' + parasXml(String(sl.notes || '').split('\n').map((l) => ({ bullet: null, runs: [{ t: l }] })), { sz: 12, color: '000000', font: 'Calibri' }) + '</p:txBody></p:sp>' +
            '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>',
          rels: [['rId1', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesMaster', '../notesMasters/notesMaster1.xml'], ['rId2', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide', '../slides/slide' + nIdx + '.xml']]
        });

        slideXml.push(XMLH + '<p:sld ' + NS + (sl.hidden ? ' show="0"' : '') + '><p:cSld>' + bgXml + '<p:spTree>' + grp() + shapes.join('') + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>' + transXml + '</p:sld>');
        slideRels.push(rels);
      });

      const relsXml = (rels) => XMLH + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        rels.map((r) => '<Relationship Id="' + r[0] + '" Type="' + r[1] + '" Target="' + x(r[2]) + '"' + (r[3] ? ' TargetMode="External"' : '') + '/>').join('') + '</Relationships>';

      const n = slideXml.length;
      const ct = XMLH + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
        (usedExt.png ? '<Default Extension="png" ContentType="image/png"/>' : '') + (usedExt.jpeg ? '<Default Extension="jpeg" ContentType="image/jpeg"/>' : '') +
        (usedExt.gif ? '<Default Extension="gif" ContentType="image/gif"/>' : '') + (usedExt.bmp ? '<Default Extension="bmp" ContentType="image/bmp"/>' : '') +
        '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>' +
        '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>' +
        '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>' +
        '<Override PartName="/ppt/notesMasters/notesMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.notesMaster+xml"/>' +
        '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>' +
        '<Override PartName="/ppt/theme/theme2.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>' +
        '<Override PartName="/ppt/presProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presProps+xml"/>' +
        '<Override PartName="/ppt/viewProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml"/>' +
        '<Override PartName="/ppt/tableStyles.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml"/>' +
        '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
        '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>' +
        Array.from({ length: n }, (_, i) => '<Override PartName="/ppt/slides/slide' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>' +
          '<Override PartName="/ppt/notesSlides/notesSlide' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml"/>').join('') +
        '</Types>';

      const presRels = [['rId1', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster', 'slideMasters/slideMaster1.xml']];
      for (let i = 0; i < n; i++) presRels.push(['rId' + (i + 2), 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide', 'slides/slide' + (i + 1) + '.xml']);
      const base = n + 2;
      presRels.push(['rId' + base, 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesMaster', 'notesMasters/notesMaster1.xml']);
      presRels.push(['rId' + (base + 1), 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme', 'theme/theme1.xml']);
      presRels.push(['rId' + (base + 2), 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/presProps', 'presProps.xml']);
      presRels.push(['rId' + (base + 3), 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/viewProps', 'viewProps.xml']);
      presRels.push(['rId' + (base + 4), 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/tableStyles', 'tableStyles.xml']);

      const cx = e(W); const cy = e(H);
      const presentation = XMLH + '<p:presentation ' + NS + ' saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>' +
        '<p:notesMasterIdLst><p:notesMasterId r:id="rId' + base + '"/></p:notesMasterIdLst><p:sldIdLst>' +
        Array.from({ length: n }, (_, i) => '<p:sldId id="' + (256 + i) + '" r:id="rId' + (i + 2) + '"/>').join('') +
        '</p:sldIdLst><p:sldSz cx="' + cx + '" cy="' + cy + '"' + (is43 ? '' : '') + '/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>';

      const master = XMLH + '<p:sldMaster ' + NS + '><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>' + grp() + '</p:spTree></p:cSld>' + CLRMAP +
        '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>';
      const layout = XMLH + '<p:sldLayout ' + NS + ' type="blank" preserve="1"><p:cSld name="Пустий"><p:spTree>' + grp() + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>';
      const notesMaster = XMLH + '<p:notesMaster ' + NS + '><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>' + grp() +
        '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Зображення слайда"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg" idx="2"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="685800" y="1143000"/><a:ext cx="5486400" cy="3086100"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln w="12700"><a:solidFill><a:prstClr val="black"/></a:solidFill></a:ln></p:spPr></p:sp>' +
        '<p:sp><p:nvSpPr><p:cNvPr id="3" name="Нотатки"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" sz="quarter" idx="1"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="685800" y="4400550"/><a:ext cx="5486400" cy="3600450"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>' +
        '<p:txBody><a:bodyPr vert="horz" lIns="91440" tIns="45720" rIns="91440" bIns="45720" rtlCol="0"/><a:lstStyle/><a:p><a:endParaRPr lang="uk-UA"/></a:p></p:txBody></p:sp>' +
        '</p:spTree></p:cSld>' + CLRMAP + '</p:notesMaster>';
      const nowIso = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
      const core = XMLH + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
        '<dc:title>' + x(deck.title) + '</dc:title><dc:creator>' + x(deck.author || 'StudyPlanner') + '</dc:creator><cp:lastModifiedBy>StudyPlanner</cp:lastModifiedBy>' +
        '<dcterms:created xsi:type="dcterms:W3CDTF">' + nowIso + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + nowIso + '</dcterms:modified></cp:coreProperties>';
      const app = XMLH + '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>StudyPlanner PowerPoint</Application><Slides>' + n + '</Slides><Notes>' + slides.filter((s) => (s.notes || '').trim()).length + '</Notes><PresentationFormat>' + (is43 ? 'Екран (4:3)' : 'Широкоформатний') + '</PresentationFormat><AppVersion>16.0000</AppVersion></Properties>';

      files.push(
        { name: '[Content_Types].xml', data: ct },
        { name: '_rels/.rels', data: relsXml([['rId1', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument', 'ppt/presentation.xml'], ['rId2', 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', 'docProps/core.xml'], ['rId3', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties', 'docProps/app.xml']]) },
        { name: 'docProps/core.xml', data: core },
        { name: 'docProps/app.xml', data: app },
        { name: 'ppt/presentation.xml', data: presentation },
        { name: 'ppt/_rels/presentation.xml.rels', data: relsXml(presRels) },
        { name: 'ppt/presProps.xml', data: XMLH + '<p:presentationPr ' + NS + '/>' },
        { name: 'ppt/viewProps.xml', data: XMLH + '<p:viewPr ' + NS + '><p:normalViewPr><p:restoredLeft sz="15620"/><p:restoredTop sz="94660"/></p:normalViewPr><p:gridSpacing cx="76200" cy="76200"/></p:viewPr>' },
        { name: 'ppt/tableStyles.xml', data: XMLH + '<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>' },
        { name: 'ppt/slideMasters/slideMaster1.xml', data: master },
        { name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', data: relsXml([['rId1', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout', '../slideLayouts/slideLayout1.xml'], ['rId2', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme', '../theme/theme1.xml']]) },
        { name: 'ppt/slideLayouts/slideLayout1.xml', data: layout },
        { name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', data: relsXml([['rId1', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster', '../slideMasters/slideMaster1.xml']]) },
        { name: 'ppt/notesMasters/notesMaster1.xml', data: notesMaster },
        { name: 'ppt/notesMasters/_rels/notesMaster1.xml.rels', data: relsXml([['rId1', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme', '../theme/theme2.xml']]) },
        { name: 'ppt/theme/theme1.xml', data: themeXml('StudyPlanner', accentHex) },
        { name: 'ppt/theme/theme2.xml', data: themeXml('StudyPlanner Notes', '4472C4') }
      );
      slideXml.forEach((sx, i) => {
        files.push({ name: 'ppt/slides/slide' + (i + 1) + '.xml', data: sx });
        files.push({ name: 'ppt/slides/_rels/slide' + (i + 1) + '.xml.rels', data: relsXml(slideRels[i]) });
        files.push({ name: 'ppt/notesSlides/notesSlide' + (i + 1) + '.xml', data: notesXml[i].xml });
        files.push({ name: 'ppt/notesSlides/_rels/notesSlide' + (i + 1) + '.xml.rels', data: relsXml(notesXml[i].rels) });
      });
      // [Content_Types].xml має йти першим у ZIP
      files.sort((a, b) => (a.name === '[Content_Types].xml' ? -1 : b.name === '[Content_Types].xml' ? 1 : 0));
      return zip(files);
    });
  }

  function download(deck, prefs) {
    return build(deck, prefs).then((blob) => {
      const a = doc.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = (String(deck.title || 'presentation').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 80) || 'presentation') + '.pptx';
      doc.body.appendChild(a);
      a.click();
      global.setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      return blob;
    });
  }

  SP.PptxExport = { build: build, download: download, zip: zip, htmlToParas: htmlToParas };
})(window);
