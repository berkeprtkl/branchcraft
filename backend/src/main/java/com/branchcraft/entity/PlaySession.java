package com.branchcraft.entity;

import com.branchcraft.model.session.VisitedStep;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(
        name = "play_sessions",
        indexes = {
                @Index(name = "idx_play_sessions_story_status", columnList = "story_id, status"),
                @Index(name = "idx_play_sessions_ending_node", columnList = "story_id, reached_ending_node_id")
        }
)
public class PlaySession {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "story_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Story story;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "current_node_id")
    @OnDelete(action = OnDeleteAction.SET_NULL)
    private StoryNode currentNode;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private Map<String, Integer> stats = new LinkedHashMap<>();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private List<String> inventory = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "visited_path", nullable = false, columnDefinition = "jsonb")
    private List<VisitedStep> visitedPath = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SessionStatus status = SessionStatus.IN_PROGRESS;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reached_ending_node_id")
    @OnDelete(action = OnDeleteAction.SET_NULL)
    private StoryNode reachedEndingNode;

    @Column(name = "started_at", nullable = false, updatable = false)
    private Instant startedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    public PlaySession() {
    }

    @PrePersist
    protected void onCreate() {
        if (this.id == null) {
            this.id = UUID.randomUUID();
        }
        if (this.startedAt == null) {
            this.startedAt = Instant.now();
        }
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public Story getStory() {
        return story;
    }

    public void setStory(Story story) {
        this.story = story;
    }

    public StoryNode getCurrentNode() {
        return currentNode;
    }

    public void setCurrentNode(StoryNode currentNode) {
        this.currentNode = currentNode;
    }

    public Map<String, Integer> getStats() {
        return stats;
    }

    public void setStats(Map<String, Integer> stats) {
        this.stats = stats != null ? stats : new LinkedHashMap<>();
    }

    public List<String> getInventory() {
        return inventory;
    }

    public void setInventory(List<String> inventory) {
        this.inventory = inventory != null ? inventory : new ArrayList<>();
    }

    public List<VisitedStep> getVisitedPath() {
        return visitedPath;
    }

    public void setVisitedPath(List<VisitedStep> visitedPath) {
        this.visitedPath = visitedPath != null ? visitedPath : new ArrayList<>();
    }

    public SessionStatus getStatus() {
        return status;
    }

    public void setStatus(SessionStatus status) {
        this.status = status;
    }

    public StoryNode getReachedEndingNode() {
        return reachedEndingNode;
    }

    public void setReachedEndingNode(StoryNode reachedEndingNode) {
        this.reachedEndingNode = reachedEndingNode;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(Instant completedAt) {
        this.completedAt = completedAt;
    }
}
