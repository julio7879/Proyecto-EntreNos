package com.entrenos.repository;

import com.entrenos.model.Forum;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface ForumRepository extends JpaRepository<Forum, UUID> {

    @Query("SELECT f FROM Forum f WHERE f.category.id = :categoryId ORDER BY f.isVerifiedForum DESC, f.createdAt DESC")
    List<Forum> findByCategoryIdOrderByVerified(UUID categoryId);

    List<Forum> findAllByOrderByIsVerifiedForumDescCreatedAtDesc();

    /** Foros ACTIVOS de varias categorías, verificados primero (motor de recomendación RF-16). */
    @Query("SELECT f FROM Forum f JOIN FETCH f.category c " +
            "WHERE c.id IN :categoryIds AND f.status = 'ACTIVE' " +
            "ORDER BY f.isVerifiedForum DESC, f.createdAt DESC")
    List<Forum> findActiveByCategoryIds(@Param("categoryIds") Collection<UUID> categoryIds);

    /** Conteo real para métricas públicas (RF-18). */
    long countByStatus(String status);
}