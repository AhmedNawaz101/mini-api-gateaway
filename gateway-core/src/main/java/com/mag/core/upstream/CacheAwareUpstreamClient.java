package com.mag.core.upstream;

import com.mag.core.model.GatewayRequest;

import java.time.Duration;

/**
 * Upstream client that can apply route-level cache policy and report the outcome.
 */
public interface CacheAwareUpstreamClient extends UpstreamClient {

    CacheExecution executeWithCacheStatus(GatewayRequest request, boolean cacheEnabled, Duration cacheTtl);

    record CacheExecution(UpstreamResponse response, boolean cacheAttempted, boolean cacheHit) {
    }
}
