package com.branchcraft.service.rule;

import com.branchcraft.model.rule.ConditionOperator;
import com.branchcraft.model.rule.EffectOperation;
import com.branchcraft.model.rule.RuleCondition;
import com.branchcraft.model.rule.RuleEffect;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RuleEngineServiceTest {

    private RuleEngineService ruleEngine;

    @BeforeEach
    void setUp() {
        ruleEngine = new RuleEngineService();
    }

    @Test
    @DisplayName("Tüm sayısal (>=, <=, ==) ve envanter (HAS_ITEM, LACKS_ITEM) koşulları sağlandığında seçim açık olmalı")
    void shouldUnlockWhenAllConditionsAreMet() {
        Map<String, Integer> stats = Map.of("gold", 15, "hp", 80, "karma", 0);
        List<String> inventory = List.of("pasli_anahtar", "mesale");

        List<RuleCondition> conditions = List.of(
                RuleCondition.stat("gold", ConditionOperator.GTE, 10),
                RuleCondition.stat("hp", ConditionOperator.LTE, 80),
                RuleCondition.stat("karma", ConditionOperator.EQ, 0),
                RuleCondition.item("pasli_anahtar", ConditionOperator.HAS_ITEM),
                RuleCondition.item("lanet_muhru", ConditionOperator.LACKS_ITEM)
        );

        ConditionEvaluationResult result = ruleEngine.evaluateConditions(conditions, stats, inventory);

        assertTrue(result.unlocked());
        assertTrue(result.unmetReasons().isEmpty());
    }

    @Test
    @DisplayName("Sağlanmayan koşullar seçimi kilitlemeli ve tüm eksik şartları listelemeli")
    void shouldLockAndReportReasonsWhenConditionsFail() {
        Map<String, Integer> stats = Map.of("gold", 5);
        List<String> inventory = List.of("lanet_muhru");

        List<RuleCondition> conditions = List.of(
                RuleCondition.stat("gold", ConditionOperator.GTE, 10),
                RuleCondition.item("pasli_anahtar", ConditionOperator.HAS_ITEM),
                RuleCondition.item("lanet_muhru", ConditionOperator.LACKS_ITEM)
        );

        ConditionEvaluationResult result = ruleEngine.evaluateConditions(conditions, stats, inventory);

        assertFalse(result.unlocked());
        assertEquals(3, result.unmetReasons().size());
    }

    @Test
    @DisplayName("ADD etkisi maxHp sınırını aşmamalı, ADD_ITEM aynı eşyayı ikinci kez eklememeli")
    void shouldClampHpToMaxHpAndAvoidDuplicateItems() {
        Map<String, Integer> stats = Map.of("hp", 85, "maxHp", 100, "gold", 10);
        List<String> inventory = List.of("mesale");

        List<RuleEffect> effects = List.of(
                RuleEffect.stat("hp", EffectOperation.ADD, 30),
                RuleEffect.stat("gold", EffectOperation.ADD, 15),
                RuleEffect.item("mesale", EffectOperation.ADD_ITEM),
                RuleEffect.item("pasli_anahtar", EffectOperation.ADD_ITEM)
        );

        EffectExecutionResult result = ruleEngine.applyEffects(effects, stats, inventory);

        assertEquals(100, result.updatedStats().get("hp"));
        assertEquals(25, result.updatedStats().get("gold"));
        assertEquals(List.of("mesale", "pasli_anahtar"), result.updatedInventory());
        assertFalse(result.defeated());
    }

    @Test
    @DisplayName("SUBTRACT etkisi HP'yi 0'a düşürdüğünde negatif olmamalı ve DEFEATED tetiklenmeli")
    void shouldClampAtZeroAndTriggerDefeatedWhenHpReachesZero() {
        Map<String, Integer> stats = Map.of("hp", 15, "gold", 5);
        List<String> inventory = List.of("pasli_anahtar", "mesale");

        List<RuleEffect> effects = List.of(
                RuleEffect.stat("hp", EffectOperation.SUBTRACT, 25),
                RuleEffect.stat("gold", EffectOperation.SUBTRACT, 10),
                RuleEffect.item("pasli_anahtar", EffectOperation.REMOVE_ITEM)
        );

        EffectExecutionResult result = ruleEngine.applyEffects(effects, stats, inventory);

        assertEquals(0, result.updatedStats().get("hp"));
        assertEquals(0, result.updatedStats().get("gold"));
        assertEquals(List.of("mesale"), result.updatedInventory());
        assertTrue(result.defeated());
    }

    @Test
    @DisplayName("HP statı hiç kullanılmayan saf metin hikayelerinde DEFEATED tetiklenmemeli")
    void shouldNotTriggerDefeatedWhenStoryDoesNotUseHpStat() {
        Map<String, Integer> stats = Map.of("reputation", 0);
        EffectExecutionResult result = ruleEngine.applyEffects(
                List.of(RuleEffect.stat("reputation", EffectOperation.SET, 0)),
                stats,
                List.of()
        );

        assertFalse(result.defeated());
    }
}
