package com.mag.app;

import com.mag.app.metrics.GatewayMetrics;
import com.mag.app.config.persistence.ConfigurationPersistence;
import com.mag.app.config.persistence.PersistedConfiguration;
import com.mag.core.resilience.CircuitBreaker;
import com.mag.gateway.config.RateLimitRuleConfig;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;

import java.util.UUID;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("mock")
class GatewayIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private CircuitBreaker circuitBreaker;

    @Autowired
    private ConfigurationPersistence persistence;

    @Autowired
    private GatewayMetrics metrics;

    private String getBaseUrl() {
        return "http://localhost:" + port;
    }

    private HttpHeaders createAdminHeaders() {
        HttpHeaders headers = new HttpHeaders();
        headers.set("Authorization", "Bearer change-me-before-production");
        return headers;
    }

    @Test
    @DisplayName("Demo dashboard static files are served correctly (MAG-FR-Demo)")
    void testDashboardStaticFiles() {
        ResponseEntity<String> htmlResponse = restTemplate.getForEntity(getBaseUrl() + "/index.html", String.class);
        assertEquals(HttpStatus.OK, htmlResponse.getStatusCode());
        assertTrue(htmlResponse.getBody().contains("Gateway Operations"));

        ResponseEntity<String> jsResponse = restTemplate.getForEntity(getBaseUrl() + "/dashboard.js", String.class);
        assertEquals(HttpStatus.OK, jsResponse.getStatusCode());
        assertTrue(jsResponse.getBody().contains("refreshMetrics"));
        assertTrue(jsResponse.getBody().contains("updateRouteLimit"));
    }

    @Test
    @DisplayName("Admin metrics require authorization credential (MAG-QR-07)")
    void testAdminMetricsSecurity() {
        // Without auth -> 401
        ResponseEntity<Map> unauth = restTemplate.getForEntity(getBaseUrl() + "/admin/metrics", Map.class);
        assertEquals(HttpStatus.UNAUTHORIZED, unauth.getStatusCode());

        // With auth -> 200 OK
        HttpEntity<?> entity = new HttpEntity<>(createAdminHeaders());
        ResponseEntity<Map> auth = restTemplate.exchange(getBaseUrl() + "/admin/metrics", HttpMethod.GET, entity, Map.class);
        assertEquals(HttpStatus.OK, auth.getStatusCode());
        assertNotNull(auth.getBody());
        assertTrue(auth.getBody().containsKey("circuitState"));
        assertTrue(auth.getBody().containsKey("allowedRequests"));
    }

    @Test
    @DisplayName("Admin routes API lists and updates active route rules (MAG-QR-07, MAG-QR-13)")
    void testAdminRoutesListingAndUpdating() {
        HttpEntity<?> getEntity = new HttpEntity<>(createAdminHeaders());
        ResponseEntity<List> routesResp = restTemplate.exchange(getBaseUrl() + "/admin/routes", HttpMethod.GET, getEntity, List.class);
        assertEquals(HttpStatus.OK, routesResp.getStatusCode());
        assertNotNull(routesResp.getBody());
        assertFalse(routesResp.getBody().isEmpty(), "Default seeded routes should be present");

        // Update cache TTL for route-cacheable via PUT
        Map<String, Object> updatePayload = Map.of("cacheTtlSeconds", 45, "cacheEnabled", true);
        HttpEntity<Map<String, Object>> putEntity = new HttpEntity<>(updatePayload, createAdminHeaders());
        ResponseEntity<Map> putResp = restTemplate.exchange(
                getBaseUrl() + "/admin/routes/route-cacheable",
                HttpMethod.PUT,
                putEntity,
                Map.class
        );
        assertEquals(HttpStatus.OK, putResp.getStatusCode());
        assertEquals(45, ((Number) putResp.getBody().get("cacheTtlSeconds")).intValue());
        assertEquals(45, persistence.load().orElseThrow().snapshot().getRoutes().stream()
                .filter(route -> route.getId().equals("route-cacheable"))
                .findFirst()
                .orElseThrow()
                .getCacheTtlSeconds());
    }

    @Test
    @DisplayName("Invalid admin route updates are rejected without changing persisted configuration")
    void testInvalidRouteUpdateDoesNotChangeConfiguration() {
        PersistedConfiguration before = persistence.load().orElseThrow();
        Map<String, Object> updatePayload = Map.of("cacheTtlSeconds", -1);
        HttpEntity<Map<String, Object>> putEntity = new HttpEntity<>(updatePayload, createAdminHeaders());

        ResponseEntity<Map> response = restTemplate.exchange(
                getBaseUrl() + "/admin/routes/route-cacheable",
                HttpMethod.PUT,
                putEntity,
                Map.class);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertTrue(((String) response.getBody().get("error")).contains("cacheTtlSeconds"));
        assertEquals(before, persistence.load().orElseThrow());
    }

    @Test
    @DisplayName("Admin route creation and deletion persist the active route snapshot")
    void testAdminRouteCreationAndDeletionArePersisted() {
        String routeId = "route-" + UUID.randomUUID();
        Map<String, Object> payload = Map.of(
                "id", routeId,
                "pathPattern", "/api/persisted",
                "upstreamUrls", List.of("http://localhost:9090/fast"),
                "methods", List.of("GET", "POST"),
                "authRequired", true,
                "cacheEnabled", false,
                "cacheTtlSeconds", 30,
                "priority", 10);
        HttpEntity<Map<String, Object>> postEntity = new HttpEntity<>(payload, createAdminHeaders());

        ResponseEntity<Map> created = restTemplate.exchange(
                getBaseUrl() + "/admin/routes",
                HttpMethod.POST,
                postEntity,
                Map.class);

        assertEquals(HttpStatus.CREATED, created.getStatusCode());
        assertTrue(persistence.load().orElseThrow().snapshot().getRoutes().stream()
                .anyMatch(route -> route.getId().equals(routeId)));

        ResponseEntity<Map> deleted = restTemplate.exchange(
                getBaseUrl() + "/admin/routes/" + routeId,
                HttpMethod.DELETE,
                new HttpEntity<>(createAdminHeaders()),
                Map.class);

        assertEquals(HttpStatus.OK, deleted.getStatusCode());
        assertFalse(persistence.load().orElseThrow().snapshot().getRoutes().stream()
                .anyMatch(route -> route.getId().equals(routeId)));
    }

    @Test
    @DisplayName("Admin route creation rejects routes without valid upstreams")
    void testAdminRouteCreationRejectsMissingUpstream() {
        Map<String, Object> payload = Map.of("id", "invalid-route", "pathPattern", "/api/invalid");
        HttpEntity<Map<String, Object>> postEntity = new HttpEntity<>(payload, createAdminHeaders());

        ResponseEntity<Map> response = restTemplate.exchange(
                getBaseUrl() + "/admin/routes",
                HttpMethod.POST,
                postEntity,
                Map.class);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertTrue(((String) response.getBody().get("error")).contains("upstreamUrls"));
    }

    @Test
    @DisplayName("Admin rate-limit rule is enforced by the gateway pipeline (MAG-FR-02)")
    void testAdminRateLimitRuleIsEnforced() {
        RateLimitRuleConfig rule = new RateLimitRuleConfig("route-fast", "fixed-window", 1, 60);
        HttpEntity<RateLimitRuleConfig> entity = new HttpEntity<>(rule, createAdminHeaders());
        ResponseEntity<RateLimitRuleConfig> configured = restTemplate.exchange(
                getBaseUrl() + "/admin/rules/route-fast",
                HttpMethod.PUT,
                entity,
                RateLimitRuleConfig.class);
        assertEquals(HttpStatus.OK, configured.getStatusCode());
        assertEquals(rule, persistence.load().orElseThrow().rateLimitRules().get("route-fast"));

        long allowedBefore = metrics.getAllowedRequests();
        long blockedBefore = metrics.getBlockedRequests();
        ResponseEntity<String> first = restTemplate.getForEntity(getBaseUrl() + "/api/fast", String.class);
        ResponseEntity<String> second = restTemplate.getForEntity(getBaseUrl() + "/api/fast", String.class);
        assertFalse(first.getStatusCode().isSameCodeAs(HttpStatus.TOO_MANY_REQUESTS));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, second.getStatusCode());
        assertEquals("1", second.getHeaders().getFirst("Retry-After"));
        boolean firstAllowed = first.getStatusCode().is2xxSuccessful();
        assertEquals(allowedBefore + (firstAllowed ? 1 : 0), metrics.getAllowedRequests());
        assertEquals(blockedBefore + (firstAllowed ? 1 : 2), metrics.getBlockedRequests());

        restTemplate.exchange(
                getBaseUrl() + "/admin/rules/route-fast",
                HttpMethod.DELETE,
                new HttpEntity<>(createAdminHeaders()),
                Map.class);
        assertFalse(persistence.load().orElseThrow().rateLimitRules().containsKey("route-fast"));
    }

    @Test
    @DisplayName("Gateway route with authRequired returns 401 when token is missing")
    void testAuthRequiredRejectsMissingToken() {
        // Route /api/items/** requires auth
        ResponseEntity<String> response = restTemplate.getForEntity(getBaseUrl() + "/api/items/123", String.class);
        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());
        assertTrue(response.getBody().contains("401 Unauthorized"));
        UUID.fromString(response.getHeaders().getFirst("X-Request-Id"));
    }

    @Test
    @DisplayName("Gateway response does not expose conflicting framing headers (MAG-FR-04)")
    void testCacheableResponseDoesNotExposeHopByHopFraming() {
        ResponseEntity<String> response =
                restTemplate.getForEntity(getBaseUrl() + "/api/items/123", String.class);

        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());
        assertFalse(response.getHeaders().containsKey("Transfer-Encoding"));
        assertNotNull(response.getHeaders().getFirst("X-Request-Id"));
    }

    @Test
    @DisplayName("Circuit breaker fail-fast: circuit in OPEN state blocks requests with 503 (MAG-QR-02)")
    void testCircuitBreakerFailsFastInGateway() {
        // Manually trip breaker to OPEN to test gateway response mapping
        circuitBreaker.onFailure();
        circuitBreaker.onFailure();
        circuitBreaker.onFailure();
        circuitBreaker.onFailure();
        circuitBreaker.onFailure();
        assertEquals("OPEN", circuitBreaker.getStateName());

        ResponseEntity<String> response = restTemplate.getForEntity(getBaseUrl() + "/api/fast", String.class);
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, response.getStatusCode());
        assertTrue(response.getBody().contains("503 Service Unavailable"));
    }
}
