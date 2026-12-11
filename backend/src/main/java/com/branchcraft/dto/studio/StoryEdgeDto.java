package com.branchcraft.dto.studio;

import com.branchcraft.model.rule.RuleCondition;
import com.branchcraft.model.rule.RuleEffect;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

public record StoryEdgeDto(
        UUID id,
        @NotNull UUID sourceNodeId,
        @NotNull UUID targetNodeId,
        @NotBlank @Size(max = 255) String label,
        int displayOrder,
        List<RuleCondition> conditions,
        List<RuleEffect> effects
) {
}
