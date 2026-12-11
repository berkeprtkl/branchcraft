package com.branchcraft.repository;

import com.branchcraft.entity.NodeType;
import com.branchcraft.entity.StoryNode;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface StoryNodeRepository extends JpaRepository<StoryNode, UUID> {
    List<StoryNode> findByStoryId(UUID storyId);

    List<StoryNode> findByStoryIdAndNodeType(UUID storyId, NodeType nodeType);

    Optional<StoryNode> findFirstByStoryIdAndNodeType(UUID storyId, NodeType nodeType);

    long countByStoryId(UUID storyId);

    void deleteByStoryId(UUID storyId);
}
