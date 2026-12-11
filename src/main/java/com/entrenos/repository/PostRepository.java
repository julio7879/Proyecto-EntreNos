package com.entrenos.repository;

import com.entrenos.model.Post;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface PostRepository extends JpaRepository<Post, UUID> {

    @Query("SELECT p FROM Post p JOIN FETCH p.author WHERE p.forum.id = :forumId ORDER BY p.createdAt ASC")
    List<Post> findThread(@Param("forumId") UUID forumId);
}
