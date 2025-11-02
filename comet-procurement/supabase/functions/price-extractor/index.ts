// Price Extraction and Comparison Service
// Aggregates and compares prices from multiple suppliers

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Max-Age': '86400',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { sessionId, userId } = await req.json();

    if (!sessionId) {
      return new Response(
        JSON.stringify({ error: { code: 'INVALID_REQUEST', message: 'Missing sessionId' } }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // Fetch session details
    const sessionResponse = await fetch(
      `${supabaseUrl}/rest/v1/search_sessions?id=eq.${sessionId}`,
      {
        headers: {
          'apikey': supabaseKey!,
          'Authorization': `Bearer ${supabaseKey}`
        }
      }
    );

    const sessions = await sessionResponse.json();
    if (!sessions || sessions.length === 0) {
      throw new Error('Session not found');
    }

    const session = sessions[0];

    // Mock price extraction results
    // In production, this would process actual scraped data
    const mockPriceData = [
      {
        session_id: sessionId,
        product_name: 'Prime13 14x20 Air Filter',
        supplier: 'HD Supply',
        price: 18.97,
        stock_status: 'In Stock',
        shipping_cost: 0,
        product_url: 'https://hdsupplysolutions.com/product/123',
        thumbnail_url: 'https://placehold.co/200x200/FFA500/white?text=HD+Supply',
        specifications: {
          brand: 'Prime13',
          size: '14x20',
          merv: 11,
          type: 'Air Filter'
        }
      },
      {
        session_id: sessionId,
        product_name: 'Prime13 14x20 Air Filter',
        supplier: 'Grainger',
        price: 21.99,
        stock_status: 'In Stock',
        shipping_cost: 15.00,
        product_url: 'https://grainger.com/product/456',
        thumbnail_url: 'https://placehold.co/200x200/CC0000/white?text=Grainger',
        specifications: {
          brand: 'Prime13',
          size: '14x20',
          merv: 11,
          type: 'Air Filter'
        }
      },
      {
        session_id: sessionId,
        product_name: 'Prime13 14x20 Air Filter',
        supplier: 'Lowes',
        price: 19.48,
        stock_status: 'In Stock',
        shipping_cost: 0,
        product_url: 'https://lowes.com/product/789',
        thumbnail_url: 'https://placehold.co/200x200/0066CC/white?text=Lowes',
        specifications: {
          brand: 'Prime13',
          size: '14x20',
          merv: 11,
          type: 'Air Filter'
        }
      }
    ];

    // Insert price comparisons
    const insertResponse = await fetch(`${supabaseUrl}/rest/v1/price_comparisons`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey!,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(mockPriceData)
    });

    if (!insertResponse.ok) {
      throw new Error('Failed to insert price comparisons');
    }

    const insertedData = await insertResponse.json();

    // Calculate lowest price
    const lowestPrice = Math.min(...mockPriceData.map(p => p.price + p.shipping_cost));
    const lowestSupplier = mockPriceData.find(p => (p.price + p.shipping_cost) === lowestPrice);

    // Update session status
    await fetch(`${supabaseUrl}/rest/v1/search_sessions?id=eq.${sessionId}`, {
      method: 'PATCH',
      headers: {
        'apikey': supabaseKey!,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        status: 'completed',
        completed_at: new Date().toISOString(),
        results: mockPriceData
      })
    });

    return new Response(
      JSON.stringify({
        data: {
          sessionId,
          prices: insertedData,
          lowestPrice: {
            supplier: lowestSupplier?.supplier,
            price: lowestSupplier?.price,
            totalCost: lowestPrice
          },
          comparison: mockPriceData.map(p => ({
            supplier: p.supplier,
            price: p.price,
            shipping: p.shipping_cost,
            total: p.price + p.shipping_cost,
            stockStatus: p.stock_status,
            url: p.product_url
          }))
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: { code: 'EXTRACTION_ERROR', message: error.message } }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
