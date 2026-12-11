package com.branchcraft.dto.studio;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public record StoryGraphDto(
        UUID id,
        String title,
        String description,
        Map<String, Integer> initialStats,
        List<String> initialInventory,
        Instant updatedAt,
        List<StoryNodeDto> nodes,
        List<StoryEdgeDto> edges
) {
}
