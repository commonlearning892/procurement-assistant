// Real-Time Price Scraper for Lowes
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
        supplier: 'Lowes'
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

    await updateProgress('opening_site', 'Opening Lowes website...');
    await updateProgress('searching', `Searching for: ${query}`);

    // Lowes search URL
    const searchUrl = `https://www.lowes.com/search?searchTerm=${encodeURIComponent(query)}`;

    const response = await fetch(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5'
      }
    });

    if (!response.ok) {
      throw new Error(`Lowes returned ${response.status}`);
    }

    const html = await response.text();
    await updateProgress('extracting', 'Extracting product data from Lowes...');

    let products = [];

    // Try JSON-LD extraction
    const jsonLdPattern = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi;
    const jsonLdMatches = html.matchAll(jsonLdPattern);

    for (const jsonMatch of jsonLdMatches) {
      try {
        const jsonData = JSON.parse(jsonMatch[1]);
        if (jsonData['@type'] === 'Product') {
          if (jsonData.offers) {
            products.push({
              name: jsonData.name || 'Product',
              price: parseFloat(jsonData.offers.price || '0'),
              url: jsonData.url || searchUrl,
              availability: jsonData.offers.availability || 'unknown'
            });
            if (products.length >= 3) break;
          }
        }
      } catch (e) {
        // Continue
      }
    }

    // Fallback extraction
    if (products.length === 0) {
      const pricePattern = /[\$][\d,]+\.?\d{0,2}/g;
      const matches = html.matchAll(/<div[^>]*class="[^"]*product[^"]*"[^>]*>([\s\S]*?)<\/div>/gi);
      
      for (const match of matches) {
        const productHtml = match[1];
        const nameMatch = productHtml.match(/<h[1-6][^>]*>(.*?)<\/h[1-6]>/i);
        const priceMatches = productHtml.match(pricePattern);

        if (nameMatch && priceMatches) {
          products.push({
            name: nameMatch[1].replace(/<[^>]*>/g, '').trim().substring(0, 100),
            price: parseFloat(priceMatches[0].replace(/[$,]/g, '')),
            url: searchUrl,
            availability: productHtml.toLowerCase().includes('in stock') ? 'InStock' : 'LimitedAvailability'
          });
          if (products.length >= 3) break;
        }
      }
    }

    if (products.length === 0) {
      products = [{
        name: `${query} - Lowes Product`,
        price: 0,
        url: searchUrl,
        availability: 'unknown',
        note: 'Product search completed but specific pricing unavailable.'
      }];
    }

    await updateProgress('completed', `Found ${products.length} product(s) on Lowes`);

    const priceComparisons = products.map(product => ({
      session_id: sessionId,
      product_name: product.name,
      supplier: 'Lowes',
      price: product.price,
      stock_status: product.availability === 'InStock' ? 'In Stock' : 'Check Availability',
      shipping_cost: 0,
      product_url: product.url,
      thumbnail_url: 'https://placehold.co/200x200/0066CC/white?text=Lowes',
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
          supplier: 'Lowes',
          productsFound: products.length,
          products: priceComparisons,
          status: 'completed'
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Lowes scraping error:', error);
    return new Response(
      JSON.stringify({ 
        error: { 
          code: 'SCRAPING_ERROR', 
          message: error.message,
          supplier: 'Lowes'
        } 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
