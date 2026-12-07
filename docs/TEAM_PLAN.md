# Project Management Plan (3 members)

## 1. Team responsibilities
Split by **vertical slices** (each member owns modules end-to-end: entity → service → controller → page), so members rarely edit the same files.

| Member | Role | Owns (backend + frontend) | Shared duty |
|---|---|---|---|
| **Member A** – Tech lead / backend & security | Architecture, Git admin | Auth & users, security/JWT, AccessService, farms/fields/workers, tasks, notifications, audit logs, scheduler | Code reviews, integration, deployment |
| **Member B** – Full-stack, operations | UI design system | Crops & plantings, irrigation, IoT sensors + ESP32 + simulator, weather, inputs (fertilizer/pesticide) | Figma/UI consistency, user manual |
| **Member C** – Full-stack, business & AI | Data & AI | Diseases & treatments, AI service (FastAPI, training), harvests, marketplace/orders/sales, finance, dashboard & reports | Testing lead, report & slides |

Everyone writes tests for their modules and the documentation chapter for them.

## 2. Work breakdown structure (WBS)
```
1 Smart Agriculture System
├─ 1.1 Project management: proposal, plan, meetings, risk log
├─ 1.2 Requirements: stakeholder interviews, FR/NFR, SRS, validation
├─ 1.3 Design: architecture, ERD & schema, UML (use case, class, sequence, activity), UI wireframes, API contract
├─ 1.4 Implementation
│   ├─ 1.4.1 Setup: repo, Spring Boot, React, MySQL, CI
│   ├─ 1.4.2 Core: auth/users, farms/fields, crops, irrigation, inputs, diseases, harvest, market, finance, tasks/notifications, dashboards
│   └─ 1.4.3 Advanced: IoT, weather, AI, scheduler reminders, analytics
├─ 1.5 Testing: unit, integration, system, security, UAT
├─ 1.6 Deployment: build, server setup, backups
└─ 1.7 Closure: user manual, final report, slides, demo rehearsal
```

## 3. Timeline (12 weeks, 2-week Scrum sprints)
```mermaid
gantt
  title SmartAgri development timeline
  dateFormat YYYY-MM-DD
  axisFormat %d %b
  section Sprint 0 – Inception
  Requirements & SRS            :a1, 2026-09-07, 10d
  Architecture, ERD, UML, UI    :a2, after a1, 7d
  section Sprint 1 – Foundation
  Repo, setup, auth & RBAC      :b1, 2026-09-21, 7d
  Farms, fields, crops          :b2, after b1, 7d
  section Sprint 2 – Operations
  Irrigation, inputs, tasks     :c1, 2026-10-05, 14d
  section Sprint 3 – Business
  Diseases, harvest, market, finance :d1, 2026-10-19, 14d
  section Sprint 4 – Smart features
  IoT, weather, AI, reminders   :e1, 2026-11-02, 14d
  section Sprint 5 – Quality & closure
  Testing, UAT, fixes           :f1, 2026-11-16, 10d
  Report, manual, slides, demo  :f2, 2026-11-23, 10d
```
**Milestones:** M1 SRS approved (end wk 2) · M2 design approved (wk 3) · M3 auth + farms demo (wk 5) · M4 all core modules (wk 9) · M5 advanced features (wk 11) · M6 final submission & defence (wk 12).

## 4. Git & GitHub workflow
- Branches: `main` (always demo-ready, protected) ← `develop` (integration) ← `feature/<module>-<short>` (e.g. `feature/irrigation-schedules`), `fix/<issue>`.
- Every change via **Pull Request into `develop`**: 1 reviewer minimum, CI must pass (`mvnw test`, `npm run build`), squash merge. `develop` → `main` at the end of each sprint with a tag (`v0.1`, `v0.2` …).
- Commit messages: `feat(irrigation): add schedule reminders`, `fix(auth): ...`, `test: ...`, `docs: ...`.
- **Issues** (GitHub Projects board: Backlog → To do → In progress → Review → Done), one issue per user story, labels `backend`, `frontend`, `bug`, `docs`, `priority:high`.
- Avoiding conflicts: vertical ownership (above); shared files (`Layout.jsx` nav, `App.jsx` routes, `Requests.java`) — add lines only, rebase on `develop` daily; the API contract in `docs/API.md` is updated in the same PR as the endpoint.
- Never commit secrets: `.env`, credentials and `application-local.yml` are git-ignored.

## 5. Communication plan
| What | When | Channel |
|---|---|---|
| Stand-up (done / next / blockers) | Daily, 10 min | WhatsApp/Google Meet |
| Sprint planning & review | Every 2 weeks | Meet + board |
| Supervisor meeting | Bi-weekly | In person, minutes in `docs/meetings/` |
| Technical decisions | As needed | GitHub issues/PR comments (written record) |

## 6. Integration strategy
Contract-first: agree request/response JSON in API.md → backend implements + integration test → frontend consumes through the shared Axios client. Integrate continuously on `develop`; full end-to-end smoke test (login as each role, main workflow per module) before each merge to `main`.

## 7. Risk management
See BLUEPRINT §26 (hardware, AI model, internet, merge conflicts, scope creep, data loss, availability) — reviewed at every sprint review.
