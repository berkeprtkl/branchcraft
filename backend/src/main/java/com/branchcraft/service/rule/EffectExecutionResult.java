package com.branchcraft.service.rule;

import java.util.List;
import java.util.Map;

/**
 * Result of executing all effects on a chosen story edge.
 *
 * @param updatedStats     new player stats map after applying effects
 * @param updatedInventory new player inventory list after applying effects
 * @param defeated         true if player's "hp" stat exists and dropped to 0 or below
 */
public record EffectExecutionResult(
        Map<String, Integer> updatedStats,
        List<String> updatedInventory,
        boolean defeated
) {
}
