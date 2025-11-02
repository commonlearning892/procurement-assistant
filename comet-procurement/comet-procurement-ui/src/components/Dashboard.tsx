import { useState, useEffect } from 'react'
import { supabase, type OrderHistory, type PriceComparison } from '../lib/supabase'

interface DashboardProps {
  onClose: () => void
}

export default function Dashboard({ onClose }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'savings' | 'alerts'>('orders')
  const [orders, setOrders] = useState<OrderHistory[]>([])
  const [priceAlerts, setPriceAlerts] = useState<any[]>([])
  const [totalSavings, setTotalSavings] = useState(0)

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    // Load order history
    const { data: orderData } = await supabase
      .from('order_history')
      .select('*')
      .order('order_date', { ascending: false })
      .limit(20)

    if (orderData) {
      setOrders(orderData)
    }

    // Load price alerts
    const { data: alertData } = await supabase
      .from('price_alerts')
      .select('*')
      .eq('alert_active', true)
      .order('created_at', { ascending: false })

    if (alertData) {
      setPriceAlerts(alertData)
    }

    // Calculate total savings (mock calculation)
    setTotalSavings(247.85)
  }

  const handleReorder = async (order: OrderHistory) => {
    alert(`Reordering: ${order.product_name} from ${order.supplier}`)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 px-6">
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-3 font-medium border-b-2 transition-colors ${
              activeTab === 'orders'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            Order History
          </button>
          <button
            onClick={() => setActiveTab('savings')}
            className={`px-4 py-3 font-medium border-b-2 transition-colors ${
              activeTab === 'savings'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            Savings Tracking
          </button>
          <button
            onClick={() => setActiveTab('alerts')}
            className={`px-4 py-3 font-medium border-b-2 transition-colors ${
              activeTab === 'alerts'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            Price Alerts
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {/* Orders Tab */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Recent Orders</h3>
                <button className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors">
                  Export History
                </button>
              </div>

              {orders.length === 0 ? (
                <div className="text-center py-12">
                  <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                  <p className="text-gray-500">No orders yet. Start searching for products!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => (
                    <div key={order.id} className="bg-gray-50 rounded-lg p-4 flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900">{order.product_name}</h4>
                        <div className="flex items-center space-x-4 mt-2 text-sm text-gray-600">
                          <span className="flex items-center">
                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                            {order.supplier}
                          </span>
                          <span>${order.price.toFixed(2)}</span>
                          <span>Qty: {order.quantity}</span>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            order.status === 'completed' ? 'bg-green-100 text-green-800' :
                            order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {order.status}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {new Date(order.order_date).toLocaleDateString()}
                        </div>
                      </div>
                      <button
                        onClick={() => handleReorder(order)}
                        className="ml-4 px-3 py-2 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg text-sm font-medium transition-colors"
                      >
                        Reorder
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Savings Tab */}
          {activeTab === 'savings' && (
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-6 text-white">
                  <div className="text-sm font-medium opacity-90">Total Savings</div>
                  <div className="text-3xl font-bold mt-2">${totalSavings.toFixed(2)}</div>
                  <div className="text-sm opacity-80 mt-1">This month</div>
                </div>
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-6 text-white">
                  <div className="text-sm font-medium opacity-90">Orders Completed</div>
                  <div className="text-3xl font-bold mt-2">{orders.length}</div>
                  <div className="text-sm opacity-80 mt-1">All time</div>
                </div>
                <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg p-6 text-white">
                  <div className="text-sm font-medium opacity-90">Avg. Savings</div>
                  <div className="text-3xl font-bold mt-2">14%</div>
                  <div className="text-sm opacity-80 mt-1">Per order</div>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Savings Breakdown</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">HD Supply savings</span>
                    <span className="font-semibold text-gray-900">$127.50</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Grainger savings</span>
                    <span className="font-semibold text-gray-900">$68.35</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Lowes savings</span>
                    <span className="font-semibold text-gray-900">$52.00</span>
                  </div>
                  <div className="border-t border-gray-300 pt-3 mt-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-gray-900">Total</span>
                      <span className="font-bold text-green-600 text-lg">${totalSavings.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Price Alerts Tab */}
          {activeTab === 'alerts' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Active Price Alerts</h3>
                <button className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors">
                  Create Alert
                </button>
              </div>

              {priceAlerts.length === 0 ? (
                <div className="text-center py-12">
                  <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  <p className="text-gray-500">No active price alerts. Create one to get notified of price drops!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {priceAlerts.map((alert) => (
                    <div key={alert.id} className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900">
                            {alert.product_spec?.name || 'Product Alert'}
                          </h4>
                          <div className="flex items-center space-x-4 mt-2 text-sm text-gray-600">
                            <span>Target: ${alert.target_price?.toFixed(2)}</span>
                            {alert.current_price && (
                              <span>Current: ${alert.current_price.toFixed(2)}</span>
                            )}
                            {alert.supplier && <span>{alert.supplier}</span>}
                          </div>
                        </div>
                        <button className="ml-4 p-2 hover:bg-gray-200 rounded-lg transition-colors">
                          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
