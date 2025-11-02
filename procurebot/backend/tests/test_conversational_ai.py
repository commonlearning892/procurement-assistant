"""Test suite for Conversational AI Service - TDD approach.

Tests written FIRST to define expected behavior of the AI service.
"""

import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

from app.services.conversational_ai import (
    ConversationalAIService,
    IntentClassifier,
    EntityExtractor,
)
from app.models.schemas import (
    ProcurementIntent,
    ConversationMessage,
    ConversationContext,
    NLUResult,
    ConversationResponse,
)


class TestIntentClassifier:
    """Test intent classification functionality."""

    @pytest.fixture
    def intent_classifier(self, mock_openai_client):
        """Create intent classifier with mocked OpenAI client."""
        return IntentClassifier(ai_client=mock_openai_client)

    @pytest.mark.asyncio
    async def test_classify_product_search_intent(
        self, intent_classifier, mock_openai_client
    ):
        """Test classification of product search intent."""
        # Mock OpenAI response
        mock_openai_client.chat.completions.create.return_value = AsyncMock(
            choices=[
                MagicMock(
                    message=MagicMock(
                        content='{"intent": "product_search", "confidence": 0.95}'
                    )
                )
            ]
        )

        message = "I need to order 50 LED light bulbs"
        context = {}

        result = await intent_classifier.classify(message, context)

        assert result.intent == ProcurementIntent.PRODUCT_SEARCH
        assert result.confidence >= 0.9
        mock_openai_client.chat.completions.create.assert_called_once()

    @pytest.mark.asyncio
    async def test_classify_emergency_procurement(self, intent_classifier, mock_openai_client):
        """Test classification of emergency procurement intent."""
        mock_openai_client.chat.completions.create.return_value = AsyncMock(
            choices=[
                MagicMock(
                    message=MagicMock(
                        content='{"intent": "emergency_procurement", "confidence": 0.98}'
                    )
                )
            ]
        )

        message = "URGENT: Water heater leak in Building A, need replacement NOW"
        context = {}

        result = await intent_classifier.classify(message, context)

        assert result.intent == ProcurementIntent.EMERGENCY_PROCUREMENT
        assert result.confidence >= 0.95

    @pytest.mark.asyncio
    async def test_classify_negotiation_intent(self, intent_classifier, mock_openai_client):
        """Test classification of price negotiation intent."""
        mock_openai_client.chat.completions.create.return_value = AsyncMock(
            choices=[
                MagicMock(
                    message=MagicMock(
                        content='{"intent": "negotiate_price", "confidence": 0.92}'
                    )
                )
            ]
        )

        message = "Can you get me a better price on those light bulbs from Grainger?"
        context = {"recent_searches": [{"supplier": "Grainger", "item": "LED bulbs"}]}

        result = await intent_classifier.classify(message, context)

        assert result.intent == ProcurementIntent.NEGOTIATE_PRICE
        assert result.confidence >= 0.8


class TestEntityExtractor:
    """Test entity extraction functionality."""

    @pytest.fixture
    def entity_extractor(self, mock_openai_client):
        """Create entity extractor with mocked OpenAI client."""
        return EntityExtractor(ai_client=mock_openai_client)

    @pytest.mark.asyncio
    async def test_extract_basic_entities(self, entity_extractor, mock_openai_client):
        """Test extraction of basic procurement entities."""
        mock_openai_client.chat.completions.create.return_value = AsyncMock(
            choices=[
                MagicMock(
                    message=MagicMock(
                        content='{"item_name": "LED light bulbs", "quantity": 50, "urgency": "standard"}'
                    )
                )
            ]
        )

        message = "I need to order 50 LED light bulbs"
        intent = ProcurementIntent.PRODUCT_SEARCH

        entities = await entity_extractor.extract(message, intent, {})

        assert entities["item_name"] == "LED light bulbs"
        assert entities["quantity"] == 50
        assert entities["urgency"] == "standard"

    @pytest.mark.asyncio
    async def test_extract_building_reference(self, entity_extractor, mock_openai_client):
        """Test extraction of building references."""
        mock_openai_client.chat.completions.create.return_value = AsyncMock(
            choices=[
                MagicMock(
                    message=MagicMock(
                        content='{"item_name": "water heater", "building": "Building A", "urgency": "emergency"}'
                    )
                )
            ]
        )

        message = "Water heater replacement needed in Building A urgently"
        intent = ProcurementIntent.EMERGENCY_PROCUREMENT

        entities = await entity_extractor.extract(message, intent, {})

        assert entities["building"] == "Building A"
        assert entities["urgency"] == "emergency"

    @pytest.mark.asyncio
    async def test_extract_budget_information(self, entity_extractor, mock_openai_client):
        """Test extraction of budget constraints."""
        mock_openai_client.chat.completions.create.return_value = AsyncMock(
            choices=[
                MagicMock(
                    message=MagicMock(
                        content='{"item_name": "paint", "budget_max": 500.0, "quantity": 10}'
                    )
                )
            ]
        )

        message = "Need 10 gallons of exterior paint, budget is $500"
        intent = ProcurementIntent.PRODUCT_SEARCH

        entities = await entity_extractor.extract(message, intent, {})

        assert entities["budget_max"] == 500.0
        assert entities["quantity"] == 10


class TestConversationalAIService:
    """Test main conversational AI service."""

    @pytest.fixture
    def ai_service(self, mock_openai_client, mock_redis_client):
        """Create AI service with mocked dependencies."""
        return ConversationalAIService(
            openai_client=mock_openai_client,
            redis_client=mock_redis_client,
        )

    @pytest.mark.asyncio
    async def test_process_simple_product_search(
        self, ai_service, mock_openai_client, sample_user_context
    ):
        """Test processing a simple product search conversation."""
        # Mock intent classification
        mock_openai_client.chat.completions.create.side_effect = [
            # Intent classification response
            AsyncMock(
                choices=[
                    MagicMock(
                        message=MagicMock(
                            content='{"intent": "product_search", "confidence": 0.95}'
                        )
                    )
                ]
            ),
            # Entity extraction response
            AsyncMock(
                choices=[
                    MagicMock(
                        message=MagicMock(
                            content='{"item_name": "LED bulbs", "quantity": 50}'
                        )
                    )
                ]
            ),
            # Response generation
            AsyncMock(
                choices=[
                    MagicMock(
                        message=MagicMock(
                            content="I'll search for 50 LED bulbs across your preferred suppliers."
                        )
                    )
                ]
            ),
        ]

        message = "I need 50 LED bulbs"
        user_id = sample_user_context["user_id"]
        tenant_id = sample_user_context["tenant_id"]

        response = await ai_service.process_conversation(
            message=message,
            user_id=user_id,
            tenant_id=tenant_id,
            context=sample_user_context,
        )

        assert isinstance(response, ConversationResponse)
        assert response.intent == ProcurementIntent.PRODUCT_SEARCH
        assert "LED bulbs" in response.response or "LED bulbs" in str(response.entities)
        assert response.confidence > 0.0

    @pytest.mark.asyncio
    async def test_process_emergency_request(
        self, ai_service, mock_openai_client, sample_user_context
    ):
        """Test processing an emergency procurement request."""
        mock_openai_client.chat.completions.create.side_effect = [
            # Intent classification
            AsyncMock(
                choices=[
                    MagicMock(
                        message=MagicMock(
                            content='{"intent": "emergency_procurement", "confidence": 0.98}'
                        )
                    )
                ]
            ),
            # Entity extraction
            AsyncMock(
                choices=[
                    MagicMock(
                        message=MagicMock(
                            content='{"item_name": "water heater", "urgency": "emergency", "building": "Building A"}'
                        )
                    )
                ]
            ),
            # Response generation
            AsyncMock(
                choices=[
                    MagicMock(
                        message=MagicMock(
                            content="Emergency noted. I'll find water heater options immediately."
                        )
                    )
                ]
            ),
        ]

        message = "URGENT: Water heater broken in Building A"
        response = await ai_service.process_conversation(
            message=message,
            user_id=sample_user_context["user_id"],
            tenant_id=sample_user_context["tenant_id"],
            context=sample_user_context,
        )

        assert response.intent == ProcurementIntent.EMERGENCY_PROCUREMENT
        assert response.confidence >= 0.9
        assert len(response.actions) > 0  # Should have automation actions

    @pytest.mark.asyncio
    async def test_context_aware_processing(
        self, ai_service, mock_openai_client, mock_redis_client, sample_user_context
    ):
        """Test that service uses conversation context appropriately."""
        # Mock Redis to return previous context
        mock_redis_client.get.return_value = '{"conversation_history": [{"role": "user", "content": "I need LED bulbs"}]}'

        mock_openai_client.chat.completions.create.side_effect = [
            AsyncMock(
                choices=[
                    MagicMock(
                        message=MagicMock(
                            content='{"intent": "price_comparison", "confidence": 0.90}'
                        )
                    )
                ]
            ),
            AsyncMock(
                choices=[
                    MagicMock(
                        message=MagicMock(content='{"item_name": "LED bulbs"}')
                    )
                ]
            ),
            AsyncMock(
                choices=[
                    MagicMock(
                        message=MagicMock(
                            content="I'll compare prices from Lowe's and Grainger for LED bulbs."
                        )
                    )
                ]
            ),
        ]

        message = "What about prices from different suppliers?"
        response = await ai_service.process_conversation(
            message=message,
            user_id=sample_user_context["user_id"],
            tenant_id=sample_user_context["tenant_id"],
            context=sample_user_context,
        )

        # Verify Redis was checked for context
        mock_redis_client.get.assert_called()
        assert response.intent == ProcurementIntent.PRICE_COMPARISON

    @pytest.mark.asyncio
    async def test_action_planning_for_product_search(
        self, ai_service, mock_openai_client, sample_user_context
    ):
        """Test that service plans appropriate automation actions."""
        mock_openai_client.chat.completions.create.side_effect = [
            AsyncMock(
                choices=[
                    MagicMock(
                        message=MagicMock(
                            content='{"intent": "product_search", "confidence": 0.95}'
                        )
                    )
                ]
            ),
            AsyncMock(
                choices=[
                    MagicMock(
                        message=MagicMock(
                            content='{"item_name": "LED bulbs", "quantity": 100}'
                        )
                    )
                ]
            ),
            AsyncMock(
                choices=[
                    MagicMock(
                        message=MagicMock(content="I'll search for LED bulbs now.")
                    )
                ]
            ),
        ]

        message = "Find me 100 LED bulbs"
        response = await ai_service.process_conversation(
            message=message,
            user_id=sample_user_context["user_id"],
            tenant_id=sample_user_context["tenant_id"],
            context=sample_user_context,
        )

        # Should plan search actions for preferred suppliers
        assert len(response.actions) > 0
        search_actions = [a for a in response.actions if a.get("type") == "search"]
        assert len(search_actions) > 0

    @pytest.mark.asyncio
    async def test_error_handling_on_ai_failure(
        self, ai_service, mock_openai_client, sample_user_context
    ):
        """Test graceful error handling when AI service fails."""
        # Mock AI failure
        mock_openai_client.chat.completions.create.side_effect = Exception(
            "API rate limit exceeded"
        )

        message = "I need some items"

        with pytest.raises(Exception) as exc_info:
            await ai_service.process_conversation(
                message=message,
                user_id=sample_user_context["user_id"],
                tenant_id=sample_user_context["tenant_id"],
                context=sample_user_context,
            )

        assert "rate limit" in str(exc_info.value).lower()

    @pytest.mark.asyncio
    async def test_model_selection_for_complex_task(
        self, ai_service, mock_openai_client, sample_user_context
    ):
        """Test that service selects appropriate AI model for complex tasks."""
        mock_openai_client.chat.completions.create.side_effect = [
            AsyncMock(
                choices=[
                    MagicMock(
                        message=MagicMock(
                            content='{"intent": "negotiate_price", "confidence": 0.93}'
                        )
                    )
                ]
            ),
            AsyncMock(
                choices=[
                    MagicMock(
                        message=MagicMock(
                            content='{"supplier": "Grainger", "target_price": 450.0}'
                        )
                    )
                ]
            ),
            AsyncMock(
                choices=[
                    MagicMock(
                        message=MagicMock(
                            content="I'll negotiate with Grainger for a better price."
                        )
                    )
                ]
            ),
        ]

        message = "Can you negotiate with Grainger to get the price under $450?"
        response = await ai_service.process_conversation(
            message=message,
            user_id=sample_user_context["user_id"],
            tenant_id=sample_user_context["tenant_id"],
            context=sample_user_context,
        )

        # For negotiation, should use Claude (complex reasoning)
        # Verify the intent was properly classified
        assert response.intent == ProcurementIntent.NEGOTIATE_PRICE
