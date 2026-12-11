package com.branchcraft.model.rule;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Simple flat JSON condition object.
 * Examples:
 * - {"key": "gold", "operator": ">=", "value": 10}
 * - {"key": "pasli_anahtar", "operator": "HAS_ITEM"}
 * - {"key": "lanet_izi", "operator": "LACKS_ITEM"}
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record RuleCondition(
        String key,
        ConditionOperator operator,
        Integer value
) {
    public static RuleCondition stat(String key, ConditionOperator operator, int value) {
        return new RuleCondition(key, operator, value);
    }

    public static RuleCondition item(String itemKey, ConditionOperator operator) {
        return new RuleCondition(itemKey, operator, null);
    }
}
