package com.branchcraft.service.validation;

import com.branchcraft.entity.NodeType;
import com.branchcraft.entity.StoryEdge;
import com.branchcraft.entity.StoryNode;
import com.branchcraft.repository.StoryEdgeRepository;
import com.branchcraft.repository.StoryNodeRepository;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Queue;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class GraphValidationService {

    private final StoryNodeRepository storyNodeRepository;
    private final StoryEdgeRepository storyEdgeRepository;

    public GraphValidationService(
            StoryNodeRepository storyNodeRepository,
            StoryEdgeRepository storyEdgeRepository
    ) {
        this.storyNodeRepository = storyNodeRepository;
        this.storyEdgeRepository = storyEdgeRepository;
    }

    @Transactional(readOnly = true)
    public GraphValidationResult validateStory(UUID storyId) {
        List<StoryNode> nodes = storyNodeRepository.findByStoryId(storyId);
        List<StoryEdge> edges = storyEdgeRepository.findAllWithNodesByStoryId(storyId);
        return validateGraph(nodes, edges);
    }

    /**
     * Core O(V + E) Graph Validator:
     * 1) Structural Checks: Exactly 1 START node and at least 1 ENDING node.
     * 2) Unreachable Nodes: Forward BFS from START node(s).
     * 3) Dead Ends: Non-ENDING nodes with outDegree == 0.
     * 4) Trap Cycles: Multi-source Reverse BFS from all ENDING nodes to find 'canReachEnding',
     *    followed by Tarjan's Strongly Connected Components (DFS) on nodes NOT in 'canReachEnding'
     *    to isolate inescapable loops without penalizing valid RPG exploration loops.
     */
    public GraphValidationResult validateGraph(List<StoryNode> nodes, List<StoryEdge> edges) {
        Map<UUID, StoryNode> nodeMap = new LinkedHashMap<>();
        Map<UUID, List<UUID>> forwardAdj = new LinkedHashMap<>();
        Map<UUID, List<UUID>> reverseAdj = new LinkedHashMap<>();
        Set<UUID> selfLoopNodes = new HashSet<>();

        for (StoryNode node : nodes) {
            nodeMap.put(node.getId(), node);
            forwardAdj.put(node.getId(), new ArrayList<>());
            reverseAdj.put(node.getId(), new ArrayList<>());
        }

        for (StoryEdge edge : edges) {
            UUID sourceId = edge.getSourceNode().getId();
            UUID targetId = edge.getTargetNode().getId();
            if (nodeMap.containsKey(sourceId) && nodeMap.containsKey(targetId)) {
                forwardAdj.get(sourceId).add(targetId);
                reverseAdj.get(targetId).add(sourceId);
                if (sourceId.equals(targetId)) {
                    selfLoopNodes.add(sourceId);
                }
            }
        }

        List<ValidationIssue> issues = new ArrayList<>();
        boolean en = "en".equalsIgnoreCase(LocaleContextHolder.getLocale().getLanguage());

        List<StoryNode> startNodes = nodes.stream()
                .filter(n -> n.getNodeType() == NodeType.START)
                .toList();
        List<StoryNode> endingNodes = nodes.stream()
                .filter(n -> n.getNodeType() == NodeType.ENDING)
                .toList();

        // 1. Yapısal Başlangıç / Bitiş Kontrolleri
        if (startNodes.isEmpty()) {
            issues.add(new ValidationIssue(
                    ValidationIssueType.MISSING_START,
                    List.of(),
                    en
                            ? "The story has no START scene."
                            : "Hikayede hiçbir Başlangıç (START) sahnesi bulunmuyor."
            ));
        } else if (startNodes.size() > 1) {
            List<UUID> startIds = startNodes.stream().map(StoryNode::getId).toList();
            issues.add(new ValidationIssue(
                    ValidationIssueType.MULTIPLE_STARTS,
                    startIds,
                    (en
                            ? "The story must have exactly 1 START scene. Current START scenes: "
                            : "Hikayede yalnızca 1 adet START sahnesi olmalıdır. Mevcut START sahneleri: ")
                            + formatNodeLabels(startNodes)
            ));
        }

        if (endingNodes.isEmpty()) {
            issues.add(new ValidationIssue(
                    ValidationIssueType.MISSING_ENDING,
                    List.of(),
                    en
                            ? "The story must have at least 1 ENDING scene."
                            : "Hikayede en az 1 adet Son (ENDING) sahnesi bulunmalıdır."
            ));
        }

        // 2. Kopuk Sahneler (Unreachable Nodes) — İleri Yönlü BFS
        if (!startNodes.isEmpty()) {
            Set<UUID> reachableFromStart = runBfs(
                    startNodes.stream().map(StoryNode::getId).toList(),
                    forwardAdj
            );

            for (StoryNode node : nodes) {
                if (!reachableFromStart.contains(node.getId())) {
                    issues.add(new ValidationIssue(
                            ValidationIssueType.UNREACHABLE_NODE,
                            List.of(node.getId()),
                            en
                                    ? String.format("Unreachable scene: '%s' (%s) cannot be reached from START.",
                                    node.getTitle(), node.getId())
                                    : String.format("Kopuk sahne: '%s' (%s) sahnesine başlangıçtan hiçbir yolla ulaşılamıyor.",
                                    node.getTitle(), node.getId())
                    ));
                }
            }
        }

        // 3. Çıkmaz Sokaklar (Dead Ends) — outDegree == 0 ve ENDING değil
        for (StoryNode node : nodes) {
            if (node.getNodeType() != NodeType.ENDING && forwardAdj.get(node.getId()).isEmpty()) {
                issues.add(new ValidationIssue(
                        ValidationIssueType.DEAD_END,
                        List.of(node.getId()),
                        en
                                ? String.format("Dead end: '%s' (%s) is not an ENDING scene and has no outgoing choices.",
                                node.getTitle(), node.getId())
                                : String.format("Çıkmaz sokak: '%s' (%s) sahnesi ENDING değil ancak hiçbir çıkış seçimi bulunmuyor.",
                                node.getTitle(), node.getId())
                ));
            }
        }

        // 4. Kapalı Döngü Tuzakları (Trap Cycles) — Ters BFS + DFS (Tarjan SCC)
        if (!endingNodes.isEmpty()) {
            Set<UUID> canReachEnding = runBfs(
                    endingNodes.stream().map(StoryNode::getId).toList(),
                    reverseAdj
            );

            Set<UUID> cannotReachEnding = nodes.stream()
                    .map(StoryNode::getId)
                    .filter(id -> !canReachEnding.contains(id))
                    .collect(Collectors.toCollection(LinkedHashSet::new));

            List<List<UUID>> trapCycles = findCyclesInSubgraph(cannotReachEnding, forwardAdj, selfLoopNodes);
            for (List<UUID> cycleNodeIds : trapCycles) {
                List<StoryNode> cycleNodes = cycleNodeIds.stream().map(nodeMap::get).toList();
                issues.add(new ValidationIssue(
                        ValidationIssueType.TRAP_CYCLE,
                        cycleNodeIds,
                        (en
                                ? "Trap cycle: Player is stuck in an infinite loop with no path to any ENDING -> "
                                : "Kapalı döngü tuzağı: Oyuncu bu sahneler arasında sonsuz döngüde kalır ve hiçbir sona ulaşamaz -> ")
                                + formatNodeLabels(cycleNodes)
                ));
            }
        }

        Set<UUID> invalidNodeIds = issues.stream()
                .flatMap(issue -> issue.nodeIds().stream())
                .collect(Collectors.toCollection(LinkedHashSet::new));

        return new GraphValidationResult(
                issues.isEmpty(),
                nodes.size(),
                edges.size(),
                invalidNodeIds,
                List.copyOf(issues)
        );
    }

    private Set<UUID> runBfs(List<UUID> seeds, Map<UUID, List<UUID>> adjacency) {
        Set<UUID> visited = new HashSet<>(seeds);
        Queue<UUID> queue = new ArrayDeque<>(seeds);

        while (!queue.isEmpty()) {
            UUID current = queue.poll();
            for (UUID neighbor : adjacency.getOrDefault(current, List.of())) {
                if (visited.add(neighbor)) {
                    queue.add(neighbor);
                }
            }
        }
        return visited;
    }

    /**
     * Uses Tarjan's Strongly Connected Components (DFS) on the subgraph of nodes that cannot
     * reach any ENDING. An SCC is a Trap Cycle iff size >= 2 OR (size == 1 and has a self-loop).
     */
    private List<List<UUID>> findCyclesInSubgraph(
            Set<UUID> candidateNodes,
            Map<UUID, List<UUID>> forwardAdj,
            Set<UUID> selfLoopNodes
    ) {
        TarjanContext ctx = new TarjanContext();
        for (UUID nodeId : candidateNodes) {
            if (!ctx.indexMap.containsKey(nodeId)) {
                strongConnect(nodeId, candidateNodes, forwardAdj, selfLoopNodes, ctx);
            }
        }
        return ctx.trapComponents;
    }

    private void strongConnect(
            UUID u,
            Set<UUID> candidateNodes,
            Map<UUID, List<UUID>> forwardAdj,
            Set<UUID> selfLoopNodes,
            TarjanContext ctx
    ) {
        int currentIndex = ctx.currentIndex++;
        ctx.indexMap.put(u, currentIndex);
        ctx.lowLinkMap.put(u, currentIndex);
        ctx.stack.push(u);
        ctx.onStack.add(u);

        for (UUID v : forwardAdj.getOrDefault(u, List.of())) {
            if (!candidateNodes.contains(v)) {
                continue;
            }
            if (!ctx.indexMap.containsKey(v)) {
                strongConnect(v, candidateNodes, forwardAdj, selfLoopNodes, ctx);
                ctx.lowLinkMap.put(u, Math.min(ctx.lowLinkMap.get(u), ctx.lowLinkMap.get(v)));
            } else if (ctx.onStack.contains(v)) {
                ctx.lowLinkMap.put(u, Math.min(ctx.lowLinkMap.get(u), ctx.indexMap.get(v)));
            }
        }

        if (ctx.lowLinkMap.get(u).equals(ctx.indexMap.get(u))) {
            List<UUID> component = new ArrayList<>();
            UUID popped;
            do {
                popped = ctx.stack.pop();
                ctx.onStack.remove(popped);
                component.add(popped);
            } while (!popped.equals(u));

            // Reverse so nodes appear in natural traversal order
            java.util.Collections.reverse(component);

            if (component.size() >= 2 || (component.size() == 1 && selfLoopNodes.contains(component.get(0)))) {
                ctx.trapComponents.add(List.copyOf(component));
            }
        }
    }

    private String formatNodeLabels(List<StoryNode> nodes) {
        return nodes.stream()
                .map(n -> String.format("'%s' (%s)", n.getTitle(), n.getId()))
                .collect(Collectors.joining(", "));
    }

    private static final class TarjanContext {
        int currentIndex = 0;
        final Map<UUID, Integer> indexMap = new HashMap<>();
        final Map<UUID, Integer> lowLinkMap = new HashMap<>();
        final Deque<UUID> stack = new ArrayDeque<>();
        final Set<UUID> onStack = new HashSet<>();
        final List<List<UUID>> trapComponents = new ArrayList<>();
    }
}
