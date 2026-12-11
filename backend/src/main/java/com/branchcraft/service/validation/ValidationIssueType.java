package com.branchcraft.service.validation;

public enum ValidationIssueType {
    MISSING_START,
    MULTIPLE_STARTS,
    MISSING_ENDING,
    UNREACHABLE_NODE,
    DEAD_END,
    TRAP_CYCLE
}
