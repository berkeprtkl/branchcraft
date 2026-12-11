package com.branchcraft.dto.player;

import java.util.UUID;

public record EndingBreakdownDto(
        UUID endingNodeId,
        String endingTitle,
        long reachedCount,
        double percentage,
        boolean currentEnding
) {
}
