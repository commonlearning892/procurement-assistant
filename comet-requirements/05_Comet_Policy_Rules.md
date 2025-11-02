# Comet Policy Rules

## Policy Engine Configuration

### Base Policy Rules

```json
{
  "policy_version": "1.0",
  "effective_date": "2025-01-01",
  "rules": {
    "url_allowlist": [
      "*.hdsupplysolutions.com",
      "*.grainger.com",
      "*.lowes.com",
      "*.amazon.com",
      "*.homedepot.com"
    ],
    "url_denylist": [
      "*.admin.*",
      "*/checkout/*",
      "*/cart/*",
      "*/account/payment*",
      "*/internal/*"
    ],
    "allowed_actions": [
      "view_product",
      "search_products",
      "read_price",
      "check_availability",
      "view_specifications",
      "add_to_cart"
    ],
    "forbidden_actions": [
      "bulk_download",
      "harvest_user_data",
      "automated_purchase",
      "crawl_site_map",
      "ddos_attack"
    ]
  }
}
```

### Supplier-Specific Rules

```json
{
  "supplier_policies": {
    "hdsupplysolutions.com": {
      "rate_limit": {
        "requests_per_minute": 20,
        "burst_limit": 5
      },
      "to_specific_rules": {
        "allowed_hours": ["08:00", "20:00"],
        "max_session_duration_minutes": 60,
        "require_user_presence": true
      },
      "selectors": {
        "search_box": "input[name='search']",
        "price": ".price-value",
        "add_to_cart": ".add-to-cart-btn"
      }
    },
    "grainger.com": {
      "rate_limit": {
        "requests_per_minute": 30,
        "burst_limit": 8
      },
      "to_specific_rules": {
        "allowed_hours": ["07:00", "22:00"],
        "max_session_duration_minutes": 90,
        "require_user_presence": true
      },
      "selectors": {
        "search_box": "#searchInput",
        "price": ".product-price",
        "add_to_cart": "#addToCartButton"
      }
    },
    "lowes.com": {
      "rate_limit": {
        "requests_per_minute": 25,
        "burst_limit": 6
      },
      "to_specific_rules": {
        "allowed_hours": ["06:00", "23:00"],
        "max_session_duration_minutes": 75,
        "require_user_presence": true
      },
      "selectors": {
        "search_box": ".search-input",
        "price": ".sr-only + span",
        "add_to_cart": ".add-to-cart"
      }
    }
  }
}
```

### Compliance Rules

```json
{
  "compliance": {
    "data_protection": {
      "pii_redaction": true,
      "log_level": "minimal",
      "data_retention_days": 90,
      "encryption_at_rest": true,
      "encryption_in_transit": true
    },
    "user_consent": {
      "require_explicit_consent": true,
      "consent_logging": true,
      "withdraw_mechanism": "always_available"
    },
    "audit_requirements": {
      "append_only_log": true,
      "tamper_detection": true,
      "compliance_reporting": true,
      "legal_hold_support": true
    }
  }
}
```

### Action Validation Rules

```json
{
  "action_validation": {
    "search_products": {
      "max_results_per_page": 50,
      "require_visible_elements": true,
      "human_like_timing": true
    },
    "read_price": {
      "verify_currency": true,
      "check_stock_status": true,
      "capture_screenshot": false,
      "redact_personal_data": true
    },
    "add_to_cart": {
      "require_user_confirmation": true,
      "log_intent": true,
      "prevent_automatic_checkout": true
    }
  }
}
```

### Error Handling Policies

```json
{
  "error_handling": {
    "anti_bot_detection": {
      "retry_with_delay": true,
      "max_retries": 3,
      "escalate_after": 2,
      "notify_user": true
    },
    "rate_limit_exceeded": {
      "backoff_strategy": "exponential",
      "max_backoff_minutes": 15,
      "user_notification": "immediate"
    },
    "session_expired": {
      "prompt_reauth": true,
      "preserve_context": true,
      "max_reauth_attempts": 3
    },
    "network_errors": {
      "retry_count": 3,
      "retry_delay_seconds": 5,
      "circuit_breaker": true
    }
  }
}
```

### Kill Switch Rules

```json
{
  "kill_switch": {
    "immediate_stop": {
      "halt_all_actions": true,
      "close_browser": false,
      "preserve_session": true
    },
    "user_controls": {
      "hotkey": "Ctrl+Shift+K",
      "ui_button": "always_visible",
      "emergency_stop": true
    },
    "notification": {
      "to_user": "immediate",
      "to_audit_log": "immediate",
      "to_orchestrator": "immediate"
    }
  }
}
```

## Policy Decision Points

### Pre-Action Check

```javascript
async function validateAction(action, context) {
  const policies = await loadPolicies(context.supplier);
  
  // Check URL allowlist
  if (!policies.url_allowlist.some(pattern => 
    matchesPattern(context.url, pattern))) {
    return { approved: false, reason: "URL not in allowlist" };
  }
  
  // Check action permissions
  if (!policies.allowed_actions.includes(action)) {
    return { approved: false, reason: "Action not permitted" };
  }
  
  // Check rate limits
  if (await isRateLimited(context.supplier)) {
    return { approved: false, reason: "Rate limit exceeded" };
  }
  
  // Check ToS compliance
  if (!await checkToSCompliance(context)) {
    return { approved: false, reason: "ToS violation" };
  }
  
  return { approved: true };
}
```

### Dynamic Policy Updates

```json
{
  "policy_management": {
    "hot_reload": true,
    "version_check_interval": 300000,
    "emergency_override": true,
    "rollback_capability": true
  },
  "compliance_monitoring": {
    "real_time_checking": true,
    "violation_threshold": 3,
    "auto_shutdown": true,
    "legal_review_required": false
  }
}
```
