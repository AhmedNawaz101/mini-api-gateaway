# Milestone 2 Execution Plan — Mini API Gateway (MAG)

> **Target:** Milestone 2 (Week 10) — SE423 (35% weight) + SE431 (35% weight)
> **Team:** Ahmad Nawaz (M-A, pipeline) · Anamta Akmal (M-B, M-E) · Jagtar Singh (M-C, M-D, dashboard)
> **Repository:** https://github.com/jagtar5/MiniApiGateway
> **Rubric sources:** SE423 M2 criteria (lines 124–135) · SE431 M2 criteria (lines 168–176 + white-box, SCM, RTM criteria)

---

## How to Read This Plan

| Symbol | Meaning |
|--------|---------|
| 🔴 **BLOCKS** | This task must finish before the named task can start |
| 🟡 **NEEDS** | This task needs an artifact/interface from the named task, but can proceed in parallel once that interface is defined |
| ✅ **Standalone** | No inter-task dependency |
| **[AN]** | Ahmad Nawaz owns this task |
| **[AA]** | Anamta Akmal owns this task |
| **[JS]** | Jagtar Singh owns this task |

---

## Phase 0 — Sprint Kickoff & Interface Contract Lock

**Duration:** Day 1–2 of the milestone sprint
**Goal:** Freeze all interfaces so each member can work independently on their modules.

This phase has no graded deliverables but prevents every other phase from blocking on each other.

### Task P0-1 — Freeze `GatewayFilter`, `UpstreamClient`, and `ConfigProvider` interfaces **[AN]**

**Standalone** — Ahmad owns the core contract layer.

- Confirm that `GatewayFilter`, `FilterChain`, `GatewayContext`, `GatewayRequest`, `GatewayResponse`, and `UpstreamClient` are fully committed to `gateway-core` on `main`.
- Publish `ConfigProvider` (read-only) and `ConfigSnapshot` immutable record so M-B and M-D can compile against them without a working M-E.
- Commit a skeleton `HttpUpstreamClient` (returns 501 stub) so M-C and M-D can wire their decorators.
- **Branch:** `feature/an-interface-lock`
- **Deliverable:** All interfaces merged to `main` via PR reviewed by AA or JS.

> 🔴 **BLOCKS:** P1-1, P1-2, P1-3, P1-5 (all module implementations depend on these contracts)

---

### Task P0-2 — Standing team agreements **[All]**

**Standalone**

- Confirm commit-prefix convention: `test:` (red), `feat:` (green), `refactor:`, `fix:`, `docs:`.
- Disable squash-merge on GitHub (if not already done) to preserve red-green-refactor trail.
- Confirm that `main` is branch-protected and CI must be green before merge.
- Assign the M2 Fagan inspection partner team (contact instructor now — Risk R7 is still open).
- **Deliverable:** A `docs/m2-kickoff.md` note with these agreements committed; R7 status updated in the risk register.

---

## Phase 1 — Core Module Implementation (SE423 Criteria: Working Core Architecture, Patterns, Defensive Programming, Concurrency)

**Duration:** Week 1–3 of the sprint
**Goal:** All five modules build, run, and pass their own unit tests. The end-to-end path works locally.

---

### Task P1-1 — Implement `RequestIdFilter` + `AuthFilter` (JWT validation) + `ForwardFilter` + central exception mapper **[AN]**

🟡 **NEEDS** P0-1 (interfaces merged)

**Module:** M-A — Proxy Pipeline

**TDD sequence (commit by commit):**
1. `test:` Write `RequestIdFilterTest` — assert `X-Request-Id` header set, unique per request, passes through chain.
2. `feat:` Implement `RequestIdFilter`.
3. `test:` Write `AuthFilterTest` — EP/BVA on token classes: valid, expired, bad signature, malformed, missing, `alg=none`. Expect `AuthenticationException`.
4. `feat:` Implement `AuthFilter` using the vetted JWT library (JJWT or nimbus). No `alg=none` bypass.
5. `test:` Write `ForwardFilterTest` — assert it calls `UpstreamClient.execute()` and writes response back.
6. `feat:` Implement `ForwardFilter` with timeout wiring.
7. `test:` Write `CentralExceptionMapperTest` — one test per exception subclass, assert correct HTTP status code.
8. `feat:` Implement `GatewayException` hierarchy + central mapper. No `catch(Exception e)` leaking 500s.
9. `test:` Short-circuit test — an `AuthFilter` rejection means `ForwardFilter` never runs (assert via mock spy).
10. `feat:` Wire filter chain through `FilterChain` + `PipelineBuilder`.

**Defensive programming checkpoints:**
- Null/empty JWT headers validated at the boundary.
- Malformed route config throws `InvalidConfigurationException`, not NPE.
- All exceptions go through the central mapper.

**Branch:** `feature/an-pipeline`
**Deliverable:** All 10+ test cases green; PR reviewed by JS.

> 🔴 **BLOCKS:** P1-4 (integration test needs a working pipeline)

---

### Task P1-2 — Implement Rate Limiting (Token Bucket + Fixed Window + Sliding Window Counter) + `RateLimiterFactory` + `KeyExtractor` **[AA]**

🟡 **NEEDS** P0-1 (interfaces merged)

**Module:** M-B — Identity & Traffic Control

**TDD sequence:**
1. `test:` Write `RateLimitAlgorithmContractTest` (parametrized on all three algorithms) — never exceeds limit, no exception on valid input, no negative counts.
2. `feat:` Implement `TokenBucketAlgorithm` with `ConcurrentHashMap.compute` atomic per-key update.
3. `feat:` Implement `FixedWindowAlgorithm` with `ConcurrentHashMap.compute`.
4. `feat:` Implement `SlidingWindowCounterAlgorithm` with `ConcurrentHashMap.compute`.
5. `test:` BVA at N-1, N, N+1 requests per window for each algorithm.
6. `test:` Edge-burst test — fixed window allows burst at window boundary that token bucket absorbs.
7. `feat:` Implement `RateLimiterFactory` with a `Map<String, Creator>` registry; adding a new algorithm = one class + one `register()` call.
8. `test:` OCP test — register a fourth dummy algorithm, assert no edits to existing files needed.
9. `feat:` Implement `JwtSubjectKeyExtractor` and `ClientIpKeyExtractor`.
10. `test:` Concurrency stress test — 100 threads firing at a limit of 100; assert leak count = 0.
11. `feat:` Implement `RateLimitFilter` wiring `KeyExtractor` + `RateLimiterRegistry`.

**Thread-safety checkpoints:**
- All state mutations via `ConcurrentHashMap.compute` (atomic check-then-act).
- No shared mutable field accessible without locking.

**Branch:** `feature/aa-rate-limiting`
**Deliverable:** Contract test + 3 algorithm tests + OCP test + stress test all green; PR reviewed by AN.

> 🔴 **BLOCKS:** P2-3 (SQA white-box test design on rate limiter)

---

### Task P1-3 — Implement Fast-Path Cache + Circuit Breaker State Machine **[JS]**

🟡 **NEEDS** P0-1 (interfaces merged)

**Modules:** M-C (Cache) + M-D (Resilience Engine)

> These two modules are assigned to JS and are **independent of each other** — implement in parallel branches.

#### Sub-task P1-3a — `CachingUpstreamClient` (M-C)

**TDD sequence:**
1. `test:` Cache hit test — call twice, assert upstream called once (mock spy).
2. `feat:` Implement `BoundedLruCache` (bounded, LRU eviction on overflow).
3. `test:` TTL expiry test — fake `Clock`, advance past TTL, assert cache miss.
4. `feat:` Implement TTL logic in `CachingUpstreamClient`.
5. `test:` Single-flight test — 100 concurrent cache misses on the same key produce exactly 1 upstream call.
6. `feat:` Implement single-flight with `ConcurrentHashMap<Key, CompletableFuture>`.
7. `test:` Security test — two different user keys never produce a cross-user hit.
8. `test:` Cache never serves a non-GET or non-200 response.
9. `feat:` Skip `Set-Cookie`/`private` headers in cache key logic.

**Branch:** `feature/js-cache`

#### Sub-task P1-3b — `CircuitBreaker` State Machine (M-D)

**TDD sequence:**
1. `test:` Closed→Open transition: failures reach threshold, next call is blocked (503).
2. `feat:` Implement `ClosedState` with `FailureWindow` using atomic counter.
3. `test:` Open→Half-Open transition: advance fake `Clock` past open timeout, assert probe is allowed.
4. `feat:` Implement `OpenState` with `openedAt` + `Clock`.
5. `test:` Half-Open→Closed on success; Half-Open→Open on failure.
6. `feat:` Implement `HalfOpenState`.
7. `test:` Concurrent failure test — 10 concurrent failures trigger exactly one OPEN transition (compare-and-set).
8. `feat:` Implement `CircuitBreaker` delegating to `CircuitState` via atomic CAS.
9. `test:` Cache-hit never reaches breaker test — assert `ResilientUpstreamClient` mock not called on cache hit.

**Branch:** `feature/js-resilience`
**Deliverable (P1-3):** Both sub-branches merged via PR; reviewed by AN.

> 🔴 **BLOCKS:** P2-3 (SQA white-box test design on circuit breaker)

---

### Task P1-4 — Implement `ConfigManager` + Admin REST API + Database schema + Hot Reload **[AA]**

🟡 **NEEDS** P0-1 (interfaces merged)

**Module:** M-E — Configuration & Admin

**TDD sequence:**
1. `test:` Schema validation test — reject route with negative TTL, missing upstream URL, missing path pattern.
2. `feat:` Write Flyway migration `V1__initial_schema.sql` with `routes`, `rate_limit_rules`, `config_versions` tables.
3. `feat:` Implement `ConfigRepository` (JPA) + `ConfigValidator`.
4. `test:` Immutable snapshot test — mutating a `ConfigSnapshot` field fails to compile (records are immutable).
5. `feat:` Implement `ConfigSnapshot` as a Java record; `AtomicReference<ConfigSnapshot>` in `ConfigManager`.
6. `test:` Hot-reload test — swap config under load (concurrent readers), assert zero dropped reads.
7. `feat:` Implement hot reload: validate → new snapshot → `AtomicReference.set()` (copy-on-write).
8. `test:` Last-known-good test — invalid new config rejected; old snapshot still served.
9. `test:` Admin API security test — CRUD calls without admin credential return 401/403.
10. `feat:` Implement Admin REST API endpoints (GET/POST/PUT/DELETE routes and rules).
11. `test:` Admin API validation test — bad payload returns 4xx naming the field and reason.

**Thread-safety checkpoints:**
- `AtomicReference.set()` is the only write path (no locks needed for readers).
- Validation always happens before snapshot swap.

**Branch:** `feature/aa-config-admin`
**Deliverable:** All tests green; Flyway migration runs cleanly; PR reviewed by JS.

> 🔴 **BLOCKS:** P1-5 (end-to-end integration needs config loaded from DB)

---

### Task P1-5 — End-to-End Integration Walk + Demo Dashboard **[JS]**

🟡 **NEEDS** P1-1 (pipeline), P1-4 (config from DB)

**Modules:** Shell wiring + Demo Dashboard (M-A support)

**Steps:**
1. Wire all filters in Spring Boot shell: `RequestIdFilter → AuthFilter → RateLimitFilter → ForwardFilter`.
2. Wire `CachingUpstreamClient → ResilientUpstreamClient → HttpUpstreamClient` decorator chain.
3. Confirm `ConfigSnapshot` is loaded from PostgreSQL at startup (Testcontainers integration test).
4. Start dummy upstreams (`/fast`, `/slow`, `/flaky`, `/cacheable`).
5. Smoke test: a valid JWT request reaches `/fast`; a missing JWT gets 401; N+1 requests get 429; circuit opens after injected failures.
6. Implement the three-panel demo dashboard (`resources/static/index.html`):
   - Panel 1: live metrics (allowed/blocked counts, cache hit ratio, circuit state).
   - Panel 2: routes and rules viewer with one editable limit via Admin API.
   - Panel 3: request tester (send request with typed token, show status and headers).
7. Admin token is typed into the page only — never stored in source code.

**Branch:** `feature/js-integration`
**Deliverable:** System builds and runs end-to-end; dashboard functional; PR reviewed by AN.

> 🔴 **BLOCKS:** Phase 3 (SQA SCM baseline + static analysis need a running build)

---

## Phase 2 — TDD Hardening & SOLID Verification (SE423 Criteria: TDD Baseline, Code Quality, Repository Discipline)

**Duration:** Overlapping with Phase 1 end / early Phase 3

---

### Task P2-1 — OCP Proof Test + LSP Contract Suite + SOLID code review **[AN]**

🟡 **NEEDS** P1-2 (rate limiters), P1-3 (upstream clients exist)

**Steps:**
1. Write the **OCP test**: register a new dummy `NoOpRateLimitAlgorithm`; assert no existing algorithm file is modified (use git diff check or assertion comment).
2. Write the **LSP parametrized contract test** on all three `RateLimitAlgorithm` implementations: `tryAcquire` never throws on valid input, never returns over-limit, never returns negative.
3. Write the **LSP test** on `UpstreamClient` implementations: all three are interchangeable through `ForwardFilter` (mock + real integration).
4. Review M-A and M-B code for SOLID violations; open GitHub Issues for any violations found.
5. Write inline comments citing which SOLID principle each interface decision demonstrates.

**Branch:** `feature/an-solid-tests`
**Deliverable:** OCP test, LSP contract test, and SOLID review notes committed; PR reviewed by AA.

---

### Task P2-2 — JaCoCo Coverage Baseline + CI Pipeline Verification **[AN]**

🟡 **NEEDS** All Phase 1 branches merged

**Steps:**
1. Run `mvn test jacoco:report` on the integrated codebase.
2. Record the current coverage percentage in `docs/m2-coverage-baseline.md`.
3. Confirm the GitHub Actions CI pipeline runs on push: Maven build → unit tests → JaCoCo report artifact → SpotBugs → Checkstyle.
4. Fix any CI failures (red badges are unacceptable before submission).
5. Tag `m2-baseline` annotated git tag after CI is green.

**Branch:** `feature/an-ci-baseline`
**Deliverable:** Green CI badge; `m2-coverage-baseline.md` committed; `m2-baseline` tag pushed.

> 🔴 **BLOCKS:** P3-2 (static analysis runs on this build), P3-4 (RTM update needs coverage data)

---

### Task P2-3 — Concurrent/Async Stress Tests + Thread-Safety Documentation **[AA]**

🟡 **NEEDS** P1-2 (rate limiter), P1-3b (circuit breaker)

**Steps:**
1. Write the 100-thread rate-limit stress test (already TDD'd in P1-2 — confirm it is merged and passing in CI).
2. Write the concurrent circuit-breaker transition test (already TDD'd in P1-3b — confirm merged).
3. Write the single-flight cache stampede test (already TDD'd in P1-3a — confirm merged).
4. Write `docs/thread-safety-strategy.md` mapping each hazard → strategy → verification, exactly as the M1 table defined.
5. Tag the document with the module owner who is responsible for each concurrent component.

**Branch:** `feature/aa-concurrency-doc`
**Deliverable:** All concurrent tests green in CI; `thread-safety-strategy.md` committed; PR reviewed by AN.

---

### Task P2-4 — Repository Discipline Audit **[JS]**

**Standalone**

**Steps:**
1. Audit GitHub contribution graph: every member must have meaningful, attributable commits on their branches.
2. Verify every merged feature branch has an associated PR with a non-author reviewer.
3. Verify all commits follow the `test:/feat:/refactor:/fix:/docs:` prefix convention.
4. Write a short `docs/m2-repo-discipline.md` listing: branch strategy followed, PR evidence (links), baseline tag location, and commit convention compliance.
5. Open issues for any missing attribution or convention violations and resolve them.

**Branch:** `docs/js-repo-audit`
**Deliverable:** `m2-repo-discipline.md` committed; all issues resolved before submission.

---

## Phase 3 — SQA Deliverables (SE431 Criteria: Inspection, Static Analysis, V&V, Test Design, SCM, RTM Update)

**Duration:** Overlapping with Phase 2 end

> [!IMPORTANT]
> SE431 evidence must be applied to the **actual M2 build**, not hypothetical artifacts. Start these tasks only after Phase 1 modules are functional.

---

### Task P3-1 — Fagan-Style Inspection of Rate Limiter + Circuit Breaker **[AA leads, AN + external inspector]**

🟡 **NEEDS** P1-2 (rate limiter), P1-3b (circuit breaker) merged and stable

**Required roles (Fagan process):**
- **Moderator:** AA
- **Author:** AN (or the author of the inspected code)
- **Readers/Inspectors:** JS + **one inspector from the paired external team** (arrange immediately via P0-2)
- **Recorder:** AA

**Inspection artifacts to produce:**
1. **Inspection Entry Criteria Checklist** — confirm code compiles, tests pass, documents ready.
2. **Inspection Checklist** (tailored to the rate limiter and breaker):
   - Race condition risks (check-then-act patterns).
   - Correct use of `ConcurrentHashMap.compute` (atomic, not get+put).
   - All state transitions covered (closed/open/half-open).
   - Correct exception types thrown.
   - No `alg=none` bypass, no secrets in logs.
3. **Defect Log** — for each finding: ID, location (file:line), description, severity (Major/Minor/Suggestion), author, status.
4. **Corrective-Action (CAPA) Tracking** — each defect links to a GitHub Issue; marked Closed or In-Progress by submission.
5. **Inspection Summary Report** — participants, code reviewed (lines), total defects, severity breakdown, inspection duration.

**Branch:** `docs/aa-inspection-report`
**Deliverable:** All inspection documents committed to `docs/inspection/m2/`; PR reviewed by AN.

> 🟡 **NEEDS** external team coordination (P0-2)

---

### Task P3-2 — Static Analysis Report (SpotBugs + Checkstyle) **[JS]**

🟡 **NEEDS** P2-2 (green CI baseline build)

**Steps:**
1. Run SpotBugs against `gateway-core` and `gateway-app`; export the HTML/XML report.
2. Run Checkstyle; export findings.
3. Triage every finding into one of three categories:
   - **Fixed** — describe the fix (link to commit).
   - **Deferred** — justify why it is acceptable to defer (not a real defect, low risk).
   - **False Positive** — justify why the tool is wrong.
4. Write `docs/static-analysis/m2-static-analysis-report.md`:
   - Tool name and version.
   - Total findings per tool.
   - Triage table (finding ID, description, category, resolution/justification, linked commit).
   - Summary of any significant findings linked to corrective action.
5. Fix all Major-severity findings before submission.

**Branch:** `docs/js-static-analysis`
**Deliverable:** Report committed; all Major findings resolved; PR reviewed by AA.

---

### Task P3-3 — V&V Plan (IEEE 1012) **[AN]**

**Standalone** (uses M1 requirements; does not depend on Phase 1 code being complete — can start early)

**Steps:**
1. Write `docs/vv-plan/m2-vv-plan.md` following IEEE 1012 structure:
   - **Purpose and scope** — what MAG subsystems are covered (M-A through M-E).
   - **Verification vs. Validation distinction** — clearly separate V from V for each activity.
   - **Planned V&V activities table:**
     | Activity | V or V | Requirement IDs | Method | Owner | Timing | Evidence |
     |----------|--------|-----------------|--------|-------|--------|---------|
     - E.g., "Static analysis of RateLimitAlgorithm" → V → MAG-FR-02, MAG-QR-01 → SpotBugs → JS → M2 → SpotBugs report
   - At least one activity per major requirement (MAG-FR-01 through MAG-QR-13).
   - Map activities to M2 vs. M3 milestones.
2. Reference the RTM IDs from the M1 SQA document consistently.

**Branch:** `docs/an-vv-plan`
**Deliverable:** V&V plan committed; PR reviewed by AA.

---

### Task P3-4 — Black-Box Test Design (EP + BVA) **[AA]**

🟡 **NEEDS** P1-2 (rate limiter working), P1-1 (auth filter working)

**Steps:**
1. Write `docs/test-design/m2-blackbox-test-design.md`.
2. Apply **Equivalence Partitioning** to at least:
   - JWT token classes: valid, expired, bad signature, malformed, missing, `alg=none` (MAG-QR-05).
   - Rate limit input: 0, 1, N-1, N, N+1 requests (MAG-FR-02).
   - Cache eligibility: GET/200, GET/non-200, non-GET/200, non-GET/non-200 (MAG-FR-03).
   - Admin API payloads: valid, missing required field, negative limit, malformed JSON (MAG-QR-13).
3. Apply **Boundary Value Analysis** to at least:
   - Rate limit: exactly at N and N+1.
   - TTL: 1 ms before expiry vs. 1 ms after expiry (using fake Clock).
   - Upstream timeout: at configured timeout and configured timeout + 1ms.
4. For each test case: ID, requirement ID (from RTM), input partition, expected output, test method reference.
5. Map every test case to a requirement ID in the RTM — this feeds directly into P3-7 (RTM update).

**Branch:** `docs/aa-blackbox-tests`
**Deliverable:** Document committed; at least 15 derived test cases with RTM links; PR reviewed by AN.

---

### Task P3-5 — White-Box Test Design (CFG + Cyclomatic Complexity + Basis Paths) **[JS]**

🟡 **NEEDS** P1-2 (rate limiter), P1-3b (circuit breaker code stable)

**Steps:**
1. Write `docs/test-design/m2-whitebox-test-design.md`.
2. Draw **Control Flow Graphs (CFGs)** for:
   - `RateLimitFilter.doFilter()` — branch on key extraction, algorithm decision, short-circuit.
   - `CircuitBreaker.allowRequest()` — branch on state (Closed/Open/HalfOpen).
   - `CachingUpstreamClient.execute()` — branch on hit/miss/single-flight.
3. Calculate **Cyclomatic Complexity** for each CFG: `V(G) = E - N + 2P`.
4. Derive **Basis Path test cases** from each CFG (one test case per independent path).
5. For each basis path test case: ID, module, path description, input trigger, expected output, RTM requirement ID.
6. Every basis path must correspond to a real JUnit test (can reference tests already written in Phase 1).

**Branch:** `docs/js-whitebox-tests`
**Deliverable:** CFGs (hand-drawn or tool-generated), complexity table, basis path test cases committed; PR reviewed by AA.

---

### Task P3-6 — SCM Quality-Gate Evidence Report **[JS]**

🟡 **NEEDS** P2-4 (repo discipline audit)

**Steps:**
1. Write `docs/scm/m2-scm-evidence.md`:
   - **Branching strategy** — the GitHub Flow variant from M1, with any deviations explained.
   - **Merge/quality gates** — CI must pass before merge, non-author reviewer required.
   - **Repository evidence** (with hyperlinks to actual PRs and commits):
     - At least 3 merged PRs with reviewer names.
     - Evidence of squash-merge being disabled.
     - The `m2-baseline` annotated tag.
     - Commit log showing `test:/feat:/refactor:` prefixes (paste or screenshot).
   - **Baseline management** — what `m2-baseline` tag represents, how to reproduce the build.
2. This document is also the SQA evidence for the repo discipline SE431 criterion.

**Branch:** `docs/js-scm-evidence`
**Deliverable:** Report committed; PR reviewed by AN.

---

### Task P3-7 — RTM v2, Risk Register Update, and Defect/CAPA Status **[AN]**

🟡 **NEEDS** P3-1 (inspection defects), P3-4 (black-box test IDs), P3-5 (white-box test IDs), P2-2 (coverage data)

**Steps:**
1. Update the RTM to **v2** in `docs/rtm/rtm-v2.md`:
   - Add test case IDs from P3-4 (black-box) and P3-5 (white-box) to each requirement row.
   - Add current implementation status (Implemented / Partial / Not started) for each requirement.
   - Add a "Coverage evidence" column linking to the JaCoCo report.
   - Ensure every requirement (MAG-FR-01 through MAG-QR-13) has at least one test case ID.
2. Update the **Risk Register** in `docs/risk-register.md`:
   - Add current status for R1–R7 (Open / Mitigated / Closed / Elevated).
   - Add residual risk where mitigation has been applied.
   - Add new risks discovered during M2 (e.g., from inspection findings or static analysis).
   - Use actual M2 evidence (stress test results, inspection findings, static analysis) to update probability/impact ratings.
3. Update the **Defect/CAPA table** from P3-1:
   - Mark each defect as Closed (link to fix commit) or In-Progress (with justification).

**Branch:** `docs/an-rtm-risk-update`
**Deliverable:** RTM v2 + updated risk register + CAPA table committed; PR reviewed by AA.

---

## Phase 4 — Integration, Documentation Finalization & Submission Prep

**Duration:** Final 2–3 days before Week 10 deadline

---

### Task P4-1 — Architecture/Design Documentation Update **[AN]**

🟡 **NEEDS** All Phase 1 modules merged

**Steps:**
1. Update `README.md`:
   - Architecture diagram (can re-use M1 component diagram but update if modules changed).
   - Build/test/run instructions (JDK, Maven, Docker, PostgreSQL).
   - Route configuration example.
   - Ownership table updated to reflect M2 status.
2. Write `docs/architecture-decisions/adr-001-fail-open-vs-closed.md` (if not already done).
3. Write `docs/architecture-decisions/adr-002-single-flight-cache.md`.
4. Write `docs/architecture-decisions/adr-003-snapshot-swap-vs-locking.md`.
5. Ensure pattern rationale (Chain of Responsibility, Strategy, State, Factory, Builder, Proxy) is documented in `docs/patterns.md` with: problem solved, rejected alternative, and how to verify it is genuine.

**Branch:** `docs/an-architecture-docs`
**Deliverable:** README + ADRs + patterns doc committed; PR reviewed by JS.

---

### Task P4-2 — AI Usage Log Update **[All, coordinated by AA]**

**Standalone**

Update `docs/ai-usage-log.md` with every significant AI-assisted activity during M2:

| Column | Required |
|--------|---------|
| Tool + version | e.g., Claude Sonnet 4.6 |
| Purpose | e.g., "generate boilerplate for TokenBucket" |
| Prompt summary | Short description |
| Material adopted | What was kept |
| Modifications made | What was changed/rewritten |
| Verification performed | Test results, manual review |

Every member must be able to explain and defend every line they claim as their own. Any AI-generated code not in the log that gets questioned in Q&A will lose individual marks.

**Branch:** `docs/aa-ai-log`
**Deliverable:** Updated AI usage log committed before final submission.

---

### Task P4-3 — Final Submission Package **[All, led by JS as M2 Team Lead/Integrator]**

🟡 **NEEDS** All Phase 3 documents, P2-2 (CI green + `m2-baseline` tag)

**Steps:**
1. Confirm all feature branches are merged to `main` and CI is green.
2. Verify `m2-baseline` annotated tag points to the correct commit.
3. Compile SE423 submission package:
   - Link to repository (`https://github.com/jagtar5/MiniApiGateway`).
   - Evidence document: `docs/m2-se423-evidence.md` covering all 7 SE423 M2 rubric criteria with links to code, tests, CI runs, and thread-safety docs.
4. Compile SE431 submission package:
   - Inspection report (`docs/inspection/m2/`).
   - Static analysis report (`docs/static-analysis/`).
   - V&V plan (`docs/vv-plan/`).
   - Black-box test design (`docs/test-design/m2-blackbox-test-design.md`).
   - White-box test design (`docs/test-design/m2-whitebox-test-design.md`).
   - SCM evidence (`docs/scm/m2-scm-evidence.md`).
   - RTM v2 + risk register + CAPA table (`docs/rtm/`, `docs/risk-register.md`).
5. Export PDFs of all documents.
6. Submit via Microsoft Teams (one submission per course, per team).

---

## Dependency Map Summary

```
P0-1 (Interface Lock)
   ├──► P1-1 (Pipeline + AuthFilter)     ──► P2-1 (SOLID tests)
   ├──► P1-2 (Rate Limiting)             ──► P2-3 (Concurrency stress tests)
   │                                     ──► P3-4 (Black-box test design)
   │                                     ──► P3-1 (Fagan inspection)
   ├──► P1-3 (Cache + Circuit Breaker)   ──► P3-5 (White-box test design)
   │                                     ──► P3-1 (Fagan inspection)
   └──► P1-4 (Config + Admin API)
           └──► P1-5 (End-to-End + Dashboard)
                   └──► P2-2 (JaCoCo CI baseline + m2-baseline tag)
                           ├──► P3-2 (Static analysis)
                           └──► P3-7 (RTM v2 + Risk Register)
                                   ◄── P3-1 (Inspection defects feed RTM)
                                   ◄── P3-4 (Black-box test IDs feed RTM)
                                   ◄── P3-5 (White-box test IDs feed RTM)

P2-4 (Repo Audit) ──► P3-6 (SCM Evidence)
P0-2 (Team Agreements) ──► P3-1 (External inspector arranged)
P3-3 (V&V Plan) — Standalone (can start Day 1)
P4-1 (Architecture Docs) — needs Phase 1 merged
P4-2 (AI Usage Log) — Standalone, ongoing
P4-3 (Submission) — needs all Phase 3 documents + P2-2
```

---

## Deliverable Checklist per Member

### Ahmad Nawaz (M-A: Pipeline)

| Task | Deliverable | SE423/431 Criterion |
|------|------------|---------------------|
| P0-1 | Interfaces committed to `main` | Enables all modules |
| P1-1 | `RequestIdFilter`, `AuthFilter`, `ForwardFilter`, central mapper, 10+ tests | Working core architecture, Patterns (Chain of Responsibility, Builder), Defensive programming |
| P2-1 | OCP test, LSP contract suite, SOLID inline comments | Code quality & SOLID adherence, TDD baseline |
| P2-2 | Green CI, JaCoCo baseline, `m2-baseline` tag | Repository discipline, TDD baseline |
| P3-3 | V&V plan (IEEE 1012) | SE431 V&V plan (15%) |
| P3-7 | RTM v2 + risk register update + CAPA | SE431 RTM/risk/defect (10%) |
| P4-1 | README + ADRs + patterns doc | SE423 repository discipline |

### Anamta Akmal (M-B: Rate Limiting, M-E: Config/Admin)

| Task | Deliverable | SE423/431 Criterion |
|------|------------|---------------------|
| P1-2 | 3 rate-limit algorithms + factory + key extractors + stress test | Working core architecture, Patterns (Strategy, Factory), Concurrency |
| P1-4 | Config manager + Admin API + Flyway schema + hot reload | Working core architecture, Defensive programming |
| P2-3 | Concurrency stress test confirmation + thread-safety doc | Concurrency & thread-safety implementation |
| P3-1 | Fagan inspection: moderator, defect log, CAPA, inspection report | SE431 formal inspection (20%) |
| P3-4 | Black-box test design (EP + BVA) with RTM links | SE431 black-box test design (15%) |
| P4-2 | AI usage log coordination | Academic integrity compliance |

### Jagtar Singh (M-C: Cache, M-D: Circuit Breaker, Dashboard)

| Task | Deliverable | SE423/431 Criterion |
|------|------------|---------------------|
| P1-3a | `CachingUpstreamClient` + LRU + TTL + single-flight + security tests | Working core architecture, Patterns (Proxy), Concurrency |
| P1-3b | `CircuitBreaker` state machine (Closed/Open/Half-Open) + atomic CAS | Working core architecture, Patterns (State), Concurrency |
| P1-5 | End-to-end shell wiring + demo dashboard (3 panels) | Working core architecture, Patterns verified in running system |
| P2-4 | Repository discipline audit + `m2-repo-discipline.md` | SE423 repository discipline, SE431 SCM |
| P3-2 | Static analysis report (SpotBugs + Checkstyle) | SE431 static analysis (15%) |
| P3-5 | White-box test design (CFG + cyclomatic complexity + basis paths) | SE431 white-box test design (15%) |
| P3-6 | SCM quality-gate evidence | SE431 SCM quality-gate (10%) |
| P4-3 | Final submission package assembly | Submission logistics |

---

## SE423 M2 Rubric Coverage Cross-Reference

| Criterion | Weight | Covered By |
|-----------|--------|-----------|
| Working core architecture | 20% | P1-1, P1-2, P1-3, P1-4, P1-5 |
| Design patterns implemented correctly | 20% | P1-1 (CoR+Builder), P1-2 (Strategy+Factory), P1-3 (Proxy+State) |
| Defensive programming & exception handling | 10% | P1-1 (central mapper, boundary validation), P1-4 (config validation) |
| Concurrency & thread-safety | 15% | P1-2 (rate limiter), P1-3 (cache+breaker), P2-3 (docs+tests) |
| Code quality & SOLID adherence | 15% | P2-1 (OCP/LSP tests), P1-1/P1-2/P1-3 (interface-based design) |
| TDD & automated test baseline | 10% | All P1 tasks (red-green-refactor commit trail), P2-2 (JaCoCo) |
| Repository discipline & contribution traceability | 10% | P2-4 (audit), P2-2 (tags, CI), P0-2 (conventions) |

## SE431 M2 Rubric Coverage Cross-Reference

| Criterion | Weight | Covered By |
|-----------|--------|-----------|
| Formal Fagan inspection report | 20% | P3-1 |
| Static analysis report | 15% | P3-2 |
| V&V plan (IEEE 1012) | 15% | P3-3 |
| Black-box test design (EP + BVA) | 15% | P3-4 |
| White-box test design (CFG + CC + basis paths) | 15% | P3-5 |
| SCM quality-gate evidence | 10% | P3-6, P2-4 |
| RTM, risk & defect/CAPA update | 10% | P3-7 |

---

> [!NOTE]
> This plan is designed so each task produces a **standalone, independently reviewable artifact** (code branch, test file, or document). No two members are writing to the same file at the same time. All inter-task dependencies are explicit, so if a blocking task slips, the dependent member can continue with a stub/mock and integrate later.

> [!WARNING]
> The external inspector for the Fagan inspection (P3-1) must be arranged **in Phase 0**. This is Risk R7 from the M1 risk register and the only task with a hard external dependency outside the team's control. Contact the instructor immediately.
