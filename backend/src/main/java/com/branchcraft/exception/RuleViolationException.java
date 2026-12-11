package com.branchcraft.exception;

import java.util.List;

public class RuleViolationException extends RuntimeException {

    private final List<String> details;

    public RuleViolationException(String message) {
        this(message, List.of());
    }

    public RuleViolationException(String message, List<String> details) {
        super(message);
        this.details = details != null ? List.copyOf(details) : List.of();
    }

    public List<String> getDetails() {
        return details;
    }
}
