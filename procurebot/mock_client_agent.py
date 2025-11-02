#!/usr/bin/env python3
"""
Mock Client Agent for Local Testing
Simulates the Electron client agent with Playwright automation
"""

import asyncio
import json
import logging
import time
from datetime import datetime
import websockets

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class MockClientAgent:
    def __init__(self):
        self.agent_id = f"agent-{int(time.time())}"
        self.backend_url = "ws://localhost:8000/api/v1/agents/ws"
        self.ws = None
        self.is_connected = False
        
    async def connect_to_backend(self):
        """Connect to backend WebSocket"""
        try:
            logger.info(f"🖥️  Mock Client Agent Started")
            logger.info(f"📡 Agent ID: {self.agent_id}")
            logger.info(f"🔗 Connecting to backend: {self.backend_url}")
            
            self.ws = await websockets.connect(self.backend_url)
            self.is_connected = True
            logger.info("✅ Connected to backend WebSocket")
            
            # Send initial hello message
            await self.send_message({
                "type": "agent_hello",
                "agent_id": self.agent_id,
                "status": "ready",
                "capabilities": ["browser_automation", "supplier_search"],
                "timestamp": datetime.now().isoformat()
            })
            
            # Start listening for messages
            await self.listen_for_messages()
            
        except Exception as e:
            logger.error(f"❌ Failed to connect to backend: {e}")
            self.is_connected = False
    
    async def send_message(self, message):
        """Send message to backend"""
        if self.ws and self.is_connected:
            try:
                await self.ws.send(json.dumps(message))
            except Exception as e:
                logger.error(f"❌ Failed to send message: {e}")
    
    async def listen_for_messages(self):
        """Listen for messages from backend"""
        try:
            async for message in self.ws:
                try:
                    data = json.loads(message)
                    await self.handle_message(data)
                except json.JSONDecodeError:
                    logger.error(f"❌ Invalid JSON received: {message}")
                    
        except websockets.exceptions.ConnectionClosed:
            logger.info("🔌 WebSocket connection closed")
            self.is_connected = False
        except Exception as e:
            logger.error(f"❌ WebSocket error: {e}")
            self.is_connected = False
    
    async def handle_message(self, data):
        """Handle incoming messages from backend"""
        message_type = data.get("type", "")
        
        if message_type == "agent_task":
            await self.handle_task(data)
        elif message_type == "ping":
            await self.send_message({"type": "pong", "timestamp": datetime.now().isoformat()})
        else:
            logger.info(f"📨 Received message: {data}")
    
    async def handle_task(self, data):
        """Handle task from backend"""
        task_type = data.get("task_type", "")
        task_id = data.get("task_id", "")
        
        logger.info(f"🎯 Received task: {task_type} (ID: {task_id})")
        
        if task_type == "supplier_search":
            await self.perform_supplier_search(data)
        elif task_type == "add_to_cart":
            await self.add_to_cart(data)
        else:
            logger.warning(f"⚠️  Unknown task type: {task_type}")
    
    async def perform_supplier_search(self, data):
        """Simulate supplier search automation"""
        query = data.get("query", "")
        suppliers = data.get("suppliers", ["lowes", "grainger", "hdsupply"])
        
        logger.info(f"🔍 Starting supplier search for: {query}")
        logger.info(f"🌐 Searching suppliers: {', '.join(suppliers)}")
        
        # Simulate browser automation
        for supplier in suppliers:
            await asyncio.sleep(1)  # Simulate search time
            
            # Mock search results
            if "toilet" in query.lower():
                results = {
                    "supplier": supplier,
                    "products": [
                        {"name": "American Standard Cadet 3", "price": "$234.99", "in_stock": True},
                        {"name": "Kohler Highline Classic", "price": "$289.00", "in_stock": True},
                        {"name": "TOTO Drake II", "price": "$312.50", "in_stock": False}
                    ]
                }
            else:
                results = {
                    "supplier": supplier,
                    "products": [
                        {"name": "Generic Product A", "price": "$99.99", "in_stock": True},
                        {"name": "Generic Product B", "price": "$149.99", "in_stock": True}
                    ]
                }
            
            logger.info(f"✅ {supplier}: Found {len(results['products'])} products")
            
            # Send results to backend
            await self.send_message({
                "type": "search_results",
                "task_id": data.get("task_id"),
                "supplier": supplier,
                "results": results,
                "timestamp": datetime.now().isoformat()
            })
        
        logger.info("🎉 Search completed for all suppliers")
    
    async def add_to_cart(self, data):
        """Simulate adding items to cart"""
        product = data.get("product", {})
        supplier = data.get("supplier", "")
        
        logger.info(f"🛒 Adding to cart: {product.get('name')} from {supplier}")
        
        # Simulate cart addition
        await asyncio.sleep(0.5)
        
        logger.info(f"✅ Added to cart successfully")
        
        # Send confirmation
        await self.send_message({
            "type": "cart_confirmation",
            "task_id": data.get("task_id"),
            "product": product,
            "supplier": supplier,
            "status": "added_to_cart",
            "next_step": "manual_checkout_required",
            "timestamp": datetime.now().isoformat()
        })
    
    async def cleanup(self):
        """Cleanup connections"""
        if self.ws:
            await self.ws.close()
        logger.info("🧹 Client agent cleanup completed")

async def main():
    """Main function"""
    agent = MockClientAgent()
    
    try:
        await agent.connect_to_backend()
    except KeyboardInterrupt:
        logger.info("⏹️  Shutting down client agent...")
    except Exception as e:
        logger.error(f"❌ Unexpected error: {e}")
    finally:
        await agent.cleanup()

if __name__ == "__main__":
    logger.info("🚀 Starting ProcureBot Mock Client Agent...")
    asyncio.run(main())
