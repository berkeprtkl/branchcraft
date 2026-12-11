package com.branchcraft.dto.player;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record StartSessionRequest(
        @NotNull(message = "storyId zorunludur") UUID storyId
) {
}
