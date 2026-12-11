package com.entrenos.controller;

import com.entrenos.model.*;
import com.entrenos.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Base de datos propia para no mezclar auditorías con {@link ModerationControllerTest}. */
@SpringBootTest(properties = {
        "gemini.api.key=",
        "spring.datasource.url=jdbc:h2:mem:entrenos-forums;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE;MODE=PostgreSQL"
})
@AutoConfigureMockMvc
class ForumPublicationFlowTest {

    @Autowired private MockMvc mvc;
    @Autowired private ObjectMapper json;
    @Autowired private UserRepository users;
    @Autowired private PsychologistProfileRepository psychologists;
    @Autowired private CategoryRepository categories;
    @Autowired private AuditLogRepository auditLogs;
    @Autowired private ReportRepository reports;

    private UUID categoryId;
    private User owner;
    private User other;
    private User moderator;

    @BeforeEach
    void setUp() {
        categoryId = categories.findBySlug("depresion").orElseThrow().getId();
        owner = newUser(Role.ANONYMOUS);
        other = newUser(Role.ANONYMOUS);
        moderator = newUser(Role.ANONYMOUS);
    }

    @Test
    void verifiedForumOnlyForVerifiedPsychologistsAndListedFirst() throws Exception {
        User pending = newPsychologist(VerificationStatus.PENDING);
        User verified = newPsychologist(VerificationStatus.VERIFIED);
        String tag = UUID.randomUUID().toString().substring(0, 8);

        String community = createForum(owner, "Comunidad " + tag, null);
        assertThat(field(community, "isVerifiedForum").asBoolean()).isFalse();

        mvc.perform(as(pending, post("/api/v1/forums"))
                        .content(forumBody("Intento " + tag, true)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error.code").value("FORBIDDEN_ROLE"));

        String pendingForum = createForum(pending, "Pendiente " + tag, null);
        assertThat(field(pendingForum, "isVerifiedForum").asBoolean()).isFalse();

        String verifiedForum = createForum(verified, "Verificado " + tag, null);
        assertThat(field(verifiedForum, "isVerifiedForum").asBoolean()).isTrue();

        mvc.perform(get("/api/v1/forums").param("categoryId", categoryId.toString()).param("search", tag))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].title").value("Verificado " + tag))
                .andExpect(jsonPath("$[0].isVerifiedForum").value(true));
    }

    @Test
    void rejectsAdminsAndHtmlInForums() throws Exception {
        mvc.perform(as(newUser(Role.ADMIN), post("/api/v1/forums")).content(forumBody("Foro admin", null)))
                .andExpect(status().isForbidden());
        mvc.perform(as(owner, post("/api/v1/forums")).content(forumBody("<b>Hola</b> foro", null)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("INVALID_CONTENT"));
    }

    @Test
    void publishesSanitizedPostsAndRejectsHtmlOrHarmfulContent() throws Exception {
        String forumId = field(createForum(owner, "Hilo de prueba", null), "id").asText();

        mvc.perform(as(other, post("/api/v1/forums/" + forumId + "/posts"))
                        .content("{\"content\":\"  Hoy fue un día difícil, pero sigo aquí.  \"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.content").value("Hoy fue un día difícil, pero sigo aquí."))
                .andExpect(jsonPath("$.authorAlias").value(other.getAlias()))
                .andExpect(jsonPath("$.status").value("VISIBLE"))
                .andExpect(jsonPath("$.reactions.TE_APOYO").value(0));

        mvc.perform(as(other, post("/api/v1/forums/" + forumId + "/posts"))
                        .content("{\"content\":\"Mira esto <img src=x onerror=alert(1)>\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("INVALID_CONTENT"));

        mvc.perform(as(other, post("/api/v1/forums/" + forumId + "/posts")).content("{\"content\":\"hola\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("INVALID_LENGTH"));

        mvc.perform(as(other, post("/api/v1/forums/" + forumId + "/posts")).content("{\"content\":\"Eres idiota\"}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error.code").value("CONTENT_NEEDS_REWRITE"))
                .andExpect(jsonPath("$.moderation.decision").value("NEEDS_REWRITE"))
                .andExpect(jsonPath("$.moderation.suggestedText").isNotEmpty());

        mvc.perform(as(other, get("/api/v1/forums/" + forumId + "/posts")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void togglesReactionsAndPreventsDuplicateReports() throws Exception {
        String forumId = field(createForum(owner, "Reacciones", null), "id").asText();
        String postId = publish(owner, forumId);

        mvc.perform(as(other, post("/api/v1/posts/" + postId + "/reactions")).content("{\"reactionType\":\"TE_APOYO\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(true))
                .andExpect(jsonPath("$.counts.TE_APOYO").value(1));
        mvc.perform(as(other, post("/api/v1/posts/" + postId + "/reactions")).content("{\"reactionType\":\"TE_APOYO\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false))
                .andExpect(jsonPath("$.counts.TE_APOYO").value(0));
        mvc.perform(as(other, post("/api/v1/posts/" + postId + "/reactions")).content("{\"reactionType\":\"ME_GUSTA\"}"))
                .andExpect(status().isBadRequest());

        mvc.perform(as(other, post("/api/v1/posts/" + postId + "/reports")).content("{\"reason\":\"Comentario ofensivo\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("OPEN"));
        mvc.perform(as(other, post("/api/v1/posts/" + postId + "/reports")).content("{\"reason\":\"Otra vez\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void localModeratorsCanOnlyHidePostsInTheirForum() throws Exception {
        String forumA = field(createForum(owner, "Foro A", null), "id").asText();
        String forumB = field(createForum(other, "Foro B", null), "id").asText();
        String postA = publish(other, forumA);
        String postB = publish(owner, forumB);

        String assign = "{\"targetAlias\":\"" + moderator.getAlias() + "\"}";
        mvc.perform(as(other, post("/api/v1/forums/" + forumA + "/moderators")).content(assign))
                .andExpect(status().isForbidden());
        mvc.perform(as(owner, post("/api/v1/forums/" + forumA + "/moderators")).content(assign))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.alias").value(moderator.getAlias()));
        mvc.perform(as(owner, post("/api/v1/forums/" + forumA + "/moderators")).content(assign))
                .andExpect(status().isConflict());
        assertThat(auditLogs.findByEventTypeOrderByCreatedAtDesc("MODERATOR_ASSIGNED"))
                .anySatisfy(log -> {
                    assertThat(log.getActorId()).isEqualTo(owner.getId());
                    assertThat(log.getTargetId()).isEqualTo(forumA);
                });

        mvc.perform(as(owner, post("/api/v1/posts/" + postA + "/reports")).content("{\"reason\":\"Incumple normas\"}"))
                .andExpect(status().isCreated());

        String reason = "{\"reason\":\"Incumple norma de respeto\"}";
        mvc.perform(as(moderator, patch("/api/v1/posts/" + postB + "/hide")).content(reason))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error.code").value("FORBIDDEN_MODERATION"));
        mvc.perform(as(other, patch("/api/v1/posts/" + postA + "/hide")).content(reason))
                .andExpect(status().isForbidden());

        mvc.perform(as(moderator, patch("/api/v1/posts/" + postA + "/hide")).content(reason))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("HIDDEN"))
                .andExpect(jsonPath("$.hiddenReason").value("Incumple norma de respeto"));
        mvc.perform(as(moderator, patch("/api/v1/posts/" + postA + "/hide")).content(reason))
                .andExpect(status().isConflict());

        assertThat(auditLogs.findByEventTypeOrderByCreatedAtDesc("POST_HIDDEN"))
                .anySatisfy(log -> {
                    assertThat(log.getActorId()).isEqualTo(moderator.getId());
                    assertThat(log.getTargetId()).isEqualTo(postA);
                    assertThat(log.getReason()).isEqualTo("Incumple norma de respeto");
                });
        assertThat(reports.findByPostIdAndStatus(UUID.fromString(postA), ReportStatus.RESOLVED)).hasSize(1);

        mvc.perform(as(other, get("/api/v1/forums/" + forumA + "/posts")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("HIDDEN"))
                .andExpect(jsonPath("$[0].content").value("Contenido ocultado por moderación"));

        // El creador del foro B (sin ser moderador asignado) sí puede ocultar en su propio foro.
        mvc.perform(as(other, patch("/api/v1/posts/" + postB + "/hide")).content(reason))
                .andExpect(status().isOk());
    }

    private String createForum(User creator, String title, Boolean verified) throws Exception {
        return mvc.perform(as(creator, post("/api/v1/forums")).content(forumBody(title, verified)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
    }

    private String publish(User author, String forumId) throws Exception {
        String body = mvc.perform(as(author, post("/api/v1/forums/" + forumId + "/posts"))
                        .content("{\"content\":\"Gracias por compartir tu historia\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return field(body, "id").asText();
    }

    private String forumBody(String title, Boolean verified) {
        return "{\"categoryId\":\"" + categoryId + "\",\"title\":\"" + title + "\",\"description\":\"Espacio de apoyo\""
                + (verified != null ? ",\"verified\":" + verified : "") + "}";
    }

    private JsonNode field(String body, String name) throws Exception {
        return json.readTree(body).get(name);
    }

    private static MockHttpServletRequestBuilder as(User u, MockHttpServletRequestBuilder request) {
        RequestPostProcessor principal = user(u.getId().toString()).roles(u.getRole().name());
        return request.with(principal).contentType(MediaType.APPLICATION_JSON);
    }

    private User newUser(Role role) {
        String alias = role.name().substring(0, 3) + UUID.randomUUID().toString().substring(0, 8);
        return users.save(new User(alias, "hash", role));
    }

    private User newPsychologist(VerificationStatus status) {
        User user = newUser(Role.PSYCHOLOGIST);
        PsychologistProfile profile = new PsychologistProfile();
        profile.setUserId(user.getId());
        profile.setFullName("Profesional de prueba");
        profile.setLicenseNumber("LIC-" + UUID.randomUUID());
        profile.setVerificationStatus(status);
        psychologists.save(profile);
        return user;
    }
}
