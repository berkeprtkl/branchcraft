package com.branchcraft.model.rule;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Simple flat JSON effect object.
 * Examples:
 * - {"key": "hp", "operation": "SUBTRACT", "value": 20}
 * - {"key": "gold", "operation": "ADD", "value": 15}
 * - {"key": "pasli_anahtar", "operation": "ADD_ITEM"}
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record RuleEffect(
        String key,
        EffectOperation operation,
        Integer value
) {
    public static RuleEffect stat(String key, EffectOperation operation, int value) {
        return new RuleEffect(key, operation, value);
    }

    public static RuleEffect item(String itemKey, EffectOperation operation) {
        return new RuleEffect(itemKey, operation, null);
    }
}
