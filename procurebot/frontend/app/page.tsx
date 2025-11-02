/**
 * Main Conversation Page - Real-time AI procurement assistant
 * 
 * Features:
 * - Authentication required
 * - WebSocket-based real-time communication
 * - Conversation history
 * - Supplier integration status
 * - Procurement request tracking
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import ChatInterface from '@/components/ChatInterface'
import Authentication from '@/components/Authentication'
import ProductResults from '@/components/ProductResults'
import AutomationDashboard from '@/components/AutomationDashboard'
import { useWebSocket } from '@/hooks/useWebSocket'

interface Message {
  id: string
  type: 'user_message' | 'ai_response' | 'system'
  content?: string
  message?: string
  timestamp: string
  intent?: string
  entities?: Record<string, any>
}

export default function ConversationPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [userSession, setUserSession] = useState<{ email: string; userId: string; tenantId: string } | null>(null)
  const [agentConnected, setAgentConnected] = useState(false)
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [cart, setCart] = useState<any[]>([])
  const [activeSupplier, setActiveSupplier] = useState('hdsupply.com')
  const [automationActions, setAutomationActions] = useState<any[]>([])
  const [browserScreenshots, setBrowserScreenshots] = useState<Record<string, string>>({})
  const [tabUrls, setTabUrls] = useState<Record<string, string>>({})
  
  // Check for existing session on load
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const session = localStorage.getItem('procurebot_session')
      if (session) {
        try {
          const parsedSession = JSON.parse(session)
          setUserSession(parsedSession)
          setIsAuthenticated(true)
        } catch (error) {
          console.error('Invalid session data:', error)
          localStorage.removeItem('procurebot_session')
        }
      }
    }
  }, [])

  const handleAuthenticated = (session: { email: string; userId: string; tenantId: string }) => {
    setUserSession(session)
    setIsAuthenticated(true)
  }
  
  const handleLogout = () => {
    localStorage.removeItem('procurebot_session')
    setIsAuthenticated(false)
    setUserSession(null)
    setMessages([])
  }

  // WebSocket connection (only when authenticated)
  const { isConnected, sendMessage: wsSendMessage } = useWebSocket(
    userSession && isAuthenticated ? {
      userId: userSession.userId,
      tenantId: userSession.tenantId,
      onMessage: handleWebSocketMessage,
      onConnect: () => {
        console.log('Connected to ProcureBot')
        // Add system message
        setMessages(prev => [...prev, {
          id: `sys-${Date.now()}`,
          type: 'system',
          message: `Welcome back! Connected as ${userSession.email}. How can I help you today?`,
          timestamp: new Date().toISOString()
        }])
      },
      onDisconnect: () => {
        console.log('Disconnected from ProcureBot')
      }
    } : undefined
  )
  
  useEffect(() => {
    const base = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000').replace(/\/$/, '')
    let timer: any
    const fetchAgents = async () => {
      try {
        const res = await fetch(`${base}/api/v1/agents`)
        if (!res.ok) throw new Error('failed')
        const data = await res.json()
        const online = Array.isArray(data?.agents) && data.agents.some((a: any) => a?.status === 'online')
        setAgentConnected(!!online)
      } catch (e) {
        setAgentConnected(false)
      }
    }
    fetchAgents()
    timer = setInterval(fetchAgents, 5000)
    return () => { if (timer) clearInterval(timer) }
  }, [])
  
  function handleWebSocketMessage(data: any) {
    console.log('Received message:', data)
    
    if (data.type === 'connection_established') {
      return // Already handled in onConnect
    }
    
    if (data.type === 'auth_required') {
      setIsAuthenticated(false)
      return
    }
    
    if (data.type === 'ai_response') {
      setIsLoading(false)
      setMessages(prev => [...prev, {
        id: `ai-${Date.now()}`,
        type: 'ai_response',
        message: data.message,
        timestamp: data.timestamp || new Date().toISOString(),
        intent: data.intent,
        entities: data.entities
      }])
    }
    
    if (data.type === 'search_started') {
      setIsSearching(true)
      setSearchResults([])
      setMessages(prev => [...prev, {
        id: `search-${Date.now()}`,
        type: 'system',
        message: data.message,
        timestamp: data.timestamp || new Date().toISOString()
      }])
      // Add automation action
      setAutomationActions(prev => [...prev, {
        id: `action-${Date.now()}`,
        timestamp: new Date().toISOString(),
        supplier: 'All Suppliers',
        action: 'Initiating product search',
        status: 'in_progress' as const,
        details: data.message
      }])
    }
    
    if (data.type === 'search_results') {
      setIsSearching(false)
      setSearchResults(data.results || [])
      setMessages(prev => [...prev, {
        id: `results-${Date.now()}`,
        type: 'system',
        message: `Found ${data.results?.length || 0} products across suppliers`,
        timestamp: data.timestamp || new Date().toISOString()
      }])
      // Update automation action
      setAutomationActions(prev => [...prev, {
        id: `action-${Date.now()}`,
        timestamp: new Date().toISOString(),
        supplier: 'All Suppliers',
        action: 'Search completed',
        status: 'completed' as const,
        details: `Retrieved ${data.results?.length || 0} products`
      }])
    }
    
    if (data.type === 'system_message') {
      setMessages(prev => [...prev, {
        id: `sys-${Date.now()}`,
        type: 'system',
        message: data.message,
        timestamp: data.timestamp || new Date().toISOString()
      }])
    }
    
    if (data.type === 'browser_screenshots') {
      // Update browser preview screenshots
      setBrowserScreenshots(data.screenshots || {})
      setTabUrls(data.urls || {})
    }
    
    if (data.type === 'error') {
      setIsLoading(false)
      setIsSearching(false)
      setMessages(prev => [...prev, {
        id: `error-${Date.now()}`,
        type: 'system',
        message: `Error: ${data.error}`,
        timestamp: new Date().toISOString()
      }])
    }
  }
  
  const handleSendMessage = useCallback((message: any) => {
    // Add user message to UI immediately
    setMessages(prev => [...prev, {
      id: `user-${Date.now()}`,
      type: 'user_message',
      content: message.content,
      timestamp: new Date().toISOString()
    }])
    
    // Send to backend via WebSocket
    wsSendMessage(message)
    
    // Show loading indicator
    setIsLoading(true)
  }, [wsSendMessage])
  
  const handleStartAutomation = useCallback(() => {
    setAutomationActions(prev => [...prev, {
      id: `action-${Date.now()}`,
      timestamp: new Date().toISOString(),
      supplier: activeSupplier,
      action: 'Manual automation triggered',
      status: 'in_progress' as const,
      details: `Opening ${activeSupplier} in new tab`
    }])
    
    // Send message to backend to trigger agent
    wsSendMessage({
      type: 'manual_automation',
      content: `Open ${activeSupplier}`,
      supplier: activeSupplier
    })
  }, [activeSupplier, wsSendMessage])
  
  const handleClearLogs = useCallback(() => {
    setAutomationActions([])
  }, [])
  
  const handleBrowserAddToCart = useCallback((supplier: string) => {
    setAutomationActions(prev => [...prev, {
      id: `action-${Date.now()}`,
      timestamp: new Date().toISOString(),
      supplier: supplier,
      action: 'Add to cart triggered',
      status: 'in_progress' as const,
      details: `Automating cart addition on ${supplier}`
    }])
    
    // Send command to agent
    wsSendMessage({
      type: 'browser_action',
      action: 'add_to_cart',
      supplier: supplier
    })
    
    setMessages(prev => [...prev, {
      id: `cart-action-${Date.now()}`,
      type: 'system',
      message: `Adding item to cart on ${supplier}...`,
      timestamp: new Date().toISOString()
    }])
  }, [wsSendMessage])
  
  const handleAddToCart = useCallback((product: any, quantity: number) => {
    const cartItem = {
      ...product,
      quantity,
      addedAt: new Date().toISOString()
    }
    
    setCart(prev => {
      const existing = prev.find(item => item.sku === product.sku || item.name === product.name)
      if (existing) {
        return prev.map(item => 
          (item.sku === product.sku || item.name === product.name)
            ? { ...item, quantity: item.quantity + quantity }
            : item
        )
      }
      return [...prev, cartItem]
    })
    
    // Show confirmation message
    setMessages(prev => [...prev, {
      id: `cart-${Date.now()}`,
      type: 'system',
      message: `Added ${quantity}x ${product.name} to cart ($${(product.price * quantity).toFixed(2)})`,
      timestamp: new Date().toISOString()
    }])
  }, [])
  
  // Show authentication screen if not authenticated
  if (!isAuthenticated || !userSession) {
    return <Authentication onAuthenticated={handleAuthenticated} />
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto h-screen flex flex-col">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">ProcureBot</h1>
              <p className="text-sm text-gray-600">AI-Powered Procurement Assistant</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-sm text-gray-600">
                <span className="font-medium">{userSession.email}</span>
                <span className="mx-2">•</span>
                <span>{userSession.tenantId}</span>
              </div>
              <button
                onClick={handleLogout}
                className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1 rounded border border-gray-300 hover:bg-gray-50"
              >
                Sign Out
              </button>
            </div>
          </div>
        </header>
        
        {/* Main Content */}
        <main className="flex-1 overflow-hidden">
          <div className="h-full grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
            {/* Left Column - Automation Dashboard */}
            <div className="lg:col-span-2 space-y-4">
              <AutomationDashboard
                activeSupplier={activeSupplier}
                onSupplierChange={setActiveSupplier}
                actions={automationActions}
                onStartAutomation={handleStartAutomation}
                onClearLogs={handleClearLogs}
                agentConnected={agentConnected}
                screenshots={browserScreenshots}
                tabUrls={tabUrls}
                onAddToCart={handleBrowserAddToCart}
              />
              
              {/* Product Results */}
              {(searchResults.length > 0 || isSearching) && (
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <ProductResults
                    results={searchResults}
                    onAddToCart={handleAddToCart}
                    isLoading={isSearching}
                  />
                </div>
              )}
            </div>
            
            {/* Right Column - Assistant */}
            <div className="lg:col-span-1 space-y-4">
              <div className="bg-gray-900 rounded-lg shadow-sm overflow-hidden" style={{ minHeight: '600px' }}>
                <div className="bg-gray-800 px-4 py-3 border-b border-gray-700">
                  <h3 className="font-semibold text-white text-sm">Assistant</h3>
                </div>
                <div className="h-full">
                  <ChatInterface
                    messages={messages}
                    sendMessage={handleSendMessage}
                    isConnected={isConnected}
                    isLoading={isLoading}
                  />
                </div>
              </div>
              
              {/* Supplier Status */}
              <div className="bg-white rounded-lg shadow-sm p-4">
                <h3 className="font-semibold text-gray-900 mb-3 text-sm">Suppliers Status</h3>
                <div className="space-y-2">
                  {[{name: 'HD Supply', id: 'hdsupply.com'}, {name: 'Grainger', id: 'grainger.com'}, {name: 'Lowe\'s Pro', id: 'lowes.com'}].map((supplier) => (
                    <div key={supplier.id} className="flex items-center justify-between">
                      <span className="text-sm text-gray-700">{supplier.name}</span>
                      <div className="flex items-center gap-1">
                        <div className={`w-2 h-2 rounded-full ${agentConnected && activeSupplier === supplier.id ? 'bg-orange-500 animate-pulse' : agentConnected ? 'bg-green-500' : 'bg-red-500'}`} />
                        <span className="text-xs text-gray-500">
                          {agentConnected && activeSupplier === supplier.id ? 'Active' : agentConnected ? 'Ready' : 'Offline'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <div className="text-xs text-gray-500 space-y-1">
                    <div>WebSocket: {isConnected ? '✅ Connected' : '❌ Disconnected'}</div>
                    <div>Agent: {agentConnected ? '✅ Online' : '❌ Offline'}</div>
                  </div>
                </div>
              </div>
              
              {/* Cart */}
              <div className="bg-white rounded-lg shadow-sm p-4">
                <h3 className="font-semibold text-gray-900 mb-3">
                  Cart ({cart.length})
                </h3>
                {cart.length === 0 ? (
                  <p className="text-sm text-gray-500">No items in cart</p>
                ) : (
                  <div className="space-y-3">
                    {cart.map((item, index) => (
                      <div key={index} className="border-b border-gray-200 pb-2">
                        <div className="text-sm font-medium text-gray-900 line-clamp-1">
                          {item.name}
                        </div>
                        <div className="text-xs text-gray-600 mt-1">
                          {item.quantity}x ${item.price.toFixed(2)}
                        </div>
                        <div className="text-xs font-medium text-gray-900 mt-1">
                          ${(item.quantity * item.price).toFixed(2)}
                        </div>
                      </div>
                    ))}
                    <div className="pt-2 border-t-2 border-gray-300">
                      <div className="flex justify-between items-center mb-3">
                        <span className="font-semibold text-gray-900">Total:</span>
                        <span className="text-lg font-bold text-gray-900">
                          ${cart.reduce((sum, item) => sum + (item.quantity * item.price), 0).toFixed(2)}
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          setMessages(prev => [...prev, {
                            id: `checkout-${Date.now()}`,
                            type: 'system',
                            message: 'Checkout initiated. Agent will open supplier sites for you to complete the purchase.',
                            timestamp: new Date().toISOString()
                          }])
                        }}
                        className="w-full px-4 py-2 bg-green-600 text-white text-sm font-medium rounded hover:bg-green-700 transition-colors"
                      >
                        Checkout
                      </button>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="bg-white rounded-lg shadow-sm p-4">
                <h3 className="font-semibold text-gray-900 mb-3 text-sm">Session Info</h3>
                <div className="text-sm text-gray-600 space-y-1">
                  <div><strong>User:</strong> {userSession.email}</div>
                  <div><strong>Tenant:</strong> {userSession.tenantId}</div>
                  <div><strong>API URL:</strong> {process.env.NEXT_PUBLIC_API_URL || 'localhost:8000'}</div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
