package com.branchcraft.service;

import com.branchcraft.dto.studio.CreateStoryRequest;
import com.branchcraft.dto.studio.SaveStoryGraphRequest;
import com.branchcraft.dto.studio.StoryEdgeDto;
import com.branchcraft.dto.studio.StoryGraphDto;
import com.branchcraft.dto.studio.StoryNodeDto;
import com.branchcraft.dto.studio.StorySummaryDto;
import com.branchcraft.entity.NodeType;
import com.branchcraft.entity.Story;
import com.branchcraft.entity.StoryEdge;
import com.branchcraft.entity.StoryNode;
import com.branchcraft.exception.ResourceNotFoundException;
import com.branchcraft.exception.RuleViolationException;
import com.branchcraft.model.rule.RuleCondition;
import com.branchcraft.model.rule.RuleEffect;
import com.branchcraft.repository.StoryEdgeRepository;
import com.branchcraft.repository.StoryNodeRepository;
import com.branchcraft.repository.StoryRepository;
import com.branchcraft.service.validation.GraphValidationResult;
import com.branchcraft.service.validation.GraphValidationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class StoryStudioService {

    private final StoryRepository storyRepository;
    private final StoryNodeRepository storyNodeRepository;
    private final StoryEdgeRepository storyEdgeRepository;
    private final GraphValidationService graphValidationService;

    public StoryStudioService(
            StoryRepository storyRepository,
            StoryNodeRepository storyNodeRepository,
            StoryEdgeRepository storyEdgeRepository,
            GraphValidationService graphValidationService
    ) {
        this.storyRepository = storyRepository;
        this.storyNodeRepository = storyNodeRepository;
        this.storyEdgeRepository = storyEdgeRepository;
        this.graphValidationService = graphValidationService;
    }

    @Transactional(readOnly = true)
    public List<StorySummaryDto> listStories() {
        return storyRepository.findAllByOrderByUpdatedAtDesc().stream()
                .map(story -> new StorySummaryDto(
                        story.getId(),
                        story.getTitle(),
                        story.getDescription(),
                        story.getInitialStats(),
                        story.getInitialInventory(),
                        (int) storyNodeRepository.countByStoryId(story.getId()),
                        (int) storyEdgeRepository.countByStoryId(story.getId()),
                        story.getUpdatedAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public StoryGraphDto getStoryGraph(UUID storyId) {
        Story story = findStoryOrThrow(storyId);
        List<StoryNode> nodes = storyNodeRepository.findByStoryId(storyId);
        List<StoryEdge> edges = storyEdgeRepository.findAllWithNodesByStoryId(storyId);
        return toGraphDto(story, nodes, edges);
    }

    @Transactional
    public StoryGraphDto createStory(CreateStoryRequest request) {
        Story story = new Story();
        story.setTitle(request.title().trim());
        story.setDescription(request.description() != null ? request.description().trim() : "");

        Map<String, Integer> defaultStats = new LinkedHashMap<>();
        if (request.initialStats() != null && !request.initialStats().isEmpty()) {
            defaultStats.putAll(request.initialStats());
        } else {
            defaultStats.put("hp", 100);
            defaultStats.put("maxHp", 100);
            defaultStats.put("gold", 10);
        }
        story.setInitialStats(defaultStats);
        story.setInitialInventory(
                request.initialInventory() != null ? new ArrayList<>(request.initialInventory()) : new ArrayList<>()
        );
        story = storyRepository.save(story);

        StoryNode startNode = new StoryNode();
        startNode.setStory(story);
        startNode.setNodeType(NodeType.START);
        startNode.setTitle("Başlangıç Sahnesi");
        startNode.setContent("Maceranın başladığı ilk sahne metnini buraya yazın...");
        startNode.setPosX(120);
        startNode.setPosY(220);

        StoryNode endingNode = new StoryNode();
        endingNode.setStory(story);
        endingNode.setNodeType(NodeType.ENDING);
        endingNode.setTitle("Örnek Son");
        endingNode.setContent("Oyuncunun ulaştığı final sahnesi...");
        endingNode.setPosX(620);
        endingNode.setPosY(220);

        List<StoryNode> savedNodes = storyNodeRepository.saveAll(List.of(startNode, endingNode));

        StoryEdge initialEdge = new StoryEdge();
        initialEdge.setStory(story);
        initialEdge.setSourceNode(startNode);
        initialEdge.setTargetNode(endingNode);
        initialEdge.setLabel("İlerle");
        initialEdge.setDisplayOrder(0);
        StoryEdge savedEdge = storyEdgeRepository.save(initialEdge);

        return toGraphDto(story, savedNodes, List.of(savedEdge));
    }

    /**
     * Atomically updates story metadata, nodes, and edges while preserving existing UUIDs
     * so historical ending statistics and active play sessions remain intact.
     */
    @Transactional
    public StoryGraphDto saveStoryGraph(UUID storyId, SaveStoryGraphRequest request) {
        Story story = findStoryOrThrow(storyId);
        story.setTitle(request.title().trim());
        story.setDescription(request.description() != null ? request.description() : "");
        story.setInitialStats(sanitizeStats(request.initialStats()));
        story.setInitialInventory(sanitizeInventory(request.initialInventory()));
        story = storyRepository.save(story);

        Map<UUID, StoryNode> existingNodes = storyNodeRepository.findByStoryId(storyId).stream()
                .collect(Collectors.toMap(StoryNode::getId, Function.identity()));

        Map<UUID, StoryNode> activeNodes = new LinkedHashMap<>();
        for (StoryNodeDto dto : request.nodes()) {
            UUID nodeId = dto.id() != null ? dto.id() : UUID.randomUUID();
            if (activeNodes.containsKey(nodeId)) {
                throw new RuleViolationException("İstekte tekrarlayan sahne kimliği (nodeId) bulundu: " + nodeId);
            }
            StoryNode node = existingNodes.get(nodeId);
            if (node == null) {
                if (dto.id() != null && storyNodeRepository.existsById(nodeId)) {
                    throw new RuleViolationException("Başka bir hikayeye ait sahne kimliği kullanılamaz: " + nodeId);
                }
                node = new StoryNode();
                node.setId(nodeId);
                node.setStory(story);
            }
            node.setNodeType(dto.nodeType());
            node.setTitle(dto.title().trim());
            node.setContent(dto.content());
            node.setPosX(dto.posX());
            node.setPosY(dto.posY());
            activeNodes.put(nodeId, storyNodeRepository.save(node));
        }

        Map<UUID, StoryEdge> existingEdges = storyEdgeRepository.findAllWithNodesByStoryId(storyId).stream()
                .collect(Collectors.toMap(StoryEdge::getId, Function.identity()));

        Map<UUID, StoryEdge> activeEdges = new LinkedHashMap<>();
        int index = 0;
        for (StoryEdgeDto dto : request.edges()) {
            StoryNode source = activeNodes.get(dto.sourceNodeId());
            StoryNode target = activeNodes.get(dto.targetNodeId());
            if (source == null || target == null) {
                throw new RuleViolationException(
                        "Seçim kenarı geçersiz bir kaynak veya hedef sahneye işaret ediyor: " + dto.label()
                );
            }

            UUID edgeId = dto.id() != null ? dto.id() : UUID.randomUUID();
            if (activeEdges.containsKey(edgeId)) {
                throw new RuleViolationException("İstekte tekrarlayan seçim kimliği (edgeId) bulundu: " + edgeId);
            }
            StoryEdge edge = existingEdges.get(edgeId);
            if (edge == null) {
                if (dto.id() != null && storyEdgeRepository.existsById(edgeId)) {
                    throw new RuleViolationException("Başka bir hikayeye ait seçim kimliği kullanılamaz: " + edgeId);
                }
                edge = new StoryEdge();
                edge.setId(edgeId);
                edge.setStory(story);
            }
            edge.setSourceNode(source);
            edge.setTargetNode(target);
            edge.setLabel(dto.label().trim());
            edge.setDisplayOrder(dto.displayOrder() >= 0 ? dto.displayOrder() : index);
            edge.setConditions(sanitizeConditions(dto.conditions()));
            edge.setEffects(sanitizeEffects(dto.effects()));
            activeEdges.put(edgeId, storyEdgeRepository.save(edge));
            index++;
        }

        // Delete removed edges first, then removed nodes
        List<StoryEdge> removedEdges = existingEdges.values().stream()
                .filter(e -> !activeEdges.containsKey(e.getId()))
                .toList();
        if (!removedEdges.isEmpty()) {
            storyEdgeRepository.deleteAll(removedEdges);
            storyEdgeRepository.flush();
        }

        List<StoryNode> removedNodes = existingNodes.values().stream()
                .filter(n -> !activeNodes.containsKey(n.getId()))
                .toList();
        if (!removedNodes.isEmpty()) {
            storyNodeRepository.deleteAll(removedNodes);
            storyNodeRepository.flush();
        }

        return toGraphDto(story, List.copyOf(activeNodes.values()), List.copyOf(activeEdges.values()));
    }

    @Transactional
    public void deleteStory(UUID storyId) {
        Story story = findStoryOrThrow(storyId);
        storyRepository.delete(story);
    }

    @Transactional(readOnly = true)
    public GraphValidationResult validateSavedStory(UUID storyId) {
        findStoryOrThrow(storyId);
        return graphValidationService.validateStory(storyId);
    }

    public GraphValidationResult validateDraftGraph(SaveStoryGraphRequest request) {
        Map<UUID, StoryNode> tempNodes = new LinkedHashMap<>();
        for (StoryNodeDto dto : request.nodes()) {
            UUID id = dto.id() != null ? dto.id() : UUID.randomUUID();
            StoryNode node = new StoryNode();
            node.setId(id);
            node.setNodeType(dto.nodeType());
            node.setTitle(dto.title());
            node.setContent(dto.content());
            node.setPosX(dto.posX());
            node.setPosY(dto.posY());
            tempNodes.put(id, node);
        }

        List<StoryEdge> tempEdges = new ArrayList<>();
        for (StoryEdgeDto dto : request.edges()) {
            StoryNode source = tempNodes.get(dto.sourceNodeId());
            StoryNode target = tempNodes.get(dto.targetNodeId());
            if (source != null && target != null) {
                StoryEdge edge = new StoryEdge();
                edge.setId(dto.id() != null ? dto.id() : UUID.randomUUID());
                edge.setSourceNode(source);
                edge.setTargetNode(target);
                edge.setLabel(dto.label());
                tempEdges.add(edge);
            }
        }

        return graphValidationService.validateGraph(List.copyOf(tempNodes.values()), tempEdges);
    }

    private Story findStoryOrThrow(UUID storyId) {
        return storyRepository.findById(storyId)
                .orElseThrow(() -> new ResourceNotFoundException("Hikaye bulunamadı: " + storyId));
    }

    private Map<String, Integer> sanitizeStats(Map<String, Integer> rawStats) {
        Map<String, Integer> clean = new LinkedHashMap<>();
        if (rawStats == null) {
            return clean;
        }
        for (Map.Entry<String, Integer> entry : rawStats.entrySet()) {
            if (entry.getKey() != null && !entry.getKey().isBlank() && entry.getValue() != null) {
                clean.put(entry.getKey().trim(), Math.max(0, entry.getValue()));
            }
        }
        return clean;
    }

    private List<String> sanitizeInventory(List<String> rawInventory) {
        if (rawInventory == null) {
            return new ArrayList<>();
        }
        return rawInventory.stream()
                .filter(item -> item != null && !item.isBlank())
                .map(String::trim)
                .distinct()
                .collect(Collectors.toCollection(ArrayList::new));
    }

    private List<RuleCondition> sanitizeConditions(List<RuleCondition> rawConditions) {
        if (rawConditions == null) {
            return new ArrayList<>();
        }
        return rawConditions.stream()
                .filter(c -> c != null && c.key() != null && !c.key().isBlank() && c.operator() != null)
                .map(c -> new RuleCondition(
                        c.key().trim(),
                        c.operator(),
                        c.operator().isInventoryCheck() ? null : (c.value() != null ? c.value() : 0)
                ))
                .collect(Collectors.toCollection(ArrayList::new));
    }

    private List<RuleEffect> sanitizeEffects(List<RuleEffect> rawEffects) {
        if (rawEffects == null) {
            return new ArrayList<>();
        }
        return rawEffects.stream()
                .filter(e -> e != null && e.key() != null && !e.key().isBlank() && e.operation() != null)
                .map(e -> new RuleEffect(
                        e.key().trim(),
                        e.operation(),
                        e.operation().isInventoryOperation() ? null : (e.value() != null ? e.value() : 0)
                ))
                .collect(Collectors.toCollection(ArrayList::new));
    }

    private StoryGraphDto toGraphDto(Story story, List<StoryNode> nodes, List<StoryEdge> edges) {
        List<StoryNodeDto> nodeDtos = nodes.stream()
                .map(n -> new StoryNodeDto(
                        n.getId(),
                        n.getNodeType(),
                        n.getTitle(),
                        n.getContent(),
                        n.getPosX(),
                        n.getPosY()
                ))
                .toList();

        List<StoryEdgeDto> edgeDtos = edges.stream()
                .map(e -> new StoryEdgeDto(
                        e.getId(),
                        e.getSourceNode().getId(),
                        e.getTargetNode().getId(),
                        e.getLabel(),
                        e.getDisplayOrder(),
                        e.getConditions(),
                        e.getEffects()
                ))
                .toList();

        return new StoryGraphDto(
                story.getId(),
                story.getTitle(),
                story.getDescription(),
                story.getInitialStats(),
                story.getInitialInventory(),
                story.getUpdatedAt(),
                nodeDtos,
                edgeDtos
        );
    }
}
