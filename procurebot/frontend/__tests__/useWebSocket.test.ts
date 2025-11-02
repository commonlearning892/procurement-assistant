/**
 * Tests for useWebSocket hook (TDD)
 * 
 * Test Coverage:
 * - WebSocket connection initialization
 * - Message sending
 * - Message receiving
 * - Connection lifecycle (connect/disconnect/reconnect)
 * - Error handling
 */

import { renderHook, act, waitFor } from '@testing-library/react'
import { useWebSocket } from '@/hooks/useWebSocket'

// Mock WebSocket
class MockWebSocket {
  onopen: ((event: Event) => void) | null = null
  onmessage: ((event: MessageEvent) => void) | null = null
  onerror: ((event: Event) => void) | null = null
  onclose: ((event: CloseEvent) => void) | null = null
  readyState: number = WebSocket.CONNECTING
  
  constructor(public url: string) {
    setTimeout(() => {
      this.readyState = WebSocket.OPEN
      if (this.onopen) {
        this.onopen(new Event('open'))
      }
    }, 0)
  }
  
  send(data: string) {
    // Simulate echoing message back
    setTimeout(() => {
      if (this.onmessage) {
        this.onmessage(new MessageEvent('message', { data }))
      }
    }, 0)
  }
  
  close() {
    this.readyState = WebSocket.CLOSED
    if (this.onclose) {
      this.onclose(new CloseEvent('close'))
    }
  }
}

global.WebSocket = MockWebSocket as any

describe('useWebSocket Hook', () => {
  const mockUserId = 'test-user-123'
  const mockTenantId = 'test-tenant-456'
  
  beforeEach(() => {
    jest.clearAllMocks()
  })
  
  it('should initialize WebSocket connection', async () => {
    const { result } = renderHook(() => 
      useWebSocket({ userId: mockUserId, tenantId: mockTenantId })
    )
    
    await waitFor(() => {
      expect(result.current.isConnected).toBe(true)
    })
  })
  
  it('should send messages through WebSocket', async () => {
    const { result } = renderHook(() =>
      useWebSocket({ userId: mockUserId, tenantId: mockTenantId })
    )
    
    await waitFor(() => {
      expect(result.current.isConnected).toBe(true)
    })
    
    act(() => {
      result.current.sendMessage({
        type: 'user_message',
        content: 'Hello ProcureBot',
        conversation_id: 'conv-123'
      })
    })
    
    // Message should be sent
    expect(result.current.lastMessage).toBeDefined()
  })
  
  it('should receive messages from WebSocket', async () => {
    const onMessage = jest.fn()
    
    const { result } = renderHook(() =>
      useWebSocket({ 
        userId: mockUserId, 
        tenantId: mockTenantId,
        onMessage 
      })
    )
    
    await waitFor(() => {
      expect(result.current.isConnected).toBe(true)
    })
    
    act(() => {
      result.current.sendMessage({
        type: 'user_message',
        content: 'Test',
        conversation_id: 'conv-123'
      })
    })
    
    await waitFor(() => {
      expect(onMessage).toHaveBeenCalled()
    })
  })
  
  it('should handle connection errors', async () => {
    const onError = jest.fn()
    
    const { result } = renderHook(() =>
      useWebSocket({ 
        userId: mockUserId, 
        tenantId: mockTenantId,
        onError
      })
    )
    
    // Simulate error
    act(() => {
      const ws = (result.current as any).ws
      if (ws && ws.onerror) {
        ws.onerror(new Event('error'))
      }
    })
    
    await waitFor(() => {
      expect(onError).toHaveBeenCalled()
    })
  })
  
  it('should disconnect when unmounted', async () => {
    const { result, unmount } = renderHook(() =>
      useWebSocket({ userId: mockUserId, tenantId: mockTenantId })
    )
    
    await waitFor(() => {
      expect(result.current.isConnected).toBe(true)
    })
    
    unmount()
    
    // Connection should be closed
    expect(result.current.isConnected).toBe(false)
  })
  
  it('should reconnect on connection loss', async () => {
    const { result } = renderHook(() =>
      useWebSocket({ 
        userId: mockUserId, 
        tenantId: mockTenantId,
        reconnect: true
      })
    )
    
    await waitFor(() => {
      expect(result.current.isConnected).toBe(true)
    })
    
    // Simulate connection loss
    act(() => {
      const ws = (result.current as any).ws
      if (ws) {
        ws.close()
      }
    })
    
    // Should attempt to reconnect
    await waitFor(() => {
      expect(result.current.isConnected).toBe(true)
    }, { timeout: 2000 })
  })
})
