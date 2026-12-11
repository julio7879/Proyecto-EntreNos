package com.entrenos.model;

import jakarta.persistence.*;
import java.io.Serializable;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * Moderador local: privilegios limitados únicamente al foro asignado (ROL-02, RF-13).
 */
@Entity
@Table(name = "forum_moderators")
@IdClass(ForumModerator.Key.class)
public class ForumModerator {

    @Id
    @Column(name = "forum_id")
    private UUID forumId;

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "assigned_by")
    private UUID assignedBy;

    @Column(name = "assigned_at")
    private Instant assignedAt = Instant.now();

    public ForumModerator() {}

    public ForumModerator(UUID forumId, UUID userId, UUID assignedBy) {
        this.forumId = forumId;
        this.userId = userId;
        this.assignedBy = assignedBy;
    }

    public UUID getForumId() { return forumId; }
    public UUID getUserId() { return userId; }
    public UUID getAssignedBy() { return assignedBy; }
    public Instant getAssignedAt() { return assignedAt; }

    public static class Key implements Serializable {
        private UUID forumId;
        private UUID userId;

        public Key() {}

        public Key(UUID forumId, UUID userId) {
            this.forumId = forumId;
            this.userId = userId;
        }

        @Override
        public boolean equals(Object o) {
            return o instanceof Key k && Objects.equals(forumId, k.forumId) && Objects.equals(userId, k.userId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(forumId, userId);
        }
    }
}
