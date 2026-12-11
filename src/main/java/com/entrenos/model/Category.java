package com.entrenos.model;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "categories")
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 50)
    private String slug;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "color_hex", length = 7)
    private String colorHex;

    @Column(name = "ambient_audio_url", length = 300)
    private String ambientAudioUrl;

    @Column(name = "is_sensitive")
    private boolean isSensitive = false;

    public Category() {}

    public Category(String slug, String name, String description, String colorHex, boolean isSensitive) {
        this.slug = slug;
        this.name = name;
        this.description = description;
        this.colorHex = colorHex;
        this.isSensitive = isSensitive;
    }

    // Getters and Setters
    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getColorHex() { return colorHex; }
    public void setColorHex(String colorHex) { this.colorHex = colorHex; }

    public String getAmbientAudioUrl() { return ambientAudioUrl; }
    public void setAmbientAudioUrl(String ambientAudioUrl) { this.ambientAudioUrl = ambientAudioUrl; }

    public boolean isSensitive() { return isSensitive; }
    public void setSensitive(boolean sensitive) { isSensitive = sensitive; }
}
