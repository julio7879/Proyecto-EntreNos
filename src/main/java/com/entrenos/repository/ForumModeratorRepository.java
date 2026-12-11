package com.entrenos.repository;

import com.entrenos.model.ForumModerator;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ForumModeratorRepository extends JpaRepository<ForumModerator, ForumModerator.Key> {
    boolean existsByForumIdAndUserId(UUID forumId, UUID userId);
}
