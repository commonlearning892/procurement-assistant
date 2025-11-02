import { useState, useEffect } from 'react'
import { useBrowserExtension } from '../hooks/useBrowserExtension'

interface SupplierTabsProps {
  currentSupplier: string
  onSupplierChange: (supplier: string) => void
  sessionId: string | null
}

interface AutomationAction {
  id: string
  timestamp: number
  supplier: string
  action: string
  status: 'pending' | 'success' | 'error'
  details?: string
}

const SUPPLIERS = [
  { name: 'HD Supply', url: 'https://www.hdsupplysolutions.com', color: 'bg-orange-500' },
  { name: 'Grainger', url: 'https://www.grainger.com', color: 'bg-red-600' },
  { name: 'Lowes Pro', url: 'https://www.lowes.com/l/pro', color: 'bg-blue-600' }
]

export default function SupplierTabs({ currentSupplier, onSupplierChange, sessionId }: SupplierTabsProps) {
  const [isPaused, setIsPaused] = useState(false)
  const [isExtensionInjected, setIsExtensionInjected] = useState(false)
  const [extensionStatus, setExtensionStatus] = useState<string>('No extension')
  const [automationActions, setAutomationActions] = useState<AutomationAction[]>([])
  const [isAutomationRunning, setIsAutomationRunning] = useState(false)
  const currentSupplierData = SUPPLIERS.find(s => s.name === currentSupplier) || SUPPLIERS[0]
  
  // Browser extension integration
  const { isConnected, isEnabled, logs, onMessage } = useBrowserExtension()

  // Handle extension messages for automation coordination
  useEffect(() => {
    const unsubscribe = onMessage((message) => {
      console.log('SupplierTabs received extension message:', message)
      
      switch (message.type) {
        case 'automation_started':
          setIsAutomationRunning(true)
          setExtensionStatus('Automation started')
          addAutomationAction({
            id: Date.now().toString(),
            timestamp: Date.now(),
            supplier: currentSupplier,
            action: 'Started automation',
            status: 'success',
            details: message.data?.details || 'Automation process initiated'
          })
          break
          
        case 'automation_completed':
          setIsAutomationRunning(false)
          setExtensionStatus('Automation completed')
          addAutomationAction({
            id: Date.now().toString(),
            timestamp: Date.now(),
            supplier: currentSupplier,
            action: 'Completed automation',
            status: 'success',
            details: message.data?.details || 'Automation process completed successfully'
          })
          break
          
        case 'automation_error':
          setIsAutomationRunning(false)
          setExtensionStatus('Automation error')
          addAutomationAction({
            id: Date.now().toString(),
            timestamp: Date.now(),
            supplier: currentSupplier,
            action: 'Error occurred',
            status: 'error',
            details: message.data?.error || 'Unknown error'
          })
          break
          
        case 'automation_action':
          addAutomationAction({
            id: Date.now().toString(),
            timestamp: Date.now(),
            supplier: currentSupplier,
            action: message.data?.action || 'Unknown action',
            status: 'pending',
            details: message.data?.details
          })
          break
          
        case 'authentication':
          setExtensionStatus('Auth required')
          addAutomationAction({
            id: Date.now().toString(),
            timestamp: Date.now(),
            supplier: currentSupplier,
            action: 'Authentication required',
            status: 'pending',
            details: message.data?.message || 'User authentication needed'
          })
          break
          
        case 'extension_connected':
          setIsExtensionInjected(true)
          setExtensionStatus('Extension connected')
          break
          
        case 'extension_disconnected':
          setIsExtensionInjected(false)
          setExtensionStatus('Extension disconnected')
          break
      }
    })
    
    return unsubscribe
  }, [onMessage, currentSupplier])

  const addAutomationAction = (action: AutomationAction) => {
    setAutomationActions(prev => [action, ...prev].slice(0, 50)) // Keep last 50 actions
  }

  // Extension status management
  useEffect(() => {
    if (isEnabled && isConnected) {
      setExtensionStatus('Extension ready')
      setIsExtensionInjected(true)
    } else if (!isEnabled) {
      setExtensionStatus('Extension disabled')
      setIsExtensionInjected(false)
    } else if (!isConnected) {
      setExtensionStatus('Extension connecting...')
      setIsExtensionInjected(false)
    }
  }, [isEnabled, isConnected])

  const startAutomation = async () => {
    if (!isConnected || !isEnabled) return
    
    setIsPaused(false)
    setIsAutomationRunning(true)
    setExtensionStatus('Starting automation...')
    
    addAutomationAction({
      id: Date.now().toString(),
      timestamp: Date.now(),
      supplier: currentSupplier,
      action: 'Initiating automation',
      status: 'pending',
      details: `Starting automation for ${currentSupplier}`
    })
  }

  const pauseAutomation = () => {
    setIsPaused(true)
    setIsAutomationRunning(false)
    setExtensionStatus('Automation paused')
    
    addAutomationAction({
      id: Date.now().toString(),
      timestamp: Date.now(),
      supplier: currentSupplier,
      action: 'Paused automation',
      status: 'pending',
      details: 'Automation process paused by user'
    })
  }

  const clearLogs = () => {
    setAutomationActions([])
  }

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString()
  }

  const getStatusColor = (status: AutomationAction['status']) => {
    switch (status) {
      case 'success': return 'text-green-600 bg-green-50'
      case 'error': return 'text-red-600 bg-red-50'
      case 'pending': return 'text-yellow-600 bg-yellow-50'
      default: return 'text-gray-600 bg-gray-50'
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Tab Headers */}
      <div className="flex border-b border-gray-200 bg-gray-50">
        {SUPPLIERS.map((supplier) => (
          <button
            key={supplier.name}
            onClick={() => onSupplierChange(supplier.name)}
            className={`flex items-center space-x-2 px-4 py-3 border-b-2 transition-all ${
              currentSupplier === supplier.name
                ? 'border-blue-500 bg-white text-gray-900'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <div className={`w-2 h-2 rounded-full ${supplier.color}`}></div>
            <span className="font-medium">{supplier.name}</span>
            {currentSupplier === supplier.name && isAutomationRunning && (
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            )}
          </button>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col bg-white">
        {/* Automation Controls */}
        <div className="border-b border-gray-200 p-6 bg-gray-50">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Automation Dashboard</h2>
              <p className="text-sm text-gray-600 mt-1">
                Coordinating with {currentSupplier} website automation
              </p>
            </div>
            
            {/* Status Indicators */}
            <div className="flex space-x-3">
              {sessionId && (
                <div className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                  Session Active
                </div>
              )}
              
              <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                !isEnabled ? 'bg-gray-100 text-gray-600' :
                !isConnected ? 'bg-yellow-100 text-yellow-800' :
                isExtensionInjected ? 'bg-green-100 text-green-800' :
                'bg-blue-100 text-blue-800'
              }`}>
                {!isEnabled ? 'Extension Disabled' :
                 !isConnected ? 'Connecting...' :
                 isExtensionInjected ? 'Extension Active' :
                 'Extension Ready'}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {!isAutomationRunning ? (
              <button
                onClick={startAutomation}
                disabled={!isEnabled || !isConnected}
                className="flex items-center space-x-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-all"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z"/>
                </svg>
                <span>Start Automation</span>
              </button>
            ) : (
              <button
                onClick={pauseAutomation}
                className="flex items-center space-x-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium transition-all"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
                </svg>
                <span>Pause Automation</span>
              </button>
            )}

            <button
              onClick={clearLogs}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium transition-all"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              <span>Clear Logs</span>
            </button>

            <div className="flex items-center space-x-2 px-3 py-2 bg-gray-100 rounded-lg">
              <div className={`w-2 h-2 rounded-full ${isAutomationRunning ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></div>
              <span className="text-sm text-gray-700 font-medium">
                {isAutomationRunning ? 'Running' : isPaused ? 'Paused' : 'Ready'}
              </span>
            </div>
          </div>
        </div>

        {/* Real-time Action Logs */}
        <div className="flex-1 overflow-hidden">
          <div className="h-full flex flex-col">
            <div className="border-b border-gray-200 px-6 py-4 bg-white">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Action Logs</h3>
                <span className="text-sm text-gray-500">
                  {automationActions.length} {automationActions.length === 1 ? 'action' : 'actions'}
                </span>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto bg-gray-50 p-6">
              {automationActions.length === 0 ? (
                <div className="text-center py-12">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No automation actions yet</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Start automation to see real-time action logs here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {automationActions.map((action) => (
                    <div
                      key={action.id}
                      className={`p-4 rounded-lg border ${getStatusColor(action.status)} border-opacity-20`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <span className="font-medium text-gray-900">{action.action}</span>
                            <span className="text-xs text-gray-500">on {action.supplier}</span>
                          </div>
                          {action.details && (
                            <p className="text-sm text-gray-600 mt-1">{action.details}</p>
                          )}
                        </div>
                        <div className="text-xs text-gray-500 font-mono">
                          {formatTimestamp(action.timestamp)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Action Bar */}
        <div className="border-t border-gray-200 p-4 bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              <span className="font-medium">Current Target:</span> {currentSupplierData.name}
            </div>
            
            <div className="flex items-center space-x-4">
              <button className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 hover:text-gray-900 transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <span>Agent Chat</span>
              </button>
              
              <button className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 hover:text-gray-900 transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>Settings</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
