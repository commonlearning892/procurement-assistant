import { useState } from 'react'
import SupplierTabs from './components/SupplierTabs'
import AIAssistant from './components/AIAssistant'
import Dashboard from './components/Dashboard'
import ExtensionStatus from './components/ExtensionStatus'
import './App.css'

function App() {
  const [showDashboard, setShowDashboard] = useState(false)
  const [currentSupplier, setCurrentSupplier] = useState('HD Supply')
  const [searchQuery, setSearchQuery] = useState('')
  const [sessionId, setSessionId] = useState<string | null>(null)

  return (
    <div className="h-screen w-screen flex flex-col bg-gray-50 overflow-hidden">
      {/* Header */}
      <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6 flex-shrink-0">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">CP</span>
          </div>
          <h1 className="text-xl font-semibold text-gray-900">Comet Procurement</h1>
        </div>
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setShowDashboard(!showDashboard)}
            className="flex items-center space-x-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <span className="font-medium">Dashboard</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Panel - Supplier Websites (60%) */}
        <div className="w-[60%] flex flex-col bg-white border-r border-gray-200">
          <SupplierTabs 
            currentSupplier={currentSupplier}
            onSupplierChange={setCurrentSupplier}
            sessionId={sessionId}
          />
        </div>

        {/* Right Panel - AI Assistant (40%) */}
        <div className="w-[40%] flex flex-col">
          <AIAssistant 
            onSearch={(query, sid) => {
              setSearchQuery(query)
              setSessionId(sid)
            }}
          />
        </div>
      </div>

      {/* Dashboard Modal */}
      {showDashboard && (
        <Dashboard onClose={() => setShowDashboard(false)} />
      )}

      {/* Extension Status Indicator */}
      <ExtensionStatus position="top-right" showLogs={false} />
    </div>
  )
}

export default App
