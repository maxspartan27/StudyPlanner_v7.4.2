/**
 * modules/docxExport.js — [Office Interop] Справжній формат Microsoft Word (.docx, Office Open XML) для StudyPlanner Word.
 *  • build(doc) → Uint8Array .docx: заголовки (Heading 1–3), абзаци з вирівнюванням і відступом першого рядка,
 *    жирний / курсив / підкреслений / закреслений / колір / виділення / розмір і шрифт, списки (марковані й нумеровані),
 *    таблиці з межами й заливкою, посилання, зображення (data:URL PNG / JPEG / GIF), розриви рядків і сторінок, поля сторінки A4.
 *  • parse(bytes) → Promise<{ title, html }>: відкриття .docx (розпакування через DecompressionStream) з тими самими елементами.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const enc = new TextEncoder();
  const X = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const CM = 567; // twips у 1 см

  /* ---------- кольори ---------- */
  function hex(c) {
    if (!c) return null;
    c = String(c).trim();
    let m = c.match(/^#([0-9a-f]{3})$/i); if (m) return m[1].split('').map((x) => x + x).join('').toUpperCase();
    m = c.match(/^#([0-9a-f]{6})/i); if (m) return m[1].toUpperCase();
    m = c.match(/rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?/i);
    if (m) { if (m[4] !== undefined && Number(m[4]) < 0.15) return null; return [m[1], m[2], m[3]].map((x) => Number(x).toString(16).padStart(2, '0')).join('').toUpperCase(); }
    const named = { black: '000000', white: 'FFFFFF', red: 'FF0000', blue: '0000FF', green: '008000', yellow: 'FFFF00', gray: '808080', grey: '808080' };
    return named[c.toLowerCase()] || null;
  }
  /* Найближчий колір виділення Word за відтінком (світлі маркери → yellow / green / cyan / magenta) */
  function nearestHl(hx) {
    const r = parseInt(hx.slice(0, 2), 16) / 255; const g = parseInt(hx.slice(2, 4), 16) / 255; const b = parseInt(hx.slice(4, 6), 16) / 255;
    const mx = Math.max(r, g, b); const mn = Math.min(r, g, b); const d = mx - mn;
    if (d < 0.08) return mx > 0.6 ? 'lightGray' : 'darkGray';
    let hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hue = (hue * 60 + 360) % 360;
    if (hue < 20 || hue >= 330) return mx > 0.85 && mn > 0.55 ? 'magenta' : 'red';
    if (hue < 75) return 'yellow';
    if (hue < 165) return 'green';
    if (hue < 200) return 'cyan';
    if (hue < 260) return mn > 0.6 ? 'cyan' : 'blue';
    return 'magenta';
  }
  function ptSize(fs, basePt) {
    if (!fs) return null;
    const m = String(fs).match(/([\d.]+)\s*(pt|px|em|rem|%)?/); if (!m) return null;
    const v = Number(m[1]); const u = m[2] || 'px';
    const pt = u === 'pt' ? v : u === 'px' ? v * 0.75 : u === '%' ? basePt * v / 100 : basePt * v;
    return Math.max(2, Math.round(pt * 2)); // half-points
  }
  const FONT_SIZE_TAG = { 1: 8, 2: 10, 3: 12, 4: 14, 5: 18, 6: 24, 7: 36 };

  /* ==========================================================================
     HTML → WordprocessingML
     ========================================================================== */
  function build(d) {
    const st = Object.assign({ font: 'Times New Roman', fontSizePt: 14, lineHeight: 1.5, marginTop: 20, marginRight: 15, marginBottom: 20, marginLeft: 25 }, d.settings || {});
    const basePt = Number(st.fontSizePt) || 14;
    const rels = []; const media = [];
    let relN = 10; let imgN = 0; let drawN = 1;
    const addRel = (type, target, external) => { const id = 'rId' + (relN++); rels.push('<Relationship Id="' + id + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/' + type + '" Target="' + X(target) + '"' + (external ? ' TargetMode="External"' : '') + '/>'); return id; };
    const host = doc.createElement('div');
    host.innerHTML = d.html || '';

    function runProps(fmt) {
      let p = '';
      if (fmt.font) p += '<w:rFonts w:ascii="' + X(fmt.font) + '" w:hAnsi="' + X(fmt.font) + '" w:cs="' + X(fmt.font) + '"/>';
      if (fmt.b) p += '<w:b/><w:bCs/>';
      if (fmt.i) p += '<w:i/><w:iCs/>';
      if (fmt.strike) p += '<w:strike/>';
      if (fmt.color) p += '<w:color w:val="' + fmt.color + '"/>';
      if (fmt.sz) p += '<w:sz w:val="' + fmt.sz + '"/><w:szCs w:val="' + fmt.sz + '"/>';
      if (fmt.hl) p += '<w:highlight w:val="' + fmt.hl + '"/>';
      if (fmt.u) p += '<w:u w:val="single"/>';
      if (fmt.sup) p += '<w:vertAlign w:val="superscript"/>'; else if (fmt.sub) p += '<w:vertAlign w:val="subscript"/>';
      if (fmt.link) p = '<w:rStyle w:val="Hyperlink"/>' + p;
      return p ? '<w:rPr>' + p + '</w:rPr>' : '';
    }
    function textRun(text, fmt) {
      if (!text) return '';
      const parts = text.split('\n');
      return parts.map((t, i) => (i ? '<w:r>' + runProps(fmt) + '<w:br/></w:r>' : '') + (t ? '<w:r>' + runProps(fmt) + '<w:t xml:space="preserve">' + X(t) + '</w:t></w:r>' : '')).join('');
    }
    function styleFmt(el, fmt) {
      const f = Object.assign({}, fmt);
      const tag = el.tagName;
      if (tag === 'B' || tag === 'STRONG') f.b = true;
      if (tag === 'I' || tag === 'EM') f.i = true;
      if (tag === 'U' || tag === 'INS') f.u = true;
      if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL') f.strike = true;
      if (tag === 'SUP') f.sup = true;
      if (tag === 'SUB') f.sub = true;
      if (tag === 'MARK') f.hl = 'yellow';
      if (tag === 'CODE' || tag === 'KBD') f.font = 'Consolas';
      if (tag === 'FONT') {
        if (el.getAttribute('color')) f.color = hex(el.getAttribute('color')) || f.color;
        if (el.getAttribute('face')) f.font = el.getAttribute('face').split(',')[0].replace(/['"]/g, '').trim();
        if (el.getAttribute('size')) f.sz = (FONT_SIZE_TAG[el.getAttribute('size')] || basePt) * 2;
      }
      const s = el.style;
      if (s) {
        if (s.fontWeight && (s.fontWeight === 'bold' || Number(s.fontWeight) >= 600)) f.b = true;
        if (s.fontStyle === 'italic') f.i = true;
        if (/underline/.test(s.textDecoration || s.textDecorationLine || '')) f.u = true;
        if (/line-through/.test(s.textDecoration || s.textDecorationLine || '')) f.strike = true;
        if (s.color) f.color = hex(s.color) || f.color;
        if (s.backgroundColor && /^(SPAN|MARK|FONT|B|STRONG|I|EM|U|A|CODE|SUB|SUP|S)$/.test(tag)) { const bg = hex(s.backgroundColor); if (bg && bg !== 'FFFFFF') f.hl = nearestHl(bg); }
        if (s.fontSize) f.sz = ptSize(s.fontSize, basePt) || f.sz;
        if (s.fontFamily) f.font = s.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
      }
      return f;
    }
    function imageRun(img) {
      const src = img.getAttribute('src') || '';
      const m = src.match(/^data:image\/(png|jpe?g|gif);base64,(.+)$/i);
      if (!m) return '';
      const ext = m[1].toLowerCase().replace('jpeg', 'jpg');
      const bin = global.atob(m[2]); const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      imgN++; const name = 'image' + imgN + '.' + ext;
      media.push({ name: 'word/media/' + name, data: bytes });
      const rid = addRel('image', 'media/' + name);
      let w = Number(img.getAttribute('width')) || parseFloat(img.style.width) || img.naturalWidth || 400;
      let hh = Number(img.getAttribute('height')) || parseFloat(img.style.height) || (img.naturalWidth ? img.naturalHeight * w / img.naturalWidth : 0) || w * 0.75;
      const maxW = 600; if (w > maxW) { hh = hh * maxW / w; w = maxW; }
      const cx = Math.round(w * 9525); const cy = Math.round(hh * 9525); const id = drawN++;
      return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + id + '" name="Рисунок ' + id + '"/>' +
        '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
        '<pic:nvPicPr><pic:cNvPr id="' + id + '" name="' + name + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
        '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
    }
    function inline(node, fmt) {
      let out = '';
      node.childNodes.forEach((n) => {
        if (n.nodeType === 3) { out += textRun(n.nodeValue.replace(/\s+/g, ' '), fmt); return; }
        if (n.nodeType !== 1) return;
        const tag = n.tagName;
        if (tag === 'BR') { out += '<w:r><w:br/></w:r>'; return; }
        if (tag === 'IMG') { out += imageRun(n); return; }
        if (tag === 'A' && n.getAttribute('href') && /^(https?:|mailto:)/i.test(n.getAttribute('href'))) {
          const rid = addRel('hyperlink', n.getAttribute('href'), true);
          out += '<w:hyperlink r:id="' + rid + '">' + inline(n, Object.assign(styleFmt(n, fmt), { link: true, color: '0563C1', u: true })) + '</w:hyperlink>';
          return;
        }
        if (/^(P|DIV|H[1-6]|UL|OL|TABLE|BLOCKQUOTE|LI)$/.test(tag)) { out += textRun(' ', fmt); out += inline(n, styleFmt(n, fmt)); return; }
        out += inline(n, styleFmt(n, fmt));
      });
      return out;
    }
    function paraProps(el, opts) {
      const o = opts || {};
      let p = '';
      if (o.style) p += '<w:pStyle w:val="' + o.style + '"/>';
      if (o.num) p += '<w:numPr><w:ilvl w:val="' + (o.lvl || 0) + '"/><w:numId w:val="' + o.num + '"/></w:numPr>';
      const s = el && el.style;
      if (s && s.pageBreakBefore === 'always') p += '<w:pageBreakBefore/>';
      if (o.shade) p += '<w:shd w:val="clear" w:color="auto" w:fill="' + o.shade + '"/>';
      const ind = [];
      if (s && s.textIndent) { const v = parseFloat(s.textIndent); if (v) ind.push('w:firstLine="' + Math.round(/cm/.test(s.textIndent) ? v * CM : v * 15) + '"'); }
      if (s && s.marginLeft && !o.num) { const v = parseFloat(s.marginLeft); if (v > 0) ind.push('w:left="' + Math.round(/cm/.test(s.marginLeft) ? v * CM : v * 15) + '"'); }
      if (o.quote) ind.push('w:left="' + (CM) + '"');
      if (ind.length) p += '<w:ind ' + ind.join(' ') + '/>';
      const al = (s && s.textAlign) || (el && el.getAttribute && el.getAttribute('align')) || '';
      const map = { center: 'center', right: 'right', justify: 'both', left: 'left' };
      if (map[al]) p += '<w:jc w:val="' + map[al] + '"/>';
      return p ? '<w:pPr>' + p + '</w:pPr>' : '';
    }
    function para(el, fmt, opts) {
      const body = inline(el, fmt);
      return '<w:p>' + paraProps(el, opts) + body + '</w:p>';
    }
    function table(tb, fmt) {
      const rows = Array.from(tb.rows);
      const cols = rows.reduce((m, r) => Math.max(m, Array.from(r.cells).reduce((a, c) => a + (c.colSpan || 1), 0)), 1);
      const totalW = Math.round(((st.landscape || Number(st.pageWidthMm) >= 260 ? 29.7 : 21) - (Number(st.marginLeft) + Number(st.marginRight)) / 10) * CM);
      // автоширина: пропорційно найдовшому слову / тексту в стовпці (з межами), щоб ПІБ і назви не тіснились
      const weights = new Array(cols).fill(3);
      rows.forEach((r) => { let ci = 0; Array.from(r.cells).forEach((c) => { const span = c.colSpan || 1; if (span === 1 && ci < cols) { const t = (c.textContent || '').trim(); const longest = t.split(/\s+/).reduce((m, w) => Math.max(m, w.length), 0); weights[ci] = Math.max(weights[ci], Math.min(28, Math.max(longest + 2, Math.sqrt(t.length) * 3.2))); } ci += span; }); });
      const wSum = weights.reduce((a, b) => a + b, 0);
      const colWs = weights.map((w) => Math.max(500, Math.floor(totalW * w / wSum)));
      const colW = Math.floor(totalW / cols);
      let x = '<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="' + totalW + '" w:type="dxa"/><w:tblBorders>' +
        ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((b) => '<w:' + b + ' w:val="single" w:sz="4" w:space="0" w:color="000000"/>').join('') + '</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>';
      for (let i = 0; i < cols; i++) x += '<w:gridCol w:w="' + colWs[i] + '"/>';
      x += '</w:tblGrid>';
      rows.forEach((r) => {
        x += '<w:tr>';
        let gi = 0;
        Array.from(r.cells).forEach((c) => {
          const span = c.colSpan || 1;
          const cw = colWs.slice(gi, gi + span).reduce((a, b) => a + b, 0) || colW * span; gi += span;
          const bg = hex(c.style.backgroundColor) || (c.tagName === 'TH' ? 'E7E6E6' : null);
          x += '<w:tc><w:tcPr><w:tcW w:w="' + cw + '" w:type="dxa"/>' + (span > 1 ? '<w:gridSpan w:val="' + span + '"/>' : '') + (bg && bg !== 'FFFFFF' ? '<w:shd w:val="clear" w:color="auto" w:fill="' + bg + '"/>' : '') + '</w:tcPr>';
          const cf = c.tagName === 'TH' ? Object.assign({}, fmt, { b: true }) : fmt;
          const blocks = Array.from(c.children).filter((k) => /^(P|DIV|H[1-6]|UL|OL)$/.test(k.tagName));
          if (blocks.length) blocks.forEach((b) => { x += para(b, styleFmt(b, cf), {}); });
          else x += '<w:p>' + paraProps(c, {}) + inline(c, styleFmt(c, cf)) + '</w:p>';
          x += '</w:tc>';
        });
        x += '</w:tr>';
      });
      return x + '</w:tbl><w:p/>';
    }
    function list(el, fmt, lvl) {
      const num = el.tagName === 'OL' ? 2 : 1;
      let x = '';
      Array.from(el.children).forEach((li) => {
        if (li.tagName !== 'LI') return;
        const clone = li.cloneNode(true);
        const sub = Array.from(clone.children).filter((k) => k.tagName === 'UL' || k.tagName === 'OL');
        sub.forEach((k) => k.remove());
        x += '<w:p>' + paraProps(li, { style: 'ListParagraph', num: num, lvl: lvl }) + inline(clone, styleFmt(li, fmt)) + '</w:p>';
        Array.from(li.children).filter((k) => k.tagName === 'UL' || k.tagName === 'OL').forEach((k) => { x += list(k, fmt, Math.min(lvl + 1, 2)); });
      });
      return x;
    }
    function blocks(container, fmt) {
      let x = ''; let inlineBuf = null;
      const flush = () => { if (inlineBuf && inlineBuf.textContent.trim()) x += para(inlineBuf, fmt, {}); inlineBuf = null; };
      container.childNodes.forEach((n) => {
        if (n.nodeType === 3 || (n.nodeType === 1 && !/^(P|DIV|H[1-6]|UL|OL|TABLE|BLOCKQUOTE|HR|PRE|SECTION|ARTICLE|FIGURE|HEADER|FOOTER)$/.test(n.tagName))) {
          if (!inlineBuf) inlineBuf = doc.createElement('p');
          inlineBuf.appendChild(n.cloneNode(true));
          return;
        }
        if (n.nodeType !== 1) return;
        flush();
        const tag = n.tagName;
        if (/^H[1-3]$/.test(tag)) x += para(n, styleFmt(n, fmt), { style: 'Heading' + tag[1] });
        else if (/^H[4-6]$/.test(tag)) x += para(n, Object.assign(styleFmt(n, fmt), { b: true }), {});
        else if (tag === 'UL' || tag === 'OL') x += list(n, fmt, 0);
        else if (tag === 'TABLE') x += table(n, fmt);
        else if (tag === 'HR') x += /page-break|word-page-break/.test(n.className + ' ' + (n.getAttribute('style') || '')) ? '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' : '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="999999"/></w:pBdr></w:pPr></w:p>';
        else if (tag === 'BLOCKQUOTE') x += para(n, Object.assign(styleFmt(n, fmt), { i: true }), { quote: true });
        else if (tag === 'PRE') x += para(n, Object.assign(styleFmt(n, fmt), { font: 'Consolas' }), { shade: 'F3F4F6' });
        else if (/page-break/.test(n.className || '') || (n.style && n.style.pageBreakAfter === 'always' && !n.textContent.trim())) x += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
        else {
          const hasBlockKids = Array.from(n.children).some((k) => /^(P|DIV|H[1-6]|UL|OL|TABLE|BLOCKQUOTE|HR|PRE)$/.test(k.tagName));
          if (hasBlockKids) x += blocks(n, styleFmt(n, fmt));
          else { const bg = hex(n.style && n.style.backgroundColor); x += para(n, styleFmt(n, fmt), { shade: bg && bg !== 'FFFFFF' ? bg : null }); }
        }
      });
      flush();
      return x;
    }
    const bodyXml = blocks(host, {}) || '<w:p/>';
    /* колонтитули та номери сторінок */
    const extraParts = []; let hfRefs = '';
    const HFNS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    const smallRun = (t) => '<w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">' + X(t) + '</w:t></w:r>';
    const field = (instr) => '<w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="20"/></w:rPr><w:instrText xml:space="preserve"> ' + instr + ' </w:instrText></w:r><w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r>' + smallRun('1') + '<w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>';
    if (st.headerText) {
      const rid = addRel('header', 'header1.xml');
      extraParts.push({ name: 'word/header1.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ' + HFNS + '><w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="4" w:space="1" w:color="CBD5E1"/></w:pBdr></w:pPr>' + smallRun(st.headerText) + '</w:p></w:hdr>', type: 'header' });
      hfRefs += '<w:headerReference w:type="default" r:id="' + rid + '"/>';
    }
    if (st.footerText || st.pageNumbers) {
      const rid = addRel('footer', 'footer1.xml');
      let fp = '';
      if (st.footerText) fp += '<w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="4" w:space="1" w:color="CBD5E1"/></w:pBdr></w:pPr>' + smallRun(st.footerText) + '</w:p>';
      if (st.pageNumbers) fp += '<w:p><w:pPr><w:jc w:val="center"/></w:pPr>' + smallRun('Сторінка ') + field('PAGE') + smallRun(' з ') + field('NUMPAGES') + '</w:p>';
      extraParts.push({ name: 'word/footer1.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ' + HFNS + '>' + fp + '</w:ftr>', type: 'footer' });
      hfRefs += '<w:footerReference w:type="default" r:id="' + rid + '"/>';
    }
    const sect = '<w:sectPr>' + hfRefs + (st.landscape || Number(st.pageWidthMm) >= 260 ? '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>' : '<w:pgSz w:w="11906" w:h="16838"/>') + '<w:pgMar w:top="' + Math.round(st.marginTop / 10 * CM) + '" w:right="' + Math.round(st.marginRight / 10 * CM) + '" w:bottom="' + Math.round(st.marginBottom / 10 * CM) + '" w:left="' + Math.round(st.marginLeft / 10 * CM) + '" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr>';
    const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
    const documentXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + '><w:body>' + bodyXml + sect + '</w:body></w:document>';
    const font = X(st.font || 'Times New Roman');
    const line = Math.round((Number(st.lineHeight) || 1.15) * 240);
    const hd = (lvl, sz, color) => '<w:style w:type="paragraph" w:styleId="Heading' + lvl + '"><w:name w:val="heading ' + lvl + '"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="9"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="' + (lvl === 1 ? 360 : 240) + '" w:after="120"/><w:outlineLvl w:val="' + (lvl - 1) + '"/></w:pPr><w:rPr><w:b/><w:color w:val="' + color + '"/><w:sz w:val="' + sz + '"/><w:szCs w:val="' + sz + '"/></w:rPr></w:style>';
    const stylesXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="' + font + '" w:hAnsi="' + font + '" w:cs="' + font + '" w:eastAsia="' + font + '"/><w:sz w:val="' + basePt * 2 + '"/><w:szCs w:val="' + basePt * 2 + '"/><w:lang w:val="uk-UA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="' + line + '" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
      hd(1, Math.round(basePt * 2 * 1.45), '1F3864') + hd(2, Math.round(basePt * 2 * 1.22), '2F5496') + hd(3, Math.round(basePt * 2 * 1.08), '2F5496') +
      '<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:uiPriority w:val="34"/><w:qFormat/><w:pPr><w:ind w:left="720"/><w:contextualSpacing/></w:pPr></w:style>' +
      '<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style>' +
      '<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:tblPr><w:tblCellMar><w:left w:w="108" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>';
    const lvlXml = (i, fmt, txt) => '<w:lvl w:ilvl="' + i + '"><w:start w:val="1"/><w:numFmt w:val="' + fmt + '"/><w:lvlText w:val="' + txt + '"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="' + (720 + i * 360) + '" w:hanging="360"/></w:pPr>' + (fmt === 'bullet' ? '<w:rPr><w:rFonts w:ascii="Symbol" w:hAnsi="Symbol" w:hint="default"/></w:rPr>' : '') + '</w:lvl>';
    const numberingXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:abstractNum w:abstractNumId="0">' + [0, 1, 2].map((i) => lvlXml(i, 'bullet', '')).join('') + '</w:abstractNum>' +
      '<w:abstractNum w:abstractNumId="1">' + lvlXml(0, 'decimal', '%1.') + lvlXml(1, 'lowerLetter', '%2)') + lvlXml(2, 'lowerRoman', '%3.') + '</w:abstractNum>' +
      '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>';
    const docRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>' + rels.join('') + '</Relationships>';
    const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    const core = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
      '<dc:title>' + X(d.title || 'Документ') + '</dc:title><dc:creator>StudyPlanner Word v7.4.2 RS8</dc:creator><dc:language>uk-UA</dc:language><dcterms:created xsi:type="dcterms:W3CDTF">' + now + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + now + '</dcterms:modified></cp:coreProperties>';
    const app = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>StudyPlanner Word</Application><AppVersion>7.3.8</AppVersion></Properties>';
    const types = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="gif" ContentType="image/gif"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>' +
      extraParts.map((p) => '<Override PartName="/' + p.name + '" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.' + p.type + '+xml"/>').join('') +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
      '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>';
    const rootRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
      '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>';
    const files = [
      { name: '[Content_Types].xml', data: types }, { name: '_rels/.rels', data: rootRels },
      { name: 'docProps/core.xml', data: core }, { name: 'docProps/app.xml', data: app },
      { name: 'word/document.xml', data: documentXml }, { name: 'word/styles.xml', data: stylesXml },
      { name: 'word/numbering.xml', data: numberingXml }, { name: 'word/_rels/document.xml.rels', data: docRels }
    ].concat(extraParts.map((p) => ({ name: p.name, data: p.data }))).concat(media);
    return SP.PptxExport.zip(files);
  }
  function download(d) {
    const bytes = build(d);
    const name = String(d.title || 'Документ').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 80) + '.docx';
    const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    const a = doc.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; doc.body.appendChild(a); a.click();
    global.setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    return { name: name, size: bytes.length };
  }

  /* ==========================================================================
     .docx → HTML (відкриття файлів)
     ========================================================================== */
  async function unzip(buf) {
    const u8 = new Uint8Array(buf); const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let eocd = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('Це не схоже на файл .docx');
    const count = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true);
    const out = {}; const dec = new TextDecoder();
    for (let n = 0; n < count; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true); const csize = dv.getUint32(p + 20, true);
      const nlen = dv.getUint16(p + 28, true); const xlen = dv.getUint16(p + 30, true); const clen = dv.getUint16(p + 32, true);
      const lho = dv.getUint32(p + 42, true);
      const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
      p += 46 + nlen + xlen + clen;
      const lnlen = dv.getUint16(lho + 26, true); const lxlen = dv.getUint16(lho + 28, true);
      const start = lho + 30 + lnlen + lxlen; const data = u8.subarray(start, start + csize);
      if (!/^(word\/document\.xml|word\/_rels\/document\.xml\.rels|word\/numbering\.xml|word\/styles\.xml|word\/media\/.+|docProps\/core\.xml)$/.test(name)) continue;
      if (method === 0) out[name] = data.slice();
      else if (method === 8) {
        if (!global.DecompressionStream) throw new Error('Браузер не підтримує розпакування (потрібен Chrome / Edge 80+)');
        const ds = new global.DecompressionStream('deflate-raw');
        out[name] = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer());
      }
    }
    return out;
  }
  async function parse(buf) {
    const files = await unzip(buf);
    const dec = new TextDecoder();
    const xmlDoc = (name) => (files[name] ? new DOMParser().parseFromString(dec.decode(files[name]), 'application/xml') : null);
    const docX = xmlDoc('word/document.xml');
    if (!docX) throw new Error('У файлі немає word/document.xml');
    const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const relsX = xmlDoc('word/_rels/document.xml.rels');
    const rels = {};
    if (relsX) Array.from(relsX.getElementsByTagName('Relationship')).forEach((r) => { rels[r.getAttribute('Id')] = r.getAttribute('Target'); });
    const numX = xmlDoc('word/numbering.xml');
    const numFmt = {}; const numFmtLvl = {};
    if (numX) {
      const abs = {};
      Array.from(numX.getElementsByTagNameNS(W, 'abstractNum')).forEach((a) => { const l0 = a.getElementsByTagNameNS(W, 'numFmt')[0]; abs[a.getAttributeNS(W, 'abstractNumId')] = l0 ? l0.getAttributeNS(W, 'val') : 'bullet'; });
      const absLvl = {};
      Array.from(numX.getElementsByTagNameNS(W, 'abstractNum')).forEach((a) => { const m = {}; Array.from(a.getElementsByTagNameNS(W, 'lvl')).forEach((l) => { const f = l.getElementsByTagNameNS(W, 'numFmt')[0]; m[Number(l.getAttributeNS(W, 'ilvl'))] = f ? f.getAttributeNS(W, 'val') : 'bullet'; }); absLvl[a.getAttributeNS(W, 'abstractNumId')] = m; });
      Array.from(numX.getElementsByTagNameNS(W, 'num')).forEach((n) => { const a = n.getElementsByTagNameNS(W, 'abstractNumId')[0]; numFmt[n.getAttributeNS(W, 'numId')] = a ? abs[a.getAttributeNS(W, 'val')] : 'bullet'; numFmtLvl[n.getAttributeNS(W, 'numId')] = a ? absLvl[a.getAttributeNS(W, 'val')] : {}; });
    }
    const E = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const kid = (el, name) => { for (let i = 0; i < el.childNodes.length; i++) { const c = el.childNodes[i]; if (c.localName === name) return c; } return null; };
    const val = (el) => (el ? el.getAttributeNS(W, 'val') : null);
    const mime = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif' };
    function imgHtml(drawing) {
      const blip = drawing.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/main', 'blip')[0];
      if (!blip) return '';
      const target = rels[blip.getAttributeNS(R, 'embed')]; if (!target) return '';
      const path = 'word/' + target.replace(/^\.?\//, ''); const bytes = files[path]; if (!bytes) return '';
      const ext = (path.split('.').pop() || '').toLowerCase(); if (!mime[ext]) return '';
      let bin = ''; for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
      const extent = drawing.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing', 'extent')[0];
      const w = extent ? Math.round(Number(extent.getAttribute('cx')) / 9525) : 0;
      return '<img src="data:' + mime[ext] + ';base64,' + global.btoa(bin) + '" alt=""' + (w ? ' style="width:' + Math.min(w, 640) + 'px;max-width:100%"' : '') + '>';
    }
    function runHtml(r) {
      const rPr = kid(r, 'rPr');
      let html = '';
      r.childNodes.forEach((c) => {
        if (c.localName === 't') html += E(c.textContent);
        else if (c.localName === 'tab') html += '&emsp;';
        else if (c.localName === 'br') html += val(c) === 'page' ? '' : '<br>';
        else if (c.localName === 'drawing') html += imgHtml(c);
      });
      if (!html) return '';
      if (rPr) {
        const css = [];
        const color = kid(rPr, 'color'); if (color && val(color) && val(color) !== 'auto') css.push('color:#' + val(color));
        const sz = kid(rPr, 'sz'); if (sz) css.push('font-size:' + (Number(val(sz)) / 2) + 'pt');
        const hl = kid(rPr, 'highlight'); if (hl) css.push('background:' + ({ yellow: '#fef08a', green: '#bbf7d0', cyan: '#a5f3fc', magenta: '#f5d0fe', lightGray: '#e5e7eb' }[val(hl)] || '#fef08a'));
        const fonts = kid(rPr, 'rFonts'); if (fonts && fonts.getAttributeNS(W, 'ascii')) css.push('font-family:\'' + fonts.getAttributeNS(W, 'ascii') + '\'');
        if (css.length) html = '<span style="' + css.join(';') + '">' + html + '</span>';
        const on = (n) => { const e = kid(rPr, n); return e && val(e) !== '0' && val(e) !== 'false' && val(e) !== 'none'; };
        if (on('b')) html = '<b>' + html + '</b>';
        if (on('i')) html = '<i>' + html + '</i>';
        if (on('u')) html = '<u>' + html + '</u>';
        if (on('strike')) html = '<s>' + html + '</s>';
        const va = kid(rPr, 'vertAlign'); if (va && val(va) === 'superscript') html = '<sup>' + html + '</sup>'; else if (va && val(va) === 'subscript') html = '<sub>' + html + '</sub>';
      }
      return html;
    }
    function inlineHtml(p) {
      let html = '';
      p.childNodes.forEach((c) => {
        if (c.localName === 'r') html += runHtml(c);
        else if (c.localName === 'hyperlink') { const href = rels[c.getAttributeNS(R, 'id')] || '#'; let inner = ''; c.childNodes.forEach((rr) => { if (rr.localName === 'r') inner += runHtml(rr); }); html += '<a href="' + E(href) + '">' + inner + '</a>'; }
        else if (c.localName === 'ins' || c.localName === 'smartTag' || c.localName === 'sdt') html += inlineHtml(c.localName === 'sdt' ? (kid(c, 'sdtContent') || c) : c);
      });
      return html;
    }
    let title = '';
    function pHtml(p) {
      const pPr = kid(p, 'pPr');
      const style = pPr ? val(kid(pPr, 'pStyle')) || '' : '';
      const css = [];
      if (pPr) {
        const jc = val(kid(pPr, 'jc')); const map = { center: 'center', right: 'right', both: 'justify', end: 'right' }; if (map[jc]) css.push('text-align:' + map[jc]);
        const ind = kid(pPr, 'ind'); if (ind) { const fl = ind.getAttributeNS(W, 'firstLine'); if (fl) css.push('text-indent:' + (Number(fl) / CM).toFixed(2) + 'cm'); }
        const shd = kid(pPr, 'shd'); if (shd && shd.getAttributeNS(W, 'fill') && !/auto|FFFFFF/i.test(shd.getAttributeNS(W, 'fill'))) css.push('background:#' + shd.getAttributeNS(W, 'fill'));
      }
      const inner = inlineHtml(p) || '<br>';
      const m = /^(Heading|Заголовок|heading)\s?(\d)/i.exec(style) || (/^Title$/i.test(style) ? [0, 0, '1'] : null);
      const st = css.length ? ' style="' + css.join(';') + '"' : '';
      if (m) { const lv = Math.min(3, Number(m[2]) || 1); if (!title) title = p.textContent.trim(); return '<h' + lv + st + '>' + inner + '</h' + lv + '>'; }
      return '<p' + st + '>' + inner + '</p>';
    }
    function tblHtml(t) {
      let html = '<table style="border-collapse:collapse;width:100%;margin:8px 0">';
      Array.from(t.childNodes).filter((c) => c.localName === 'tr').forEach((tr) => {
        html += '<tr>';
        Array.from(tr.childNodes).filter((c) => c.localName === 'tc').forEach((tc) => {
          const tcPr = kid(tc, 'tcPr'); let span = 1; let bg = '';
          if (tcPr) { const gs = kid(tcPr, 'gridSpan'); if (gs) span = Number(val(gs)) || 1; const shd = kid(tcPr, 'shd'); if (shd && shd.getAttributeNS(W, 'fill') && !/auto|FFFFFF/i.test(shd.getAttributeNS(W, 'fill'))) bg = 'background:#' + shd.getAttributeNS(W, 'fill') + ';'; }
          html += '<td' + (span > 1 ? ' colspan="' + span + '"' : '') + ' style="border:1px solid #000;padding:3px 6px;' + bg + '">' + bodyHtml(tc) + '</td>';
        });
        html += '</tr>';
      });
      return html + '</table>';
    }
    function bodyHtml(container) {
      let html = ''; let listOpen = null; const stack = [];
      const closeList = () => { if (listOpen) { while (stack.length) html += '</li></' + stack.pop() + '>'; listOpen = null; } };
      container.childNodes.forEach((c) => {
        if (c.localName === 'p') {
          const pPr = kid(c, 'pPr'); const numPr = pPr ? kid(pPr, 'numPr') : null;
          if (numPr) {
            const lvl = Math.min(4, Number(val(kid(numPr, 'ilvl'))) || 0);
            const fmt = (numFmtLvl[val(kid(numPr, 'numId'))] || {})[lvl] || numFmt[val(kid(numPr, 'numId'))] || 'bullet'; const tag = fmt === 'bullet' ? 'ul' : 'ol';
            // стек вкладених списків: закриваємо глибші рівні, відкриваємо потрібні
            while (stack.length > lvl + 1) { html += '</li></' + stack.pop() + '>'; }
            if (stack.length === lvl + 1 && stack[lvl] !== tag) { html += '</li></' + stack.pop() + '>'; }
            if (stack.length === lvl + 1) html += '</li>';
            while (stack.length < lvl + 1) { html += '<' + tag + '>'; stack.push(tag); }
            html += '<li>' + (inlineHtml(c) || '<br>');
            listOpen = 'stack';
            return;
          }
          closeList();
          if (c.getElementsByTagNameNS(W, 'br').length && Array.from(c.getElementsByTagNameNS(W, 'br')).some((b) => val(b) === 'page')) html += '<hr class="word-page-break" style="page-break-after:always">';
          html += pHtml(c);
        } else if (c.localName === 'tbl') { closeList(); html += tblHtml(c); }
        else if (c.localName === 'sdt') { closeList(); html += bodyHtml(kid(c, 'sdtContent') || c); }
      });
      closeList();
      return html;
    }
    const body = docX.getElementsByTagNameNS(W, 'body')[0];
    const html = bodyHtml(body);
    const coreX = xmlDoc('docProps/core.xml');
    const coreTitle = coreX ? (coreX.getElementsByTagNameNS('http://purl.org/dc/elements/1.1/', 'title')[0] || {}).textContent : '';
    return { title: (coreTitle || title || '').trim(), html: html || '<p><br></p>' };
  }

  SP.DocxExport = { build: build, download: download, parse: parse };
})(window);
