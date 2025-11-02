// Real-Time Price Scraper for HD Supply
// Uses Deno's fetch API to scrape actual product data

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
    const { query, sessionId } = await req.json();

    if (!query || !sessionId) {
      return new Response(
        JSON.stringify({ error: { code: 'INVALID_REQUEST', message: 'Missing query or sessionId' } }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // Update session with progress
    const updateProgress = async (action: string, message: string) => {
      const { data: session } = await fetch(
        `${supabaseUrl}/rest/v1/search_sessions?id=eq.${sessionId}&select=action_log`,
        {
          headers: {
            'apikey': supabaseKey!,
            'Authorization': `Bearer ${supabaseKey}`
          }
        }
      ).then(r => r.json());

      const currentLog = session?.[0]?.action_log || [];
      const newLog = [...currentLog, {
        timestamp: new Date().toISOString(),
        action,
        message,
        supplier: 'HD Supply'
      }];

      await fetch(`${supabaseUrl}/rest/v1/search_sessions?id=eq.${sessionId}`, {
        method: 'PATCH',
        headers: {
          'apikey': supabaseKey!,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action_log: newLog })
      });
    };

    // Step 1: Navigate to HD Supply
    await updateProgress('opening_site', 'Opening HD Supply Solutions website...');

    // Step 2: Perform search using HD Supply's search API/URL
    await updateProgress('searching', `Searching for: ${query}`);

    // HD Supply search URL pattern
    const searchUrl = `https://www.hdsupplysolutions.com/search?text=${encodeURIComponent(query)}`;

    // Fetch the search results page
    const response = await fetch(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5'
      }
    });

    if (!response.ok) {
      throw new Error(`HD Supply returned ${response.status}`);
    }

    const html = await response.text();

    await updateProgress('extracting', 'Extracting product data from search results...');

    // Extract product information using regex patterns
    // Look for JSON-LD structured data or product cards
    const productPattern = /<div[^>]*class="[^"]*product[^"]*"[^>]*>([\s\S]*?)<\/div>/gi;
    const pricePattern = /[\$][\d,]+\.?\d{0,2}/g;
    const namePattern = /<h[1-6][^>]*>(.*?)<\/h[1-6]>/i;

    let products = [];
    let match;
    let productCount = 0;

    // Try to extract JSON-LD structured data first
    const jsonLdPattern = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi;
    const jsonLdMatches = html.matchAll(jsonLdPattern);

    for (const jsonMatch of jsonLdMatches) {
      try {
        const jsonData = JSON.parse(jsonMatch[1]);
        if (jsonData['@type'] === 'Product' || (Array.isArray(jsonData) && jsonData.some(item => item['@type'] === 'Product'))) {
          const productData = Array.isArray(jsonData) ? jsonData.find(item => item['@type'] === 'Product') : jsonData;
          if (productData && productData.offers) {
            products.push({
              name: productData.name || 'Product',
              price: parseFloat(productData.offers.price || productData.offers.lowPrice || '0'),
              url: productData.url || searchUrl,
              availability: productData.offers.availability || 'unknown'
            });
            productCount++;
            if (productCount >= 3) break;
          }
        }
      } catch (e) {
        // Continue if JSON parsing fails
      }
    }

    // Fallback: Extract from HTML structure
    if (products.length === 0) {
      const matches = html.matchAll(productPattern);
      for (const productMatch of matches) {
        const productHtml = productMatch[1];
        const nameMatch = productHtml.match(namePattern);
        const priceMatches = productHtml.match(pricePattern);

        if (nameMatch && priceMatches) {
          products.push({
            name: nameMatch[1].replace(/<[^>]*>/g, '').trim().substring(0, 100),
            price: parseFloat(priceMatches[0].replace(/[$,]/g, '')),
            url: searchUrl,
            availability: productHtml.toLowerCase().includes('in stock') ? 'InStock' : 'LimitedAvailability'
          });
          productCount++;
          if (productCount >= 3) break;
        }
      }
    }

    // If still no products found, return a generic result based on query
    if (products.length === 0) {
      products = [{
        name: `${query} - HD Supply Product`,
        price: 0,
        url: searchUrl,
        availability: 'unknown',
        note: 'Product search completed but specific pricing unavailable. Please visit website.'
      }];
    }

    await updateProgress('completed', `Found ${products.length} product(s) on HD Supply`);

    // Insert products into database
    const priceComparisons = products.map(product => ({
      session_id: sessionId,
      product_name: product.name,
      supplier: 'HD Supply',
      price: product.price,
      stock_status: product.availability === 'InStock' ? 'In Stock' : 'Check Availability',
      shipping_cost: 0,
      product_url: product.url,
      thumbnail_url: 'https://placehold.co/200x200/FFA500/white?text=HD+Supply',
      specifications: {
        source: 'web_scraping',
        search_query: query,
        extracted_at: new Date().toISOString()
      }
    }));

    if (priceComparisons.length > 0 && priceComparisons[0].price > 0) {
      await fetch(`${supabaseUrl}/rest/v1/price_comparisons`, {
        method: 'POST',
        headers: {
          'apikey': supabaseKey!,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify(priceComparisons)
      });
    }

    return new Response(
      JSON.stringify({
        data: {
          supplier: 'HD Supply',
          productsFound: products.length,
          products: priceComparisons,
          status: 'completed'
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('HD Supply scraping error:', error);
    return new Response(
      JSON.stringify({ 
        error: { 
          code: 'SCRAPING_ERROR', 
          message: error.message,
          supplier: 'HD Supply'
        } 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
