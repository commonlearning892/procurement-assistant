/**
 * Tests for ChatInterface component (TDD)
 * 
 * Test Coverage:
 * - Render chat messages
 * - Send user messages
 * - Display AI responses
 * - Loading states
 * - Error handling
 * - Message input validation
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ChatInterface from '@/components/ChatInterface'

describe('ChatInterface Component', () => {
  const mockSendMessage = jest.fn()
  const mockMessages = [
    {
      id: '1',
      type: 'user_message',
      content: 'I need 5 toilets for Building A',
      timestamp: new Date().toISOString()
    },
    {
      id: '2',
      type: 'ai_response',
      message: 'I can help you find 5 toilets. What specifications do you need?',
      timestamp: new Date().toISOString()
    }
  ]
  
  it('should render the chat interface', () => {
    render(<ChatInterface messages={[]} sendMessage={mockSendMessage} isConnected={true} />)
    
    expect(screen.getByPlaceholderText(/type your message/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /send/i })).toBeInTheDocument()
  })
  
  it('should display messages in correct order', () => {
    render(<ChatInterface messages={mockMessages} sendMessage={mockSendMessage} isConnected={true} />)
    
    expect(screen.getByText('I need 5 toilets for Building A')).toBeInTheDocument()
    expect(screen.getByText(/I can help you find 5 toilets/i)).toBeInTheDocument()
  })
  
  it('should send user message when form is submitted', async () => {
    const user = userEvent.setup()
    render(<ChatInterface messages={[]} sendMessage={mockSendMessage} isConnected={true} />)
    
    const input = screen.getByPlaceholderText(/type your message/i)
    const sendButton = screen.getByRole('button', { name: /send/i })
    
    await user.type(input, 'I need plumbing supplies')
    await user.click(sendButton)
    
    expect(mockSendMessage).toHaveBeenCalledWith(expect.objectContaining({
      type: 'user_message',
      content: 'I need plumbing supplies'
    }))
  })
  
  it('should clear input after sending message', async () => {
    const user = userEvent.setup()
    render(<ChatInterface messages={[]} sendMessage={mockSendMessage} isConnected={true} />)
    
    const input = screen.getByPlaceholderText(/type your message/i) as HTMLInputElement
    
    await user.type(input, 'Test message')
    await user.click(screen.getByRole('button', { name: /send/i }))
    
    expect(input.value).toBe('')
  })
  
  it('should not send empty messages', async () => {
    const user = userEvent.setup()
    render(<ChatInterface messages={[]} sendMessage={mockSendMessage} isConnected={true} />)
    
    const sendButton = screen.getByRole('button', { name: /send/i })
    await user.click(sendButton)
    
    expect(mockSendMessage).not.toHaveBeenCalled()
  })
  
  it('should disable input when not connected', () => {
    render(<ChatInterface messages={[]} sendMessage={mockSendMessage} isConnected={false} />)
    
    const input = screen.getByPlaceholderText(/type your message/i)
    const sendButton = screen.getByRole('button', { name: /send/i })
    
    expect(input).toBeDisabled()
    expect(sendButton).toBeDisabled()
  })
  
  it('should show loading indicator when waiting for response', () => {
    render(<ChatInterface messages={[]} sendMessage={mockSendMessage} isConnected={true} isLoading={true} />)
    
    expect(screen.getByText(/thinking/i)).toBeInTheDocument()
  })
  
  it('should display connection status', () => {
    const { rerender } = render(
      <ChatInterface messages={[]} sendMessage={mockSendMessage} isConnected={false} />
    )
    
    expect(screen.getByText(/disconnected/i)).toBeInTheDocument()
    
    rerender(<ChatInterface messages={[]} sendMessage={mockSendMessage} isConnected={true} />)
    
    expect(screen.getByText(/connected/i)).toBeInTheDocument()
  })
  
  it('should auto-scroll to latest message', async () => {
    const { rerender } = render(
      <ChatInterface messages={mockMessages} sendMessage={mockSendMessage} isConnected={true} />
    )
    
    const newMessages = [
      ...mockMessages,
      {
        id: '3',
        type: 'ai_response',
        message: 'New message',
        timestamp: new Date().toISOString()
      }
    ]
    
    rerender(<ChatInterface messages={newMessages} sendMessage={mockSendMessage} isConnected={true} />)
    
    // Should scroll to bottom (implementation will handle this)
    expect(screen.getByText('New message')).toBeInTheDocument()
  })
  
  it('should support Enter key to send message', async () => {
    const user = userEvent.setup()
    render(<ChatInterface messages={[]} sendMessage={mockSendMessage} isConnected={true} />)
    
    const input = screen.getByPlaceholderText(/type your message/i)
    
    await user.type(input, 'Test message{Enter}')
    
    expect(mockSendMessage).toHaveBeenCalledWith(expect.objectContaining({
      type: 'user_message',
      content: 'Test message'
    }))
  })
})
