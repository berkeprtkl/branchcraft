package com.branchcraft.dto.studio;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.Map;

public record SaveStoryGraphRequest(
        @NotBlank(message = "Hikaye başlığı boş olamaz")
        @Size(max = 150, message = "Hikaye başlığı en fazla 150 karakter olabilir")
        String title,
        @Size(max = 5000, message = "Açıklama en fazla 5000 karakter olabilir")
        String description,
        Map<String, Integer> initialStats,
        List<String> initialInventory,
        @NotNull @Size(max = 500, message = "Bir hikayede en fazla 500 sahne olabilir") @Valid List<StoryNodeDto> nodes,
        @NotNull @Size(max = 2000, message = "Bir hikayede en fazla 2000 seçim olabilir") @Valid List<StoryEdgeDto> edges
) {
}
