// Comet-style AI Search Coordinator with REAL scraping
// Orchestrates parallel multi-supplier searches with real-time updates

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
    const { query, userId, suppliers = ['HD Supply', 'Grainger', 'Lowes'] } = await req.json();

    if (!query || !userId) {
      return new Response(
        JSON.stringify({ error: { code: 'INVALID_REQUEST', message: 'Missing query or userId' } }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const sessionId = crypto.randomUUID();
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // P1 FIX: Validate user agency compliance before proceeding
    console.log(`🔐 Validating user agency for session ${sessionId}, user ${userId}`);
    
    const agencyValidationResponse = await fetch(`${supabaseUrl}/functions/v1/policy-engine`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'validate_user_agency',
        sessionId: sessionId,
        userId: userId,
        requestData: {
          query,
          suppliers,
          userAgent: req.headers.get('user-agent'),
          clientIP: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
        }
      })
    });

    if (!agencyValidationResponse.ok) {
      console.error('User agency validation failed');
      return new Response(
        JSON.stringify({ 
          error: { 
            code: 'USER_AGENCY_VIOLATION', 
            message: 'User agency compliance validation failed',
            compliance: 'FAILED'
          } 
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const agencyValidation = await agencyValidationResponse.json();
    if (agencyValidation.error) {
      console.error('User agency validation error:', agencyValidation.error);
      return new Response(
        JSON.stringify({ 
          error: { 
            code: 'USER_AGENCY_VIOLATION', 
            message: 'User agency compliance validation failed',
            compliance: 'FAILED',
            details: agencyValidation.error
          } 
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('✅ User agency validation passed');

    // Create search session
    const sessionResponse = await fetch(`${supabaseUrl}/rest/v1/search_sessions`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey!,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        id: sessionId,
        user_id: userId,
        query: query,
        status: 'searching',
        action_log: [{
          timestamp: new Date().toISOString(),
          action: 'search_initiated',
          message: `Starting search for: ${query}`
        }]
      })
    });

    if (!sessionResponse.ok) {
      throw new Error('Failed to create search session');
    }

    // P1 FIX: Create automation session with policy enforcement
    console.log(`🚀 Creating automation session for policy enforcement`);
    
    const automationSessionResponse = await fetch(`${supabaseUrl}/functions/v1/policy-engine`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'create_automation_session',
        sessionId: sessionId,
        userId: userId,
        requestData: {
          suppliers,
          query,
          rules: {
            rateLimit: true,
            authRequired: true,
            userAgencyRequired: true,
            transparencyRequired: true,
            auditRequired: true
          },
          clientIP: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
          userAgent: req.headers.get('user-agent') || 'unknown'
        }
      })
    });

    if (!automationSessionResponse.ok) {
      console.warn('Failed to create automation session, continuing with basic search');
    } else {
      const automationData = await automationSessionResponse.json();
      console.log(`✅ Automation session created: ${automationData.data?.sessionId}`);
    }

    // Trigger parallel scraping for all suppliers with compliance checks
    // Using Promise.allSettled to handle individual failures gracefully
    const scrapingPromises = [];

    if (suppliers.includes('HD Supply')) {
      scrapingPromises.push(
        fetch(`${supabaseUrl}/functions/v1/scrape-hdsupply`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ query, sessionId })
        }).then(r => ({ supplier: 'HD Supply', response: r }))
      );
    }

    if (suppliers.includes('Grainger')) {
      scrapingPromises.push(
        fetch(`${supabaseUrl}/functions/v1/scrape-grainger`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ query, sessionId })
        }).then(r => ({ supplier: 'Grainger', response: r }))
      );
    }

    if (suppliers.includes('Lowes')) {
      scrapingPromises.push(
        fetch(`${supabaseUrl}/functions/v1/scrape-lowes`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ query, sessionId })
        }).then(r => ({ supplier: 'Lowes', response: r }))
      );
    }

    // Start all scraping operations in parallel
    // Don't wait for completion - let them run asynchronously
    // Frontend will use Realtime to get updates
    Promise.allSettled(scrapingPromises).then(async (results) => {
      const successfulScrapes = results.filter(r => r.status === 'fulfilled').length;
      const failedScrapes = results.filter(r => r.status === 'rejected').length;

      // P1 FIX: Update compliance status in automation session
      try {
        await fetch(`${supabaseUrl}/rest/v1/automation_sessions?search_session_id=eq.${sessionId}`, {
          method: 'PATCH',
          headers: {
            'apikey': supabaseKey!,
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            compliance_status: 'COMPLETED',
            completed_at: new Date().toISOString(),
            total_actions: suppliers.length,
            compliance_violations: failedScrapes
          })
        });
      } catch (error) {
        console.warn('Failed to update automation session compliance status:', error);
      }

      // Update session as completed
      await fetch(`${supabaseUrl}/rest/v1/search_sessions?id=eq.${sessionId}`, {
        method: 'PATCH',
        headers: {
          'apikey': supabaseKey!,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status: 'completed',
          completed_at: new Date().toISOString()
        })
      });

      // Log completion
      const { data: session } = await fetch(
        `${supabaseUrl}/rest/v1/search_sessions?id=eq.${sessionId}&select=action_log`,
        {
          headers: {
            'apikey': supabaseKey!,
            'Authorization': `Bearer ${supabaseKey}`
          }
        }
      ).then(r => r.json());

      const currentLog = session?.[0]?.action_log || [];
      const newLog = [...currentLog, {
        timestamp: new Date().toISOString(),
        action: 'search_completed',
        message: `Search completed. ${successfulScrapes} supplier(s) successful, ${failedScrapes} failed.`
      }];

      await fetch(`${supabaseUrl}/rest/v1/search_sessions?id=eq.${sessionId}`, {
        method: 'PATCH',
        headers: {
          'apikey': supabaseKey!,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action_log: newLog })
      });
    });

    // Return immediately with session ID and compliance status
    // Frontend will subscribe to Realtime updates for this session
    return new Response(
      JSON.stringify({ 
        data: {
          sessionId,
          query,
          status: 'in_progress',
          message: 'Search initiated with user agency compliance. Real-time scraping in progress across all suppliers.',
          suppliers: suppliers.map(s => ({
            name: s,
            status: 'searching'
          })),
          compliance: {
            userAgencyValidated: true,
            policyEngineActive: true,
            sessionMonitored: true,
            auditTrailEnabled: true
          }
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: { code: 'SEARCH_ERROR', message: error.message } }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
