package com.branchcraft.controller;

import com.branchcraft.dto.player.MakeChoiceRequest;
import com.branchcraft.dto.player.PlaySessionStateDto;
import com.branchcraft.dto.player.StartSessionRequest;
import com.branchcraft.service.PlaySessionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/**
 * Oyun Ekranı uç noktaları: oturum başlatma, devam etme ve seçim yapma.
 */
@RestController
@RequestMapping("/api/sessions")
public class PlaySessionController {

    private final PlaySessionService sessions;

    public PlaySessionController(PlaySessionService sessions) {
        this.sessions = sessions;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PlaySessionStateDto start(@Valid @RequestBody StartSessionRequest body) {
        return sessions.startSession(body.storyId());
    }

    @GetMapping("/{sessionId}")
    public PlaySessionStateDto resume(@PathVariable UUID sessionId) {
        return sessions.getSession(sessionId);
    }

    @PostMapping("/{sessionId}/choose")
    public PlaySessionStateDto choose(@PathVariable UUID sessionId, @Valid @RequestBody MakeChoiceRequest body) {
        return sessions.makeChoice(sessionId, body.edgeId());
    }
}
