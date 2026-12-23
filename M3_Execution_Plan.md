# Milestone 3 Execution Plan - Mini API Gateway (MAG)

> **Target:** Milestone 3, Week 13 - SE423 and SE431  
> **Team:** Ahmad Nawaz (M-A and CI) | Anamta Akmal (M-B and M-E) | Jagtar Singh (M-C, M-D and dashboard)  
> **Repository:** https://github.com/jagtar5/MiniApiGateway  
> **Source of requirements:** `[Updated] SE423_SE431_Joint_Project_Guidelines.md`, Sections 3.1-3.2, 4, 6.1-6.2 and 8.

## Deadline and schedule rule

The guidelines identify M3 as **Week 13**. The user confirmed the calendar deadline date as **2026-12-07**; verify the exact time and submission location from the Microsoft Teams assignment or instructor announcement. Use `T = 2026-12-07` for the schedule below.

**T = [enter verified date, time and time zone]**

All schedule windows below are relative to that verified deadline. `T-14` means 14 calendar days before the deadline. If fewer than 14 days remain, compress the parallel work windows, but preserve the integration, final verification and submission gates. The final 48 hours are reserved for evidence reconciliation, PDF checks and submission; no new feature work is planned after the code-freeze gate.

## Team ownership and review

Construction ownership follows the current project roster and module responsibilities:

| Member | Primary construction ownership | M3 coordination role |
|---|---|---|
| Ahmad Nawaz (AN) | M-A Proxy Pipeline; supporting build/CI | SE423 integration and CI coordinator |
| Anamta Akmal (AA) | M-B Identity and Traffic Control; M-E Configuration and Admin | SE431 SQAP and RTM coordinator |
| Jagtar Singh (JS) | M-C Fast-Path Cache; M-D Resilience Engine; dashboard | Release, demo and SCM evidence coordinator |

Proposed cross-review rotation: **AN reviews AA; AA reviews JS; JS reviews AN.** Reviewers must not approve their own changes. Confirm coordination roles at kickoff; module ownership does not prevent members from helping or reviewing other modules.

## Working rules that prevent avoidable blockers

1. In Phase 0, record the current `main` commit, working-tree status, build command, required runtime configuration, requirement IDs and existing open defects. Keep M1/M2 records as history; update or link them rather than rewriting their findings.
2. Freeze public interfaces and route/configuration contracts before parallel implementation. Any necessary contract change must be proposed in a small PR with a compatibility note and reviewed by affected owners.
3. Keep implementation branches scoped to one owner/module. Do not edit another member's implementation without discussion and review. Use small PRs, preserve attributable `test:`, `feat:`, `refactor:`, `fix:`, `docs:` commits, and avoid squash-merging if it destroys the TDD trail.
4. All members can draft their own sections in the new M3 course templates in parallel. Each member fills their own contribution/evidence row for every phase; an item that does not apply must be marked `N/A` with a reason.
5. Work that can proceed before integration (test design refinement, SQAP outline, GQM questions, risk review, refactoring candidates, demo script) starts in parallel. Final test results, coverage, metrics, CAPA status and system claims are recorded only from the integrated candidate.
6. Merge work through PRs to the shared branch in announced integration windows. If a PR is blocked, its owner continues independent tests/documentation and records the blocker; other owners do not wait idle.
7. Treat the active `main` ruleset and passing CI status as merge gates. Verify the exact status-check context from a real Actions run before relying on it; do not merge while the required check is missing or failing.

## Phase schedule and exit gates

| Phase | Window | Focus | Exit gate |
|---|---|---|---|
| 0. Kickoff and contract freeze | T-14 to T-13 | Confirm deadline, baseline, requirements, interfaces, owners and branches | Verified `T`; task/requirement map; build succeeds on the agreed starting revision |
| 1. Parallel completion | T-12 to T-8 | Owner-scoped implementation, TDD, defect fixes and draft evidence | Each owner has focused tests and a reviewable PR; no unresolved interface decision |
| 2. Integration, refactoring and code freeze | T-7 to T-5 | Merge in dependency order, integration tests, three refactorings, concurrency/failure checks | Integrated candidate builds; code freeze at T-5; remaining issues are logged and owned |
| 3. Final verification and quality evidence | T-4 to T-3 | Execute prior test designs, measure coverage, run CI/static analysis, collect GQM data, update risks/CAPA/RTM | Evidence comes from the same identified candidate commit; failures and dispositions recorded |
| 4. Documentation, rehearsal and submission package | T-2 to T-1 | Complete templates, reconcile README/SQAP/RTM, compile PDFs, rehearse demo and Q&A | Two readable PDFs, reproducible build/demo instructions, submission checklist signed off |
| Submission | T | Submit once per course through Microsoft Teams | Submission receipt/link saved; final commit and any approved baseline tag recorded |


## Phase 1 - Parallel owner-scoped completion

All three implementation tracks begin after P0-3 and proceed concurrently. Each owner writes or updates focused tests before/with implementation, preserves backward-compatible contracts, and opens small PRs for independent review.

### P1-1 - M-A pipeline, integration seams and CI [AN]

- Review and complete the request pipeline, request identification, authentication/forwarding and structured cross-module error handling against the final requirements.
- Add or repair focused tests for normal, invalid and failure paths in M-A; preserve red-green-refactor commits.
- Confirm build/test CI triggers on push and PR. Capture genuine workflow runs; do not claim a green gate until it ran against the candidate revision.
- Provide interface notes and integration tests to AA and JS without taking over their modules.

### P1-2 - M-B and M-E completion [AA]

- Review rate limiting, key selection and configuration/admin behavior against current requirements and actual routes.
- Verify persistent storage/schema/migrations in the submission configuration; test configuration validation, update and reload/failure behavior.
- Add focused boundary, negative-input, authorization and concurrency tests. Update the implementation only in AA-owned files or through an agreed PR.
- Record any behavior not backed by a passing test as partial/open, not complete.

### P1-3 - M-C, M-D and dashboard completion [JS]

- Review cache eligibility, TTL, user isolation, bounded eviction and concurrent miss behavior; add focused regression tests for any gaps.
- Review circuit-breaker transitions, concurrent state changes, timeouts and failure recovery; add focused tests for any gaps.
- Verify the three-panel dashboard against actual APIs and the demo environment. Keep credentials out of source and documentation examples that could be mistaken for production secrets.
- Record known limitations and ensure the dashboard does not present unavailable or fabricated metrics.

### P1-4 - Shared quality work that does not need a merged build [All]

- Refine the M2 black-box and white-box cases into an execution checklist; retain their IDs and requirement links.
- Draft GQM goal/questions and metric collection definitions before collecting results.
- Inventory at least three genuine code smells/structural problems for Phase 2 refactoring; do not predeclare fixes that have not been implemented.
- Review existing risks, M2 analysis findings, inspection/CAPA items and RTM gaps. Each member adds evidence from their own module.
- Update the M3 AI usage log continuously with tool/model facts known to the member, adopted material, human changes and actual verification.

## Phase 2 - Integration, refactoring and code freeze

### P2-1 - Integrate in dependency order [AN coordinates; module owners merge]

- Merge reviewed PRs in small batches: core contracts and owner modules first, app wiring/configuration next, then end-to-end changes.
- Run module tests after each merge batch. Resolve conflicts with the owning member; do not overwrite another person's branch or code.
- Exercise the persistent-data configuration as well as the documented local/demo profile. Record which profile produced each result.
- Keep a single candidate commit/branch for final verification.

### P2-2 - Refactor at least three verified code smells [AN, AA and JS; each owns one or more fixes]

For each of at least three independently identified smells, record: finding and location, why it is a smell, owner, before/after diff or commit, behavior-preservation tests, and review. Refactor in scoped PRs; rerun affected tests and the integrated suite. Do not count formatting-only changes unless they address an identified structural problem.

### P2-3 - Concurrency and failure robustness [All; module owner leads each test]

- Run relevant cache single-flight, rate-limit and circuit-breaker concurrency tests on the integrated candidate.
- Demonstrate at least two deliberately tested failure scenarios (for example upstream timeout and intermittent/upstream failure), with expected behavior, actual status/result and recovery evidence.
- Record the protection against races/deadlocks and the actual test/result; do not infer safety from code inspection alone.
- Fix critical defects before code freeze. At **T-5**, stop feature work; later code changes require an agreed critical-fix PR and rerun of affected gates.

## Phase 3 - Final verification and SQA evidence

### P3-1 - Final test execution and coverage [AN leads; all owners supply cases]

- Execute the M2 black-box and white-box designs against the final candidate; preserve test IDs and RTM links.
- Run the complete automated test suite and JaCoCo (or the configured coverage tool). Save machine-generated output and report actual coverage for core business logic; verify the guideline threshold of at least 60%.
- Record test counts, skips, failures, environment/profile, command, tool version and candidate commit. Failed tests must have a disposition and corrective action.
- Rerun tests after every fix that changes tested behavior.

### P3-2 - Static analysis, CI and GQM collection [AN coordinates CI; all owners review findings]

- Run the configured static-analysis tools on the final candidate; save raw reports, tool versions and triage every finding.
- Confirm multiple genuine CI runs on the final branch/PR history and retain their links/statuses.
- Verify that the required status check in the active `main` ruleset matches the actual Actions check name, and capture evidence that a failing check prevents merge. Record the final merge methods, stale-review behavior, strict-check policy and bypass configuration.
- Collect real GQM data from builds, tests, coverage, defects, CI, review or other project evidence. Interpret the values and state limitations; no hypothetical or estimated results.

### P3-3 - Final SQAP, RTM, risk register, audit and CAPA [AA coordinates SQAP/RTM; JS coordinates risk/audit/SCM; all supply evidence]

- Integrate M1/M2 artifacts into a final IEEE 730 SQAP that reflects the submitted system and current quality practices.
- Update each RTM row with implementation status, executed tests, actual result, coverage/evidence and linked defects/CAPA.
- Update at least five continuous risks with probability, impact, priority, mitigation, owner, current status and residual risk where applicable; evaluate mitigation using M3 evidence.
- Review previous inspection, static-analysis, test and SCM findings. Mark CAPA closed only with evidence; otherwise retain it open with owner, reason and next action.
- Reconcile repository evidence against actual branches, commits, PR reviewers, CI runs and tags. Record missing evidence/deviations; never invent it.

## Phase 4 - Final documentation, rehearsal and submission

### P4-1 - Complete the two M3 course templates [All]

- Each member fills their own contribution row for every phase in both course documents, including evidence links and reviewer. Mark non-applicable work explicitly.
- SE423 document: actual architecture, modules, TDD, coverage, refactoring, concurrency, patterns/SOLID, CI, setup, demo and individual Q&A evidence.
- SE431 document: final SQAP, test execution/coverage, GQM, risks, audit/CAPA, RTM/SCM/defects, evidence references and Q&A preparation.
- Run a consistency pass: same commit, test totals, coverage, defects, risks and CI state across both documents and the repository.

### P4-2 - Documentation, AI log and release evidence [All; AN README/build, AA SQA consistency, JS release/SCM]

- Update README/setup instructions and architecture/pattern documentation to match the final implementation.
- Complete AI usage records for significant M3 assistance; each member verifies their own entries.
- Capture release commit and baseline state. Create an `m3-baseline` tag only if the team has approved the tag and release commit; never move an existing shared tag. Record absence or deviation.
- Attach the corrected, re-verified `main` ruleset evidence to the SCM report; confirm squash is disabled and the required CI context is active before final merge.
- Compile both LaTeX documents to PDF, fix only errors introduced by M3 edits, and inspect the resulting PDFs for missing text, broken references and unreadable tables.

### P4-3 - End-to-end demo and submission rehearsal [All; JS coordinates]

- Rebuild from the documented instructions on a clean/known environment or clean checkout when time permits.
- Rehearse a short end-to-end scenario using the submitted candidate, persistent configuration, representative success and failure behavior, and the dashboard.
- Each member explains their module, tests, one design decision, one failure/refactor, and their SQA evidence individually.
- Verify both PDFs, repository URL, final commit, required evidence and Teams upload location. Keep a backup demo video/screenshots only as supplemental evidence, not as a substitute for a working system.

## Dependency map and non-blocking strategy

```text
P0-1 deadline/baseline + P0-3 interface freeze
                    |
                    |
        +-----------+-----------+
        |           |           |
      P1-1 AN     P1-2 AA     P1-3 JS       (parallel owner branches)
        +-----------+-----------+
                    |
          P2-1 reviewed integration
                    |
      +-------------+--------------+
      |             |              |
 P2-2 refactor  P2-3 resilience  P3-2 static analysis prep
      +-------------+--------------+
                    |
       P3-1 final tests/coverage on candidate
                    |
 P3-2 GQM/CI + P3-3 SQAP/RTM/risk/CAPA/SCM
                    |
          P4-1 documents + P4-3 rehearsal
                    |
                 Submit at T
```

P1-1, P1-2 and P1-3 do not depend on one another after the interface freeze. Documentation outlines and evidence inventories can proceed during implementation. Only claims requiring the final build (actual test results, coverage, metrics, final CAPA status and release evidence) wait for the candidate commit.

## Member-by-member accountability

| Member | Construction evidence | SQA evidence lead | Required peer review |
|---|---|---|---|
| Ahmad Nawaz | M-A tests/fixes, build/CI, final README/setup evidence | Final test execution, coverage and GQM data | Review AA's implementation/evidence |
| Anamta Akmal | M-B/M-E tests/fixes, persistence/configuration evidence | Final SQAP and RTM integration | Review JS's implementation/evidence |
| Jagtar Singh | M-C/M-D/dashboard tests/fixes, demo/release evidence | Final risk register, audit/CAPA and SCM evidence | Review AN's implementation/evidence |

Every member remains responsible for recording their own changes, tests and explanations in both templates and the AI usage log.

## Final acceptance checklist

- [ ] Deadline date `T = 2026-12-07` recorded from user confirmation; exact time and submission logistics still require verification.
- [ ] All mandatory SE423 requirements are checked against the actual candidate, including persistent storage, 4+ functional modules, patterns, SOLID, concurrency, TDD, coverage and CI.
- [ ] Integrated system builds and the end-to-end demo works without a critical failure.
- [ ] At least 60% actual core-business-logic coverage is reported; test failures and exclusions are explained.
- [ ] At least three code-smell refactorings have before/after and regression-test evidence.
- [ ] Concurrency correctness and at least two deliberate failure scenarios have actual results.
- [ ] Multiple genuine CI runs and final static-analysis triage are linked.
- [ ] Active `main` ruleset requires PR approval and the exact passing Maven CI check; squash is disabled or any exception is explicitly approved and justified.
- [ ] Ruleset strict-status policy, stale-review handling, bypass actors and live verification are documented accurately.
- [ ] Final SQAP, GQM data, continuous risk register, audit/CAPA, RTM and SCM evidence are mutually consistent.
- [ ] Both M3 course documents and PDFs are reviewed by all three members; AI usage log is current.
- [ ] Release/tag status is verified; no shared tag was moved without approval.
- [ ] Teams submission receipt/link is retained for each course.
