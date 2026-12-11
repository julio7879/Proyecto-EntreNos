package com.entrenos.controller;

import com.entrenos.repository.AuditLogRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "gemini.api.key=")
@AutoConfigureMockMvc
class ModerationControllerTest {

    private static final String ACTOR_ID = "c34fc7ce-6e99-43f0-a914-7755d147f09b";
    private static final String PATH = "/api/v1/moderation/analyze";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private AuditLogRepository auditLogs;

    @Test
    @WithMockUser(username = ACTOR_ID)
    void matchesTheSrsResponseShapeWithoutGemini() throws Exception {
        mvc.perform(post(PATH).contentType(MediaType.APPLICATION_JSON)
                .content("{\"content\":\"Gracias por compartir\"}"))
                .andExpect(status().isOk())
                .andExpect(content().json("""
                        {
                          "decision": "SAFE",
                          "engineUsed": "LOCAL_DICTIONARY",
                          "originalText": "Gracias por compartir",
                          "suggestedText": null,
                          "reason": "El texto es seguro para publicar.",
                          "crisisAlert": {"triggered": false, "helplines": []}
                        }
                        """, true));
    }

    @Test
    @WithMockUser(username = ACTOR_ID)
    void returnsRewriteAndCrisisAndAuditsBothWithoutTheDraft() throws Exception {
        mvc.perform(post(PATH).contentType(MediaType.APPLICATION_JSON)
                .content("{\"content\":\"Eres idiota\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.decision").value("NEEDS_REWRITE"))
                .andExpect(jsonPath("$.suggestedText").isNotEmpty())
                .andExpect(jsonPath("$.crisisAlert.triggered").value(false));

        mvc.perform(post(PATH).contentType(MediaType.APPLICATION_JSON)
                .content("{\"content\":\"No quiero... seguir VIVIENDO.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.decision").value("CRISIS_RISK"))
                .andExpect(jsonPath("$.crisisAlert.triggered").value(true))
                .andExpect(jsonPath("$.crisisAlert.helplines").isNotEmpty());

        for (String type : new String[]{"FILTER_TRIGGERED", "CRISIS_ALERT_SHOWN"}) {
            assertThat(auditLogs.findByEventTypeOrderByCreatedAtDesc(type)).singleElement().satisfies(log -> {
                assertThat(log.getActorId()).isEqualTo(UUID.fromString(ACTOR_ID));
                assertThat(log.getMetadataJson()).isEqualTo("{\"engineUsed\":\"LOCAL_DICTIONARY\"}");
                assertThat(log.getReason()).isNull();
            });
        }
    }

    @Test
    @WithMockUser(username = ACTOR_ID)
    void rejectsMissingOrOversizedContent() throws Exception {
        mvc.perform(post(PATH).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post(PATH).contentType(MediaType.APPLICATION_JSON)
                .content("{\"content\":\"" + "a".repeat(2001) + "\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void requiresAuthentication() throws Exception {
        mvc.perform(post(PATH).contentType(MediaType.APPLICATION_JSON)
                .content("{\"content\":\"Gracias por compartir\"}"))
                .andExpect(status().isForbidden());
    }
}
