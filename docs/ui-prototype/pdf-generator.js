/* ============================================================================
 * HRMS Portal — Pure-JS PDF 1.4 Generator (Zero External Dependencies)
 * Registers window.HRMS_PDF
 * Generates valid PDF 1.4 (%PDF-1.4) A4 documents with exact TextEncoder xref
 * byte offsets, WinAnsi text normalization, and multi-page pagination.
 * ============================================================================ */
(function () {
  'use strict';

  var PAGE_W = 595.28;
  var PAGE_H = 841.89;
  var MARGIN_L = 45;
  var MARGIN_R = 45;
  var CONTENT_W = PAGE_W - MARGIN_L - MARGIN_R; // 505.28 pt
  var TOP_Y = 795;
  var BOTTOM_Y = 45;

  var encoder = new TextEncoder();

  function sanitizeWinAnsi(input) {
    if (input === null || input === undefined) return '';
    var s = String(input)
      .replace(/\u20B9/g, 'INR ')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\u2022/g, '*')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\u2026/g, '...')
      .replace(/\u2192/g, '->')
      .replace(/\u00A9/g, '(c)')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n');

    var out = '';
    for (var i = 0; i < s.length; i++) {
      var code = s.charCodeAt(i);
      if (code === 10 || (code >= 32 && code <= 126)) {
        out += s[i];
      } else {
        out += ' ';
      }
    }
    return out;
  }

  function escapePdfStr(input) {
    return sanitizeWinAnsi(input)
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }

  function charWidthFactor(ch, isBold) {
    if (ch === ' ') return 0.28;
    if ('ilI.,:;\'!|'.indexOf(ch) !== -1) return 0.26;
    if ('ftjr'.indexOf(ch) !== -1) return 0.34;
    if ('mwMW'.indexOf(ch) !== -1) return isBold ? 0.84 : 0.78;
    if (ch >= 'A' && ch <= 'Z') return isBold ? 0.70 : 0.65;
    if (ch >= '0' && ch <= '9') return 0.56;
    return isBold ? 0.57 : 0.53;
  }

  function estimateTextWidth(text, fontSize, isBold) {
    var s = sanitizeWinAnsi(text);
    var total = 0;
    for (var i = 0; i < s.length; i++) {
      total += charWidthFactor(s[i], isBold) * fontSize;
    }
    return total;
  }

  function wrapText(text, maxWidth, fontSize, isBold) {
    var clean = sanitizeWinAnsi(text);
    var paragraphs = clean.split('\n');
    var lines = [];

    for (var p = 0; p < paragraphs.length; p++) {
      var para = paragraphs[p].trim();
      if (!para) {
        lines.push('');
        continue;
      }
      var words = para.split(/\s+/);
      var current = '';

      for (var w = 0; w < words.length; w++) {
        var word = words[w];
        var candidate = current ? current + ' ' + word : word;
        if (estimateTextWidth(candidate, fontSize, isBold) <= maxWidth) {
          current = candidate;
        } else {
          if (current) {
            lines.push(current);
            current = '';
          }
          // Break single oversized token if needed
          if (estimateTextWidth(word, fontSize, isBold) > maxWidth) {
            var chunk = '';
            for (var c = 0; c < word.length; c++) {
              if (estimateTextWidth(chunk + word[c], fontSize, isBold) <= maxWidth) {
                chunk += word[c];
              } else {
                if (chunk) lines.push(chunk);
                chunk = word[c];
              }
            }
            current = chunk;
          } else {
            current = word;
          }
        }
      }
      if (current) lines.push(current);
    }

    return lines.length ? lines : [''];
  }

  function fmtNum(n) {
    return Number(n).toFixed(2);
  }

  function fmtRgb(rgb) {
    return rgb[0].toFixed(3) + ' ' + rgb[1].toFixed(3) + ' ' + rgb[2].toFixed(3);
  }

  function createPageComposer(docTitle) {
    var pages = [[]];
    var y = TOP_Y;

    function ops() {
      return pages[pages.length - 1];
    }

    function addPage() {
      pages.push([]);
      y = TOP_Y;
      // Subtle continuation header
      drawText(MARGIN_L, y, sanitizeWinAnsi(docTitle || 'HRMS Portal Document') + ' (Continued)', 'F2', 8.5, [0.39, 0.45, 0.55]);
      drawLine(MARGIN_L, y - 6, PAGE_W - MARGIN_R, y - 6, [0.88, 0.91, 0.94], 0.75);
      y -= 22;
    }

    function ensureSpace(neededPt) {
      if (y - neededPt < BOTTOM_Y + 18) {
        addPage();
      }
    }

    function drawRect(x, bottomY, w, h, fillRgb, strokeRgb, lineWidth) {
      var list = ops();
      list.push('q');
      if (fillRgb) list.push(fmtRgb(fillRgb) + ' rg');
      if (strokeRgb) {
        list.push(fmtRgb(strokeRgb) + ' RG');
        list.push((lineWidth || 0.75).toFixed(2) + ' w');
      }
      list.push(fmtNum(x) + ' ' + fmtNum(bottomY) + ' ' + fmtNum(w) + ' ' + fmtNum(h) + ' re');
      if (fillRgb && strokeRgb) list.push('B');
      else if (fillRgb) list.push('f');
      else list.push('S');
      list.push('Q');
    }

    function drawLine(x1, y1, x2, y2, strokeRgb, lineWidth) {
      var list = ops();
      list.push('q');
      list.push(fmtRgb(strokeRgb || [0.82, 0.85, 0.90]) + ' RG');
      list.push((lineWidth || 0.75).toFixed(2) + ' w');
      list.push(fmtNum(x1) + ' ' + fmtNum(y1) + ' m ' + fmtNum(x2) + ' ' + fmtNum(y2) + ' l S');
      list.push('Q');
    }

    function drawText(x, textY, text, fontKey, fontSize, rgb) {
      var safeY = Math.max(BOTTOM_Y, textY);
      var list = ops();
      list.push('BT');
      list.push('/' + (fontKey || 'F1') + ' ' + (fontSize || 10).toFixed(2) + ' Tf');
      list.push(fmtRgb(rgb || [0.06, 0.09, 0.16]) + ' rg');
      list.push('1 0 0 1 ' + fmtNum(x) + ' ' + fmtNum(safeY) + ' Tm');
      list.push('(' + escapePdfStr(text) + ') Tj');
      list.push('ET');
    }

    return {
      pages: pages,
      getY: function () { return y; },
      setY: function (nextY) { y = nextY; },
      advanceY: function (delta) { y -= delta; },
      ensureSpace: ensureSpace,
      drawRect: drawRect,
      drawLine: drawLine,
      drawText: drawText,
      finalizeFooters: function (footerNote) {
        var total = pages.length;
        for (var i = 0; i < total; i++) {
          var pOps = pages[i];
          var lineY = BOTTOM_Y + 14;
          var textY = BOTTOM_Y + 3;
          pOps.push('q');
          pOps.push('0.850 0.880 0.920 RG 0.60 w');
          pOps.push(fmtNum(MARGIN_L) + ' ' + fmtNum(lineY) + ' m ' + fmtNum(PAGE_W - MARGIN_R) + ' ' + fmtNum(lineY) + ' l S');
          pOps.push('Q');

          if (footerNote) {
            pOps.push('BT');
            pOps.push('/F1 7.50 Tf 0.420 0.480 0.560 rg');
            pOps.push('1 0 0 1 ' + fmtNum(MARGIN_L) + ' ' + fmtNum(textY) + ' Tm');
            pOps.push('(' + escapePdfStr(footerNote) + ') Tj');
            pOps.push('ET');
          }

          var pageLbl = 'Page ' + (i + 1) + ' of ' + total;
          pOps.push('BT');
          pOps.push('/F2 7.50 Tf 0.420 0.480 0.560 rg');
          pOps.push('1 0 0 1 ' + fmtNum(PAGE_W - MARGIN_R - 55) + ' ' + fmtNum(textY) + ' Tm');
          pOps.push('(' + escapePdfStr(pageLbl) + ') Tj');
          pOps.push('ET');
        }
      }
    };
  }

  function assemblePdf14(pageStreams) {
    // Object layout:
    // 1: Catalog
    // 2: Pages
    // 3: Page 1 (if >=1 page)
    // 4: Font F1 (/Helvetica)
    // 5: Font F2 (/Helvetica-Bold)
    // 6: Content 1
    // 7+: Additional pairs (Page k, Content k)
    var numPages = pageStreams.length;
    var pageObjIds = [3];
    var contentObjIds = [6];
    var nextId = 7;

    for (var p = 1; p < numPages; p++) {
      pageObjIds.push(nextId++);
      contentObjIds.push(nextId++);
    }

    var totalObjects = nextId - 1;
    var objects = new Array(totalObjects + 1);

    objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objects[2] = '<< /Type /Pages /Kids [' + pageObjIds.map(function (id) { return id + ' 0 R'; }).join(' ') + '] /Count ' + numPages + ' >>';
    objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    objects[5] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';

    for (var idx = 0; idx < numPages; idx++) {
      var pId = pageObjIds[idx];
      var cId = contentObjIds[idx];
      var streamText = pageStreams[idx].join('\n') + '\n';
      var streamBytes = encoder.encode(streamText);

      objects[pId] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents ' + cId + ' 0 R >>';
      objects[cId] = '<< /Length ' + streamBytes.length + ' >>\nstream\n' + streamText + 'endstream';
    }

    var chunks = [];
    var byteOffset = 0;

    function pushStr(str) {
      var bytes = encoder.encode(str);
      chunks.push(bytes);
      byteOffset += bytes.length;
    }

    pushStr('%PDF-1.4\n');

    var offsets = new Array(totalObjects + 1);
    for (var objId = 1; objId <= totalObjects; objId++) {
      offsets[objId] = byteOffset;
      pushStr(objId + ' 0 obj\n' + objects[objId] + '\nendobj\n');
    }

    var xrefOffset = byteOffset;
    pushStr('xref\n');
    pushStr('0 ' + (totalObjects + 1) + '\n');
    pushStr('0000000000 65535 f \n');
    for (var i = 1; i <= totalObjects; i++) {
      var pad = String(offsets[i]);
      while (pad.length < 10) pad = '0' + pad;
      pushStr(pad + ' 00000 n \n');
    }

    pushStr('trailer\n');
    pushStr('<< /Size ' + (totalObjects + 1) + ' /Root 1 0 R >>\n');
    pushStr('startxref\n');
    pushStr(xrefOffset + '\n');
    pushStr('%%EOF\n');

    var result = new Uint8Array(byteOffset);
    var pos = 0;
    for (var k = 0; k < chunks.length; k++) {
      result.set(chunks[k], pos);
      pos += chunks[k].length;
    }
    return result;
  }

  function buildPdfBytes(docSpec) {
    var spec = docSpec || {};
    var composer = createPageComposer(spec.bannerTitle || spec.title || 'HRMS Portal');

    // Top Navy Banner
    var bannerH = 66;
    var bannerBottom = composer.getY() - bannerH + 10;
    composer.drawRect(MARGIN_L, bannerBottom, CONTENT_W, bannerH, [0.118, 0.227, 0.541], null, 0);
    composer.drawText(MARGIN_L + 16, bannerBottom + 44, spec.entityName || 'NexaTech Cloud Systems Pvt. Ltd.', 'F2', 13, [1, 1, 1]);
    composer.drawText(MARGIN_L + 16, bannerBottom + 27, spec.entityMeta || 'Enterprise Human Resources & Statutory Operations', 'F1', 8.5, [0.82, 0.90, 0.99]);
    composer.drawText(MARGIN_L + 16, bannerBottom + 10, spec.bannerTitle || spec.title || 'OFFICIAL DOCUMENT', 'F2', 11, [0.99, 0.88, 0.45]);

    if (spec.docBadge) {
      var badgeW = Math.min(165, Math.max(95, estimateTextWidth(spec.docBadge, 8.5, true) + 18));
      var badgeX = PAGE_W - MARGIN_R - badgeW - 12;
      composer.drawRect(badgeX, bannerBottom + 22, badgeW, 22, [0.859, 0.918, 0.996], null, 0);
      composer.drawText(badgeX + 9, bannerBottom + 29, spec.docBadge, 'F2', 8.5, [0.118, 0.227, 0.541]);
    }

    composer.setY(bannerBottom - 16);

    // Optional subtitle / ref bar
    if (spec.subtitle) {
      composer.ensureSpace(22);
      composer.drawText(MARGIN_L, composer.getY(), spec.subtitle, 'F1', 9.5, [0.28, 0.34, 0.42]);
      composer.advanceY(16);
    }

    // Metadata key-value grid
    if (Array.isArray(spec.metaRows) && spec.metaRows.length > 0) {
      var rowPairCount = Math.ceil(spec.metaRows.length / 2);
      var boxH = rowPairCount * 22 + 12;
      composer.ensureSpace(boxH + 8);
      var boxBottom = composer.getY() - boxH + 8;
      composer.drawRect(MARGIN_L, boxBottom, CONTENT_W, boxH, [0.973, 0.980, 0.988], [0.886, 0.910, 0.941], 0.75);

      var cursorY = composer.getY() - 10;
      for (var m = 0; m < spec.metaRows.length; m += 2) {
        var left = spec.metaRows[m];
        var right = spec.metaRows[m + 1];
        if (left) {
          composer.drawText(MARGIN_L + 10, cursorY, (left.label || '') + ':', 'F2', 8.5, [0.35, 0.42, 0.52]);
          composer.drawText(MARGIN_L + 98, cursorY, left.value || '-', 'F1', 8.5, [0.06, 0.09, 0.16]);
        }
        if (right) {
          var midX = MARGIN_L + CONTENT_W / 2 + 6;
          composer.drawText(midX, cursorY, (right.label || '') + ':', 'F2', 8.5, [0.35, 0.42, 0.52]);
          composer.drawText(midX + 92, cursorY, right.value || '-', 'F1', 8.5, [0.06, 0.09, 0.16]);
        }
        cursorY -= 21;
      }
      composer.setY(boxBottom - 14);
    }

    // Render Sections
    var sections = Array.isArray(spec.sections) ? spec.sections : [];
    for (var s = 0; s < sections.length; s++) {
      var sec = sections[s];
      if (!sec) continue;

      if (sec.type === 'spacer') {
        composer.advanceY(sec.height || 10);
        continue;
      }

      if (sec.type === 'heading') {
        composer.ensureSpace(26);
        composer.drawText(MARGIN_L, composer.getY(), sec.text || '', 'F2', 11, [0.118, 0.227, 0.541]);
        composer.drawLine(MARGIN_L, composer.getY() - 4, PAGE_W - MARGIN_R, composer.getY() - 4, [0.85, 0.89, 0.95], 0.85);
        composer.advanceY(18);
        continue;
      }

      if (sec.type === 'paragraph') {
        var fs = sec.fontSize || 9.5;
        var isBold = !!sec.bold;
        var lines = wrapText(sec.text || '', CONTENT_W, fs, isBold);
        var lh = fs + 4;
        for (var l = 0; l < lines.length; l++) {
          composer.ensureSpace(lh + 2);
          if (lines[l]) {
            composer.drawText(MARGIN_L, composer.getY(), lines[l], isBold ? 'F2' : 'F1', fs, sec.rgb || [0.12, 0.16, 0.23]);
          }
          composer.advanceY(lh);
        }
        composer.advanceY(4);
        continue;
      }

      if (sec.type === 'keyValues' && Array.isArray(sec.rows)) {
        for (var kv = 0; kv < sec.rows.length; kv++) {
          var row = sec.rows[kv];
          var valLines = wrapText(row.value || '-', CONTENT_W - 140, 9, false);
          var needed = Math.max(16, valLines.length * 13 + 3);
          composer.ensureSpace(needed);
          composer.drawText(MARGIN_L + 4, composer.getY(), (row.label || '') + ':', 'F2', 9, [0.28, 0.34, 0.44]);
          for (var vl = 0; vl < valLines.length; vl++) {
            composer.drawText(MARGIN_L + 145, composer.getY() - vl * 13, valLines[vl], 'F1', 9, [0.06, 0.09, 0.16]);
          }
          composer.advanceY(needed);
        }
        composer.advanceY(4);
        continue;
      }

      if (sec.type === 'table' && Array.isArray(sec.headers)) {
        var cols = sec.headers.length;
        var widths = sec.colWidths;
        if (!Array.isArray(widths) || widths.length !== cols) {
          widths = [];
          var evenW = CONTENT_W / cols;
          for (var cw = 0; cw < cols; cw++) widths.push(evenW);
        }

        function drawTableHeader() {
          composer.ensureSpace(24);
          var hdrBottom = composer.getY() - 20;
          composer.drawRect(MARGIN_L, hdrBottom, CONTENT_W, 20, [0.118, 0.227, 0.541], null, 0);
          var xPos = MARGIN_L + 6;
          for (var h = 0; h < cols; h++) {
            composer.drawText(xPos, hdrBottom + 6, sec.headers[h] || '', 'F2', 8.5, [1, 1, 1]);
            xPos += widths[h];
          }
          composer.setY(hdrBottom);
        }

        drawTableHeader();

        var tRows = Array.isArray(sec.rows) ? sec.rows : [];
        for (var r = 0; r < tRows.length; r++) {
          var cells = tRows[r] || [];
          var isLastHighlight = !!sec.highlightLastRow && r === tRows.length - 1;
          var wrappedCells = [];
          var maxCellLines = 1;
          for (var c = 0; c < cols; c++) {
            var cLines = wrapText(cells[c] !== undefined ? cells[c] : '', widths[c] - 10, 8.5, isLastHighlight);
            wrappedCells.push(cLines);
            if (cLines.length > maxCellLines) maxCellLines = cLines.length;
          }
          var rowH = maxCellLines * 12 + 8;
          if (composer.getY() - rowH < BOTTOM_Y + 18) {
            composer.ensureSpace(rowH + 24);
            drawTableHeader();
          }

          var rowBottom = composer.getY() - rowH;
          var fill = isLastHighlight ? [0.859, 0.918, 0.996] : (r % 2 === 1 ? [0.973, 0.980, 0.988] : [1, 1, 1]);
          composer.drawRect(MARGIN_L, rowBottom, CONTENT_W, rowH, fill, [0.886, 0.910, 0.941], 0.5);

          var cellX = MARGIN_L + 6;
          for (var cc = 0; cc < cols; cc++) {
            var linesArr = wrappedCells[cc];
            for (var ln = 0; ln < linesArr.length; ln++) {
              composer.drawText(
                cellX,
                rowBottom + rowH - 13 - ln * 12,
                linesArr[ln],
                isLastHighlight ? 'F2' : 'F1',
                8.5,
                isLastHighlight ? [0.118, 0.227, 0.541] : [0.09, 0.13, 0.20]
              );
            }
            cellX += widths[cc];
          }
          composer.setY(rowBottom);
        }
        composer.advanceY(12);
        continue;
      }

      if (sec.type === 'signatures') {
        composer.ensureSpace(78);
        var sigTop = composer.getY() - 6;
        var boxW = (CONTENT_W - 20) / 2;
        var sigBottom = sigTop - 64;

        // Left signatory
        composer.drawRect(MARGIN_L, sigBottom, boxW, 64, [0.984, 0.988, 0.996], [0.85, 0.88, 0.92], 0.6);
        composer.drawText(MARGIN_L + 10, sigBottom + 48, (sec.left && sec.left.title) || 'Authorized HR Signatory', 'F2', 8.5, [0.118, 0.227, 0.541]);
        composer.drawLine(MARGIN_L + 10, sigBottom + 26, MARGIN_L + boxW - 14, sigBottom + 26, [0.75, 0.80, 0.86], 0.6);
        composer.drawText(MARGIN_L + 10, sigBottom + 14, (sec.left && sec.left.name) || 'Kavitha Sundaram', 'F2', 9, [0.06, 0.09, 0.16]);
        composer.drawText(MARGIN_L + 10, sigBottom + 4, (sec.left && sec.left.role) || 'Head - Human Resources', 'F1', 8, [0.39, 0.45, 0.55]);

        // Right signatory
        var rightX = MARGIN_L + boxW + 20;
        composer.drawRect(rightX, sigBottom, boxW, 64, [0.984, 0.988, 0.996], [0.85, 0.88, 0.92], 0.6);
        composer.drawText(rightX + 10, sigBottom + 48, (sec.right && sec.right.title) || 'Candidate / Employee Acceptance', 'F2', 8.5, [0.118, 0.227, 0.541]);
        composer.drawLine(rightX + 10, sigBottom + 26, rightX + boxW - 14, sigBottom + 26, [0.75, 0.80, 0.86], 0.6);
        composer.drawText(rightX + 10, sigBottom + 14, (sec.right && sec.right.name) || 'Signature & Date', 'F2', 9, [0.06, 0.09, 0.16]);
        composer.drawText(rightX + 10, sigBottom + 4, (sec.right && sec.right.role) || 'Aadhaar / Enterprise e-Sign Ready', 'F1', 8, [0.39, 0.45, 0.55]);

        composer.setY(sigBottom - 12);
      }
    }

    composer.finalizeFooters(spec.footerText || 'WORM Compliance Sealed | HRMS Portal');
    return assemblePdf14(composer.pages);
  }

  function formatInrPlain(amount) {
    var num = Math.round(Number(amount) || 0);
    return 'INR ' + num.toLocaleString('en-IN');
  }

  function parseCtcAnnual(raw) {
    if (typeof raw === 'number' && !isNaN(raw)) return raw;
    var s = String(raw || '');
    var m = s.match(/([\d.]+)\s*LPA/i);
    if (m) return Math.round(parseFloat(m[1]) * 100000);
    var digits = parseFloat(s.replace(/[^0-9.]/g, ''));
    if (!isNaN(digits) && digits > 0) {
      return digits < 500 ? Math.round(digits * 100000) : Math.round(digits);
    }
    return 2400000;
  }

  function resolveEntityMeta(entityName) {
    var D = typeof window !== 'undefined' && window.HRMS_DATA;
    var list = (D && D.meta && D.meta.entities) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].name === entityName || list[i].id === entityName) {
        return list[i];
      }
    }
    return {
      id: 'ENT-01',
      name: entityName || 'NexaTech Cloud Systems Pvt. Ltd.',
      tan: 'BLRN12345A',
      epfoCode: 'BG/BNG/0048219'
    };
  }

  function safeFileSlug(str) {
    return sanitizeWinAnsi(str || 'Document')
      .trim()
      .replace(/[^A-Za-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  function makeBlob(bytes, mime) {
    if (typeof Blob !== 'undefined') {
      return new Blob([bytes], { type: mime || 'application/pdf' });
    }
    return null;
  }

  function generateOfferLetterPdf(params) {
    var p = params || {};
    var candName = p.candidateName || 'Aarav Sharma';
    var candId = p.candidateId || 'CAN-9012';
    var role = p.designation || p.role || 'Senior Java / Spring Boot Microservices Engineer';
    var department = p.department || 'Cloud Platform Engineering';
    var location = p.location || 'Bengaluru (Hybrid)';
    var joiningDate = p.joiningDate || p.proposedJoiningDate || '2027-01-11';
    var issueDate = p.issueDate || '2026-12-09';
    var batchId = p.batchId || 'DOC-PKT-2026-301';
    var entityObj = resolveEntityMeta(p.entity);
    var annualCtc = parseCtcAnnual(p.ctcAnnual || p.expectedCtc || 2750000);

    var basic = Math.round(annualCtc * 0.50);
    var hra = Math.round(annualCtc * 0.25);
    var epf = Math.round(annualCtc * 0.06);
    var bonus = Math.round(annualCtc * 0.05);
    var special = annualCtc - basic - hra - epf - bonus;
    var wormHash = p.wormHash || 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

    var bytes = buildPdfBytes({
      entityName: entityObj.name,
      entityMeta: 'TAN: ' + entityObj.tan + '  |  EPFO Est.: ' + entityObj.epfoCode + '  |  IT & Product Engineering',
      bannerTitle: 'OFFER LETTER',
      docBadge: 'CONFIDENTIAL OFFER',
      subtitle: 'Reference: ' + batchId + '   |   Issue Date: ' + issueDate + '   |   Candidate ID: ' + candId,
      metaRows: [
        { label: 'Candidate Name', value: candName },
        { label: 'Candidate ID', value: candId },
        { label: 'Designation', value: role },
        { label: 'Department', value: department },
        { label: 'Work Location', value: location },
        { label: 'Joining Date', value: joiningDate }
      ],
      sections: [
        {
          type: 'paragraph',
          text: 'Dear ' + candName + ',\n\nWe are pleased to extend an offer of employment with ' + entityObj.name + ' as "' + role + '" in the ' + department + ' division based at ' + location + '. Your proposed date of joining is ' + joiningDate + '.'
        },
        { type: 'heading', text: '1. Annual Compensation & Benefits Breakdown' },
        {
          type: 'table',
          headers: ['Compensation Component', 'Monthly (INR)', 'Annual (INR)'],
          colWidths: [265.28, 120, 120],
          highlightLastRow: true,
          rows: [
            ['Basic Salary (50%)', formatInrPlain(basic / 12), formatInrPlain(basic)],
            ['House Rent Allowance (HRA)', formatInrPlain(hra / 12), formatInrPlain(hra)],
            ['Special & Flexible Allowance', formatInrPlain(special / 12), formatInrPlain(special)],
            ['Employer EPF Contribution', formatInrPlain(epf / 12), formatInrPlain(epf)],
            ['Annual Performance Bonus (Target)', formatInrPlain(bonus / 12), formatInrPlain(bonus)],
            ['Total Annual Cost to Company (CTC)', formatInrPlain(annualCtc / 12), formatInrPlain(annualCtc)]
          ]
        },
        { type: 'heading', text: '2. Pre-Onboarding & Background Verification Contingency' },
        {
          type: 'paragraph',
          text: 'This Offer Letter is contingent upon successful completion of pre-onboarding Background Verification (BGV) covering identity (PAN/Aadhaar), academic credentials, prior employment EPFO UAN verification, and 4-Eyes Risk & Compliance clearance. Any material discrepancy may result in revocation of this offer.'
        },
        { type: 'heading', text: '3. e-Sign & Immutable WORM Verification' },
        {
          type: 'paragraph',
          text: 'Document Packet: ' + batchId + ' | WORM SHA-256 Checksum: ' + wormHash + '. Acceptance via Aadhaar / Enterprise e-Sign seals this offer under WORM Object Lock.'
        },
        {
          type: 'signatures',
          left: {
            title: 'Authorized HR Signatory',
            name: p.signatoryName || 'Kavitha Sundaram',
            role: p.signatoryTitle || 'Head of Human Resources, ' + entityObj.name
          },
          right: {
            title: 'Candidate Acceptance',
            name: candName + ' (' + candId + ')',
            role: 'Accepted via e-Sign / Date'
          }
        }
      ],
      footerText: 'Offer Letter | ' + batchId + ' | SHA-256: ' + wormHash.slice(0, 20) + '...'
    });

    var filename = 'Offer_Letter_' + safeFileSlug(candId) + '_' + safeFileSlug(candName) + '.pdf';
    return {
      filename: filename,
      bytes: bytes,
      blob: makeBlob(bytes, 'application/pdf'),
      docType: 'OFFER_LETTER'
    };
  }

  function generateAppointmentLetterPdf(params) {
    var p = params || {};
    var candName = p.candidateName || p.empName || 'Aarav Sharma';
    var candId = p.candidateId || p.empId || 'CAN-9012';
    var role = p.designation || p.role || 'Senior Java / Spring Boot Microservices Engineer';
    var department = p.department || 'Cloud Platform Engineering';
    var location = p.location || 'Bengaluru (Hybrid)';
    var effectiveDate = p.effectiveDate || p.joiningDate || '2027-01-11';
    var issueDate = p.issueDate || '2026-12-09';
    var batchId = p.batchId || 'DOC-PKT-2026-301';
    var entityObj = resolveEntityMeta(p.entity);
    var annualCtc = parseCtcAnnual(p.ctcAnnual || p.expectedCtc || 2750000);
    var wormHash = p.wormHash || 'd4735e3a265e16eee03f59718b9b5d03019c07d8b6c51f90da3a666eec13ab35';

    var bytes = buildPdfBytes({
      entityName: entityObj.name,
      entityMeta: 'TAN: ' + entityObj.tan + '  |  EPFO Code: ' + entityObj.epfoCode + '  |  Regd. Software Enterprise',
      bannerTitle: 'APPOINTMENT LETTER',
      docBadge: 'FORMAL APPOINTMENT',
      subtitle: 'Ref: ' + batchId + '   |   Issue Date: ' + issueDate + '   |   Effective Date: ' + effectiveDate,
      metaRows: [
        { label: 'Employee Name', value: candName },
        { label: 'Employee / Ref ID', value: candId },
        { label: 'Designation', value: role },
        { label: 'Department', value: department },
        { label: 'Work Location', value: location },
        { label: 'Annual CTC', value: formatInrPlain(annualCtc) }
      ],
      sections: [
        {
          type: 'paragraph',
          text: 'Dear ' + candName + ',\n\nPursuant to your acceptance of our offer and completion of initial pre-onboarding formalities, ' + entityObj.name + ' is pleased to formally appoint you to the position of "' + role + '" effective ' + effectiveDate + ', governed by the terms and statutory policies set forth below.'
        },
        { type: 'heading', text: '1. Probation, Confirmation & Working Hours' },
        {
          type: 'paragraph',
          text: 'You will be on probation for a period of six (6) months from your effective date of joining. Upon satisfactory performance evaluation by your Reporting Manager and People Operations, your appointment will be confirmed in writing. Standard IST working hours apply along with shift/project allocation schedules.'
        },
        { type: 'heading', text: '2. Compensation & Statutory Compliance (EPFO / PT / TDS)' },
        {
          type: 'paragraph',
          text: 'Your Annual CTC of ' + formatInrPlain(annualCtc) + ' is subject to mandatory statutory deductions including Employee Provident Fund (EPF at 12% under Est. ' + entityObj.epfoCode + '), Professional Tax (PT), and Income Tax TDS under Section 192 (TAN: ' + entityObj.tan + ') as per your elected New or Old Tax Regime.'
        },
        { type: 'heading', text: '3. Confidentiality, IP Assignment & Code of Conduct' },
        {
          type: 'paragraph',
          text: 'All software code, architectures, product designs, documentation, and inventions created during your employment belong exclusively to ' + entityObj.name + '. You shall comply with the DPDP Act 2023 data privacy policy, strict PII handling guidelines, and Information Security Code of Conduct.'
        },
        { type: 'heading', text: '4. Notice Period & Separation Terms' },
        {
          type: 'paragraph',
          text: 'Post-confirmation, either party may terminate employment by giving sixty (60) days written notice or payment in lieu thereof subject to business continuity approval and IT/Admin asset clearance prior to Full & Final (FnF) settlement.'
        },
        {
          type: 'signatures',
          left: {
            title: 'Authorized Signatory',
            name: p.signatoryName || 'Kavitha Sundaram',
            role: p.signatoryTitle || 'Head of Human Resources, ' + entityObj.name
          },
          right: {
            title: 'Employee Acknowledgment',
            name: candName + ' (' + candId + ')',
            role: 'Signed & Sealed in WORM Vault'
          }
        }
      ],
      footerText: 'Appointment Letter | ' + batchId + ' | SHA-256: ' + wormHash.slice(0, 20) + '...'
    });

    var filename = 'Appointment_Letter_' + safeFileSlug(candId) + '_' + safeFileSlug(candName) + '.pdf';
    return {
      filename: filename,
      bytes: bytes,
      blob: makeBlob(bytes, 'application/pdf'),
      docType: 'APPOINTMENT_LETTER'
    };
  }

  function generateBgvReportPdf(bgvCase) {
    var c = bgvCase || {};
    var checks = Array.isArray(c.checks) ? c.checks : [];
    var tableRows = checks.map(function (chk) {
      return [chk.name || '-', chk.status || '-', chk.remark || '-'];
    });
    if (tableRows.length === 0) {
      tableRows.push(['Verification Checks', c.overallStatus || 'IN_PROGRESS', 'Pending vendor update']);
    }

    var bytes = buildPdfBytes({
      entityName: 'NexaTech Cloud Systems Pvt. Ltd.',
      entityMeta: 'S3 Object Lock WORM Vault  |  bgv-service Compliance Artifact',
      bannerTitle: 'BACKGROUND VERIFICATION (BGV) REPORT',
      docBadge: 'STATUS: ' + (c.overallStatus || 'IN_PROGRESS'),
      subtitle: 'Case ID: ' + (c.caseId || 'BGV-CASE') + '   |   Vendor: ' + (c.vendor || 'AuthBridge') + '   |   Updated: ' + (c.updatedAt || 'Latest'),
      metaRows: [
        { label: 'Candidate Name', value: c.candidateName || '-' },
        { label: 'Candidate ID', value: c.candidateId || '-' },
        { label: 'Vendor Ref', value: c.vendorRef || '-' },
        { label: 'SLA Window', value: c.slaDays || '7 days' },
        { label: 'WORM Doc ID', value: c.wormDocId || '-' },
        { label: 'Overall Result', value: c.overallStatus || '-' }
      ],
      sections: [
        { type: 'heading', text: '1. Verification Component Breakdown' },
        {
          type: 'table',
          headers: ['Verification Component', 'Status', 'Vendor Audit Remark'],
          colWidths: [195, 90, 220.28],
          rows: tableRows
        },
        { type: 'heading', text: '2. Cryptographic WORM Integrity Proof' },
        {
          type: 'paragraph',
          text: 'WORM Object ID: ' + (c.wormDocId || 'N/A') + '\nSHA-256 Checksum: ' + (c.sha256 || 'N/A') + '\nThis report is preserved in append-only immutable compliance storage.'
        }
      ],
      footerText: 'BGV WORM Report | ' + (c.caseId || 'BGV') + ' | SHA-256: ' + String(c.sha256 || '').slice(0, 20)
    });

    var filename = 'BGV_Report_' + safeFileSlug(c.caseId || 'CASE') + '_' + safeFileSlug(c.candidateName || 'Candidate') + '.pdf';
    return {
      filename: filename,
      bytes: bytes,
      blob: makeBlob(bytes, 'application/pdf'),
      docType: 'BGV_REPORT'
    };
  }

  function generateForm16Pdf(emp, payslipOpt) {
    var e = emp || {};
    var p = payslipOpt || {};
    var fy = p.financialYear || p.payslipYear || 'FY 2026-27';
    var regime = (p.taxRegime || p.payslipRegime || 'NEW').toUpperCase();
    var basic = Number(p.basic) || 75000;
    var hra = Number(p.hra) || 30000;
    var special = Number(p.special) || 42500;
    var bonus = Number(p.bonus) || 12500;
    var grossMonth = Number(p.grossINR) || (basic + hra + special + bonus);
    var epfMonth = Number(p.epf) || 9000;
    var ptMonth = Number(p.pt) || 200;
    var tdsMonth = regime === 'OLD' ? (Number(p.tdsOld) || 21400) : (Number(p.tdsNew) || 16800);

    var annualGross = grossMonth * 12;
    var annualEpf = epfMonth * 12;
    var annualPt = ptMonth * 12;
    var annualTds = tdsMonth * 12;
    var stdDed = 75000;
    var taxableIncome = Math.max(0, annualGross - stdDed - annualPt);

    var entityObj = resolveEntityMeta(e.entity);

    var bytes = buildPdfBytes({
      entityName: entityObj.name,
      entityMeta: 'TRACES Form 16 Part A & B Summary  |  Employer TAN: ' + (e.tan || entityObj.tan),
      bannerTitle: 'FORM 16 — CERTIFICATE UNDER SECTION 203 (TDS)',
      docBadge: fy,
      subtitle: 'Assessment Year: ' + (fy === 'FY 2025-26' ? 'AY 2026-27' : 'AY 2027-28') + '   |   Tax Regime: ' + regime + ' REGIME',
      metaRows: [
        { label: 'Employee Name', value: e.name || 'Ananya Deshmukh' },
        { label: 'Employee ID', value: e.empId || 'EMP-10042' },
        { label: 'Employee PAN', value: e.panFull || e.panMasked || 'ABCDE4821F' },
        { label: 'EPFO UAN', value: e.uanFull || e.uanMasked || '100987654821' },
        { label: 'Employer TAN', value: e.tan || entityObj.tan },
        { label: 'Latest Month', value: p.month || p.payslipMonth || 'November 2026' }
      ],
      sections: [
        { type: 'heading', text: 'Part A & B — Annualized Salary & Tax Deduction Summary' },
        {
          type: 'table',
          headers: ['Particulars (Sec 192 / 115BAC)', 'Monthly (INR)', 'Annualized (INR)'],
          colWidths: [265.28, 120, 120],
          highlightLastRow: true,
          rows: [
            ['Gross Salary (Basic + HRA + Allowances + Bonus)', formatInrPlain(grossMonth), formatInrPlain(annualGross)],
            ['Standard Deduction u/s 16(ia)', formatInrPlain(stdDed / 12), formatInrPlain(stdDed)],
            ['Professional Tax u/s 16(iii)', formatInrPlain(ptMonth), formatInrPlain(annualPt)],
            ['EPF Employee Contribution (12%)', formatInrPlain(epfMonth), formatInrPlain(annualEpf)],
            ['Net Taxable Salary Income', formatInrPlain(taxableIncome / 12), formatInrPlain(taxableIncome)],
            ['Total Income Tax Deducted at Source (TDS)', formatInrPlain(tdsMonth), formatInrPlain(annualTds)]
          ]
        },
        {
          type: 'paragraph',
          text: 'Verified and digitally signed via TRACES / payroll-statutory-service for ' + (e.name || 'Employee') + ' (' + (e.empId || 'EMP') + ').'
        }
      ],
      footerText: 'TRACES Form 16 | TAN: ' + (e.tan || entityObj.tan) + ' | ' + fy
    });

    var filename = 'Form16_' + safeFileSlug(e.empId || 'EMP') + '_' + safeFileSlug(fy) + '.pdf';
    return {
      filename: filename,
      bytes: bytes,
      blob: makeBlob(bytes, 'application/pdf'),
      docType: 'FORM_16'
    };
  }

  function inferDocType(filename, explicitDocType) {
    if (explicitDocType) return explicitDocType;
    var f = String(filename || '').toLowerCase();
    if (f.indexOf('offer') !== -1) return 'OFFER_LETTER';
    if (f.indexOf('appointment') !== -1) return 'APPOINTMENT_LETTER';
    if (f.indexOf('bgv') !== -1) return 'BGV_REPORT';
    if (f.indexOf('form16') !== -1) return 'FORM_16';
    return 'PDF_DOCUMENT';
  }

  function triggerBrowserDownload(blob, filename) {
    if (typeof document === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
      return;
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 5000);
  }

  function downloadPdf(filename, bytes, docTypeOpt) {
    var safeName = filename || 'HRMS_Document.pdf';
    var uint8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
    var blob = makeBlob(uint8, 'application/pdf');
    if (blob) {
      triggerBrowserDownload(blob, safeName);
    }
    var magic = '';
    for (var i = 0; i < Math.min(8, uint8.length); i++) {
      magic += String.fromCharCode(uint8[i]);
    }
    api._lastGenerated = {
      filename: safeName,
      byteLength: uint8.byteLength,
      magic: magic.slice(0, 8),
      docType: inferDocType(safeName, docTypeOpt),
      timestamp: new Date().toISOString()
    };
    return api._lastGenerated;
  }

  function downloadTextFile(filename, content, mimeType) {
    var safeName = filename || 'export.txt';
    var blob = makeBlob(String(content || ''), mimeType || 'text/plain;charset=utf-8');
    if (blob) {
      triggerBrowserDownload(blob, safeName);
    }
    api._lastTextDownload = {
      filename: safeName,
      mimeType: mimeType || 'text/plain;charset=utf-8',
      byteLength: encoder.encode(String(content || '')).byteLength,
      timestamp: new Date().toISOString()
    };
    return api._lastTextDownload;
  }

  var api = {
    _lastGenerated: null,
    _lastTextDownload: null,
    buildPdfBytes: buildPdfBytes,
    generateOfferLetterPdf: generateOfferLetterPdf,
    generateAppointmentLetterPdf: generateAppointmentLetterPdf,
    generateBgvReportPdf: generateBgvReportPdf,
    generateForm16Pdf: generateForm16Pdf,
    downloadPdf: downloadPdf,
    downloadTextFile: downloadTextFile
  };

  if (typeof window !== 'undefined') {
    window.HRMS_PDF = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
