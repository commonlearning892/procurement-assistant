# Conversational AI System Design

## Overview
The conversational AI system is the heart of PropertyPro, enabling natural language interactions that make procurement as simple as chatting with an intelligent assistant. This system is designed to match Comet browser's conversational excellence while specializing in B2B property management workflows.

## AI Architecture Philosophy

### Comet-Inspired Conversational Principles
1. **Natural Dialogue Flow**: Conversations feel human, not robotic
2. **Context Awareness**: Remember everything relevant across interactions
3. **Proactive Intelligence**: Anticipate needs and suggest optimizations
4. **Domain Expertise**: Deep understanding of property management procurement
5. **Action-Oriented**: Every conversation can lead to concrete actions

## Core AI Components

### 1. Natural Language Understanding (NLU)

```python
class ProcurementNLU:
    """
    Advanced natural language understanding for procurement conversations
    """
    
    def __init__(self):
        self.intent_classifier = ProcurementIntentClassifier()
        self.entity_extractor = ProcurementEntityExtractor()
        self.context_manager = ConversationContextManager()
        
        # Procurement-specific intent taxonomy
        self.intent_taxonomy = {
            'PRODUCT_SEARCH': {
                'confidence_threshold': 0.8,
                'required_entities': ['item_name', 'quantity'],
                'optional_entities': ['building', 'urgency', 'budget', 'specifications']
            },
            'PRICE_COMPARISON': {
                'confidence_threshold': 0.7,
                'required_entities': ['item_name'],
                'optional_entities': ['suppliers', 'quantity', 'timeframe']
            },
            'ORDER_TRACKING': {
                'confidence_threshold': 0.9,
                'required_entities': [],
                'optional_entities': ['order_number', 'supplier', 'timeframe']
            },
            'NEGOTIATE_PRICE': {
                'confidence_threshold': 0.8,
                'required_entities': ['supplier', 'target_price'],
                'optional_entities': ['current_price', 'justification']
            },
            'EMERGENCY_PROCUREMENT': {
                'confidence_threshold': 0.9,
                'required_entities': ['item_name', 'urgency_indicator'],
                'optional_entities': ['location', 'deadline', 'budget_max']
            },
            'SUPPLIER_COMMUNICATION': {
                'confidence_threshold': 0.7,
                'required_entities': ['supplier', 'communication_type'],
                'optional_entities': ['topic', 'urgency']
            }
        }
    
    async def process_user_message(
        self, 
        message: str, 
        user_context: UserContext,
        conversation_history: List[ConversationTurn]
    ) -> NLUResult:
        """Process user message with full context awareness"""
        
        # Preprocess message for better understanding
        normalized_message = await self.preprocess_message(message, user_context)
        
        # Extract intent with confidence scoring
        intent_result = await self.intent_classifier.classify(
            normalized_message, 
            user_context,
            conversation_history
        )
        
        # Extract entities based on identified intent
        entities = await self.entity_extractor.extract(
            normalized_message,
            intent_result.intent,
            user_context,
            conversation_history
        )
        
        # Resolve entity references and coreferences
        resolved_entities = await self.resolve_entity_references(
            entities, 
            conversation_history,
            user_context
        )
        
        # Validate intent-entity consistency
        validation_result = await self.validate_intent_entities(
            intent_result.intent,
            resolved_entities
        )
        
        return NLUResult(
            intent=intent_result.intent,
            confidence=intent_result.confidence,
            entities=resolved_entities,
            validation=validation_result,
            processed_message=normalized_message,
            context_updates=await self.extract_context_updates(resolved_entities)
        )
    
    async def preprocess_message(self, message: str, context: UserContext) -> str:
        """Preprocess message with context-aware normalization"""
        
        # Expand common abbreviations in property management
        abbreviations = {
            'HVAC': 'heating ventilation air conditioning',
            'PVC': 'polyvinyl chloride pipe',
            'GFCI': 'ground fault circuit interrupter',
            'LED': 'light emitting diode',
            'sq ft': 'square feet',
            'gal': 'gallon',
            'PSI': 'pounds per square inch'
        }
        
        normalized = message
        for abbr, expansion in abbreviations.items():
            normalized = re.sub(f'\\b{abbr}\\b', expansion, normalized, flags=re.IGNORECASE)
        
        # Resolve property/building references
        if 'building' in normalized.lower() and not re.search(r'building [A-Z0-9]', normalized):
            # If user says "the building", try to infer which one
            if len(context.properties) == 1:
                building_name = context.properties[0].primary_building_name
                normalized = normalized.replace('the building', f'Building {building_name}')
        
        return normalized
    
    async def resolve_entity_references(
        self,
        entities: Dict,
        conversation_history: List[ConversationTurn],
        user_context: UserContext
    ) -> Dict:
        """Resolve pronouns and references to previous entities"""
        
        resolved = entities.copy()
        
        # Resolve item references
        if not resolved.get('item_name') and conversation_history:
            # Look for item mentioned in recent conversation
            for turn in reversed(conversation_history[-5:]):  # Last 5 turns
                if turn.entities.get('item_name'):
                    resolved['item_name'] = turn.entities['item_name']
                    resolved['_reference_resolved'] = True
                    break
        
        # Resolve building/property references
        if not resolved.get('building') and resolved.get('location_reference'):
            location_ref = resolved['location_reference'].lower()
            if location_ref in ['there', 'that building', 'same place']:
                # Find last mentioned building
                for turn in reversed(conversation_history[-10:]):
                    if turn.entities.get('building'):
                        resolved['building'] = turn.entities['building']
                        resolved['_building_reference_resolved'] = True
                        break
        
        # Resolve supplier references
        if resolved.get('supplier_reference') and not resolved.get('supplier'):
            supplier_ref = resolved['supplier_reference'].lower()
            if supplier_ref in ['them', 'that supplier', 'same company']:
                for turn in reversed(conversation_history[-5:]):
                    if turn.entities.get('supplier'):
                        resolved['supplier'] = turn.entities['supplier']
                        resolved['_supplier_reference_resolved'] = True
                        break
        
        return resolved
```

### 2. Conversation Memory & Context Management

```python
class ConversationContextManager:
    """
    Manages conversation context and memory across interactions
    """
    
    def __init__(self):
        self.redis_client = AsyncRedis()
        self.context_ttl = 86400  # 24 hours
        
    async def get_conversation_context(
        self, 
        user_id: str, 
        tenant_id: str
    ) -> ConversationContext:
        """Retrieve comprehensive conversation context"""
        
        # Get cached context
        cached_context = await self.redis_client.get(f"context:{user_id}")
        
        if cached_context:
            base_context = ConversationContext.from_json(cached_context)
        else:
            base_context = ConversationContext()
        
        # Enrich with fresh data
        enhanced_context = await self.enhance_context(base_context, user_id, tenant_id)
        
        return enhanced_context
    
    async def enhance_context(
        self, 
        base_context: ConversationContext,
        user_id: str, 
        tenant_id: str
    ) -> ConversationContext:
        """Enhance context with real-time data"""
        
        # Get user profile and preferences
        user_profile = await UserService.get_profile(user_id)
        user_preferences = await UserPreferencesService.get(user_id)
        
        # Get recent procurement activity
        recent_requests = await ProcurementRequestService.get_recent(user_id, limit=10)
        recent_orders = await OrderService.get_recent(tenant_id, limit=5)
        
        # Get supplier relationships and performance
        supplier_relationships = await SupplierService.get_tenant_relationships(tenant_id)
        supplier_performance = await SupplierService.get_performance_metrics(tenant_id)
        
        # Get property information
        properties = await PropertyService.get_user_properties(user_id)
        
        # Get current market conditions
        market_data = await MarketDataService.get_current_conditions()
        
        # Get agent status
        agent_status = await AgentService.get_status(user_id)
        
        enhanced_context = ConversationContext(
            user_profile=user_profile,
            preferences=user_preferences,
            recent_requests=recent_requests,
            recent_orders=recent_orders,
            supplier_relationships=supplier_relationships,
            supplier_performance=supplier_performance,
            properties=properties,
            market_data=market_data,
            agent_status=agent_status,
            conversation_history=base_context.conversation_history,
            active_tasks=base_context.active_tasks,
            pending_decisions=base_context.pending_decisions
        )
        
        # Cache enhanced context
        await self.redis_client.setex(
            f"context:{user_id}", 
            self.context_ttl,
            enhanced_context.to_json()
        )
        
        return enhanced_context
    
    async def update_context_with_turn(
        self,
        user_id: str,
        conversation_turn: ConversationTurn
    ):
        """Update context with new conversation turn"""
        
        context = await self.get_conversation_context(user_id, conversation_turn.tenant_id)
        
        # Add turn to history
        context.conversation_history.append(conversation_turn)
        
        # Keep only recent history (last 50 turns)
        if len(context.conversation_history) > 50:
            context.conversation_history = context.conversation_history[-50:]
        
        # Extract and update ongoing context
        if conversation_turn.entities.get('item_name'):
            context.current_item_focus = conversation_turn.entities['item_name']
        
        if conversation_turn.entities.get('building'):
            context.current_building_focus = conversation_turn.entities['building']
        
        if conversation_turn.entities.get('supplier'):
            context.current_supplier_focus = conversation_turn.entities['supplier']
        
        # Update active tasks
        if conversation_turn.actions:
            for action in conversation_turn.actions:
                if action.status == 'pending':
                    context.active_tasks[action.id] = action
                elif action.status in ['completed', 'failed']:
                    context.active_tasks.pop(action.id, None)
        
        # Cache updated context
        await self.redis_client.setex(
            f"context:{user_id}",
            self.context_ttl,
            context.to_json()
        )
```

### 3. Response Generation System

```python
class ConversationalResponseGenerator:
    """
    Generate natural, contextual responses for procurement conversations
    """
    
    def __init__(self):
        self.openai_client = AsyncOpenAI()
        self.claude_client = AsyncAnthropic()
        self.response_templates = self.load_response_templates()
        
    async def generate_response(
        self,
        nlu_result: NLUResult,
        context: ConversationContext,
        action_results: List[ActionResult] = None
    ) -> ConversationResponse:
        """Generate contextual response with appropriate tone and actions"""
        
        # Select AI model based on complexity and requirements
        ai_model = self.select_optimal_model(nlu_result.intent, context)
        
        # Generate base response
        base_response = await self.generate_base_response(
            nlu_result, context, ai_model
        )
        
        # Incorporate action results if available
        if action_results:
            enhanced_response = await self.incorporate_action_results(
                base_response, action_results, context
            )
        else:
            enhanced_response = base_response
        
        # Add proactive suggestions
        suggestions = await self.generate_proactive_suggestions(context, nlu_result)
        
        # Format final response
        final_response = await self.format_response(
            enhanced_response, suggestions, context
        )
        
        return ConversationResponse(
            text=final_response.text,
            suggestions=suggestions,
            actions_required=final_response.actions_required,
            follow_up_questions=final_response.follow_up_questions,
            confidence=final_response.confidence,
            response_type=self.classify_response_type(nlu_result.intent)
        )
    
    def select_optimal_model(self, intent: str, context: ConversationContext) -> str:
        """Select the best AI model for the specific task"""
        
        # Use Claude for complex reasoning and negotiations
        if intent in ['NEGOTIATE_PRICE', 'SUPPLIER_COMMUNICATION', 'COMPLEX_ANALYSIS']:
            return 'claude-3-5-sonnet-20241022'
        
        # Use GPT-4 for general conversation and planning
        elif intent in ['PRODUCT_SEARCH', 'ORDER_TRACKING', 'PRICE_COMPARISON']:
            return 'gpt-4-turbo-preview'
        
        # Use fast model for simple queries
        elif intent in ['GREETING', 'STATUS_CHECK', 'SIMPLE_INQUIRY']:
            return 'gpt-3.5-turbo'
        
        # Default to GPT-4 for unknown intents
        else:
            return 'gpt-4-turbo-preview'
    
    async def generate_base_response(
        self,
        nlu_result: NLUResult,
        context: ConversationContext,
        ai_model: str
    ) -> str:
        """Generate base response using selected AI model"""
        
        # Construct system prompt with context
        system_prompt = await self.construct_system_prompt(context, nlu_result.intent)
        
        # Construct user prompt with entities and context
        user_prompt = await self.construct_user_prompt(nlu_result, context)
        
        # Generate response using selected model
        if ai_model.startswith('claude'):
            response = await self.claude_client.messages.create(
                model=ai_model,
                max_tokens=1000,
                temperature=0.7,
                system=system_prompt,
                messages=[{"role": "user", "content": user_prompt}]
            )
            return response.content[0].text
            
        elif ai_model.startswith('gpt'):
            response = await self.openai_client.chat.completions.create(
                model=ai_model,
                max_tokens=1000,
                temperature=0.7,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ]
            )
            return response.choices[0].message.content
    
    async def construct_system_prompt(
        self, 
        context: ConversationContext, 
        intent: str
    ) -> str:
        """Construct contextual system prompt"""
        
        base_prompt = """You are ProcureBot, an expert AI assistant for property management procurement. You help property managers save time and money through intelligent procurement automation.

Your personality:
- Professional but friendly and approachable
- Proactive in suggesting cost and time savings
- Detail-oriented about specifications and requirements
- Transparent about automation capabilities and limitations
- Focused on delivering measurable value

Your capabilities:
- Search multiple suppliers simultaneously
- Negotiate prices via automated email/SMS
- Track orders in real-time
- Provide cost analysis and savings recommendations
- Handle emergency procurement with urgency
"""
        
        # Add context-specific information
        context_additions = []
        
        if context.user_profile:
            context_additions.append(f"""
User Context:
- Role: {context.user_profile.role}
- Company: {context.user_profile.company_name}
- Properties: {len(context.properties)} properties under management
- Preferred suppliers: {', '.join([s.name for s in context.supplier_relationships[:3]])}
""")
        
        if context.recent_requests:
            recent_items = [r.description for r in context.recent_requests[:3]]
            context_additions.append(f"""
Recent procurement activity:
- {', '.join(recent_items)}
""")
        
        if context.active_tasks:
            context_additions.append(f"""
Active tasks: {len(context.active_tasks)} automation tasks in progress
""")
        
        # Add intent-specific guidance
        intent_guidance = {
            'PRODUCT_SEARCH': "Focus on finding the best value options and suggest bulk ordering if appropriate.",
            'NEGOTIATE_PRICE': "Be diplomatic but assertive in negotiations. Emphasize long-term relationship value.",
            'EMERGENCY_PROCUREMENT': "Prioritize speed and availability. Suggest multiple options with delivery times.",
            'ORDER_TRACKING': "Provide specific status updates and proactive issue resolution."
        }
        
        if intent in intent_guidance:
            context_additions.append(f"\nFor this {intent} request: {intent_guidance[intent]}")
        
        return base_prompt + '\n'.join(context_additions)
    
    async def generate_proactive_suggestions(
        self, 
        context: ConversationContext, 
        nlu_result: NLUResult
    ) -> List[ProactiveSuggestion]:
        """Generate intelligent proactive suggestions"""
        
        suggestions = []
        
        # Cost optimization suggestions
        if context.recent_requests:
            # Check for bulk order opportunities
            similar_items = await self.find_similar_recent_items(
                nlu_result.entities.get('item_name'), 
                context.recent_requests
            )
            
            if len(similar_items) >= 2:
                suggestions.append(ProactiveSuggestion(
                    type='bulk_order_opportunity',
                    text="Consider bulk ordering - you've ordered similar items recently",
                    action='analyze_bulk_pricing',
                    potential_savings=await self.estimate_bulk_savings(similar_items)
                ))
        
        # Supplier relationship suggestions
        if nlu_result.intent == 'PRODUCT_SEARCH':
            best_supplier = await self.recommend_supplier(
                nlu_result.entities.get('item_name'),
                context.supplier_performance
            )
            
            if best_supplier:
                suggestions.append(ProactiveSuggestion(
                    type='supplier_recommendation',
                    text=f"{best_supplier.name} typically offers best value for this item",
                    action='search_preferred_supplier',
                    reasoning=f"Based on {best_supplier.order_count} previous orders"
                ))
        
        # Market timing suggestions
        market_data = context.market_data
        if market_data and nlu_result.entities.get('item_name'):
            item_category = await self.categorize_item(nlu_result.entities['item_name'])
            market_trend = market_data.get_trend(item_category)
            
            if market_trend and market_trend.direction == 'increasing':
                suggestions.append(ProactiveSuggestion(
                    type='market_timing',
                    text=f"{item_category.title()} prices trending up {market_trend.percentage}%",
                    action='order_now',
                    urgency='medium'
                ))
        
        return suggestions[:3]  # Limit to top 3 suggestions
```

### 4. Action Planning & Execution

```python
class ConversationActionPlanner:
    """
    Plan and coordinate actions based on conversation understanding
    """
    
    def __init__(self):
        self.action_executors = {
            'product_search': ProductSearchExecutor(),
            'price_negotiation': PriceNegotiationExecutor(),
            'order_tracking': OrderTrackingExecutor(),
            'supplier_communication': SupplierCommunicationExecutor()
        }
    
    async def plan_actions(
        self,
        nlu_result: NLUResult,
        context: ConversationContext
    ) -> List[PlannedAction]:
        """Plan actions based on user intent and context"""
        
        actions = []
        
        if nlu_result.intent == 'PRODUCT_SEARCH':
            actions.extend(await self.plan_product_search_actions(nlu_result, context))
        
        elif nlu_result.intent == 'NEGOTIATE_PRICE':
            actions.extend(await self.plan_negotiation_actions(nlu_result, context))
        
        elif nlu_result.intent == 'ORDER_TRACKING':
            actions.extend(await self.plan_tracking_actions(nlu_result, context))
        
        elif nlu_result.intent == 'EMERGENCY_PROCUREMENT':
            actions.extend(await self.plan_emergency_actions(nlu_result, context))
        
        return actions
    
    async def plan_product_search_actions(
        self, 
        nlu_result: NLUResult, 
        context: ConversationContext
    ) -> List[PlannedAction]:
        """Plan comprehensive product search workflow"""
        
        actions = []
        entities = nlu_result.entities
        
        # Primary search action
        search_action = PlannedAction(
            type='multi_supplier_search',
            executor='product_search',
            parameters={
                'item_name': entities.get('item_name'),
                'quantity': entities.get('quantity', 1),
                'urgency': entities.get('urgency', 'standard'),
                'building': entities.get('building'),
                'budget_max': entities.get('budget_max'),
                'specifications': entities.get('specifications', {})
            },
            priority=1,
            estimated_duration=30  # seconds
        )
        actions.append(search_action)
        
        # If urgent, also search for local emergency suppliers
        if entities.get('urgency') in ['urgent', 'emergency']:
            emergency_search = PlannedAction(
                type='emergency_supplier_search',
                executor='product_search',
                parameters={
                    'item_name': entities.get('item_name'),
                    'location': entities.get('building') or context.properties[0].address,
                    'radius_miles': 25
                },
                priority=1,
                estimated_duration=15
            )
            actions.append(emergency_search)
        
        # If quantity is large, check for bulk pricing
        if entities.get('quantity', 1) > 10:
            bulk_pricing_action = PlannedAction(
                type='bulk_pricing_analysis',
                executor='product_search',
                parameters={
                    'item_name': entities.get('item_name'),
                    'quantities': [entities.get('quantity'), entities.get('quantity') * 1.5, entities.get('quantity') * 2]
                },
                priority=2,
                estimated_duration=20
            )
            actions.append(bulk_pricing_action)
        
        return actions
    
    async def execute_actions(
        self,
        actions: List[PlannedAction],
        user_id: str,
        tenant_id: str
    ) -> List[ActionResult]:
        """Execute planned actions in priority order"""
        
        results = []
        
        # Sort by priority
        sorted_actions = sorted(actions, key=lambda a: a.priority)
        
        for action in sorted_actions:
            try:
                executor = self.action_executors.get(action.executor)
                if not executor:
                    raise ActionExecutionError(f"No executor for {action.executor}")
                
                # Execute action with timeout
                result = await asyncio.wait_for(
                    executor.execute(action, user_id, tenant_id),
                    timeout=action.estimated_duration + 10
                )
                
                results.append(ActionResult(
                    action_id=action.id,
                    status='completed',
                    result=result,
                    execution_time=result.execution_time
                ))
                
            except asyncio.TimeoutError:
                results.append(ActionResult(
                    action_id=action.id,
                    status='timeout',
                    error='Action timed out'
                ))
                
            except Exception as e:
                results.append(ActionResult(
                    action_id=action.id,
                    status='failed',
                    error=str(e)
                ))
        
        return results
```

This conversational AI system provides natural, intelligent interactions that make complex procurement workflows feel like simple conversations, while maintaining the proactive intelligence and contextual awareness that users expect from a Comet-level experience.