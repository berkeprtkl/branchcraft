package com.branchcraft.dto.player;

import com.branchcraft.entity.NodeType;

import java.util.UUID;

public record CurrentSceneDto(
        UUID nodeId,
        NodeType nodeType,
        String title,
        String content
) {
}
