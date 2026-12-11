package com.branchcraft.service.validation;

import java.util.List;
import java.util.UUID;

public record ValidationIssue(
        ValidationIssueType type,
        List<UUID> nodeIds,
        String message
) {
}
