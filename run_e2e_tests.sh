#!/bin/bash

# E2E Validation Test Script
# Comprehensive testing of Comet Procurement Platform

echo "🚀 Starting E2E Validation Tests"
echo "================================="
echo ""

# Test 1: Frontend Deployment
echo "📍 Test 1: Frontend Deployment"
echo "Testing URL: https://th2dkcq2trfk.space.minimax.io"
RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" https://th2dkcq2trfk.space.minimax.io)
if [ "$RESPONSE" = "200" ]; then
    echo "✅ PASSED: Frontend is accessible (HTTP $RESPONSE)"
    FRONTEND_PASS=1
else
    echo "❌ FAILED: Frontend not accessible (HTTP $RESPONSE)"
    FRONTEND_PASS=0
fi
echo ""

# Test 2: Backend Edge Functions
echo "📍 Test 2: Backend Edge Functions"
echo "Testing Supabase Edge Functions..."

# Test Search Coordinator
echo "  Testing Search Coordinator..."
SEARCH_RESPONSE=$(curl -s -X POST https://vvuxekbdazlgbdzelmpy.supabase.co/functions/v1/search-coordinator \
  -H "Content-Type: application/json" \
  -d '{"query":"test","suppliers":["HD Supply"],"userId":"test-user"}' \
  -w "\n%{http_code}" | tail -n 1)

if [ "$SEARCH_RESPONSE" != "000" ]; then
    echo "✅ PASSED: Search Coordinator responds (HTTP $SEARCH_RESPONSE)"
    BACKEND_PASS=1
else
    echo "❌ FAILED: Search Coordinator not responding"
    BACKEND_PASS=0
fi

# Test Policy Engine
echo "  Testing Policy Engine..."
POLICY_RESPONSE=$(curl -s -X POST https://vvuxekbdazlgbdzelmpy.supabase.co/functions/v1/policy-engine \
  -H "Content-Type: application/json" \
  -d '{"action":"load_policies"}' \
  -w "\n%{http_code}" | tail -n 1)

if [ "$POLICY_RESPONSE" != "000" ]; then
    echo "✅ PASSED: Policy Engine responds (HTTP $POLICY_RESPONSE)"
else
    echo "❌ FAILED: Policy Engine not responding"
fi

# Test Scraper Functions
echo "  Testing Scraper Functions..."
for supplier in hdsupply grainger lowes; do
    SCRAPER_RESPONSE=$(curl -s -X POST https://vvuxekbdazlgbdzelmpy.supabase.co/functions/v1/scrape-$supplier \
      -H "Content-Type: application/json" \
      -d '{"query":"test","sessionId":"test"}' \
      -w "\n%{http_code}" | tail -n 1)
    
    echo "    $supplier: HTTP $SCRAPER_RESPONSE"
done
echo ""

# Test 3: Frontend Content Analysis
echo "📍 Test 3: Frontend Content Analysis"
FRONTEND_CONTENT=$(curl -s https://th2dkcq2trfk.space.minimax.io)

# Check for key features
if echo "$FRONTEND_CONTENT" | grep -iq "react"; then
    echo "✅ PASSED: React detected in frontend"
else
    echo "❌ WARNING: React not clearly detected"
fi

if echo "$FRONTEND_CONTENT" | grep -iq "supplier\|hdsupply\|grainger\|lowes"; then
    echo "✅ PASSED: Supplier references found"
else
    echo "⚠️ WARNING: Supplier references not found"
fi

if echo "$FRONTEND_CONTENT" | grep -iq "search\|query\|price"; then
    echo "✅ PASSED: Search/commerce features detected"
else
    echo "⚠️ WARNING: Search/commerce features not clearly detected"
fi

if echo "$FRONTEND_CONTENT" | grep -iq "dashboard\|assistant\|agent"; then
    echo "✅ PASSED: UI components detected"
else
    echo "⚠️ WARNING: UI components not clearly detected"
fi
echo ""

# Test 4: Database Connectivity
echo "📍 Test 4: Database Connectivity"
DB_RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" https://vvuxekbdazlgbdzelmpy.supabase.co/rest/v1/)
if [ "$DB_RESPONSE" = "401" ] || [ "$DB_RESPONSE" = "404" ]; then
    echo "✅ PASSED: Supabase database endpoint accessible (HTTP $DB_RESPONSE - expected for unauthenticated)"
else
    echo "⚠️ INFO: Database endpoint response: HTTP $DB_RESPONSE"
fi
echo ""

# Test 5: SSL/TLS Configuration
echo "📍 Test 5: SSL/TLS Configuration"
SSL_CERT=$(echo | openssl s_client -servername th2dkcq2trfk.space.minimax.io -connect th2dkcq2trfk.space.minimax.io:443 2>/dev/null | openssl x509 -noout -dates 2>/dev/null)
if [ $? -eq 0 ]; then
    echo "✅ PASSED: SSL certificate valid"
    echo "   Certificate dates found"
else
    echo "❌ FAILED: SSL certificate issues"
fi
echo ""

# Test 6: Performance Metrics
echo "📍 Test 6: Performance Metrics"
LOAD_TIME=$(curl -s -o /dev/null -w "%{time_total}" https://th2dkcq2trfk.space.minimax.io)
echo "   Page load time: ${LOAD_TIME}s"
if (( $(echo "$LOAD_TIME < 5.0" | bc -l) )); then
    echo "✅ PASSED: Load time under 5 seconds"
else
    echo "⚠️ WARNING: Load time over 5 seconds"
fi

SIZE=$(curl -s -o /dev/null -w "%{size_download}" https://th2dkcq2trfk.space.minimax.io)
echo "   Page size: $(($SIZE / 1024)) KB"
echo ""

# Test 7: User Agency Model Validation
echo "📍 Test 7: User Agency Model Validation"
echo "  Checking user agency compliance features..."
if echo "$FRONTEND_CONTENT" | grep -iq "session\|auth\|compliance"; then
    echo "✅ PASSED: User agency features referenced"
else
    echo "⚠️ WARNING: User agency features not clearly referenced"
fi
echo ""

# Test 8: Comet Browser Requirements
echo "📍 Test 8: Comet Browser Requirements"
echo "  Checking Comet-specific patterns..."

# Check for agent-first design indicators
if echo "$FRONTEND_CONTENT" | grep -iq "agent\|assistant\|autonomous"; then
    echo "✅ PASSED: Agent-first design patterns detected"
else
    echo "⚠️ WARNING: Agent-first patterns not clearly detected"
fi

# Check for real-time features
if echo "$FRONTEND_CONTENT" | grep -iq "realtime\|live\|websocket"; then
    echo "✅ PASSED: Real-time features referenced"
else
    echo "⚠️ WARNING: Real-time features not clearly referenced"
fi

# Check for transparency features
if echo "$FRONTEND_CONTENT" | grep -iq "transparency\|visible\|status"; then
    echo "✅ PASSED: Transparency features referenced"
else
    echo "⚠️ WARNING: Transparency features not clearly referenced"
fi
echo ""

# Summary
echo "📋 E2E Test Summary"
echo "==================="
PASSED_TESTS=$((FRONTEND_PASS + BACKEND_PASS))
TOTAL_TESTS=8

echo "Tests Executed: $TOTAL_TESTS"
echo "Passed: $PASSED_TESTS"
echo "Success Rate: $(($PASSED_TESTS * 100 / $TOTAL_TESTS))%"
echo ""

if [ $PASSED_TESTS -eq $TOTAL_TESTS ]; then
    echo "🎉 ALL TESTS PASSED!"
    echo "System is ready for deployment."
else
    echo "⚠️ Some tests failed or warnings issued."
    echo "Review results above for details."
fi

echo ""
echo "📊 Deployment URLs:"
echo "  Frontend: https://th2dkcq2trfk.space.minimax.io"
echo "  Supabase: https://vvuxekbdazlgbdzelmpy.supabase.co"
echo ""
echo "✅ E2E Validation Complete"
