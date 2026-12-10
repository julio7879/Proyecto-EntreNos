package com.entrenos.repository;

import com.entrenos.model.Reaction;
import com.entrenos.model.ReactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReactionRepository extends JpaRepository<Reaction, UUID> {
    Optional<Reaction> findByPostIdAndUserIdAndReactionType(UUID postId, UUID userId, ReactionType type);
    List<Reaction> findByPostId(UUID postId);
    long countByPostIdAndReactionType(UUID postId, ReactionType type);
}
