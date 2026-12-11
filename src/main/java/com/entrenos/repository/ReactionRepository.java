package com.entrenos.repository;

import com.entrenos.model.Reaction;
import com.entrenos.model.ReactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReactionRepository extends JpaRepository<Reaction, UUID> {
    Optional<Reaction> findByPostIdAndUserIdAndReactionType(UUID postId, UUID userId, ReactionType type);
    List<Reaction> findByPostId(UUID postId);
    long countByPostIdAndReactionType(UUID postId, ReactionType type);

    /** Conteo agrupado para evitar N+1 consultas al listar un hilo. */
    @Query("""
            SELECT r.post.id AS postId, r.reactionType AS reactionType, COUNT(r) AS total
            FROM Reaction r WHERE r.post.id IN :postIds
            GROUP BY r.post.id, r.reactionType
            """)
    List<ReactionCount> countByPostIds(@Param("postIds") Collection<UUID> postIds);

    interface ReactionCount {
        UUID getPostId();
        ReactionType getReactionType();
        long getTotal();
    }
}
