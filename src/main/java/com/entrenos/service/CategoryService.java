package com.entrenos.service;

import com.entrenos.repository.CategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listCategories() {
        return categoryRepository.findAll().stream()
                .map(c -> Map.<String, Object>of(
                        "id", c.getId().toString(),
                        "slug", c.getSlug(),
                        "name", c.getName(),
                        "description", c.getDescription() != null ? c.getDescription() : "",
                        "colorHex", c.getColorHex() != null ? c.getColorHex() : "#6B8E9F",
                        "isSensitive", c.isSensitive()
                ))
                .toList();
    }
}
