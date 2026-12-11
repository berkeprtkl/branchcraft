package com.branchcraft.service.rule;

import com.branchcraft.model.rule.RuleCondition;
import com.branchcraft.model.rule.RuleEffect;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class RuleEngineService {

    /**
     * Evaluates all conditions on an edge using AND logic.
     * Both the Story Player UI (to show locked choices with reasons)
     * and the Backend choice endpoint (to prevent bypassing locked choices) call this method.
     */
    public ConditionEvaluationResult evaluateConditions(
            List<RuleCondition> conditions,
            Map<String, Integer> currentStats,
            List<String> currentInventory
    ) {
        if (conditions == null || conditions.isEmpty()) {
            return ConditionEvaluationResult.unlockedResult();
        }

        Map<String, Integer> safeStats = currentStats != null ? currentStats : Map.of();
        List<String> safeInventory = currentInventory != null ? currentInventory : List.of();
        List<String> unmetReasons = new ArrayList<>();

        for (RuleCondition condition : conditions) {
            if (!isConditionMet(condition, safeStats, safeInventory)) {
                unmetReasons.add(formatUnmetReason(condition, safeStats));
            }
        }

        return new ConditionEvaluationResult(unmetReasons.isEmpty(), List.copyOf(unmetReasons));
    }

    /**
     * Applies all effects sequentially on defensive copies of stats and inventory,
     * and checks whether the character is DEFEATED (hp <= 0).
     */
    public EffectExecutionResult applyEffects(
            List<RuleEffect> effects,
            Map<String, Integer> currentStats,
            List<String> currentInventory
    ) {
        Map<String, Integer> nextStats = currentStats != null
                ? new LinkedHashMap<>(currentStats)
                : new LinkedHashMap<>();
        List<String> nextInventory = currentInventory != null
                ? new ArrayList<>(currentInventory)
                : new ArrayList<>();

        if (effects != null) {
            for (RuleEffect effect : effects) {
                applySingleEffect(effect, nextStats, nextInventory);
            }
        }

        boolean defeated = isCharacterDefeated(nextStats);
        return new EffectExecutionResult(nextStats, nextInventory, defeated);
    }

    // =========================================================================
    // KODA TEMAS #1 — SENİN TAMAMLAYACAĞIN ÇEKİRDEK KURAL METOTLARI (3 ADET)
    // =========================================================================

    boolean isConditionMet(RuleCondition condition, Map<String, Integer> stats, List<String> inventory) {
        if (condition == null || condition.key() == null || condition.operator() == null) {
            return true;
        }
        int actual = stats.getOrDefault(condition.key(), 0);
        int expected = condition.value() != null ? condition.value() : 0;

        return switch (condition.operator()) {
            case GTE -> actual >= expected;
            case LTE -> actual <= expected;
            case EQ -> actual == expected;
            case HAS_ITEM -> inventory.contains(condition.key());
            case LACKS_ITEM -> !inventory.contains(condition.key());
        };
    }

    void applySingleEffect(RuleEffect effect, Map<String, Integer> stats, List<String> inventory) {
        if (effect == null || effect.key() == null || effect.operation() == null) {
            return;
        }
        String key = effect.key();
        int current = stats.getOrDefault(key, 0);
        int amount = effect.value() != null ? effect.value() : 0;

        switch (effect.operation()) {
            case ADD -> {
                int next = current + amount;
                if ("hp".equals(key) && stats.containsKey("maxHp")) {
                    next = Math.min(next, stats.get("maxHp"));
                }
                stats.put(key, Math.max(0, next));
            }
            case SUBTRACT -> stats.put(key, Math.max(0, current - amount));
            case SET -> {
                int next = Math.max(0, amount);
                if ("hp".equals(key) && stats.containsKey("maxHp")) {
                    next = Math.min(next, stats.get("maxHp"));
                }
                stats.put(key, next);
            }
            case ADD_ITEM -> {
                if (!inventory.contains(key)) {
                    inventory.add(key);
                }
            }
            case REMOVE_ITEM -> inventory.remove(key);
        }
    }

    boolean isCharacterDefeated(Map<String, Integer> stats) {
        return stats.containsKey("hp") && stats.get("hp") <= 0;
    }

    // =========================================================================

    private String formatUnmetReason(RuleCondition condition, Map<String, Integer> stats) {
        boolean en = "en".equalsIgnoreCase(LocaleContextHolder.getLocale().getLanguage());
        return switch (condition.operator()) {
            case GTE, LTE, EQ -> {
                int current = stats.getOrDefault(condition.key(), 0);
                yield en
                        ? String.format("Requires %s %s %d (Current: %d)",
                        condition.key(), condition.operator().getSymbol(), condition.value(), current)
                        : String.format("Gereken %s %s %d (Mevcut: %d)",
                        condition.key(), condition.operator().getSymbol(), condition.value(), current);
            }
            case HAS_ITEM -> (en ? "Required item: " : "Gereken eşya: ") + condition.key();
            case LACKS_ITEM -> (en ? "Cannot carry item: " : "Bu eşyayı taşırken seçilemez: ") + condition.key();
        };
    }
}
