/* ============================================================================
 * NexaTech Enterprise HRMS Portal — Operational & Compliance Screens (SCR-06..SCR-15)
 * Registers window.HRMS_SCREENS_OPS and interactive handlers on window.hrmsOps
 * ============================================================================ */
(function () {
  'use strict';

  // --------------------------------------------------------------------------
  // Helpers & Safe Accessors
  // --------------------------------------------------------------------------
  function getApp() {
    return window.HRMS_APP || {
      state: {
        currentRole: 'ROLE_SUPER_ADMIN',
        authenticatedRole: 'ROLE_SUPER_ADMIN',
        currentScreen: 'SCR-06',
        activeRole: 'ROLE_SUPER_ADMIN',
        activeScreen: 'SCR-06',
        userEmail: 'karthik.s@nexatech.in',
        userProfiles: {}
      },
      toast: function (msg) { console.log('[HRMS Toast]', msg); },
      openMakerChecker: function (opts) {
        if (opts && typeof opts.onConfirm === 'function') {
          opts.onConfirm(opts.justification || 'Approved via Maker-Checker');
        }
      },
      openPiiUnmask: function (opts) {
        if (opts && typeof opts.onUnmask === 'function') opts.onUnmask();
      },
      notifyChange: function () {},
      badge: null,
      render: function () {},
      hasRole: function () { return true; }
    };
  }

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatINR(num) {
    var n = Number(num) || 0;
    return '₹' + n.toLocaleString('en-IN');
  }

  function badge(label, tone) {
    var app = getApp();
    if (typeof app.badge === 'function' && !tone) {
      return app.badge(label);
    }
    var map = {
      green: 'bg-[#DCFCE7] text-[#15803D] border-[#15803D]/20',
      amber: 'bg-[#FEF3C7] text-[#B45309] border-[#B45309]/20',
      red: 'bg-[#FEE2E2] text-[#B91C1C] border-[#B91C1C]/20',
      navy: 'bg-[#DBEAFE] text-[#1E3A8A] border-[#1E3A8A]/20',
      slate: 'bg-slate-100 text-slate-700 border-slate-200'
    };
    var cls = map[tone] || map.slate;
    return '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ' + cls + '">' + esc(String(label || '').replace(/_/g, ' ')) + '</span>';
  }

  function inferTone(status) {
    var s = String(status || '').toUpperCase();
    if (/GREEN|APPROVED|CLEAR|SIGNED|COMPLETED|BILLABLE|SYNCED|PASS|SUCCESS|VERIFIED|ACTIVE|FILED|GENERATED/.test(s)) return 'green';
    if (/RED|REJECT|FAIL|DUPLICATE|ERROR|CRITICAL|EXPIRED/.test(s)) return 'red';
    if (/AMBER|PENDING|REVIEW|EXCEPTION|BENCH|PROGRESS|WARN|PROCESSING|SCHEDULED/.test(s)) return 'amber';
    return 'navy';
  }

  function nowIst() {
    var d = new Date();
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' +
      pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + ' IST';
  }

  function todayIsoDate() {
    var d = new Date();
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function genHex(len) {
    var chars = '0123456789abcdef';
    var out = '';
    for (var i = 0; i < len; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  function getActorInfo(D, app) {
    var st = (app && app.state) || {};
    var roleKey = st.authenticatedRole || st.currentRole || st.activeRole || 'ROLE_SUPER_ADMIN';
    var rolesMap = (D && D.roles) || {};
    var baseRole = rolesMap[roleKey] || rolesMap[st.currentRole] || {};
    var profiles = st.userProfiles || {};
    var roleObj = (baseRole.empId && profiles[baseRole.empId])
      ? Object.assign({}, baseRole, profiles[baseRole.empId])
      : baseRole;

    var name = roleObj.user || 'Karthik Subramanian';
    var empId = roleObj.empId || 'EMP-10001';
    var email = roleObj.email || st.userEmail || 'karthik.s@nexatech.in';
    return {
      roleKey: roleKey,
      roleObj: roleObj,
      name: name,
      empId: empId,
      email: email,
      actorLabel: name + ' (' + empId + ')'
    };
  }

  function pushAudit(service, action, entityId, outcome, actorOverride) {
    var D = ensureOpsData();
    var app = getApp();
    var actorInfo = getActorInfo(D, app);
    D.auditLogs.unshift({
      id: 'AUD-' + Math.floor(100000 + Math.random() * 899999),
      timestamp: nowIst(),
      actor: actorOverride || actorInfo.actorLabel,
      role: actorInfo.roleKey,
      service: service || 'portal-ops',
      action: action || 'ACTION',
      entityId: entityId || 'N/A',
      outcome: outcome || 'SUCCESS',
      trace_id: 'tr-' + genHex(8) + '-' + genHex(4) + '-' + genHex(4),
      sha256_checksum: genHex(64)
    });
  }

  function notify(title, message, screenId, emailSubject) {
    var app = getApp();
    if (typeof app.notifyChange === 'function') {
      app.notifyChange({
        title: title,
        message: message,
        screenId: screenId,
        emailSubject: emailSubject || ('[HRMS Portal] ' + title)
      });
    }
  }

  function csvCell(val) {
    var s = String(val === null || val === undefined ? '' : val);
    if (/[",\r\n]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  // --------------------------------------------------------------------------
  // Canonical Data Initialization / Non-Destructive Fallback
  // --------------------------------------------------------------------------
  function ensureOpsData() {
    var D = window.HRMS_DATA = window.HRMS_DATA || {};

    if (!D.meta || !Array.isArray(D.meta.entities) || D.meta.entities.length === 0) {
      D.meta = D.meta || {};
      D.meta.orgName = D.meta.orgName || 'NexaTech Enterprise HRMS';
      D.meta.entities = [
        { id: 'ENT-01', name: 'NexaTech Cloud Systems Pvt. Ltd.', code: 'IN-NTC-01', tan: 'BLRN12345A', epfoCode: 'BG/BNG/0048219' },
        { id: 'ENT-02', name: 'NexaTech Digital Solutions LLP', code: 'IN-NTD-02', tan: 'HYDN98765B', epfoCode: 'AP/HYD/0091422' }
      ];
    }

    if (!Array.isArray(D.candidates) || D.candidates.length === 0) {
      D.candidates = [
        {
          id: 'CAN-9012',
          name: 'Aarav Sharma',
          email: 'aarav.sharma@gmail.com',
          reqId: 'REQ-2026-041',
          reqTitle: 'Senior Java / Spring Boot Microservices Engineer',
          department: 'Core Cloud Platform',
          location: 'Bengaluru (Hybrid)',
          expectedCtc: '₹27.5 LPA',
          proposedJoiningDate: '2027-01-11'
        }
      ];
    }

    if (!D.opsUi) {
      D.opsUi = {
        selectedRiskId: null,
        riskJustifications: {},
        selectedBgvId: null,
        selectedEmployeeId: null,
        docCandidateId: (D.candidates[0] && D.candidates[0].id) || 'CAN-9012',
        docEntityName: (D.meta.entities[0] && D.meta.entities[0].name) || 'NexaTech Cloud Systems Pvt. Ltd.',
        selectedVaultBatchId: null,
        unmaskedPii: {},
        payrollRunning: false,
        payrollProgress: 100,
        payrollStage: 'COMPLETED',
        payslipYear: 'FY 2026-27',
        payslipMonth: 'November 2026',
        payslipRegime: null,
        auditSearch: '',
        auditService: 'ALL',
        auditOutcome: 'ALL'
      };
    }

    if (!Array.isArray(D.riskQueue)) D.riskQueue = [];
    if (!Array.isArray(D.bgvCases)) D.bgvCases = [];
    if (!Array.isArray(D.docBatches)) D.docBatches = [];
    if (!Array.isArray(D.employees)) D.employees = [];
    if (!Array.isArray(D.payrollBatches)) D.payrollBatches = [];
    if (!Array.isArray(D.payslips)) D.payslips = [];
    if (!Array.isArray(D.timesheets)) D.timesheets = [];
    if (!Array.isArray(D.offboardingCases)) D.offboardingCases = [];
    if (!Array.isArray(D.cachePolicies)) D.cachePolicies = [];
    if (!Array.isArray(D.auditLogs)) D.auditLogs = [];

    if (!D.keycloakSync) {
      D.keycloakSync = {
        realm: 'hrms-enterprise',
        status: 'SYNCED',
        rolesCount: Object.keys(D.roles || {}).length || 10,
        lastSync: '2026-12-09 03:30:00 UTC'
      };
    }

    return D;
  }

  // --------------------------------------------------------------------------
  // SCR-06: Pre-Onboarding Risk, JD Match & Maker-Checker (/risk-audit/queue)
  // --------------------------------------------------------------------------
  function renderScr06() {
    var D = ensureOpsData();
    var queue = D.riskQueue;
    var pendingCount = queue.filter(function (q) {
      return q.status === 'PENDING_MAKER_CHECKER' || q.checkerStatus === 'PENDING_CHECKER';
    }).length;
    var dupPanCount = queue.filter(function (q) { return !!q.duplicatePanFlag; }).length;
    var avgMatch = Math.round(queue.reduce(function (acc, q) { return acc + (Number(q.jdMatchScore) || 0); }, 0) / (queue.length || 1));

    var cardsHtml = queue.map(function (item) {
      var score = Number(item.jdMatchScore) || 0;
      var barColor = score >= 80 ? 'bg-[#15803D]' : (score >= 60 ? 'bg-[#B45309]' : 'bg-[#B91C1C]');
      var matched = Array.isArray(item.matchedSkills) ? item.matchedSkills : [];
      var missing = Array.isArray(item.missingSkills) ? item.missingSkills : [];
      var justVal = D.opsUi.riskJustifications[item.id] !== undefined ? D.opsUi.riskJustifications[item.id] : (item.justification || '');
      var isDone = item.status !== 'PENDING_MAKER_CHECKER';

      return (
        '<div class="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">' +
          '<div class="flex flex-wrap items-start justify-between gap-3">' +
            '<div>' +
              '<div class="flex items-center gap-2 flex-wrap">' +
                '<span class="font-mono text-xs font-semibold text-[#1E3A8A] bg-[#DBEAFE] px-2 py-0.5 rounded">' + esc(item.id) + '</span>' +
                '<span class="font-mono text-xs text-slate-500">' + esc(item.candidateId) + '</span>' +
                '<span class="font-mono text-xs text-slate-500">Req: ' + esc(item.reqId) + '</span>' +
              '</div>' +
              '<h3 class="text-base font-bold text-slate-900 mt-1">' + esc(item.name) + ' <span class="font-normal text-slate-500">— ' + esc(item.role) + '</span></h3>' +
              (item.makerBy || item.checkerBy
                ? '<div class="text-[11px] text-slate-500 mt-0.5">Maker: ' + esc(item.makerBy || 'System') + (item.checkerBy ? ' · Checker: ' + esc(item.checkerBy) : '') + '</div>'
                : '') +
            '</div>' +
            '<div class="flex items-center gap-2 flex-wrap">' +
              (item.duplicatePanFlag ? badge('DUPLICATE PAN FLAG', 'red') : badge('PAN UNIQUE', 'green')) +
              badge(item.bgvException, inferTone(item.bgvException)) +
              badge(item.status, inferTone(item.status)) +
            '</div>' +
          '</div>' +

          (item.duplicatePanFlag
            ? '<div class="bg-[#FEE2E2] border border-[#B91C1C]/30 rounded-lg px-3 py-2 text-xs text-[#B91C1C] flex flex-wrap items-center justify-between gap-2">' +
                '<span><strong>Duplicate PAN Alert:</strong> Masked PAN <span class="font-mono font-semibold">' + esc(item.panMasked) + '</span> conflicts with <span class="font-mono font-semibold">' + esc(item.duplicateRef) + '</span></span>' +
                '<span class="font-semibold uppercase tracking-wide">Dual-Control Required</span>' +
              '</div>'
            : '') +

          '<div class="grid grid-cols-1 md:grid-cols-3 gap-4 items-center bg-[#F8FAFC] border border-slate-200 rounded-lg p-3.5">' +
            '<div>' +
              '<div class="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">' +
                '<span>JD-vs-Profile Match Score</span>' +
                '<span class="font-mono">' + score + '%</span>' +
              '</div>' +
              '<div class="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">' +
                '<div class="h-full ' + barColor + ' rounded-full" style="width:' + score + '%"></div>' +
              '</div>' +
            '</div>' +
            '<div>' +
              '<div class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Matched Skills</div>' +
              '<div class="flex flex-wrap gap-1">' +
                (matched.length
                  ? matched.map(function (s) { return '<span class="px-2 py-0.5 text-xs rounded bg-[#DCFCE7] text-[#15803D] font-medium">' + esc(s) + '</span>'; }).join('')
                  : '<span class="text-xs text-slate-400">None</span>') +
              '</div>' +
            '</div>' +
            '<div>' +
              '<div class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Missing / Gap Skills</div>' +
              '<div class="flex flex-wrap gap-1">' +
                (missing.length
                  ? missing.map(function (s) { return '<span class="px-2 py-0.5 text-xs rounded bg-[#FEF3C7] text-[#B45309] font-medium">' + esc(s) + '</span>'; }).join('')
                  : '<span class="text-xs text-slate-400">None</span>') +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="flex flex-col md:flex-row md:items-end gap-3">' +
            '<div class="flex-1">' +
              '<label class="block text-xs font-semibold text-slate-700 mb-1">Maker-Checker Audit Justification</label>' +
              '<input type="text" value="' + esc(justVal) + '" ' + (isDone ? 'disabled ' : '') +
                'oninput="window.hrmsOps.setRiskJustification(\'' + esc(item.id) + '\', this.value)" ' +
                'placeholder="Enter compliance rationale, exception waiver ref, or rejection reason..." ' +
                'class="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/30 disabled:bg-slate-50" />' +
            '</div>' +
            '<div class="flex items-center gap-2 shrink-0">' +
              '<button type="button" ' + (isDone ? 'disabled ' : '') + 'onclick="window.hrmsOps.actRisk(\'' + esc(item.id) + '\', \'APPROVED\')" ' +
                'class="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#15803D] text-white hover:opacity-90 disabled:opacity-40 cursor-pointer">Approve</button>' +
              '<button type="button" ' + (isDone ? 'disabled ' : '') + 'onclick="window.hrmsOps.actRisk(\'' + esc(item.id) + '\', \'EXCEPTION_GRANTED\')" ' +
                'class="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#B45309] text-white hover:opacity-90 disabled:opacity-40 cursor-pointer">Exception</button>' +
              '<button type="button" ' + (isDone ? 'disabled ' : '') + 'onclick="window.hrmsOps.actRisk(\'' + esc(item.id) + '\', \'REJECTED\')" ' +
                'class="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#B91C1C] text-white hover:opacity-90 disabled:opacity-40 cursor-pointer">Reject</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    return (
      '<div class="space-y-5">' +
        '<div class="flex flex-wrap items-center justify-between gap-3">' +
          '<p class="text-xs text-slate-500">Service: <span class="font-mono">risk-audit-service</span> · 4-Eyes compliance sign-off &amp; duplicate PAN screening</p>' +
          '<div class="flex items-center gap-2">' +
            badge('Dual-Control Maker-Checker Active', 'navy') +
          '</div>' +
        '</div>' +

        '<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">' +
          '<div class="bg-white border border-slate-200 rounded-xl p-4"><div class="text-xs text-slate-500 font-medium">Pending Maker-Checker</div><div class="text-2xl font-bold text-[#1E3A8A] mt-1">' + pendingCount + '</div></div>' +
          '<div class="bg-white border border-slate-200 rounded-xl p-4"><div class="text-xs text-slate-500 font-medium">Duplicate PAN Alerts</div><div class="text-2xl font-bold text-[#B91C1C] mt-1">' + dupPanCount + '</div></div>' +
          '<div class="bg-white border border-slate-200 rounded-xl p-4"><div class="text-xs text-slate-500 font-medium">Avg. JD-vs-Profile Match</div><div class="text-2xl font-bold text-[#15803D] mt-1">' + avgMatch + '%</div></div>' +
        '</div>' +

        '<div class="space-y-4">' + (cardsHtml || '<div class="bg-white border border-slate-200 rounded-xl p-6 text-center text-sm text-slate-500">No items in Risk Queue.</div>') + '</div>' +
      '</div>'
    );
  }

  // --------------------------------------------------------------------------
  // SCR-07: BGV Vendor Tracking & Report Viewer (WORM) (/bgv/cases)
  // --------------------------------------------------------------------------
  function renderScr07() {
    var D = ensureOpsData();
    var cases = D.bgvCases;
    var activeId = D.opsUi.selectedBgvId || (cases[0] && cases[0].caseId);
    var active = cases.find(function (c) { return c.caseId === activeId; }) || cases[0];

    if (!active) {
      return '<div class="bg-white border border-slate-200 rounded-xl p-6 text-center text-sm text-slate-500">No BGV cases found.</div>';
    }

    var selectorOptions = cases.map(function (c) {
      return '<option value="' + esc(c.caseId) + '"' + (c.caseId === active.caseId ? ' selected' : '') + '>' +
        esc(c.caseId + ' — ' + c.candidateName + ' (' + c.vendor + ' · ' + c.overallStatus + ')') +
      '</option>';
    }).join('');

    var checks = Array.isArray(active.checks) ? active.checks : [];
    var checksRows = checks.map(function (chk) {
      return (
        '<tr class="border-t border-slate-200">' +
          '<td class="py-3 px-4 text-sm font-medium text-slate-800">' + esc(chk.name) + '</td>' +
          '<td class="py-3 px-4">' + badge(chk.status, inferTone(chk.status)) + '</td>' +
          '<td class="py-3 px-4 text-xs text-slate-600">' + esc(chk.remark) + '</td>' +
        '</tr>'
      );
    }).join('');

    return (
      '<div class="space-y-5">' +
        '<div class="flex flex-wrap items-center justify-between gap-3">' +
          '<p class="text-xs text-slate-500">Service: <span class="font-mono">bgv-service</span> (S3 Object Lock WORM · Updated: ' + esc(active.updatedAt || 'Latest') + ')</p>' +
          '<div class="flex items-center gap-2">' +
            '<label for="bgv-case-select" class="text-xs font-semibold text-slate-600">Select Case:</label>' +
            '<select id="bgv-case-select" onchange="window.hrmsOps.selectBgvCase(this.value)" class="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/30">' +
              selectorOptions +
            '</select>' +
          '</div>' +
        '</div>' +

        '<div class="grid grid-cols-1 md:grid-cols-4 gap-4">' +
          '<div class="bg-white border border-slate-200 rounded-xl p-4">' +
            '<div class="text-xs text-slate-500">Candidate</div>' +
            '<div class="text-base font-bold text-slate-900 mt-1">' + esc(active.candidateName) + '</div>' +
            '<div class="font-mono text-xs text-slate-500 mt-0.5">' + esc(active.candidateId) + '</div>' +
          '</div>' +
          '<div class="bg-white border border-slate-200 rounded-xl p-4">' +
            '<div class="text-xs text-slate-500">BGV Vendor &amp; Ref</div>' +
            '<div class="text-base font-bold text-[#1E3A8A] mt-1">' + esc(active.vendor) + '</div>' +
            '<div class="font-mono text-xs text-slate-500 mt-0.5">' + esc(active.vendorRef) + '</div>' +
          '</div>' +
          '<div class="bg-white border border-slate-200 rounded-xl p-4">' +
            '<div class="text-xs text-slate-500">Overall Check Status</div>' +
            '<div class="mt-1.5">' + badge(active.overallStatus, inferTone(active.overallStatus)) + '</div>' +
            '<div class="text-xs text-slate-500 mt-1">SLA: ' + esc(active.slaDays) + '</div>' +
          '</div>' +
          '<div class="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between">' +
            '<div class="text-xs text-slate-500">WORM Vault Actions</div>' +
            '<div class="flex flex-wrap gap-2 mt-2">' +
              '<button type="button" id="btn-verify-worm" onclick="window.hrmsOps.verifyWorm(\'' + esc(active.caseId) + '\')" class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#1E3A8A] hover:bg-[#1D4ED8] text-white cursor-pointer">Verify SHA-256</button>' +
              '<button type="button" id="btn-download-bgv-pdf" onclick="window.hrmsOps.downloadBgvPdf(\'' + esc(active.caseId) + '\')" class="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer">Report PDF</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="bg-white border border-slate-200 rounded-xl p-4 space-y-2">' +
          '<div class="text-xs font-semibold uppercase tracking-wider text-slate-500">Immutable WORM Storage Metadata</div>' +
          '<div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">' +
            '<div class="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3"><span class="text-slate-500 block mb-0.5">WORM Document ID</span><span class="font-mono font-semibold text-slate-900 break-all">' + esc(active.wormDocId) + '</span></div>' +
            '<div class="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3"><span class="text-slate-500 block mb-0.5">SHA-256 Checksum</span><span class="font-mono font-semibold text-[#1E3A8A] break-all">' + esc(active.sha256) + '</span></div>' +
          '</div>' +
        '</div>' +

        '<div class="bg-white border border-slate-200 rounded-xl overflow-hidden">' +
          '<div class="px-4 py-3 border-b border-slate-200 bg-[#F8FAFC] font-semibold text-sm text-slate-800">Verification Checks Breakdown</div>' +
          '<div class="overflow-x-auto">' +
            '<table class="w-full text-left border-collapse">' +
              '<thead><tr class="text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50"><th class="py-2.5 px-4">Check Component</th><th class="py-2.5 px-4">Status</th><th class="py-2.5 px-4">Vendor Remark</th></tr></thead>' +
              '<tbody>' + (checksRows || '<tr><td colspan="3" class="py-4 text-center text-xs text-slate-500">No check components recorded.</td></tr>') + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // --------------------------------------------------------------------------
  // SCR-08: Offer, Appointment & e-Sign Vault (/onboarding/documents)
  // --------------------------------------------------------------------------
  function resolveCandidateForDoc(D, candidateRef) {
    var candidates = Array.isArray(D.candidates) ? D.candidates : [];
    var found = candidates.find(function (c) {
      return c.id === candidateRef || (c.name + ' (' + c.id + ')') === candidateRef;
    });
    if (found) return found;

    // Fallback: parse "Name (CAN-XXXX)" if provided from batch
    var match = String(candidateRef || '').match(/^(.*?)\s*\((CAN-\d+)\)/);
    if (match) {
      return {
        id: match[2],
        name: match[1].trim(),
        reqTitle: 'Software Engineer',
        department: 'Product Engineering',
        location: 'Bengaluru (Hybrid)',
        proposedJoiningDate: '2027-01-11',
        expectedCtc: '₹24.0 LPA'
      };
    }
    return candidates[0] || {
      id: 'CAN-9012',
      name: 'Aarav Sharma',
      reqTitle: 'Senior Java / Spring Boot Microservices Engineer',
      department: 'Core Cloud Platform',
      location: 'Bengaluru (Hybrid)',
      proposedJoiningDate: '2027-01-11',
      expectedCtc: '₹27.5 LPA'
    };
  }

  function resolveEntityForDoc(D, entityRef) {
    var entities = (D.meta && Array.isArray(D.meta.entities)) ? D.meta.entities : [];
    return entities.find(function (e) { return e.name === entityRef || e.id === entityRef; }) ||
      entities[0] ||
      { id: 'ENT-01', name: entityRef || 'NexaTech Cloud Systems Pvt. Ltd.', code: 'IN-NTC-01', tan: 'BLRN12345A', epfoCode: 'BG/BNG/0048219' };
  }

  function renderScr08() {
    var D = ensureOpsData();
    var candidates = Array.isArray(D.candidates) ? D.candidates : [];
    var entities = (D.meta && Array.isArray(D.meta.entities)) ? D.meta.entities : [];
    var selectedCandId = D.opsUi.docCandidateId || (candidates[0] && candidates[0].id) || '';
    var selectedEntity = D.opsUi.docEntityName || (entities[0] && entities[0].name) || '';

    var candOptions = candidates.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (c.id === selectedCandId ? ' selected' : '') + '>' +
        esc(c.name + ' (' + c.id + ') — ' + c.reqTitle) +
      '</option>';
    }).join('');

    var entityOptions = entities.map(function (ent) {
      return '<option value="' + esc(ent.name) + '"' + (ent.name === selectedEntity ? ' selected' : '') + '>' +
        esc(ent.name + ' (' + ent.code + ' · TAN: ' + ent.tan + ')') +
      '</option>';
    }).join('');

    var rows = D.docBatches.map(function (b) {
      var docsList = Array.isArray(b.docs) ? b.docs : [];
      return (
        '<tr class="border-t border-slate-200 hover:bg-slate-50/60">' +
          '<td class="py-3 px-4 font-mono text-xs font-semibold text-[#1E3A8A]">' + esc(b.batchId) + '</td>' +
          '<td class="py-3 px-4 text-sm font-medium text-slate-800">' + esc(b.candidate) + '<div class="text-xs text-slate-500">' + esc(b.entity) + '</div></td>' +
          '<td class="py-3 px-4 text-xs text-slate-700">' + docsList.map(function (d) { return '<span class="inline-block bg-slate-100 border border-slate-200 rounded px-1.5 py-0.5 mr-1 mb-1">' + esc(d) + '</span>'; }).join('') + '</td>' +
          '<td class="py-3 px-4">' + badge(b.eSignStatus, inferTone(b.eSignStatus)) + '</td>' +
          '<td class="py-3 px-4 font-mono text-[11px] text-slate-500 max-w-[160px] truncate" title="' + esc(b.wormHash) + '">' + esc(b.wormHash) + '</td>' +
          '<td class="py-3 px-4 text-right">' +
            '<div class="inline-flex flex-wrap items-center justify-end gap-1.5">' +
              '<button type="button" data-action="download-offer-pdf" data-batch-id="' + esc(b.batchId) + '" onclick="window.hrmsOps.downloadBatchPdf(\'' + esc(b.batchId) + '\', \'OFFER_LETTER\')" class="btn-row-offer-pdf px-2.5 py-1 text-xs font-semibold rounded bg-[#1E3A8A] text-white hover:bg-[#1D4ED8] cursor-pointer">Offer PDF</button>' +
              '<button type="button" data-action="download-appointment-pdf" data-batch-id="' + esc(b.batchId) + '" onclick="window.hrmsOps.downloadBatchPdf(\'' + esc(b.batchId) + '\', \'APPOINTMENT_LETTER\')" class="btn-row-appointment-pdf px-2.5 py-1 text-xs font-semibold rounded bg-[#DBEAFE] text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white cursor-pointer">Appointment PDF</button>' +
              (b.eSignStatus !== 'SIGNED'
                ? '<button type="button" onclick="window.hrmsOps.resendESign(\'' + esc(b.batchId) + '\')" class="px-2.5 py-1 text-xs font-semibold rounded border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer">Resend e-Sign</button>'
                : '<button type="button" onclick="window.hrmsOps.viewDocVault(\'' + esc(b.batchId) + '\')" class="px-2.5 py-1 text-xs font-semibold rounded border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer">Open Vault</button>') +
            '</div>' +
          '</td>' +
        '</tr>'
      );
    }).join('');

    var vaultBatch = D.opsUi.selectedVaultBatchId
      ? D.docBatches.find(function (b) { return b.batchId === D.opsUi.selectedVaultBatchId; })
      : null;

    var vaultPreviewHtml = vaultBatch ? (
      '<div id="doc-vault-preview" class="bg-white border border-[#1E3A8A]/30 rounded-xl p-4 space-y-2 shadow-sm">' +
        '<div class="flex flex-wrap items-center justify-between gap-2">' +
          '<div class="text-sm font-bold text-slate-900">WORM Vault Record: <span class="font-mono text-[#1E3A8A]">' + esc(vaultBatch.batchId) + '</span></div>' +
          '<div class="flex items-center gap-2">' +
            '<button type="button" onclick="window.hrmsOps.downloadBatchPdf(\'' + esc(vaultBatch.batchId) + '\', \'OFFER_LETTER\')" class="px-2.5 py-1 text-xs font-semibold rounded bg-[#1E3A8A] text-white hover:bg-[#1D4ED8] cursor-pointer">Download Offer PDF</button>' +
            '<button type="button" onclick="window.hrmsOps.downloadBatchPdf(\'' + esc(vaultBatch.batchId) + '\', \'APPOINTMENT_LETTER\')" class="px-2.5 py-1 text-xs font-semibold rounded bg-[#DBEAFE] text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white cursor-pointer">Download Appointment PDF</button>' +
            '<button type="button" onclick="window.hrmsOps.closeDocVault()" class="px-2 py-1 text-xs rounded border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer">Close</button>' +
          '</div>' +
        '</div>' +
        '<div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">' +
          '<div class="bg-[#F8FAFC] border border-slate-200 rounded-lg p-2.5"><span class="text-slate-500 block">Candidate &amp; Entity</span><span class="font-semibold text-slate-900">' + esc(vaultBatch.candidate) + '</span><div class="text-slate-500">' + esc(vaultBatch.entity) + '</div></div>' +
          '<div class="bg-[#F8FAFC] border border-slate-200 rounded-lg p-2.5"><span class="text-slate-500 block">Created &amp; e-Sign</span><span class="font-mono font-semibold text-slate-900">' + esc(vaultBatch.createdAt) + '</span><div class="mt-0.5">' + badge(vaultBatch.eSignStatus, inferTone(vaultBatch.eSignStatus)) + '</div></div>' +
          '<div class="bg-[#F8FAFC] border border-slate-200 rounded-lg p-2.5"><span class="text-slate-500 block">WORM SHA-256 Digest</span><span class="font-mono text-[11px] text-[#1E3A8A] break-all">' + esc(vaultBatch.wormHash) + '</span></div>' +
        '</div>' +
      '</div>'
    ) : '';

    return (
      '<div class="space-y-5">' +
        '<p class="text-xs text-slate-500">Service: <span class="font-mono">onboarding-docs-service</span> · Pure-JS PDF 1.4 generation for Offer Letter &amp; Appointment Letter + WORM e-Sign Vault</p>' +

        '<form id="scr08-doc-form" onsubmit="window.hrmsOps.generateDocPacket(event)" class="bg-white border border-slate-200 rounded-xl p-5 space-y-4">' +
          '<div class="text-sm font-bold text-slate-800">Generate Onboarding Letters &amp; Document Packet</div>' +
          '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
            '<div>' +
              '<label for="scr08-candidate" class="block text-xs font-semibold text-slate-700 mb-1">Candidate / New Hire</label>' +
              '<select id="scr08-candidate" name="candidate" onchange="window.hrmsOps.setDocFormField(\'docCandidateId\', this.value)" class="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white">' +
                candOptions +
              '</select>' +
            '</div>' +
            '<div>' +
              '<label for="scr08-entity" class="block text-xs font-semibold text-slate-700 mb-1">Employer Legal Entity</label>' +
              '<select id="scr08-entity" name="entity" onchange="window.hrmsOps.setDocFormField(\'docEntityName\', this.value)" class="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white">' +
                entityOptions +
              '</select>' +
            '</div>' +
          '</div>' +

          '<div class="flex flex-wrap items-center justify-between gap-4 pt-1">' +
            '<div class="flex flex-wrap items-center gap-4 text-sm text-slate-700">' +
              '<label class="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" name="doc" value="Offer Letter" checked class="rounded text-[#1E3A8A]" /> Offer Letter</label>' +
              '<label class="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" name="doc" value="Joining Letter" checked class="rounded text-[#1E3A8A]" /> Joining Letter</label>' +
              '<label class="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" name="doc" value="Appointment Letter" checked class="rounded text-[#1E3A8A]" /> Appointment Letter</label>' +
              '<label class="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" name="doc" value="NDA" checked class="rounded text-[#1E3A8A]" /> Mutual NDA</label>' +
            '</div>' +
            '<label class="inline-flex items-center gap-2 text-xs font-semibold text-[#1E3A8A] bg-[#DBEAFE] px-3 py-1.5 rounded-lg cursor-pointer">' +
              '<input type="checkbox" name="eSign" checked class="rounded text-[#1E3A8A]" /> Trigger Aadhaar / Enterprise e-Sign' +
            '</label>' +
          '</div>' +

          '<div class="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">' +
            '<button type="button" id="btn-generate-offer-pdf" onclick="window.hrmsOps.generateAndDownloadLetter(\'OFFER_LETTER\')" class="px-4 py-2 text-xs font-semibold rounded-lg border border-[#1E3A8A] text-[#1E3A8A] bg-white hover:bg-[#DBEAFE]/40 cursor-pointer">Generate &amp; Download Offer Letter PDF</button>' +
            '<button type="button" id="btn-generate-appointment-pdf" onclick="window.hrmsOps.generateAndDownloadLetter(\'APPOINTMENT_LETTER\')" class="px-4 py-2 text-xs font-semibold rounded-lg border border-[#1E3A8A] text-[#1E3A8A] bg-white hover:bg-[#DBEAFE]/40 cursor-pointer">Generate &amp; Download Appointment Letter PDF</button>' +
            '<button type="submit" id="btn-generate-seal-packet" class="px-4 py-2 text-xs font-semibold rounded-lg bg-[#1E3A8A] hover:bg-[#1D4ED8] text-white cursor-pointer">Generate &amp; Seal Packet</button>' +
          '</div>' +
        '</form>' +

        vaultPreviewHtml +

        '<div class="bg-white border border-slate-200 rounded-xl overflow-hidden">' +
          '<div class="px-4 py-3 border-b border-slate-200 bg-[#F8FAFC] font-semibold text-sm text-slate-800">Document Batches &amp; e-Sign Vault</div>' +
          '<div class="overflow-x-auto">' +
            '<table class="w-full text-left border-collapse">' +
              '<thead><tr class="text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50"><th class="py-2.5 px-4">Batch ID</th><th class="py-2.5 px-4">Candidate &amp; Entity</th><th class="py-2.5 px-4">Included Docs</th><th class="py-2.5 px-4">e-Sign Status</th><th class="py-2.5 px-4">WORM SHA-256</th><th class="py-2.5 px-4 text-right">PDFs &amp; Actions</th></tr></thead>' +
              '<tbody>' + (rows || '<tr><td colspan="6" class="py-4 text-center text-xs text-slate-500">No document batches generated yet.</td></tr>') + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // --------------------------------------------------------------------------
  // SCR-09: Employee Master, Employer Entity & Allocation (/employees/directory)
  // --------------------------------------------------------------------------
  function renderScr09() {
    var D = ensureOpsData();
    var emps = D.employees;
    var activeId = D.opsUi.selectedEmployeeId || (emps[0] && emps[0].empId);
    var emp = emps.find(function (e) { return e.empId === activeId; }) || emps[0];

    if (!emp) {
      return '<div class="bg-white border border-slate-200 rounded-xl p-6 text-center text-sm text-slate-500">No employee records available.</div>';
    }

    var isUnmasked = !!D.opsUi.unmaskedPii[emp.empId];
    var empOptions = emps.map(function (e) {
      return '<option value="' + esc(e.empId) + '"' + (e.empId === emp.empId ? ' selected' : '') + '>' +
        esc(e.empId + ' — ' + e.name + ' (' + e.location + ')') +
      '</option>';
    }).join('');

    var allocs = Array.isArray(emp.allocations) ? emp.allocations : [];
    var allocRows = allocs.map(function (a) {
      return (
        '<tr class="border-t border-slate-200">' +
          '<td class="py-3 px-4 font-mono text-xs font-semibold text-[#1E3A8A]">' + esc(a.projectCode) + '</td>' +
          '<td class="py-3 px-4 text-sm text-slate-800 font-medium">' + esc(a.client) + '</td>' +
          '<td class="py-3 px-4 font-mono text-xs font-semibold">' + (Number(a.pct) || 0) + '%</td>' +
          '<td class="py-3 px-4">' + badge(a.type, inferTone(a.type)) + '</td>' +
          '<td class="py-3 px-4 text-xs text-slate-500">' + esc(a.period) + '</td>' +
        '</tr>'
      );
    }).join('');

    return (
      '<div class="space-y-5">' +
        '<div class="flex flex-wrap items-center justify-between gap-3">' +
          '<p class="text-xs text-slate-500">Service: <span class="font-mono">employee-master-service</span> · Statutory mapping &amp; project allocation</p>' +
          '<div class="flex items-center gap-2">' +
            '<label for="emp-directory-select" class="text-xs font-semibold text-slate-600">Employee:</label>' +
            '<select id="emp-directory-select" onchange="window.hrmsOps.selectEmployee(this.value)" class="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg">' + empOptions + '</select>' +
          '</div>' +
        '</div>' +

        '<div class="grid grid-cols-1 lg:grid-cols-2 gap-5">' +
          '<div class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">' +
            '<div class="flex items-start justify-between">' +
              '<div>' +
                '<div class="font-mono text-xs text-[#1E3A8A] font-semibold">' + esc(emp.empId) + '</div>' +
                '<h3 class="text-lg font-bold text-slate-900">' + esc(emp.name) + '</h3>' +
                '<div class="text-xs text-slate-500">' + esc(emp.designation) + ' · ' + esc(emp.department) + (emp.email ? ' · ' + esc(emp.email) : '') + '</div>' +
              '</div>' +
              badge(emp.status, inferTone(emp.status)) +
            '</div>' +
            '<div class="grid grid-cols-2 gap-3 pt-2 text-xs">' +
              '<div class="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3"><span class="text-slate-500 block">Employer Legal Entity</span><span class="font-semibold text-slate-900">' + esc(emp.entity) + '</span></div>' +
              '<div class="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3"><span class="text-slate-500 block">Entity Code / TAN</span><span class="font-mono font-semibold text-slate-900">' + esc(emp.entityCode) + ' · ' + esc(emp.tan) + '</span></div>' +
            '</div>' +
          '</div>' +

          '<div class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">' +
            '<div class="flex items-center justify-between gap-2">' +
              '<div>' +
                '<div class="text-sm font-bold text-slate-900">Statutory &amp; Banking PII (Audit-Logged)</div>' +
                '<div class="text-xs text-slate-500">Revealing PII writes an immutable record to <span class="font-mono">audit-log-service</span></div>' +
              '</div>' +
              '<button type="button" id="btn-unmask-emp-pii" onclick="window.hrmsOps.unmaskEmployeePii(\'' + esc(emp.empId) + '\')" class="px-3 py-1.5 text-xs font-semibold rounded-lg ' + (isUnmasked ? 'bg-[#DCFCE7] text-[#15803D]' : 'bg-[#1E3A8A] hover:bg-[#1D4ED8] text-white') + ' cursor-pointer">' +
                (isUnmasked ? 'PII Unmasked (Audit Logged)' : 'Reveal PII (Audit Log)') +
              '</button>' +
            '</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">' +
              '<div class="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3"><span class="text-slate-500 block">PAN</span><span class="font-mono font-semibold text-slate-900">' + esc(isUnmasked ? emp.panFull : emp.panMasked) + '</span></div>' +
              '<div class="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3"><span class="text-slate-500 block">EPFO UAN</span><span class="font-mono font-semibold text-slate-900">' + esc(isUnmasked ? emp.uanFull : emp.uanMasked) + '</span></div>' +
              '<div class="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3"><span class="text-slate-500 block">Bank IFSC / Acct</span><span class="font-mono font-semibold text-slate-900">' + esc(isUnmasked ? emp.bankFull : emp.bankMasked) + '</span></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="bg-white border border-slate-200 rounded-xl overflow-hidden">' +
          '<div class="px-4 py-3 border-b border-slate-200 bg-[#F8FAFC] font-semibold text-sm text-slate-800">Bench / Billable Project Allocation</div>' +
          '<div class="overflow-x-auto">' +
            '<table class="w-full text-left border-collapse">' +
              '<thead><tr class="text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50"><th class="py-2.5 px-4">Project Code</th><th class="py-2.5 px-4">Client / Pool</th><th class="py-2.5 px-4">Allocation %</th><th class="py-2.5 px-4">Billing Type</th><th class="py-2.5 px-4">Period</th></tr></thead>' +
              '<tbody>' + (allocRows || '<tr><td colspan="5" class="py-4 text-center text-xs text-slate-500">No project allocations recorded.</td></tr>') + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // --------------------------------------------------------------------------
  // SCR-10: Payroll Batch Runner, EPFO ECR & Form 16 (/payroll/console)
  // --------------------------------------------------------------------------
  function renderScr10() {
    var D = ensureOpsData();
    var ui = D.opsUi;
    var targetScale = (D.payrollBatches[0] && D.payrollBatches[0].headcount) || 1240;
    var processedCount = Math.round((targetScale * ui.payrollProgress) / 100);

    var batchRows = D.payrollBatches.map(function (b) {
      return (
        '<tr class="border-t border-slate-200">' +
          '<td class="py-3 px-4 font-mono text-xs font-semibold text-[#1E3A8A]">' + esc(b.batchId) + '</td>' +
          '<td class="py-3 px-4 text-sm font-medium text-slate-800">' + esc(b.month) + '<div class="text-xs text-slate-500">' + esc(b.entity) + '</div></td>' +
          '<td class="py-3 px-4 font-mono text-xs">' + Number(b.headcount || 0).toLocaleString('en-IN') + '</td>' +
          '<td class="py-3 px-4 font-mono text-xs text-slate-700">' + formatINR(b.grossInr) + '</td>' +
          '<td class="py-3 px-4 font-mono text-xs font-semibold text-slate-900">' + formatINR(b.netInr) + '</td>' +
          '<td class="py-3 px-4 font-mono text-xs text-slate-600">' + formatINR(b.epfInr) + ' / ' + formatINR(b.tdsInr) + '</td>' +
          '<td class="py-3 px-4">' + badge(b.ecrStatus, inferTone(b.ecrStatus)) + '</td>' +
          '<td class="py-3 px-4">' + badge(b.form16Status, inferTone(b.form16Status)) + '</td>' +
          '<td class="py-3 px-4">' + badge(b.status, inferTone(b.status)) + '</td>' +
        '</tr>'
      );
    }).join('');

    return (
      '<div class="space-y-5">' +
        '<div class="flex flex-wrap items-center justify-between gap-3">' +
          '<p class="text-xs text-slate-500">Service: <span class="font-mono">payroll-statutory-service</span> · EPFO ECR v2.0, Sec 192 TDS &amp; TRACES Form 16</p>' +
          '<div class="flex flex-wrap items-center gap-2">' +
            '<button type="button" id="btn-run-payroll" onclick="window.hrmsOps.runPayrollBatch()" ' + (ui.payrollRunning ? 'disabled ' : '') +
              'class="px-4 py-2 text-xs font-semibold rounded-lg bg-[#1E3A8A] hover:bg-[#1D4ED8] text-white disabled:opacity-50 cursor-pointer">Run Monthly Payroll Batch</button>' +
            '<button type="button" id="btn-export-epfo-ecr" onclick="window.hrmsOps.exportEpfoEcr()" class="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 cursor-pointer">Export EPFO ECR</button>' +
            '<button type="button" id="btn-run-form16-bulk" onclick="window.hrmsOps.runForm16Bulk()" class="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 cursor-pointer">Form 16 Bulk Run</button>' +
          '</div>' +
        '</div>' +

        '<div class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div>' +
              '<div class="text-sm font-bold text-slate-900">Kafka Distributed Payroll Engine (<span class="font-mono text-xs text-[#1E3A8A]">payroll.batch.process</span> · 32 Partitions)</div>' +
              '<div class="text-xs text-slate-500">Active Batch Headcount: ' + Number(targetScale).toLocaleString('en-IN') + ' employees · Chunk size: 500 records/partition</div>' +
            '</div>' +
            badge(ui.payrollStage, inferTone(ui.payrollStage)) +
          '</div>' +
          '<div class="w-full h-3 bg-slate-200 rounded-full overflow-hidden">' +
            '<div class="h-full bg-[#1E3A8A] transition-all duration-300" style="width:' + ui.payrollProgress + '%"></div>' +
          '</div>' +
          '<div class="flex justify-between text-xs font-mono text-slate-600">' +
            '<span>Processed: ' + processedCount.toLocaleString('en-IN') + ' / ' + Number(targetScale).toLocaleString('en-IN') + ' employees</span>' +
            '<span>' + ui.payrollProgress + '%</span>' +
          '</div>' +
        '</div>' +

        '<div class="bg-white border border-slate-200 rounded-xl overflow-hidden">' +
          '<div class="px-4 py-3 border-b border-slate-200 bg-[#F8FAFC] font-semibold text-sm text-slate-800">Monthly Payroll &amp; Statutory Batches</div>' +
          '<div class="overflow-x-auto">' +
            '<table class="w-full text-left border-collapse">' +
              '<thead><tr class="text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50"><th class="py-2.5 px-4">Batch ID</th><th class="py-2.5 px-4">Period &amp; Entity</th><th class="py-2.5 px-4">Headcount</th><th class="py-2.5 px-4">Gross</th><th class="py-2.5 px-4">Net Disbursed</th><th class="py-2.5 px-4">EPF / TDS</th><th class="py-2.5 px-4">EPFO ECR</th><th class="py-2.5 px-4">Form 16</th><th class="py-2.5 px-4">Status</th></tr></thead>' +
              '<tbody>' + (batchRows || '<tr><td colspan="9" class="py-4 text-center text-xs text-slate-500">No payroll batches found.</td></tr>') + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // --------------------------------------------------------------------------
  // SCR-11: Employee Payslips, Tax Regime & Form 16 (/payroll/my-payslips)
  // --------------------------------------------------------------------------
  function resolvePayslipContext(D, app) {
    var ui = D.opsUi;
    var actor = getActorInfo(D, app);
    var matchedEmp = D.employees.find(function (e) { return e.empId === actor.empId; });
    var fallbackEmp = D.employees[0] || {
      empId: actor.empId,
      name: actor.name,
      entity: actor.roleObj.entity || 'NexaTech Cloud Systems Pvt. Ltd.',
      designation: actor.roleObj.label || 'Software Engineer',
      panMasked: 'ABCDE****F',
      panFull: 'ABCDE4821F',
      uanMasked: '1009****4821',
      uanFull: '100987654821',
      tan: 'BLRN12345A'
    };
    var entMeta = resolveEntityForDoc(D, (actor.roleObj && actor.roleObj.entity) || (matchedEmp && matchedEmp.entity) || fallbackEmp.entity);

    var displayEmp = {
      empId: actor.empId,
      name: actor.name,
      designation: (matchedEmp && matchedEmp.designation) || actor.roleObj.label || fallbackEmp.designation,
      entity: entMeta.name,
      tan: (matchedEmp && matchedEmp.tan) || entMeta.tan || fallbackEmp.tan,
      panMasked: (matchedEmp && matchedEmp.panMasked) || fallbackEmp.panMasked,
      panFull: (matchedEmp && matchedEmp.panFull) || fallbackEmp.panFull,
      uanMasked: (matchedEmp && matchedEmp.uanMasked) || fallbackEmp.uanMasked,
      uanFull: (matchedEmp && matchedEmp.uanFull) || fallbackEmp.uanFull
    };

    var empSlips = D.payslips.filter(function (p) { return p.empId === actor.empId; });
    var slips = empSlips.length ? empSlips : D.payslips;
    if (!slips.length) {
      slips = [{
        id: 'PSL-2026-11',
        empId: actor.empId,
        financialYear: 'FY 2026-27',
        month: 'November 2026',
        taxRegime: 'NEW',
        basic: 92500,
        hra: 46250,
        special: 36250,
        bonus: 10000,
        grossINR: 185000,
        epf: 11100,
        pt: 200,
        tdsNew: 22450,
        tdsOld: 27900
      }];
    }

    var years = [];
    slips.forEach(function (s) {
      if (years.indexOf(s.financialYear) === -1) years.push(s.financialYear);
    });
    var activeYear = years.indexOf(ui.payslipYear) !== -1 ? ui.payslipYear : years[0];
    ui.payslipYear = activeYear;

    var yearSlips = slips.filter(function (s) { return s.financialYear === activeYear; });
    var months = yearSlips.map(function (s) { return s.month; });
    var activeMonth = months.indexOf(ui.payslipMonth) !== -1 ? ui.payslipMonth : months[0];
    ui.payslipMonth = activeMonth;

    var activeSlip = yearSlips.find(function (s) { return s.month === activeMonth; }) || yearSlips[0] || slips[0];
    var regime = (ui.payslipRegime || (actor.roleObj && actor.roleObj.preferredTaxRegime) || activeSlip.taxRegime || 'NEW').toUpperCase();
    ui.payslipRegime = regime;

    return {
      actor: actor,
      displayEmp: displayEmp,
      slips: slips,
      years: years,
      months: months,
      activeYear: activeYear,
      activeMonth: activeMonth,
      activeSlip: activeSlip,
      regime: regime
    };
  }

  function renderScr11() {
    var D = ensureOpsData();
    var app = getApp();
    var ctx = resolvePayslipContext(D, app);
    var emp = ctx.displayEmp;
    var slip = ctx.activeSlip;
    var isNewRegime = ctx.regime === 'NEW';

    var basic = Number(slip.basic) || 0;
    var hra = Number(slip.hra) || 0;
    var special = Number(slip.special) || 0;
    var bonus = Number(slip.bonus) || 0;
    var gross = Number(slip.grossINR) || (basic + hra + special + bonus);

    var epf = Number(slip.epf) || 0;
    var pt = Number(slip.pt) || 0;
    var tds = isNewRegime ? (Number(slip.tdsNew) || 0) : (Number(slip.tdsOld) || 0);
    var totalDed = epf + pt + tds;
    var netPay = Math.max(0, gross - totalDed);

    var yearOptions = ctx.years.map(function (y) {
      return '<option value="' + esc(y) + '"' + (y === ctx.activeYear ? ' selected' : '') + '>' + esc(y) + '</option>';
    }).join('');

    var monthOptions = ctx.months.map(function (m) {
      return '<option value="' + esc(m) + '"' + (m === ctx.activeMonth ? ' selected' : '') + '>' + esc(m) + '</option>';
    }).join('');

    return (
      '<div class="space-y-5">' +
        '<div class="flex flex-wrap items-center justify-between gap-3">' +
          '<p class="text-xs text-slate-500">Service: <span class="font-mono">payroll-statutory-service</span> · Slip ID: <span class="font-mono">' + esc(slip.id) + '</span></p>' +
          '<div class="flex flex-wrap items-center gap-2">' +
            '<select id="payslip-year-select" onchange="window.hrmsOps.setPayslipOpt(\'payslipYear\', this.value)" class="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg">' + yearOptions + '</select>' +
            '<select id="payslip-month-select" onchange="window.hrmsOps.setPayslipOpt(\'payslipMonth\', this.value)" class="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg">' + monthOptions + '</select>' +
            '<select id="payslip-regime-select" onchange="window.hrmsOps.setPayslipOpt(\'payslipRegime\', this.value)" class="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg">' +
              '<option value="NEW"' + (isNewRegime ? ' selected' : '') + '>New Tax Regime (u/s 115BAC)</option>' +
              '<option value="OLD"' + (!isNewRegime ? ' selected' : '') + '>Old Tax Regime (80C/HRA)</option>' +
            '</select>' +
          '</div>' +
        '</div>' +

        '<div class="bg-white border border-slate-200 rounded-xl p-6 space-y-5">' +
          '<div class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">' +
            '<div>' +
              '<div class="text-xs font-bold uppercase tracking-wider text-[#1E3A8A]">' + esc(emp.entity) + '</div>' +
              '<h3 class="text-lg font-bold text-slate-900 mt-0.5">Payslip for ' + esc(ctx.activeMonth) + ' (' + esc(ctx.activeYear) + ')</h3>' +
              '<div class="text-xs text-slate-500 mt-1">' + esc(emp.name) + ' · <span class="font-mono">' + esc(emp.empId) + '</span> · ' + esc(emp.designation) + '</div>' +
            '</div>' +
            '<div class="text-right text-xs space-y-1">' +
              '<div>PAN: <span class="font-mono font-semibold text-slate-800">' + esc(emp.panMasked) + '</span></div>' +
              '<div>UAN: <span class="font-mono font-semibold text-slate-800">' + esc(emp.uanMasked) + '</span></div>' +
              '<div>TAN: <span class="font-mono font-semibold text-slate-800">' + esc(emp.tan) + '</span></div>' +
            '</div>' +
          '</div>' +

          '<div class="grid grid-cols-1 md:grid-cols-2 gap-6">' +
            '<div class="border border-slate-200 rounded-lg overflow-hidden">' +
              '<div class="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-700">Earnings</div>' +
              '<div class="p-4 space-y-2 text-sm">' +
                '<div class="flex justify-between"><span>Basic Salary</span><span class="font-mono font-semibold">' + formatINR(basic) + '</span></div>' +
                '<div class="flex justify-between"><span>House Rent Allowance (HRA)</span><span class="font-mono font-semibold">' + formatINR(hra) + '</span></div>' +
                '<div class="flex justify-between"><span>Special Allowance</span><span class="font-mono font-semibold">' + formatINR(special) + '</span></div>' +
                '<div class="flex justify-between"><span>Performance Bonus</span><span class="font-mono font-semibold">' + formatINR(bonus) + '</span></div>' +
                '<div class="flex justify-between pt-2 border-t border-slate-200 font-bold text-slate-900"><span>Gross Earnings</span><span class="font-mono">' + formatINR(gross) + '</span></div>' +
              '</div>' +
            '</div>' +

            '<div class="border border-slate-200 rounded-lg overflow-hidden">' +
              '<div class="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-700">Statutory &amp; Tax Deductions</div>' +
              '<div class="p-4 space-y-2 text-sm">' +
                '<div class="flex justify-between"><span>EPF Employee Contribution (12%)</span><span class="font-mono font-semibold">' + formatINR(epf) + '</span></div>' +
                '<div class="flex justify-between"><span>Professional Tax (Karnataka)</span><span class="font-mono font-semibold">' + formatINR(pt) + '</span></div>' +
                '<div class="flex justify-between"><span>Income Tax TDS (' + (isNewRegime ? 'New Regime' : 'Old Regime') + ')</span><span class="font-mono font-semibold">' + formatINR(tds) + '</span></div>' +
                '<div class="flex justify-between pt-2 border-t border-slate-200 font-bold text-[#B91C1C]"><span>Total Deductions</span><span class="font-mono">' + formatINR(totalDed) + '</span></div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="flex flex-wrap items-center justify-between gap-4 bg-[#1E3A8A] text-white rounded-xl p-4">' +
            '<div>' +
              '<div class="text-xs uppercase tracking-wider text-blue-200">Net Take-Home Pay</div>' +
              '<div class="text-2xl font-bold font-mono mt-0.5">' + formatINR(netPay) + '</div>' +
            '</div>' +
            '<div class="flex items-center gap-2">' +
              '<button type="button" onclick="window.print()" class="px-3.5 py-2 text-xs font-semibold rounded-lg bg-white text-[#1E3A8A] hover:bg-blue-50 cursor-pointer">Print Payslip</button>' +
              '<button type="button" id="btn-download-form16" onclick="window.hrmsOps.downloadForm16()" class="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] border border-blue-400/40 text-white hover:bg-blue-600 cursor-pointer">Download Form 16 (TRACES)</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // --------------------------------------------------------------------------
  // SCR-12: Shift Roster, Leave & Client Timesheets (/time/timesheets)
  // --------------------------------------------------------------------------
  function renderScr12() {
    var D = ensureOpsData();
    var app = getApp();
    var canApprove = typeof app.hasRole === 'function'
      ? app.hasRole(['ROLE_MANAGER', 'ROLE_PRODUCT_MANAGER', 'ROLE_VP_HEAD', 'ROLE_HR_HEAD', 'ROLE_SUPER_ADMIN'])
      : true;

    var pendingQueue = D.timesheets.filter(function (t) { return t.status === 'PENDING_APPROVAL'; });
    var queueHtml = pendingQueue.length
      ? pendingQueue.map(function (t) {
          var hrs = t.billableHours !== undefined ? t.billableHours : t.hours;
          return (
            '<div class="flex flex-wrap items-center justify-between gap-3 p-3.5 border border-slate-200 rounded-lg bg-[#F8FAFC]">' +
              '<div>' +
                '<div class="flex items-center gap-2 flex-wrap">' +
                  '<span class="font-mono text-xs font-semibold text-[#1E3A8A]">' + esc(t.id) + '</span>' +
                  '<span class="text-sm font-bold text-slate-900">' + esc(t.empName) + '</span>' +
                  '<span class="font-mono text-xs text-slate-500">' + esc(t.projectCode) + '</span>' +
                '</div>' +
                '<div class="text-xs text-slate-600 mt-0.5">' + esc(t.week) + ' · <strong>' + esc(hrs) + ' billable hrs</strong> (' + esc(t.hours) + 'h total) — ' + esc(t.notes) + '</div>' +
              '</div>' +
              '<div class="flex items-center gap-2">' +
                (canApprove
                  ? '<button type="button" onclick="window.hrmsOps.actTimesheet(\'' + esc(t.id) + '\', \'APPROVED\')" class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#15803D] text-white hover:opacity-90 cursor-pointer">Approve</button>' +
                    '<button type="button" onclick="window.hrmsOps.actTimesheet(\'' + esc(t.id) + '\', \'REJECTED\')" class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#B91C1C] text-white hover:opacity-90 cursor-pointer">Reject</button>'
                  : '<span class="text-xs text-slate-500 italic">Manager / Leadership role required</span>') +
              '</div>' +
            '</div>'
          );
        }).join('')
      : '<div class="text-xs text-slate-500 py-2">No timesheets pending approval.</div>';

    var historyRows = D.timesheets.map(function (t) {
      return (
        '<tr class="border-t border-slate-200">' +
          '<td class="py-3 px-4 font-mono text-xs font-semibold text-[#1E3A8A]">' + esc(t.id) + '</td>' +
          '<td class="py-3 px-4 text-sm text-slate-800 font-medium">' + esc(t.empName) + ' <span class="font-mono text-xs text-slate-400">(' + esc(t.empId) + ')</span></td>' +
          '<td class="py-3 px-4 text-xs text-slate-600">' + esc(t.week) + '</td>' +
          '<td class="py-3 px-4 font-mono text-xs">' + esc(t.projectCode) + '</td>' +
          '<td class="py-3 px-4 font-mono text-xs font-semibold">' + esc(t.hours) + 'h <span class="text-slate-400">(' + esc(t.billableHours !== undefined ? t.billableHours : t.hours) + 'h bill)</span></td>' +
          '<td class="py-3 px-4">' + badge(t.status, inferTone(t.status)) + '</td>' +
        '</tr>'
      );
    }).join('');

    return (
      '<div class="space-y-5">' +
        '<div class="flex flex-wrap items-center justify-between gap-3">' +
          '<p class="text-xs text-slate-500">Service: <span class="font-mono">time-attendance-service</span> · Shift schedules, leave &amp; project billing</p>' +
          '<div class="flex items-center gap-2 text-xs">' +
            badge('Shift: IST General (09:30–18:30)', 'navy') +
            badge('Earned Leave: 14.0d', 'green') +
          '</div>' +
        '</div>' +

        '<div class="grid grid-cols-1 lg:grid-cols-2 gap-5">' +
          '<form onsubmit="window.hrmsOps.submitTimesheet(event)" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">' +
            '<div class="text-sm font-bold text-slate-900">Submit Weekly Client Timesheet</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
              '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Week</label><select name="week" class="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"><option>2026-W50 (Dec 07 - Dec 13)</option><option>2026-W49 (Nov 30 - Dec 06)</option></select></div>' +
              '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Project Code</label><select name="projectCode" class="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"><option>PRJ-NEXA-401</option><option>PRJ-PAY-882</option><option>INT-COE-JAVA</option></select></div>' +
            '</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' +
              '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Total Hours</label><input type="number" step="0.5" min="1" max="80" name="hours" value="40" class="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg" /></div>' +
              '<div class="sm:col-span-2"><label class="block text-xs font-semibold text-slate-700 mb-1">Work Summary</label><input type="text" name="notes" required placeholder="Sprint deliverables / client tasks..." class="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg" /></div>' +
            '</div>' +
            '<div class="flex justify-end"><button type="submit" id="btn-submit-timesheet" class="px-4 py-2 text-xs font-semibold rounded-lg bg-[#1E3A8A] hover:bg-[#1D4ED8] text-white cursor-pointer">Submit Timesheet</button></div>' +
          '</form>' +

          '<div class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">' +
            '<div class="flex items-center justify-between">' +
              '<div class="text-sm font-bold text-slate-900">Manager Approval Queue</div>' +
              badge(pendingQueue.length + ' Pending', pendingQueue.length ? 'amber' : 'green') +
            '</div>' +
            '<div class="space-y-2.5">' + queueHtml + '</div>' +
          '</div>' +
        '</div>' +

        '<div class="bg-white border border-slate-200 rounded-xl overflow-hidden">' +
          '<div class="px-4 py-3 border-b border-slate-200 bg-[#F8FAFC] font-semibold text-sm text-slate-800">Timesheet History</div>' +
          '<div class="overflow-x-auto">' +
            '<table class="w-full text-left border-collapse">' +
              '<thead><tr class="text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50"><th class="py-2.5 px-4">Timesheet ID</th><th class="py-2.5 px-4">Employee</th><th class="py-2.5 px-4">Week</th><th class="py-2.5 px-4">Project</th><th class="py-2.5 px-4">Hours</th><th class="py-2.5 px-4">Status</th></tr></thead>' +
              '<tbody>' + (historyRows || '<tr><td colspan="6" class="py-4 text-center text-xs text-slate-500">No timesheets submitted.</td></tr>') + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // --------------------------------------------------------------------------
  // SCR-13: Offboarding & FnF Settlement (/offboarding/fnf)
  // --------------------------------------------------------------------------
  function renderScr13() {
    var D = ensureOpsData();

    var fnfRows = D.offboardingCases.map(function (c) {
      var assets = c.assets || { laptop: false, yubikey: false, vpnToken: false, idBadge: false };
      var clearedCount = [assets.laptop, assets.yubikey, assets.vpnToken, assets.idBadge].filter(Boolean).length;
      var allCleared = clearedCount === 4;
      return (
        '<tr class="border-t border-slate-200">' +
          '<td class="py-3 px-4 font-mono text-xs font-semibold text-[#1E3A8A]">' + esc(c.id) + '</td>' +
          '<td class="py-3 px-4 text-sm font-medium text-slate-800">' + esc(c.empName) + '<div class="font-mono text-xs text-slate-500">' + esc(c.empId) + ' · LWD: ' + esc(c.lwd) + '</div></td>' +
          '<td class="py-3 px-4 text-xs">' +
            '<div class="flex flex-wrap gap-2">' +
              '<label class="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" ' + (assets.laptop ? 'checked ' : '') + 'onchange="window.hrmsOps.toggleAsset(\'' + esc(c.id) + '\', \'laptop\')" /> Laptop</label>' +
              '<label class="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" ' + (assets.yubikey ? 'checked ' : '') + 'onchange="window.hrmsOps.toggleAsset(\'' + esc(c.id) + '\', \'yubikey\')" /> YubiKey</label>' +
              '<label class="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" ' + (assets.vpnToken ? 'checked ' : '') + 'onchange="window.hrmsOps.toggleAsset(\'' + esc(c.id) + '\', \'vpnToken\')" /> VPN</label>' +
              '<label class="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" ' + (assets.idBadge ? 'checked ' : '') + 'onchange="window.hrmsOps.toggleAsset(\'' + esc(c.id) + '\', \'idBadge\')" /> Badge</label>' +
            '</div>' +
            '<div class="mt-1">' + badge(clearedCount + '/4 Cleared', allCleared ? 'green' : 'amber') + '</div>' +
          '</td>' +
          '<td class="py-3 px-4 font-mono text-xs font-bold text-slate-900">' + formatINR(c.netPayable) + '</td>' +
          '<td class="py-3 px-4">' + badge(c.fnfStatus, inferTone(c.fnfStatus)) + '</td>' +
          '<td class="py-3 px-4 text-right">' +
            (c.fnfStatus === 'PENDING_MAKER_CHECKER'
              ? '<button type="button" onclick="window.hrmsOps.approveFnf(\'' + esc(c.id) + '\')" class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#1E3A8A] hover:bg-[#1D4ED8] text-white cursor-pointer">Maker-Checker Sign-Off</button>'
              : '<span class="text-xs text-slate-400">Settled</span>') +
          '</td>' +
        '</tr>'
      );
    }).join('');

    return (
      '<div class="space-y-5">' +
        '<p class="text-xs text-slate-500">Services: <span class="font-mono">employee-master-service</span> + <span class="font-mono">payroll-statutory-service</span> · Asset clearance &amp; 4-Eyes FnF sign-off</p>' +

        '<form onsubmit="window.hrmsOps.submitResignation(event)" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">' +
          '<div class="text-sm font-bold text-slate-900">Submit Resignation &amp; Initiate Clearance</div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-4 gap-3">' +
            '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Employee</label><input type="text" name="empName" required placeholder="e.g. Shruti Chatterjee" class="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg" /></div>' +
            '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Employee ID</label><input type="text" name="empId" required value="EMP-10044" class="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg" /></div>' +
            '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Last Working Day</label><input type="date" name="lwd" required value="2027-01-31" class="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg" /></div>' +
            '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Notice Mode</label><select name="noticeType" class="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"><option>Serving 60-Day Notice</option><option>Notice Buyout</option></select></div>' +
          '</div>' +
          '<div class="flex justify-end"><button type="submit" id="btn-initiate-offboarding" class="px-4 py-2 text-xs font-semibold rounded-lg bg-[#1E3A8A] hover:bg-[#1D4ED8] text-white cursor-pointer">Initiate Offboarding</button></div>' +
        '</form>' +

        '<div class="bg-white border border-slate-200 rounded-xl overflow-hidden">' +
          '<div class="px-4 py-3 border-b border-slate-200 bg-[#F8FAFC] font-semibold text-sm text-slate-800">IT/Admin Asset Clearance &amp; FnF Settlement Queue</div>' +
          '<div class="overflow-x-auto">' +
            '<table class="w-full text-left border-collapse">' +
              '<thead><tr class="text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50"><th class="py-2.5 px-4">FnF ID</th><th class="py-2.5 px-4">Employee &amp; LWD</th><th class="py-2.5 px-4">IT / Admin Asset Checklist</th><th class="py-2.5 px-4">Net FnF Payable</th><th class="py-2.5 px-4">Status</th><th class="py-2.5 px-4 text-right">Action</th></tr></thead>' +
              '<tbody>' + (fnfRows || '<tr><td colspan="6" class="py-4 text-center text-xs text-slate-500">No offboarding cases found.</td></tr>') + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // --------------------------------------------------------------------------
  // SCR-14: Redis Cache Policy & Eviction Console (/admin/cache)
  // --------------------------------------------------------------------------
  function renderScr14() {
    var D = ensureOpsData();
    var kc = D.keycloakSync;

    var policyRows = D.cachePolicies.map(function (p) {
      return (
        '<tr class="border-t border-slate-200">' +
          '<td class="py-3 px-4 font-mono text-xs font-semibold text-[#1E3A8A]">' + esc(p.name) + '</td>' +
          '<td class="py-3 px-4 font-mono text-xs text-slate-600">' + esc(p.service) + '</td>' +
          '<td class="py-3 px-4 font-mono text-xs">' + esc(p.l1Ttl) + '</td>' +
          '<td class="py-3 px-4 font-mono text-xs">' + esc(p.l2Ttl) + '</td>' +
          '<td class="py-3 px-4 font-mono text-xs font-semibold text-[#15803D]">' + esc(p.hitRate) + '</td>' +
          '<td class="py-3 px-4 font-mono text-xs text-slate-600">' + (Number(p.evictions) || 0) + ' <span class="text-[11px] text-slate-400">(' + esc(p.lastEvicted) + ')</span></td>' +
          '<td class="py-3 px-4 text-right">' +
            '<button type="button" onclick="window.hrmsOps.broadcastEvict(\'' + esc(p.name) + '\')" class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#DBEAFE] text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white cursor-pointer">Broadcast Evict</button>' +
          '</td>' +
        '</tr>'
      );
    }).join('');

    return (
      '<div class="space-y-5">' +
        '<div class="flex flex-wrap items-center justify-between gap-3">' +
          '<p class="text-xs text-slate-500">Service: <span class="font-mono">cache-management-service</span> (L1 Caffeine + L2 Redis Pub/Sub)</p>' +
          '<button type="button" id="btn-evict-all-cache" onclick="window.hrmsOps.broadcastEvict(\'ALL\')" class="px-4 py-2 text-xs font-semibold rounded-lg bg-[#B91C1C] text-white hover:opacity-90 cursor-pointer">Broadcast Evict All</button>' +
        '</div>' +

        '<div class="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">' +
          '<div>' +
            '<div class="text-xs font-semibold uppercase tracking-wider text-slate-500">Keycloak RBAC Role Sync Status</div>' +
            '<div class="text-sm font-bold text-slate-900 mt-0.5">Realm: <span class="font-mono text-[#1E3A8A]">' + esc(kc.realm) + '</span> · ' + (Number(kc.rolesCount) || 10) + ' Enterprise Roles</div>' +
            '<div class="text-xs text-slate-500 font-mono mt-0.5">Last Sync: ' + esc(kc.lastSync) + '</div>' +
          '</div>' +
          '<div class="flex items-center gap-3">' +
            badge(kc.status, inferTone(kc.status)) +
            '<button type="button" id="btn-sync-keycloak" onclick="window.hrmsOps.syncKeycloak()" class="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#1E3A8A] hover:bg-[#1D4ED8] text-white cursor-pointer">Sync Keycloak Roles</button>' +
          '</div>' +
        '</div>' +

        '<div class="bg-white border border-slate-200 rounded-xl overflow-hidden">' +
          '<div class="px-4 py-3 border-b border-slate-200 bg-[#F8FAFC] font-semibold text-sm text-slate-800">L1 Caffeine + L2 Redis TTL Policies</div>' +
          '<div class="overflow-x-auto">' +
            '<table class="w-full text-left border-collapse">' +
              '<thead><tr class="text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50"><th class="py-2.5 px-4">Cache Region</th><th class="py-2.5 px-4">Owner Service</th><th class="py-2.5 px-4">L1 Caffeine TTL</th><th class="py-2.5 px-4">L2 Redis TTL</th><th class="py-2.5 px-4">Hit Rate</th><th class="py-2.5 px-4">Evictions</th><th class="py-2.5 px-4 text-right">Pub/Sub Evict</th></tr></thead>' +
              '<tbody>' + (policyRows || '<tr><td colspan="7" class="py-4 text-center text-xs text-slate-500">No cache policies configured.</td></tr>') + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // --------------------------------------------------------------------------
  // SCR-15: Immutable Audit Log Viewer (/admin/audit-logs)
  // --------------------------------------------------------------------------
  function getFilteredAuditLogs(D) {
    var ui = D.opsUi;
    var q = String(ui.auditSearch || '').toLowerCase();

    return D.auditLogs.filter(function (a) {
      var svc = String(a.service || '');
      var out = String(a.outcome || '');
      var matchService = ui.auditService === 'ALL' || svc === ui.auditService;
      var matchOutcome = ui.auditOutcome === 'ALL' || out === ui.auditOutcome;
      var matchQ = !q ||
        String(a.actor || '').toLowerCase().indexOf(q) !== -1 ||
        String(a.action || '').toLowerCase().indexOf(q) !== -1 ||
        String(a.entityId || '').toLowerCase().indexOf(q) !== -1 ||
        String(a.trace_id || '').toLowerCase().indexOf(q) !== -1 ||
        svc.toLowerCase().indexOf(q) !== -1;
      return matchService && matchOutcome && matchQ;
    });
  }

  function buildAuditRowsHtml(D) {
    var filtered = getFilteredAuditLogs(D);
    if (!filtered.length) {
      return '<tr><td colspan="7" class="py-6 text-center text-xs text-slate-500">No matching audit records.</td></tr>';
    }
    return filtered.map(function (a) {
      return (
        '<tr class="border-t border-slate-200 hover:bg-slate-50/70">' +
          '<td class="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">' + esc(a.timestamp) + '</td>' +
          '<td class="py-3 px-4 text-xs"><div class="font-semibold text-slate-900">' + esc(a.actor) + '</div><div class="font-mono text-[11px] text-slate-500">' + esc(a.role) + '</div></td>' +
          '<td class="py-3 px-4 font-mono text-xs text-[#1E3A8A]">' + esc(a.service) + '</td>' +
          '<td class="py-3 px-4 text-xs font-semibold text-slate-800">' + esc(a.action) + ' <span class="font-mono text-slate-500">(' + esc(a.entityId) + ')</span></td>' +
          '<td class="py-3 px-4">' + badge(a.outcome, inferTone(a.outcome)) + '</td>' +
          '<td class="py-3 px-4 font-mono text-[11px] text-slate-700">' + esc(a.trace_id) + '</td>' +
          '<td class="py-3 px-4 font-mono text-[11px] text-slate-500 max-w-[180px] truncate" title="' + esc(a.sha256_checksum) + '">' + esc(a.sha256_checksum) + '</td>' +
        '</tr>'
      );
    }).join('');
  }

  function renderScr15() {
    var D = ensureOpsData();
    var ui = D.opsUi;
    var rowsHtml = buildAuditRowsHtml(D);

    var services = ['risk-audit-service', 'bgv-service', 'onboarding-docs-service', 'employee-master-service', 'payroll-statutory-service', 'time-attendance-service', 'cache-management-service', 'user-iam-service', 'recruitment-service'];
    D.auditLogs.forEach(function (a) {
      if (a.service && services.indexOf(a.service) === -1) services.push(a.service);
    });

    var serviceOptions = ['<option value="ALL"' + (ui.auditService === 'ALL' ? ' selected' : '') + '>All Services</option>']
      .concat(services.map(function (svc) {
        return '<option value="' + esc(svc) + '"' + (ui.auditService === svc ? ' selected' : '') + '>' + esc(svc) + '</option>';
      })).join('');

    return (
      '<div class="space-y-5">' +
        '<div class="flex flex-wrap items-center justify-between gap-3">' +
          '<p class="text-xs text-slate-500">Service: <span class="font-mono">audit-log-service</span> (Append-Only WORM Compliance Ledger)</p>' +
          '<button type="button" id="btn-export-audit-csv" onclick="window.hrmsOps.exportAuditCsv()" class="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 cursor-pointer">Export Compliance CSV</button>' +
        '</div>' +

        '<div class="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3">' +
          '<input id="audit-search-input" type="text" value="' + esc(ui.auditSearch) + '" oninput="window.hrmsOps.setAuditSearch(this.value)" placeholder="Filter by actor, action, entity ID, or trace_id..." class="flex-1 min-w-[220px] px-3 py-2 text-xs border border-slate-200 rounded-lg" />' +
          '<select id="audit-service-select" onchange="window.hrmsOps.setAuditFilter(\'auditService\', this.value)" class="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white">' +
            serviceOptions +
          '</select>' +
          '<select id="audit-outcome-select" onchange="window.hrmsOps.setAuditFilter(\'auditOutcome\', this.value)" class="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white">' +
            '<option value="ALL"' + (ui.auditOutcome === 'ALL' ? ' selected' : '') + '>All Outcomes</option>' +
            '<option value="SUCCESS"' + (ui.auditOutcome === 'SUCCESS' ? ' selected' : '') + '>SUCCESS</option>' +
            '<option value="REJECTED"' + (ui.auditOutcome === 'REJECTED' ? ' selected' : '') + '>REJECTED</option>' +
          '</select>' +
        '</div>' +

        '<div class="bg-white border border-slate-200 rounded-xl overflow-hidden">' +
          '<div class="overflow-x-auto">' +
            '<table class="w-full text-left border-collapse">' +
              '<thead><tr class="text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50"><th class="py-2.5 px-4">Timestamp</th><th class="py-2.5 px-4">Actor &amp; Role</th><th class="py-2.5 px-4">Service</th><th class="py-2.5 px-4">Action &amp; Entity</th><th class="py-2.5 px-4">Outcome</th><th class="py-2.5 px-4">trace_id</th><th class="py-2.5 px-4">sha256_checksum</th></tr></thead>' +
              '<tbody id="audit-log-tbody">' + rowsHtml + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // --------------------------------------------------------------------------
  // Interactive Handlers (window.hrmsOps)
  // --------------------------------------------------------------------------
  function generatePdfForBatchOrSelection(docType, cand, entityObj, batch) {
    var pdfApi = window.HRMS_PDF;
    var app = getApp();
    if (!pdfApi) {
      app.toast('PDF generator module is not loaded.', 'error');
      return null;
    }

    var params = {
      candidateName: cand.name,
      candidateId: cand.id,
      designation: cand.reqTitle,
      department: cand.department,
      location: cand.location,
      joiningDate: cand.proposedJoiningDate,
      effectiveDate: cand.proposedJoiningDate,
      expectedCtc: cand.expectedCtc,
      entity: entityObj.name,
      batchId: batch.batchId,
      issueDate: todayIsoDate(),
      wormHash: batch.wormHash
    };

    var result = docType === 'APPOINTMENT_LETTER'
      ? pdfApi.generateAppointmentLetterPdf(params)
      : pdfApi.generateOfferLetterPdf(params);

    pdfApi.downloadPdf(result.filename, result.bytes, result.docType);
    return result;
  }

  window.hrmsOps = {
    setRiskJustification: function (id, val) {
      var D = ensureOpsData();
      D.opsUi.riskJustifications[id] = val;
    },

    actRisk: function (id, targetStatus) {
      var D = ensureOpsData();
      var app = getApp();
      var item = D.riskQueue.find(function (q) { return q.id === id; });
      if (!item) return;
      var justification = D.opsUi.riskJustifications[id] || item.justification || '';
      var actorInfo = getActorInfo(D, app);

      app.openMakerChecker({
        title: 'Risk Audit Maker-Checker Sign-Off',
        entityId: item.id,
        action: targetStatus,
        summary: item.name + ' (' + item.candidateId + ') — JD Match ' + item.jdMatchScore + '%',
        justification: justification,
        onConfirm: function (finalJustification) {
          item.status = targetStatus;
          item.checkerStatus = targetStatus;
          item.checkerBy = actorInfo.actorLabel;
          item.justification = finalJustification || justification || ('Signed off as ' + targetStatus);
          pushAudit('risk-audit-service', 'RISK_' + targetStatus, item.id, targetStatus === 'REJECTED' ? 'REJECTED' : 'SUCCESS');
          notify(
            'Risk 4-Eyes Decision Recorded',
            item.name + ' (' + item.id + ') marked ' + targetStatus + '.',
            'SCR-06',
            '[HRMS Portal] Risk Decision: ' + item.id + ' -> ' + targetStatus
          );
          app.toast('Risk case ' + item.id + ' updated to ' + targetStatus, targetStatus === 'REJECTED' ? 'warning' : 'success');
          app.render();
        }
      });
    },

    selectBgvCase: function (caseId) {
      var D = ensureOpsData();
      D.opsUi.selectedBgvId = caseId;
      getApp().render();
    },

    verifyWorm: function (caseId) {
      var D = ensureOpsData();
      var app = getApp();
      var c = D.bgvCases.find(function (x) { return x.caseId === caseId; });
      if (!c) return;
      pushAudit('bgv-service', 'WORM_SHA256_VERIFY', c.wormDocId, 'SUCCESS');
      notify(
        'BGV WORM Integrity Verified',
        'SHA-256 checksum verified for ' + c.caseId + ' (' + c.wormDocId + ').',
        'SCR-07',
        '[HRMS Portal] BGV WORM Verified: ' + c.caseId
      );
      app.toast('WORM Integrity Verified for ' + c.wormDocId + ' (SHA-256 match)', 'success');
    },

    downloadBgvPdf: function (caseId) {
      var D = ensureOpsData();
      var app = getApp();
      var c = D.bgvCases.find(function (x) { return x.caseId === caseId; }) || D.bgvCases[0];
      if (!c) return;
      if (!window.HRMS_PDF) {
        app.toast('PDF generator not available.', 'error');
        return;
      }
      var pdf = window.HRMS_PDF.generateBgvReportPdf(c);
      window.HRMS_PDF.downloadPdf(pdf.filename, pdf.bytes, pdf.docType);
      pushAudit('bgv-service', 'BGV_REPORT_PDF_DOWNLOAD', c.caseId, 'SUCCESS');
      notify(
        'BGV Report PDF Downloaded',
        'Downloaded WORM-sealed BGV Report ' + pdf.filename + ' for ' + c.candidateName + '.',
        'SCR-07',
        '[HRMS Portal] BGV Report Downloaded: ' + c.caseId
      );
      app.toast('Downloaded BGV Report PDF: ' + pdf.filename, 'success');
    },

    setDocFormField: function (key, val) {
      var D = ensureOpsData();
      D.opsUi[key] = val;
    },

    generateAndDownloadLetter: function (docType) {
      var D = ensureOpsData();
      var app = getApp();
      var candSel = document.getElementById('scr08-candidate');
      var entSel = document.getElementById('scr08-entity');
      var candId = (candSel && candSel.value) || D.opsUi.docCandidateId;
      var entityName = (entSel && entSel.value) || D.opsUi.docEntityName;
      D.opsUi.docCandidateId = candId;
      D.opsUi.docEntityName = entityName;

      var cand = resolveCandidateForDoc(D, candId);
      var entityObj = resolveEntityForDoc(D, entityName);
      var docLabel = docType === 'APPOINTMENT_LETTER' ? 'Appointment Letter' : 'Offer Letter';

      var batch = D.docBatches.find(function (b) {
        return (b.candidateId === cand.id || String(b.candidate || '').indexOf(cand.id) !== -1) && b.entity === entityObj.name;
      });
      if (!batch) {
        var newBatchId = 'DOC-PKT-2026-' + (304 + D.docBatches.length);
        batch = {
          batchId: newBatchId,
          candidate: cand.name + ' (' + cand.id + ')',
          candidateId: cand.id,
          entity: entityObj.name,
          docs: [docLabel],
          eSignEnabled: true,
          eSignStatus: 'PENDING_ESIGN',
          wormHash: genHex(64),
          createdAt: nowIst()
        };
        D.docBatches.unshift(batch);
      } else {
        if (!Array.isArray(batch.docs)) batch.docs = [];
        if (batch.docs.indexOf(docLabel) === -1) batch.docs.push(docLabel);
      }

      var pdf = generatePdfForBatchOrSelection(docType, cand, entityObj, batch);
      if (!pdf) return;

      var auditAction = docType === 'APPOINTMENT_LETTER' ? 'APPOINTMENT_LETTER_PDF_GENERATED' : 'OFFER_LETTER_PDF_GENERATED';
      pushAudit('onboarding-docs-service', auditAction, batch.batchId, 'SUCCESS');
      notify(
        docLabel + ' PDF Generated',
        'Generated & downloaded ' + docLabel + ' PDF (' + pdf.filename + ') for ' + cand.name + ' (' + cand.id + ').',
        'SCR-08',
        '[HRMS Portal] ' + docLabel + ' PDF Generated: ' + cand.name
      );
      app.toast('Generated & downloaded ' + pdf.filename, 'success');
      app.render();
    },

    downloadBatchPdf: function (batchId, docType) {
      var D = ensureOpsData();
      var app = getApp();
      var batch = D.docBatches.find(function (b) { return b.batchId === batchId; });
      if (!batch) return;

      var cand = resolveCandidateForDoc(D, batch.candidateId || batch.candidate);
      var entityObj = resolveEntityForDoc(D, batch.entity);
      var docLabel = docType === 'APPOINTMENT_LETTER' ? 'Appointment Letter' : 'Offer Letter';
      if (!Array.isArray(batch.docs)) batch.docs = [];
      if (batch.docs.indexOf(docLabel) === -1) batch.docs.push(docLabel);

      var pdf = generatePdfForBatchOrSelection(docType, cand, entityObj, batch);
      if (!pdf) return;

      pushAudit('onboarding-docs-service', docType + '_DOWNLOADED', batch.batchId, 'SUCCESS');
      notify(
        docLabel + ' PDF Downloaded',
        'Downloaded ' + docLabel + ' PDF (' + pdf.filename + ') from batch ' + batch.batchId + '.',
        'SCR-08',
        '[HRMS Portal] ' + docLabel + ' Downloaded: ' + batch.batchId
      );
      app.toast('Downloaded ' + pdf.filename, 'success');
    },

    generateDocPacket: function (e) {
      e.preventDefault();
      var D = ensureOpsData();
      var app = getApp();
      var form = e.target;
      var docs = Array.prototype.slice.call(form.querySelectorAll('input[name="doc"]:checked')).map(function (el) { return el.value; });
      if (docs.length === 0) {
        app.toast('Select at least one document to generate.', 'warning');
        return;
      }

      var cand = resolveCandidateForDoc(D, form.candidate.value);
      var entityObj = resolveEntityForDoc(D, form.entity.value);
      D.opsUi.docCandidateId = cand.id;
      D.opsUi.docEntityName = entityObj.name;

      var eSign = form.eSign.checked;
      var batchId = 'DOC-PKT-2026-' + (304 + D.docBatches.length);
      D.docBatches.unshift({
        batchId: batchId,
        candidate: cand.name + ' (' + cand.id + ')',
        candidateId: cand.id,
        entity: entityObj.name,
        docs: docs,
        eSignEnabled: eSign,
        eSignStatus: eSign ? 'PENDING_ESIGN' : 'GENERATED',
        wormHash: genHex(64),
        createdAt: nowIst()
      });

      pushAudit('onboarding-docs-service', 'DOC_PACKET_GENERATED', batchId, 'SUCCESS');
      notify(
        'Onboarding Document Packet Sealed',
        'Created ' + batchId + ' (' + docs.join(', ') + ') for ' + cand.name + '.',
        'SCR-08',
        '[HRMS Portal] Document Packet Sealed: ' + batchId
      );
      app.toast('Generated & sealed ' + batchId + ' (' + docs.length + ' docs)', 'success');
      app.render();
    },

    resendESign: function (batchId) {
      var app = getApp();
      pushAudit('onboarding-docs-service', 'ESIGN_REMINDER_SENT', batchId, 'SUCCESS');
      notify(
        'e-Sign Reminder Dispatched',
        'Resent Aadhaar / Enterprise e-Sign signing link for ' + batchId + '.',
        'SCR-08',
        '[HRMS Portal] e-Sign Reminder Sent: ' + batchId
      );
      app.toast('Aadhaar / Enterprise e-Sign link resent for ' + batchId, 'info');
    },

    viewDocVault: function (batchId) {
      var D = ensureOpsData();
      D.opsUi.selectedVaultBatchId = batchId;
      pushAudit('onboarding-docs-service', 'WORM_VAULT_OPENED', batchId, 'SUCCESS');
      getApp().toast('Opened WORM-sealed packet ' + batchId + ' in Vault viewer', 'info');
      getApp().render();
    },

    closeDocVault: function () {
      var D = ensureOpsData();
      D.opsUi.selectedVaultBatchId = null;
      getApp().render();
    },

    selectEmployee: function (empId) {
      var D = ensureOpsData();
      D.opsUi.selectedEmployeeId = empId;
      getApp().render();
    },

    unmaskEmployeePii: function (empId) {
      var D = ensureOpsData();
      var app = getApp();
      var emp = D.employees.find(function (e) { return e.empId === empId; });
      if (!emp) return;

      if (D.opsUi.unmaskedPii[empId]) {
        delete D.opsUi.unmaskedPii[empId];
        app.render();
        return;
      }

      app.openPiiUnmask({
        employeeId: emp.empId,
        employeeName: emp.name,
        fields: ['PAN', 'UAN', 'Bank Account'],
        onUnmask: function () {
          D.opsUi.unmaskedPii[empId] = true;
          pushAudit('employee-master-service', 'PII_UNMASK_ALL', emp.empId, 'SUCCESS');
          notify(
            'Employee PII Unmasked',
            'Revealed PAN/UAN/Bank details for ' + emp.name + ' (' + emp.empId + '). Audit event logged.',
            'SCR-09',
            '[HRMS Portal] Security Alert: Employee PII Unmasked (' + emp.empId + ')'
          );
          app.toast('PII unmasked for ' + emp.empId + ' (Audit Logged)', 'info');
          app.render();
        }
      });
    },

    runPayrollBatch: function () {
      var D = ensureOpsData();
      var app = getApp();
      if (D.opsUi.payrollRunning) return;
      D.opsUi.payrollRunning = true;
      D.opsUi.payrollProgress = 20;
      D.opsUi.payrollStage = 'PROCESSING';
      app.toast('Triggered Kafka payroll batch...', 'info');
      if (app.state && app.state.currentScreen === 'SCR-10') app.render();

      var timer = setInterval(function () {
        D.opsUi.payrollProgress = Math.min(100, D.opsUi.payrollProgress + 40);
        if (D.opsUi.payrollProgress >= 100) {
          clearInterval(timer);
          D.opsUi.payrollRunning = false;
          D.opsUi.payrollStage = 'COMPLETED';
          var topBatch = D.payrollBatches[0];
          var newBatchId = 'PAY-2026-12-ALL';
          if (topBatch && topBatch.batchId === newBatchId) {
            topBatch.status = 'COMPLETED';
          } else if (!D.payrollBatches.some(function (b) { return b.batchId === newBatchId; })) {
            D.payrollBatches.unshift({
              batchId: newBatchId,
              month: 'December 2026',
              entity: 'NexaTech Cloud Systems Pvt. Ltd.',
              headcount: 1240,
              grossInr: 248540000,
              netInr: 196215400,
              epfInr: 26820000,
              tdsInr: 25504600,
              ecrStatus: 'PENDING_GEN',
              form16Status: 'SCHEDULED',
              status: 'COMPLETED'
            });
          }
          pushAudit('payroll-statutory-service', 'PAYROLL_BATCH_COMPLETED', newBatchId, 'SUCCESS');
          notify(
            'Monthly Payroll Batch Completed',
            'Completed Kafka payroll run ' + newBatchId + ' for 1,240 employees.',
            'SCR-10',
            '[HRMS Portal] Payroll Batch Completed: ' + newBatchId
          );
          app.toast('Monthly Payroll Batch ' + newBatchId + ' completed.', 'success');
        }
        if (app.state && app.state.currentScreen === 'SCR-10') {
          app.render();
        }
      }, 350);
    },

    exportEpfoEcr: function () {
      var D = ensureOpsData();
      var app = getApp();
      var batch = D.payrollBatches[0] || { batchId: 'PAY-2026-12-ALL', month: 'December 2026' };
      batch.ecrStatus = 'ECR_GENERATED';

      var lines = [
        '# EPFO ECR v2.0 Electronic Challan-cum-Return | Batch: ' + batch.batchId + ' | Period: ' + batch.month,
        '# Format: UAN#~#MEMBER_NAME#~#GROSS_WAGES#~#EPF_WAGES#~#EPS_WAGES#~#EDLI_WAGES#~#EPF_EE#~#EPS_ER#~#EPF_DIFF#~#NCP_DAYS#~#REFUND'
      ];
      (D.employees || []).forEach(function (emp, idx) {
        var slip = (D.payslips && D.payslips[idx]) || (D.payslips && D.payslips[0]) || { grossINR: 185000, epf: 11100 };
        var gross = Number(slip.grossINR) || 185000;
        var epfWages = 15000;
        var ee = Number(slip.epf) || 1800;
        var eps = 1250;
        var diff = Math.max(0, ee - eps);
        lines.push([
          emp.uanFull || '100987654821',
          emp.name,
          gross,
          epfWages,
          epfWages,
          epfWages,
          ee,
          eps,
          diff,
          0,
          0
        ].join('#~#'));
      });

      var filename = 'EPFO_ECR_' + batch.batchId + '.txt';
      if (window.HRMS_PDF && typeof window.HRMS_PDF.downloadTextFile === 'function') {
        window.HRMS_PDF.downloadTextFile(filename, lines.join('\n') + '\n', 'text/plain;charset=utf-8');
      }

      pushAudit('payroll-statutory-service', 'EPFO_ECR_EXPORT', batch.batchId, 'SUCCESS');
      notify(
        'EPFO ECR Exported',
        'Generated & downloaded EPFO ECR v2.0 file ' + filename + ' for ' + batch.batchId + '.',
        'SCR-10',
        '[HRMS Portal] EPFO ECR Generated: ' + batch.batchId
      );
      app.toast('EPFO ECR v2.0 challan exported: ' + filename, 'success');
      app.render();
    },

    runForm16Bulk: function () {
      var D = ensureOpsData();
      var app = getApp();
      if (D.payrollBatches[0]) D.payrollBatches[0].form16Status = 'TRACES_SIGNED';
      pushAudit('payroll-statutory-service', 'FORM16_BULK_RUN', 'FY-2026-27', 'SUCCESS');
      notify(
        'Form 16 Bulk Signing Queued',
        'Initiated TRACES Part A & B digital signing job for FY 2026-27.',
        'SCR-10',
        '[HRMS Portal] Form 16 Bulk Run Queued (FY 2026-27)'
      );
      app.toast('Form 16 Part A & B TRACES bulk signing job queued.', 'success');
      app.render();
    },

    setPayslipOpt: function (key, val) {
      var D = ensureOpsData();
      var app = getApp();
      D.opsUi[key] = val;

      if (key === 'payslipYear') {
        var actor = getActorInfo(D, app);
        var empSlips = D.payslips.filter(function (p) { return p.empId === actor.empId; });
        var slips = empSlips.length ? empSlips : D.payslips;
        var match = slips.find(function (s) { return s.financialYear === val; });
        if (match) D.opsUi.payslipMonth = match.month;
      }

      if (key === 'payslipRegime') {
        var actorInfo = getActorInfo(D, app);
        if (actorInfo.roleObj) actorInfo.roleObj.preferredTaxRegime = val;
        if (app.state && app.state.userProfiles && actorInfo.empId) {
          app.state.userProfiles[actorInfo.empId] = Object.assign(
            {},
            app.state.userProfiles[actorInfo.empId],
            { preferredTaxRegime: val }
          );
        }
        pushAudit('payroll-statutory-service', 'TAX_REGIME_UPDATED', actorInfo.empId + ':' + val, 'SUCCESS');
        notify(
          'Income Tax Regime Updated',
          'Switched tax calculation regime to ' + val + ' REGIME for ' + actorInfo.actorLabel + '.',
          'SCR-11',
          '[HRMS Portal] Tax Regime Updated to ' + val
        );
        app.toast('Updated tax regime to ' + val + ' Regime', 'success');
      }

      app.render();
    },

    downloadForm16: function () {
      var D = ensureOpsData();
      var app = getApp();
      if (!window.HRMS_PDF) {
        app.toast('PDF generator not available.', 'error');
        return;
      }
      var ctx = resolvePayslipContext(D, app);
      var slipWithRegime = Object.assign({}, ctx.activeSlip, {
        taxRegime: ctx.regime,
        financialYear: ctx.activeYear,
        month: ctx.activeMonth
      });
      var pdf = window.HRMS_PDF.generateForm16Pdf(ctx.displayEmp, slipWithRegime);
      window.HRMS_PDF.downloadPdf(pdf.filename, pdf.bytes, pdf.docType);

      pushAudit('payroll-statutory-service', 'FORM16_DOWNLOAD', ctx.displayEmp.empId + ' (' + ctx.activeYear + ')', 'SUCCESS');
      notify(
        'Form 16 PDF Downloaded',
        'Downloaded Form 16 certificate (' + pdf.filename + ') for ' + ctx.displayEmp.name + '.',
        'SCR-11',
        '[HRMS Portal] Form 16 Downloaded: ' + ctx.activeYear
      );
      app.toast('Downloaded Form 16 PDF: ' + pdf.filename, 'success');
    },

    submitTimesheet: function (e) {
      e.preventDefault();
      var D = ensureOpsData();
      var app = getApp();
      var actor = getActorInfo(D, app);
      var form = e.target;
      var hours = Number(form.hours.value) || 40;
      var proj = form.projectCode.value;
      var isBillable = proj.indexOf('PRJ-') === 0;
      var id = 'TS-2026-W50-' + Math.floor(10 + Math.random() * 89);

      D.timesheets.unshift({
        id: id,
        empId: actor.empId,
        empName: actor.name,
        week: form.week.value,
        projectCode: proj,
        shift: 'GENERAL_IST (09:30-18:30)',
        hours: hours,
        billableHours: isBillable ? hours : 0,
        nonBillableHours: isBillable ? 0 : hours,
        leaveHours: 0,
        billable: isBillable,
        notes: form.notes.value,
        status: 'PENDING_APPROVAL'
      });

      pushAudit('time-attendance-service', 'TIMESHEET_SUBMITTED', id, 'SUCCESS');
      notify(
        'Timesheet Submitted',
        'Submitted ' + id + ' (' + hours + 'h on ' + proj + ') for manager approval.',
        'SCR-12',
        '[HRMS Portal] Timesheet Submitted: ' + id
      );
      app.toast('Timesheet ' + id + ' submitted for manager approval.', 'success');
      app.render();
    },

    actTimesheet: function (id, status) {
      var D = ensureOpsData();
      var app = getApp();
      var ts = D.timesheets.find(function (t) { return t.id === id; });
      if (!ts) return;
      ts.status = status;
      pushAudit('time-attendance-service', 'TIMESHEET_' + status, id, status === 'REJECTED' ? 'REJECTED' : 'SUCCESS');
      notify(
        'Timesheet ' + (status === 'APPROVED' ? 'Approved' : 'Rejected'),
        'Marked ' + id + ' (' + ts.empName + ') as ' + status + '.',
        'SCR-12',
        '[HRMS Portal] Timesheet ' + status + ': ' + id
      );
      app.toast('Timesheet ' + id + ' marked ' + status, status === 'REJECTED' ? 'warning' : 'success');
      app.render();
    },

    submitResignation: function (e) {
      e.preventDefault();
      var D = ensureOpsData();
      var app = getApp();
      var form = e.target;
      var id = 'FNF-2026-' + Math.floor(412 + Math.random() * 500);
      var entName = (D.meta && D.meta.entities && D.meta.entities[0] && D.meta.entities[0].name) || 'NexaTech Cloud Systems Pvt. Ltd.';
      D.offboardingCases.unshift({
        id: id,
        empId: form.empId.value,
        empName: form.empName.value,
        department: 'Product Engineering',
        entity: entName,
        resignationDate: todayIsoDate(),
        lwd: form.lwd.value,
        noticeType: form.noticeType.value,
        assets: { laptop: false, yubikey: false, vpnToken: false, idBadge: false },
        leaveEncashment: 45000,
        gratuity: 0,
        noticeRecovery: 0,
        netPayable: 145000,
        fnfStatus: 'PENDING_MAKER_CHECKER'
      });

      pushAudit('employee-master-service', 'RESIGNATION_INITIATED', id, 'SUCCESS');
      notify(
        'Offboarding Initiated',
        'Created offboarding & asset clearance case ' + id + ' for ' + form.empName.value + '.',
        'SCR-13',
        '[HRMS Portal] Offboarding Initiated: ' + id
      );
      app.toast('Offboarding case ' + id + ' created.', 'success');
      app.render();
    },

    toggleAsset: function (fnfId, assetKey) {
      var D = ensureOpsData();
      var app = getApp();
      var c = D.offboardingCases.find(function (x) { return x.id === fnfId; });
      if (!c) return;
      if (!c.assets) c.assets = { laptop: false, yubikey: false, vpnToken: false, idBadge: false };
      c.assets[assetKey] = !c.assets[assetKey];
      pushAudit('employee-master-service', 'ASSET_CHECKLIST_UPDATED', fnfId + ':' + assetKey, 'SUCCESS');
      notify(
        'Offboarding Asset Updated',
        'Marked ' + assetKey + ' as ' + (c.assets[assetKey] ? 'cleared' : 'pending') + ' for ' + fnfId + '.',
        'SCR-13',
        '[HRMS Portal] Asset Clearance Updated: ' + fnfId
      );
      app.render();
    },

    approveFnf: function (fnfId) {
      var D = ensureOpsData();
      var app = getApp();
      var c = D.offboardingCases.find(function (x) { return x.id === fnfId; });
      if (!c) return;
      app.openMakerChecker({
        title: 'Full & Final (FnF) Settlement Sign-Off',
        entityId: c.id,
        action: 'APPROVED',
        summary: c.empName + ' (' + c.empId + ') — Net Payable ' + formatINR(c.netPayable),
        onConfirm: function () {
          c.fnfStatus = 'APPROVED';
          pushAudit('payroll-statutory-service', 'FNF_SETTLEMENT_APPROVED', c.id, 'SUCCESS');
          notify(
            'FnF Settlement Approved',
            '4-Eyes Maker-Checker approved FnF settlement ' + c.id + ' for ' + c.empName + '.',
            'SCR-13',
            '[HRMS Portal] FnF Settlement Approved: ' + c.id
          );
          app.toast('FnF Settlement ' + c.id + ' approved.', 'success');
          app.render();
        }
      });
    },

    broadcastEvict: function (cacheName) {
      var D = ensureOpsData();
      var app = getApp();
      var ts = nowIst();
      D.cachePolicies.forEach(function (p) {
        if (cacheName === 'ALL' || p.name === cacheName) {
          p.evictions = (Number(p.evictions) || 0) + 1;
          p.lastEvicted = ts;
        }
      });
      pushAudit('cache-management-service', 'REDIS_BROADCAST_EVICT', cacheName, 'SUCCESS');
      notify(
        'Redis Cache Eviction Broadcasted',
        'Published L1/L2 cache eviction across cluster for region: ' + cacheName + '.',
        'SCR-14',
        '[HRMS Portal] Cache Eviction Broadcast: ' + cacheName
      );
      app.toast('Redis Pub/Sub eviction broadcasted for ' + cacheName, 'success');
      app.render();
    },

    syncKeycloak: function () {
      var D = ensureOpsData();
      var app = getApp();
      D.keycloakSync.lastSync = nowIst();
      D.keycloakSync.status = 'SYNCED';
      D.keycloakSync.rolesCount = Object.keys(D.roles || {}).length || D.keycloakSync.rolesCount || 10;
      pushAudit('user-iam-service', 'KEYCLOAK_ROLE_SYNC', D.keycloakSync.realm, 'SUCCESS');
      notify(
        'Keycloak RBAC Roles Synchronized',
        'Synchronized ' + D.keycloakSync.rolesCount + ' enterprise roles from realm ' + D.keycloakSync.realm + '.',
        'SCR-14',
        '[HRMS Portal] Keycloak RBAC Synced'
      );
      app.toast('Keycloak RBAC roles synchronized (' + D.keycloakSync.rolesCount + ' roles).', 'success');
      app.render();
    },

    setAuditSearch: function (val) {
      var D = ensureOpsData();
      D.opsUi.auditSearch = val;
      var tbody = document.getElementById('audit-log-tbody');
      if (tbody) {
        tbody.innerHTML = buildAuditRowsHtml(D);
      } else {
        getApp().render();
      }
    },

    setAuditFilter: function (key, val) {
      var D = ensureOpsData();
      D.opsUi[key] = val;
      var tbody = document.getElementById('audit-log-tbody');
      if (tbody) {
        tbody.innerHTML = buildAuditRowsHtml(D);
      } else {
        getApp().render();
      }
    },

    exportAuditCsv: function () {
      var D = ensureOpsData();
      var app = getApp();
      var rows = getFilteredAuditLogs(D);
      var header = ['id', 'timestamp', 'actor', 'role', 'service', 'action', 'entityId', 'outcome', 'trace_id', 'sha256_checksum'];
      var csvLines = [header.join(',')];
      rows.forEach(function (a) {
        csvLines.push([
          csvCell(a.id),
          csvCell(a.timestamp),
          csvCell(a.actor),
          csvCell(a.role),
          csvCell(a.service),
          csvCell(a.action),
          csvCell(a.entityId),
          csvCell(a.outcome),
          csvCell(a.trace_id),
          csvCell(a.sha256_checksum)
        ].join(','));
      });

      var filename = 'hrms_audit_logs_' + todayIsoDate() + '.csv';
      if (window.HRMS_PDF && typeof window.HRMS_PDF.downloadTextFile === 'function') {
        window.HRMS_PDF.downloadTextFile(filename, csvLines.join('\n') + '\n', 'text/csv;charset=utf-8');
      }

      pushAudit('audit-log-service', 'AUDIT_CSV_EXPORT', filename, 'SUCCESS');
      notify(
        'Compliance Audit CSV Exported',
        'Exported ' + rows.length + ' WORM audit records to ' + filename + '.',
        'SCR-15',
        '[HRMS Portal] Audit Log CSV Exported'
      );
      app.toast('Exported ' + rows.length + ' audit records to ' + filename, 'success');
      var tbody = document.getElementById('audit-log-tbody');
      if (tbody) tbody.innerHTML = buildAuditRowsHtml(D);
    }
  };

  // --------------------------------------------------------------------------
  // Register SCR-06 through SCR-15 on window.HRMS_SCREENS_OPS
  // --------------------------------------------------------------------------
  window.HRMS_SCREENS_OPS = {
    'SCR-06': renderScr06,
    'SCR-07': renderScr07,
    'SCR-08': renderScr08,
    'SCR-09': renderScr09,
    'SCR-10': renderScr10,
    'SCR-11': renderScr11,
    'SCR-12': renderScr12,
    'SCR-13': renderScr13,
    'SCR-14': renderScr14,
    'SCR-15': renderScr15
  };
})();
