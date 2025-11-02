/**
 * Authentication Component - Required login for Railway deployment
 */

'use client'

import { useState } from 'react'

interface AuthProps {
  onAuthenticated: (credentials: { email: string; tenantId: string; userId: string }) => void
}

export default function Authentication({ onAuthenticated }: AuthProps) {
  const [credentials, setCredentials] = useState({
    email: '',
    password: '',
    companyCode: ''
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      // Simulate authentication (in production, this would call your auth service)
      // For now, accept any email with password "demo123" and company code
      if (credentials.password === 'demo123' && credentials.companyCode) {
        const userId = `user-${Date.now()}`
        const tenantId = `tenant-${credentials.companyCode.toLowerCase()}`
        
        // Store session in localStorage
        localStorage.setItem('procurebot_session', JSON.stringify({
          email: credentials.email,
          userId,
          tenantId,
          authenticatedAt: new Date().toISOString()
        }))

        onAuthenticated({
          email: credentials.email,
          userId,
          tenantId
        })
      } else {
        setError('Invalid credentials. Use password: demo123')
      }
    } catch (err) {
      setError('Login failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">ProcureBot</h1>
          <p className="mt-2 text-sm text-gray-600">
            AI-Powered Procurement Assistant
          </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <form className="space-y-6" onSubmit={handleLogin}>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email address
              </label>
              <div className="mt-1">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={credentials.email}
                  onChange={(e) => setCredentials(prev => ({ ...prev, email: e.target.value }))}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="Enter your email"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <div className="mt-1">
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={credentials.password}
                  onChange={(e) => setCredentials(prev => ({ ...prev, password: e.target.value }))}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="Enter your password"
                />
              </div>
            </div>

            <div>
              <label htmlFor="companyCode" className="block text-sm font-medium text-gray-700">
                Company/Tenant Code
              </label>
              <div className="mt-1">
                <input
                  id="companyCode"
                  name="companyCode"
                  type="text"
                  required
                  value={credentials.companyCode}
                  onChange={(e) => setCredentials(prev => ({ ...prev, companyCode: e.target.value }))}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="e.g., ACME, XYZ123"
                />
              </div>
              <p className="mt-2 text-sm text-gray-500">
                Your company identifier for data isolation
              </p>
            </div>

            {error && (
              <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
                {error}
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
              >
                {isLoading ? 'Signing in...' : 'Sign in'}
              </button>
            </div>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">Demo Credentials</span>
              </div>
            </div>

            <div className="mt-4 text-sm text-gray-600 space-y-1">
              <p><strong>Password:</strong> demo123</p>
              <p><strong>Company Code:</strong> Any code (e.g., "acme", "demo")</p>
              <p><strong>Note:</strong> This is a demo environment. In production, this would integrate with your authentication provider.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
