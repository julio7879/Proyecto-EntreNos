package com.entrenos.repository;

import com.entrenos.model.Post;
import com.entrenos.model.PostStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface PostRepository extends JpaRepository<Post, UUID> {
    List<Post> findByForumIdAndStatusOrderByCreatedAtAsc(UUID forumId, PostStatus status);
}
