package com.entrenos.controller;

import com.entrenos.dto.ForumDtos.AssignModeratorRequest;
import com.entrenos.dto.ForumDtos.CreateForumRequest;
import com.entrenos.dto.ForumDtos.ForumResponse;
import com.entrenos.dto.ForumDtos.ModeratorResponse;
import com.entrenos.service.ForumService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/forums")
public class ForumController {

    private final ForumService forumService;

    public ForumController(ForumService forumService) {
        this.forumService = forumService;
    }

    /** Foros activos ordenados por {@code isVerifiedForum DESC, createdAt DESC}. */
    @GetMapping
    public List<ForumResponse> listForums(@RequestParam(required = false) UUID categoryId,
                                          @RequestParam(required = false) String search) {
        return forumService.listForums(categoryId, search);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ForumResponse createForum(@RequestBody CreateForumRequest request, Authentication auth) {
        return forumService.createForum(currentUserId(auth), request);
    }

    @PostMapping("/{forumId}/moderators")
    @ResponseStatus(HttpStatus.CREATED)
    public ModeratorResponse assignModerator(@PathVariable UUID forumId,
                                             @RequestBody AssignModeratorRequest request,
                                             Authentication auth) {
        return forumService.assignModerator(currentUserId(auth), forumId, request);
    }

    private static UUID currentUserId(Authentication auth) {
        return UUID.fromString(auth.getName());
    }
}
