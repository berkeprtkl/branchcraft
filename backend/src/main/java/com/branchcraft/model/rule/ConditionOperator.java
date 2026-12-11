package com.branchcraft.model.rule;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

import java.util.Locale;

public enum ConditionOperator {
    GTE(">="),
    LTE("<="),
    EQ("=="),
    HAS_ITEM("HAS_ITEM"),
    LACKS_ITEM("LACKS_ITEM");

    private final String symbol;

    ConditionOperator(String symbol) {
        this.symbol = symbol;
    }

    @JsonValue
    public String getSymbol() {
        return symbol;
    }

    public boolean isStatComparison() {
        return this == GTE || this == LTE || this == EQ;
    }

    public boolean isInventoryCheck() {
        return this == HAS_ITEM || this == LACKS_ITEM;
    }

    @JsonCreator
    public static ConditionOperator fromJson(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Condition operator cannot be empty");
        }
        String normalized = raw.trim().toUpperCase(Locale.ROOT);
        return switch (normalized) {
            case ">=", "GTE" -> GTE;
            case "<=", "LTE" -> LTE;
            case "==", "=", "EQ" -> EQ;
            case "HAS_ITEM" -> HAS_ITEM;
            case "LACKS_ITEM" -> LACKS_ITEM;
            default -> throw new IllegalArgumentException("Unsupported condition operator: " + raw);
        };
    }
}
