package com.entrenos.service;

import com.entrenos.dto.DiagnosticDtos.*;
import com.entrenos.event.CrisisAlertEvent;
import com.entrenos.event.DiagnosticCompletedEvent;
import com.entrenos.model.Category;
import com.entrenos.model.DiagnosticAssessment;
import com.entrenos.model.Forum;
import com.entrenos.repository.CategoryRepository;
import com.entrenos.repository.DiagnosticAssessmentRepository;
import com.entrenos.repository.ForumRepository;
import com.entrenos.repository.UserRepository;
import com.entrenos.strategy.DiagnosticScoringStrategy;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Diagnóstico emocional y motor de recomendación (RF-15, RF-16, HU-09).
 *
 * - Guarda cada evaluación como un registro nuevo (historial sin sobreescritura).
 * - Calcula puntajes por categoría delegando en {@link DiagnosticScoringStrategy}.
 * - Devuelve Top 3 categorías y hasta 3 foros activos (verificados primero;
 *   en categorías sensibles solo verificados si existe al menos uno).
 * - NO toca AuditLogRepository: publica eventos y el AuditEventListener los persiste.
 */
@Service
public class DiagnosticService {

    static final int QUESTION_COUNT = 6;
    private static final int TOP_CATEGORIES = 3;
    private static final int MAX_FORUMS = 3;
    private static final double SENSITIVE_MIN_SCORE = 50.0;
    private static final String SOURCE_DIAGNOSTIC = "DIAGNOSTIC";

    private static final List<String> CRISIS_HELPLINES = List.of(
            "Línea 106 (Colombia) - Atención en crisis",
            "Línea 123 - Emergencias",
            "https://www.iasp.info/suicidalthoughts/ - Recursos internacionales"
    );

    private static final TypeReference<List<AnswerDto>> ANSWERS_TYPE = new TypeReference<>() {};
    private static final TypeReference<Map<String, Double>> SCORES_TYPE = new TypeReference<>() {};
    private static final TypeReference<List<String>> IDS_TYPE = new TypeReference<>() {};

    private final DiagnosticAssessmentRepository assessmentRepository;
    private final CategoryRepository categoryRepository;
    private final ForumRepository forumRepository;
    private final UserRepository userRepository;
    private final DiagnosticScoringStrategy scoringStrategy;
    private final ApplicationEventPublisher eventPublisher;
    private final ObjectMapper objectMapper;

    public DiagnosticService(DiagnosticAssessmentRepository assessmentRepository,
                             CategoryRepository categoryRepository,
                             ForumRepository forumRepository,
                             UserRepository userRepository,
                             DiagnosticScoringStrategy scoringStrategy,
                             ApplicationEventPublisher eventPublisher,
                             ObjectMapper objectMapper) {
        this.assessmentRepository = assessmentRepository;
        this.categoryRepository = categoryRepository;
        this.forumRepository = forumRepository;
        this.userRepository = userRepository;
        this.scoringStrategy = scoringStrategy;
        this.eventPublisher = eventPublisher;
        this.objectMapper = objectMapper;
    }

    // ------------------------------------------------------------------ POST

    @Transactional
    public AssessmentResponse createAssessment(UUID userId, AssessmentRequest request) {
        ensureUserExists(userId);
        Map<Integer, Integer> answers = indexAndValidate(request.answers());

        // 1. Puntajes por categoría
        Map<String, Double> scoresBySlug = scoringStrategy.scoreByCategory(answers);

        boolean crisis = scoringStrategy.requiresCrisisSupport(answers);

        // 2. Top 3 categorías existentes en BD
        List<Category> topCategories = rankCategories(scoresBySlug, crisis);

        // 3. Foros recomendados
        List<Forum> forums = pickForums(topCategories);

        // 4. Persistir (nuevo registro siempre)
        List<String> topCategoryIds = topCategories.stream().map(c -> c.getId().toString()).toList();
        DiagnosticAssessment saved = assessmentRepository.save(new DiagnosticAssessment(
                userId,
                toJson(toAnswerList(answers)),
                toJson(scoresBySlug),
                toJson(topCategoryIds)
        ));

        // 5. Observer: auditoría desacoplada (ejemplo de cómo un servicio emite eventos)
        eventPublisher.publishEvent(new DiagnosticCompletedEvent(
                userId, saved.getId(), topCategories.stream().map(Category::getSlug).toList()));

        if (crisis) {
            eventPublisher.publishEvent(new CrisisAlertEvent(
                    userId, SOURCE_DIAGNOSTIC, "DIAGNOSTIC_ASSESSMENT", saved.getId().toString()));
        }

        return new AssessmentResponse(
                saved.getId().toString(),
                saved.getCreatedAt(),
                topCategories.stream().map(c -> toCategoryScore(c, scoresBySlug)).toList(),
                forums.stream().map(this::toForumDto).toList(),
                new CrisisSupportDto(crisis, crisis ? CRISIS_HELPLINES : List.of())
        );
    }

    // ------------------------------------------------------------------- GET

    @Transactional(readOnly = true)
    public List<AssessmentHistoryItem> getHistory(UUID userId) {
        ensureUserExists(userId);
        Map<String, Category> categoriesById = categoryRepository.findAll().stream()
                .collect(Collectors.toMap(c -> c.getId().toString(), Function.identity()));

        return assessmentRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(a -> toHistoryItem(a, categoriesById))
                .toList();
    }

    // -------------------------------------------------------------- reglas

    private void ensureUserExists(UUID userId) {
        if (!userRepository.existsById(userId)) {
            // Token válido pero usuario inexistente (p. ej. BD en memoria reiniciada).
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesión no válida. Inicia sesión de nuevo.");
        }
    }

    /** Exige exactamente las preguntas 1..6, cada una una sola vez. */
    private Map<Integer, Integer> indexAndValidate(List<AnswerDto> answers) {
        if (answers == null || answers.size() != QUESTION_COUNT) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Debes responder las 6 preguntas.");
        }
        Map<Integer, Integer> indexed = new TreeMap<>();
        for (AnswerDto a : answers) {
            if (a == null || a.questionId() == null || a.score() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Respuesta incompleta.");
            }
            if (a.questionId() < 1 || a.questionId() > QUESTION_COUNT || a.score() < 1 || a.score() > 5) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Pregunta o puntaje fuera de rango (preguntas 1-6, escala 1-5).");
            }
            if (indexed.put(a.questionId(), a.score()) != null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "La pregunta " + a.questionId() + " está repetida.");
            }
        }
        return indexed;
    }

    /**
     * Ranking del Top 3:
     *  - Con señal de crisis, las categorías sensibles van primero (siempre).
     *  - Sin crisis, una categoría sensible solo es elegible si su puntaje >= 50.
     *  - Orden por puntaje desc; en empate, según tieBreakOrder() de la estrategia; luego por nombre.
     */
    private List<Category> rankCategories(Map<String, Double> scoresBySlug, boolean crisis) {
        Comparator<Category> order = Comparator
                .comparingInt((Category c) -> crisis && c.isSensitive() ? 0 : 1)
                .thenComparing(Comparator.comparingDouble(
                        (Category c) -> scoresBySlug.getOrDefault(c.getSlug(), 0.0)).reversed())
                .thenComparingInt((Category c) -> scoringStrategy.tieBreakOrder(c.getSlug()))
                .thenComparing(Category::getName);

        return categoryRepository.findAll().stream()
                .filter(c -> scoresBySlug.containsKey(c.getSlug()))
                .filter(c -> crisis || !c.isSensitive()
                        || scoresBySlug.get(c.getSlug()) >= SENSITIVE_MIN_SCORE)
                .sorted(order)
                .limit(TOP_CATEGORIES)
                .toList();
    }

    /**
     * Elige hasta 3 foros ACTIVOS:
     *  - Primera ronda: el mejor foro de cada categoría del Top 3 (en orden de ranking).
     *  - Segunda ronda: completa con los siguientes foros de esas categorías.
     *  - Categoría sensible: si tiene foros verificados, solo se recomiendan esos.
     */
    private List<Forum> pickForums(List<Category> topCategories) {
        if (topCategories.isEmpty()) return List.of();

        List<UUID> ids = topCategories.stream().map(Category::getId).toList();
        // Ya vienen ordenados: verificados primero, luego más recientes.
        Map<UUID, List<Forum>> byCategory = forumRepository.findActiveByCategoryIds(ids).stream()
                .collect(Collectors.groupingBy(f -> f.getCategory().getId(), LinkedHashMap::new, Collectors.toList()));

        List<Deque<Forum>> queues = new ArrayList<>();
        for (Category c : topCategories) {
            List<Forum> candidates = byCategory.getOrDefault(c.getId(), List.of());
            if (c.isSensitive() && candidates.stream().anyMatch(Forum::isVerifiedForum)) {
                candidates = candidates.stream().filter(Forum::isVerifiedForum).toList();
            }
            queues.add(new ArrayDeque<>(candidates));
        }

        List<Forum> picked = new ArrayList<>();
        boolean added = true;
        while (picked.size() < MAX_FORUMS && added) {
            added = false;
            for (Deque<Forum> q : queues) {
                if (picked.size() >= MAX_FORUMS) break;
                Forum f = q.pollFirst();
                if (f != null) {
                    picked.add(f);
                    added = true;
                }
            }
        }
        return picked;
    }

    // ------------------------------------------------------------- mapeos

    private CategoryScoreDto toCategoryScore(Category c, Map<String, Double> scoresBySlug) {
        return new CategoryScoreDto(
                c.getId().toString(), c.getSlug(), c.getName(), c.getColorHex(),
                c.isSensitive(), scoresBySlug.getOrDefault(c.getSlug(), 0.0));
    }

    private RecommendedForumDto toForumDto(Forum f) {
        return new RecommendedForumDto(
                f.getId().toString(), f.getTitle(), f.getDescription(),
                f.getCategory().getId().toString(), f.getCategory().getName(), f.isVerifiedForum());
    }

    private AssessmentHistoryItem toHistoryItem(DiagnosticAssessment a, Map<String, Category> categoriesById) {
        Map<String, Double> scores = fromJson(a.getScoresByCategoryJson(), SCORES_TYPE, Map.of());
        List<CategoryScoreDto> recommended = fromJson(a.getRecommendedCategoryIds(), IDS_TYPE, List.<String>of())
                .stream()
                .map(categoriesById::get)
                .filter(Objects::nonNull)
                .map(c -> toCategoryScore(c, scores))
                .toList();

        return new AssessmentHistoryItem(
                a.getId().toString(),
                a.getCreatedAt(),
                fromJson(a.getAnswersJson(), ANSWERS_TYPE, List.of()),
                scores,
                recommended
        );
    }

    private static List<AnswerDto> toAnswerList(Map<Integer, Integer> answers) {
        return answers.entrySet().stream()
                .map(e -> new AnswerDto(e.getKey(), e.getValue()))
                .toList();
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("No se pudo serializar la evaluación diagnóstica", e);
        }
    }

    private <T> T fromJson(String json, TypeReference<T> type, T fallback) {
        if (json == null || json.isBlank()) return fallback;
        try {
            return objectMapper.readValue(json, type);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Evaluación diagnóstica con JSON corrupto", e);
        }
    }
}