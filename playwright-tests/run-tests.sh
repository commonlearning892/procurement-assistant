#!/bin/bash

# Comet Procurement E2E Test Runner
# Comprehensive test suite for all 15 Comet Browser requirements

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
TEST_ENV=${TEST_ENV:-staging}
PARALLEL_WORKERS=${PARALLEL_WORKERS:-3}
TIMEOUT=${TIMEOUT:-60000}
BROWSER=${BROWSER:-chromium}

echo -e "${BLUE}🧪 Comet Procurement E2E Test Suite${NC}"
echo -e "${BLUE}======================================${NC}"
echo ""

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Check prerequisites
check_prerequisites() {
    print_info "Checking prerequisites..."
    
    # Check if Node.js is installed
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed"
        exit 1
    fi
    
    # Check if npm is installed
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed"
        exit 1
    fi
    
    # Check if Playwright is installed
    if [ ! -d "node_modules/@playwright/test" ]; then
        print_warning "Playwright not found, installing..."
        npm install
        npx playwright install
    fi
    
    print_status "Prerequisites check complete"
}

# Setup test environment
setup_environment() {
    print_info "Setting up test environment..."
    
    # Create necessary directories
    mkdir -p screenshots
    mkdir -p reports
    mkdir -p test-results
    
    # Set environment variables
    export COMET_API_URL=${COMET_API_URL:-"http://localhost:5173"}
    export TEST_DATABASE_URL=${TEST_DATABASE_URL:-"postgresql://test_user:test_pass@localhost:5432/comet_test"}
    export TEST_SUPPLIER_ACCOUNTS="test_accounts.json"
    
    print_status "Test environment setup complete"
}

# Run specific test suite
run_test_suite() {
    local suite=$1
    local filter=$2
    
    print_info "Running $suite tests..."
    
    local cmd="npx playwright test"
    
    if [ -n "$filter" ]; then
        cmd="$cmd --grep=\"$filter\""
    fi
    
    cmd="$cmd --project=$BROWSER"
    cmd="$cmd --timeout=$TIMEOUT"
    cmd="$cmd --workers=$PARALLEL_WORKERS"
    cmd="$cmd --reporter=html"
    
    eval $cmd
    
    if [ $? -eq 0 ]; then
        print_status "$suite tests passed"
        return 0
    else
        print_error "$suite tests failed"
        return 1
    fi
}

# Generate test report
generate_report() {
    print_info "Generating test report..."
    
    # Generate HTML report
    npx playwright show-report reports/html-report
    
    # Generate JUnit report for CI
    npx playwright test --reporter=junit --output-dir=reports/junit
    
    # Generate JSON report for analysis
    npx playwright test --reporter=json --output-dir=reports/json
    
    print_status "Test report generated"
}

# Clean up after tests
cleanup() {
    print_info "Cleaning up test environment..."
    
    # Kill any remaining browser processes
    pkill -f chromium || true
    pkill -f playwright || true
    
    # Remove temporary files
    find . -name "*.log" -delete 2>/dev/null || true
    
    print_status "Cleanup complete"
}

# Main execution
main() {
    local start_time=$(date +%s)
    
    echo "Starting test execution at $(date)"
    echo ""
    
    # Parse command line arguments
    SUITE_FILTER=""
    RUN_ALL=false
    RUN_SMOKE=false
    RUN_COMPLIANCE=false
    
    while [[ $# -gt 0 ]]; do
        case $1 in
            --all)
                RUN_ALL=true
                shift
                ;;
            --smoke)
                RUN_SMOKE=true
                shift
                ;;
            --compliance)
                RUN_COMPLIANCE=true
                shift
                ;;
            --user-agency)
                SUITE_FILTER="User Agency"
                shift
                ;;
            --policy)
                SUITE_FILTER="Policy"
                shift
                ;;
            --security)
                SUITE_FILTER="Security"
                shift
                ;;
            --performance)
                SUITE_FILTER="Performance"
                shift
                ;;
            --help|-h)
                echo "Usage: $0 [OPTIONS]"
                echo ""
                echo "Options:"
                echo "  --all              Run all test suites"
                echo "  --smoke            Run smoke tests only"
                echo "  --compliance       Run compliance tests only"
                echo "  --user-agency      Run user agency tests"
                echo "  --policy           Run policy engine tests"
                echo "  --security         Run security tests"
                echo "  --performance      Run performance tests"
                echo "  --help, -h         Show this help message"
                echo ""
                echo "Environment variables:"
                echo "  TEST_ENV           Test environment (default: staging)"
                echo "  PARALLEL_WORKERS   Number of parallel workers (default: 3)"
                echo "  TIMEOUT            Test timeout in milliseconds (default: 60000)"
                echo "  BROWSER            Browser to test (default: chromium)"
                exit 0
                ;;
            *)
                print_error "Unknown option: $1"
                exit 1
                ;;
        esac
    done
    
    # Setup
    check_prerequisites
    setup_environment
    
    # Run tests based on options
    if [ "$RUN_SMOKE" = true ]; then
        print_info "Running smoke tests..."
        run_test_suite "Smoke" "quick"
    elif [ "$RUN_COMPLIANCE" = true ]; then
        print_info "Running compliance tests..."
        run_test_suite "Compliance" "User Agency|Policy|Security"
    elif [ "$RUN_ALL" = true ]; then
        print_info "Running all test suites..."
        
        # Run all test suites
        local suites=(
            "User Agency Compliance"
            "Task Execution Flow"
            "Policy Engine"
            "Browser Agent Operations"
            "Audit Trail Compliance"
            "Robust Error Handling"
            "Security and Privacy"
            "Performance Requirements"
            "External System Integration"
            "User Experience"
        )
        
        local failed_suites=()
        
        for suite in "${suites[@]}"; do
            if ! run_test_suite "$suite"; then
                failed_suites+=("$suite")
            fi
        done
        
        if [ ${#failed_suites[@]} -gt 0 ]; then
            print_error "The following test suites failed:"
            printf '   %s\n' "${failed_suites[@]}"
            exit 1
        else
            print_status "All test suites passed!"
        fi
    else
        # Run specific suite or default smoke tests
        if [ -n "$SUITE_FILTER" ]; then
            run_test_suite "$SUITE_FILTER" "$SUITE_FILTER"
        else
            print_info "Running default smoke tests..."
            run_test_suite "Smoke" "smoke"
        fi
    fi
    
    # Generate reports
    generate_report
    
    # Cleanup
    cleanup
    
    # Calculate duration
    local end_time=$(date +%s)
    local duration=$((end_time - start_time))
    
    echo ""
    print_status "Test execution completed in ${duration} seconds"
    echo ""
    echo -e "${BLUE}📊 Reports available at:${NC}"
    echo -e "   ${YELLOW}HTML Report:${NC} reports/html-report/index.html"
    echo -e "   ${YELLOW}JUnit Report:${NC} reports/junit/results.xml"
    echo -e "   ${YELLOW}JSON Report:${NC} reports/json/results.json"
    echo ""
}

# Trap to ensure cleanup on exit
trap cleanup EXIT

# Run main function
main "$@"
