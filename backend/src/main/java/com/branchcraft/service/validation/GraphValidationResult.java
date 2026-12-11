package com.branchcraft.service.validation;

import java.util.List;
import java.util.Set;
import java.util.UUID;

public record GraphValidationResult(
        boolean valid,
        int totalNodes,
        int totalEdges,
        Set<UUID> invalidNodeIds,
        List<ValidationIssue> issues
) {
}
