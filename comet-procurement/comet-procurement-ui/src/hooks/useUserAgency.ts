/**
 * User Agency Hook
 * Manages user agency state and consent requests
 * Based on Comet Browser research: User-Agency Controls
 */

import { useState, useCallback, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export interface ConsentRequest {
  id: string;
  action: string;
  supplier: string;
  details: {
    description: string;
    riskLevel: 'low' | 'medium' | 'high';
    dataAccess?: string[];
    affectedSystems?: string[];
  };
  timestamp: Date;
}

export interface UserAgencyState {
  sessionId: string | null;
  automationActive: boolean;
  isPaused: boolean;
  killSwitchActive: boolean;
  pendingConsent: ConsentRequest | null;
  auditTrail: Array<{
    timestamp: Date;
    action: string;
    status: 'approved' | 'denied' | 'auto';
    notes?: string;
  }>;
}

export const useUserAgency = (userId: string) => {
  const [state, setState] = useState<UserAgencyState>({
    sessionId: null,
    automationActive: false,
    isPaused: false,
    killSwitchActive: false,
    pendingConsent: null,
    auditTrail: []
  });

  // Initialize session
  const initializeSession = useCallback(async (searchSessionId: string) => {
    try {
      const { data, error } = await supabase
        .from('automation_sessions')
        .insert({
          search_session_id: searchSessionId,
          user_id: userId,
          suppliers: [],
          compliance_status: 'ACTIVE',
          user_agency_verified: true,
          expires_at: new Date(Date.now() + 3600000).toISOString() // 1 hour
        })
        .select()
        .single();

      if (error) throw error;

      setState(prev => ({
        ...prev,
        sessionId: data.id,
        automationActive: true,
        killSwitchActive: false
      }));

      return data.id;
    } catch (error) {
      console.error('Failed to initialize session:', error);
      return null;
    }
  }, [userId]);

  // Request consent for action
  const requestConsent = useCallback((
    action: string,
    supplier: string,
    details: ConsentRequest['details']
  ): Promise<boolean> => {
    return new Promise((resolve) => {
      const request: ConsentRequest = {
        id: crypto.randomUUID(),
        action,
        supplier,
        details,
        timestamp: new Date()
      };

      setState(prev => ({
        ...prev,
        pendingConsent: request
      }));

      // Store resolve function to call when user approves/denies
      (window as any).__consentResolver = resolve;
    });
  }, []);

  // Approve action
  const approveAction = useCallback(async (requestId: string, notes?: string) => {
    try {
      // Log approval
      await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/audit-logger`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY
        },
        body: JSON.stringify({
          sessionId: state.sessionId,
          userId,
          eventType: 'APPROVAL',
          action: state.pendingConsent?.action,
          supplier: state.pendingConsent?.supplier,
          details: {
            requestId,
            notes,
            timestamp: new Date().toISOString()
          },
          userConsent: true
        })
      });

      // Add to audit trail
      setState(prev => ({
        ...prev,
        pendingConsent: null,
        auditTrail: [
          ...prev.auditTrail,
          {
            timestamp: new Date(),
            action: prev.pendingConsent?.action || '',
            status: 'approved' as const,
            notes
          }
        ]
      }));

      // Resolve the consent promise
      if ((window as any).__consentResolver) {
        (window as any).__consentResolver(true);
        delete (window as any).__consentResolver;
      }
    } catch (error) {
      console.error('Failed to approve action:', error);
    }
  }, [state.sessionId, state.pendingConsent, userId]);

  // Deny action
  const denyAction = useCallback(async (requestId: string, reason?: string) => {
    try {
      // Log denial
      await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/audit-logger`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY
        },
        body: JSON.stringify({
          sessionId: state.sessionId,
          userId,
          eventType: 'VETO',
          action: state.pendingConsent?.action,
          supplier: state.pendingConsent?.supplier,
          details: {
            requestId,
            reason,
            timestamp: new Date().toISOString()
          },
          severity: 'MEDIUM',
          userConsent: false
        })
      });

      // Add to audit trail
      setState(prev => ({
        ...prev,
        pendingConsent: null,
        auditTrail: [
          ...prev.auditTrail,
          {
            timestamp: new Date(),
            action: prev.pendingConsent?.action || '',
            status: 'denied' as const,
            notes: reason
          }
        ]
      }));

      // Resolve the consent promise with false
      if ((window as any).__consentResolver) {
        (window as any).__consentResolver(false);
        delete (window as any).__consentResolver;
      }
    } catch (error) {
      console.error('Failed to deny action:', error);
    }
  }, [state.sessionId, state.pendingConsent, userId]);

  // Kill switch - stop all automation
  const activateKillSwitch = useCallback(async () => {
    try {
      if (!state.sessionId) return;

      // Update session in database
      await supabase
        .from('automation_sessions')
        .update({
          kill_switch_active: true,
          compliance_status: 'FAILED'
        })
        .eq('id', state.sessionId);

      // Log kill switch activation
      await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/audit-logger`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY
        },
        body: JSON.stringify({
          sessionId: state.sessionId,
          userId,
          eventType: 'VETO',
          details: {
            reason: 'KILL_SWITCH_ACTIVATED',
            timestamp: new Date().toISOString()
          },
          severity: 'CRITICAL'
        })
      });

      setState(prev => ({
        ...prev,
        killSwitchActive: true,
        automationActive: false,
        isPaused: false
      }));
    } catch (error) {
      console.error('Failed to activate kill switch:', error);
    }
  }, [state.sessionId, userId]);

  // Pause automation
  const pauseAutomation = useCallback(async () => {
    if (!state.sessionId) return;

    await supabase
      .from('automation_sessions')
      .update({ compliance_status: 'PAUSED' })
      .eq('id', state.sessionId);

    setState(prev => ({ ...prev, isPaused: true }));
  }, [state.sessionId]);

  // Resume automation
  const resumeAutomation = useCallback(async () => {
    if (!state.sessionId) return;

    await supabase
      .from('automation_sessions')
      .update({ compliance_status: 'ACTIVE' })
      .eq('id', state.sessionId);

    setState(prev => ({ ...prev, isPaused: false }));
  }, [state.sessionId]);

  return {
    ...state,
    initializeSession,
    requestConsent,
    approveAction,
    denyAction,
    activateKillSwitch,
    pauseAutomation,
    resumeAutomation
  };
};
