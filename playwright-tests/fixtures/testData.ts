export interface Supplier {
  name: string;
  domain: string;
  testProduct: string;
  expectedPrice: number;
  inStock: boolean;
}

export interface TestUser {
  email: string;
  role: string;
  permissions: string[];
}

export interface TestTask {
  intent: string;
  priority: number;
  expectedSuppliers: number;
  timeout: number;
}

export const testSuppliers: Supplier[] = [
  {
    name: 'HD Supply Solutions',
    domain: 'hdsupplysolutions.com',
    testProduct: 'HVAC Filter Prime13 14x20',
    expectedPrice: 18.97,
    inStock: true,
  },
  {
    name: 'Grainger',
    domain: 'grainger.com',
    testProduct: 'Industrial Socket 20A',
    expectedPrice: 12.45,
    inStock: true,
  },
  {
    name: 'Lowe\'s Pro Supply',
    domain: 'lowes.com',
    testProduct: 'Electrical Outlet 15A',
    expectedPrice: 4.99,
    inStock: true,
  },
];

export const testUsers: TestUser[] = [
  {
    email: 'test.user@example.com',
    role: 'standard_user',
    permissions: ['search', 'compare'],
  },
  {
    email: 'compliance.officer@example.com',
    role: 'compliance',
    permissions: ['search', 'compare', 'audit_view'],
  },
];

export const testTasks: TestTask[] = [
  {
    intent: 'Find cheapest HVAC filter',
    priority: 1,
    expectedSuppliers: 3,
    timeout: 120000,
  },
  {
    intent: 'Compare prices for industrial supplies',
    priority: 2,
    expectedSuppliers: 3,
    timeout: 180000,
  },
];

export const policyRules = {
  allowedDomains: [
    'hdsupplysolutions.com',
    'grainger.com',
    'lowes.com',
    'homedepot.com',
  ],
  forbiddenActions: ['bulk_download', 'mass_delete', 'scrape_all'],
  rateLimits: {
    requestsPerMinute: 20,
    concurrentSessions: 5,
  },
  operatingHours: {
    start: '08:00',
    end: '20:00',
    timezone: 'UTC',
  },
};

export const auditLogStructure = {
  requiredFields: [
    'timestamp',
    'taskId',
    'userId',
    'action',
    'supplier',
    'result',
    'duration',
  ],
  piiToRedact: ['email', 'phone', 'credit_card', 'ssn'],
  retentionPeriod: 2557, // 7 years in days
};

export const testProducts = {
  hvacFilters: [
    'Prime13 14x20',
    'MERV 11 16x25',
    'Pleated Air Filter 20x20',
  ],
  electrical: [
    '20A Industrial Socket',
    '15A Outlet GFCI',
    'Circuit Breaker 30A',
  ],
  plumbing: [
    'PVC Pipe 2 inch',
    'Copper Elbow 1/2 inch',
    'Shower Head Delta',
  ],
};

export const errorScenarios = {
  networkTimeout: {
    timeoutMs: 30000,
    retryAttempts: 3,
    backoffMultiplier: 2,
  },
  websiteUnavailable: {
    statusCodes: [503, 502, 404],
    expectedBehavior: 'skip_and_log',
  },
  antiBotDetection: {
    indicators: ['captcha', 'rate_limit', 'blocked'],
    recoveryStrategy: 'retry_with_delay',
  },
};

export const performanceThresholds = {
  taskCompletion: {
    simpleSearch: 120000, // 2 minutes
    multiSupplier: 180000, // 3 minutes
  },
  realTimeLatency: 500, // 500ms
  concurrentUsers: 50,
  memoryLimitMB: 2048, // 2GB
  databaseQueryTime: 5000, // 5 seconds
};
