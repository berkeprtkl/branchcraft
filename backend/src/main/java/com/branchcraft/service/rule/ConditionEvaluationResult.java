package com.branchcraft.service.rule;

import java.util.List;

/**
 * Result of evaluating all conditions on a story edge (choice).
 *
 * @param unlocked     true only if ALL conditions are met (AND logic)
 * @param unmetReasons human-readable explanations for each failed condition
 */
public record ConditionEvaluationResult(
        boolean unlocked,
        List<String> unmetReasons
) {
    public static ConditionEvaluationResult unlockedResult() {
        return new ConditionEvaluationResult(true, List.of());
    }
}
