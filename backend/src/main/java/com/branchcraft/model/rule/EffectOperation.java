package com.branchcraft.model.rule;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

import java.util.Locale;

public enum EffectOperation {
    ADD("ADD"),
    SUBTRACT("SUBTRACT"),
    SET("SET"),
    ADD_ITEM("ADD_ITEM"),
    REMOVE_ITEM("REMOVE_ITEM");

    private final String code;

    EffectOperation(String code) {
        this.code = code;
    }

    @JsonValue
    public String getCode() {
        return code;
    }

    public boolean isStatOperation() {
        return this == ADD || this == SUBTRACT || this == SET;
    }

    public boolean isInventoryOperation() {
        return this == ADD_ITEM || this == REMOVE_ITEM;
    }

    @JsonCreator
    public static EffectOperation fromJson(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Effect operation cannot be empty");
        }
        String normalized = raw.trim().toUpperCase(Locale.ROOT);
        return switch (normalized) {
            case "ADD", "ADD_STAT", "+" -> ADD;
            case "SUBTRACT", "SUBTRACT_STAT", "-" -> SUBTRACT;
            case "SET", "SET_STAT", "=" -> SET;
            case "ADD_ITEM" -> ADD_ITEM;
            case "REMOVE_ITEM" -> REMOVE_ITEM;
            default -> throw new IllegalArgumentException("Unsupported effect operation: " + raw);
        };
    }
}
