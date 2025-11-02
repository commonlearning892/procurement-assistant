#!/usr/bin/env python3
"""
Comprehensive Playwright End-to-End Testing for ProcureBot
Tests all major features and workflows
"""

import time
from datetime import datetime
from pathlib import Path
import json

from playwright.sync_api import sync_playwright, Page, Browser, BrowserContext
import sys

class ProcureBotE2ETester:
    def __init__(self):
        self.base_url = "https://f6ovxt2jh5o0.space.minimax.io"
        self.test_results = []
        self.screenshots_dir = Path("test_screenshots")
        self.screenshots_dir.mkdir(exist_ok=True)
        self.browser = None
        self.context = None
        self.page = None
        
    def setup_browser(self):
        """Initialize browser with proper setup"""
        self.playwright = sync_playwright().start()
        self.browser = self.playwright.chromium.launch(
            headless=True,
            args=['--no-sandbox', '--disable-setuid-sandbox']
        )
        self.context = self.browser.new_context(
            viewport={'width': 1280, 'height': 720},
            user_agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        )
        self.page = self.context.new_page()
        
    def teardown_browser(self):
        """Clean up browser resources"""
        if self.context:
            self.context.close()
        if self.browser:
            self.browser.close()
        if hasattr(self, 'playwright'):
            self.playwright.stop()
        
    def take_screenshot(self, page: Page, name: str):
        """Take a screenshot for debugging"""
        screenshot_path = self.screenshots_dir / f"{name}_{int(time.time())}.png"
        page.screenshot(path=str(screenshot_path))
        return str(screenshot_path)
        
    def log_test(self, test_name: str, status: str, details: str = "", screenshot: str = None):
        """Log test result"""
        result = {
            'timestamp': datetime.now().isoformat(),
            'test_name': test_name,
            'status': status,  # PASS, FAIL, SKIP
            'details': details,
            'screenshot': screenshot
        }
        self.test_results.append(result)
        status_icon = "✅" if status == "PASS" else "❌" if status == "FAIL" else "⏭️"
        print(f"{status_icon} {test_name}: {status}")
        if details:
            print(f"   Details: {details}")
            
    def test_page_load(self) -> bool:
        """Test 1: Basic page loading and initial state"""
        try:
            self.page.goto(self.base_url, wait_until='networkidle')
            self.page.wait_for_timeout(2000)  # Wait for any JS to load
            
            # Check for main elements
            self.page.wait_for_selector('form', timeout=10000)
            self.page.wait_for_selector('input[type="email"]', timeout=5000)
            self.page.wait_for_selector('input[type="password"]', timeout=5000)
            
            # Verify form elements exist
            email_input = self.page.query_selector('input[type="email"]')
            password_input = self.page.query_selector('input[type="password"]')
            company_input = self.page.query_selector('input[placeholder*="company" i], input[placeholder*="code" i]')
            submit_button = self.page.query_selector('button[type="submit"]')
            
            if email_input and password_input and submit_button:
                self.log_test("Page Load", "PASS", "All required form elements loaded")
                return True
            else:
                self.log_test("Page Load", "FAIL", "Missing required form elements")
                return False
                
        except Exception as e:
            self.log_test("Page Load", "FAIL", f"Error: {str(e)}")
            return False
            
    def test_authentication(self) -> bool:
        """Test 2: User authentication flow"""
        try:
            # Fill in login form
            self.page.fill('input[type="email"]', 'test@example.com')
            self.page.wait_for_timeout(500)
            
            self.page.fill('input[type="password"]', 'demo123')
            self.page.wait_for_timeout(500)
            
            # Find and fill company code field
            company_input = self.page.query_selector('input[placeholder*="company" i], input[placeholder*="code" i]')
            if company_input:
                company_input.fill('acme')
                self.page.wait_for_timeout(500)
            
            # Submit form
            self.page.click('button[type="submit"]')
            self.page.wait_for_timeout(3000)  # Wait for authentication
            
            # Check for success indicators
            # Look for chat interface elements or success messages
            chat_elements = self.page.query_selector('.chat-container, .chat-messages, [class*="chat"]')
            welcome_elements = self.page.query_selector('h1, h2, .welcome, [class*="welcome"]')
            
            if chat_elements or welcome_elements:
                screenshot = self.take_screenshot(self.page, "auth_success")
                self.log_test("Authentication", "PASS", "Login successful", screenshot)
                return True
            else:
                # Check for any error messages
                error_elements = self.page.query_selector('.error, .alert, [class*="error"]')
                if error_elements:
                    error_text = error_elements.inner_text()
                    self.log_test("Authentication", "FAIL", f"Authentication failed: {error_text}")
                else:
                    self.log_test("Authentication", "FAIL", "No success indicators found after login")
                return False
                
        except Exception as e:
            self.log_test("Authentication", "FAIL", f"Error during authentication: {str(e)}")
            return False
            
    def test_websocket_connection(self) -> bool:
        """Test 3: WebSocket connection and status"""
        try:
            # Check for WebSocket status indicators
            ws_status = self.page.query_selector('.ws-status, [class*="ws"], [class*="socket"]')
            
            if ws_status:
                # Wait a bit for connection to establish
                self.page.wait_for_timeout(3000)
                status_text = ws_status.inner_text()
                
                # Check for connection status
                if any(keyword in status_text.lower() for keyword in ['connected', 'online', 'ready']):
                    self.log_test("WebSocket Connection", "PASS", f"Status: {status_text}")
                    return True
                elif any(keyword in status_text.lower() for keyword in ['disconnected', 'offline', 'error']):
                    self.log_test("WebSocket Connection", "FAIL", f"Connection failed: {status_text}")
                    return False
                else:
                    self.log_test("WebSocket Connection", "SKIP", f"Status unclear: {status_text}")
                    return False
            else:
                # Check browser console for WebSocket activity
                logs = []
                def handle_console(msg):
                    logs.append(msg.text)
                
                self.page.on('console', handle_console)
                self.page.wait_for_timeout(2000)
                
                ws_logs = [log for log in logs if 'websocket' in log.lower() or 'socket' in log.lower()]
                if ws_logs:
                    self.log_test("WebSocket Connection", "PASS", f"WebSocket activity detected")
                    return True
                else:
                    self.log_test("WebSocket Connection", "SKIP", "No WebSocket status indicators found")
                    return False
                    
        except Exception as e:
            self.log_test("WebSocket Connection", "FAIL", f"Error checking WebSocket: {str(e)}")
            return False
            
    def test_chat_interface(self) -> bool:
        """Test 4: Chat interface and messaging"""
        try:
            # Look for chat input
            chat_input = self.page.query_selector('input[placeholder*="message" i], textarea[placeholder*="message" i], input[placeholder*="type" i]')
            
            if not chat_input:
                self.log_test("Chat Interface", "FAIL", "No chat input found")
                return False
                
            # Send a test message
            chat_input.fill("I need 5 commercial toilets for Building A")
            self.page.wait_for_timeout(500)
            
            # Find and click send button
            send_button = self.page.query_selector('button[class*="send"], button:has-text("Send"), [class*="submit"]')
            if send_button:
                send_button.click()
            else:
                chat_input.press('Enter')
                
            self.page.wait_for_timeout(5000)  # Wait for response
            
            # Check for chat messages
            messages = self.page.query_selector('.message, .chat-message, [class*="message"]')
            
            if messages:
                # Check if response was received
                self.page.wait_for_timeout(3000)
                all_messages = self.page.query_selector_all('.message, .chat-message, [class*="message"]')
                
                if len(all_messages) >= 2:  # User message + AI response
                    screenshot = self.take_screenshot(self.page, "chat_interaction")
                    self.log_test("Chat Interface", "PASS", f"Chat working - {len(all_messages)} messages", screenshot)
                    return True
                else:
                    self.log_test("Chat Interface", "FAIL", "Insufficient messages exchanged")
                    return False
            else:
                self.log_test("Chat Interface", "FAIL", "No chat messages displayed")
                return False
                
        except Exception as e:
            self.log_test("Chat Interface", "FAIL", f"Error in chat test: {str(e)}")
            return False
            
    def test_ui_responsiveness(self) -> bool:
        """Test 5: UI responsiveness and layout"""
        try:
            # Test different viewport sizes
            viewports = [
                {'width': 375, 'height': 667},  # Mobile
                {'width': 768, 'height': 1024}, # Tablet
                {'width': 1280, 'height': 720}  # Desktop
            ]
            
            responsive_results = []
            
            for viewport in viewports:
                self.page.set_viewport_size(viewport)
                self.page.wait_for_timeout(1000)
                
                # Check if layout adapts
                body_width = self.page.evaluate('document.body.scrollWidth')
                content_visible = self.page.evaluate('document.querySelector("form") !== null')
                
                responsive_results.append({
                    'viewport': f"{viewport['width']}x{viewport['height']}",
                    'body_width': body_width,
                    'content_visible': content_visible
                })
                
            # Reset to default viewport
            self.page.set_viewport_size({'width': 1280, 'height': 720})
            
            # Check if all viewports handled properly
            all_responsive = all(result['content_visible'] for result in responsive_results)
            
            if all_responsive:
                self.log_test("UI Responsiveness", "PASS", f"Responsive across {len(responsive_results)} viewports")
                return True
            else:
                self.log_test("UI Responsiveness", "FAIL", "Some viewports failed")
                return False
                
        except Exception as e:
            self.log_test("UI Responsiveness", "FAIL", f"Error testing responsiveness: {str(e)}")
            return False
            
    def test_error_handling(self) -> bool:
        """Test 6: Error handling and edge cases"""
        try:
            # Test invalid login
            self.page.goto(self.base_url)
            self.page.wait_for_timeout(2000)
            
            # Clear any existing input
            self.page.fill('input[type="email"]', 'invalid@email')
            self.page.fill('input[type="password"]', 'wrongpassword')
            
            company_input = self.page.query_selector('input[placeholder*="company" i], input[placeholder*="code" i]')
            if company_input:
                company_input.fill('invalidcompany')
                
            self.page.click('button[type="submit"]')
            self.page.wait_for_timeout(3000)
            
            # Check for error handling (should show error or redirect)
            current_url = self.page.url
            error_elements = self.page.query_selector('.error, .alert, [class*="error"]')
            
            # Either should show error OR redirect to different page
            if error_elements or current_url != self.base_url:
                self.log_test("Error Handling", "PASS", "Error handling working properly")
                return True
            else:
                self.log_test("Error Handling", "FAIL", "No error handling detected")
                return False
                
        except Exception as e:
            self.log_test("Error Handling", "FAIL", f"Error in error handling test: {str(e)}")
            return False
            
    def test_session_management(self) -> bool:
        """Test 7: Session management and persistence"""
        try:
            # First, login successfully
            self.page.goto(self.base_url)
            self.page.wait_for_timeout(1000)
            
            self.page.fill('input[type="email"]', 'test@example.com')
            self.page.fill('input[type="password"]', 'demo123')
            
            company_input = self.page.query_selector('input[placeholder*="company" i], input[placeholder*="code" i]')
            if company_input:
                company_input.fill('acme')
                
            self.page.click('button[type="submit"]')
            self.page.wait_for_timeout(3000)
            
            # Check if session is stored
            session_data = self.page.evaluate('''
                () => {
                    const keys = Object.keys(localStorage);
                    return keys.filter(key => key.includes('session') || key.includes('auth') || key.includes('user'));
                }
            ''')
            
            # Check if cookies are set
            cookies = self.context.cookies()
            auth_cookies = [cookie for cookie in cookies if 'session' in cookie['name'].lower() or 'auth' in cookie['name'].lower()]
            
            if session_data or auth_cookies:
                self.log_test("Session Management", "PASS", "Session data stored properly")
                return True
            else:
                self.log_test("Session Management", "SKIP", "No session data detected")
                return False
                
        except Exception as e:
            self.log_test("Session Management", "FAIL", f"Error testing session: {str(e)}")
            return False
            
    def run_all_tests(self):
        """Run all E2E tests"""
        print("🚀 Starting ProcureBot End-to-End Testing")
        print("=" * 60)
        
        try:
            self.setup_browser()
            
            # Test 1: Page Load
            self.test_page_load()
            
            # Test 2: Authentication
            self.test_authentication()
            
            # Test 3: WebSocket Connection
            self.test_websocket_connection()
            
            # Test 4: Chat Interface
            self.test_chat_interface()
            
            # Test 5: UI Responsiveness
            self.test_ui_responsiveness()
            
            # Test 6: Error Handling
            self.test_error_handling()
            
            # Test 7: Session Management
            self.test_session_management()
            
        except Exception as e:
            print(f"❌ Critical error during testing: {str(e)}")
            
        finally:
            self.teardown_browser()
            
        # Generate report
        self.generate_report()
        
    def generate_report(self):
        """Generate comprehensive test report"""
        print("\n" + "=" * 60)
        print("📊 TEST RESULTS SUMMARY")
        print("=" * 60)
        
        total_tests = len(self.test_results)
        passed_tests = len([r for r in self.test_results if r['status'] == 'PASS'])
        failed_tests = len([r for r in self.test_results if r['status'] == 'FAIL'])
        skipped_tests = len([r for r in self.test_results if r['status'] == 'SKIP'])
        
        print(f"Total Tests: {total_tests}")
        print(f"✅ Passed: {passed_tests}")
        print(f"❌ Failed: {failed_tests}")
        print(f"⏭️ Skipped: {skipped_tests}")
        print(f"Success Rate: {(passed_tests/total_tests*100):.1f}%" if total_tests > 0 else "0%")
        
        print("\n📋 DETAILED RESULTS:")
        print("-" * 60)
        
        for result in self.test_results:
            status_icon = {"PASS": "✅", "FAIL": "❌", "SKIP": "⏭️"}[result['status']]
            print(f"{status_icon} {result['test_name']}")
            if result['details']:
                print(f"   → {result['details']}")
            if result['screenshot']:
                print(f"   → Screenshot: {result['screenshot']}")
            print()
        
        # Save detailed report to file
        report_data = {
            'test_run': datetime.now().isoformat(),
            'application_url': self.base_url,
            'summary': {
                'total': total_tests,
                'passed': passed_tests,
                'failed': failed_tests,
                'skipped': skipped_tests,
                'success_rate': f"{(passed_tests/total_tests*100):.1f}%" if total_tests > 0 else "0%"
            },
            'detailed_results': self.test_results
        }
        
        report_file = Path('procurebot_e2e_test_report.json')
        with open(report_file, 'w') as f:
            json.dump(report_data, f, indent=2)
            
        print(f"📄 Detailed report saved to: {report_file}")
        
        # Performance metrics
        print("\n⚡ PERFORMANCE METRICS:")
        print("-" * 60)
        print(f"Application URL: {self.base_url}")
        print(f"Test Duration: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"Screenshots saved to: {self.screenshots_dir}")
        
        return report_data

def main():
    """Main test execution"""
    tester = ProcureBotE2ETester()
    tester.run_all_tests()

if __name__ == "__main__":
    main()
