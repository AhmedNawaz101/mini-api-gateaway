package com.mag.core.filter.impl;

import com.mag.core.config.RouteConfig;
import com.mag.core.exception.UpstreamTimeoutException;
import com.mag.core.filter.GatewayContext;
import com.mag.core.filter.GatewayFilter;
import com.mag.core.filter.PipelineBuilder;
import com.mag.core.model.GatewayRequest;
import com.mag.core.upstream.CacheAwareUpstreamClient;
import com.mag.core.upstream.UpstreamClient;
import com.mag.core.upstream.UpstreamResponse;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ForwardFilterTest {

    @Test
    void forwardsRequestIdAndCopiesUpstreamResponseWithoutContinuing() {
        UpstreamClient upstream = mock(UpstreamClient.class);
        when(upstream.execute(any())).thenReturn(UpstreamResponse.builder()
                .statusCode(201)
                .header("Content-Type", "text/plain")
                .body("created")
                .build());
        AtomicBoolean continued = new AtomicBoolean();
        GatewayFilter afterForward = (ctx, chain) -> continued.set(true);
        GatewayContext context = new GatewayContext(GatewayRequest.builder()
                .method("POST")
                .path("/resource")
                .header("X-Original", "preserved")
                .build());
        RouteConfig route = RouteConfig.builder().id("test").pathPattern("/resource").build();

        new PipelineBuilder(route)
                .withRequestId(new RequestIdFilter())
                .withForward(new ForwardFilter(upstream))
                .withRateLimit(afterForward)
                .build()
                .proceed(context);

        verify(upstream, times(1)).execute(any());
        org.mockito.ArgumentCaptor<GatewayRequest> requestCaptor =
                org.mockito.ArgumentCaptor.forClass(GatewayRequest.class);
        verify(upstream).execute(requestCaptor.capture());
        assertEquals("preserved", requestCaptor.getValue().getHeader("X-Original"));
        assertEquals(context.getAttribute(RequestIdFilter.HEADER_REQUEST_ID),
                requestCaptor.getValue().getHeader(RequestIdFilter.HEADER_REQUEST_ID));
        assertEquals(201, context.getResponse().getStatusCode());
        assertEquals("created", context.getResponse().getBody());
        assertEquals("text/plain", context.getResponse().getHeader("Content-Type"));
        assertEquals(context.getAttribute(RequestIdFilter.HEADER_REQUEST_ID),
                context.getResponse().getHeader(RequestIdFilter.HEADER_REQUEST_ID));
        assertFalse(continued.get());
    }

    @Test
    void propagatesUpstreamTimeoutForCentralExceptionMapping() {
        UpstreamClient upstream = mock(UpstreamClient.class);
        when(upstream.execute(any())).thenThrow(new UpstreamTimeoutException("timed out"));
        GatewayContext context = new GatewayContext(GatewayRequest.builder()
                .method("GET")
                .path("/resource")
                .build());
        RouteConfig route = RouteConfig.builder().id("test").pathPattern("/resource").build();

        assertThrows(UpstreamTimeoutException.class, () -> new PipelineBuilder(route)
                .withRequestId(new RequestIdFilter())
                .withForward(new ForwardFilter(upstream))
                .build()
                .proceed(context));
    }

    @Test
    void forwardsRouteCachePolicyAndActualOutcomeToContext() {
        CacheAwareUpstreamClient upstream = mock(CacheAwareUpstreamClient.class);
        UpstreamResponse response = UpstreamResponse.builder().statusCode(200).body("ok").build();
        when(upstream.executeWithCacheStatus(any(), org.mockito.ArgumentMatchers.eq(true),
                org.mockito.ArgumentMatchers.eq(Duration.ofSeconds(12))))
                .thenReturn(new CacheAwareUpstreamClient.CacheExecution(response, true, true));

        RouteConfig route = RouteConfig.builder()
                .id("cache-route")
                .pathPattern("/resource")
                .cacheEnabled(true)
                .cacheTtlSeconds(12)
                .build();
        GatewayContext context = new GatewayContext(GatewayRequest.builder()
                .method("GET")
                .path("/resource")
                .build());

        new PipelineBuilder(route)
                .withForward(new ForwardFilter(upstream, route))
                .build()
                .proceed(context);

        assertEquals(Boolean.TRUE, context.getAttribute(ForwardFilter.CACHE_ATTEMPTED_ATTRIBUTE));
        assertEquals(Boolean.TRUE, context.getAttribute(ForwardFilter.CACHE_HIT_ATTRIBUTE));
        verify(upstream).executeWithCacheStatus(any(), org.mockito.ArgumentMatchers.eq(true),
                org.mockito.ArgumentMatchers.eq(Duration.ofSeconds(12)));
    }

    @Test
    void stripsHopByHopHeadersAndForwardsEndToEndHeadersOnly() {
        UpstreamClient upstream = mock(UpstreamClient.class);
        when(upstream.execute(any())).thenReturn(UpstreamResponse.builder()
                .statusCode(200)
                .header("Content-Type", "application/json")
                .header("Content-Length", "50")
                .header("Transfer-Encoding", "chunked")
                .header("Connection", "keep-alive")
                .body("{\"ok\":true}")
                .build());
        GatewayContext context = new GatewayContext(GatewayRequest.builder()
                .method("GET")
                .path("/resource")
                .header("Connection", "close")
                .header("X-Original", "preserved")
                .build());
        RouteConfig route = RouteConfig.builder().id("test").pathPattern("/resource").build();

        new PipelineBuilder(route)
                .withRequestId(new RequestIdFilter())
                .withForward(new ForwardFilter(upstream))
                .build()
                .proceed(context);

        org.mockito.ArgumentCaptor<GatewayRequest> requestCaptor =
                org.mockito.ArgumentCaptor.forClass(GatewayRequest.class);
        verify(upstream).execute(requestCaptor.capture());
        assertEquals("preserved", requestCaptor.getValue().getHeader("X-Original"));
        assertFalse(requestCaptor.getValue().getHeaders().containsKey("Connection"));
        assertEquals("application/json", context.getResponse().getHeader("Content-Type"));
        assertFalse(context.getResponse().getHeaders().containsKey("Content-Length"));
        assertFalse(context.getResponse().getHeaders().containsKey("Transfer-Encoding"));
        assertFalse(context.getResponse().getHeaders().containsKey("Connection"));
    }
}
