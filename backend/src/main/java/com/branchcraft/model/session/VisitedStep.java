package com.branchcraft.model.session;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;
import java.util.UUID;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record VisitedStep(
        UUID nodeId,
        String nodeTitle,
        UUID viaEdgeId,
        String viaEdgeLabel,
        Instant visitedAt
) {
}
