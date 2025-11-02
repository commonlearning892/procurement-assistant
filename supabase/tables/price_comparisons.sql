CREATE TABLE price_comparisons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES search_sessions(id) ON DELETE CASCADE,
    product_name TEXT NOT NULL,
    supplier TEXT NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    stock_status TEXT,
    shipping_cost DECIMAL(10,2) DEFAULT 0,
    product_url TEXT,
    thumbnail_url TEXT,
    specifications JSONB DEFAULT '{}',
    extracted_at TIMESTAMPTZ DEFAULT NOW()
);