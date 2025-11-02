/**
 * ProductResults Component - Display search results with add-to-cart actions
 */

'use client'

import { useState } from 'react'

interface Product {
  name: string
  price: number
  currency: string
  image_url?: string
  product_url?: string
  rating?: number
  availability: string
  sku?: string
  supplier: string
}

interface ProductResultsProps {
  results: Product[]
  onAddToCart: (product: Product, quantity: number) => void
  isLoading?: boolean
}

export default function ProductResults({
  results,
  onAddToCart,
  isLoading = false
}: ProductResultsProps) {
  const [quantities, setQuantities] = useState<Record<string, number>>({})

  const handleQuantityChange = (sku: string, value: number) => {
    setQuantities(prev => ({ ...prev, [sku]: Math.max(1, value) }))
  }

  const handleAddToCart = (product: Product) => {
    const quantity = quantities[product.sku || product.name] || 1
    onAddToCart(product, quantity)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-600">Searching across suppliers...</p>
        </div>
      </div>
    )
  }

  if (!results || results.length === 0) {
    return null
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">
          Found {results.length} products
        </h3>
        <button
          className="text-sm text-primary-600 hover:text-primary-700"
          onClick={() => {/* Sort/filter logic */}}
        >
          Sort by price
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {results.map((product, index) => {
          const productKey = product.sku || `${product.name}-${index}`
          const quantity = quantities[productKey] || 1

          return (
            <div
              key={productKey}
              className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
            >
              {/* Product Image */}
              {product.image_url && (
                <div className="w-full h-48 mb-3 bg-gray-100 rounded-lg overflow-hidden">
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                </div>
              )}

              {/* Supplier Badge */}
              <div className="mb-2">
                <span className="inline-block px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
                  {product.supplier}
                </span>
              </div>

              {/* Product Name */}
              <h4 className="text-sm font-medium text-gray-900 mb-2 line-clamp-2">
                {product.name}
              </h4>

              {/* Rating */}
              {product.rating && product.rating > 0 && (
                <div className="flex items-center gap-1 mb-2">
                  <div className="flex">
                    {[...Array(5)].map((_, i) => (
                      <svg
                        key={i}
                        className={`w-4 h-4 ${
                          i < Math.floor(product.rating!)
                            ? 'text-yellow-400'
                            : 'text-gray-300'
                        }`}
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                  </div>
                  <span className="text-xs text-gray-600">
                    {product.rating.toFixed(1)}
                  </span>
                </div>
              )}

              {/* Price */}
              <div className="mb-3">
                <span className="text-2xl font-bold text-gray-900">
                  ${product.price.toFixed(2)}
                </span>
                <span className="text-sm text-gray-600 ml-1">
                  {product.currency}
                </span>
              </div>

              {/* Availability */}
              <div className="mb-3">
                <span
                  className={`text-xs font-medium ${
                    product.availability === 'in_stock'
                      ? 'text-green-600'
                      : 'text-red-600'
                  }`}
                >
                  {product.availability === 'in_stock'
                    ? '✓ In Stock'
                    : 'Out of Stock'}
                </span>
              </div>

              {/* Quantity and Add to Cart */}
              <div className="flex items-center gap-2">
                <div className="flex items-center border border-gray-300 rounded">
                  <button
                    onClick={() => handleQuantityChange(productKey, quantity - 1)}
                    className="px-2 py-1 hover:bg-gray-100"
                    disabled={quantity <= 1}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    value={quantity}
                    onChange={(e) =>
                      handleQuantityChange(productKey, parseInt(e.target.value) || 1)
                    }
                    className="w-12 text-center border-x border-gray-300 py-1 focus:outline-none"
                    min="1"
                  />
                  <button
                    onClick={() => handleQuantityChange(productKey, quantity + 1)}
                    className="px-2 py-1 hover:bg-gray-100"
                  >
                    +
                  </button>
                </div>
                <button
                  onClick={() => handleAddToCart(product)}
                  disabled={product.availability !== 'in_stock'}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                >
                  Add to Cart
                </button>
              </div>

              {/* View on Site Link */}
              {product.product_url && (
                <a
                  href={product.product_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block mt-2 text-xs text-primary-600 hover:text-primary-700 text-center"
                >
                  View on {product.supplier}
                </a>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
