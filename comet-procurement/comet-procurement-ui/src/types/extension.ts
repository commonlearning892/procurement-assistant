// Browser Extension Types for TypeScript support

export interface ExtensionMessage {
  type: 'status' | 'action_log' | 'authentication' | 'automation' | 'error' | 'iframe_injected' | 'iframe_removed' | 'supplier_navigation' | 'iframe_loaded' | 'search_initiated' | 'search_completed' | 'ping' | 'automation_started' | 'automation_completed' | 'automation_error' | 'automation_action' | 'extension_connected' | 'extension_disconnected' | 'user_agency_validated' | 'user_agency_failed' | 'session_health_check' | 'supplier_session_update' | 'compliance_violation'
  data: any
  timestamp: number
}

export interface ExtensionStatusMessage {
  connected: boolean
  enabled: boolean
  version?: string
  sessionId?: string
  supplierSessions?: Record<string, {
    connected: boolean
    lastActivity: number
    authenticated: boolean
  }>
}

export interface ExtensionActionLog {
  type: 'navigation' | 'search' | 'click' | 'form_fill' | 'scraping' | 'automation' | 'extension_action'
  message: string
  supplier?: string
  url?: string
  details?: any
  timestamp: number
}

export interface ExtensionAuthenticationMessage {
  message: string
  type: 'login' | 'captcha' | 'verification'
  url?: string
  supplier?: string
  retryCount?: number
}

export interface ExtensionAutomationMessage {
  action: string
  supplier?: string
  url?: string
  result?: 'success' | 'error' | 'pending'
  details?: any
}

export interface ExtensionErrorMessage {
  message: string
  code?: string
  supplier?: string
  url?: string
  details?: any
}

export interface ExtensionIframeMessage {
  url: string
  supplier: string
  success: boolean
  error?: string
}

export interface ExtensionSupplierNavigationMessage {
  url: string
  supplier: string
  reason?: 'automation' | 'user_request' | 'search_result'
}

export interface ExtensionSearchMessage {
  query: string
  sessionId: string
  suppliers: string[]
  timestamp: number
}

export interface ExtensionSearchCompletedMessage {
  sessionId: string
  results: any[]
  timestamp: number
}

// WebSocket connection states
export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error'

// Extension configuration
export interface ExtensionConfig {
  wsUrl: string
  pingInterval: number
  reconnectDelay: number
  maxRetries: number
  enableLogging: boolean
}

// Extension event handlers
export interface ExtensionEventHandlers {
  onStatusChange?: (status: ExtensionStatusMessage) => void
  onActionLog?: (log: ExtensionActionLog) => void
  onAuthentication?: (auth: ExtensionAuthenticationMessage) => void
  onAutomation?: (automation: ExtensionAutomationMessage) => void
  onError?: (error: ExtensionErrorMessage) => void
  onIframeInjected?: (data: ExtensionIframeMessage) => void
  onIframeRemoved?: () => void
  onSupplierNavigation?: (nav: ExtensionSupplierNavigationMessage) => void
  onSearchInitiated?: (search: ExtensionSearchMessage) => void
  onSearchCompleted?: (completed: ExtensionSearchCompletedMessage) => void
  onConnectionChange?: (state: ConnectionState) => void
}

// Browser extension API interface
export interface BrowserExtensionAPI {
  connect(): Promise<void>
  disconnect(): Promise<void>
  sendMessage(message: ExtensionMessage): Promise<void>
  isConnected(): boolean
  isEnabled(): boolean
  getStatus(): ExtensionStatusMessage
  onMessage(handler: (message: ExtensionMessage) => void): () => void
  offMessage(handler: (message: ExtensionMessage) => void): void
}

// Extension capabilities
export interface ExtensionCapabilities {
  iframeInjection: boolean
  automation: boolean
  authentication: boolean
  realTimeLogging: boolean
  supplierNavigation: boolean
  webScraping: boolean
}
