package com.entrenos.strategy;

import com.entrenos.dto.ModerationDtos.Decision;
import com.entrenos.dto.ModerationDtos.Engine;
import com.entrenos.service.ModerationOrchestratorService;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTimeout;

class GeminiModerationStrategyTest {

    private static final String DRAFT = "Tu comentario no merece ser leído.";
    private final ObjectMapper mapper = new ObjectMapper();
    private HttpServer server;

    @BeforeEach
    void startServer() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.start();
    }

    @AfterEach
    void stopServer() {
        server.stop(0);
    }

    @Test
    void usesGeminiAndKeepsTheOriginalDraft() {
        var apiKey = new AtomicReference<String>();
        var sentDraft = new AtomicReference<String>();
        server.createContext("/", exchange -> {
            try (exchange) {
                apiKey.set(exchange.getRequestHeaders().getFirst("x-goog-api-key"));
                sentDraft.set(mapper.readTree(exchange.getRequestBody())
                        .at("/contents/0/parts/0/text").asText());
                byte[] body = """
                        {"candidates":[{"finishReason":"STOP","content":{"parts":[{"text":
                          "{\\"decision\\":\\"NEEDS_REWRITE\\",\\"suggestedText\\":\\"No comparto tu perspectiva.\\",\\"reason\\":\\"Lenguaje hiriente.\\"}"
                        }]}}]}
                        """.getBytes(StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(200, body.length);
                exchange.getResponseBody().write(body);
            }
        });

        var result = orchestrator(3000).analyze(DRAFT);
        assertThat(apiKey).hasValue("test-key");
        assertThat(sentDraft).hasValue(DRAFT);
        assertThat(result.engineUsed()).isEqualTo(Engine.GEMINI_API);
        assertThat(result.decision()).isEqualTo(Decision.NEEDS_REWRITE);
        assertThat(result.originalText()).isEqualTo(DRAFT);
        assertThat(result.suggestedText()).isEqualTo("No comparto tu perspectiva.");
    }

    @Test
    void skipsGeminiForLocalCrisis() {
        var calls = new CountDownLatch(1);
        server.createContext("/", exchange -> {
            calls.countDown();
            exchange.close();
        });

        var result = orchestrator(3000).analyze("He pensado en la AUTOLESIÓN.");
        assertThat(result.decision()).isEqualTo(Decision.CRISIS_RISK);
        assertThat(result.engineUsed()).isEqualTo(Engine.LOCAL_DICTIONARY);
        assertThat(calls.getCount()).isEqualTo(1);
    }

    @Test
    void fallsBackWhenGeminiReturnsQuotaError() {
        server.createContext("/", exchange -> {
            try (exchange) {
                exchange.sendResponseHeaders(429, -1);
            }
        });
        assertThat(orchestrator(3000).analyze("Eso es una estupidez").decision())
                .isEqualTo(Decision.NEEDS_REWRITE);
    }

    @Test
    void fallsBackWhenGeminiReturnsInvalidJson() {
        server.createContext("/", exchange -> {
            try (exchange) {
                byte[] body = "respuesta inválida".getBytes(StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(200, body.length);
                exchange.getResponseBody().write(body);
            }
        });
        assertThat(orchestrator(3000).analyze(DRAFT).engineUsed()).isEqualTo(Engine.LOCAL_DICTIONARY);
    }

    @Test
    void fallsBackWhenGeminiSendsHeadersButTheBodyStalls() {
        var headersSent = new CountDownLatch(1);
        var releaseBody = new CountDownLatch(1);
        server.createContext("/", exchange -> {
            try (exchange) {
                exchange.sendResponseHeaders(200, 100);
                exchange.getResponseBody().write('{');
                exchange.getResponseBody().flush();
                headersSent.countDown();
                releaseBody.await(5, TimeUnit.SECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });

        try {
            var service = orchestrator(1000);
            var result = assertTimeout(Duration.ofSeconds(3), () -> service.analyze("Eso es una estupidez"));
            assertThat(headersSent.getCount()).isZero();
            assertThat(result.engineUsed()).isEqualTo(Engine.LOCAL_DICTIONARY);
            assertThat(result.decision()).isEqualTo(Decision.NEEDS_REWRITE);
        } finally {
            releaseBody.countDown();
        }
    }

    private ModerationOrchestratorService orchestrator(long timeoutMs) {
        var gemini = new GeminiModerationStrategy(
                mapper, "test-key", "http://127.0.0.1:" + server.getAddress().getPort(), timeoutMs);
        return new ModerationOrchestratorService(new CrisisDetector(), gemini,
                new LocalDictionaryModerationStrategy(), event -> {});
    }
}
