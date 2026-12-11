package com.branchcraft.dto.studio;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public record StorySummaryDto(
        UUID id,
        String title,
        String description,
        Map<String, Integer> initialStats,
        List<String> initialInventory,
        int nodeCount,
        int edgeCount,
        Instant updatedAt
) {
}
