/**
 * Browser Preview Component - Live browser tab streaming
 * Displays real-time screenshots from agent's browser tabs
 */

'use client'

import { useState, useEffect } from 'react'

interface BrowserPreviewProps {
  supplier: string
  screenshot?: string | null
  url?: string
  onRefresh?: () => void
  onAddToCart?: (supplier: string) => void
}

export default function BrowserPreview({
  supplier,
  screenshot,
  url,
  onRefresh,
  onAddToCart
}: BrowserPreviewProps) {
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)

  useEffect(() => {
    if (screenshot) {
      setLastUpdate(new Date())
    }
  }, [screenshot])

  const formatSupplierName = (id: string) => {
    const names: Record<string, string> = {
      'hdsupply.com': 'HD Supply',
      'grainger.com': 'Grainger',
      'lowes.com': 'Lowes Pro'
    }
    return names[id] || id
  }

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-sm font-medium text-gray-900">
            {formatSupplierName(supplier)}
          </span>
          {url && (
            <span className="text-xs text-gray-500 truncate max-w-md">
              {url}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {lastUpdate && (
            <span className="text-xs text-gray-400">
              Updated {lastUpdate.toLocaleTimeString()}
            </span>
          )}
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="p-1 hover:bg-gray-100 rounded transition-colors"
              title="Refresh"
            >
              <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Browser Preview */}
      <div className="flex-1 relative bg-white overflow-hidden">
        {screenshot ? (
          <div className="h-full w-full">
            <img
              src={`data:image/jpeg;base64,${screenshot}`}
              alt={`${formatSupplierName(supplier)} browser view`}
              className="w-full h-full object-contain"
              style={{ imageRendering: 'auto' }}
            />
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-3">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <p className="text-sm text-gray-500 font-medium">
                No browser tab open
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Start automation to open {formatSupplierName(supplier)}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Action Bar */}
      {screenshot && (
        <div className="bg-white border-t border-gray-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => onAddToCart?.(supplier)}
              className="px-4 py-2 bg-orange-600 text-white text-sm font-medium rounded hover:bg-orange-700 transition-colors"
            >
              🛒 Add to Cart
            </button>
            <button
              className="px-4 py-2 bg-gray-200 text-gray-700 text-sm font-medium rounded hover:bg-gray-300 transition-colors"
            >
              💳 Checkout
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="px-3 py-2 text-gray-600 hover:text-gray-900 text-sm font-medium transition-colors"
              title="Search in this tab"
            >
              🔍 Search
            </button>
            <button
              className="px-3 py-2 text-gray-600 hover:text-gray-900 text-sm font-medium transition-colors"
              title="View cart"
            >
              🛍️ Cart
            </button>
          </div>
        </div>
      )}

      {/* Loading Indicator */}
      {screenshot && (
        <div className="absolute top-2 right-2 bg-black bg-opacity-50 rounded px-2 py-1">
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
            <span className="text-xs text-white font-medium">LIVE</span>
          </div>
        </div>
      )}
    </div>
  )
}
