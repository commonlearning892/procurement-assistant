export const supplierConfig = {
  // Define all supplier configurations
  suppliers: {
    "grainger": {
      name: "Grainger",
      baseUrl: "https://www.grainger.com",
      loginUrl: "https://www.grainger.com/customer/login",
      loginPagePattern: /.*grainger\.com.*login.*/i,
      // Domain patterns to monitor for navigation
      navigationPatterns: [
        /.*grainger\.com.*/i,
      ],
      selectors: {
        email: 'input[name="email"], input[type="email"]',
        password: 'input[name="password"], input[type="password"]',
        loginButton: 'button[type="submit"], input[type="submit"]',
        username: 'input[name="username"], input[type="text"]'
      },
      automationConfig: {
        injectionScript: "grainger-automation.js",
        triggerDelay: 2000
      }
    },
    "hdsupply": {
      name: "HD Supply",
      baseUrl: "https://www.hdsupply.com",
      loginUrl: "https://www.hdsupply.com/account/signin",
      loginPagePattern: /.*hdsupply\.com.*signin.*/i,
      navigationPatterns: [
        /.*hdsupply\.com.*/i,
      ],
      selectors: {
        email: 'input[name="email"], input[type="email"]',
        password: 'input[name="password"], input[type="password"]',
        loginButton: 'button[type="submit"], input[type="submit"]',
        username: 'input[name="username"], input[type="text"]'
      },
      automationConfig: {
        injectionScript: "hdsupply-automation.js",
        triggerDelay: 2000
      }
    },
    "lowes": {
      name: "Lowe's",
      baseUrl: "https://www.lowes.com",
      loginUrl: "https://www.lowes.com/ol/ip/login",
      loginPagePattern: /.*lowes\.com.*login.*/i,
      navigationPatterns: [
        /.*lowes\.com.*/i,
      ],
      selectors: {
        email: 'input[name="email"], input[type="email"]',
        password: 'input[name="password"], input[type="password"]',
        loginButton: 'button[type="submit"], input[type="submit"]',
        username: 'input[name="username"], input[type="text"]'
      },
      automationConfig: {
        injectionScript: "lowes-automation.js",
        triggerDelay: 2000
      }
    }
  },
  
  // Global automation settings
  automation: {
    browserConfig: {
      headless: false, // Headed mode as requested
      devtools: false,
      slowMo: 0,
      timeout: 30000,
      viewport: { width: 1920, height: 1080 }
    },
    
    // WebSocket configuration for frontend communication
    websocket: {
      port: 8080,
      path: "/ws"
    },
    
    // Service configuration
    service: {
      port: 3001,
      corsOrigin: "*"
    },
    
    // Kill switch settings
    killSwitch: {
      enabled: true,
      emergencyStopKey: "ESCAPE_EMERGENCY_STOP"
    }
  }
};

export function getSupplierByUrl(url) {
  const urlStr = url.toString();
  
  for (const [supplierId, config] of Object.entries(supplierConfig.suppliers)) {
    if (config.navigationPatterns.some(pattern => pattern.test(urlStr))) {
      return { supplierId, config };
    }
  }
  
  return null;
}

export function isLoginPage(url) {
  const urlStr = url.toString();
  for (const config of Object.values(supplierConfig.suppliers)) {
    if (config.loginPagePattern.test(urlStr)) {
      return true;
    }
  }
  return false;
}

export function getSupplierConfig(supplierId) {
  return supplierConfig.suppliers[supplierId];
}
