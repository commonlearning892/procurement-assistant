import { useState, useEffect, useRef, useCallback } from 'react'
import type { 
  ExtensionMessage, 
  ExtensionStatusMessage,
  ExtensionActionLog,
  ExtensionAuthenticationMessage,
  ExtensionAutomationMessage,
  ExtensionErrorMessage,
  ExtensionIframeMessage,
  ExtensionSupplierNavigationMessage,
  ExtensionSearchMessage,
  ExtensionSearchCompletedMessage,
  ConnectionState
} from '../types/extension'

// Local extension log interface (extends the base extension log)
interface ExtensionLog {
  id: string
  type: 'info' | 'warning' | 'error' | 'action' | 'compliance'
  message: string
  timestamp: number
  details?: any
}

// Enhanced state interface with user agency tracking
interface ExtensionState {
  isConnected: boolean
  isEnabled: boolean
  lastError: string | null
  logs: ExtensionLog[]
  sessionId: string | null
  userId: string | null
  ipAddress: string | null
  complianceStatus: 'UNKNOWN' | 'VALIDATING' | 'VALIDATED' | 'FAILED'
  supplierSessions: Record<string, { connected: boolean; lastActivity: number; authenticated: boolean }>
  extensionVersion: string
  connectionMetrics: {
    connectTime: number | null
    lastPing: number | null
    messageCount: number
    errorCount: number
  }
}

// Return interface combining state and methods
interface UseBrowserExtensionReturn extends ExtensionState {
  connect: () => void
  disconnect: () => void
  toggleExtension: () => void
  sendMessage: (message: any) => void
  clearLogs: () => void
  onMessage: (callback: (message: ExtensionMessage) => void) => () => void
  validateUserAgency: () => Promise<boolean>
  getConnectionStatus: () => any
  checkSessionHealth: () => Promise<any>
}

const WS_URL = 'ws://localhost:3001'
const PING_INTERVAL = 30000 // 30 seconds
const RECONNECT_DELAY = 5000 // 5 seconds

export function useBrowserExtension(): UseBrowserExtensionReturn {
  const [state, setState] = useState<ExtensionState>({
    isConnected: false,
    isEnabled: true,
    lastError: null,
    logs: [],
    sessionId: null,
    userId: null,
    ipAddress: null,
    complianceStatus: 'UNKNOWN',
    supplierSessions: {},
    extensionVersion: '1.0.0',
    connectionMetrics: {
      connectTime: null,
      lastPing: null,
      messageCount: 0,
      errorCount: 0
    }
  })

  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const messageHandlersRef = useRef<Set<(message: ExtensionMessage) => void>>(new Set())

  const addLog = useCallback((type: ExtensionLog['type'], message: string, details?: any) => {
    const log: ExtensionLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type,
      message,
      timestamp: Date.now(),
      details
    }
    
    setState(prev => ({
      ...prev,
      logs: [log, ...prev.logs].slice(0, 100) // Keep last 100 logs
    }))
  }, [])

  const handleConnection = useCallback(() => {
    try {
      addLog('info', 'Connecting to browser extension...')
      
      const ws = new WebSocket(WS_URL)
      wsRef.current = ws

      ws.onopen = () => {
        console.log('WebSocket connected to browser extension')
        addLog('info', 'Connected to browser extension')
        
        setState(prev => ({
          ...prev,
          isConnected: true,
          lastError: null,
          connectionMetrics: {
            ...prev.connectionMetrics,
            connectTime: Date.now()
          }
        }))

        // Clear any existing reconnect timeout
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current)
          reconnectTimeoutRef.current = null
        }

        // Start ping interval
        pingIntervalRef.current = setInterval(() => {
          if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ 
              type: 'ping', 
              timestamp: Date.now(),
              sessionId: state.sessionId,
              userId: state.userId
            }))
          }
        }, PING_INTERVAL)

        // Validate user agency after connection
        setTimeout(() => {
          validateUserAgency()
        }, 1000)
      }

      ws.onmessage = (event) => {
        try {
          const message: ExtensionMessage = JSON.parse(event.data)
          
          // Update message metrics
          setState(prev => ({
            ...prev,
            connectionMetrics: {
              ...prev.connectionMetrics,
              messageCount: prev.connectionMetrics.messageCount + 1,
              lastPing: Date.now()
            }
          }))
          
          // Handle different message types with proper type casting
          switch (message.type) {
            case 'status':
              const statusData = message.data as ExtensionStatusMessage
              setState(prev => ({
                ...prev,
                isConnected: statusData.connected || false,
                isEnabled: statusData.enabled !== false,
                supplierSessions: statusData.supplierSessions || prev.supplierSessions,
                extensionVersion: statusData.version || prev.extensionVersion
              }))
              break

            case 'user_agency_validated':
              setState(prev => ({
                ...prev,
                complianceStatus: 'VALIDATED',
                sessionId: message.data.sessionId,
                userId: message.data.userId,
                ipAddress: message.data.clientIP
              }))
              addLog('compliance', 'User agency compliance validated', message.data)
              break

            case 'user_agency_failed':
              setState(prev => ({
                ...prev,
                complianceStatus: 'FAILED',
                lastError: message.data.reason || 'User agency validation failed'
              }))
              addLog('error', 'User agency validation failed', message.data)
              break
            
            case 'action_log':
              const actionData = message.data as ExtensionActionLog
              addLog('action', actionData.message || 'Action performed', actionData.details)
              break
            
            case 'authentication':
              const authData = message.data as ExtensionAuthenticationMessage
              addLog('warning', `Authentication required: ${authData.message}`, authData)
              break
            
            case 'automation':
              const automationData = message.data as ExtensionAutomationMessage
              addLog('info', `Automation: ${automationData.action}`, automationData.details)
              break
            
            case 'error':
              const errorData = message.data as ExtensionErrorMessage
              addLog('error', errorData.message || 'Extension error', errorData.details)
              setState(prev => ({
                ...prev,
                lastError: errorData.message || 'Extension error',
                connectionMetrics: {
                  ...prev.connectionMetrics,
                  errorCount: prev.connectionMetrics.errorCount + 1
                }
              }))
              break

            case 'session_health_check':
              addLog('info', 'Session health check response received', message.data)
              break

            case 'supplier_session_update':
              const sessionData = message.data
              setState(prev => ({
                ...prev,
                supplierSessions: {
                  ...prev.supplierSessions,
                  [sessionData.supplier]: {
                    connected: sessionData.connected,
                    lastActivity: sessionData.lastActivity,
                    authenticated: sessionData.authenticated
                  }
                }
              }))
              addLog('info', `Supplier session updated: ${sessionData.supplier}`, sessionData)
              break

            case 'compliance_violation':
              setState(prev => ({
                ...prev,
                complianceStatus: 'FAILED',
                lastError: message.data.violation || 'Compliance violation detected'
              }))
              addLog('error', 'Compliance violation detected', message.data)
              break
            
            case 'iframe_injected':
              const iframeData = message.data as ExtensionIframeMessage
              addLog('info', `Extension injected into iframe: ${iframeData.supplier}`, iframeData)
              break
            
            case 'iframe_removed':
              addLog('info', 'Extension removed from iframe')
              break
            
            case 'supplier_navigation':
              const navData = message.data as ExtensionSupplierNavigationMessage
              addLog('info', `Navigated to ${navData.supplier}`, navData)
              break
            
            case 'search_initiated':
              const searchData = message.data as ExtensionSearchMessage
              addLog('info', `Search initiated: ${searchData.query}`, searchData)
              break
            
            case 'search_completed':
              const completedData = message.data as ExtensionSearchCompletedMessage
              addLog('info', `Search completed for session ${completedData.sessionId}`, completedData)
              break
            
            default:
              console.log('Unknown message type:', message.type, message.data)
          }

          // Notify all registered handlers
          messageHandlersRef.current.forEach(handler => {
            try {
              handler(message)
            } catch (error) {
              console.error('Error in message handler:', error)
            }
          })
        } catch (error) {
          console.error('Error parsing WebSocket message:', error)
          addLog('error', 'Failed to parse extension message')
        }
      }

      ws.onerror = (error) => {
        console.error('WebSocket error:', error)
        addLog('error', 'WebSocket connection error')
        setState(prev => ({
          ...prev,
          lastError: 'Connection error'
        }))
      }

      ws.onclose = (event) => {
        console.log('WebSocket disconnected:', event.code, event.reason)
        addLog('warning', `Disconnected from extension (${event.code})`)
        
        setState(prev => ({
          ...prev,
          isConnected: false
        }))

        // Clear ping interval
        if (pingIntervalRef.current) {
          clearInterval(pingIntervalRef.current)
          pingIntervalRef.current = null
        }

        wsRef.current = null

        // Attempt to reconnect if extension is still enabled
        if (state.isEnabled && event.code !== 1000) { // 1000 = normal closure
          addLog('info', 'Attempting to reconnect...')
          reconnectTimeoutRef.current = setTimeout(() => {
            handleConnection()
          }, RECONNECT_DELAY)
        }
      }
    } catch (error) {
      console.error('Failed to create WebSocket connection:', error)
      addLog('error', 'Failed to connect to extension')
      setState(prev => ({
        ...prev,
        lastError: 'Failed to create connection'
      }))
    }
  }, [state.isEnabled])

  const connect = useCallback(() => {
    if (!state.isConnected) {
      handleConnection()
    }
  }, [state.isConnected, handleConnection])

  const disconnect = useCallback(() => {
    setState(prev => ({ ...prev, isEnabled: false }))
    
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
      reconnectTimeoutRef.current = null
    }
    
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current)
      pingIntervalRef.current = null
    }
    
    if (wsRef.current) {
      wsRef.current.close(1000, 'User disconnected')
      wsRef.current = null
    }
    
    setState(prev => ({
      ...prev,
      isConnected: false
    }))
    
    addLog('info', 'Disconnected from browser extension')
  }, [addLog])

  const toggleExtension = useCallback(() => {
    if (state.isEnabled) {
      disconnect()
    } else {
      setState(prev => ({ ...prev, isEnabled: true, lastError: null }))
      connect()
    }
  }, [state.isEnabled, connect, disconnect])

  const sendMessage = useCallback((message: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      try {
        const fullMessage = {
          ...message,
          timestamp: Date.now(),
          source: 'frontend'
        }
        wsRef.current.send(JSON.stringify(fullMessage))
        addLog('info', `Sent: ${message.type}`, fullMessage)
      } catch (error) {
        console.error('Error sending message:', error)
        addLog('error', 'Failed to send message to extension')
      }
    } else {
      addLog('warning', 'Cannot send message: not connected to extension')
    }
  }, [addLog])

  const clearLogs = useCallback(() => {
    setState(prev => ({ ...prev, logs: [] }))
  }, [])

  const onMessage = useCallback((callback: (message: ExtensionMessage) => void) => {
    messageHandlersRef.current.add(callback)
    
    // Return cleanup function
    return () => {
      messageHandlersRef.current.delete(callback)
    }
  }, [])

  // Validate user agency compliance
  const validateUserAgency = useCallback(async (): Promise<boolean> => {
    if (!state.isConnected || !state.isEnabled) {
      return false
    }

    setState(prev => ({ ...prev, complianceStatus: 'VALIDATING' }))
    addLog('info', 'Starting user agency validation...')

    try {
      const response = await fetch('/api/validate-user-agency', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sessionId: state.sessionId,
          userId: state.userId,
          timestamp: Date.now()
        })
      })

      const result = await response.json()
      
      if (result.valid) {
        setState(prev => ({
          ...prev,
          complianceStatus: 'VALIDATED',
          sessionId: result.sessionId,
          userId: result.userId,
          ipAddress: result.clientIP
        }))
        addLog('compliance', 'User agency validation successful')
        return true
      } else {
        setState(prev => ({
          ...prev,
          complianceStatus: 'FAILED',
          lastError: 'User agency validation failed'
        }))
        addLog('error', 'User agency validation failed')
        return false
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        complianceStatus: 'FAILED',
        lastError: `Validation error: ${error instanceof Error ? error.message : 'Unknown error'}`
      }))
      addLog('error', `User agency validation error: ${error}`)
      return false
    }
  }, [state.isConnected, state.isEnabled, state.sessionId, state.userId, addLog])

  // Get comprehensive connection status
  const getConnectionStatus = useCallback(() => {
    return {
      connected: state.isConnected,
      enabled: state.isEnabled,
      complianceStatus: state.complianceStatus,
      sessionId: state.sessionId,
      userId: state.userId,
      ipAddress: state.ipAddress,
      supplierSessions: state.supplierSessions,
      extensionVersion: state.extensionVersion,
      metrics: state.connectionMetrics,
      lastError: state.lastError,
      uptime: state.connectionMetrics.connectTime ? 
        Date.now() - state.connectionMetrics.connectTime : 0
    }
  }, [state])

  // Check session health and report issues
  const checkSessionHealth = useCallback(async () => {
    if (!state.isConnected || !state.sessionId) {
      return { healthy: false, issues: ['No active connection or session'] }
    }

    const issues: string[] = []
    
    // Check compliance status
    if (state.complianceStatus === 'FAILED') {
      issues.push('User agency compliance validation failed')
    }
    
    // Check for stale connections
    const now = Date.now()
    Object.entries(state.supplierSessions).forEach(([supplier, session]) => {
      if (session.connected && (now - session.lastActivity) > 300000) { // 5 minutes
        issues.push(`Stale connection to ${supplier}`)
      }
    })
    
    // Check error rate
    const errorRate = state.connectionMetrics.messageCount > 0 ? 
      (state.connectionMetrics.errorCount / state.connectionMetrics.messageCount) * 100 : 0
    if (errorRate > 10) {
      issues.push(`High error rate: ${errorRate.toFixed(1)}%`)
    }

    return {
      healthy: issues.length === 0,
      issues,
      status: getConnectionStatus(),
      timestamp: now
    }
  }, [state, getConnectionStatus])

  // Auto-connect when enabled and not connected
  useEffect(() => {
    if (state.isEnabled && !state.isConnected && !wsRef.current) {
      connect()
    }
  }, [state.isEnabled, state.isConnected, connect])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current)
      }
      if (wsRef.current) {
        wsRef.current.close(1000, 'Component unmounted')
      }
    }
  }, [])

  return {
    ...state,
    connect,
    disconnect,
    toggleExtension,
    sendMessage,
    clearLogs,
    onMessage,
    validateUserAgency,
    getConnectionStatus,
    checkSessionHealth
  }
}
