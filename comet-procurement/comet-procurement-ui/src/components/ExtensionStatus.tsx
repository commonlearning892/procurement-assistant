import { useState } from 'react'
import { useBrowserExtension } from '../hooks/useBrowserExtension'

interface ExtensionStatusProps {
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
  showLogs?: boolean
}

export default function ExtensionStatus({ 
  position = 'top-right',
  showLogs = false 
}: ExtensionStatusProps) {
  const { 
    isConnected, 
    isEnabled, 
    lastError, 
    logs, 
    toggleExtension, 
    clearLogs 
  } = useBrowserExtension()
  
  const [showDetails, setShowDetails] = useState(false)

  const positionClasses = {
    'top-left': 'top-4 left-4',
    'top-right': 'top-4 right-4',
    'bottom-left': 'bottom-4 left-4',
    'bottom-right': 'bottom-4 right-4'
  }

  const getStatusColor = () => {
    if (!isEnabled) return 'bg-gray-500'
    if (!isConnected) return 'bg-red-500'
    return 'bg-green-500'
  }

  const getStatusText = () => {
    if (!isEnabled) return 'Extension Disabled'
    if (!isConnected) return 'Extension Disconnected'
    return 'Extension Connected'
  }

  const getStatusIcon = () => {
    if (!isEnabled) {
      return (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
      )
    }
    if (!isConnected) {
      return (
        <svg className="w-4 h-4 animate-spin" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
        </svg>
      )
    }
    return (
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
      </svg>
    )
  }

  return (
    <div className={`fixed z-50 ${positionClasses[position]}`}>
      {/* Status Indicator */}
      <div className="bg-gray-900 rounded-lg shadow-xl border border-gray-700 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-gray-800">
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${getStatusColor()} animate-pulse`}></div>
            <span className="text-white text-sm font-medium">Browser Extension</span>
          </div>
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg 
              className={`w-4 h-4 transition-transform ${showDetails ? 'rotate-180' : ''}`} 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>

        {/* Status Details */}
        <div className="px-4 py-3 space-y-3">
          {/* Connection Status */}
          <div className="flex items-center space-x-2">
            {getStatusIcon()}
            <span className="text-sm text-gray-300">{getStatusText()}</span>
          </div>

          {/* Controls */}
          <div className="flex space-x-2">
            <button
              onClick={toggleExtension}
              className={`flex-1 px-3 py-2 rounded text-sm font-medium transition-colors ${
                isEnabled
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-green-600 hover:bg-green-700 text-white'
              }`}
            >
              {isEnabled ? 'Disable' : 'Enable'}
            </button>
          </div>

          {/* Error Message */}
          {lastError && (
            <div className="bg-red-900 bg-opacity-50 border border-red-700 rounded p-2">
              <p className="text-xs text-red-300">{lastError}</p>
            </div>
          )}

          {/* Quick Stats */}
          {isConnected && (
            <div className="flex justify-between text-xs text-gray-400">
              <span>Logs: {logs.length}</span>
              <span>URL: localhost:3001</span>
            </div>
          )}
        </div>

        {/* Expanded Details */}
        {showDetails && (
          <div className="border-t border-gray-700 bg-gray-800">
            {/* WebSocket Info */}
            <div className="px-4 py-3">
              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                Connection Details
              </h4>
              <div className="space-y-1 text-xs text-gray-300">
                <div>WebSocket: ws://localhost:3001</div>
                <div>Status: {isConnected ? 'Connected' : 'Disconnected'}</div>
                <div>Enabled: {isEnabled ? 'Yes' : 'No'}</div>
              </div>
            </div>

            {/* Recent Logs */}
            {showLogs && logs.length > 0 && (
              <>
                <div className="flex items-center justify-between px-4 py-2 bg-gray-700">
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                    Recent Activity
                  </span>
                  <button
                    onClick={clearLogs}
                    className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    Clear
                  </button>
                </div>
                <div className="max-h-48 overflow-y-auto">
                  {logs.slice(0, 10).map((log) => (
                    <div 
                      key={log.id} 
                      className={`px-4 py-2 text-xs border-l-2 ${
                        log.type === 'error' ? 'border-red-500 bg-red-900 bg-opacity-20' :
                        log.type === 'warning' ? 'border-yellow-500 bg-yellow-900 bg-opacity-20' :
                        log.type === 'action' ? 'border-blue-500 bg-blue-900 bg-opacity-20' :
                        'border-gray-500 bg-gray-900 bg-opacity-20'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <span className="text-gray-300 flex-1">{log.message}</span>
                        <span className="text-gray-500 text-xs ml-2">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      {log.details && (
                        <details className="mt-1">
                          <summary className="text-gray-400 cursor-pointer hover:text-gray-300">
                            Details
                          </summary>
                          <pre className="text-gray-500 text-xs mt-1 overflow-x-auto">
                            {JSON.stringify(log.details, null, 2)}
                          </pre>
                        </details>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
