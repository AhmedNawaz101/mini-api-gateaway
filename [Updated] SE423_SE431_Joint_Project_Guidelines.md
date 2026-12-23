## Joint Semester Project

SE423 – Software Construction and Development × SE431 – Software Quality Assurance

This document is the official guideline for the semester project shared by both courses. It defines team formation, minimum technical requirements, the milestone schedule, and the exact rubric used to grade each milestone. Read it fully before your team starts.

## 1. Main Idea

Both courses grade the same running software system, viewed through two different lenses:

- SE423 (Construction) grades how the system is designed and built. Architecture, design patterns, SOLID compliance, defensive coding, concurrency, testing discipline, and refactoring.

- SE431 (SQA) grades how the system's quality is verified, validated, measured, and documented. Inspections, static/dynamic test design, SCM discipline, risk management, and a full IEEE 730 Software Quality Assurance Plan (SQAP).

Your SQA milestone work is only meaningful if it is genuinely applied to what your Construction side has built during the same milestone cycle. Therefore, keep the Construction and SQA work synchronized throughout the semester rather than treating them as separate activities or integrating them only immediately before a deadline.

## 2. Team Formation

- The class of 45 forms 15 teams of exactly 3 students each. The same team roster is used in both SE423 and SE431. Do not form different teams per course.

- All 3 members work across the whole system together; there is no sub-team layer. Each member should still take clear primary ownership of specific modules (Construction) and specific deliverables (SQA), so that individual contribution stays traceable, but the team itself is the working unit.

- Good example (module ownership within a 3-person team): Team (Ali, Sara, Bilal) is building (for example) a hospital appointment system. Ali owns Appointment Scheduling, Sara owns Patient Records, Bilal owns Notifications & Reminders. Each writes, tests, and can defend their own module in the demo. In SE431, they divide the SQA deliverables the same way each milestone (e.g., Sara leads the static analysis report for M2 while Ali and Bilal review it; roles rotate next milestone), so by the end everyone has led at least one quality deliverable and reviewed the rest.

- Bad example: All three members work on "whatever needs doing" with no fixed ownership, so in the demo none of them can clearly explain who built or verified a specific module, or one member quietly does the coding while the other two only "help" with the SQAP at the end. Both patterns make individual grading and peer evaluation meaningless.

- One member is the Team Lead / Integrator per course, responsible for final integration and the version-control repository. This role may rotate at each milestone.

- Submit your team roster and lead(s) by the deadline: 23 September 2026 (Wednesday).

## 3. Choose Your Own Project — Minimum Requirements

We are not handing you a list of approved project categories. Students may propose a project from any application domain in which the team has a genuine interest, subject to technical suitability, feasibility, ethical acceptability, and instructor approval. Your project will be evaluated technically, not by topic, so it must satisfy every minimum requirement below regardless of domain.

## 3.1 Minimum requirements — Construction side (SE423)

- A multi-module system: at least 4 distinct functional modules/features, each with real business logic (not a single-file CRUD demo).


- Object-oriented design demonstrating SOLID principles, with a short-written justification of where and why each principle was applied.

- At least three correctly implemented and justified design patterns, including at least one creational pattern and at least one structural or behavioral pattern. Additional patterns may strengthen the design-depth score only where they solve genuine design problems. You must be able to justify the choice in the demo.

- At least one genuinely concurrent or asynchronous operation, with a documented thread-safety strategy (locking, immutability, atomic variables, etc.).

- Defensive programming and structured exception handling across module boundaries.

- A persistent data layer (database or structured file storage) with a defined schema.

- An automated test suite built test-first (TDD), covering at least 60% of core business logic, with visible red-green- refactor history in your commits. (Avoid squash-merging feature branches into main if it flattens your incremental TDD commit trail; maintain traceable commit histories.)

- A hosted Git repository with a meaningful and individually attributable contribution history from every member. Repository evidence will be used as one source for verifying individual contribution.

- A basic CI pipeline that automatically builds and runs the test suite on push.

## 3.2 Minimum requirements — SQA side (SE431)

- A complete IEEE 730-structured Software Quality Assurance Plan (SQAP) covering all mandatory sections, written for this specific project (not generic filler text).

- A Requirements Traceability Matrix (RTM), kept up to date at every milestone.

- At least one formal, Fagan-style inspection of the codebase or design artifacts, with a documented defect log and corrective-action tracking (CAPA).

- The formal Fagan-style inspection at Milestone 2 must include at least one inspector from a different team (teams will be paired by the instructor), in addition to members of the team whose artifacts are being inspected. This introduces an element of independent review and prevents teams from exclusively reviewing their own work.

- A static analysis report from a real tool (SonarQube, ESLint, Pylint, Checkstyle, etc.) with findings triaged and resolved or justified.

- A dynamic test design covering both black-box techniques (Equivalence Partitioning, Boundary Value Analysis) and white-box techniques (Control Flow Graphs, Cyclomatic Complexity, Basis Path testing), executed with a coverage report.

- Documented SCM practices: branching strategy, merge/quality gates, and baseline management, with evidence from your actual repository.

- A Goal-Question-Metric (GQM) measurement program: at least one Goal, 2–3 Questions, and the metrics collected to answer them, using real data from the project.

- A continuously maintained risk register, initiated at Milestone 1 with at least 5 project or product quality risks and updated at every subsequent milestone. Each risk must include probability, impact, priority, mitigation strategy, owner, current status, and residual risk where applicable.

A team that satisfies every minimum requirement above has met the completeness threshold for the project. Full credit still depends on the correctness, quality, justification, integration, and verifiable evidence assessed through the milestone rubrics.

## 4. Milestone Schedule

| Week | SE423 deliverable | SE431 deliverable | Weight |
| --- | --- | --- | --- |
| Week 6 | M1 — Proposal, OOD & pattern plan | M1 — Quality requirements, RTM v1, SQAP scope | 15% |
| Week 10 | M2 — Working architecture, patterns, concurrency & verification baseline | M2 — Inspection, static analysis, V&V, test design & SCM baseline | 35% |
| Week 13 | M3 — Final integrated system, TDD, refactoring, CI & demo | M3 — Final SQAP, test execution, GQM, risk register & audit | 50% |


Each milestone weight applies to the project's own share of your final course grade (15% of the total SE423 grade, 10% of the total SE431 grade, per your course outlines).

## 5. Grading-Band Legend

Every rubric criterion below is scored against this same legend. Meeting the stated minimum makes the work eligible for evaluation but does not guarantee full marks. Full marks require correctness, justification, integration, technical maturity, and independently verifiable evidence. Work exceeding the minimum may distinguish performance within the relevant rubric criterion but cannot compensate for missing mandatory requirements. An intermediate score may be assigned where the evidence lies clearly between two bands.

| Band | Score | What will be checked |
| --- | --- | --- |
| Full Marks | 100% | All required evidence present, correct, and clearly justified. |
| Good | 80% | Present and mostly correct; minor gaps or weak justification. |
| Adequate | 60% | Present and partially correct, but superficial, incomplete, weakly integrated, or insufficiently justified. |
| Poor | 30% | Attempted but substantially incomplete, fundamentally flawed, barely functional, or unsupported by credible evidence. |
| Missing | 0% | Not submitted, not implemented, or not evidenced at all. |

## 6. Rubrics

Each milestone is scored out of 100 within its course, then converted to the milestone's weight shown in Section 4.

## 6.1 SE423 — Software Construction and Development

*Milestone 1 — SE423 (Week 6, worth 15% of the project grade)*

| Criterion |   | Weight Evidence checked |
| --- | --- | --- |
| Problem definition & requirement- to-minimum mapping | 15 | • Clear description of the chosen system and its users • Explicit mapping of each Section 3.1 minimum requirement to how it will be met |
| Module breakdown & ownership | 15 | • At least 4 modules identified with one-line scope each • Each module assigned to a named team member as primary owner |
| Object-oriented design (class/component diagram) | 25 | • Correct abstraction and encapsulation • Cohesion/coupling reasoning stated, not just a diagram |
| SOLID application plan | 20 | • Analyze all five SOLID principles and identify where each is relevant, not relevant, or not yet observable in the proposed design. • At least three principles must be demonstrated through concrete design decisions. Claims of non-applicability must be justified. |
| Design-pattern selection & justification | 15 | • Patterns chosen solve a stated problem in the design • Team can explain the alternative they rejected and why |
| Repository & documentation setup | 10 | • Repo created with branch strategy documented |


| Criterion |   | Weight Evidence checked |
| --- | --- | --- |
|   |   | • README with setup instructions present |
| Total | 100% |   |

## Milestone 2 — SE423 (Week 10, worth 35% of the project grade)

| Criterion |   | Weight Evidence checked |
| --- | --- | --- |
| Working core architecture | 20 | • System builds and runs end-to-end on the implemented core architecture • Module boundaries remain consistent with the M1 design; significant deviations are explained and justified • Substantial implementation progress is evident across the planned modules |
| Design patterns implemented correctly | 20 | • At least three correctly implemented patterns, including at least one creational and at least one structural or behavioral pattern • Each pattern addresses a genuine design problem and is correctly integrated into the running system • Selection rationale, maintainability benefit, and rejected alternative can be explained |
| Defensive programming & exception handling | 10 | • Input validation is applied at appropriate module/system boundaries • Structured, non-generic exception handling is implemented with suitable logging or error reporting |
| Concurrency & thread-safety implementation | 15 | • At least one genuine concurrent or asynchronous operation is implemented • A documented thread-safety strategy is present and consistent with the implementation |
| Code quality & SOLID adherence | 15 | • Actual implementation demonstrates appropriate application of SOLID principles • No major unjustified SOLID violations in reviewed modules • Reasonable cohesion and coupling are evident in the implemented system |
| TDD & automated-test baseline | 10 | • Automated tests are present and executed against implemented business logic • Repository evidence shows genuine red-green-refactor activity rather than tests being added only after implementation • Current coverage is measured and reported; the final ≥60% requirement is not yet required at this milestone |
| Repository discipline & contribution traceability | 10 | • Repository history shows continuous and individually attributable contributions • Commits, branches, pull requests/issues where used, and milestone work are meaningfully traceable to team members |
| Total | 100% |   |


*Milestone 3 — SE423 (Week 13, worth 50% of the project grade)*

| Criterion |   | Weight Evidence checked |
| --- | --- | --- |
| Final system completeness & correctness | 20 | • All 4+ planned functional modules are complete and integrated • All mandatory Section 3.1 construction requirements are satisfied • System is usable end-to-end and demonstrates the intended core functionality without critical failure |
| TDD test suite & coverage | 15 | • Automated tests cover at least 60% of core business logic • Coverage is measured using actual tool output • Test relevance and effectiveness are evaluated in addition to the percentage • Repository evidence demonstrates meaningful red-green- refactor development |
| Refactoring & code-smell remediation | 15 | • Before/after evidence of at least three identified code smells or structural problems being corrected • Refactoring preserves behavior and does not break the existing automated test suite |
| Concurrency correctness & robustness | 10 | • Concurrent/asynchronous functionality is tested for correctness • Evidence demonstrates reasonable protection against races, deadlocks, or related concurrency failures • System handles at least two injected or deliberately tested failure scenarios gracefully |
| CI/build pipeline | 10 | • Pipeline automatically builds and runs the automated test suite on push • Evidence from multiple genuine pipeline runs is provided |
| Architecture, SOLID & pattern integrity | 10 | • Architecture, SOLID decisions, and design patterns established earlier remain correctly integrated in the final system • Important deviations or redesign decisions are technically justified |
| Final documentation | 10 | • Architecture/design documentation reflects the final implementation • Pattern rationale, setup instructions, and README are current • Documentation and repository evidence are mutually consistent |
| Live demo & individual Q&A | 10 | • Final system is demonstrated using the submitted build • Every member can explain their owned module/contribution and defend relevant design, implementation, testing, and refactoring decisions |
| Total | 100% |   |


## 6.2 SE431 — Software Quality Assurance

*Milestone 1 — SE431 (Week 6, worth 15% of the project grade)*

| Criterion |   | Weight Evidence checked |
| --- | --- | --- |
| Quality requirements (ISO/IEC 25010) | 20 | • Relevant SQuaRE quality characteristics identified for this specific system • Each characteristic tied to a concrete, testable requirement |
| Requirements Traceability Matrix v1 20 |   | • Requirements listed with unique IDs • Initial mapping to planned test approach per requirement |
| SQAP scope & outline | 20 | • All mandatory IEEE 730 sections listed with a one-line plan for each |
| Cost of Quality & quality-culture statement | 15 | • Team identifies expected prevention/appraisal/failure costs for this project |
| Standards awareness | 10 | • Brief, specific (not generic) discussion of how 12207/29110/CMMI relate to this project's scale |
| Initial risk register | 10 | • At least 5 project or product quality risks identified • Probability, impact, priority, mitigation, and owner recorded |
| Documentation quality | 5 | • Clear structure, correct terminology, no filler text |
| Total | 100% |   |

*Milestone 2 — SE431 (Week 10, worth 35% of the project grade)*

| Criterion |   | Weight Evidence checked |
| --- | --- | --- |
| Formal (Fagan-style) inspection report | 20 | • Formal inspection is performed on actual project code/design artifacts • Required inspection roles/process are evidenced • At least one inspector is from another team as required • Defect log records identified findings, severity, and corrective-action tracking |
| Static analysis report | 15 | • A real static-analysis tool is run against the actual codebase • Findings are meaningfully triaged as fixed, deferred, or justified false positives • Significant findings are linked to corrective action where appropriate |
| V&V plan (IEEE 1012) | 15 | • Verification and validation activities are clearly distinguished • Planned V&V activities are tied to actual project requirements and the remaining milestone • Responsibilities, timing, and intended evidence are identified |
| Black-box test design | 15 | • Equivalence Partitioning and Boundary Value Analysis are applied to real project inputs/requirements • Derived test cases are traceable to requirement IDs in the RTM |


| Criterion |   | Weight Evidence checked |
| --- | --- | --- |
| White-box test design | 15 | • Control Flow Graphs and Cyclomatic Complexity are produced for selected key modules • Basis Path test cases are derived from the analyzed control flow |
| SCM quality-gate evidence | 10 | • Branching/merge strategy is documented and followed in the actual repository • Evidence of repository controls, review/merge practices, and baseline discipline is provided |
| RTM, risk & defect/CAPA update | 10 | • RTM reflects the implemented M2 build rather than only the original proposal • Risk register is updated using architecture, inspection, static- analysis, testing, and SCM evidence • Inspection defects and CAPA status are current |
| Total | 100% |   |

*Milestone 3 — SE431 (Week 13, worth 50% of the project grade)*

| Criterion |   | Weight Evidence checked |
| --- | --- | --- |
| Final IEEE 730 SQAP | 25 | • All mandatory SQAP sections are complete and specific to the submitted project • The SQAP is internally consistent with the actual final system, repository, test evidence, risks, SCM practices, and quality activities • Earlier milestone artifacts are integrated rather than copied as disconnected sections |
| Final test execution & coverage report | 20 | • Black-box and white-box test cases designed previously are executed against the final build • Actual results and coverage numbers are reported rather than estimated • Failed tests, defects, and resulting corrective actions are documented • Relevant tests remain traceable to requirement IDs |
| GQM measurement program | 15 | • At least one Goal and 2–3 corresponding Questions are defined • Metrics are derived to answer those questions • Actual project data is collected and interpreted rather than presented hypothetically |
| Final risk register | 15 | • Risk register demonstrates continuous updates from M1 through M3 • At least five risks include probability, impact, priority, mitigation, owner, current status, and residual risk where applicable • Mitigation effectiveness is evaluated using actual project evidence |
| Final audit & CAPA closure | 10 | • Previous inspection, static-analysis, testing, audit, or quality findings are reviewed |


| Criterion |   | Weight Evidence checked |
| --- | --- | --- |
|   |   | • CAPA items are shown as closed or explicitly retained as open with justification • Final quality status is consistent with the submitted system and SQAP |
| Final RTM, SCM & defect traceability | 5 | • RTM reflects the final system and verification status • Repository/SCM evidence is consistent with documented quality gates • Outstanding defects and their dispositions are traceable |
| Final presentation & individual Q&A | 10 | • Team presents the final quality-assurance evidence • Every member can explain the quality activities they owned and defend relevant findings, decisions, measurements, or corrective actions when questioned individually |
| Total | 100% |   |

## 7. Individual Marks in a 3-Person Team

Team milestone scores are not automatically awarded equally to every member. Each individual milestone mark will contain:

- 80% Team Evidence Score: Based on the quality of the shared system, repository, documentation, and milestone deliverables.

- 20% Individual Evidence Score: Based on the student’s verifiable contribution, understanding, and participation.

Individual Milestone Mark = (Team Evidence Score × 0.80) + (Individual Evidence Score × 0.20)

Note: The milestone rubric produces the Team Evidence Score out of 100. This score contributes 80% of the individual milestone mark, while the separately determined Individual Evidence Score, also recorded out of 100, contributes the remaining 20%.

The Individual Evidence Score will be determined using:

- individually attributable commits, pull requests, issues, tests, and document revision history;

- completion and quality of assigned responsibilities;

- participation in reviews, integration, and milestone activities;

- ability to explain and defend claimed work during individual questioning;

- confidential peer evaluations submitted by all team members.

Peer evaluation is supporting evidence and does not directly determine the individual mark. The instructor may adjust the Individual Evidence Score where peer ratings conflict with repository history, submitted artifacts, milestone demonstrations, or individual questioning.

## Additional rules:

- Every student must submit a confidential peer evaluation, including a self-evaluation. Failure to submit it may reduce the Individual Evidence Score.

- Commit count alone will not be treated as proof of contribution. The relevance, difficulty, quality, and verifiability of the contribution will be considered.

- Contributions made outside the repository must be supported by document history, review records, assigned tasks, or other verifiable evidence.

- A student who cannot explain or defend work claimed as their contribution may receive reduced or zero marks for the relevant part of the Individual Evidence Score.


- Low or unverifiable contribution identified at a milestone may trigger an individual meeting with the instructor and, where appropriate, a formal contribution-improvement plan for the next milestone.

- Peer evaluations that appear coordinated, retaliatory, or inconsistent with available evidence may be disregarded.

- The Individual Evidence Score may differ between SE423 and SE431 because contribution and understanding will be evaluated separately for each course.

## 8. Submission & Demo Logistics

- Submit each milestone through the Assignment posted in the relevant Microsoft Teams channel, one submission per team, per course.

- Include the relevant document(s)/report(s) as PDF and a link to the hosted version-control repository. For M2, teams must be prepared to demonstrate the relevant working build or evidence on request; M3 includes the final project demonstration and individual Q&A as specified in the milestone rubrics.

- Late submissions: standard course late-submission policy applies per milestone, not just the final deadline.

- Construction and SQA work must remain synchronized throughout each milestone cycle. SE431 evidence will be graded on whether the quality activities were genuinely applied to the actual SE423 system/build produced during that milestone cycle, rather than to hypothetical or disconnected artifacts.

## 9. Academic Integrity & AI Use

The use of AI-assisted development tools is permitted in this project. However, assessment is based on whether the team understands, verifies, and can defend the work it submits. Any team member who is unable to explain or justify a design decision, implementation, test case, analysis result, or SQAP section for which they claim responsibility may receive reduced individual marks for the relevant work, regardless of the team's overall score. Significant AI-assisted work must be documented and justified through the AI Usage Log rather than used without disclosure.

Each team must maintain an AI Usage Log, updated continuously and submitted with every milestone, recording for each significant use:

- Tool used - name and version/model (e.g., Claude Sonnet 4.6, GitHub Copilot)

- Purpose - what task the tool was used for (e.g., "generate boilerplate for Observer pattern," "draft SQAP Section 4")

- Relevant prompt or activity summary - a short summary of what was asked, not necessarily the full prompt

- AI-generated material adopted - what part of the output was actually retained or incorporated into the project

- Modifications made - what the team changed, fixed, or rewrote before adopting it

- Verification performed - how the team confirmed correctness (e.g., test results, manual review, cross-checked against the standard)

Submitting AI-generated code, documentation, test artifacts, analysis, or other project material that team members cannot explain, defend, or justify during milestone evaluation may result in loss of individual marks for the relevant member, regardless of the team's overall score. Repeated or substantial submission of unexplained AI-generated work may also be treated as an academic integrity concern.
