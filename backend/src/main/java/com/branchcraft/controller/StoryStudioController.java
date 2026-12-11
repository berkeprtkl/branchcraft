package com.branchcraft.controller;

import com.branchcraft.dto.studio.CreateStoryRequest;
import com.branchcraft.dto.studio.SaveStoryGraphRequest;
import com.branchcraft.dto.studio.StoryGraphDto;
import com.branchcraft.dto.studio.StorySummaryDto;
import com.branchcraft.service.StoryStudioService;
import com.branchcraft.service.validation.GraphValidationResult;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * Yazar Stüdyosu uç noktaları: hikaye listeleme, graf okuma/kaydetme ve doğrulama.
 */
@RestController
@RequestMapping("/api/stories")
public class StoryStudioController {

    private final StoryStudioService studio;

    public StoryStudioController(StoryStudioService studio) {
        this.studio = studio;
    }

    @GetMapping
    public List<StorySummaryDto> list() {
        return studio.listStories();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public StoryGraphDto create(@Valid @RequestBody CreateStoryRequest body) {
        return studio.createStory(body);
    }

    @GetMapping("/{storyId}")
    public StoryGraphDto graph(@PathVariable UUID storyId) {
        return studio.getStoryGraph(storyId);
    }

    @PutMapping("/{storyId}")
    public StoryGraphDto save(@PathVariable UUID storyId, @Valid @RequestBody SaveStoryGraphRequest body) {
        return studio.saveStoryGraph(storyId, body);
    }

    @DeleteMapping("/{storyId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable UUID storyId) {
        studio.deleteStory(storyId);
    }

    /** Kayıtlı grafı doğrular. */
    @GetMapping("/{storyId}/validate")
    public GraphValidationResult validateSaved(@PathVariable UUID storyId) {
        return studio.validateSavedStory(storyId);
    }

    /** Editördeki kaydedilmemiş taslağı doğrular (veritabanına yazmaz). */
    @PostMapping("/validate-draft")
    public GraphValidationResult validateDraft(@Valid @RequestBody SaveStoryGraphRequest body) {
        return studio.validateDraftGraph(body);
    }
}
