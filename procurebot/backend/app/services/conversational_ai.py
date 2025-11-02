"""Conversational AI Service - Natural language processing for procurement.

Implements multi-model AI routing (OpenAI GPT-4 + Claude 3.5) with
context-aware conversation handling.
"""

import json
import logging
from typing import Dict, List, Optional, Any
from uuid import UUID
from datetime import datetime

from app.models.schemas import (
    ProcurementIntent,
    ConversationMessage,
    ConversationContext,
    NLUResult,
    ConversationResponse,
)


logger = logging.getLogger(__name__)


class IntentClassifier:
    """Classifies user intent from natural language messages."""

    def __init__(self, ai_client):
        self.ai_client = ai_client
        self.intent_examples = {
            ProcurementIntent.PRODUCT_SEARCH: [
                "I need to order",
                "Find me",
                "Search for",
                "Looking for",
            ],
            ProcurementIntent.EMERGENCY_PROCUREMENT: [
                "URGENT",
                "emergency",
                "broken",
                "leak",
                "NOW",
            ],
            ProcurementIntent.NEGOTIATE_PRICE: [
                "better price",
                "negotiate",
                "discount",
                "lower cost",
            ],
            ProcurementIntent.ORDER_TRACKING: [
                "track order",
                "where is my order",
                "order status",
            ],
        }

    async def classify(
        self, message: str, context: Dict, conversation_history: Optional[List] = None
    ) -> NLUResult:
        """Classify intent using AI model."""
        try:
            # Build classification prompt
            prompt = self._build_classification_prompt(message, context, conversation_history)

            # Call AI model with JSON mode
            response = await self.ai_client.chat.completions.create(
                model="gpt-4-turbo-preview",
                messages=[
                    {
                        "role": "system",
                        "content": "You are an intent classifier for procurement conversations. "
                        "You must respond with ONLY valid JSON containing 'intent' and 'confidence' fields. "
                        "Do not include any other text.",
                    },
                    {"role": "user", "content": prompt},
                ],
                response_format={"type": "json_object"},
                temperature=0.3,
                max_tokens=150,
            )

            # Parse response
            result_text = response.choices[0].message.content
            logger.info(f"Intent classification response: {result_text}")
            result_data = json.loads(result_text)

            intent = ProcurementIntent(result_data["intent"])
            confidence = float(result_data["confidence"])

            return NLUResult(
                intent=intent,
                confidence=confidence,
                entities={},
                processed_message=message.lower().strip(),
            )

        except json.JSONDecodeError as e:
            logger.error(f"Intent classification JSON parse failed: {e}. Response: {result_text if 'result_text' in locals() else 'No response'}")
            # Return default intent
            return NLUResult(
                intent=ProcurementIntent.PRODUCT_SEARCH,
                confidence=0.5,
                entities={},
                processed_message=message.lower().strip(),
            )
        except Exception as e:
            logger.error(f"Intent classification failed: {e}")
            # Return default intent
            return NLUResult(
                intent=ProcurementIntent.PRODUCT_SEARCH,
                confidence=0.5,
                entities={},
                processed_message=message.lower().strip(),
            )

    def _build_classification_prompt(
        self, message: str, context: Dict, conversation_history: Optional[List]
    ) -> str:
        """Build prompt for intent classification."""
        prompt = f"Classify the intent of this message:\n\n'{message}'\n\n"
        prompt += "Valid intents:\n"
        for intent in ProcurementIntent:
            prompt += f"- {intent.value}\n"

        if conversation_history:
            prompt += f"\nRecent conversation context: {conversation_history[-2:]}"

        return prompt


class EntityExtractor:
    """Extracts structured entities from natural language."""

    def __init__(self, ai_client):
        self.ai_client = ai_client

    async def extract(
        self,
        message: str,
        intent: ProcurementIntent,
        context: Dict,
        conversation_history: Optional[List] = None,
    ) -> Dict[str, Any]:
        """Extract entities relevant to the intent."""
        try:
            # Build extraction prompt
            prompt = self._build_extraction_prompt(message, intent, context)

            # Call AI model with JSON mode
            response = await self.ai_client.chat.completions.create(
                model="gpt-4-turbo-preview",
                messages=[
                    {
                        "role": "system",
                        "content": "You are an entity extractor for procurement. "
                        "You must respond with ONLY valid JSON containing extracted entities. "
                        "Do not include any other text.",
                    },
                    {"role": "user", "content": prompt},
                ],
                response_format={"type": "json_object"},
                temperature=0.2,
                max_tokens=300,
            )

            # Parse response
            result_text = response.choices[0].message.content
            logger.info(f"Entity extraction response: {result_text}")
            entities = json.loads(result_text)

            return entities

        except Exception as e:
            logger.error(f"Entity extraction failed: {e}")
            return {}

    def _build_extraction_prompt(
        self, message: str, intent: ProcurementIntent, context: Dict
    ) -> str:
        """Build prompt for entity extraction."""
        prompt = f"Extract entities from: '{message}'\n\nIntent: {intent.value}\n\n"
        prompt += "Extract these entities if present:\n"
        prompt += "- item_name (string)\n"
        prompt += "- quantity (number)\n"
        prompt += "- building (string)\n"
        prompt += "- urgency (low/standard/high/urgent/emergency)\n"
        prompt += "- budget_max (number)\n"
        prompt += "- supplier (string)\n"
        prompt += "- target_price (number)\n"

        return prompt


class ConversationalAIService:
    """Main conversational AI service for procurement platform."""

    def __init__(
        self,
        openai_client=None,
        anthropic_client=None,
        redis_client=None,
    ):
        self.openai_client = openai_client
        self.anthropic_client = anthropic_client
        self.redis_client = redis_client

        self.intent_classifier = IntentClassifier(openai_client)
        self.entity_extractor = EntityExtractor(openai_client)

    async def process_conversation(
        self,
        message: str,
        user_id: str,
        tenant_id: str,
        context: Optional[Dict] = None,
    ) -> ConversationResponse:
        """Process user message and generate contextual response with actions."""
        try:
            # Get conversation context
            conversation_context = await self._get_conversation_context(
                user_id, tenant_id
            )

            # Classify intent
            nlu_result = await self.intent_classifier.classify(
                message, context or {}, conversation_context.conversation_history
            )

            # Extract entities
            entities = await self.entity_extractor.extract(
                message,
                nlu_result.intent,
                context or {},
                conversation_context.conversation_history,
            )

            # Generate response
            response_text = await self._generate_response(
                message, nlu_result.intent, entities, context or {}
            )

            # Plan actions
            actions = await self._plan_actions(nlu_result.intent, entities, context or {})

            # Generate suggestions
            suggestions = await self._generate_suggestions(
                nlu_result.intent, entities, context or {}
            )

            # Store conversation turn
            await self._store_conversation_turn(
                user_id, tenant_id, message, response_text, nlu_result, entities
            )

            return ConversationResponse(
                response=response_text,
                intent=nlu_result.intent,
                entities=entities,
                actions=actions,
                suggestions=suggestions,
                confidence=nlu_result.confidence,
            )

        except Exception as e:
            logger.error(f"Conversation processing failed: {e}")
            raise

    async def _get_conversation_context(
        self, user_id: str, tenant_id: str
    ) -> ConversationContext:
        """Retrieve conversation context from cache."""
        # Convert string IDs to UUIDs, or use dummy UUIDs if invalid
        try:
            user_uuid = UUID(user_id)
        except (ValueError, AttributeError):
            # Use a deterministic UUID based on the string
            import hashlib
            user_uuid = UUID(hashlib.md5(user_id.encode()).hexdigest())
        
        try:
            tenant_uuid = UUID(tenant_id)
        except (ValueError, AttributeError):
            import hashlib
            tenant_uuid = UUID(hashlib.md5(tenant_id.encode()).hexdigest())
        
        if not self.redis_client:
            return ConversationContext(
                user_id=user_uuid,
                tenant_id=tenant_uuid,
                conversation_history=[],
            )

        # Try to get from Redis
        cached = await self.redis_client.get(f"context:{user_id}")
        if cached:
            data = json.loads(cached)
            return ConversationContext(
                user_id=user_uuid,
                tenant_id=tenant_uuid,
                conversation_history=[
                    ConversationMessage(**msg) for msg in data.get("conversation_history", [])
                ],
                current_item_focus=data.get("current_item_focus"),
                current_building_focus=data.get("current_building_focus"),
            )

        return ConversationContext(
            user_id=user_uuid,
            tenant_id=tenant_uuid,
            conversation_history=[],
        )

    async def _generate_response(
        self, message: str, intent: ProcurementIntent, entities: Dict, context: Dict
    ) -> str:
        """Generate natural language response."""
        try:
            # Select appropriate model
            model = self._select_model(intent)

            # Build response generation prompt
            prompt = self._build_response_prompt(message, intent, entities, context)

            # Generate response
            response = await self.openai_client.chat.completions.create(
                model=model,
                messages=[
                    {
                        "role": "system",
                        "content": "You are a helpful procurement assistant. "
                        "Be concise, professional, and action-oriented.",
                    },
                    {"role": "user", "content": prompt},
                ],
                temperature=0.7,
                max_tokens=200,
            )

            return response.choices[0].message.content.strip()

        except Exception as e:
            logger.error(f"Response generation failed: {e}")
            return "I understand your request and I'm working on it."

    def _select_model(self, intent: ProcurementIntent) -> str:
        """Select appropriate AI model based on intent complexity."""
        # Use Claude for complex reasoning (if available)
        complex_intents = [
            ProcurementIntent.NEGOTIATE_PRICE,
            ProcurementIntent.COMPLEX_ANALYSIS,
        ]

        if intent in complex_intents and self.anthropic_client:
            return "claude-3-sonnet-20240229"

        # Use GPT-4 for most tasks
        return "gpt-4-turbo-preview"

    def _build_response_prompt(
        self, message: str, intent: ProcurementIntent, entities: Dict, context: Dict
    ) -> str:
        """Build prompt for response generation."""
        prompt = f"User message: '{message}'\n"
        prompt += f"Intent: {intent.value}\n"
        prompt += f"Entities: {json.dumps(entities)}\n\n"
        prompt += "Generate a helpful, concise response."

        return prompt

    async def _plan_actions(
        self, intent: ProcurementIntent, entities: Dict, context: Dict
    ) -> List[Dict]:
        """Plan automation actions based on intent and entities."""
        actions = []

        if intent == ProcurementIntent.PRODUCT_SEARCH:
            # Plan supplier search actions
            suppliers = context.get("preferences", {}).get("preferred_suppliers", ["lowes", "grainger"])

            if "item_name" in entities:
                actions.append({
                    "type": "search",
                    "suppliers": suppliers,
                    "item": entities["item_name"],
                    "quantity": entities.get("quantity"),
                })

        elif intent == ProcurementIntent.EMERGENCY_PROCUREMENT:
            # Priority search with all suppliers
            actions.append({
                "type": "emergency_search",
                "priority": "urgent",
                "item": entities.get("item_name"),
                "building": entities.get("building"),
            })

        elif intent == ProcurementIntent.NEGOTIATE_PRICE:
            # Plan negotiation action
            actions.append({
                "type": "negotiate",
                "supplier": entities.get("supplier"),
                "target_price": entities.get("target_price"),
            })

        return actions

    async def _generate_suggestions(
        self, intent: ProcurementIntent, entities: Dict, context: Dict
    ) -> List[str]:
        """Generate proactive suggestions."""
        suggestions = []

        if intent == ProcurementIntent.PRODUCT_SEARCH:
            quantity = entities.get("quantity", 0)
            if quantity > 100:
                suggestions.append("Consider bulk pricing for orders over 100 units")

        return suggestions

    async def _store_conversation_turn(
        self,
        user_id: str,
        tenant_id: str,
        message: str,
        response: str,
        nlu_result: NLUResult,
        entities: Dict,
    ):
        """Store conversation turn in cache."""
        if not self.redis_client:
            return

        # Get current context
        context = await self._get_conversation_context(user_id, tenant_id)

        # Add new messages
        context.conversation_history.extend([
            ConversationMessage(
                role="user",
                content=message,
                entities=entities,
                intent=nlu_result.intent.value,
                confidence=nlu_result.confidence,
            ),
            ConversationMessage(role="assistant", content=response),
        ])

        # Keep only recent history (last 50 turns)
        if len(context.conversation_history) > 50:
            context.conversation_history = context.conversation_history[-50:]

        # Store in Redis
        context_data = {
            "conversation_history": [
                {
                    "role": msg.role,
                    "content": msg.content,
                    "timestamp": msg.timestamp.isoformat(),
                    "entities": msg.entities,
                    "intent": msg.intent,
                    "confidence": msg.confidence,
                }
                for msg in context.conversation_history
            ],
            "current_item_focus": context.current_item_focus,
            "current_building_focus": context.current_building_focus,
        }

        await self.redis_client.setex(
            f"context:{user_id}", 86400, json.dumps(context_data)  # 24 hour TTL
        )
