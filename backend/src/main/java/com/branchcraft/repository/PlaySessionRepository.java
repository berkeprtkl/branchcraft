package com.branchcraft.repository;

import com.branchcraft.entity.PlaySession;
import com.branchcraft.entity.SessionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.Optional;
import java.util.UUID;

public interface PlaySessionRepository extends JpaRepository<PlaySession, UUID> {

    @Query("SELECT ps FROM PlaySession ps JOIN FETCH ps.story LEFT JOIN FETCH ps.currentNode LEFT JOIN FETCH ps.reachedEndingNode WHERE ps.id = :id")
    Optional<PlaySession> findByIdWithDetails(@Param("id") UUID id);

    long countByStoryIdAndStatusIn(UUID storyId, Collection<SessionStatus> statuses);

    long countByStoryIdAndReachedEndingNodeId(UUID storyId, UUID reachedEndingNodeId);
}
