/**
 * modules/xlsxExport.js — [Office Interop] Справжній формат Microsoft Excel (.xlsx, SpreadsheetML) для StudyPlanner.
 * build({ title, sheets: [{ name, rows, widths, freeze, filter, merges }] }) → Uint8Array
 *   rows: масив рядків; клітинка — значення (число / рядок / null) або { v, f (формула без «=»), s: 'head'|'title'|'good'|'mid'|'bad'|'muted'|'bold'|'center', fill: 'RRGGBB' }
 * Підтримка: кілька аркушів, стилі заголовків, заливка, числа, формули, закріплений рядок, автофільтр, об’єднання клітинок, ширина колонок.
 * Версія v7.4.2 (build 754) RS8 — Автор: Максим Ковалишин (студент групи К-41).
 */
(function (global) {
  'use strict';
  const SP = (global.StudyPlanner = global.StudyPlanner || {});
  const doc = global.document;
  const X = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const colName = (n) => { let s = ''; n++; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };

  /* Стилі (індекси cellXfs) */
  const STYLE = { normal: 0, head: 1, title: 2, good: 3, mid: 4, bad: 5, muted: 6, bold: 7, center: 8 };
  const extraFills = []; // динамічні заливки { rgb, xf }

  function build(book) {
    extraFills.length = 0;
    const sheets = (book.sheets || []).filter(Boolean);
    if (!sheets.length) sheets.push({ name: 'Аркуш1', rows: [] });
    const sst = []; const sstIdx = new Map();
    const str = (s) => { s = String(s); if (!sstIdx.has(s)) { sstIdx.set(s, sst.length); sst.push(s); } return sstIdx.get(s); };
    const fillXf = (rgb) => { rgb = String(rgb).replace('#', '').toUpperCase(); let f = extraFills.find((x) => x.rgb === rgb); if (!f) { f = { rgb: rgb, xf: 9 + extraFills.length }; extraFills.push(f); } return f.xf; };

    const sheetXml = sheets.map((sh) => {
      const rows = sh.rows || [];
      let cols = '';
      if (sh.widths && sh.widths.length) cols = '<cols>' + sh.widths.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols>';
      const maxC = rows.reduce((m, r) => Math.max(m, (r || []).length), 1);
      let data = '';
      rows.forEach((r, ri) => {
        if (!r) { data += '<row r="' + (ri + 1) + '"/>'; return; }
        let cells = '';
        r.forEach((c, ci) => {
          const ref = colName(ci) + (ri + 1);
          const o = c !== null && typeof c === 'object' && !Array.isArray(c) ? c : { v: c };
          const sIdx = o.fill ? fillXf(o.fill) : STYLE[o.s] || 0;
          const sAttr = sIdx ? ' s="' + sIdx + '"' : '';
          if (o.f) { cells += '<c r="' + ref + '"' + sAttr + '><f>' + X(o.f) + '</f></c>'; return; }
          const v = o.v;
          if (v === null || v === undefined || v === '') { if (sIdx) cells += '<c r="' + ref + '"' + sAttr + '/>'; return; }
          if (typeof v === 'number' && isFinite(v)) cells += '<c r="' + ref + '"' + sAttr + '><v>' + v + '</v></c>';
          else if (typeof v === 'boolean') cells += '<c r="' + ref + '"' + sAttr + ' t="b"><v>' + (v ? 1 : 0) + '</v></c>';
          else cells += '<c r="' + ref + '"' + sAttr + ' t="s"><v>' + str(v) + '</v></c>';
        });
        const ht = sh.rowHeights && sh.rowHeights[ri] ? ' ht="' + sh.rowHeights[ri] + '" customHeight="1"' : '';
        data += '<row r="' + (ri + 1) + '"' + ht + '>' + cells + '</row>';
      });
      const freezeRow = sh.freeze || 0;
      const views = '<sheetViews><sheetView workbookViewId="0"' + (sh === sheets[0] ? ' tabSelected="1"' : '') + '>' + (freezeRow ? '<pane ySplit="' + freezeRow + '" topLeftCell="A' + (freezeRow + 1) + '" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft"/>' : '') + '</sheetView></sheetViews>';
      const filter = sh.filter ? '<autoFilter ref="' + sh.filter + '"/>' : '';
      const merges = sh.merges && sh.merges.length ? '<mergeCells count="' + sh.merges.length + '">' + sh.merges.map((m) => '<mergeCell ref="' + m + '"/>').join('') + '</mergeCells>' : '';
      const dim = '<dimension ref="A1:' + colName(Math.max(0, maxC - 1)) + Math.max(1, rows.length) + '"/>';
      return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        dim + views + '<sheetFormatPr defaultRowHeight="15"/>' + cols + '<sheetData>' + data + '</sheetData>' + filter + merges +
        '<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="' + (sh.landscape ? 'landscape' : 'portrait') + '"/></worksheet>';
    });

    const fills = '<fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
      ['1F4E79', 'DCFCE7', 'FEF9C3', 'FEE2E2'].map((c) => '<fill><patternFill patternType="solid"><fgColor rgb="FF' + c + '"/><bgColor indexed="64"/></patternFill></fill>').join('') +
      extraFills.map((f) => '<fill><patternFill patternType="solid"><fgColor rgb="FF' + f.rgb + '"/><bgColor indexed="64"/></patternFill></fill>').join('');
    const fillCount = 6 + extraFills.length;
    const xf = (font, fill, border, align, bold) => '<xf numFmtId="0" fontId="' + font + '" fillId="' + fill + '" borderId="' + border + '" xfId="0"' + (font ? ' applyFont="1"' : '') + (fill ? ' applyFill="1"' : '') + (border ? ' applyBorder="1"' : '') + (align ? ' applyAlignment="1"><alignment ' + align + '/></xf>' : '/>');
    const xfs = [
      xf(0, 0, 1, ''),                                            // 0 normal (з рамкою)
      xf(1, 2, 1, 'horizontal="center" vertical="center" wrapText="1"'), // 1 head
      xf(2, 0, 0, ''),                                            // 2 title
      xf(3, 3, 1, 'horizontal="center"'),                         // 3 good
      xf(4, 4, 1, 'horizontal="center"'),                         // 4 mid
      xf(5, 5, 1, 'horizontal="center"'),                         // 5 bad
      xf(6, 0, 0, ''),                                            // 6 muted
      xf(7, 0, 1, ''),                                            // 7 bold
      xf(0, 0, 1, 'horizontal="center"')                          // 8 center
    ].concat(extraFills.map((f, i) => xf(0, 6 + i, 1, 'horizontal="center"')));
    const styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<fonts count="8"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="15"/><color rgb="FF1F4E79"/><name val="Calibri"/></font>' +
      '<font><sz val="11"/><color rgb="FF166534"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF854D0E"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF991B1B"/><name val="Calibri"/></font>' +
      '<font><i/><sz val="10"/><color rgb="FF64748B"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
      '<fills count="' + fillCount + '">' + fills + '</fills>' +
      '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFBFBFBF"/></left><right style="thin"><color rgb="FFBFBFBF"/></right><top style="thin"><color rgb="FFBFBFBF"/></top><bottom style="thin"><color rgb="FFBFBFBF"/></bottom><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="' + xfs.length + '">' + xfs.join('') + '</cellXfs>' +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    const safeName = (n, i) => (String(n || 'Аркуш' + (i + 1)).replace(/[\\/?*\[\]:]/g, ' ').slice(0, 31) || 'Аркуш' + (i + 1));
    const workbook = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>' +
      sheets.map((sh, i) => '<sheet name="' + X(safeName(sh.name, i)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets>' +
      '<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>';
    const wbRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      sheets.map((_, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') +
      '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '<Relationship Id="rId' + (sheets.length + 2) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>';
    const sstXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="' + sst.length + '" uniqueCount="' + sst.length + '">' + sst.map((s) => '<si><t xml:space="preserve">' + X(s) + '</t></si>').join('') + '</sst>';
    const types = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      sheets.map((_, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>' +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>';
    const rootRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>';
    const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    const core = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + X(book.title || 'StudyPlanner') + '</dc:title><dc:creator>StudyPlanner v7.4.2 RS8</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + now + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + now + '</dcterms:modified></cp:coreProperties>';
    const app = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>StudyPlanner</Application></Properties>';
    const files = [
      { name: '[Content_Types].xml', data: types }, { name: '_rels/.rels', data: rootRels },
      { name: 'docProps/core.xml', data: core }, { name: 'docProps/app.xml', data: app },
      { name: 'xl/workbook.xml', data: workbook }, { name: 'xl/_rels/workbook.xml.rels', data: wbRels },
      { name: 'xl/styles.xml', data: styles }, { name: 'xl/sharedStrings.xml', data: sstXml }
    ].concat(sheetXml.map((x, i) => ({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: x })));
    return SP.PptxExport.zip(files);
  }
  function download(book, fileName) {
    const bytes = build(book);
    const name = String(fileName || book.title || 'StudyPlanner').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 90) + '.xlsx';
    const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const a = doc.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; doc.body.appendChild(a); a.click();
    global.setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    return { name: name, size: bytes.length };
  }
  /** Тон оцінки за 100-бальною шкалою */
  function tone(v) { if (v === null || v === undefined || v === '') return null; v = Number(v); return v >= 82 ? 'good' : v >= 60 ? 'mid' : 'bad'; }
  const ects = (v) => (v === null || v === undefined || v === '' ? '' : v >= 90 ? 'A' : v >= 82 ? 'B' : v >= 74 ? 'C' : v >= 64 ? 'D' : v >= 60 ? 'E' : 'FX');

  /** Повний журнал оцінок викладача: аркуш на кожну дисципліну + зведення */
  function gradebookBook(data) {
    const courses = (SP.TeacherView && SP.TeacherView.DISCIPLINES) || [];
    const studs = (data.students || []).slice().sort((a, b) => (a.group + a.name).localeCompare(b.group + b.name, 'uk'));
    const GC = SP.TeacherLms && SP.TeacherLms.gradeCols;
    const sheets = courses.map((c) => {
      const extra = GC ? GC.get(data, c.id) : [];
      const head = ['№', 'ПІБ студента', 'Група', 'М1', 'Лаб', 'М2'].concat(extra.map((x) => x.title)).concat(['Підсумок', 'ECTS', 'Коментар']);
      const rows = [[{ v: c.title + ' (' + c.code + ')', s: 'title' }], [{ v: 'Журнал оцінок • Н. М. Солонинко • ' + new Date().toLocaleDateString('uk-UA'), s: 'muted' }], [], head.map((x) => ({ v: x, s: 'head' }))];
      studs.forEach((st, i) => {
        const g = (st.grades && st.grades[c.id]) || {};
        rows.push([{ v: i + 1, s: 'center' }, st.name, { v: st.group, s: 'center' }, { v: g.m1, s: tone(g.m1) || 'center' }, { v: g.lab, s: tone(g.lab) || 'center' }, { v: g.m2, s: tone(g.m2) || 'center' }]
          .concat(extra.map((x) => { const v = g.extra ? g.extra[x.id] : null; const n = GC.norm(x, v); return { v: v === undefined ? null : v, s: n === null ? 'center' : n >= 82 ? 'good' : n >= 60 ? 'mid' : 'bad' }; }))
          .concat([{ v: g.final, s: tone(g.final) || 'bold' }, { v: ects(g.final), s: 'center' }, g.note || '']));
      });
      const first = 5; const last = 4 + studs.length; const colF = 6 + extra.length; const L = (n) => String.fromCharCode(65 + n);
      if (studs.length) {
        rows.push([]);
        rows.push([null, { v: 'Середній бал', s: 'bold' }, null].concat([3, 4, 5].map((ci) => ({ f: 'IFERROR(ROUND(AVERAGE(' + L(ci) + first + ':' + L(ci) + last + '),1),"")', s: 'bold' }))).concat(extra.map(() => null)).concat([{ f: 'IFERROR(ROUND(AVERAGE(' + L(colF) + first + ':' + L(colF) + last + '),1),"")', s: 'bold' }]));
        rows.push([null, { v: 'Якість знань (≥74), %', s: 'bold' }, null, null, null, null].concat(extra.map(() => null)).concat([{ f: 'IFERROR(ROUND(COUNTIF(' + L(colF) + first + ':' + L(colF) + last + ',">=74")/COUNT(' + L(colF) + first + ':' + L(colF) + last + ')*100,0),"")', s: 'bold' }]));
      }
      return { name: c.code || c.title, rows: rows, widths: [5, 28, 9, 7, 7, 7].concat(extra.map(() => 11)).concat([10, 7, 36]), freeze: 4, filter: 'A4:' + L(head.length - 1) + (4 + studs.length), merges: ['A1:' + L(head.length - 1) + '1'], landscape: true };
    });
    const sumHead = ['ПІБ студента', 'Група', 'Відвідуваність, %'].concat(courses.map((c) => c.code)).concat(['Середній']);
    const sum = [[{ v: 'Зведена відомість • ЦК «Комп’ютерні науки» (F3)', s: 'title' }], [], sumHead.map((x) => ({ v: x, s: 'head' }))];
    studs.forEach((st) => {
      const fs = courses.map((c) => (st.grades && st.grades[c.id] ? st.grades[c.id].final : null));
      const nums = fs.filter((v) => v !== null && v !== undefined && v !== '');
      const avg = nums.length ? Math.round(nums.reduce((a, b) => a + Number(b), 0) / nums.length * 10) / 10 : null;
      sum.push([st.name, { v: st.group, s: 'center' }, { v: st.attendance, s: st.attendance >= 90 ? 'good' : st.attendance >= 75 ? 'mid' : 'bad' }].concat(fs.map((v) => ({ v: v, s: tone(v) || 'center' }))).concat([{ v: avg, s: 'bold' }]));
    });
    sheets.unshift({ name: 'Зведення', rows: sum, widths: [28, 9, 16].concat(courses.map(() => 9)).concat([10]), freeze: 3, filter: 'A3:' + colName(sumHead.length - 1) + (3 + studs.length), landscape: true });
    return { title: 'Журнал оцінок ЦК F3', sheets: sheets };
  }

  /* ==========================================================================
     ЧИТАННЯ .xlsx / .csv (імпорт)
     ========================================================================== */
  async function unzipAll(buf, want) {
    const u8 = new Uint8Array(buf); const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let eocd = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('Файл не схожий на .xlsx');
    const count = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true);
    const out = {}; const dec = new TextDecoder();
    for (let n = 0; n < count; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true); const csize = dv.getUint32(p + 20, true);
      const nlen = dv.getUint16(p + 28, true); const xlen = dv.getUint16(p + 30, true); const clen = dv.getUint16(p + 32, true);
      const lho = dv.getUint32(p + 42, true); const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
      p += 46 + nlen + xlen + clen;
      if (!want.test(name)) continue;
      const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
      const data = u8.subarray(start, start + csize);
      if (method === 0) out[name] = dec.decode(data);
      else if (method === 8) {
        if (!global.DecompressionStream) throw new Error('Потрібен Chrome / Edge 80+ для читання .xlsx');
        const ds = new global.DecompressionStream('deflate-raw');
        out[name] = dec.decode(await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer());
      }
    }
    return out;
  }
  const colIndex = (ref) => { const m = /^([A-Z]+)/.exec(ref || ''); if (!m) return 0; let n = 0; for (const ch of m[1]) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
  async function readXlsx(buf) {
    const files = await unzipAll(buf, /^xl\/(workbook\.xml|sharedStrings\.xml|_rels\/workbook\.xml\.rels|worksheets\/sheet\d+\.xml)$/);
    const P = (t) => new DOMParser().parseFromString(t, 'application/xml');
    const sst = [];
    if (files['xl/sharedStrings.xml']) Array.from(P(files['xl/sharedStrings.xml']).getElementsByTagName('si')).forEach((si) => sst.push(Array.from(si.getElementsByTagName('t')).map((t) => t.textContent).join('')));
    const wb = files['xl/workbook.xml'] ? P(files['xl/workbook.xml']) : null;
    const rels = {};
    if (files['xl/_rels/workbook.xml.rels']) Array.from(P(files['xl/_rels/workbook.xml.rels']).getElementsByTagName('Relationship')).forEach((r) => { rels[r.getAttribute('Id')] = r.getAttribute('Target'); });
    const sheetsMeta = wb ? Array.from(wb.getElementsByTagName('sheet')).map((s, i) => { const rid = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'); const t = rels[rid] || ('worksheets/sheet' + (i + 1) + '.xml'); return { name: s.getAttribute('name'), path: 'xl/' + t.replace(/^\/?xl\//, '').replace(/^\//, '') }; }) : [];
    if (!sheetsMeta.length) Object.keys(files).filter((k) => /worksheets\/sheet\d+\.xml$/.test(k)).sort().forEach((k, i) => sheetsMeta.push({ name: 'Аркуш' + (i + 1), path: k }));
    return sheetsMeta.filter((m) => files[m.path]).map((m) => {
      const x = P(files[m.path]); const rows = [];
      Array.from(x.getElementsByTagName('row')).forEach((r) => {
        const ri = (Number(r.getAttribute('r')) || rows.length + 1) - 1; const row = [];
        Array.from(r.getElementsByTagName('c')).forEach((c) => {
          const t = c.getAttribute('t'); const vEl = c.getElementsByTagName('v')[0]; let v = vEl ? vEl.textContent : null;
          if (t === 's') v = sst[Number(v)] !== undefined ? sst[Number(v)] : '';
          else if (t === 'inlineStr') v = Array.from(c.getElementsByTagName('t')).map((e) => e.textContent).join('');
          else if (t === 'b') v = v === '1';
          else if (v !== null && t !== 'str' && t !== 'e' && v !== '' && !isNaN(Number(v))) v = Number(v);
          row[colIndex(c.getAttribute('r'))] = v;
        });
        rows[ri] = row;
      });
      for (let i = 0; i < rows.length; i++) if (!rows[i]) rows[i] = [];
      return { name: m.name, rows: rows };
    });
  }
  function readCsv(text) {
    text = String(text).replace(/^﻿/, '');
    const firstLine = text.split(/\r?\n/)[0] || '';
    const delim = [';', '\t', ','].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
    const rows = []; let row = []; let cur = ''; let q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; continue; }
      if (ch === '"') q = true;
      else if (ch === delim) { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return [{ name: 'CSV', rows: rows.map((r) => r.map((v) => { const t = String(v).trim(); return t !== '' && /^-?\d+([.,]\d+)?$/.test(t) ? Number(t.replace(',', '.')) : t; })) }];
  }
  async function readFile(file) {
    if (/\.csv$|\.txt$/i.test(file.name)) return readCsv(await file.text());
    if (/\.xlsx$/i.test(file.name)) return readXlsx(await file.arrayBuffer());
    throw new Error('Підтримуються файли .xlsx і .csv');
  }

  SP.XlsxExport = { readFile: readFile, readXlsx: readXlsx, readCsv: readCsv, build: build, download: download, gradebookBook: gradebookBook, tone: tone, colName: colName };
})(window);
