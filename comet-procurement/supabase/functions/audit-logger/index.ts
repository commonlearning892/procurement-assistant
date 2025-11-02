/**
 * Audit Logger Edge Function
 * Comprehensive audit trail for all automation actions
 * Based on Comet Browser research: Compliance & Audit Requirements
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Max-Age': '86400',
};

interface AuditLogRequest {
  sessionId: string;
  userId: string;
  eventType: 'APPROVAL' | 'ROLLBACK' | 'POLICY_CHECK' | 'GATE_DECISION' | 'VETO' | 'ACTION' | 'DSR';
  action?: string;
  supplier?: string;
  details: Record<string, unknown>;
  severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  userConsent?: boolean;
}

interface AuditLogResponse {
  logId: string;
  timestamp: string;
  retained: boolean;
  retentionDate: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const logEntry = await req.json() as AuditLogRequest;
    const timestamp = new Date();

    // Retention: 1 year minimum (GDPR/CCPA compliance)
    const retentionDays = 365;
    const retentionDate = new Date(timestamp);
    retentionDate.setDate(retentionDate.getDate() + retentionDays);

    // 1. Create audit log entry based on event type
    let logId: string | undefined;

    switch (logEntry.eventType) {
      case 'APPROVAL': {
        // Log user consent/approval
        const { data, error } = await supabase
          .from('user_agency_compliance')
          .insert({
            session_id: logEntry.sessionId,
            user_id: logEntry.userId,
            compliance_status: 'VALIDATED',
            checks_performed: [{
              type: 'USER_CONSENT',
              action: logEntry.action,
              approved: logEntry.userConsent,
              timestamp: timestamp.toISOString(),
              details: logEntry.details
            }]
          })
          .select('id')
          .single();

        if (error) throw error;
        logId = data.id;
        break;
      }

      case 'ACTION': {
        // Log automation action
        const { data: session, error: sessionError } = await supabase
          .from('automation_sessions')
          .select('audit_trail, total_actions')
          .eq('search_session_id', logEntry.sessionId)
          .eq('user_id', logEntry.userId)
          .single();

        if (sessionError) throw sessionError;

        const auditTrail = (session.audit_trail as Array<unknown>) || [];
        auditTrail.push({
          timestamp: timestamp.toISOString(),
          action: logEntry.action,
          supplier: logEntry.supplier,
          details: logEntry.details,
          userConsent: logEntry.userConsent
        });

        const { error: updateError } = await supabase
          .from('automation_sessions')
          .update({
            audit_trail: auditTrail,
            total_actions: (session.total_actions || 0) + 1,
            updated_at: timestamp.toISOString()
          })
          .eq('search_session_id', logEntry.sessionId)
          .eq('user_id', logEntry.userId);

        if (updateError) throw updateError;
        logId = logEntry.sessionId;
        break;
      }

      case 'VETO': {
        // Log compliance veto
        const { data, error } = await supabase
          .from('session_monitoring')
          .insert({
            automation_session_id: logEntry.sessionId,
            monitoring_type: 'COMPLIANCE_VIOLATION',
            severity: logEntry.severity || 'HIGH',
            details: {
              vetoReason: logEntry.details.reason,
              action: logEntry.action,
              supplier: logEntry.supplier,
              timestamp: timestamp.toISOString()
            },
            resolved: false
          })
          .select('id')
          .single();

        if (error) throw error;
        logId = data.id;

        // Increment compliance violations
        await supabase.rpc('increment_compliance_violations', {
          p_session_id: logEntry.sessionId
        }).catch(() => {
          // If RPC doesn't exist, update manually
          supabase
            .from('automation_sessions')
            .select('compliance_violations')
            .eq('search_session_id', logEntry.sessionId)
            .single()
            .then(({ data }) => {
              supabase
                .from('automation_sessions')
                .update({
                  compliance_violations: (data?.compliance_violations || 0) + 1
                })
                .eq('search_session_id', logEntry.sessionId);
            });
        });
        break;
      }

      case 'ROLLBACK': {
        // Log rollback event
        const { data, error } = await supabase
          .from('session_monitoring')
          .insert({
            automation_session_id: logEntry.sessionId,
            monitoring_type: 'USER_INTERVENTION',
            severity: 'MEDIUM',
            details: {
              rollbackReason: logEntry.details.reason,
              affectedActions: logEntry.details.affectedActions,
              timestamp: timestamp.toISOString()
            },
            resolved: true,
            resolution_action: 'ROLLBACK_COMPLETED'
          })
          .select('id')
          .single();

        if (error) throw error;
        logId = data.id;
        break;
      }

      case 'DSR': {
        // Log Data Subject Request (GDPR/CCPA)
        const { data, error } = await supabase
          .from('user_agency_compliance')
          .insert({
            session_id: logEntry.sessionId,
            user_id: logEntry.userId,
            compliance_status: 'VALIDATED',
            checks_performed: [{
              type: 'DSR_REQUEST',
              requestType: logEntry.details.requestType, // 'export' or 'delete'
              timestamp: timestamp.toISOString(),
              completionTime: logEntry.details.completionTime
            }]
          })
          .select('id')
          .single();

        if (error) throw error;
        logId = data.id;
        break;
      }

      default: {
        // Generic log entry
        const { data, error } = await supabase
          .from('session_monitoring')
          .insert({
            automation_session_id: logEntry.sessionId,
            monitoring_type: 'USER_INTERVENTION',
            severity: logEntry.severity || 'LOW',
            details: logEntry.details,
            resolved: false
          })
          .select('id')
          .single();

        if (error) throw error;
        logId = data.id;
      }
    }

    const response: AuditLogResponse = {
      logId: logId || 'unknown',
      timestamp: timestamp.toISOString(),
      retained: true,
      retentionDate: retentionDate.toISOString()
    };

    return new Response(
      JSON.stringify({ data: response }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Audit logger error:', error);
    return new Response(
      JSON.stringify({
        error: {
          code: 'AUDIT_LOGGER_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error'
        }
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
