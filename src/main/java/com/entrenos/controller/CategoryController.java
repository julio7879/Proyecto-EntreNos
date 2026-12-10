package com.entrenos.controller;

import com.entrenos.model.Category;
import com.entrenos.repository.CategoryRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/categories")
public class CategoryController {

    private final CategoryRepository categoryRepository;

    public CategoryController(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @GetMapping
    public List<Map<String, Object>> list() {
        return categoryRepository.findAll().stream()
                .map(c -> Map.<String, Object>of(
                        "id", c.getId().toString(),
                        "slug", c.getSlug(),
                        "name", c.getName(),
                        "description", c.getDescription() != null ? c.getDescription() : "",
                        "colorHex", c.getColorHex() != null ? c.getColorHex() : "#6B8E9F",
                        "isSensitive", c.isSensitive()
                ))
                .collect(Collectors.toList());
    }
}
