package com.mag.app;

import com.mag.app.metrics.GatewayMetrics;
import com.mag.app.upstream.SimpleHttpUpstreamClient;
import com.mag.core.upstream.UpstreamResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("mock")
class GatewayCacheIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private GatewayMetrics metrics;

    @MockBean
    private SimpleHttpUpstreamClient upstreamClient;

    @Test
    void routeCachePolicyControlsStorageAndMetrics() {
        when(upstreamClient.execute(any())).thenAnswer(invocation -> UpstreamResponse.builder()
                .statusCode(200)
                .header("Cache-Control", "max-age=60")
                .body("upstream")
                .build());

        long hitsBefore = metrics.getCacheHits();
        long missesBefore = metrics.getCacheMisses();
        String probe = UUID.randomUUID().toString();

        ResponseEntity<String> fastFirst = get("/api/fast?probe=" + probe);
        ResponseEntity<String> fastSecond = get("/api/fast?probe=" + probe);
        assertEquals(HttpStatus.OK, fastFirst.getStatusCode());
        assertEquals(HttpStatus.OK, fastSecond.getStatusCode());
        assertEquals(hitsBefore, metrics.getCacheHits());
        assertEquals(missesBefore, metrics.getCacheMisses());

        ResponseEntity<String> cacheFirst = get("/api/cacheable?probe=" + probe);
        ResponseEntity<String> cacheSecond = get("/api/cacheable?probe=" + probe);
        assertEquals(HttpStatus.OK, cacheFirst.getStatusCode());
        assertEquals(HttpStatus.OK, cacheSecond.getStatusCode());
        assertEquals(hitsBefore + 1, metrics.getCacheHits());
        assertEquals(missesBefore + 1, metrics.getCacheMisses());

        verify(upstreamClient, times(3)).execute(any());
    }

    @Test
    void upstreamServerErrorCountsAsBlockedNotAllowed() {
        when(upstreamClient.execute(any())).thenReturn(UpstreamResponse.builder()
                .statusCode(500)
                .body("upstream failure")
                .build());
        long allowedBefore = metrics.getAllowedRequests();
        long blockedBefore = metrics.getBlockedRequests();

        ResponseEntity<String> response = get("/api/fast?probe=" + UUID.randomUUID());

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        assertEquals(allowedBefore, metrics.getAllowedRequests());
        assertEquals(blockedBefore + 1, metrics.getBlockedRequests());
    }

    private ResponseEntity<String> get(String path) {
        return restTemplate.getForEntity("http://localhost:" + port + path, String.class);
    }
}
