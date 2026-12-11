package com.branchcraft.dto.player;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record MakeChoiceRequest(
        @NotNull(message = "edgeId zorunludur") UUID edgeId
) {
}
