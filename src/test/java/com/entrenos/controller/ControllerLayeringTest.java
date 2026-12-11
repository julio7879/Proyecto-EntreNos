package com.entrenos.controller;

import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.ClassPathScanningCandidateComponentProvider;
import org.springframework.core.type.filter.AnnotationTypeFilter;
import org.springframework.data.repository.Repository;
import org.springframework.web.bind.annotation.RestController;

import java.lang.reflect.Constructor;
import java.lang.reflect.Field;
import java.util.Arrays;

import static org.assertj.core.api.Assertions.assertThat;

/** Checklist SOLID del SRS: prohibido inyectar un Repository en un @RestController. */
class ControllerLayeringTest {

    @Test
    void controllersNeverDependOnRepositories() throws Exception {
        var scanner = new ClassPathScanningCandidateComponentProvider(false);
        scanner.addIncludeFilter(new AnnotationTypeFilter(RestController.class));
        var candidates = scanner.findCandidateComponents("com.entrenos.controller");
        assertThat(candidates).isNotEmpty();

        for (var candidate : candidates) {
            Class<?> controller = Class.forName(candidate.getBeanClassName());
            for (Constructor<?> constructor : controller.getDeclaredConstructors()) {
                assertThat(Arrays.stream(constructor.getParameterTypes()).filter(Repository.class::isAssignableFrom))
                        .as("%s no debe recibir repositorios por constructor", controller.getSimpleName())
                        .isEmpty();
            }
            for (Field field : controller.getDeclaredFields()) {
                assertThat(Repository.class.isAssignableFrom(field.getType()))
                        .as("%s.%s no debe ser un repositorio", controller.getSimpleName(), field.getName())
                        .isFalse();
            }
        }
    }
}
