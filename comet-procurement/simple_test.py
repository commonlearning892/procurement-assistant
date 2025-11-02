import asyncio
import os
from playwright.async_api import async_playwright

async def simple_screenshot():
    print("🚀 Starting simple screenshot test...")
    
    screenshots_dir = "/workspace/comet-procurement/test-screenshots"
    if not os.path.exists(screenshots_dir):
        os.makedirs(screenshots_dir)
    
    try:
        async with async_playwright() as p:
            print("Launching browser...")
            browser = await p.chromium.launch(headless=True)
            page = await browser.new_context(viewport={'width': 1400, 'height': 900})
            
            print("Navigating to site...")
            await page.goto('https://9zsvrpkc08bl.space.minimax.io', wait_until='networkidle')
            
            print("Taking screenshot...")
            await page.screenshot(path=f'{screenshots_dir}/screenshot-test.png', full_page=True)
            
            print("✅ Screenshot saved successfully!")
            
            await browser.close()
            return True
            
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

if __name__ == "__main__":
    result = asyncio.run(simple_screenshot())
    if result:
        print("✅ Test completed successfully")
    else:
        print("❌ Test failed")