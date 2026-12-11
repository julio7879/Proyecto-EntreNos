package com.entrenos.controller;

import com.entrenos.dto.PostDtos.*;
import com.entrenos.facade.PublicationFacade;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class PostController {

    private final PublicationFacade publications;

    public PostController(PublicationFacade publications) {
        this.publications = publications;
    }

    @GetMapping("/forums/{forumId}/posts")
    public List<PostResponse> listPosts(@PathVariable UUID forumId) {
        return publications.listPosts(forumId);
    }

    @PostMapping("/forums/{forumId}/posts")
    @ResponseStatus(HttpStatus.CREATED)
    public PostResponse createPost(@PathVariable UUID forumId,
                                   @RequestBody CreatePostRequest request,
                                   Authentication auth) {
        return publications.publishPost(currentUserId(auth), forumId, request);
    }

    @PostMapping("/posts/{postId}/reactions")
    public ReactionResponse toggleReaction(@PathVariable UUID postId,
                                           @RequestBody ReactionRequest request,
                                           Authentication auth) {
        return publications.toggleReaction(currentUserId(auth), postId, request);
    }

    @PostMapping("/posts/{postId}/reports")
    @ResponseStatus(HttpStatus.CREATED)
    public ReportResponse reportPost(@PathVariable UUID postId,
                                     @RequestBody ReportRequest request,
                                     Authentication auth) {
        return publications.reportPost(currentUserId(auth), postId, request);
    }

    @PatchMapping("/posts/{postId}/hide")
    public HidePostResponse hidePost(@PathVariable UUID postId,
                                     @RequestBody HidePostRequest request,
                                     Authentication auth) {
        return publications.hidePost(currentUserId(auth), postId, request);
    }

    private static UUID currentUserId(Authentication auth) {
        return UUID.fromString(auth.getName());
    }
}
