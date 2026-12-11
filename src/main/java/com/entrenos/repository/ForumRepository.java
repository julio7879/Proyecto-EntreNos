package com.entrenos.repository;

import com.entrenos.model.Forum;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface ForumRepository extends JpaRepository<Forum, UUID> {

    /**
     * Foros activos, opcionalmente filtrados por categoría y texto, priorizando los verificados (RF-07).
     * {@code search} debe llegar en minúsculas y con comodines ({@code %texto%}) o en null.
     */
    @Query("""
            SELECT f FROM Forum f JOIN FETCH f.category JOIN FETCH f.creator
            WHERE f.status = 'ACTIVE'
              AND (:categoryId IS NULL OR f.category.id = :categoryId)
              AND (:search IS NULL OR LOWER(f.title) LIKE :search OR LOWER(f.description) LIKE :search)
            ORDER BY f.isVerifiedForum DESC, f.createdAt DESC
            """)
    List<Forum> searchActive(@Param("categoryId") UUID categoryId, @Param("search") String search);
}
