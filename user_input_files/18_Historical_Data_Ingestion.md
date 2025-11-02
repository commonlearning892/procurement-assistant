Here is the complete, production-ready implementation guide for the historical data ingestion system, built to address the "Cold Start" AI problem and integrate seamlessly with your project's architecture.

This file provides multiple ingestion methods (as you requested) and details the "Comet-inspired" UX/UI for a seamless onboarding experience.

18_Historical_Data_Ingestion.md
1. Overview
This document defines the strategy for solving the "Cold Start" AI Problem. To deliver on the promise of proactive intelligence and predictive analytics from Day 1, the platform must be bootstrapped with the user's existing procurement history.

This system is designed as a one-time onboarding step that is conversational, secure, and user-controlled. It provides multiple paths for data ingestion, prioritizing user-provided files (Excel/CSV) as the most robust and universal method.

2. Ingestion Philosophy & Principles
User-Driven: The user is always in control and must explicitly grant permission for any data ingestion.

Privacy-First, Local-First: Raw user files (Excel/CSV) are parsed locally in the user's browser. The backend never receives the raw file, only the standardized, mapped JSON data. This maintains our Zero-Trust and privacy-by-design principles.

Immediate Value: The goal is to provide tangible AI-powered insights (e.g., "I see you reorder MERV 8 filters every 30 days") within minutes of onboarding.

Flexible & Forgiving: The system is designed to handle messy, real-world data from various sources (accounting software, supplier exports, etc.) through an intelligent mapping interface.

3. Onboarding UX/UI (Comet-Inspired)
The onboarding flow is not a boring form. It's an intelligent, full-screen conversational experience that guides the user to powering up their AI.

Screen 1: The Welcome & Value Proposition
┌─────────────────────────────────────────────────────────────────────┐
│ PropertyPro                                                         │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│   Welcome to PropertyPro, [User's Name].                            │
│                                                                     │
│   **Let's power up your AI assistant.** │
│                                                                     │
│   To predict reorder needs, find savings, and unlock proactive      │
│   insights, I can securely import your past procurement history.    │
│                                                                     │
│   This is a one-time setup that takes about 5 minutes.              │
│                                                                     │
│                                                                     │
│   [ Continue ]                                                      │
│                                                                     │
│   [Skip for now, I'll do this later]                                │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
Screen 2: The Ingestion Method Choice
┌─────────────────────────────────────────────────────────────────────┐
│ PropertyPro                                                         │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│   **How would you like to import your history?** │
│   Choose the easiest option for you.                                │
│                                                                     │
│                                                                     │
│   [ 1 ]   **Upload a file (Recommended)** │
│         Export a CSV or Excel file from QuickBooks, Yardi,          │
│         or your supplier's "Order History" page.                    │
│         (This is the fastest and most common method)                │
│                                                                     │
│   [ 2 ]   **Automated Supplier Scan** │
│         I'll use the Client Agent to securely scan the              │
│         order history for suppliers you're already                  │
│         logged into (e.g., Lowe's Pro, Grainger).                   │
│                                                                     │
│   [ 3 ]   **Quick Add Manually** │
│         Just tell me a few of your most common re-orders.           │
│         (You can always do this later)                              │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
Screen 3: File Upload & Local Parsing (If User Selects [1])
┌─────────────────────────────────────────────────────────────────────┐
│ PropertyPro                                                         │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│   **Upload your order history file.** │
│   (CSV, Excel, or .numbers files are supported)                     │
│                                                                     │
│                                                                     │
│   ┌───────────────────────────────────────────────────────────────┐ │
│   │                                                               │ │
│   │   [ 📂 Drag and drop your file here ]                         │ │
│   │                                                               │ │
│   │   ... or <u>click to browse</u>                                │ │
│   │                                                               │ │
│   └───────────────────────────────────────────────────────────────┘ │
│                                                                     │
│   ---  [Parsing file locally...] ---------------------------------  │
│                                                                     │
│   ✅ **Local Parsing Complete.** │
│      Your file was processed *on your computer* and was not         │
│      uploaded. We found 1,842 rows.                                 │
│                                                                     │
│   Now, let's quickly map the columns.                               │
│                                                                     │
│   [ Next: Map Columns ]                                             │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
Screen 4: The Intelligent Column Mapper (The "Battle-Tested" Step)
This is the most critical UI. It must be simple.

┌─────────────────────────────────────────────────────────────────────┐
│ PropertyPro                                                         │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│   **Confirm your data fields.** │
│   I've made some guesses based on your file. Please confirm         │
│   they are correct.                                                 │
│                                                                     │
│   **Our Field** **Your File's Column** │
│   ----------------------------------------------------------------- │
│   **Item Name*** [ Product Description (Auto-detected) ▼ ]  │
│                                                                     │
│   **Order Date*** [ Date (Auto-detected)              ▼ ]  │
│                                                                     │
│   **Quantity*** [ Qty (Auto-detected)               ▼ ]  │
│                                                                     │
│   **Unit Price*** [ Price (Auto-detected)             ▼ ]  │
│                                                                     │
│   **Supplier Name** [ Vendor (Auto-detected)            ▼ ]  │
│                                                                     │
│   **SKU / Part #** [ Item # (Auto-detected)            ▼ ]  │
│                                                                     │
│   **Category** [ (Choose a column...)              ▼ ]  │
│                                                                     │
│                                                                     │
│   [ <u>I don't have some of this data</u> (Toggle for optional) ]       │
│                                                                     │
│   [ Next: Validate Data ]                                           │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
Screen 5: Validation & Final Confirmation
┌─────────────────────────────────────────────────────────────────────┐
│ PropertyPro                                                         │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│   **Does this look right?** │
│   Here's a sample of what I've processed.                           │
│                                                                     │
│   **Item Name** **Date** **Qty** **Price** │
│   ----------------------------------------------------------------- │
│   MERV 8 Filter 20x20x1         10/15/2025      50     $4.88        │
│   Behr Premium Plus Paint (1g)  10/12/2025      10     $32.50       │
│   Kwikset SmartKey Lockset      10/11/2025      5      $45.99       │
│   ... and 1,839 more records ...                                    │
│                                                                     │
│   ✅ **Ready to Ingest!** │
│      I will now securely send this standardized data to train       │
│      your AI.                                                       │
│                                                                     │
│   [ Finish & Import Data ]                                          │
│                                                                     │
│   [ <u>Go Back, something is wrong</u> ]                                │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
4. Technical Implementation
Frontend (React/Next.js)
This is where the privacy-critical work happens.

Libraries:

papaparse: For in-browser CSV parsing.

xlsx (SheetJS): For in-browser Excel (.xls, .xlsx) parsing.

Component: OnboardingDataIngestor.tsx

Manages the stepped flow (Screens 1-5).

Uses a FileReader to read the file blob from the dropzone.

Parses the file locally using papaparse or xlsx.

Stores the parsed JSON ({data, headers}) in React state.

Component: ColumnMapping.tsx

Receives the headers (e.g., ["Product Description", "Date", "Qty"]) as a prop.

Renders the UI from Screen 4.

Contains a "guessing" function:

JavaScript

const guessMapping = (header) => {
  const h = header.toLowerCase();
  if (h.includes('item') || h.includes('product') || h.includes('desc')) return 'itemName';
  if (h.includes('date') || h.includes('purchased')) return 'orderDate';
  if (h.includes('qty') || h.includes('quantity')) return 'quantity';
  // ... etc.
};
On "Next", it transforms the full dataset into our standard format:

JavaScript

const mappedData = rawData.map(row => ({
  itemName: row[mapping.itemName],
  orderDate: row[mapping.orderDate],
  // ... etc.
}));
Component: ValidationPreview.tsx

Receives the mappedData as a prop.

Renders the first 5-10 rows (Screen 5).

On "Finish & Import", it makes the API call to the backend.

Client Agent (Electron) - Alternative Flow
This implements the "Automated Supplier Scan" (Option 2).

Service: HistoricalDataIngestionService.js

This component in the Electron agent is triggered by a WebSocket command from the backend (if the user selects Option 2).

It re-uses the PlaywrightManager to open a visible browser page.

It navigates to the supplierConfig.orderHistoryUrl for a logged-in supplier.

It then scrapes the order history, paginating backwards (e.g., for 12 months).

Local Processing: It performs the same summarization as the file-based method to create a standardized JSON.

Data Send: It sends this standardized JSON to the same backend endpoint. This keeps a single, consistent data format for the AI.

Backend (FastAPI)
The backend only has one job: receive the already-processed data and queue it for AI analysis.

Database Models:

SQL

-- Tracks the job status
CREATE TABLE ingestion_jobs (
    job_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(tenant_id),
    user_id UUID NOT NULL REFERENCES users(user_id),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, PROCESSING, COMPLETED, FAILED
    source_type VARCHAR(20) NOT NULL, -- 'FILE_UPLOAD', 'AGENT_SCAN'
    item_count INT DEFAULT 0,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- Stores the AI-ready patterns (the *result* of the ingestion)
CREATE TABLE procurement_patterns (
    pattern_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(tenant_id),
    item_name VARCHAR(255) NOT NULL,
    item_sku VARCHAR(100),
    supplier_domain VARCHAR(100),
    avg_reorder_frequency_days INT, -- e.g., 30
    avg_quantity_per_order FLOAT,
    last_order_date DATE,
    last_calculated TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(tenant_id, item_name, item_sku, supplier_domain)
);
API Endpoint:

Python

# app/api/v1/ingestion.py
from fastapi import APIRouter, Depends, Body, HTTPException, BackgroundTasks
from app.core.security import get_current_user
from app.services.ai import PredictiveAnalyticsEngine
from app.services.ingestion import IngestionService

router = APIRouter()
ingestion_service = IngestionService()
analytics_engine = PredictiveAnalyticsEngine()

@router.post("/ingestion/process-data")
async def process_ingested_data(
    background_tasks: BackgroundTasks,
    data: dict = Body(...), # { source: 'FILE_UPLOAD', items: [...] }
    current_user: User = Depends(get_current_user)
):
    """
    Receives standardized, mapped JSON data (from browser or agent)
    to bootstrap the AI.
    """
    items = data.get("items")
    source_type = data.get("source", "UNKNOWN")

    if not items or not isinstance(items, list):
        raise HTTPException(status_code=400, detail="Invalid data format")

    # 1. Create a job record
    job = await ingestion_service.create_job(
        tenant_id=current_user.tenant_id,
        user_id=current_user.id,
        source_type=source_type,
        item_count=len(items)
    )

    # 2. Add AI processing to a background task
    #    This makes the API return instantly (Comet-level speed)
    background_tasks.add_task(
        analytics_engine.bootstrap_user_patterns,
        job_id=job.job_id,
        tenant_id=current_user.tenant_id,
        historical_data=items
    )

    return {
        "status": "processing",
        "job_id": job.job_id,
        "message": f"Successfully queued {len(items)} records for AI analysis."
    }
AI Service: PredictiveAnalyticsEngine.bootstrap_user_patterns

This background task (in Celery, RQ, or FastAPI's BackgroundTasks) iterates through the historical_data.

It calculates the avg_reorder_frequency_days, avg_quantity_per_order, etc.

It populates the procurement_patterns table.

The platform's AI immediately starts using this table for its recommendations.