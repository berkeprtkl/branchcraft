package com.branchcraft.dto.player;

import java.util.List;
import java.util.UUID;

public record EndingStatsDto(
        UUID reachedEndingNodeId,
        String reachedEndingTitle,
        long reachedCount,
        long totalCompletedSessions,
        double percentage,
        String summaryText,
        List<EndingBreakdownDto> allEndings
) {
}
