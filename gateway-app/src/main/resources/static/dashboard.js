/**
 * MAG Demo Dashboard — JavaScript
 * =================================
 * Interacts with the Admin REST API (/admin/metrics, /admin/routes, /admin/rules)
 * and the Gateway Servlet entry point (/api/**).
 *
 * Security:
 *   - Admin credentials are typed into the UI only — NEVER stored in code or persisted (MAG-QR-07).
 */

const requestHistory = [];
let flakyCounter = 0;
let autoRefreshTimer = null;
let metricsRefreshPromise = null;
let lastMetricsSnapshot = null;
let metricsBaseline = null;
let metricsResetPending = false;
let metricsResetAt = null;
let routeConfigs = [];
let dispatchSequence = 0;
let dispatchInProgress = false;

function getAdminToken() {
    const input = document.getElementById('admin-token');
    return input ? input.value.trim() : '';
}

function authHeaders() {
    const token = getAdminToken();
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
        headers['Authorization'] = token.startsWith('Bearer ') ? token : 'Bearer ' + token;
    }
    return headers;
}

function setAuthStatus(connected, message) {
    const statusEl = document.getElementById('auth-status');
    if (!statusEl) return;
    statusEl.innerHTML = message;
    statusEl.style.color = connected ? 'var(--accent-emerald)' : 'var(--accent-amber)';
}

function showRoutesFeedback(message, isError) {
    const el = document.getElementById('routes-feedback');
    if (!el) return;
    el.textContent = message;
    el.className = 'feedback-banner ' + (isError ? 'feedback-error' : 'feedback-success');
    el.style.display = 'block';
    setTimeout(() => {
        if (el.textContent === message) {
            el.style.display = 'none';
        }
    }, 5000);
}

function markMetricsUnavailable(circuitState, color) {
    document.getElementById('metric-allowed').textContent = '—';
    document.getElementById('metric-blocked').textContent = '—';
    document.getElementById('metric-cache-ratio').textContent = '—';
    const detail = document.getElementById('metric-cache-detail');
    if (detail) detail.textContent = 'M-C Bounded LRU Cache (hits / misses)';
    const circuitElem = document.getElementById('metric-circuit-state');
    circuitElem.textContent = circuitState;
    circuitElem.style.color = color;
}

function metricsSnapshot(data) {
    return {
        allowed: Number(data.allowedRequests) || 0,
        blocked: Number(data.blockedRequests) || 0,
        cacheHits: Number(data.cacheHits) || 0,
        cacheMisses: Number(data.cacheMisses) || 0,
        cacheHitRatio: data.cacheHitRatio ?? '0.0%'
    };
}

function renderMetricSnapshot(snapshot) {
    let visible = snapshot;
    if (metricsResetPending) {
        metricsBaseline = { ...snapshot };
        metricsResetPending = false;
    }

    if (metricsBaseline) {
        if (snapshot.allowed < metricsBaseline.allowed
                || snapshot.blocked < metricsBaseline.blocked
                || snapshot.cacheHits < metricsBaseline.cacheHits
                || snapshot.cacheMisses < metricsBaseline.cacheMisses) {
            metricsBaseline = { allowed: 0, blocked: 0, cacheHits: 0, cacheMisses: 0 };
        }
        visible = {
            allowed: Math.max(0, snapshot.allowed - metricsBaseline.allowed),
            blocked: Math.max(0, snapshot.blocked - metricsBaseline.blocked),
            cacheHits: Math.max(0, snapshot.cacheHits - metricsBaseline.cacheHits),
            cacheMisses: Math.max(0, snapshot.cacheMisses - metricsBaseline.cacheMisses)
        };
        const totalCacheRequests = visible.cacheHits + visible.cacheMisses;
        visible.cacheHitRatio = totalCacheRequests === 0
            ? '0.0%'
            : `${((visible.cacheHits * 100) / totalCacheRequests).toFixed(1)}%`;
    }

    document.getElementById('metric-allowed').textContent = visible.allowed;
    document.getElementById('metric-blocked').textContent = visible.blocked;
    document.getElementById('metric-cache-ratio').textContent = visible.cacheHitRatio;
    const detail = document.getElementById('metric-cache-detail');
    if (detail) detail.textContent = `${visible.cacheHits} hits / ${visible.cacheMisses} misses`;
}

function resetMetricsView() {
    metricsBaseline = lastMetricsSnapshot ? { ...lastMetricsSnapshot } : null;
    metricsResetPending = !lastMetricsSnapshot;
    metricsResetAt = new Date();
    const updated = document.getElementById('metrics-updated');
    if (lastMetricsSnapshot) {
        renderMetricSnapshot(lastMetricsSnapshot);
    } else {
        document.getElementById('metric-allowed').textContent = '0';
        document.getElementById('metric-blocked').textContent = '0';
        document.getElementById('metric-cache-ratio').textContent = '0.0%';
        const detail = document.getElementById('metric-cache-detail');
        if (detail) detail.textContent = '0 hits / 0 misses';
    }
    if (updated) updated.textContent = 'View reset · server totals unchanged';
}

// =====================================================================
// Panel 1: Live Metrics
// =====================================================================

function refreshMetrics() {
    if (metricsRefreshPromise) return metricsRefreshPromise;

    const updated = document.getElementById('metrics-updated');
    if (!getAdminToken()) {
        markMetricsUnavailable('LOCKED', 'var(--accent-amber)');
        setAuthStatus(false, 'Admin token required — enter the token and select Apply');
        if (updated) updated.textContent = 'Enter admin token to load live totals';
        return Promise.resolve();
    }

    metricsRefreshPromise = (async () => {
        try {
            const response = await fetch('/admin/metrics', {
                method: 'GET',
                headers: authHeaders(),
                cache: 'no-store'
            });

            if (response.status === 401 || response.status === 403) {
                markMetricsUnavailable('LOCKED', 'var(--accent-amber)');
                setAuthStatus(false, 'Admin API rejected this token — check it and select Apply');
                if (updated) updated.textContent = 'Authentication required';
                return;
            }

            if (!response.ok) {
                throw new Error(`Metrics HTTP ${response.status}`);
            }

            const data = await response.json();
            const snapshot = metricsSnapshot(data);
            lastMetricsSnapshot = snapshot;
            renderMetricSnapshot(snapshot);
            setAuthStatus(true, 'Admin API connected');

            const circuitElem = document.getElementById('metric-circuit-state');
            const circuitHint = document.getElementById('metric-circuit-hint');
            const state = data.circuitState ?? '—';
            circuitElem.textContent = state;
            if (state === 'CLOSED') {
                circuitElem.style.color = 'var(--accent-emerald)';
                if (circuitHint) circuitHint.textContent = 'Normal operation — requests can reach the upstream';
            } else if (state === 'OPEN') {
                circuitElem.style.color = 'var(--accent-rose)';
                if (circuitHint) circuitHint.textContent = 'Fail-fast enabled — requests receive 503';
            } else {
                circuitElem.style.color = 'var(--accent-amber)';
                if (circuitHint) circuitHint.textContent = 'Testing upstream recovery';
            }
            if (updated) {
                updated.textContent = metricsResetAt
                    ? `View since ${metricsResetAt.toLocaleTimeString()}`
                    : `Updated ${new Date().toLocaleTimeString()}`;
            }
        } catch (err) {
            console.error('Failed to fetch metrics:', err);
            markMetricsUnavailable('OFFLINE', 'var(--accent-rose)');
            setAuthStatus(false, `Metrics refresh failed: ${err.message}`);
            if (updated) updated.textContent = 'Refresh failed — retry';
        }
    })().finally(() => {
        metricsRefreshPromise = null;
    });
    return metricsRefreshPromise;
}

// =====================================================================
// Panel 2: Routes and Rules Viewer & Editor
// =====================================================================

function renderRouteTable(routes, rulesByRoute) {
    if (!Array.isArray(routes) || routes.length === 0) {
        return '<div class="empty-state">No active routes are registered.</div>';
    }

    let html = `
            <table class="route-table">
                <thead>
                    <tr>
                        <th>Route</th>
                        <th>Pattern</th>
                        <th>Access</th>
                        <th>Cache TTL</th>
                        <th>Rate limit</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>`;

    routes.forEach(route => {
        const idEsc = escapeHtml(route.id);
        const authBadge = route.authRequired
            ? '<span class="route-badge is-protected">JWT required</span>'
            : '<span class="route-badge">Public</span>';
        const rateLimit = rulesByRoute.get(route.id);
        const currentAlg = rateLimit ? rateLimit.algorithm : 'fixed-window';

        html += `
            <tr>
                <td><span class="route-id">${idEsc}</span></td>
                <td><code>${escapeHtml(route.pathPattern)}</code></td>
                <td>${authBadge}</td>
                <td>
                    <div class="route-control">
                        <input type="number" min="0" id="ttl-${idEsc}" value="${route.cacheTtlSeconds ?? 0}"
                               aria-label="Cache TTL for ${idEsc}" />
                        <button type="button" data-action="update-ttl" data-route-id="${idEsc}"
                                class="btn-action btn-sm">
                            Save
                        </button>
                    </div>
                </td>
                <td>
                    <div class="route-control">
                        <input type="number" min="1" id="limit-${idEsc}"
                               value="${rateLimit ? rateLimit.limit : ''}" placeholder="Off"
                               aria-label="Request limit for ${idEsc}" />
                        <select id="alg-${idEsc}"
                                aria-label="Rate-limit algorithm for ${idEsc}">
                            <option value="fixed-window" ${currentAlg === 'fixed-window' ? 'selected' : ''}>fixed-window</option>
                            <option value="token-bucket" ${currentAlg === 'token-bucket' ? 'selected' : ''}>token-bucket</option>
                            <option value="sliding-window" ${currentAlg === 'sliding-window' ? 'selected' : ''}>sliding-window</option>
                        </select>
                    </div>
                    <small class="route-note">
                        ${rateLimit ? `Active: ${rateLimit.limit} / ${rateLimit.windowSeconds}s (${escapeHtml(rateLimit.algorithm)})` : 'Unlimited'}
                    </small>
                </td>
                <td>
                    <div class="route-control">
                        <button type="button" data-action="set-limit" data-route-id="${idEsc}"
                                class="btn-action btn-sm">
                            Apply
                        </button>
                        ${rateLimit ? `<button type="button" data-action="clear-limit" data-route-id="${idEsc}" class="btn-action btn-secondary btn-sm">Clear</button>` : ''}
                    </div>
                </td>
            </tr>`;
    });

    return `${html}</tbody></table>`;
}

async function loadRoutes() {
    const container = document.getElementById('routes-list');
    try {
        const [response, rulesResponse] = await Promise.all([
            fetch('/admin/routes', { method: 'GET', headers: authHeaders() }),
            fetch('/admin/rules', { method: 'GET', headers: authHeaders() })
        ]);

        if ([response.status, rulesResponse.status].some(status => status === 401 || status === 403)) {
            container.innerHTML = `
                <div style="color: var(--accent-rose); padding: 0.35rem 0;">
                    <strong>[Access Restricted]</strong> Enter the Admin Token in the top-right bar and click <strong>Apply</strong> to load routes and rate-limit controls.
                    <br><small style="color: var(--text-muted);">Local default token in <code>application.yml</code>: <code>change-me-before-production</code></small>
                </div>`;
            return;
        }

        if (!response.ok || !rulesResponse.ok) {
            container.innerHTML = `<span style="color: var(--accent-rose)">Failed to load routes (HTTP ${response.status})</span>`;
            return;
        }

        const routes = await response.json();
        const rules = await rulesResponse.json();
        routeConfigs = routes;
        const rulesByRoute = new Map(rules.map(rule => [rule.routeId, rule]));
        container.innerHTML = renderRouteTable(routes, rulesByRoute);
    } catch (err) {
        console.error('Failed to load routes:', err);
        container.innerHTML = `<span style="color: var(--accent-rose)">Error connecting to Admin API: ${escapeHtml(err.message)}</span>`;
    }
}

async function updateRouteTtl(routeId) {
    const input = document.getElementById(`ttl-${routeId}`);
    if (!input) return;
    const newTtl = parseInt(input.value, 10);
    if (isNaN(newTtl) || newTtl < 0) {
        showRoutesFeedback('Please enter a valid non-negative TTL value (0 or higher).', true);
        return;
    }

    try {
        const response = await fetch(`/admin/routes/${encodeURIComponent(routeId)}`, {
            method: 'PUT',
            headers: authHeaders(),
            body: JSON.stringify({ cacheTtlSeconds: newTtl, cacheEnabled: newTtl > 0 })
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            showRoutesFeedback(`Failed to update route: ${errData.error || response.statusText}`, true);
            return;
        }

        showRoutesFeedback(`✓ Updated ${routeId}: Cache ${newTtl > 0 ? 'ENABLED' : 'DISABLED'} (TTL: ${newTtl}s).`, false);
        await loadRoutes();
    } catch (err) {
        showRoutesFeedback(`Update error: ${err.message}`, true);
    }
}

async function updateRouteLimit(routeId) {
    const input = document.getElementById(`limit-${routeId}`);
    const algSelect = document.getElementById(`alg-${routeId}`);
    if (!input) return;
    const limit = parseInt(input.value, 10);
    const algorithm = algSelect ? algSelect.value : 'fixed-window';
    if (isNaN(limit) || limit <= 0) {
        showRoutesFeedback('Please enter a positive integer request limit (e.g. 2).', true);
        return;
    }

    try {
        const response = await fetch(`/admin/rules/${encodeURIComponent(routeId)}`, {
            method: 'PUT',
            headers: authHeaders(),
            body: JSON.stringify({
                routeId,
                algorithm,
                limit,
                windowSeconds: 60
            })
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            showRoutesFeedback(`Failed to update rate limit: ${errData.error || response.statusText}`, true);
            return;
        }

        showRoutesFeedback(`✓ Hot-reloaded ${routeId}: ${limit} req / 60s using ${algorithm}.`, false);
        await loadRoutes();
    } catch (err) {
        showRoutesFeedback(`Rate-limit update error: ${err.message}`, true);
    }
}

async function clearRouteLimit(routeId) {
    try {
        const response = await fetch(`/admin/rules/${encodeURIComponent(routeId)}`, {
            method: 'DELETE',
            headers: authHeaders()
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            showRoutesFeedback(`Failed to clear rate limit: ${errData.error || response.statusText}`, true);
            return;
        }

        showRoutesFeedback(`✓ Removed rate-limit rule for ${routeId} (now unlimited).`, false);
        await loadRoutes();
    } catch (err) {
        showRoutesFeedback(`Clear rule error: ${err.message}`, true);
    }
}

window.updateRouteTtl = updateRouteTtl;
window.updateRouteLimit = updateRouteLimit;
window.clearRouteLimit = clearRouteLimit;

// =====================================================================
// Panel 3: Request Tester & Demo Helpers
// =====================================================================

function explainOutcome(status, elapsedMs) {
    if (status === 200) {
        return '200 OK — the gateway returned a successful response.';
    }
    if (status === 401) {
        return '401 Unauthorized — the route requires a valid bearer token.';
    }
    if (status === 429) {
        return '429 Too Many Requests — the route limit was reached; check Retry-After.';
    }
    if (status === 503) {
        return '503 Service Unavailable — the circuit breaker is open or the service is unavailable.';
    }
    if (status === 504) {
        return '504 Gateway Timeout — the upstream did not respond before the timeout.';
    }
    if (status === 502) {
        return '502 Bad Gateway — the gateway could not complete its upstream connection.';
    }
    if (status === 404) {
        return '404 Not Found — check the request path and configured routes.';
    }
    return `HTTP ${status} received in ${elapsedMs} ms.`;
}

function delay(milliseconds) {
    return new Promise(resolve => setTimeout(resolve, milliseconds));
}

function routeForPath(path) {
    return routeConfigs.find(route => {
        const pattern = route.pathPattern;
        if (pattern.endsWith('/**')) {
            return path.startsWith(pattern.slice(0, -3));
        }
        if (pattern.endsWith('/*')) {
            return path.startsWith(pattern.slice(0, -2));
        }
        return path === pattern;
    });
}

function setFlowStep(index, state, message) {
    const step = document.querySelector(`[data-flow-step="${index}"]`);
    if (!step) return;
    step.classList.remove('is-active', 'is-done', 'is-error', 'is-skipped');
    if (state) step.classList.add(state);
    const stateLabel = step.querySelector('.flow-state');
    if (stateLabel && message) stateLabel.textContent = message;
}

function resetRequestFlow(method, path) {
    const route = routeForPath(path);
    const labels = [
        `${method} request received`,
        'Gateway assigns X-Request-Id',
        route ? (route.authRequired ? 'Validate bearer token' : 'Public route; auth not required') : 'Apply route auth policy',
        'Evaluate route rate limit',
        method === 'GET' && route && route.cacheEnabled ? 'Check configured response cache' : 'Cache bypassed for this request',
        'Check circuit state on cache miss',
        'Return cached response or call upstream'
    ];
    document.querySelectorAll('.flow-step').forEach((step, index) => {
        step.classList.remove('is-active', 'is-done', 'is-error', 'is-skipped');
        const state = step.querySelector('.flow-state');
        if (state) state.textContent = labels[index];
    });
}

async function animateRequestFlow(runId) {
    const steps = document.querySelectorAll('.flow-step');
    const stepDelay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 145;
    for (let index = 0; index < steps.length; index++) {
        if (runId !== dispatchSequence) return;
        setFlowStep(index, 'is-active', 'In progress');
        await delay(stepDelay);
        if (runId !== dispatchSequence) return;
        if (index < steps.length - 1) {
            setFlowStep(index, 'is-done', 'Complete');
        } else {
            setFlowStep(index, 'is-active', 'Waiting for response');
        }
    }
}

function finishRequestFlow(runId, status, requestId, networkFailed = false) {
    if (runId !== dispatchSequence) return;

    let terminalStep = 6;
    if (networkFailed) terminalStep = 6;
    else if (status === 401) terminalStep = 2;
    else if (status === 429) terminalStep = 3;
    else if (status === 503) terminalStep = 5;
    else if (status === 404 && !routeForPath(document.getElementById('tester-path').value.trim())) terminalStep = 0;

    for (let index = 0; index < terminalStep; index++) {
        setFlowStep(index, 'is-done', index === 1 && requestId ? requestId : 'Complete');
    }

    const failed = networkFailed || status >= 400;
    const terminalMessage = networkFailed
        ? 'No response'
        : indexStatusLabel(status);
    setFlowStep(terminalStep, failed ? 'is-error' : 'is-done', terminalMessage);
    for (let index = terminalStep + 1; index < 7; index++) {
        setFlowStep(index, 'is-skipped', 'Not reached');
    }
}

function indexStatusLabel(status) {
    return status >= 400 ? `HTTP ${status}` : `HTTP ${status} returned`;
}

function recordHistory(method, path, status, elapsedMs, requestId) {
    requestHistory.unshift({
        time: new Date().toLocaleTimeString(),
        method,
        path,
        status,
        elapsedMs,
        requestId: requestId ? requestId.slice(0, 8) : '—'
    });
    if (requestHistory.length > 6) {
        requestHistory.pop();
    }
    const container = document.getElementById('request-history');
    if (!container) return;
    container.innerHTML = requestHistory.map(item => {
        const color = item.status >= 200 && item.status < 300
            ? 'var(--accent-emerald)'
            : (item.status === 503 || item.status === 429 ? 'var(--accent-amber)' : 'var(--accent-rose)');
        return `<div class="history-item">
            <span>${escapeHtml(item.time)} ${escapeHtml(item.method)} ${escapeHtml(item.path)}</span>
            <span style="color:${color}; font-weight:600;">${item.status} (${item.elapsedMs}ms) [${escapeHtml(item.requestId)}]</span>
        </div>`;
    }).join('');
}

async function dispatchGatewayRequest() {
    const method = document.getElementById('tester-method').value;
    const path = document.getElementById('tester-path').value.trim();
    const token = document.getElementById('tester-token').value.trim();
    const result = document.getElementById('tester-result');
    const explainEl = document.getElementById('response-explain');

    if (dispatchInProgress) return;
    if (!path || (!path.startsWith('/api/') && !path.startsWith('/gateway/'))) {
        result.textContent = 'Enter a gateway path beginning with /api/ or /gateway/.';
        return;
    }

    dispatchInProgress = true;
    const sendButton = document.getElementById('btn-send-request');
    if (sendButton) {
        sendButton.disabled = true;
        sendButton.textContent = 'Dispatching request…';
    }
    result.setAttribute('aria-busy', 'true');
    result.textContent = `Dispatching ${method} ${path}…`;

    const headers = {};
    if (token) {
        headers['Authorization'] = token.startsWith('Bearer ') ? token : 'Bearer ' + token;
    }

    const startTime = performance.now();
    const runId = ++dispatchSequence;
    resetRequestFlow(method, path);
    const animation = animateRequestFlow(runId);
    try {
        const response = await fetch(path, { method, headers, cache: 'no-store' });
        const elapsedMs = Math.round(performance.now() - startTime);

        const responseText = await response.text();
        let formattedBody = responseText;
        try {
            const json = JSON.parse(responseText);
            formattedBody = JSON.stringify(json, null, 2);
        } catch (_) {
            // Keep raw text if not JSON
        }

        const headerLines = [];
        response.headers.forEach((val, key) => {
            headerLines.push(`${key}: ${val}`);
        });

        const statusColor = response.ok ? '#10b981' : (response.status === 503 || response.status === 429 ? '#f59e0b' : '#f43f5e');

        await animation;
        finishRequestFlow(runId, response.status, response.headers.get('x-request-id'));
        if (explainEl) {
            explainEl.textContent = explainOutcome(response.status, elapsedMs);
            explainEl.style.display = 'block';
        }

        result.innerHTML = `
<span style="color: ${statusColor}; font-weight: bold;">HTTP/1.1 ${response.status} ${escapeHtml(response.statusText || '')}</span>  <span style="color: var(--text-muted); font-size: 0.75rem;">(${elapsedMs} ms)</span>

<span style="color: var(--text-secondary); font-weight: 600;">[Headers]</span>
${escapeHtml(headerLines.join('\n')) || '(none)'}

<span style="color: var(--text-secondary); font-weight: 600;">[Body]</span>
${escapeHtml(formattedBody)}`;

        recordHistory(method, path, response.status, elapsedMs, response.headers.get('x-request-id'));
        await refreshMetrics();
    } catch (err) {
        await animation;
        finishRequestFlow(runId, 0, null, true);
        if (explainEl) {
            explainEl.textContent = `Request could not reach the gateway: ${err.message}`;
            explainEl.style.display = 'block';
        }
        result.textContent = `Gateway request failed: ${err.message}`;
    } finally {
        dispatchInProgress = false;
        if (sendButton) {
            sendButton.disabled = false;
            sendButton.textContent = 'Dispatch request';
        }
        result.setAttribute('aria-busy', 'false');
    }
}

function applyPreset(name) {
    const methodEl = document.getElementById('tester-method');
    const pathEl = document.getElementById('tester-path');
    const tokenEl = document.getElementById('tester-token');
    methodEl.value = 'GET';

    if (name === 'fast') {
        pathEl.value = '/api/fast';
        tokenEl.value = '';
    } else if (name === 'cache') {
        pathEl.value = '/api/cacheable';
        tokenEl.value = '';
    } else if (name === 'auth') {
        pathEl.value = '/api/items/123';
        tokenEl.value = '';
    } else if (name === 'slow') {
        pathEl.value = '/api/slow';
        tokenEl.value = '';
    } else if (name === 'flaky') {
        flakyCounter += 1;
        pathEl.value = `/api/flaky?n=${flakyCounter}`;
        tokenEl.value = '';
    }
    document.querySelectorAll('button[data-preset]').forEach(button => {
        button.classList.toggle('is-selected', button.getAttribute('data-preset') === name);
    });
}

function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function setupAutoRefresh() {
    const chk = document.getElementById('chk-auto-refresh');
    if (autoRefreshTimer) {
        clearInterval(autoRefreshTimer);
        autoRefreshTimer = null;
    }
    if (chk && chk.checked) {
        autoRefreshTimer = setInterval(() => {
            if (!document.hidden && getAdminToken()) {
                refreshMetrics();
            }
        }, 2000);
    }
}

function initDashboard() {
    if (window.location.protocol === 'file:') {
        const warn = document.getElementById('file-protocol-warning');
        if (warn) warn.style.display = 'block';
    }

    document.getElementById('btn-reset-metrics')?.addEventListener('click', resetMetricsView);
    document.getElementById('btn-reload-routes')?.addEventListener('click', loadRoutes);

    document.getElementById('btn-apply-token')?.addEventListener('click', () => {
        refreshMetrics();
        loadRoutes();
        setupAutoRefresh();
    });

    document.getElementById('admin-token')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            refreshMetrics();
            loadRoutes();
            setupAutoRefresh();
        }
    });

    document.getElementById('chk-auto-refresh')?.addEventListener('change', setupAutoRefresh);

    // Event delegation for route table buttons (Save TTL / Set Limit / Clear)
    document.getElementById('routes-list')?.addEventListener('click', (event) => {
        const btn = event.target.closest('button[data-action]');
        if (!btn) return;
        const action = btn.getAttribute('data-action');
        const routeId = btn.getAttribute('data-route-id');
        if (!routeId) return;

        if (action === 'update-ttl') {
            updateRouteTtl(routeId);
        } else if (action === 'set-limit') {
            updateRouteLimit(routeId);
        } else if (action === 'clear-limit') {
            clearRouteLimit(routeId);
        }
    });

    // Preset scenario buttons
    document.querySelectorAll('button[data-preset]').forEach(btn => {
        btn.addEventListener('click', () => {
            applyPreset(btn.getAttribute('data-preset'));
        });
    });

    document.getElementById('btn-send-request')?.addEventListener('click', dispatchGatewayRequest);

    document.getElementById('btn-send-burst')?.addEventListener('click', async () => {
        const burstBtn = document.getElementById('btn-send-burst');
        if (burstBtn) burstBtn.disabled = true;
        try {
            for (let i = 0; i < 3; i++) {
                await dispatchGatewayRequest();
            }
        } finally {
            if (burstBtn) burstBtn.disabled = false;
        }
    });

    document.getElementById('btn-clear-history')?.addEventListener('click', () => {
        requestHistory.length = 0;
        const container = document.getElementById('request-history');
        if (container) container.textContent = 'No requests sent yet.';
    });

    setupAutoRefresh();
    refreshMetrics();
    loadRoutes();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDashboard);
} else {
    initDashboard();
}
