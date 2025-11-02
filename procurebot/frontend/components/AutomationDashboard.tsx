/**
 * Automation Dashboard - Tab-based supplier automation interface
 * Displays automation actions, logs, and controls
 */

'use client'

import { useState, useEffect } from 'react'
import BrowserPreview from './BrowserPreview'

interface AutomationAction {
  id: string
  timestamp: string
  supplier: string
  action: string
  status: 'pending' | 'in_progress' | 'completed' | 'failed'
  details?: string
}

interface AutomationDashboardProps {
  activeSupplier: string
  onSupplierChange: (supplier: string) => void
  actions: AutomationAction[]
  onStartAutomation?: () => void
  onClearLogs?: () => void
  agentConnected: boolean
  screenshots?: Record<string, string>
  tabUrls?: Record<string, string>
  onAddToCart?: (supplier: string) => void
}

const SUPPLIERS = [
  { id: 'hdsupply.com', name: 'HD Supply', color: 'orange-500' },
  { id: 'grainger.com', name: 'Grainger', color: 'red-500' },
  { id: 'lowes.com', name: 'Lowes Pro', color: 'blue-600' }
]

export default function AutomationDashboard({
  activeSupplier,
  onSupplierChange,
  actions,
  onStartAutomation,
  onClearLogs,
  agentConnected,
  screenshots = {},
  tabUrls = {},
  onAddToCart
}: AutomationDashboardProps) {
  const [status, setStatus] = useState<'idle' | 'ready' | 'running'>('idle')

  useEffect(() => {
    if (agentConnected) {
      setStatus('ready')
    } else {
      setStatus('idle')
    }
  }, [agentConnected])

  const getStatusColor = () => {
    switch (status) {
      case 'running': return 'bg-blue-500'
      case 'ready': return 'bg-green-500'
      default: return 'bg-gray-400'
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-sm">
      {/* Supplier Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex">
          {SUPPLIERS.map((supplier) => (
            <button
              key={supplier.id}
              onClick={() => onSupplierChange(supplier.id)}
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeSupplier === supplier.id
                  ? `border-${supplier.color} text-${supplier.color}`
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <span className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${
                  activeSupplier === supplier.id ? `bg-${supplier.color}` : 'bg-gray-300'
                }`} />
                {supplier.name}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Browser Preview */}
      <div className="border-b border-gray-200" style={{ height: '400px' }}>
        <BrowserPreview
          supplier={activeSupplier}
          screenshot={screenshots[activeSupplier]}
          url={tabUrls[activeSupplier]}
          onAddToCart={onAddToCart}
        />
      </div>

      {/* Dashboard Content */}
      <div className="p-6">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-1">Automation Dashboard</h2>
          <p className="text-sm text-gray-600">
            Coordinating with {SUPPLIERS.find(s => s.id === activeSupplier)?.name} website automation
          </p>
        </div>

        {/* Control Buttons */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={onStartAutomation}
            disabled={!agentConnected}
            className={`px-4 py-2 text-sm font-medium rounded transition-colors ${
              agentConnected
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            ▶ Start Automation
          </button>
          
          <button
            onClick={onClearLogs}
            className="px-4 py-2 text-sm font-medium bg-gray-800 text-white rounded hover:bg-gray-900 transition-colors"
          >
            🗑 Clear Logs
          </button>

          <div className={`ml-auto px-3 py-1 rounded-full text-xs font-medium ${getStatusColor()} text-white flex items-center gap-2`}>
            <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
            {status === 'ready' ? 'Ready' : status === 'running' ? 'Running' : 'Connecting...'}
          </div>
        </div>

        {/* Action Logs */}
        <div className="border border-gray-200 rounded-lg overflow-hidden" style={{ maxHeight: '300px' }}>
          <div className="bg-gray-50 px-4 py-2 border-b border-gray-200">
            <h3 className="text-sm font-semibold text-gray-900">
              Action Logs
              <span className="ml-2 text-xs text-gray-500">
                {actions.length} action{actions.length !== 1 ? 's' : ''}
              </span>
            </h3>
          </div>
          
          <div className="bg-white overflow-y-auto" style={{ maxHeight: '250px' }}>
            {actions.length === 0 ? (
              <div className="p-12 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-3">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <p className="text-sm text-gray-500 font-medium">No automation actions yet</p>
                <p className="text-xs text-gray-400 mt-1">
                  Start automation to see real-time action logs here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {actions.map((action) => (
                  <div key={action.id} className="px-4 py-3 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded ${
                            action.status === 'completed' ? 'bg-green-100 text-green-800' :
                            action.status === 'failed' ? 'bg-red-100 text-red-800' :
                            action.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {action.status}
                          </span>
                          <span className="text-xs text-gray-500">{action.supplier}</span>
                        </div>
                        <p className="text-sm text-gray-900 font-medium">{action.action}</p>
                        {action.details && (
                          <p className="text-xs text-gray-600 mt-1">{action.details}</p>
                        )}
                      </div>
                      <span className="text-xs text-gray-400 ml-4">
                        {new Date(action.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Connection Status */}
        <div className="mt-4 p-3 bg-gray-50 rounded border border-gray-200">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-600">Current Target:</span>
            <span className="font-medium text-gray-900">
              {SUPPLIERS.find(s => s.id === activeSupplier)?.name}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs mt-1">
            <span className="text-gray-600">Agent Status:</span>
            <span className={`font-medium ${agentConnected ? 'text-green-600' : 'text-red-600'}`}>
              {agentConnected ? '● Online' : '● Offline'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
