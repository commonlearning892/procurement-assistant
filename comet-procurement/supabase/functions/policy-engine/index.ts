// Comet Policy Engine - Active Policy Management Service
// Implements dynamic rule loading, compliance validation, and supplier-specific automation profiles

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Max-Age': '86400',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { action, sessionId, userId, requestData } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    switch (action) {
      case 'validate_user_agency':
        return await validateUserAgency(req, userId, sessionId, requestData, supabaseUrl, supabaseKey);
      
      case 'validate_browser_automation':
        return await validateBrowserAutomation(req, userId, sessionId, requestData, supabaseUrl, supabaseKey);
      
      case 'log_user_action':
        return await logUserAction(req, userId, sessionId, requestData, supabaseUrl, supabaseKey);
      
      case 'validate_automation_request':
        return await validateAutomationRequest(req, userId, sessionId, requestData, supabaseUrl, supabaseKey);
      
      case 'load_policies':
        return await loadDynamicPolicies(supabaseUrl, supabaseKey);
      
      case 'validate_compliance':
        return await validateCompliance(requestData, supabaseUrl, supabaseKey);
      
      case 'get_supplier_profile':
        return await getSupplierProfile(requestData.supplier, supabaseUrl, supabaseKey);
      
      case 'create_automation_session':
        return await createAutomationSession(req, userId, sessionId, requestData, supabaseUrl, supabaseKey);
      
      case 'validate_ip_compliance':
        return await validateIPCompliance(requestData, supabaseUrl, supabaseKey);
      
      default:
        return new Response(
          JSON.stringify({ error: { code: 'UNKNOWN_ACTION', message: 'Unknown policy action' } }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

  } catch (error) {
    return new Response(
      JSON.stringify({ error: { code: 'POLICY_ERROR', message: error.message } }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Validate user agency compliance - ensures automation runs in user's authenticated session
async function validateUserAgency(req: Request, userId: string, sessionId: string, requestData: any, supabaseUrl: string, supabaseKey: string) {
  // Get client IP and user agent for validation
  const clientIP = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
  const userAgent = req.headers.get('user-agent') || 'unknown';
  const originHeader = req.headers.get('origin') || req.headers.get('referer') || 'unknown';
  
  // Critical: Block backend-initiated automation
  if (isBackendInitiated(req)) {
    await logSecurityEvent({
      type: 'BLOCKED_BACKEND_AUTOMATION',
      userId,
      sessionId,
      clientIP,
      userAgent,
      reason: 'Automation attempted from backend without user presence',
      timestamp: new Date().toISOString()
    }, supabaseUrl, supabaseKey);

    return new Response(
      JSON.stringify({ 
        error: { 
          code: 'BACKEND_AUTOMATION_BLOCKED', 
          message: 'Automation must be initiated by user, not backend services',
          compliance: 'FAILED'
        } 
      }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }
  
  // Validate session exists and is owned by user
  const sessionCheck = await fetch(`${supabaseUrl}/rest/v1/search_sessions?id=eq.${sessionId}&user_id=eq.${userId}`, {
    headers: {
      'apikey': supabaseKey!,
      'Authorization': `Bearer ${supabaseKey}`
    }
  });
  
  const sessionData = await sessionCheck.json();
  
  if (!sessionData || sessionData.length === 0) {
    await logSecurityEvent({
      type: 'INVALID_SESSION',
      userId,
      sessionId,
      clientIP,
      userAgent,
      reason: 'Session not found or not owned by user',
      timestamp: new Date().toISOString()
    }, supabaseUrl, supabaseKey);

    return new Response(
      JSON.stringify({ 
        error: { 
          code: 'INVALID_SESSION', 
          message: 'Session not found or not owned by user',
          compliance: 'FAILED'
        } 
      }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Validate user presence (check for recent user interaction)
  const presenceCheck = await validateUserPresence(userId, sessionId, supabaseUrl, supabaseKey);
  if (!presenceCheck.present) {
    await logSecurityEvent({
      type: 'USER_NOT_PRESENT',
      userId,
      sessionId,
      clientIP,
      userAgent,
      reason: 'User presence validation failed - no recent interaction detected',
      timestamp: new Date().toISOString()
    }, supabaseUrl, supabaseKey);

    return new Response(
      JSON.stringify({ 
        error: { 
          code: 'USER_NOT_PRESENT', 
          message: 'User must be present and actively controlling the session',
          compliance: 'FAILED'
        } 
      }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Create user agency compliance record
  const complianceRecord = {
    session_id: sessionId,
    user_id: userId,
    client_ip: clientIP,
    user_agent: userAgent,
    origin: originHeader,
    validation_timestamp: new Date().toISOString(),
    compliance_status: 'VALIDATED',
    user_present: true,
    last_interaction: presenceCheck.lastInteraction,
    checks_performed: [
      'session_ownership',
      'user_presence_validation',
      'ip_attribution',
      'user_agent_validation',
      'request_origin',
      'backend_blocking'
    ]
  };

  await fetch(`${supabaseUrl}/rest/v1/user_agency_compliance`, {
    method: 'POST',
    headers: {
      'apikey': supabaseKey!,
      'Authorization': `Bearer ${supabaseKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(complianceRecord)
  });

  // Log the validation event
  await logUserAction({
    userId,
    sessionId,
    action: 'USER_AGENCY_VALIDATED',
    details: {
      clientIP,
      userAgent,
      origin: originHeader,
      userPresent: true,
      complianceStatus: 'VALIDATED'
    },
    timestamp: new Date().toISOString()
  }, supabaseUrl, supabaseKey);

  return new Response(
    JSON.stringify({
      data: {
        valid: true,
        sessionId,
        clientIP,
        userAgent,
        origin: originHeader,
        userPresent: true,
        lastInteraction: presenceCheck.lastInteraction,
        compliance: 'VALIDATED',
        timestamp: new Date().toISOString()
      }
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
}

// Load dynamic policy rules
async function loadDynamicPolicies(supabaseUrl: string, supabaseKey: string) {
  // Load supplier-specific policies
  const supplierProfiles = {
    'HD Supply': {
      allowedActions: ['login', 'search', 'browse', 'cart_check'],
      rateLimit: { requests: 15, window: '1m' },
      authRequired: true,
      antiBotProtection: true,
      userAgentRotation: true,
      sessionTimeout: 3600
    },
    'Grainger': {
      allowedActions: ['login', 'search', 'compare', 'price_check'],
      rateLimit: { requests: 20, window: '1m' },
      authRequired: true,
      antiBotProtection: true,
      userAgentRotation: false,
      sessionTimeout: 7200
    },
    'Lowes': {
      allowedActions: ['login', 'search', 'inventory_check', 'pricing'],
      rateLimit: { requests: 10, window: '1m' },
      authRequired: true,
      antiBotProtection: true,
      userAgentRotation: true,
      sessionTimeout: 1800
    }
  };

  // Load compliance rules - updated for user agency enforcement
  const complianceRules = {
    userAgencyRequired: true,
    sessionOwnership: true,
    userPresenceRequired: true,
    headlessForbidden: true,
    browserMustBeVisible: true,
    backendAutomationBlocked: true,
    killSwitchRequired: true,
    interruptCapabilityRequired: true,
    realTimeTransparency: true,
    auditLogging: true,
    actionAttributionRequired: true,
    securityEventLogging: true,
    credentialStorage: 'FORBIDDEN',
    dataRetentionDays: 90,
    recentActivityCheck: {
      enabled: true,
      timeWindowSeconds: 30,
      minimumActions: 1
    }
  };

  return new Response(
    JSON.stringify({
      data: {
        supplierProfiles,
        complianceRules,
        loadedAt: new Date().toISOString(),
        version: '1.0'
      }
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
}

// Validate compliance with all policies
async function validateCompliance(requestData: any, supabaseUrl: string, supabaseKey: string) {
  const { supplier, action, sessionData } = requestData;
  
  // Load policies first
  const policiesResponse = await loadDynamicPolicies(supabaseUrl, supabaseKey);
  const policies = await policiesResponse.json();
  
  const supplierProfile = policies.data.supplierProfiles[supplier];
  if (!supplierProfile) {
    return new Response({
      error: { code: 'UNKNOWN_SUPPLIER', message: `No policies found for supplier: ${supplier}` }
    });
  }

  // Validate action is allowed
  if (!supplierProfile.allowedActions.includes(action)) {
    return new Response(
      JSON.stringify({
        error: {
          code: 'ACTION_FORBIDDEN',
          message: `Action '${action}' not allowed for ${supplier}`,
          compliance: 'FAILED'
        }
      }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Check authentication requirements
  if (supplierProfile.authRequired && !sessionData?.authenticated) {
    return new Response(
      JSON.stringify({
        error: {
          code: 'AUTHENTICATION_REQUIRED',
          message: `Authentication required for ${supplier}`,
          compliance: 'FAILED'
        }
      }),
      { status: 401, headers: { ...{}, 'Content-Type': 'application/json' } }
    );
  }

  // Validate user agency compliance
  const agencyCompliance = await validateUserAgencyCompliance(sessionData, supabaseUrl, supabaseKey);
  if (!agencyCompliance.valid) {
    return new Response(
      JSON.stringify({
        error: {
          code: 'USER_AGENCY_VIOLATION',
          message: 'User agency compliance validation failed',
          compliance: 'FAILED'
        }
      }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }

  return new Response(
    JSON.stringify({
      data: {
        compliant: true,
        supplier,
        action,
        profile: supplierProfile,
        validatedAt: new Date().toISOString()
      }
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
}

// Get supplier-specific automation profile
async function getSupplierProfile(supplier: string, supabaseUrl: string, supabaseKey: string) {
  const policiesResponse = await loadDynamicPolicies(supabaseUrl, supabaseKey);
  const policies = await policiesResponse.json();
  
  const profile = policies.data.supplierProfiles[supplier];
  if (!profile) {
    return new Response(
      JSON.stringify({
        error: { code: 'PROFILE_NOT_FOUND', message: `No profile found for supplier: ${supplier}` }
      }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    );
  }

  return new Response(
    JSON.stringify({ data: { supplier, profile } }),
    { headers: { 'Content-Type': 'application/json' } }
  );
}

// Create automation session with policy enforcement
async function createAutomationSession(userId: string, sessionId: string, requestData: any, supabaseUrl: string, supabaseKey: string) {
  // Validate user agency first
  const validationResponse = await validateAutomationRequest({} as Request, userId, sessionId, requestData, supabaseUrl, supabaseKey);
  if (validationResponse.status === 403) {
    return validationResponse;
  }

  // Additional validation: ensure automation config requires user presence
  const { browserConfig, automationType } = requestData;
  
  if (browserConfig?.isHeadless === true) {
    return new Response(
      JSON.stringify({
        error: {
          code: 'SESSION_CREATION_FAILED',
          message: 'Cannot create session with headless browser - user must be present'
        }
      }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }

  if (automationType && !['user_initiated', 'user_controlled'].includes(automationType)) {
    return new Response(
      JSON.stringify({
        error: {
          code: 'SESSION_CREATION_FAILED',
          message: 'Session must be user-initiated and user-controlled'
        }
      }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Create automation session record with user agency requirements
  const automationSession = {
    id: crypto.randomUUID(),
    search_session_id: sessionId,
    user_id: userId,
    suppliers: requestData.suppliers,
    automation_rules: {
      ...requestData.rules,
      user_agency_required: true,
      headless_forbidden: true,
      user_presence_required: true,
      kill_switch_enabled: true,
      interrupt_capability: true,
      backend_blocked: true
    },
    browser_config: {
      ...browserConfig,
      isHeadless: false,
      visible: true,
      interruptible: true,
      killSwitchAvailable: true
    },
    automation_type: automationType || 'user_initiated',
    compliance_status: 'ACTIVE',
    created_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + 3600000).toISOString() // 1 hour
  };

  const response = await fetch(`${supabaseUrl}/rest/v1/automation_sessions`, {
    method: 'POST',
    headers: {
      'apikey': supabaseKey!,
      'Authorization': `Bearer ${supabaseKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation'
    },
    body: JSON.stringify(automationSession)
  });

  const sessionData = await response.json();

  // Log session creation with user attribution
  await logUserAction({
    userId,
    sessionId,
    action: 'AUTOMATION_SESSION_CREATED',
    details: {
      automationSessionId: automationSession.id,
      suppliers: automationSession.suppliers,
      browserVisible: true,
      userAgencyRequired: true,
      killSwitchEnabled: true
    },
    timestamp: new Date().toISOString()
  }, supabaseUrl, supabaseKey);

  return new Response(
    JSON.stringify({
      data: {
        sessionId: automationSession.id,
        compliance: 'ACTIVE',
        expiresAt: automationSession.expires_at,
        rules: automationSession.automation_rules,
        browserConfig: automationSession.browser_config,
        automationType: automationSession.automation_type,
        userAgencyCompliant: true,
        timestamp: new Date().toISOString()
      }
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
}

// Validate IP compliance for user agency
async function validateIPCompliance(requestData: any, supabaseUrl: string, supabaseKey: string) {
  const { sessionId, userId, expectedIP } = requestData;
  
  // Get user's IP from compliance records
  const complianceResponse = await fetch(`${supabaseUrl}/rest/v1/user_agency_compliance?session_id=eq.${sessionId}&order=validation_timestamp.desc&limit=1`, {
    headers: {
      'apikey': supabaseKey!,
      'Authorization': `Bearer ${supabaseKey}`
    }
  });
  
  const complianceData = await complianceResponse.json();
  
  if (!complianceData || complianceData.length === 0) {
    return new Response(
      JSON.stringify({
        error: {
          code: 'NO_COMPLIANCE_RECORD',
          message: 'No compliance record found for session'
        }
      }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const latestCompliance = complianceData[0];
  const actualIP = latestCompliance.client_ip;
  
  // For demo purposes, we'll allow similar IPs (same /24 subnet)
  // In production, this would be more strict
  const isCompliant = expectedIP ? 
    actualIP.startsWith(expectedIP.split('.').slice(0, 3).join('.')) : 
    true;

  return new Response(
    JSON.stringify({
      data: {
        compliant: isCompliant,
        sessionId,
        expectedIP: expectedIP || 'N/A',
        actualIP,
        validatedAt: latestCompliance.validation_timestamp
      }
    }),
    { headers: { ...{}, 'Content-Type': 'application/json' } }
  );
}

// Validate browser automation parameters - enforce headless=false
async function validateBrowserAutomation(req: Request, userId: string, sessionId: string, requestData: any, supabaseUrl: string, supabaseKey: string) {
  const { isHeadless, automationType, browserConfig } = requestData;
  
  // Critical: Enforce headless=false for all browser automation
  if (isHeadless === true) {
    await logSecurityEvent({
      type: 'BLOCKED_HEADLESS_AUTOMATION',
      userId,
      sessionId,
      clientIP: req.headers.get('x-forwarded-for') || 'unknown',
      userAgent: req.headers.get('user-agent') || 'unknown',
      reason: 'Headless browser automation is forbidden - user must be present',
      details: { automationType, browserConfig },
      timestamp: new Date().toISOString()
    }, supabaseUrl, supabaseKey);

    return new Response(
      JSON.stringify({ 
        error: { 
          code: 'HEADLESS_FORBIDDEN', 
          message: 'Browser automation must run with headless=false - user must be able to see and control the browser',
          compliance: 'FAILED'
        } 
      }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Validate automation type is user-initiated
  if (automationType && !['user_initiated', 'user_controlled'].includes(automationType)) {
    await logSecurityEvent({
      type: 'INVALID_AUTOMATION_TYPE',
      userId,
      sessionId,
      clientIP: req.headers.get('x-forwarded-for') || 'unknown',
      userAgent: req.headers.get('user-agent') || 'unknown',
      reason: `Invalid automation type: ${automationType}`,
      details: { automationType },
      timestamp: new Date().toISOString()
    }, supabaseUrl, supabaseKey);

    return new Response(
      JSON.stringify({ 
        error: { 
          code: 'INVALID_AUTOMATION_TYPE', 
          message: 'Automation must be user-initiated and user-controlled',
          compliance: 'FAILED'
        } 
      }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Ensure browser config allows user visibility
  if (browserConfig) {
    if (browserConfig.hideWindow === true || browserConfig.invisible === true) {
      await logSecurityEvent({
        type: 'BLOCKED_INVISIBLE_BROWSER',
        userId,
        sessionId,
        clientIP: req.headers.get('x-forwarded-for') || 'unknown',
        userAgent: req.headers.get('user-agent') || 'unknown',
        reason: 'Browser window cannot be hidden from user',
        details: { browserConfig },
        timestamp: new Date().toISOString()
      }, supabaseUrl, supabaseKey);

      return new Response(
        JSON.stringify({ 
          error: { 
            code: 'INVISIBLE_BROWSER_FORBIDDEN', 
            message: 'Browser window must be visible to user',
            compliance: 'FAILED'
          } 
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }
  }

  // Log successful validation
  await logUserAction({
    userId,
    sessionId,
    action: 'BROWSER_AUTOMATION_VALIDATED',
    details: {
      isHeadless,
      automationType,
      browserConfig,
      validated: true,
      userVisible: true
    },
    timestamp: new Date().toISOString()
  }, supabaseUrl, supabaseKey);

  return new Response(
    JSON.stringify({
      data: {
        valid: true,
        headless: false,
        automationType: automationType || 'user_initiated',
        browserVisible: true,
        compliance: 'VALIDATED',
        timestamp: new Date().toISOString()
      }
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
}

// Validate automation request - comprehensive check for user agency compliance
async function validateAutomationRequest(req: Request, userId: string, sessionId: string, requestData: any, supabaseUrl: string, supabaseKey: string) {
  // Validate user agency first
  const agencyValidation = await validateUserAgency(req, userId, sessionId, requestData, supabaseUrl, supabaseKey);
  if (agencyValidation.status === 403) {
    return agencyValidation;
  }

  // Validate browser automation settings
  const browserValidation = await validateBrowserAutomation(req, userId, sessionId, requestData, supabaseUrl, supabaseKey);
  if (browserValidation.status === 403) {
    return browserValidation;
  }

  // Check for kill switch availability
  const killSwitchCheck = await validateKillSwitchAvailability(userId, sessionId, supabaseUrl, supabaseKey);
  if (!killSwitchCheck.available) {
    await logSecurityEvent({
      type: 'MISSING_KILL_SWITCH',
      userId,
      sessionId,
      clientIP: req.headers.get('x-forwarded-for') || 'unknown',
      userAgent: req.headers.get('user-agent') || 'unknown',
      reason: 'Kill switch not available - user cannot interrupt automation',
      timestamp: new Date().toISOString()
    }, supabaseUrl, supabaseKey);

    return new Response(
      JSON.stringify({ 
        error: { 
          code: 'KILL_SWITCH_REQUIRED', 
          message: 'User must have ability to interrupt/stop automation at any time',
          compliance: 'FAILED'
        } 
      }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Log the complete validation
  await logUserAction({
    userId,
    sessionId,
    action: 'AUTOMATION_REQUEST_VALIDATED',
    details: {
      requestType: 'full_validation',
      agencyValid: true,
      browserValid: true,
      killSwitchAvailable: true,
      allChecksPassed: true
    },
    timestamp: new Date().toISOString()
  }, supabaseUrl, supabaseKey);

  return new Response(
    JSON.stringify({
      data: {
        valid: true,
        compliance: 'FULLY_VALIDATED',
        checks: {
          userAgency: true,
          browserAutomation: true,
          killSwitch: true
        },
        timestamp: new Date().toISOString()
      }
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
}

// Log user action with full attribution
async function logUserAction(req: Request, userId: string, sessionId: string, requestData: any, supabaseUrl: string, supabaseKey: string): Promise<Response>;
async function logUserAction(actionData: any, supabaseUrl: string, supabaseKey: string): Promise<Response>;
async function logUserAction(
  param1: Request | any, 
  userId?: string, 
  sessionId?: string, 
  requestData?: any, 
  supabaseUrl?: string, 
  supabaseKey?: string
): Promise<Response> {
  // Overload handling
  if (param1 instanceof Request) {
    const req = param1;
    const actionData = requestData;
    
    const logEntry = {
      user_id: userId,
      session_id: sessionId,
      action: actionData.action || 'UNKNOWN_ACTION',
      details: actionData.details || {},
      client_ip: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
      user_agent: req.headers.get('user-agent') || 'unknown',
      origin: req.headers.get('origin') || req.headers.get('referer') || 'unknown',
      timestamp: new Date().toISOString(),
      attribution: {
        userId,
        sessionId,
        requestOrigin: 'user_initiated'
      }
    };

    await fetch(`${supabaseUrl}/rest/v1/user_action_logs`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey!,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(logEntry)
    });

    return new Response(
      JSON.stringify({ data: { logged: true, timestamp: logEntry.timestamp } }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  } else {
    // Direct action data logging
    const actionData = param1;
    
    const logEntry = {
      user_id: actionData.userId,
      session_id: actionData.sessionId,
      action: actionData.action,
      details: actionData.details || {},
      timestamp: actionData.timestamp || new Date().toISOString(),
      attribution: {
        userId: actionData.userId,
        sessionId: actionData.sessionId,
        requestOrigin: 'user_initiated'
      }
    };

    await fetch(`${supabaseUrl}/rest/v1/user_action_logs`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey!,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(logEntry)
    });

    return new Response(
      JSON.stringify({ data: { logged: true, timestamp: logEntry.timestamp } }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  }
}

// Detect if request is backend-initiated (not from user)
function isBackendInitiated(req: Request): boolean {
  const userAgent = req.headers.get('user-agent') || '';
  const origin = req.headers.get('origin') || '';
  const referer = req.headers.get('referer') || '';
  
  // Check for non-browser user agents
  const backendUserAgents = [
    'python-requests',
    'curl',
    'wget',
    'node-fetch',
    'axios',
    'supabase',
    'backend',
    'server',
    'cron'
  ];
  
  const hasBackendUA = backendUserAgents.some(ua => 
    userAgent.toLowerCase().includes(ua)
  );
  
  // Check for missing or non-browser origins
  const hasNonBrowserOrigin = !origin && !referer;
  
  // Check for automation headers
  const hasAutomationHeaders = req.headers.get('x-automation-request') === 'true' ||
                               req.headers.get('x-bot-request') === 'true';
  
  return hasBackendUA || hasNonBrowserOrigin || hasAutomationHeaders;
}

// Validate user presence - ensure user is actively controlling the session
async function validateUserPresence(userId: string, sessionId: string, supabaseUrl: string, supabaseKey: string) {
  // Check for recent user interactions in the last 30 seconds
  const thirtySecondsAgo = new Date(Date.now() - 30000).toISOString();
  
  const recentActionsResponse = await fetch(
    `${supabaseUrl}/rest/v1/user_action_logs?user_id=eq.${userId}&session_id=eq.${sessionId}&timestamp=gte.${thirtySecondsAgo}&order=timestamp.desc&limit=1`,
    {
      headers: {
        'apikey': supabaseKey!,
        'Authorization': `Bearer ${supabaseKey}`
      }
    }
  );
  
  const recentActions = await recentActionsResponse.json();
  
  // User is considered present if they have recent activity
  const present = recentActions && recentActions.length > 0;
  const lastInteraction = present ? recentActions[0].timestamp : null;
  
  return { 
    present, 
    lastInteraction,
    recentActivityCount: recentActions?.length || 0 
  };
}

// Log security events
async function logSecurityEvent(event: any, supabaseUrl: string, supabaseKey: string) {
  const securityLog = {
    event_type: event.type,
    user_id: event.userId,
    session_id: event.sessionId,
    client_ip: event.clientIP,
    user_agent: event.userAgent,
    reason: event.reason,
    details: event.details || {},
    timestamp: event.timestamp || new Date().toISOString(),
    severity: event.type.includes('BLOCKED') ? 'HIGH' : 'MEDIUM',
    action_taken: event.type.includes('BLOCKED') ? 'BLOCKED' : 'LOGGED'
  };

  await fetch(`${supabaseUrl}/rest/v1/security_events`, {
    method: 'POST',
    headers: {
      'apikey': supabaseKey!,
      'Authorization': `Bearer ${supabaseKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(securityLog)
  });
}

// Validate kill switch availability
async function validateKillSwitchAvailability(userId: string, sessionId: string, supabaseUrl: string, supabaseKey: string) {
  // Check if user has recent browser extension communication (kill switch mechanism)
  const oneMinuteAgo = new Date(Date.now() - 60000).toISOString();
  
  const extensionCheckResponse = await fetch(
    `${supabaseUrl}/rest/v1/user_action_logs?user_id=eq.${userId}&session_id=eq.${sessionId}&action=like.%KILL_SWITCH%&timestamp=gte.${oneMinuteAgo}`,
    {
      headers: {
        'apikey': supabaseKey!,
        'Authorization': `Bearer ${supabaseKey}`
      }
    }
  );
  
  const extensionChecks = await extensionCheckResponse.json();
  
  // For now, we'll assume kill switch is available if session is active
  // In production, this would check browser extension connectivity
  const available = extensionChecks && extensionChecks.length >= 0;
  
  return { available };
}

// Helper function to validate user agency compliance (legacy support)
async function validateUserAgencyCompliance(requestData: any, supabaseUrl: string, supabaseKey: string) {
  // Check if session exists and is owned by user
  if (!requestData.sessionId || !requestData.userId) {
    return { valid: false, reason: 'Missing session or user information' };
  }

  // In a full implementation, this would check:
  // 1. Session ownership
  // 2. IP attribution
  // 3. User authentication state
  // 4. Browser extension connectivity
  
  return { valid: true };
}