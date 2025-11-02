/**
 * useWebSocket Hook - Real-time WebSocket communication with ProcureBot backend
 * 
 * Handles:
 * - WebSocket connection management
 * - Message sending and receiving
 * - Automatic reconnection on failure
 * - Connection state tracking
 */

'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

interface UseWebSocketProps {
  userId: string
  tenantId: string
  onMessage?: (message: any) => void
  onError?: (error: Event) => void
  onConnect?: () => void
  onDisconnect?: () => void
  reconnect?: boolean
  reconnectInterval?: number
}

interface WebSocketMessage {
  type: string
  content?: string
  conversation_id?: string
  [key: string]: any
}

export function useWebSocket(props?: UseWebSocketProps) {
  const {
    userId,
    tenantId,
    onMessage,
    onError,
    onConnect,
    onDisconnect,
    reconnect = true,
    reconnectInterval = 3000
  } = (props ?? {}) as UseWebSocketProps
  const [isConnected, setIsConnected] = useState(false)
  const [lastMessage, setLastMessage] = useState<any>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const shouldReconnectRef = useRef(reconnect)
  const connectingRef = useRef(false)
  
  // Get WebSocket URL from environment or default to localhost
  const getWebSocketUrl = useCallback(() => {
    const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000').replace(/\/$/, '')
    const wsBase = apiBase.startsWith('https')
      ? apiBase.replace(/^https/, 'wss')
      : apiBase.replace(/^http/, 'ws')
    return `${wsBase}/api/v1/conversations/ws?user_id=${userId}&tenant_id=${tenantId}`
  }, [userId, tenantId])
  
  const connect = useCallback(() => {
    try {
      if (!userId || !tenantId) {
        return
      }
      if (connectingRef.current) {
        return
      }
      if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
        return
      }
      const wsUrl = getWebSocketUrl()
      const ws = new WebSocket(wsUrl)
      connectingRef.current = true
      
      ws.onopen = () => {
        setIsConnected(true)
        onConnect?.()
        console.log('[WebSocket] Connected to ProcureBot')
        connectingRef.current = false
      }
      
      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data)
          setLastMessage(message)
          onMessage?.(message)
        } catch (error) {
          console.error('[WebSocket] Failed to parse message:', error)
        }
      }
      
      ws.onerror = (error) => {
        console.error('[WebSocket] Error:', error)
        onError?.(error)
        connectingRef.current = false
      }
      
      ws.onclose = () => {
        setIsConnected(false)
        onDisconnect?.()
        console.log('[WebSocket] Disconnected from ProcureBot')
        connectingRef.current = false
        
        // Attempt to reconnect if enabled
        if (shouldReconnectRef.current && reconnectTimeoutRef.current === null) {
          reconnectTimeoutRef.current = setTimeout(() => {
            reconnectTimeoutRef.current = null
            connect()
          }, reconnectInterval)
        }
      }
      
      wsRef.current = ws
    } catch (error) {
      console.error('[WebSocket] Connection failed:', error)
      onError?.(error as Event)
    }
  }, [getWebSocketUrl, onMessage, onError, onConnect, onDisconnect, reconnectInterval])
  
  const sendMessage = useCallback((message: WebSocketMessage) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message))
    } else {
      console.warn('[WebSocket] Cannot send message: WebSocket not connected')
    }
  }, [])
  
  const disconnect = useCallback(() => {
    shouldReconnectRef.current = false
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
      reconnectTimeoutRef.current = null
    }
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
  }, [])
  
  // Connect on mount or when user credentials change
  useEffect(() => {
    if (userId && tenantId) {
      connect()
    }
    
    // Cleanup on unmount
    return () => {
      // In development (React Strict Mode), avoid forced disconnects that cause churn
      if (process.env.NODE_ENV === 'production') {
        disconnect()
      }
    }
  }, [userId, tenantId])
  
  return {
    isConnected,
    lastMessage,
    sendMessage,
    disconnect,
    reconnect: connect,
    ws: wsRef.current
  }
}
