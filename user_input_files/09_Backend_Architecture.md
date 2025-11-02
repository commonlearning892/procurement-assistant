# Backend Architecture & API Design

## Overview
The backend serves as the Command & Control center for the PropertyPro platform, orchestrating conversational AI, client agent communication, supplier relationship management, and business intelligence - all following Comet browser's architectural excellence.

## Architecture Philosophy

### Comet-Inspired Backend Principles
- **Real-Time First**: WebSocket-based communication for instant responsiveness
- **Context Awareness**: Maintain user context across all interactions and sessions
- **Intelligent Orchestration**: AI-powered decision making and task routing
- **Resilient Operations**: Graceful degradation and automatic recovery
- **Scalable Design**: Horizontal scaling with stateless services

## High-Level Backend Architecture

```python
# FastAPI Application Structure
from fastapi import FastAPI, WebSocket, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
import asyncio
from typing import List, Dict, Any, Optional
import logging

# Core Application Setup
app = FastAPI(
    title="PropertyPro Procurement Platform",
    description="Conversational AI-powered property management procurement",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Middleware Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://app.propertypro.com", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security Middleware
app.add_middleware(
    TrustedHostMiddleware, 
    allowed_hosts=["app.propertypro.com", "api.propertypro.com"]
)
```

## Core Service Architecture

### 1. Conversational AI Service

```python
class ConversationalAIService:
    """Central AI service for natural language processing and response generation"""
    
    def __init__(self):
        self.openai_client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        self.claude_client = AsyncAnthropic(api_key=settings.CLAUDE_API_KEY)
        self.conversation_memory = ConversationMemoryManager()
        self.intent_classifier = ProcurementIntentClassifier()
        self.entity_extractor = EntityExtractionService()
        
    async def process_conversation(
        self,
        message: str,
        user_id: str,
        tenant_id: str,
        context: Optional[Dict] = None
    ) -> ConversationResponse:
        """Process user message and generate contextual response with actions"""
        
        # Get conversation context and history
        conversation_context = await self.conversation_memory.get_context(
            user_id, tenant_id
        )
        
        # Enhanced context with user profile and recent activity
        enhanced_context = await self.enhance_context(
            conversation_context, user_id, tenant_id
        )
        
        # Classify intent and extract entities
        intent = await self.intent_classifier.classify(message, enhanced_context)
        entities = await self.entity_extractor.extract(message, intent)
        
        # Generate response using appropriate AI model
        ai_model = self.select_ai_model(intent, entities)
        response = await self.generate_response(
            message, intent, entities, enhanced_context, ai_model
        )
        
        # Plan automation actions
        actions = await self.plan_actions(intent, entities, enhanced_context)
        
        # Update conversation memory
        await self.conversation_memory.store_turn(
            user_id, tenant_id, message, response, intent, entities, actions
        )
        
        return ConversationResponse(
            response=response,
            intent=intent,
            entities=entities,
            actions=actions,
            suggestions=await self.generate_suggestions(enhanced_context)
        )
    
    async def enhance_context(self, base_context: Dict, user_id: str, tenant_id: str):
        """Enhance context with user profile, preferences, and recent activity"""
        
        # Get user profile and preferences
        user_profile = await UserService.get_profile(user_id)
        user_preferences = await UserPreferencesService.get(user_id)
        
        # Get recent procurement activity
        recent_orders = await OrderService.get_recent_orders(tenant_id, limit=5)
        recent_searches = await SearchHistoryService.get_recent(user_id, limit=10)
        
        # Get supplier relationships
        supplier_relationships = await SupplierService.get_relationships(tenant_id)
        
        # Get current property context
        active_properties = await PropertyService.get_active_properties(tenant_id)
        
        return {
            **base_context,
            'user_profile': user_profile,
            'preferences': user_preferences,
            'recent_orders': recent_orders,
            'recent_searches': recent_searches,
            'suppliers': supplier_relationships,
            'properties': active_properties,
            'current_time': datetime.utcnow(),
            'business_context': await self.get_business_context(tenant_id)
        }
    
    def select_ai_model(self, intent: ProcurementIntent, entities: Dict) -> str:
        """Select appropriate AI model based on task complexity"""
        
        # Use Claude for complex reasoning and negotiations
        if intent in [ProcurementIntent.NEGOTIATE_PRICE, ProcurementIntent.COMPLEX_ANALYSIS]:
            return 'claude-3.5-sonnet'
        
        # Use GPT-4 for general conversation and planning
        elif intent in [ProcurementIntent.PRODUCT_SEARCH, ProcurementIntent.ORDER_TRACKING]:
            return 'gpt-4-turbo'
        
        # Use fast models for simple queries
        else:
            return 'gpt-3.5-turbo'
```

### 2. Agent Communication Service

```python
class AgentCommunicationService:
    """Manages real-time communication with client agents"""
    
    def __init__(self):
        self.connection_manager = WebSocketConnectionManager()
        self.agent_registry = AgentRegistry()
        self.command_queue = AgentCommandQueue()
        self.result_processor = AgentResultProcessor()
        
    async def register_agent(self, websocket: WebSocket, user_id: str, tenant_id: str):
        """Register new client agent connection"""
        
        # Authenticate agent connection
        auth_token = await self.authenticate_agent_connection(websocket)
        if not auth_token:
            await websocket.close(code=1008, reason="Authentication failed")
            return
        
        # Register agent in connection manager
        connection_id = await self.connection_manager.register(
            websocket, user_id, tenant_id, auth_token
        )
        
        # Update agent registry
        agent_info = AgentInfo(
            connection_id=connection_id,
            user_id=user_id,
            tenant_id=tenant_id,
            connected_at=datetime.utcnow(),
            status=AgentStatus.CONNECTED
        )
        
        await self.agent_registry.register(agent_info)
        
        # Send pending commands
        await self.send_pending_commands(connection_id)
        
        return connection_id
    
    async def send_automation_command(
        self,
        user_id: str,
        tenant_id: str,
        command: AutomationCommand
    ) -> CommandResponse:
        """Send automation command to user's agent"""
        
        # Find active agent for user
        agent = await self.agent_registry.get_active_agent(user_id, tenant_id)
        
        if not agent or agent.status != AgentStatus.CONNECTED:
            # Queue command for when agent comes online
            await self.command_queue.enqueue(user_id, tenant_id, command)
            
            return CommandResponse(
                status=CommandStatus.QUEUED,
                message="Command queued - agent offline"
            )
        
        # Send command immediately
        try:
            await self.connection_manager.send_command(agent.connection_id, command)
            
            # Track command
            await self.command_queue.track_sent_command(command)
            
            return CommandResponse(
                status=CommandStatus.SENT,
                command_id=command.id,
                expected_response_time=command.estimated_duration
            )
            
        except Exception as e:
            # Command failed to send
            await self.command_queue.enqueue(user_id, tenant_id, command)
            
            return CommandResponse(
                status=CommandStatus.FAILED,
                error=str(e)
            )
    
    async def handle_agent_result(
        self,
        connection_id: str,
        result: AgentResult
    ):
        """Process automation results from client agent"""
        
        # Validate result
        if not await self.validate_agent_result(result):
            logger.error(f"Invalid result from agent {connection_id}: {result}")
            return
        
        # Process result based on type
        if result.type == ResultType.PRODUCT_SEARCH:
            await self.process_search_results(result)
        elif result.type == ResultType.ORDER_STATUS:
            await self.process_order_status(result)
        elif result.type == ResultType.ERROR:
            await self.process_error_result(result)
        
        # Notify user via WebSocket
        await self.notify_user_of_result(result)
        
        # Update command tracking
        await self.command_queue.mark_completed(result.command_id)
```

### 3. Procurement Orchestration Service

```python
class ProcurementOrchestrationService:
    """Orchestrates procurement workflows and supplier interactions"""
    
    def __init__(self):
        self.agent_service = AgentCommunicationService()
        self.supplier_service = SupplierManagementService()
        self.ai_service = ConversationalAIService()
        self.negotiation_service = SupplierNegotiationService()
        
    async def process_procurement_request(
        self,
        request: ProcurementRequest
    ) -> ProcurementResponse:
        """Process complete procurement workflow"""
        
        # Create procurement record
        procurement_record = await self.create_procurement_record(request)
        
        # Determine search strategy
        search_strategy = await self.determine_search_strategy(request)
        
        # Execute multi-supplier search
        search_results = await self.execute_multi_supplier_search(
            request, search_strategy
        )
        
        # Process and rank results
        ranked_results = await self.rank_search_results(
            search_results, request.preferences
        )
        
        # Identify negotiation opportunities
        negotiation_opportunities = await self.identify_negotiation_opportunities(
            ranked_results
        )
        
        # Execute negotiations if beneficial
        if negotiation_opportunities:
            negotiation_results = await self.execute_negotiations(
                negotiation_opportunities, request
            )
            
            # Update results with negotiated prices
            ranked_results = await self.update_results_with_negotiations(
                ranked_results, negotiation_results
            )
        
        # Generate intelligent recommendations
        recommendations = await self.generate_recommendations(
            ranked_results, request, negotiation_results
        )
        
        return ProcurementResponse(
            request_id=request.id,
            results=ranked_results,
            recommendations=recommendations,
            negotiations=negotiation_results,
            savings_analysis=await self.calculate_savings_analysis(ranked_results),
            next_actions=await self.suggest_next_actions(ranked_results, request)
        )
    
    async def execute_multi_supplier_search(
        self,
        request: ProcurementRequest,
        strategy: SearchStrategy
    ) -> List[SearchResult]:
        """Execute search across multiple suppliers in parallel"""
        
        # Get available suppliers for tenant
        suppliers = await self.supplier_service.get_available_suppliers(
            request.tenant_id, request.item_category
        )
        
        # Create search commands for each supplier
        search_commands = []
        for supplier in suppliers:
            command = AutomationCommand(
                id=f"search_{supplier.id}_{request.id}",
                type=CommandType.PRODUCT_SEARCH,
                supplier=supplier.domain,
                parameters={
                    'query': request.search_query,
                    'quantity': request.quantity,
                    'urgency': request.urgency,
                    'budget_max': request.budget_max,
                    'preferences': request.preferences
                },
                timeout=30  # 30 second timeout per supplier
            )
            search_commands.append(command)
        
        # Send commands to agents in parallel
        command_responses = await asyncio.gather(*[
            self.agent_service.send_automation_command(
                request.user_id, request.tenant_id, cmd
            ) for cmd in search_commands
        ], return_exceptions=True)
        
        # Wait for results with timeout
        search_results = []
        try:
            results = await asyncio.wait_for(
                self.wait_for_search_results(search_commands),
                timeout=60  # 60 second total timeout
            )
            search_results.extend(results)
        except asyncio.TimeoutError:
            # Handle partial results
            partial_results = await self.get_partial_search_results(search_commands)
            search_results.extend(partial_results)
        
        return search_results
    
    async def generate_recommendations(
        self,
        search_results: List[SearchResult],
        request: ProcurementRequest,
        negotiation_results: List[NegotiationResult]
    ) -> List[ProcurementRecommendation]:
        """Generate AI-powered procurement recommendations"""
        
        # Analyze results for patterns and opportunities
        analysis = await self.analyze_search_results(search_results)
        
        # Generate recommendations using AI
        ai_prompt = f"""
        Analyze these procurement search results and provide intelligent recommendations:
        
        Request: {request.item_description} (Quantity: {request.quantity})
        Budget: ${request.budget_max or 'No limit'}
        Urgency: {request.urgency}
        
        Search Results Summary:
        - {len(search_results)} options found across {len(set(r.supplier for r in search_results))} suppliers
        - Price range: ${analysis['price_range']['min']} - ${analysis['price_range']['max']}
        - Average price: ${analysis['average_price']}
        
        Negotiation Results: {len(negotiation_results)} negotiations attempted
        
        Provide 3 specific recommendations with rationale:
        1. BEST VALUE option with cost-benefit analysis
        2. FASTEST option with time-benefit analysis  
        3. STRATEGIC option considering long-term supplier relationships
        """
        
        ai_response = await self.ai_service.generate_content(
            ai_prompt, 
            "Generate procurement recommendations"
        )
        
        # Parse AI recommendations and enrich with data
        recommendations = await self.parse_and_enrich_recommendations(
            ai_response, search_results, analysis
        )
        
        return recommendations
```

### 4. WebSocket Connection Management

```python
class WebSocketConnectionManager:
    """Manages WebSocket connections for real-time communication"""
    
    def __init__(self):
        self.active_connections: Dict[str, WebSocketConnection] = {}
        self.user_connections: Dict[str, List[str]] = {}  # user_id -> connection_ids
        self.tenant_connections: Dict[str, List[str]] = {}  # tenant_id -> connection_ids
        
    async def connect(self, websocket: WebSocket, connection_type: str):
        """Accept new WebSocket connection"""
        await websocket.accept()
        
        connection_id = str(uuid.uuid4())
        connection = WebSocketConnection(
            id=connection_id,
            websocket=websocket,
            type=connection_type,
            connected_at=datetime.utcnow(),
            last_ping=datetime.utcnow()
        )
        
        self.active_connections[connection_id] = connection
        
        # Start heartbeat monitoring
        asyncio.create_task(self.monitor_connection_health(connection_id))
        
        return connection_id
    
    async def register_user_connection(
        self, 
        connection_id: str, 
        user_id: str, 
        tenant_id: str
    ):
        """Register connection with user and tenant"""
        
        if connection_id not in self.active_connections:
            raise ValueError("Connection not found")
        
        connection = self.active_connections[connection_id]
        connection.user_id = user_id
        connection.tenant_id = tenant_id
        
        # Update user and tenant mappings
        if user_id not in self.user_connections:
            self.user_connections[user_id] = []
        self.user_connections[user_id].append(connection_id)
        
        if tenant_id not in self.tenant_connections:
            self.tenant_connections[tenant_id] = []
        self.tenant_connections[tenant_id].append(connection_id)
    
    async def send_to_user(self, user_id: str, message: Dict):
        """Send message to all user's connections"""
        
        if user_id not in self.user_connections:
            return False
        
        connection_ids = self.user_connections[user_id]
        successful_sends = 0
        
        for connection_id in connection_ids:
            if connection_id in self.active_connections:
                try:
                    connection = self.active_connections[connection_id]
                    await connection.websocket.send_json(message)
                    successful_sends += 1
                except Exception as e:
                    logger.error(f"Failed to send message to {connection_id}: {e}")
                    await self.disconnect(connection_id)
        
        return successful_sends > 0
    
    async def send_to_agent(self, user_id: str, command: AutomationCommand):
        """Send automation command to user's agent"""
        
        # Find agent connection for user
        agent_connections = [
            conn_id for conn_id in self.user_connections.get(user_id, [])
            if self.active_connections[conn_id].type == "agent"
        ]
        
        if not agent_connections:
            raise AgentNotAvailableError(f"No agent connected for user {user_id}")
        
        # Send to first available agent (users typically have one agent)
        agent_connection_id = agent_connections[0]
        connection = self.active_connections[agent_connection_id]
        
        command_message = {
            "type": "automation_command",
            "command": command.dict(),
            "timestamp": datetime.utcnow().isoformat()
        }
        
        await connection.websocket.send_json(command_message)
        
        return agent_connection_id
    
    async def broadcast_to_tenant(self, tenant_id: str, message: Dict):
        """Broadcast message to all tenant connections"""
        
        if tenant_id not in self.tenant_connections:
            return 0
        
        connection_ids = self.tenant_connections[tenant_id]
        successful_sends = 0
        
        for connection_id in connection_ids:
            if connection_id in self.active_connections:
                try:
                    connection = self.active_connections[connection_id]
                    await connection.websocket.send_json(message)
                    successful_sends += 1
                except Exception:
                    await self.disconnect(connection_id)
        
        return successful_sends
    
    async def monitor_connection_health(self, connection_id: str):
        """Monitor connection health with ping/pong"""
        
        while connection_id in self.active_connections:
            connection = self.active_connections[connection_id]
            
            try:
                # Send ping
                await connection.websocket.ping()
                
                # Wait for pong or timeout
                await asyncio.wait_for(
                    connection.websocket.ping(),
                    timeout=30
                )
                
                connection.last_ping = datetime.utcnow()
                
            except (asyncio.TimeoutError, ConnectionClosed):
                logger.info(f"Connection {connection_id} health check failed")
                await self.disconnect(connection_id)
                break
            
            # Wait 30 seconds before next ping
            await asyncio.sleep(30)
    
    async def disconnect(self, connection_id: str):
        """Clean up disconnected connection"""
        
        if connection_id not in self.active_connections:
            return
        
        connection = self.active_connections[connection_id]
        
        # Remove from mappings
        if connection.user_id and connection.user_id in self.user_connections:
            self.user_connections[connection.user_id].remove(connection_id)
            if not self.user_connections[connection.user_id]:
                del self.user_connections[connection.user_id]
        
        if connection.tenant_id and connection.tenant_id in self.tenant_connections:
            self.tenant_connections[connection.tenant_id].remove(connection_id)
            if not self.tenant_connections[connection.tenant_id]:
                del self.tenant_connections[connection.tenant_id]
        
        # Close WebSocket if still open
        try:
            await connection.websocket.close()
        except:
            pass
        
        # Remove from active connections
        del self.active_connections[connection_id]
        
        logger.info(f"Disconnected and cleaned up connection {connection_id}")
```

### 5. API Endpoints

```python
# Main API Routes
@app.post("/api/v1/chat", response_model=ConversationResponse)
async def chat_endpoint(
    request: ChatRequest,
    current_user: User = Depends(get_current_user)
):
    """Main conversational interface endpoint"""
    
    ai_service = ConversationalAIService()
    
    try:
        response = await ai_service.process_conversation(
            message=request.message,
            user_id=current_user.id,
            tenant_id=current_user.tenant_id,
            context=request.context
        )
        
        # Execute any immediate actions
        if response.actions:
            action_service = ActionExecutionService()
            await action_service.execute_actions(response.actions, current_user)
        
        return response
        
    except Exception as e:
        logger.error(f"Chat processing failed: {e}")
        raise HTTPException(status_code=500, detail="Chat processing failed")

@app.websocket("/api/v1/ws/agent/{user_id}")
async def agent_websocket(
    websocket: WebSocket,
    user_id: str,
    token: str = Query(...),
    current_user: User = Depends(get_current_user_from_token)
):
    """WebSocket endpoint for client agent communication"""
    
    agent_service = AgentCommunicationService()
    
    try:
        # Register agent connection
        connection_id = await agent_service.register_agent(
            websocket, user_id, current_user.tenant_id
        )
        
        # Handle agent messages
        async for message in websocket.iter_json():
            await agent_service.handle_agent_message(connection_id, message)
            
    except WebSocketDisconnect:
        logger.info(f"Agent {user_id} disconnected")
        await agent_service.handle_agent_disconnect(user_id)
    except Exception as e:
        logger.error(f"Agent WebSocket error: {e}")
        await websocket.close(code=1011, reason="Internal server error")

@app.post("/api/v1/procurement/search", response_model=ProcurementResponse)
async def search_products(
    request: ProductSearchRequest,
    current_user: User = Depends(get_current_user)
):
    """Search products across multiple suppliers"""
    
    procurement_service = ProcurementOrchestrationService()
    
    procurement_request = ProcurementRequest(
        user_id=current_user.id,
        tenant_id=current_user.tenant_id,
        item_description=request.query,
        quantity=request.quantity,
        urgency=request.urgency,
        budget_max=request.budget_max
    )
    
    response = await procurement_service.process_procurement_request(
        procurement_request
    )
    
    return response
```

This backend architecture provides a robust, scalable foundation that matches Comet browser's technical excellence while delivering sophisticated B2B procurement automation and intelligence.