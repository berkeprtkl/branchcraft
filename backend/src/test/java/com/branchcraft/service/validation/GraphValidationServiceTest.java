package com.branchcraft.service.validation;

import com.branchcraft.entity.NodeType;
import com.branchcraft.entity.StoryEdge;
import com.branchcraft.entity.StoryNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GraphValidationServiceTest {

    private GraphValidationService validator;

    @BeforeEach
    void setUp() {
        validator = new GraphValidationService(null, null);
    }

    @Test
    @DisplayName("Son sahneye çıkış yolu bulunan keşif döngüleri (Avlu <-> Kulübe) geçerli sayılmalı")
    void shouldApproveValidGraphWithEscapableExplorationLoop() {
        StoryNode start = node(NodeType.START, "Giriş");
        StoryNode courtyard = node(NodeType.NORMAL, "Avlu");
        StoryNode hut = node(NodeType.NORMAL, "Kulübe");
        StoryNode ending = node(NodeType.ENDING, "Zafer Sonu");

        List<StoryEdge> edges = List.of(
                edge(start, courtyard),
                edge(courtyard, hut),
                edge(hut, courtyard),
                edge(courtyard, ending)
        );

        GraphValidationResult result = validator.validateGraph(List.of(start, courtyard, hut, ending), edges);

        assertTrue(result.valid());
        assertTrue(result.issues().isEmpty());
        assertTrue(result.invalidNodeIds().isEmpty());
    }

    @Test
    @DisplayName("Başlangıçtan ulaşılamayan kopuk sahneler UNREACHABLE_NODE olarak yakalanmalı")
    void shouldDetectUnreachableNodes() {
        StoryNode start = node(NodeType.START, "Giriş");
        StoryNode ending = node(NodeType.ENDING, "Son");
        StoryNode orphan = node(NodeType.NORMAL, "Unutulmuş Ada");

        List<StoryEdge> edges = List.of(
                edge(start, ending),
                edge(orphan, ending)
        );

        GraphValidationResult result = validator.validateGraph(List.of(start, ending, orphan), edges);

        assertFalse(result.valid());
        assertEquals(1, result.issues().size());
        assertEquals(ValidationIssueType.UNREACHABLE_NODE, result.issues().get(0).type());
        assertEquals(List.of(orphan.getId()), result.issues().get(0).nodeIds());
    }

    @Test
    @DisplayName("ENDING olmayan ve çıkışı bulunmayan sahneler DEAD_END olmalı, önündeki koridor döngü sayılmamalı")
    void shouldDetectDeadEndWithoutFalseTrapCycleOnLeadingHallway() {
        StoryNode start = node(NodeType.START, "Giriş");
        StoryNode hallway = node(NodeType.NORMAL, "Dar Koridor");
        StoryNode deadEndRoom = node(NodeType.NORMAL, "Çökmüş Oda");
        StoryNode ending = node(NodeType.ENDING, "Kurtuluş");

        List<StoryEdge> edges = List.of(
                edge(start, ending),
                edge(start, hallway),
                edge(hallway, deadEndRoom)
        );

        GraphValidationResult result = validator.validateGraph(
                List.of(start, hallway, deadEndRoom, ending),
                edges
        );

        assertFalse(result.valid());
        assertEquals(1, result.issues().size());
        assertEquals(ValidationIssueType.DEAD_END, result.issues().get(0).type());
        assertEquals(List.of(deadEndRoom.getId()), result.issues().get(0).nodeIds());
    }

    @Test
    @DisplayName("Hiçbir sona çıkışı olmayan çok düğümlü ve tek düğümlü döngüler TRAP_CYCLE olarak yakalanmalı")
    void shouldDetectMultiNodeAndSelfLoopTrapCycles() {
        StoryNode start = node(NodeType.START, "Giriş");
        StoryNode ending = node(NodeType.ENDING, "Son");
        StoryNode mazeA = node(NodeType.NORMAL, "Labirent A");
        StoryNode mazeB = node(NodeType.NORMAL, "Labirent B");
        StoryNode mirrorTrap = node(NodeType.NORMAL, "Sonsuz Ayna");

        List<StoryEdge> edges = List.of(
                edge(start, ending),
                edge(start, mazeA),
                edge(mazeA, mazeB),
                edge(mazeB, mazeA),
                edge(start, mirrorTrap),
                edge(mirrorTrap, mirrorTrap)
        );

        GraphValidationResult result = validator.validateGraph(
                List.of(start, ending, mazeA, mazeB, mirrorTrap),
                edges
        );

        assertFalse(result.valid());
        List<ValidationIssue> trapIssues = result.issues().stream()
                .filter(i -> i.type() == ValidationIssueType.TRAP_CYCLE)
                .toList();

        assertEquals(2, trapIssues.size());
        assertTrue(result.invalidNodeIds().containsAll(
                Set.of(mazeA.getId(), mazeB.getId(), mirrorTrap.getId())
        ));
    }

    @Test
    @DisplayName("Birden fazla START ve eksik ENDING yapısal hatalarını tespit etmeli")
    void shouldDetectMultipleStartsAndMissingEnding() {
        StoryNode start1 = node(NodeType.START, "Giriş 1");
        StoryNode start2 = node(NodeType.START, "Giriş 2");

        GraphValidationResult result = validator.validateGraph(
                List.of(start1, start2),
                List.of(edge(start1, start2), edge(start2, start1))
        );

        assertFalse(result.valid());
        assertTrue(result.issues().stream().anyMatch(i -> i.type() == ValidationIssueType.MULTIPLE_STARTS));
        assertTrue(result.issues().stream().anyMatch(i -> i.type() == ValidationIssueType.MISSING_ENDING));
    }

    private StoryNode node(NodeType type, String title) {
        StoryNode node = new StoryNode();
        node.setId(UUID.randomUUID());
        node.setNodeType(type);
        node.setTitle(title);
        node.setContent(title + " içeriği");
        return node;
    }

    private StoryEdge edge(StoryNode source, StoryNode target) {
        StoryEdge edge = new StoryEdge();
        edge.setId(UUID.randomUUID());
        edge.setSourceNode(source);
        edge.setTargetNode(target);
        edge.setLabel(source.getTitle() + " -> " + target.getTitle());
        return edge;
    }
}
