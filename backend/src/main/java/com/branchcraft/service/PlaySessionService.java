package com.branchcraft.service;

import com.branchcraft.dto.player.CurrentSceneDto;
import com.branchcraft.dto.player.EndingBreakdownDto;
import com.branchcraft.dto.player.EndingStatsDto;
import com.branchcraft.dto.player.PlaySessionStateDto;
import com.branchcraft.dto.player.PlayerChoiceDto;
import com.branchcraft.entity.NodeType;
import com.branchcraft.entity.PlaySession;
import com.branchcraft.entity.SessionStatus;
import com.branchcraft.entity.Story;
import com.branchcraft.entity.StoryEdge;
import com.branchcraft.entity.StoryNode;
import com.branchcraft.exception.ResourceNotFoundException;
import com.branchcraft.exception.RuleViolationException;
import com.branchcraft.model.session.VisitedStep;
import com.branchcraft.repository.PlaySessionRepository;
import com.branchcraft.repository.StoryEdgeRepository;
import com.branchcraft.repository.StoryNodeRepository;
import com.branchcraft.repository.StoryRepository;
import com.branchcraft.service.rule.ConditionEvaluationResult;
import com.branchcraft.service.rule.EffectExecutionResult;
import com.branchcraft.service.rule.RuleEngineService;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class PlaySessionService {

    private final StoryRepository storyRepository;
    private final StoryNodeRepository storyNodeRepository;
    private final StoryEdgeRepository storyEdgeRepository;
    private final PlaySessionRepository playSessionRepository;
    private final RuleEngineService ruleEngineService;

    public PlaySessionService(
            StoryRepository storyRepository,
            StoryNodeRepository storyNodeRepository,
            StoryEdgeRepository storyEdgeRepository,
            PlaySessionRepository playSessionRepository,
            RuleEngineService ruleEngineService
    ) {
        this.storyRepository = storyRepository;
        this.storyNodeRepository = storyNodeRepository;
        this.storyEdgeRepository = storyEdgeRepository;
        this.playSessionRepository = playSessionRepository;
        this.ruleEngineService = ruleEngineService;
    }

    @Transactional
    public PlaySessionStateDto startSession(UUID storyId) {
        Story story = storyRepository.findById(storyId)
                .orElseThrow(() -> new ResourceNotFoundException("Hikaye bulunamadı: " + storyId));

        List<StoryNode> startNodes = storyNodeRepository.findByStoryIdAndNodeType(storyId, NodeType.START);
        if (startNodes.isEmpty()) {
            throw new RuleViolationException("Bu hikayede Başlangıç (START) sahnesi bulunmuyor.");
        }
        if (startNodes.size() > 1) {
            throw new RuleViolationException(
                    "Bu hikayede birden fazla START sahnesi var. Lütfen önce Yazar Stüdyosu'nda doğrulayın."
            );
        }

        StoryNode startNode = startNodes.get(0);
        Instant now = Instant.now();

        PlaySession session = new PlaySession();
        session.setStory(story);
        session.setCurrentNode(startNode);
        session.setStats(new LinkedHashMap<>(story.getInitialStats()));
        session.setInventory(new ArrayList<>(story.getInitialInventory()));
        session.setVisitedPath(List.of(
                new VisitedStep(startNode.getId(), startNode.getTitle(), null, null, now)
        ));

        EffectExecutionResult initialCheck = ruleEngineService.applyEffects(
                List.of(), session.getStats(), session.getInventory()
        );
        if (initialCheck.defeated()) {
            session.setStatus(SessionStatus.DEFEATED);
            session.setCompletedAt(now);
        } else {
            session.setStatus(SessionStatus.IN_PROGRESS);
        }

        session = playSessionRepository.saveAndFlush(session);
        return buildSessionStateDto(session);
    }

    @Transactional(readOnly = true)
    public PlaySessionStateDto getSession(UUID sessionId) {
        PlaySession session = playSessionRepository.findByIdWithDetails(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Oyun oturumu bulunamadı: " + sessionId));

        if (session.getCurrentNode() == null) {
            throw new ResourceNotFoundException("Oturumun bulunduğu sahne silinmiş; lütfen yeni oyun başlatın.");
        }

        return buildSessionStateDto(session);
    }

    @Transactional
    public PlaySessionStateDto makeChoice(UUID sessionId, UUID edgeId) {
        PlaySession session = playSessionRepository.findByIdWithDetails(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Oyun oturumu bulunamadı: " + sessionId));

        if (session.getStatus() != SessionStatus.IN_PROGRESS) {
            throw new RuleViolationException("Bu oyun oturumu zaten tamamlanmış (" + session.getStatus() + ").");
        }

        if (session.getCurrentNode() == null) {
            throw new RuleViolationException("Mevcut sahne bulunamadı; lütfen yeni bir oturum başlatın.");
        }

        StoryEdge chosenEdge = storyEdgeRepository.findByIdWithNodes(edgeId)
                .orElseThrow(() -> new ResourceNotFoundException("Seçim bulunamadı: " + edgeId));

        if (!chosenEdge.getSourceNode().getId().equals(session.getCurrentNode().getId())) {
            throw new RuleViolationException("Bu seçim oyuncunun şu an bulunduğu sahneye ait değil.");
        }

        // Backend tarafında kilit / koşul doğrulaması (güvenlik & tutarlılık)
        ConditionEvaluationResult conditionEval = ruleEngineService.evaluateConditions(
                chosenEdge.getConditions(),
                session.getStats(),
                session.getInventory()
        );
        if (!conditionEval.unlocked()) {
            throw new RuleViolationException("Bu seçeneğin şartları karşılanmıyor!", conditionEval.unmetReasons());
        }

        // Etkileri uygula
        EffectExecutionResult effectResult = ruleEngineService.applyEffects(
                chosenEdge.getEffects(),
                session.getStats(),
                session.getInventory()
        );

        StoryNode nextNode = chosenEdge.getTargetNode();
        Instant now = Instant.now();

        List<VisitedStep> updatedPath = new ArrayList<>(session.getVisitedPath());
        updatedPath.add(new VisitedStep(
                nextNode.getId(),
                nextNode.getTitle(),
                chosenEdge.getId(),
                chosenEdge.getLabel(),
                now
        ));

        session.setStats(new LinkedHashMap<>(effectResult.updatedStats()));
        session.setInventory(new ArrayList<>(effectResult.updatedInventory()));
        session.setCurrentNode(nextNode);
        session.setVisitedPath(updatedPath);

        if (effectResult.defeated()) {
            session.setStatus(SessionStatus.DEFEATED);
            session.setCompletedAt(now);
        } else if (nextNode.getNodeType() == NodeType.ENDING) {
            session.setStatus(SessionStatus.COMPLETED);
            session.setReachedEndingNode(nextNode);
            session.setCompletedAt(now);
        }

        session = playSessionRepository.saveAndFlush(session);
        return buildSessionStateDto(session);
    }

    private PlaySessionStateDto buildSessionStateDto(PlaySession session) {
        StoryNode currentNode = session.getCurrentNode();
        CurrentSceneDto sceneDto = new CurrentSceneDto(
                currentNode.getId(),
                currentNode.getNodeType(),
                currentNode.getTitle(),
                currentNode.getContent()
        );

        List<PlayerChoiceDto> choices = List.of();
        if (session.getStatus() == SessionStatus.IN_PROGRESS) {
            List<StoryEdge> outgoingEdges = storyEdgeRepository.findBySourceNodeIdWithTarget(currentNode.getId());
            choices = outgoingEdges.stream()
                    .map(edge -> {
                        ConditionEvaluationResult eval = ruleEngineService.evaluateConditions(
                                edge.getConditions(),
                                session.getStats(),
                                session.getInventory()
                        );
                        return new PlayerChoiceDto(
                                edge.getId(),
                                edge.getLabel(),
                                eval.unlocked(),
                                eval.unmetReasons(),
                                edge.getEffects()
                        );
                    })
                    .toList();
        }

        EndingStatsDto endingStats = null;
        if (session.getStatus() == SessionStatus.COMPLETED && session.getReachedEndingNode() != null) {
            endingStats = computeEndingStats(session.getStory().getId(), session.getReachedEndingNode());
        }

        return new PlaySessionStateDto(
                session.getId(),
                session.getStory().getId(),
                session.getStory().getTitle(),
                session.getStatus(),
                session.getStats(),
                session.getInventory(),
                sceneDto,
                choices,
                session.getVisitedPath(),
                endingStats,
                session.getStartedAt(),
                session.getCompletedAt()
        );
    }

    private EndingStatsDto computeEndingStats(UUID storyId, StoryNode reachedEnding) {
        long totalCompleted = playSessionRepository.countByStoryIdAndStatusIn(
                storyId, List.of(SessionStatus.COMPLETED)
        );
        List<StoryNode> allEndingNodes = storyNodeRepository.findByStoryIdAndNodeType(storyId, NodeType.ENDING);

        List<EndingBreakdownDto> breakdown = allEndingNodes.stream()
                .map(ending -> {
                    long count = playSessionRepository.countByStoryIdAndReachedEndingNodeId(storyId, ending.getId());
                    double pct = totalCompleted > 0
                            ? Math.round((count * 1000.0) / totalCompleted) / 10.0
                            : 0.0;
                    return new EndingBreakdownDto(
                            ending.getId(),
                            ending.getTitle(),
                            count,
                            pct,
                            ending.getId().equals(reachedEnding.getId())
                    );
                })
                .toList();

        long reachedCount = playSessionRepository.countByStoryIdAndReachedEndingNodeId(
                storyId, reachedEnding.getId()
        );
        double percentage = totalCompleted > 0
                ? Math.round((reachedCount * 1000.0) / totalCompleted) / 10.0
                : 100.0;

        String formattedPct = (percentage == Math.floor(percentage))
                ? String.format(Locale.ROOT, "%.0f", percentage)
                : String.format(Locale.ROOT, "%.1f", percentage);

        boolean en = "en".equalsIgnoreCase(LocaleContextHolder.getLocale().getLanguage());
        String summaryText = en
                ? String.format("%s%% of players reached this ending", formattedPct)
                : String.format("Oyuncuların %%%s'i bu sona ulaştı", formattedPct);

        return new EndingStatsDto(
                reachedEnding.getId(),
                reachedEnding.getTitle(),
                reachedCount,
                totalCompleted,
                percentage,
                summaryText,
                breakdown
        );
    }
}
