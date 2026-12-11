package com.branchcraft.dto.studio;

import com.branchcraft.entity.NodeType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record StoryNodeDto(
        UUID id,
        @NotNull NodeType nodeType,
        @NotBlank @Size(max = 150) String title,
        @NotNull @Size(max = 20000) String content,
        double posX,
        double posY
) {
}
