package com.branchcraft.dto.player;

import com.branchcraft.model.rule.RuleEffect;

import java.util.List;
import java.util.UUID;

public record PlayerChoiceDto(
        UUID edgeId,
        String label,
        boolean unlocked,
        List<String> unmetReasons,
        List<RuleEffect> effects
) {
}
