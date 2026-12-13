/**
 * NexaTech Enterprise HRMS Portal — Canonical Prototype Data Store
 * Covers all 15 screens (SCR-01..SCR-15) and 10 IT & product company RBAC roles.
 */
window.HRMS_DATA = {
  meta: {
    orgName: 'NexaTech Enterprise HRMS',
    environment: 'UAT-INDIA-PROD-MIRROR',
    entities: [
      { id: 'ENT-01', name: 'NexaTech Cloud Systems Pvt. Ltd.', code: 'IN-NTC-01', tan: 'BLRN12345A', epfoCode: 'BG/BNG/0048219' },
      { id: 'ENT-02', name: 'NexaTech Digital Solutions LLP', code: 'IN-NTD-02', tan: 'HYDN98765B', epfoCode: 'AP/HYD/0091422' }
    ]
  },

  roles: {
    ROLE_EMPLOYEE: {
      id: 'ROLE_EMPLOYEE',
      label: 'Software Engineer (Employee)',
      short: 'Employee',
      user: 'Ananya Deshmukh',
      email: 'ananya.d@nexatech.in',
      empId: 'EMP-10042',
      department: 'Product Engineering',
      phone: '+91 98450 10042',
      entity: 'NexaTech Cloud Systems Pvt. Ltd.',
      preferredTaxRegime: 'NEW',
      emailNotificationsEnabled: true,
      landing: 'SCR-02'
    },
    ROLE_MANAGER: {
      id: 'ROLE_MANAGER',
      label: 'Engineering Manager',
      short: 'Engg Manager',
      user: 'Rajeshwar Menon',
      email: 'rajeshwar.m@nexatech.in',
      empId: 'EMP-10018',
      department: 'Cloud Platform Delivery',
      phone: '+91 98450 10018',
      entity: 'NexaTech Cloud Systems Pvt. Ltd.',
      preferredTaxRegime: 'NEW',
      emailNotificationsEnabled: true,
      landing: 'SCR-02'
    },
    ROLE_PRODUCT_MANAGER: {
      id: 'ROLE_PRODUCT_MANAGER',
      label: 'Product Manager',
      short: 'Product Mgr',
      user: 'Neha Bansal',
      email: 'neha.b@nexatech.in',
      empId: 'EMP-10046',
      department: 'Core Product Suite',
      phone: '+91 98450 10046',
      entity: 'NexaTech Digital Solutions LLP',
      preferredTaxRegime: 'OLD',
      emailNotificationsEnabled: true,
      landing: 'SCR-02'
    },
    ROLE_HR_OPS: {
      id: 'ROLE_HR_OPS',
      label: 'HR Operations',
      short: 'HR Ops',
      user: 'Divya Ramachandran',
      email: 'divya.r@nexatech.in',
      empId: 'EMP-10031',
      department: 'People Operations',
      phone: '+91 98450 10031',
      entity: 'NexaTech Digital Solutions LLP',
      preferredTaxRegime: 'NEW',
      emailNotificationsEnabled: true,
      landing: 'SCR-08'
    },
    ROLE_HR_RECRUITER: {
      id: 'ROLE_HR_RECRUITER',
      label: 'HR Recruiter',
      short: 'Recruiter',
      user: 'Meera Krishnan',
      email: 'meera.k@nexatech.in',
      empId: 'EMP-10025',
      department: 'Talent Acquisition',
      phone: '+91 98450 10025',
      entity: 'NexaTech Cloud Systems Pvt. Ltd.',
      preferredTaxRegime: 'NEW',
      emailNotificationsEnabled: true,
      landing: 'SCR-04'
    },
    ROLE_HR_HEAD: {
      id: 'ROLE_HR_HEAD',
      label: 'HR Head',
      short: 'HR Head',
      user: 'Kavitha Sundaram',
      email: 'kavitha.s@nexatech.in',
      empId: 'EMP-10008',
      department: 'Human Resources Leadership',
      phone: '+91 98450 10008',
      entity: 'NexaTech Cloud Systems Pvt. Ltd.',
      preferredTaxRegime: 'OLD',
      emailNotificationsEnabled: true,
      landing: 'SCR-03'
    },
    ROLE_FINANCE: {
      id: 'ROLE_FINANCE',
      label: 'Finance & Payroll',
      short: 'Finance',
      user: 'Nitin Kulkarni',
      email: 'nitin.k@nexatech.in',
      empId: 'EMP-10019',
      department: 'Finance & Statutory',
      phone: '+91 98450 10019',
      entity: 'NexaTech Cloud Systems Pvt. Ltd.',
      preferredTaxRegime: 'OLD',
      emailNotificationsEnabled: true,
      landing: 'SCR-10'
    },
    ROLE_RISK_AUDITOR: {
      id: 'ROLE_RISK_AUDITOR',
      label: 'Risk & Compliance Auditor',
      short: 'Risk Auditor',
      user: 'Siddharth Verma',
      email: 'siddharth.v@nexatech.in',
      empId: 'EMP-10012',
      department: 'Risk & Compliance',
      phone: '+91 98450 10012',
      entity: 'NexaTech Cloud Systems Pvt. Ltd.',
      preferredTaxRegime: 'NEW',
      emailNotificationsEnabled: true,
      landing: 'SCR-06'
    },
    ROLE_VP_HEAD: {
      id: 'ROLE_VP_HEAD',
      label: 'VP Head',
      short: 'VP Head',
      user: 'Arvind Krishnan',
      email: 'arvind.k@nexatech.in',
      empId: 'EMP-10005',
      department: 'VP Engineering & Product',
      phone: '+91 98450 10005',
      entity: 'NexaTech Cloud Systems Pvt. Ltd.',
      preferredTaxRegime: 'OLD',
      emailNotificationsEnabled: true,
      landing: 'SCR-03'
    },
    ROLE_SUPER_ADMIN: {
      id: 'ROLE_SUPER_ADMIN',
      label: 'Portal Admin',
      short: 'Portal Admin',
      user: 'Karthik Subramanian',
      email: 'karthik.s@nexatech.in',
      empId: 'EMP-10001',
      department: 'Enterprise IT & IAM',
      phone: '+91 98450 10001',
      entity: 'NexaTech Cloud Systems Pvt. Ltd.',
      preferredTaxRegime: 'NEW',
      emailNotificationsEnabled: true,
      landing: 'SCR-03'
    }
  },

  screens: [
    {
      id: 'SCR-01',
      route: '/login',
      title: 'HRMS Portal — Complete HR Solution',
      group: 'Auth',
      fr: 'FR-02',
      service: 'Keycloak OIDC',
      iconKey: 'lock',
      roles: ['ROLE_EMPLOYEE', 'ROLE_MANAGER', 'ROLE_PRODUCT_MANAGER', 'ROLE_HR_OPS', 'ROLE_HR_RECRUITER', 'ROLE_HR_HEAD', 'ROLE_FINANCE', 'ROLE_RISK_AUDITOR', 'ROLE_VP_HEAD', 'ROLE_SUPER_ADMIN']
    },
    {
      id: 'SCR-02',
      route: '/dashboard/user',
      title: 'Employee & Team Dashboard',
      group: 'Dashboards',
      fr: 'FR-08, FR-09, FR-11',
      service: 'employee-master / time',
      iconKey: 'home',
      roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_EMPLOYEE', 'ROLE_MANAGER', 'ROLE_PRODUCT_MANAGER', 'ROLE_FINANCE', 'ROLE_HR_OPS', 'ROLE_HR_RECRUITER', 'ROLE_RISK_AUDITOR']
    },
    {
      id: 'SCR-03',
      route: '/dashboard/admin',
      title: 'Operations Command Center',
      group: 'Dashboards',
      fr: 'FR-01, FR-02',
      service: 'api-gateway BFF',
      iconKey: 'grid',
      roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_HR_RECRUITER', 'ROLE_RISK_AUDITOR', 'ROLE_HR_OPS', 'ROLE_FINANCE']
    },
    {
      id: 'SCR-04',
      route: '/recruitment/jds',
      title: 'Job Requisitions & JD Matrix',
      group: 'Talent & Risk',
      fr: 'FR-03',
      service: 'recruitment-service',
      iconKey: 'briefcase',
      roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_HR_RECRUITER', 'ROLE_MANAGER', 'ROLE_PRODUCT_MANAGER']
    },
    {
      id: 'SCR-05',
      route: '/recruitment/candidates',
      title: 'Candidate ATS & Pre-Onboarding',
      group: 'Talent & Risk',
      fr: 'FR-03',
      service: 'recruitment-service',
      iconKey: 'users',
      roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_HR_RECRUITER']
    },
    {
      id: 'SCR-06',
      route: '/risk-audit/queue',
      title: 'Pre-Onboarding Risk & 4-Eyes',
      group: 'Talent & Risk',
      fr: 'FR-04, FR-05',
      service: 'risk-audit-service',
      iconKey: 'shield',
      roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_RISK_AUDITOR', 'ROLE_HR_OPS']
    },
    {
      id: 'SCR-07',
      route: '/bgv/cases',
      title: 'BGV Tracking & WORM Reports',
      group: 'Talent & Risk',
      fr: 'FR-06, NFR-08',
      service: 'bgv-service',
      iconKey: 'check-badge',
      roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_RISK_AUDITOR', 'ROLE_HR_OPS', 'ROLE_HR_RECRUITER']
    },
    {
      id: 'SCR-08',
      route: '/onboarding/documents',
      title: 'Offer, Appointment & e-Sign Vault',
      group: 'Core HR & Ops',
      fr: 'FR-07',
      service: 'onboarding-docs-service',
      iconKey: 'document',
      roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_HR_OPS', 'ROLE_HR_RECRUITER', 'ROLE_EMPLOYEE']
    },
    {
      id: 'SCR-09',
      route: '/employees/directory',
      title: 'Employee Master & Allocation',
      group: 'Core HR & Ops',
      fr: 'FR-08',
      service: 'employee-master-service',
      iconKey: 'id-card',
      roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_HR_OPS', 'ROLE_MANAGER', 'ROLE_PRODUCT_MANAGER']
    },
    {
      id: 'SCR-10',
      route: '/payroll/console',
      title: 'Payroll Batch, ECR & Form 16',
      group: 'Payroll & Time',
      fr: 'FR-09, FR-10',
      service: 'payroll-statutory-service',
      iconKey: 'banknotes',
      roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_FINANCE']
    },
    {
      id: 'SCR-11',
      route: '/payroll/my-payslips',
      title: 'My Payslips & Tax Regime',
      group: 'Payroll & Time',
      fr: 'FR-09, FR-10',
      service: 'payroll-statutory-service',
      iconKey: 'receipt',
      roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_FINANCE', 'ROLE_EMPLOYEE', 'ROLE_MANAGER', 'ROLE_PRODUCT_MANAGER', 'ROLE_HR_OPS', 'ROLE_HR_RECRUITER', 'ROLE_RISK_AUDITOR']
    },
    {
      id: 'SCR-12',
      route: '/time/timesheets',
      title: 'Shifts, Leave & Timesheets',
      group: 'Payroll & Time',
      fr: 'FR-11',
      service: 'time-attendance-service',
      iconKey: 'clock',
      roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_EMPLOYEE', 'ROLE_MANAGER', 'ROLE_PRODUCT_MANAGER', 'ROLE_HR_OPS']
    },
    {
      id: 'SCR-13',
      route: '/offboarding/fnf',
      title: 'Offboarding & FnF Settlement',
      group: 'Core HR & Ops',
      fr: 'FR-12, FR-05',
      service: 'employee-master + payroll',
      iconKey: 'logout',
      roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_HR_OPS', 'ROLE_FINANCE', 'ROLE_EMPLOYEE']
    },
    {
      id: 'SCR-14',
      route: '/admin/cache',
      title: 'Redis Cache Policy & Eviction',
      group: 'Platform Admin',
      fr: 'FR-14',
      service: 'cache-management-service',
      iconKey: 'server',
      roles: ['ROLE_SUPER_ADMIN']
    },
    {
      id: 'SCR-15',
      route: '/admin/audit-logs',
      title: 'Immutable Audit Log Viewer',
      group: 'Platform Admin',
      fr: 'FR-15',
      service: 'audit-log-service',
      iconKey: 'clipboard-list',
      roles: ['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_RISK_AUDITOR', 'ROLE_FINANCE']
    }
  ],

  requisitions: [
    {
      id: 'REQ-2026-041',
      title: 'Senior Java / Spring Boot Microservices Engineer',
      department: 'Core Cloud Platform',
      location: 'Bengaluru (Hybrid)',
      client: 'NexaCloud SaaS Suite',
      band: 'L4 (6-9 Yrs)',
      ctcRange: '₹22-30 LPA',
      openings: 4,
      filled: 1,
      status: 'OPEN',
      competencies: [
        { skill: 'Java 21 / Spring Boot 3', weight: 35, minLevel: 'Expert' },
        { skill: 'Apache Kafka & Event-Driven', weight: 25, minLevel: 'Advanced' },
        { skill: 'PostgreSQL & Redis', weight: 20, minLevel: 'Advanced' },
        { skill: 'Kubernetes / AWS EKS', weight: 20, minLevel: 'Intermediate' }
      ]
    },
    {
      id: 'REQ-2026-042',
      title: 'Lead Angular 18 & TypeScript UI Architect',
      department: 'Enterprise Product UI',
      location: 'Hyderabad (Hybrid)',
      client: 'NexaPay FinTech Product',
      band: 'L5 (8-12 Yrs)',
      ctcRange: '₹28-38 LPA',
      openings: 2,
      filled: 0,
      status: 'OPEN',
      competencies: [
        { skill: 'Angular 18 / RxJS / Signals', weight: 40, minLevel: 'Expert' },
        { skill: 'Tailwind CSS & Design Systems', weight: 25, minLevel: 'Advanced' },
        { skill: 'OAuth2 / OIDC / Keycloak SPA', weight: 20, minLevel: 'Advanced' },
        { skill: 'Web Performance & A11y', weight: 15, minLevel: 'Intermediate' }
      ]
    },
    {
      id: 'REQ-2026-043',
      title: 'Site Reliability Engineer (Kubernetes & Observability)',
      department: 'Cloud & Infra Ops',
      location: 'Pune (Remote-Flex)',
      client: 'Internal Core Platform',
      band: 'L3 (4-6 Yrs)',
      ctcRange: '₹16-22 LPA',
      openings: 3,
      filled: 2,
      status: 'OPEN',
      competencies: [
        { skill: 'Kubernetes / Helm / ArgoCD', weight: 40, minLevel: 'Advanced' },
        { skill: 'Prometheus / Grafana / OTel', weight: 30, minLevel: 'Advanced' },
        { skill: 'Terraform / AWS', weight: 30, minLevel: 'Intermediate' }
      ]
    },
    {
      id: 'REQ-2026-044',
      title: 'Senior Data Engineer (PySpark & Databricks)',
      department: 'Data & AI Practice',
      location: 'Chennai (Hybrid)',
      client: 'NexaInsights Telemetry',
      band: 'L4 (5-8 Yrs)',
      ctcRange: '₹20-27 LPA',
      openings: 2,
      filled: 2,
      status: 'CLOSED',
      competencies: [
        { skill: 'PySpark / Delta Lake', weight: 45, minLevel: 'Expert' },
        { skill: 'Databricks / Unity Catalog', weight: 35, minLevel: 'Advanced' },
        { skill: 'SQL & Data Modeling', weight: 20, minLevel: 'Advanced' }
      ]
    }
  ],

  candidates: [
    {
      id: 'CAN-9012',
      name: 'Aarav Sharma',
      email: 'aarav.sharma@gmail.com',
      phone: '+91 98450 21904',
      reqId: 'REQ-2026-041',
      reqTitle: 'Senior Java / Spring Boot Microservices Engineer',
      department: 'Core Cloud Platform',
      location: 'Bengaluru (Hybrid)',
      currentOrg: 'Infosys Finacle',
      expYears: 7.5,
      noticeDays: 30,
      expectedCtc: '₹27.5 LPA',
      proposedJoiningDate: '2027-01-11',
      jdMatchPct: 92,
      stage: 'OFFER_APPROVED',
      preOnboardingTriggered: true,
      bgvCaseId: 'BGV-2026-771'
    },
    {
      id: 'CAN-9013',
      name: 'Priya Nair',
      email: 'priya.nair@outlook.com',
      phone: '+91 97401 88321',
      reqId: 'REQ-2026-042',
      reqTitle: 'Lead Angular 18 & TypeScript UI Architect',
      department: 'Enterprise Product UI',
      location: 'Hyderabad (Hybrid)',
      currentOrg: 'TCS Digital',
      expYears: 9.0,
      noticeDays: 60,
      expectedCtc: '₹34.0 LPA',
      proposedJoiningDate: '2027-02-02',
      jdMatchPct: 78,
      stage: 'FINAL_ROUND_CLEARED',
      preOnboardingTriggered: false,
      bgvCaseId: null
    },
    {
      id: 'CAN-9014',
      name: 'Rohan Kulkarni',
      email: 'rohan.kulkarni@yahoo.in',
      phone: '+91 99220 44118',
      reqId: 'REQ-2026-041',
      reqTitle: 'Senior Java / Spring Boot Microservices Engineer',
      department: 'Core Cloud Platform',
      location: 'Bengaluru (Hybrid)',
      currentOrg: 'Wipro BFSI',
      expYears: 6.2,
      noticeDays: 15,
      expectedCtc: '₹24.0 LPA',
      proposedJoiningDate: '2027-01-04',
      jdMatchPct: 88,
      stage: 'PRE_ONBOARDING',
      preOnboardingTriggered: true,
      bgvCaseId: 'BGV-2026-772'
    },
    {
      id: 'CAN-9015',
      name: 'Sneha Iyer',
      email: 'sneha.iyer@gmail.com',
      phone: '+91 98802 77519',
      reqId: 'REQ-2026-043',
      reqTitle: 'Site Reliability Engineer (Kubernetes & Observability)',
      department: 'Cloud & Infra Ops',
      location: 'Pune (Remote-Flex)',
      currentOrg: 'Cognizant Cloud',
      expYears: 4.8,
      noticeDays: 45,
      expectedCtc: '₹21.0 LPA',
      proposedJoiningDate: '2027-01-25',
      jdMatchPct: 64,
      stage: 'FINAL_ROUND_CLEARED',
      preOnboardingTriggered: false,
      bgvCaseId: null
    },
    {
      id: 'CAN-9016',
      name: 'Vikramaditya Joshi',
      email: 'vikram.joshi@proton.me',
      phone: '+91 96112 33094',
      reqId: 'REQ-2026-041',
      reqTitle: 'Senior Java / Spring Boot Microservices Engineer',
      department: 'Core Cloud Platform',
      location: 'Bengaluru (Hybrid)',
      currentOrg: 'Paytm Payments Bank',
      expYears: 8.1,
      noticeDays: 30,
      expectedCtc: '₹29.5 LPA',
      proposedJoiningDate: '2027-01-18',
      jdMatchPct: 95,
      stage: 'PRE_ONBOARDING',
      preOnboardingTriggered: true,
      bgvCaseId: 'BGV-2026-773'
    }
  ],

  riskQueue: [
    {
      id: 'RSK-2026-8841',
      candidateId: 'CAN-9014',
      name: 'Rohan Kulkarni',
      role: 'Senior Java / Spring Boot Microservices Engineer',
      reqId: 'REQ-2026-041',
      jdMatchScore: 88,
      matchedSkills: ['Java 21', 'Spring Boot 3', 'PostgreSQL', 'Redis'],
      missingSkills: ['Apache Kafka'],
      panMasked: 'BGHPR****K',
      duplicatePanFlag: true,
      duplicateRef: 'EMP-104892 (Active in NexaTech Digital Solutions LLP)',
      bgvException: 'AMBER_EPFO_OVERLAP',
      status: 'PENDING_MAKER_CHECKER',
      checkerStatus: 'PENDING_CHECKER',
      makerBy: 'Meera Krishnan (Recruiter)',
      checkerBy: null,
      justification: ''
    },
    {
      id: 'RSK-2026-8842',
      candidateId: 'CAN-9012',
      name: 'Aarav Sharma',
      role: 'Senior Java / Spring Boot Microservices Engineer',
      reqId: 'REQ-2026-041',
      jdMatchScore: 92,
      matchedSkills: ['Java 21', 'Spring Boot 3', 'Kafka', 'Kubernetes', 'PostgreSQL'],
      missingSkills: [],
      panMasked: 'ABCDE****F',
      duplicatePanFlag: false,
      duplicateRef: null,
      bgvException: 'GREEN_CLEAR',
      status: 'APPROVED',
      checkerStatus: 'APPROVED',
      makerBy: 'Meera Krishnan (Recruiter)',
      checkerBy: 'Siddharth Verma (Risk Auditor)',
      justification: 'Continuous 7.5y EPFO service verified; all JD competencies matched.'
    },
    {
      id: 'RSK-2026-8843',
      candidateId: 'CAN-9015',
      name: 'Sneha Iyer',
      role: 'Site Reliability Engineer (Kubernetes & Observability)',
      reqId: 'REQ-2026-043',
      jdMatchScore: 64,
      matchedSkills: ['Terraform', 'AWS'],
      missingSkills: ['Kubernetes', 'Prometheus / OTel'],
      panMasked: 'LMNPQ****R',
      duplicatePanFlag: false,
      duplicateRef: null,
      bgvException: 'RED_JD_THRESHOLD_GAP',
      status: 'PENDING_MAKER_CHECKER',
      checkerStatus: 'PENDING_CHECKER',
      makerBy: 'Meera Krishnan (Recruiter)',
      checkerBy: null,
      justification: ''
    }
  ],

  bgvCases: [
    {
      caseId: 'BGV-2026-771',
      candidateId: 'CAN-9012',
      candidateName: 'Aarav Sharma',
      vendor: 'AuthBridge India',
      vendorRef: 'AB-2026-994120',
      overallStatus: 'GREEN',
      slaDays: '4 / 7 days',
      wormDocId: 'WORM-S3-99201-AB77',
      sha256: '8f4e2a91c0b7d31e5a8f92014c6b8e3d9a1f4c7b2e8d5a0c3f6b9e2d1a4c7b80',
      updatedAt: '2026-12-08 14:22 IST',
      checks: [
        { name: 'Identity & PAN Verification (NSDL)', status: 'GREEN', remark: 'PAN & Aadhaar seeded, exact match' },
        { name: 'Current & Permanent Address', status: 'GREEN', remark: 'Digital geo-tagged verification passed' },
        { name: 'Highest Education (B.Tech NIT Surathkal)', status: 'GREEN', remark: 'Registrar verified (2018 batch)' },
        { name: 'Previous Employment (2 Employers)', status: 'GREEN', remark: 'EPFO UAN service history matched' },
        { name: 'Court & Criminal Database', status: 'GREEN', remark: 'No adverse records across 28 states' }
      ]
    },
    {
      caseId: 'BGV-2026-772',
      candidateId: 'CAN-9014',
      candidateName: 'Rohan Kulkarni',
      vendor: 'First Advantage',
      vendorRef: 'FADV-IN-448102',
      overallStatus: 'AMBER',
      slaDays: '6 / 7 days',
      wormDocId: 'WORM-S3-99214-FA19',
      sha256: '3c1d9e4a7b2f805c6d1e3a9b4c7f2d8e5a0b3c6f9d2e1a4b7c0d3e6f9a2b5c81',
      updatedAt: '2026-12-09 09:10 IST',
      checks: [
        { name: 'Identity & PAN Verification (NSDL)', status: 'AMBER', remark: 'Duplicate PAN alert flagged in Risk Queue' },
        { name: 'Current & Permanent Address', status: 'GREEN', remark: 'Bengaluru address verified' },
        { name: 'Highest Education (M.Tech IIIT-H)', status: 'GREEN', remark: 'Verified via NAD DigiLocker' },
        { name: 'Previous Employment (2 Employers)', status: 'AMBER', remark: '14-day EPFO UAN overlap noted for 4-Eyes review' },
        { name: 'Court & Criminal Database', status: 'GREEN', remark: 'Clear' }
      ]
    },
    {
      caseId: 'BGV-2026-773',
      candidateId: 'CAN-9016',
      candidateName: 'Vikramaditya Joshi',
      vendor: 'AuthBridge India',
      vendorRef: 'AB-2026-994388',
      overallStatus: 'IN_PROGRESS',
      slaDays: '2 / 7 days',
      wormDocId: 'WORM-S3-99219-AB04',
      sha256: '7a9b1c3d5e7f90123456789abcdef0123456789abcdef0123456789abcdef012',
      updatedAt: '2026-12-09 11:05 IST',
      checks: [
        { name: 'Identity & PAN Verification (NSDL)', status: 'GREEN', remark: 'Valid PAN verified' },
        { name: 'Current & Permanent Address', status: 'GREEN', remark: 'Bengaluru address verified' },
        { name: 'Highest Education (B.E. RVCE)', status: 'IN_PROGRESS', remark: 'Awaiting university registrar response' },
        { name: 'Previous Employment (Paytm)', status: 'IN_PROGRESS', remark: 'EPFO UAN history check queued' },
        { name: 'Court & Criminal Database', status: 'GREEN', remark: 'Clear' }
      ]
    }
  ],

  docBatches: [
    {
      batchId: 'DOC-PKT-2026-301',
      candidate: 'Aarav Sharma (CAN-9012)',
      candidateId: 'CAN-9012',
      entity: 'NexaTech Cloud Systems Pvt. Ltd.',
      docs: ['Offer Letter', 'Joining Letter', 'Appointment Letter', 'NDA'],
      eSignEnabled: true,
      eSignStatus: 'SIGNED',
      wormHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      createdAt: '2026-12-07 17:40 IST'
    },
    {
      batchId: 'DOC-PKT-2026-302',
      candidate: 'Rohan Kulkarni (CAN-9014)',
      candidateId: 'CAN-9014',
      entity: 'NexaTech Cloud Systems Pvt. Ltd.',
      docs: ['Offer Letter', 'NDA'],
      eSignEnabled: true,
      eSignStatus: 'PENDING_ESIGN',
      wormHash: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
      createdAt: '2026-12-08 16:05 IST'
    },
    {
      batchId: 'DOC-PKT-2026-303',
      candidate: 'Vikramaditya Joshi (CAN-9016)',
      candidateId: 'CAN-9016',
      entity: 'NexaTech Digital Solutions LLP',
      docs: ['Offer Letter', 'Appointment Letter', 'NDA'],
      eSignEnabled: true,
      eSignStatus: 'SIGNED',
      wormHash: 'd4735e3a265e16eee03f59718b9b5d03019c07d8b6c51f90da3a666eec13ab35',
      createdAt: '2026-12-08 12:15 IST'
    }
  ],

  employees: [
    {
      empId: 'EMP-10042',
      name: 'Ananya Deshmukh',
      email: 'ananya.d@nexatech.in',
      designation: 'Senior Software Engineer',
      department: 'Product Engineering',
      location: 'Bengaluru (BLR-SEZ)',
      entity: 'NexaTech Cloud Systems Pvt. Ltd.',
      entityCode: 'IN-NTC-01',
      tan: 'BLRN12345A',
      panMasked: 'ABCDE****F',
      panFull: 'ABCDE4821F',
      uanMasked: '1009****4821',
      uanFull: '100987654821',
      bankMasked: 'HDFC **** 8842',
      bankFull: 'HDFC0000241 / 50100234918842',
      status: 'ACTIVE',
      manager: 'Rajeshwar Menon',
      allocations: [
        { projectCode: 'PRJ-NEXA-401', client: 'NexaCloud Core Platform', pct: 80, type: 'BILLABLE', period: 'Apr 2026 - Mar 2027' },
        { projectCode: 'INT-COE-JAVA', client: 'Internal Java CoE', pct: 20, type: 'INTERNAL', period: 'Apr 2026 - Mar 2027' }
      ]
    },
    {
      empId: 'EMP-10043',
      name: 'Karthikeya Rao',
      email: 'karthikeya.r@nexatech.in',
      designation: 'Cloud DevOps Lead',
      department: 'Cloud & Infra Ops',
      location: 'Hyderabad (HYD-HiTech)',
      entity: 'NexaTech Digital Solutions LLP',
      entityCode: 'IN-NTD-02',
      tan: 'HYDN98765B',
      panMasked: 'FGHIJ****K',
      panFull: 'FGHIJ9012K',
      uanMasked: '1011****7734',
      uanFull: '101122337734',
      bankMasked: 'ICIC **** 3109',
      bankFull: 'ICIC0000512 / 000901233109',
      status: 'ACTIVE',
      manager: 'Rajeshwar Menon',
      allocations: [
        { projectCode: 'PRJ-PAY-882', client: 'NexaPay FinTech Gateway', pct: 100, type: 'BILLABLE', period: 'Jan 2026 - Dec 2026' }
      ]
    },
    {
      empId: 'EMP-10044',
      name: 'Shruti Chatterjee',
      email: 'shruti.c@nexatech.in',
      designation: 'QA Automation Specialist',
      department: 'Enterprise Product UI',
      location: 'Pune (PNQ-Hinjewadi)',
      entity: 'NexaTech Cloud Systems Pvt. Ltd.',
      entityCode: 'IN-NTC-01',
      tan: 'BLRN12345A',
      panMasked: 'KLMNO****P',
      panFull: 'KLMNO3314P',
      uanMasked: '1007****9120',
      uanFull: '100765439120',
      bankMasked: 'SBIN **** 6610',
      bankFull: 'SBIN0004412 / 309812346610',
      status: 'ACTIVE',
      manager: 'Rajeshwar Menon',
      allocations: [
        { projectCode: 'BENCH-POOL-PNQ', client: 'Internal Bench Pool (Product QA)', pct: 100, type: 'BENCH', period: 'Nov 2026 - Present' }
      ]
    },
    {
      empId: 'EMP-10045',
      name: 'Arjun Malhotra',
      email: 'arjun.m@nexatech.in',
      designation: 'Data Platform Engineer',
      department: 'Data & AI Practice',
      location: 'Chennai (MAA-Tidel)',
      entity: 'NexaTech Cloud Systems Pvt. Ltd.',
      entityCode: 'IN-NTC-01',
      tan: 'BLRN12345A',
      panMasked: 'PQRST****U',
      panFull: 'PQRST7721U',
      uanMasked: '1014****2298',
      uanFull: '101455662298',
      bankMasked: 'AXIS **** 4421',
      bankFull: 'UTIB0000102 / 91801002344421',
      status: 'NOTICE_PERIOD',
      manager: 'Rajeshwar Menon',
      allocations: [
        { projectCode: 'PRJ-INSIGHT-209', client: 'NexaInsights Telemetry', pct: 100, type: 'BILLABLE', period: 'May 2026 - Dec 2026' }
      ]
    },
    {
      empId: 'EMP-10046',
      name: 'Neha Bansal',
      email: 'neha.b@nexatech.in',
      designation: 'Product Manager',
      department: 'Core Product Suite',
      location: 'Bengaluru (BLR-SEZ)',
      entity: 'NexaTech Digital Solutions LLP',
      entityCode: 'IN-NTD-02',
      tan: 'HYDN98765B',
      panMasked: 'VWXYZ****A',
      panFull: 'VWXYZ5590A',
      uanMasked: '1008****6612',
      uanFull: '100833446612',
      bankMasked: 'KOTK **** 1920',
      bankFull: 'KKBK0000422 / 441209871920',
      status: 'ACTIVE',
      manager: 'Arvind Krishnan',
      allocations: [
        { projectCode: 'PROD-HRMS-CORE', client: 'HRMS Core Product Suite', pct: 100, type: 'INTERNAL', period: 'Jan 2026 - Dec 2026' }
      ]
    }
  ],

  payrollBatches: [
    {
      batchId: 'PAY-2026-12-ALL',
      month: 'December 2026',
      entity: 'NexaTech Cloud Systems Pvt. Ltd.',
      headcount: 1240,
      grossInr: 248540000,
      netInr: 196215400,
      epfInr: 26820000,
      tdsInr: 25504600,
      ecrStatus: 'PENDING_GEN',
      form16Status: 'SCHEDULED',
      status: 'PROCESSING'
    },
    {
      batchId: 'PAY-2026-11-ALL',
      month: 'November 2026',
      entity: 'All India Entities (Consolidated)',
      headcount: 1650,
      grossInr: 335340000,
      netInr: 264892200,
      epfInr: 36000000,
      tdsInr: 34447800,
      ecrStatus: 'ECR_GENERATED',
      form16Status: 'TRACES_SIGNED',
      status: 'COMPLETED'
    },
    {
      batchId: 'PAY-2026-10-ALL',
      month: 'October 2026',
      entity: 'All India Entities (Consolidated)',
      headcount: 1638,
      grossInr: 332100000,
      netInr: 262410000,
      epfInr: 35640000,
      tdsInr: 34050000,
      ecrStatus: 'FILED_EPFO',
      form16Status: 'TRACES_SIGNED',
      status: 'COMPLETED'
    }
  ],

  payslips: [
    {
      id: 'PSL-2026-11',
      empId: 'EMP-10042',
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
    },
    {
      id: 'PSL-2026-10',
      empId: 'EMP-10042',
      financialYear: 'FY 2026-27',
      month: 'October 2026',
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
    },
    {
      id: 'PSL-2026-09',
      empId: 'EMP-10042',
      financialYear: 'FY 2026-27',
      month: 'September 2026',
      taxRegime: 'NEW',
      basic: 92500,
      hra: 46250,
      special: 36250,
      bonus: 5000,
      grossINR: 180000,
      epf: 11100,
      pt: 200,
      tdsNew: 21200,
      tdsOld: 26400
    },
    {
      id: 'PSL-2026-03',
      empId: 'EMP-10042',
      financialYear: 'FY 2025-26',
      month: 'March 2026',
      taxRegime: 'OLD',
      basic: 85000,
      hra: 42500,
      special: 32500,
      bonus: 15000,
      grossINR: 175000,
      epf: 10200,
      pt: 200,
      tdsNew: 20100,
      tdsOld: 24300
    }
  ],

  timesheets: [
    {
      id: 'TS-2026-W49-01',
      empId: 'EMP-10042',
      empName: 'Ananya Deshmukh',
      week: '2026-W49 (Nov 30 - Dec 06)',
      projectCode: 'PRJ-NEXA-401',
      shift: 'GENERAL_IST (09:30-18:30)',
      hours: 40,
      billableHours: 40,
      nonBillableHours: 0,
      leaveHours: 0,
      billable: true,
      notes: 'NexaCloud API gateway Kafka consumer cutover & integration tests',
      status: 'PENDING_APPROVAL'
    },
    {
      id: 'TS-2026-W49-02',
      empId: 'EMP-10043',
      empName: 'Karthikeya Rao',
      week: '2026-W49 (Nov 30 - Dec 06)',
      projectCode: 'PRJ-PAY-882',
      shift: 'UK_SHIFT (13:30-22:30)',
      hours: 32,
      billableHours: 32,
      nonBillableHours: 0,
      leaveHours: 8,
      billable: true,
      notes: 'EKS cluster upgrade to 1.31 & OTel collector tuning',
      status: 'PENDING_APPROVAL'
    },
    {
      id: 'TS-2026-W49-03',
      empId: 'EMP-10044',
      empName: 'Shruti Chatterjee',
      week: '2026-W49 (Nov 30 - Dec 06)',
      projectCode: 'BENCH-POOL-PNQ',
      shift: 'GENERAL_IST (09:30-18:30)',
      hours: 40,
      billableHours: 0,
      nonBillableHours: 40,
      leaveHours: 0,
      billable: false,
      notes: 'Playwright automation framework upskilling & regression suite',
      status: 'APPROVED'
    },
    {
      id: 'TS-2026-W48-01',
      empId: 'EMP-10045',
      empName: 'Arjun Malhotra',
      week: '2026-W48 (Nov 23 - Nov 29)',
      projectCode: 'PRJ-INSIGHT-209',
      shift: 'GENERAL_IST (09:30-18:30)',
      hours: 40,
      billableHours: 36,
      nonBillableHours: 4,
      leaveHours: 0,
      billable: true,
      notes: 'Databricks Delta Lake ingestion pipeline handover',
      status: 'APPROVED'
    }
  ],

  offboardingCases: [
    {
      id: 'FNF-2026-410',
      empId: 'EMP-10045',
      empName: 'Arjun Malhotra',
      department: 'Data & AI Practice',
      entity: 'NexaTech Cloud Systems Pvt. Ltd.',
      resignationDate: '2026-11-15',
      lwd: '2026-12-31',
      noticeType: 'Serving 45-Day Notice',
      assets: { laptop: true, yubikey: true, vpnToken: true, idBadge: false },
      leaveEncashment: 64500,
      gratuity: 185000,
      noticeRecovery: 0,
      netPayable: 249500,
      fnfStatus: 'PENDING_MAKER_CHECKER'
    },
    {
      id: 'FNF-2026-411',
      empId: 'EMP-10029',
      empName: 'Swati Deshpande',
      department: 'Core Product Suite',
      entity: 'NexaTech Digital Solutions LLP',
      resignationDate: '2026-10-20',
      lwd: '2026-11-30',
      noticeType: '30-Day Buyout',
      assets: { laptop: true, yubikey: true, vpnToken: true, idBadge: true },
      leaveEncashment: 32000,
      gratuity: 80400,
      noticeRecovery: 0,
      netPayable: 112400,
      fnfStatus: 'APPROVED'
    }
  ],

  cachePolicies: [
    {
      name: 'iam:rbac:roles',
      service: 'user-iam-service',
      l1Ttl: '60s',
      l2Ttl: '15m',
      hitRate: '99.4%',
      evictions: 12,
      lastEvicted: '2026-12-09 02:15 UTC'
    },
    {
      name: 'emp:master:profile',
      service: 'employee-master-service',
      l1Ttl: '120s',
      l2Ttl: '30m',
      hitRate: '96.8%',
      evictions: 48,
      lastEvicted: '2026-12-09 03:40 UTC'
    },
    {
      name: 'payroll:tax:slabs',
      service: 'payroll-statutory-service',
      l1Ttl: '10m',
      l2Ttl: '24h',
      hitRate: '99.9%',
      evictions: 2,
      lastEvicted: '2026-12-01 00:00 UTC'
    },
    {
      name: 'bgv:vendor:status',
      service: 'bgv-service',
      l1Ttl: '30s',
      l2Ttl: '5m',
      hitRate: '91.2%',
      evictions: 104,
      lastEvicted: '2026-12-09 03:55 UTC'
    }
  ],

  keycloakSync: {
    realm: 'hrms-enterprise',
    status: 'SYNCED',
    rolesCount: 10,
    lastSync: '2026-12-09 03:30:00 UTC'
  },

  auditLogs: [
    {
      id: 'AUD-998101',
      timestamp: '2026-12-09 09:42:18 IST',
      actor: 'Siddharth Verma (EMP-10012)',
      role: 'ROLE_RISK_AUDITOR',
      service: 'risk-audit-service',
      action: 'RISK_QUEUE_VIEW',
      entityId: 'RSK-2026-8841',
      outcome: 'SUCCESS',
      trace_id: 'tr-4a91f02c-88b1-4e12',
      sha256_checksum: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae'
    },
    {
      id: 'AUD-998100',
      timestamp: '2026-12-09 09:35:02 IST',
      actor: 'Nitin Kulkarni (EMP-10019)',
      role: 'ROLE_FINANCE',
      service: 'payroll-statutory-service',
      action: 'EPFO_ECR_EXPORT',
      entityId: 'PAY-2026-11-ALL',
      outcome: 'SUCCESS',
      trace_id: 'tr-7c12d84a-11f9-40a8',
      sha256_checksum: '4e07408562bedb8b60ce05c1decfe3ad16b72230967de01f640b7e4729b49fce'
    },
    {
      id: 'AUD-998099',
      timestamp: '2026-12-09 09:22:41 IST',
      actor: 'Divya Ramachandran (EMP-10031)',
      role: 'ROLE_HR_OPS',
      service: 'employee-master-service',
      action: 'PII_UNMASK_PAN',
      entityId: 'EMP-10042',
      outcome: 'SUCCESS',
      trace_id: 'tr-9d31e55b-22c4-4b99',
      sha256_checksum: 'ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d'
    },
    {
      id: 'AUD-998098',
      timestamp: '2026-12-09 08:55:11 IST',
      actor: 'Karthik Subramanian (EMP-10001)',
      role: 'ROLE_SUPER_ADMIN',
      service: 'cache-management-service',
      action: 'REDIS_BROADCAST_EVICT',
      entityId: 'iam:rbac:roles',
      outcome: 'SUCCESS',
      trace_id: 'tr-1b88a77f-90d3-41c0',
      sha256_checksum: '7902699be42c8a8e46fbbb4501726517e86b22c56a189f7625a6da49081b2451'
    }
  ],

  notifications: [
    {
      id: 'NTF-1001',
      timestamp: '2026-12-09 09:35:02 IST',
      title: 'EPFO ECR Export Generated',
      message: 'Exported EPFO ECR v2.0 challan file for PAY-2026-11-ALL.',
      screenId: 'SCR-10',
      actor: 'Nitin Kulkarni (EMP-10019)',
      read: false,
      emailDispatch: {
        status: 'DISPATCHED',
        recipient: 'nitin.k@nexatech.in',
        subject: '[HRMS Portal] EPFO ECR Export Generated',
        messageId: 'sim-mail-1001',
        dispatchedAt: '2026-12-09 09:35:02 IST'
      }
    },
    {
      id: 'NTF-1000',
      timestamp: '2026-12-09 09:18:45 IST',
      title: 'Offer & Appointment Packet Signed',
      message: 'Aarav Sharma (CAN-9012) completed Aadhaar e-Sign for DOC-PKT-2026-301.',
      screenId: 'SCR-08',
      actor: 'Divya Ramachandran (EMP-10031)',
      read: true,
      emailDispatch: {
        status: 'DISPATCHED',
        recipient: 'divya.r@nexatech.in',
        subject: '[HRMS Portal] Offer & Appointment Packet Signed',
        messageId: 'sim-mail-1000',
        dispatchedAt: '2026-12-09 09:18:45 IST'
      }
    }
  ]
};
