package com.entrenos.repository;

import com.entrenos.model.Forum;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.UUID;

public interface ForumRepository extends JpaRepository<Forum, UUID> {

    @Query("SELECT f FROM Forum f WHERE f.category.id = :categoryId ORDER BY f.isVerifiedForum DESC, f.createdAt DESC")
    List<Forum> findByCategoryIdOrderByVerified(UUID categoryId);

    List<Forum> findAllByOrderByIsVerifiedForumDescCreatedAtDesc();
}
