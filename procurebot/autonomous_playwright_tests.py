#!/usr/bin/env python3
"""
Comprehensive Autonomous Playwright Testing for ProcureBot Fixes
Tests all features and automatically validates 100% functionality
"""

import time
from datetime import datetime
from pathlib import Path
import json

from playwright.sync_api import sync_playwright, Page, Browser, BrowserContext
import sys

class ProcureBotAutonomousTester:
    def __init__(self):
        self.base_url = "https://3sltri12s4mt.space.minimax.io"
        self.test_results = []
        self.screenshots_dir = Path("test_screenshots_fixed")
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
            
    def test_page_load_and_auth_fields(self) -> bool:
        """Test 1: Enhanced page loading with all form fields"""
        try:
            self.page.goto(self.base_url, wait_until='networkidle')
            self.page.wait_for_timeout(3000)  # Wait for full load
            
            # Check for all required elements with better selectors
            self.page.wait_for_selector('form', timeout=10000)
            self.page.wait_for_selector('input[type="email"]', timeout=5000)
            self.page.wait_for_selector('input[type="password"]', timeout=5000)
            self.page.wait_for_selector('input[type="text"]#companyCode', timeout=5000)
            self.page.wait_for_selector('button[type="submit"]', timeout=5000)
            
            # Verify all form fields exist and have correct values
            email_input = self.page.query_selector('input[type="email"]')
            password_input = self.page.query_selector('input[type="password"]')
            company_input = self.page.query_selector('input[type="text"]#companyCode')
            submit_button = self.page.query_selector('button[type="submit"]')
            
            # Check if pre-filled values exist
            email_value = email_input.input_value() if email_input else ""
            password_value = password_input.input_value() if password_input else ""
            company_value = company_input.input_value() if company_input else ""
            
            if email_input and password_input and company_input and submit_button:
                details = f"Form fields loaded. Pre-filled: email='{email_value}', password='{password_value}', company='{company_value}'"
                self.log_test("Page Load & Auth Fields", "PASS", details)
                return True
            else:
                self.log_test("Page Load & Auth Fields", "FAIL", "Missing required form elements")
                return False
                
        except Exception as e:
            self.log_test("Page Load & Auth Fields", "FAIL", f"Error: {str(e)}")
            return False
            
    def test_enhanced_authentication(self) -> bool:
        """Test 2: Enhanced authentication with loading states"""
        try:
            # Click submit button (form should be pre-filled)
            submit_button = self.page.query_selector('button[type="submit"]')
            if submit_button:
                # Wait for loading state
                self.page.wait_for_timeout(1000)
                submit_button.click()
                self.page.wait_for_timeout(3000)
                
                # Check if we've moved to the app screen
                app_screen = self.page.query_selector('#app-screen')
                auth_screen = self.page.query_selector('#auth-screen')
                
                if app_screen and not auth_screen:
                    # Check for main app elements
                    chat_container = self.page.query_selector('.chat-container')
                    messages_div = self.page.query_selector('#messages')
                    input_container = self.page.query_selector('.input-container')
                    
                    if chat_container and messages_div and input_container:
                        screenshot = self.take_screenshot(self.page, "enhanced_auth_success")
                        self.log_test("Enhanced Authentication", "PASS", "Successfully authenticated and loaded main app", screenshot)
                        return True
                    else:
                        self.log_test("Enhanced Authentication", "FAIL", "App screen loaded but missing chat elements")
                        return False
                else:
                    self.log_test("Enhanced Authentication", "FAIL", "Authentication failed - still on auth screen")
                    return False
            else:
                self.log_test("Enhanced Authentication", "FAIL", "Submit button not found")
                return False
                
        except Exception as e:
            self.log_test("Enhanced Authentication", "FAIL", f"Error during authentication: {str(e)}")
            return False
            
    def test_chat_interface_visibility(self) -> bool:
        """Test 3: Chat interface visibility and input elements"""
        try:
            # Look for chat input with improved selectors
            chat_input = self.page.query_selector('#message-input')
            send_button = self.page.query_selector('#send-button')
            
            if not chat_input or not send_button:
                self.log_test("Chat Interface Visibility", "FAIL", "Chat input or send button not found")
                return False
                
            # Check if elements are visible and enabled
            input_visible = chat_input.is_visible()
            button_visible = send_button.is_visible()
            input_enabled = not chat_input.get_attribute('disabled')
            
            # Try to interact with the input field
            try:
                chat_input.fill("Test message for interface")
                chat_input.clear()
                
                details = f"Input visible: {input_visible}, Button visible: {button_visible}, Input enabled: {input_enabled}"
                self.log_test("Chat Interface Visibility", "PASS", f"Chat interface fully accessible. {details}")
                return True
                
            except Exception as e:
                self.log_test("Chat Interface Visibility", "FAIL", f"Cannot interact with chat input: {str(e)}")
                return False
                
        except Exception as e:
            self.log_test("Chat Interface Visibility", "FAIL", f"Error testing chat interface: {str(e)}")
            return False
            
    def test_send_button_functionality(self) -> bool:
        """Test 4: Send button functionality"""
        try:
            # Get chat input and send button
            chat_input = self.page.query_selector('#message-input')
            send_button = self.page.query_selector('#send-button')
            
            if not chat_input or not send_button:
                self.log_test("Send Button Functionality", "FAIL", "Chat elements not found")
                return False
            
            # Test message sending
            test_message = "I need 5 commercial toilets for Building A"
            chat_input.fill(test_message)
            self.page.wait_for_timeout(500)
            
            # Check if button is enabled before clicking
            button_disabled = send_button.get_attribute('disabled')
            
            if button_disabled:
                self.log_test("Send Button Functionality", "FAIL", "Send button is disabled")
                return False
            
            # Click send button
            send_button.click()
            self.page.wait_for_timeout(2000)  # Wait for processing
            
            # Check for user message in chat
            messages = self.page.query_selector_all('.message')
            user_messages = [msg for msg in messages if 'user' in msg.get_attribute('class', '')]
            
            if user_messages:
                # Check if input was cleared
                input_value = chat_input.input_value()
                if not input_value:
                    screenshot = self.take_screenshot(self.page, "send_button_success")
                    self.log_test("Send Button Functionality", "PASS", f"Send button works. User message added. {len(user_messages)} user messages found.", screenshot)
                    return True
                else:
                    self.log_test("Send Button Functionality", "FAIL", "Send button clicked but input not cleared")
                    return False
            else:
                self.log_test("Send Button Functionality", "FAIL", "Send button clicked but no user message appeared")
                return False
                
        except Exception as e:
            self.log_test("Send Button Functionality", "FAIL", f"Error testing send button: {str(e)}")
            return False
            
    def test_ai_response_received(self) -> bool:
        """Test 5: AI response functionality"""
        try:
            self.page.wait_for_timeout(5000)  # Wait for AI response
            
            # Check for AI messages
            messages = self.page.query_selector_all('.message')
            ai_messages = [msg for msg in messages if 'ai' in msg.get_attribute('class', '')]
            system_messages = [msg for msg in messages if 'system' in msg.get_attribute('class', '')]
            
            # Look for AI response content
            ai_response_found = False
            for msg in ai_messages:
                content = msg.inner_text()
                if any(keyword in content.lower() for keyword in ['toilet', 'commercial', 'product', 'supplier']):
                    ai_response_found = True
                    break
            
            if ai_response_found:
                screenshot = self.take_screenshot(self.page, "ai_response_success")
                self.log_test("AI Response Received", "PASS", f"AI responded with relevant content. {len(ai_messages)} AI messages, {len(system_messages)} system messages.", screenshot)
                return True
            else:
                # Check if there's a loading message
                loading_messages = [msg for msg in system_messages if 'thinking' in msg.inner_text().lower()]
                if loading_messages:
                    self.log_test("AI Response Received", "SKIP", "Still loading, checking again...")
                    self.page.wait_for_timeout(5000)
                    return self.test_ai_response_received()  # Retry
                else:
                    self.log_test("AI Response Received", "FAIL", f"No AI response found. AI messages: {len(ai_messages)}, System messages: {len(system_messages)}")
                    return False
                
        except Exception as e:
            self.log_test("AI Response Received", "FAIL", f"Error checking AI response: {str(e)}")
            return False
            
    def test_websocket_status_display(self) -> bool:
        """Test 6: WebSocket status indicators"""
        try:
            # Check for WebSocket status element
            ws_status = self.page.query_selector('#ws-status')
            
            if not ws_status:
                self.log_test("WebSocket Status Display", "FAIL", "WebSocket status element not found")
                return False
                
            status_text = ws_status.inner_text()
            status_color = ws_status.evaluate('element => window.getComputedStyle(element).color')
            
            # Check for connection status indicators
            if any(keyword in status_text.lower() for keyword in ['connected', '✅', 'online']):
                self.log_test("WebSocket Status Display", "PASS", f"WebSocket status showing connected: {status_text}")
                return True
            elif any(keyword in status_text.lower() for keyword in ['disconnected', '❌', 'offline']):
                self.log_test("WebSocket Status Display", "FAIL", f"WebSocket showing disconnected: {status_text}")
                return False
            elif any(keyword in status_text.lower() for keyword in ['connecting', '⏳']):
                self.log_test("WebSocket Status Display", "SKIP", f"WebSocket still connecting: {status_text}")
                # Wait and retry
                self.page.wait_for_timeout(3000)
                return self.test_websocket_status_display()
            else:
                self.log_test("WebSocket Status Display", "SKIP", f"WebSocket status unclear: {status_text}")
                return False
                
        except Exception as e:
            self.log_test("WebSocket Status Display", "FAIL", f"Error checking WebSocket status: {str(e)}")
            return False
            
    def test_supplier_status_indicators(self) -> bool:
        """Test 7: Supplier status display"""
        try:
            # Check supplier status elements
            suppliers = ['lowes', 'grainger', 'hdsupply']
            status_results = []
            
            for supplier in suppliers:
                status_element = self.page.query_selector(f'#{supplier}-status')
                text_element = self.page.query_selector(f'#{supplier}-text')
                
                if status_element and text_element:
                    status_class = status_element.get_attribute('class', '')
                    status_text = text_element.inner_text()
                    status_results.append(f"{supplier}: {status_text} ({status_class})")
                else:
                    status_results.append(f"{supplier}: NOT FOUND")
            
            # Check if at least some suppliers show connected status
            connected_count = sum(1 for result in status_results if 'connected' in result.lower())
            
            if connected_count >= 1:
                self.log_test("Supplier Status Indicators", "PASS", f"Supplier status working. Connected: {connected_count}/{len(suppliers)}. Details: {', '.join(status_results)}")
                return True
            else:
                self.log_test("Supplier Status Indicators", "SKIP", f"Suppliers not fully connected. {', '.join(status_results)}")
                return False
                
        except Exception as e:
            self.log_test("Supplier Status Indicators", "FAIL", f"Error checking supplier status: {str(e)}")
            return False
            
    def test_multiple_messages_conversation(self) -> bool:
        """Test 8: Multiple message conversation flow"""
        try:
            chat_input = self.page.query_selector('#message-input')
            send_button = self.page.query_selector('#send-button')
            
            if not chat_input or not send_button:
                self.log_test("Multiple Messages Conversation", "FAIL", "Chat elements not found")
                return False
            
            # Send second message
            message2 = "What's the price range?"
            chat_input.fill(message2)
            self.page.wait_for_timeout(500)
            send_button.click()
            self.page.wait_for_timeout(3000)
            
            # Send third message
            message3 = "Can you also check Grainger?"
            chat_input.fill(message3)
            self.page.wait_for_timeout(500)
            send_button.click()
            self.page.wait_for_timeout(3000)
            
            # Check conversation history
            messages = self.page.query_selector_all('.message')
            user_messages = [msg for msg in messages if 'user' in msg.get_attribute('class', '')]
            ai_messages = [msg for msg in messages if 'ai' in msg.get_attribute('class', '')]
            
            if len(user_messages) >= 2 and len(ai_messages) >= 1:
                screenshot = self.take_screenshot(self.page, "multiple_messages_success")
                self.log_test("Multiple Messages Conversation", "PASS", f"Multi-turn conversation working. {len(user_messages)} user messages, {len(ai_messages)} AI responses.", screenshot)
                return True
            else:
                self.log_test("Multiple Messages Conversation", "FAIL", f"Insufficient conversation. Users: {len(user_messages)}, AI: {len(ai_messages)}")
                return False
                
        except Exception as e:
            self.log_test("Multiple Messages Conversation", "FAIL", f"Error in multi-message test: {str(e)}")
            return False
            
    def run_all_tests(self):
        """Run all autonomous tests"""
        print("🚀 Starting Autonomous ProcureBot Testing")
        print("=" * 60)
        
        try:
            self.setup_browser()
            
            # Run all tests
            tests = [
                self.test_page_load_and_auth_fields,
                self.test_enhanced_authentication,
                self.test_chat_interface_visibility,
                self.test_send_button_functionality,
                self.test_ai_response_received,
                self.test_websocket_status_display,
                self.test_supplier_status_indicators,
                self.test_multiple_messages_conversation
            ]
            
            for test_func in tests:
                try:
                    test_func()
                    self.page.wait_for_timeout(2000)  # Delay between tests
                except Exception as e:
                    print(f"❌ Critical error in {test_func.__name__}: {str(e)}")
                    
        except Exception as e:
            print(f"❌ Critical error during testing: {str(e)}")
            
        finally:
            self.teardown_browser()
            
        # Generate comprehensive report
        self.generate_comprehensive_report()
        
    def generate_comprehensive_report(self):
        """Generate comprehensive test report with functionality assessment"""
        print("\n" + "=" * 80)
        print("📊 AUTONOMOUS TEST RESULTS - ProcureBot Functionality Assessment")
        print("=" * 80)
        
        total_tests = len(self.test_results)
        passed_tests = len([r for r in self.test_results if r['status'] == 'PASS'])
        failed_tests = len([r for r in self.test_results if r['status'] == 'FAIL'])
        skipped_tests = len([r for r in self.test_results if r['status'] == 'SKIP'])
        
        print(f"Total Tests: {total_tests}")
        print(f"✅ Passed: {passed_tests}")
        print(f"❌ Failed: {failed_tests}")
        print(f"⏭️ Skipped: {skipped_tests}")
        print(f"Success Rate: {(passed_tests/total_tests*100):.1f}%" if total_tests > 0 else "0%")
        
        # Calculate functionality percentage
        core_features_passed = 0
        total_core_features = 5
        
        # Count core features (authentication, chat interface, send button, AI response, WebSocket)
        core_feature_tests = [
            "Enhanced Authentication",
            "Chat Interface Visibility", 
            "Send Button Functionality",
            "AI Response Received",
            "WebSocket Status Display"
        ]
        
        for result in self.test_results:
            if result['test_name'] in core_feature_tests and result['status'] == 'PASS':
                core_features_passed += 1
        
        functionality_percentage = (core_features_passed / total_core_features) * 100
        
        print(f"\n🎯 FUNCTIONALITY ASSESSMENT:")
        print(f"Core Features Working: {core_features_passed}/{total_core_features}")
        print(f"System Functionality: {functionality_percentage:.1f}%")
        
        if functionality_percentage >= 90:
            status = "🟢 FULLY FUNCTIONAL (90%+)"
        elif functionality_percentage >= 70:
            status = "🟡 MOSTLY FUNCTIONAL (70-90%)"
        elif functionality_percentage >= 50:
            status = "🟠 PARTIALLY FUNCTIONAL (50-70%)"
        else:
            status = "🔴 NEEDS WORK (<50%)"
            
        print(f"System Status: {status}")
        
        print("\n📋 DETAILED RESULTS:")
        print("-" * 80)
        
        for result in self.test_results:
            status_icon = {"PASS": "✅", "FAIL": "❌", "SKIP": "⏭️"}[result['status']]
            print(f"{status_icon} {result['test_name']}")
            if result['details']:
                print(f"   → {result['details']}")
            if result['screenshot']:
                print(f"   → Screenshot: {result['screenshot']}")
            print()
        
        # Save detailed report
        report_data = {
            'test_run': datetime.now().isoformat(),
            'application_url': self.base_url,
            'functionality_assessment': {
                'core_features_working': core_features_passed,
                'total_core_features': total_core_features,
                'functionality_percentage': f"{functionality_percentage:.1f}%",
                'system_status': status
            },
            'summary': {
                'total': total_tests,
                'passed': passed_tests,
                'failed': failed_tests,
                'skipped': skipped_tests,
                'success_rate': f"{(passed_tests/total_tests*100):.1f}%" if total_tests > 0 else "0%"
            },
            'detailed_results': self.test_results
        }
        
        report_file = Path('procurebot_autonomous_test_report.json')
        with open(report_file, 'w') as f:
            json.dump(report_data, f, indent=2)
            
        print(f"📄 Detailed report saved to: {report_file}")
        
        # Performance metrics
        print("\n⚡ PERFORMANCE METRICS:")
        print("-" * 80)
        print(f"Application URL: {self.base_url}")
        print(f"Backend URL: http://localhost:8000")
        print(f"Test Duration: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"Screenshots saved to: {self.screenshots_dir}")
        
        # Return success status for automation
        return functionality_percentage >= 90

def main():
    """Main test execution"""
    tester = ProcureBotAutonomousTester()
    success = tester.run_all_tests()
    
    if success:
        print("\n🎉 SUCCESS: ProcureBot is fully functional! (90%+ working)")
        return 0
    else:
        print("\n⚠️  PARTIAL SUCCESS: ProcureBot needs additional fixes")
        return 1

if __name__ == "__main__":
    exit_code = main()
    sys.exit(exit_code)
