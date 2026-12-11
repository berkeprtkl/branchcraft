package com.branchcraft.dto.player;

import com.branchcraft.entity.SessionStatus;
import com.branchcraft.model.session.VisitedStep;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public record PlaySessionStateDto(
        UUID sessionId,
        UUID storyId,
        String storyTitle,
        SessionStatus status,
        Map<String, Integer> stats,
        List<String> inventory,
        CurrentSceneDto currentScene,
        List<PlayerChoiceDto> choices,
        List<VisitedStep> visitedPath,
        EndingStatsDto endingStats,
        Instant startedAt,
        Instant completedAt
) {
}
