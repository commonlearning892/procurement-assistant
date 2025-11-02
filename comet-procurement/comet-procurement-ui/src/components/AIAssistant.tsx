import { useState, useRef, useEffect } from 'react'
import { supabase, type ActionLogEntry, type PriceComparison } from '../lib/supabase'
import { useBrowserExtension } from '../hooks/useBrowserExtension'
import { formatDistanceToNow } from 'date-fns'

interface AIAssistantProps {
  onSearch: (query: string, sessionId: string) => void
}

interface Message {
  id: string
  type: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  actionLog?: ActionLogEntry[]
  priceComparisons?: PriceComparison[]
  reasoning?: string
}

export default function AIAssistant({ onSearch }: AIAssistantProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'system',
      content: 'Welcome to Comet Procurement Assistant. I can help you find the best prices across multiple suppliers with REAL-TIME web scraping!',
      timestamp: new Date()
    }
  ])
  const [input, setInput] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null)
  const [expandedReasoning, setExpandedReasoning] = useState<string | null>(null)
  const [expandedImage, setExpandedImage] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const actionLogMessageIdRef = useRef<string | null>(null)
  
  // Browser extension integration
  const { isConnected, isEnabled, logs, onMessage } = useBrowserExtension()
  const extensionLogsRef = useRef<string[]>([])
  const [showExtensionLogs, setShowExtensionLogs] = useState(false)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Handle browser extension messages
  useEffect(() => {
    const unsubscribe = onMessage((message) => {
      console.log('Extension message received:', message)
      
      switch (message.type) {
        case 'authentication':
          // Handle authentication prompts
          const authMessage: Message = {
            id: `auth_${Date.now()}`,
            type: 'system',
            content: `🔐 Authentication Required: ${message.data.message || 'Extension needs authentication'}`,
            timestamp: new Date()
          }
          setMessages(prev => [...prev, authMessage])
          break
          
        case 'automation':
          // Handle automation actions
          const automationMessage: Message = {
            id: `auto_${Date.now()}`,
            type: 'assistant',
            content: `🤖 Extension Automation: ${message.data.action || 'Performing automation'}`,
            timestamp: new Date()
          }
          setMessages(prev => [...prev, automationMessage])
          break
          
        case 'action_log':
          // Handle real-time action logs from extension
          if (actionLogMessageIdRef.current) {
            const extensionLog: ActionLogEntry = {
              timestamp: message.timestamp.toString(),
              action: message.data.type || 'extension_action',
              message: message.data.message || 'Extension action performed',
              supplier: message.data.supplier
            }
            
            setMessages(prev => prev.map(msg => {
              if (msg.id === actionLogMessageIdRef.current && msg.actionLog) {
                return {
                  ...msg,
                  actionLog: [...msg.actionLog, extensionLog]
                }
              }
              return msg
            }))
          }
          break
          
        case 'error':
          const errorMessage: Message = {
            id: `error_${Date.now()}`,
            type: 'system',
            content: `⚠️ Extension Error: ${message.data.message || 'An extension error occurred'}`,
            timestamp: new Date()
          }
          setMessages(prev => [...prev, errorMessage])
          break
      }
    })
    
    return unsubscribe
  }, [onMessage])

  // Real-time subscription to search session updates
  useEffect(() => {
    if (!currentSessionId) return

    console.log('Setting up Realtime subscription for session:', currentSessionId)

    // Subscribe to search_sessions table for action log updates
    const sessionChannel = supabase
      .channel(`search_session_${currentSessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'search_sessions',
          filter: `id=eq.${currentSessionId}`
        },
        (payload) => {
          console.log('Realtime update received:', payload)
          const newActionLog = payload.new.action_log as ActionLogEntry[]
          
          if (newActionLog && newActionLog.length > 0) {
            // Update the action log message
            setMessages(prev => prev.map(msg => {
              if (msg.id === actionLogMessageIdRef.current) {
                return {
                  ...msg,
                  actionLog: newActionLog
                }
              }
              return msg
            }))
          }

          // Check if search is completed
          if (payload.new.status === 'completed') {
            console.log('Search completed, fetching results')
            fetchPriceComparisons(currentSessionId)
          }
        }
      )
      .subscribe()

    // Subscribe to price_comparisons table for new results
    const pricesChannel = supabase
      .channel(`price_comparisons_${currentSessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'price_comparisons',
          filter: `session_id=eq.${currentSessionId}`
        },
        (payload) => {
          console.log('New price comparison received:', payload)
          // Results will be fetched when session completes
        }
      )
      .subscribe()

    return () => {
      console.log('Cleaning up Realtime subscriptions')
      supabase.removeChannel(sessionChannel)
      supabase.removeChannel(pricesChannel)
    }
  }, [currentSessionId])

  const fetchPriceComparisons = async (sessionId: string) => {
    try {
      // Fetch all price comparisons for this session
      const { data: priceData, error } = await supabase
        .from('price_comparisons')
        .select('*')
        .eq('session_id', sessionId)
        .order('supplier', { ascending: true })

      if (error) {
        console.error('Error fetching price comparisons:', error)
        return
      }

      console.log('Fetched price comparisons:', priceData)

      if (priceData && priceData.length > 0) {
        // Calculate lowest price
        const lowestPrice = Math.min(...priceData.map(p => p.price + p.shipping_cost))
        const lowestSupplier = priceData.find(p => (p.price + p.shipping_cost) === lowestPrice)

        // Add price comparison results message
        const resultsMessage: Message = {
          id: `${Date.now()}_results`,
          type: 'assistant',
          content: 'Price comparison complete',
          timestamp: new Date(),
          priceComparisons: priceData as unknown as PriceComparison[],
          reasoning: lowestSupplier 
            ? `Found the lowest price at ${lowestSupplier.supplier} for $${lowestSupplier.price.toFixed(2)}. Compared ${priceData.length} product(s) across suppliers.`
            : 'Price comparison completed.'
        }

        setMessages(prev => [...prev, resultsMessage])
        setIsSearching(false)
      }
    } catch (error) {
      console.error('Error in fetchPriceComparisons:', error)
      setIsSearching(false)
    }
  }

  const handleSearch = async () => {
    if (!input.trim() || isSearching) return

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: input,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    const searchQuery = input
    setInput('')
    setIsSearching(true)

    try {
      console.log('Initiating search for:', searchQuery)

      // Call search coordinator edge function
      const { data, error } = await supabase.functions.invoke('search-coordinator', {
        body: { 
          query: searchQuery,
          userId: 'demo-user',
          suppliers: ['HD Supply', 'Grainger', 'Lowes']
        }
      })

      if (error) {
        console.error('Search coordinator error:', error)
        throw error
      }

      console.log('Search coordinator response:', data)

      const sessionId = data.data.sessionId
      setCurrentSessionId(sessionId)
      onSearch(searchQuery, sessionId)

      // Add initial AI response with real-time action log
      const actionLogMsgId = `${Date.now()}_actionlog`
      actionLogMessageIdRef.current = actionLogMsgId

      const aiMessage: Message = {
        id: actionLogMsgId,
        type: 'assistant',
        content: `Initiating real-time web scraping for: "${searchQuery}"`,
        timestamp: new Date(),
        actionLog: [{
          timestamp: new Date().toISOString(),
          action: 'search_initiated',
          message: `Starting parallel search across HD Supply, Grainger, and Lowes...`
        }]
      }

      setMessages(prev => [...prev, aiMessage])

      // Send search initiation to browser extension
      if (isConnected && isEnabled) {
        const extensionMessage = {
          type: 'search_initiated',
          data: {
            query: searchQuery,
            sessionId,
            suppliers: ['HD Supply', 'Grainger', 'Lowes'],
            timestamp: Date.now()
          }
        }
        // Note: sendMessage would be called from the extension hook
        // sendExtensionMessage(extensionMessage)
      }

      // Realtime subscription will now handle updates automatically

    } catch (error) {
      console.error('Search error:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'system',
        content: `An error occurred: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
      setIsSearching(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSearch()
    }
  }

  return (
    <div className="h-full flex flex-col bg-[#1a1a1a]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700">
        <button className="p-2 hover:bg-gray-800 rounded-lg transition-colors">
          <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        </button>
        <h2 className="text-lg font-semibold text-white">Assistant</h2>
        <div className="flex items-center space-x-2">
          {/* Extension Status Indicator */}
          <div className="flex items-center space-x-2 px-2 py-1 bg-gray-800 rounded">
            <div className={`w-2 h-2 rounded-full ${
              !isEnabled ? 'bg-gray-500' :
              !isConnected ? 'bg-red-500 animate-pulse' :
              'bg-green-500'
            }`}></div>
            <span className="text-xs text-gray-400">
              {!isEnabled ? 'Disabled' : 
               !isConnected ? 'Connecting...' : 
               'Extension'}
            </span>
          </div>
          
          {/* Extension Logs Toggle */}
          {logs.length > 0 && (
            <button 
              onClick={() => setShowExtensionLogs(!showExtensionLogs)}
              className="p-2 hover:bg-gray-800 rounded-lg transition-colors relative"
            >
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              {logs.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-blue-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                  {logs.length > 9 ? '9+' : logs.length}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((message) => (
          <div key={message.id} className="animate-slide-up">
            {message.type === 'user' && (
              <div className="text-sm text-gray-300">
                {message.content}
              </div>
            )}

            {message.type === 'system' && (
              <div className="text-sm text-gray-400 italic">
                {message.content}
              </div>
            )}

            {message.type === 'assistant' && (
              <div className="space-y-3">
                {/* Content */}
                <div className="text-sm text-gray-300">
                  {message.content}
                </div>

                {/* Action Log */}
                {message.actionLog && message.actionLog.length > 0 && (
                  <div className="bg-[#2a2a2a] rounded-lg p-3 space-y-2">
                    {message.actionLog.map((log, idx) => (
                      <div key={idx} className="flex items-start space-x-2 text-sm">
                        <svg className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        <div className="flex-1">
                          <span className="text-gray-300">{log.message}</span>
                          {log.supplier && (
                            <span className="ml-2 text-xs text-gray-500">({log.supplier})</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Price Comparisons */}
                {message.priceComparisons && message.priceComparisons.length > 0 && (
                  <div className="space-y-3">
                    {message.priceComparisons.map((comparison) => (
                      <div key={comparison.id} className="bg-[#2a2a2a] rounded-lg p-4">
                        {/* Supplier Header */}
                        <div className="flex items-center space-x-2 mb-3">
                          <div className={`w-3 h-3 rounded-full ${
                            comparison.supplier === 'HD Supply' ? 'bg-orange-500' :
                            comparison.supplier === 'Grainger' ? 'bg-red-600' :
                            'bg-blue-600'
                          }`}></div>
                          <span className="font-semibold text-white">{comparison.supplier}</span>
                        </div>

                        {/* Product Info */}
                        <div className="flex space-x-4">
                          {/* Thumbnail */}
                          <div className="relative w-20 h-20 flex-shrink-0 bg-gray-700 rounded group cursor-pointer"
                               onClick={() => setExpandedImage(comparison.thumbnail_url)}>
                            <img 
                              src={comparison.thumbnail_url} 
                              alt={comparison.product_name}
                              className="w-full h-full object-cover rounded"
                            />
                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 flex items-center justify-center transition-all rounded">
                              <svg className="w-6 h-6 text-white opacity-0 group-hover:opacity-100" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                              </svg>
                            </div>
                          </div>

                          {/* Details */}
                          <div className="flex-1 space-y-2">
                            <h3 className="text-sm font-medium text-white">{comparison.product_name}</h3>
                            <div className="flex items-baseline space-x-2">
                              <span className="text-2xl font-bold text-white">${comparison.price.toFixed(2)}</span>
                              {comparison.shipping_cost > 0 && (
                                <span className="text-sm text-gray-400">+ ${comparison.shipping_cost.toFixed(2)} shipping</span>
                              )}
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                                comparison.stock_status === 'In Stock' 
                                  ? 'bg-green-900 text-green-300' 
                                  : 'bg-yellow-900 text-yellow-300'
                              }`}>
                                {comparison.stock_status}
                              </span>
                            </div>
                            <div className="flex space-x-2">
                              <a 
                                href={comparison.product_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-blue-400 hover:text-blue-300 underline"
                              >
                                View Product
                              </a>
                              <button className="text-sm text-blue-400 hover:text-blue-300 underline">
                                Add to Cart
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Reasoning Section */}
                    {message.reasoning && (
                      <div className="bg-[#2a2a2a] rounded-lg p-3">
                        <button
                          onClick={() => setExpandedReasoning(
                            expandedReasoning === message.id ? null : message.id
                          )}
                          className="flex items-center justify-between w-full text-left"
                        >
                          <span className="text-sm font-medium text-gray-300">Reasoning</span>
                          <svg 
                            className={`w-4 h-4 text-gray-400 transition-transform ${
                              expandedReasoning === message.id ? 'rotate-180' : ''
                            }`}
                            fill="none" 
                            stroke="currentColor" 
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                        {expandedReasoning === message.id && (
                          <p className="mt-2 text-sm text-gray-400 italic">{message.reasoning}</p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {/* Typing Indicator */}
        {isSearching && (
          <div className="flex items-center space-x-2 text-gray-400">
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-100"></div>
              <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-200"></div>
            </div>
            <span className="text-sm">Web scraping in progress...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Extension Logs Panel */}
      {showExtensionLogs && logs.length > 0 && (
        <div className="border-t border-gray-700 bg-gray-900">
          <div className="flex items-center justify-between px-4 py-2 bg-gray-800">
            <span className="text-sm font-medium text-gray-300">Extension Activity</span>
            <button 
              onClick={() => setShowExtensionLogs(false)}
              className="text-gray-400 hover:text-gray-300"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="max-h-32 overflow-y-auto px-4 py-2 space-y-1">
            {logs.slice(0, 5).map((log) => (
              <div 
                key={log.id} 
                className={`flex items-start space-x-2 text-xs ${
                  log.type === 'error' ? 'text-red-400' :
                  log.type === 'warning' ? 'text-yellow-400' :
                  log.type === 'action' ? 'text-blue-400' :
                  'text-gray-400'
                }`}
              >
                <div className={`w-1 h-1 rounded-full mt-2 flex-shrink-0 ${
                  log.type === 'error' ? 'bg-red-400' :
                  log.type === 'warning' ? 'bg-yellow-400' :
                  log.type === 'action' ? 'bg-blue-400' :
                  'bg-gray-400'
                }`}></div>
                <div className="flex-1">
                  <div>{log.message}</div>
                  <div className="text-gray-500">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))}
            {logs.length > 5 && (
              <div className="text-xs text-gray-500 text-center py-1">
                +{logs.length - 5} more logs...
              </div>
            )}
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="px-4 py-4 border-t border-gray-700">
        <div className="flex items-end space-x-2">
          <div className="flex-1 bg-[#2a2a2a] rounded-lg px-4 py-2 flex items-center space-x-2">
            <button className="p-1 hover:bg-gray-700 rounded transition-colors">
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Try: Find cheapest Prime13 14x20 air filter"
              className="flex-1 bg-transparent text-white placeholder-gray-500 outline-none text-sm"
              disabled={isSearching}
            />
            <button 
              onClick={handleSearch}
              disabled={isSearching || !input.trim()}
              className="p-1 hover:bg-gray-700 rounded transition-colors disabled:opacity-50"
            >
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
          <button className="p-3 bg-[#2a2a2a] hover:bg-gray-700 rounded-lg transition-colors">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Image Modal */}
      {expandedImage && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-4"
          onClick={() => setExpandedImage(null)}
        >
          <img 
            src={expandedImage} 
            alt="Expanded product" 
            className="max-w-full max-h-full object-contain"
          />
        </div>
      )}
    </div>
  )
}
