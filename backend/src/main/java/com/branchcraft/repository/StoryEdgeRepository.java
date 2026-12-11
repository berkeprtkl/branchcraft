package com.branchcraft.repository;

import com.branchcraft.entity.StoryEdge;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface StoryEdgeRepository extends JpaRepository<StoryEdge, UUID> {

    @Query("SELECT e FROM StoryEdge e JOIN FETCH e.sourceNode JOIN FETCH e.targetNode WHERE e.story.id = :storyId ORDER BY e.displayOrder ASC")
    List<StoryEdge> findAllWithNodesByStoryId(@Param("storyId") UUID storyId);

    @Query("SELECT e FROM StoryEdge e JOIN FETCH e.targetNode WHERE e.sourceNode.id = :sourceNodeId ORDER BY e.displayOrder ASC")
    List<StoryEdge> findBySourceNodeIdWithTarget(@Param("sourceNodeId") UUID sourceNodeId);

    @Query("SELECT e FROM StoryEdge e JOIN FETCH e.sourceNode JOIN FETCH e.targetNode WHERE e.id = :edgeId")
    Optional<StoryEdge> findByIdWithNodes(@Param("edgeId") UUID edgeId);

    long countByStoryId(UUID storyId);

    void deleteByStoryId(UUID storyId);
}
