# Design and Implementation of a Smart Agriculture Management and Monitoring System
### Project Blueprint, Proposal Foundation and Software Requirements Specification

> Final-year Software Engineering project · Team of 3 · Version 1.0
> This document reflects the system **as implemented** in this repository. Simulated components are marked explicitly.
>
> **Version 2 update – three roles.** The platform now has exactly three roles: **ADMIN, FARMER, BUYER**. Farm managers and workers are recorded by the farmer as farm staff (no accounts) and receive tasks; the agricultural officer role is replaced by the admin-managed **Advisory** module and admin review of disease reports. New in v2: public landing page, role areas `/admin`, `/farmer`, `/buyer`, shopping cart with multi-item orders, marketplace commission, freemium farmer subscriptions, payment records (simulated provider), platform settings and account suspension. Where sections below mention the old roles, read them with this mapping. Details: API.md (v2 section), TESTING.md §6, USER_MANUAL.md.

---

## 1. Project overview
SmartAgri is a web-based, role-based farm management platform. Farmers register farms and fields, record plantings and crop growth, plan irrigation, manage fertilizer/pesticide stock, report pests and diseases, record harvests, sell produce to buyers and follow expenses, revenue and profit. Managers and workers coordinate field tasks; agricultural officers review disease reports and give guidance; administrators manage users and audit activity. Precision-agriculture features — IoT soil-moisture monitoring, weather integration and AI-assisted disease detection — turn records into timely decisions.

## 2. Background and problem statement
Smallholder and medium farms (e.g. in Rwanda's Musanze and Huye districts) still rely on paper notebooks, memory and phone calls. This leads to: lost or incomplete farm records; difficulty following several farms/fields; little tracking of crop growth; irrigation by habit instead of soil condition; untracked fertilizer/pesticide usage and stock-outs; slow reporting of diseases to extension officers; poor harvest records; no clear view of costs and profit; limited use of weather information; and no basis for productivity analysis.

**Problem statement:** *Farmers lack a centralised, accessible digital system that records farm activities, monitors field conditions and turns data into timely alerts and reports, which results in avoidable losses, inefficient use of water and inputs, and poor decision-making.*

## 3. General objective
To design and implement an integrated web platform that helps farmers manage agricultural activities, monitor crops and field conditions, organise irrigation and resources, report and follow crop diseases, track harvests and sales, and analyse farm performance.

## 4. Specific objectives
1. Analyse current manual farm-management practices and elicit requirements from stakeholders.
2. Design a modular three-tier architecture and a normalised relational database.
3. Implement secure authentication and role-based access control for six user roles.
4. Implement modules for farms/fields, crops, irrigation, inputs, diseases, harvests, marketplace, finance, tasks and notifications.
5. Integrate a weather API, IoT soil-moisture sensing (with simulation) and an AI disease-identification service.
6. Provide dashboards and reports with charts and filters.
7. Test the system (unit, integration, system, security, UAT) and document it.

## 5. Project scope
**In scope:** web application (desktop & mobile browsers); the 12 modules listed in §11; six roles; in-app notifications; Open-Meteo weather; ESP32 HTTP sensor integration + simulator; AI service with simulated and trained-model modes; MySQL persistence; reports printable to PDF.
**Out of scope (future work):** native mobile app, SMS/email delivery, online payments, multi-language UI, offline mode, multi-item shopping cart, automatic pump control from the server, satellite imagery.

**Limitations:** weather and AI quality depend on external data; PlantVillage-trained models are less accurate on field photos; the demo runs on a single server; the AI feature is decision support only.

## 6. Project significance
- **Farmers:** organised records, alerts before problems become losses, visible profit per season.
- **Officers:** faster awareness of disease outbreaks with photos and location.
- **Buyers:** direct access to available produce, reducing intermediaries.
- **Academia:** demonstrates SE principles — requirements engineering, layered design, security, testing, Agile delivery.

## 7. Proposed solution
A React single-page application talks to a Spring Boot REST API secured with JWT. The API owns all business rules and persists data in MySQL. A Python FastAPI micro-service performs image classification; ESP32 nodes push readings over HTTP with per-device API keys; Open-Meteo provides weather. A background scheduler generates reminders and alerts.

## 8. Target users and stakeholders
| Stakeholder | Role in system | Main goals |
|---|---|---|
| Administrator | ADMIN | Manage accounts, monitor platform, view global statistics, audit logs |
| Farmer | FARMER | Own farms; full farm, stock, market and finance management |
| Farm Manager | FARM_MANAGER | Supervise assigned farms, plan irrigation, assign tasks, record operations |
| Farm Worker | FARM_WORKER | See assigned tasks, record completed activities, growth observations, irrigation |
| Agricultural Officer | AGRI_OFFICER | Read-only monitoring of all farms; review disease reports and give guidance |
| Buyer | BUYER | Browse produce, submit purchase requests, track orders |
| Secondary: lecturers/supervisors, extension services, cooperatives | – | Evaluate, adopt |

## 9. Detailed functional requirements
| ID | Requirement | Roles |
|---|---|---|
| FR-01 | Users can register (Farmer/Buyer only), log in, log out; staff accounts are created by the admin | All |
| FR-02 | Passwords are hashed; users can change and reset passwords (time-limited one-use token) | All |
| FR-03 | Admin can create, edit, activate/deactivate and delete users and assign roles | Admin |
| FR-04 | Users can view/update their profile | All |
| FR-05 | Farmer can register multiple farms with location, district, GPS coordinates, size, manager | Farmer, Admin |
| FR-06 | Farms are divided into fields (area, soil type, irrigation method, moisture threshold); total field area ≤ farm size | Farmer, Manager |
| FR-07 | Workers are assigned to farms with position and daily wage | Farmer, Manager |
| FR-08 | Crop catalogue with varieties and maturity days | Admin, Officer, Farmer |
| FR-09 | Plantings record field, crop, variety, season, dates, area, seed, expected yield, stage, condition, status; expected harvest date auto-calculated | Farmer, Manager |
| FR-10 | Growth observations (stage, condition, height, notes) keep the planting's current state | Farmer, Manager, Worker |
| FR-11 | Irrigation schedules (date/time, duration, planned water, status) and irrigation records (water used, cost) | Farmer, Manager, Worker |
| FR-12 | Irrigation reports: water by field and month, pending schedules | Farm roles |
| FR-13 | Sensors registered per field with device ID and secret API key; devices post readings | Farmer, Manager, ESP32 |
| FR-14 | Readings stored and charted; an irrigation alert is generated when moisture crosses below the field threshold | System |
| FR-15 | Simulated sensor readings for demonstrations (flagged as simulated) | Farmer, Manager |
| FR-16 | Current weather, 7-day forecast and rule-based advice per farm; periodic snapshots and weather alerts | Farm roles |
| FR-17 | Fertilizer/pesticide store: register, purchase (auto-expense), stock ledger, low-stock alerts | Farmer, Manager |
| FR-18 | Record applications on fields/plantings; stock decreases; insufficient stock rejected | Farm roles |
| FR-19 | Report pests/diseases with symptoms, severity, affected area and photo | Farmer, Manager, Worker |
| FR-20 | Officers review reports, set status and give guidance; reporters are notified | Officer |
| FR-21 | Treatments and recovery progress are recorded; 100 % recovery resolves the report | Farm roles |
| FR-22 | AI disease detection from a leaf photo: predicted class, confidence, guidance, saved history, disclaimer | Farm roles |
| FR-23 | Harvest records (date, quantity, grade); expected-vs-actual comparison, yield/ha, seasonal history | Farmer, Manager |
| FR-24 | Product listings (optionally from a harvest) with quantity and price | Farmer |
| FR-25 | Buyers browse/search products and submit purchase requests | Buyer |
| FR-26 | Order workflow: Pending → Accepted/Rejected → Completed, buyer cancel; stock reserved on acceptance; completion creates a sale | Farmer, Buyer |
| FR-27 | Direct sales recorded; revenue tracked | Farmer |
| FR-28 | Expenses by category (seeds, fertilizer, pesticide, labour, irrigation, transport, equipment, other) | Farmer |
| FR-29 | Finance summary: total revenue, expenses, **Profit = Revenue − Expenses**, daily/monthly/seasonal series, by category, date and farm filters | Farmer, Admin |
| FR-30 | Tasks assigned to farm workers/manager with priority and due date; status updates and completion notes | Farmer, Manager, Worker |
| FR-31 | In-app notifications: irrigation reminders, weather, low stock, disease, harvest, tasks, orders, sensors | All |
| FR-32 | Role-specific dashboards and printable reports with charts | All |
| FR-33 | Audit log of logins, failed logins, user and data changes | Admin |

## 10. Non-functional requirements
| ID | Category | Requirement (measurable where possible) |
|---|---|---|
| NFR-01 | Security | BCrypt(12) password hashing; JWT (HS256) with expiry; RBAC on every endpoint + row-level ownership checks |
| NFR-02 | Security | All input validated server-side (Bean Validation) and client-side; JPA parameter binding (no SQL injection) |
| NFR-03 | Security | Secrets only via environment variables; no credentials in source |
| NFR-04 | Security | Uploads: type whitelist + magic-byte check, 5 MB limit, random names, served only to authorised users |
| NFR-05 | Performance | Typical API responses < 500 ms on a laptop with demo data; indexed foreign keys and query columns |
| NFR-06 | Usability | Responsive layout (≥ 360 px), consistent components, validation messages, loading/empty/error states, confirmation dialogs |
| NFR-07 | Reliability | Consistent JSON error format; external-service failures (weather, AI) degrade gracefully with clear messages |
| NFR-08 | Maintainability | Layered packages (controller/service/repository/model), DTO validation, reusable React components |
| NFR-09 | Scalability | Stateless API (JWT) → horizontal scaling; AI isolated as a separate service |
| NFR-10 | Data integrity | FK constraints, unique constraints, transactional business operations |
| NFR-11 | Auditability | Security-relevant actions logged with user, time, IP |
| NFR-12 | Portability | Runs on Windows/Linux; H2 profile for environments without MySQL |

## 11. Core modules and their workflows
| # | Module | Key workflow |
|---|---|---|
| 1 | Authentication & users | Register/login → JWT stored in browser → sent as `Authorization: Bearer` → filter validates & loads active user → `@PreAuthorize` + ownership checks |
| 2 | Farms & fields | Create farm → add fields (area check) → assign manager/workers → farm history tab lists all plantings |
| 3 | Crops | Catalogue → planting (auto expected-harvest date) → growth observations update stage/condition |
| 4 | Irrigation & IoT | Schedule → reminder (scheduler, 24 h ahead) → record irrigation (completes schedule, books cost) ; sensor reading → threshold check → alert |
| 5 | Weather | Farm coordinates → Open-Meteo → current + 7 days + advice; scheduler stores snapshots & sends alerts |
| 6 | Inputs | Register → purchase (+stock, +expense, ledger) → application (−stock, ledger) → low-stock notification |
| 7 | Pests & diseases | Report (+photo) → officers notified → review/guidance → treatments → resolved |
| 8 | AI detection | Upload → backend stores image → forwards to FastAPI → prediction saved → shown with disclaimer |
| 9 | Harvest | Record harvest (optionally closes planting) → expected vs actual report |
| 10 | Market & sales | List product → buyer request → accept (reserve stock) → complete (sale) |
| 11 | Finance | Expenses (manual + automatic from purchases/irrigation) + sales → summary & profit |
| 12 | Tasks & notifications | Assign task → worker notified → progress → completion notifies creator |
| 13 | Reports & dashboards | Aggregations per role, printable reports |

**Module interaction:** Irrigation, Inputs and Sales feed **Finance**; Harvest feeds **Market**; Sensors, Weather, Inputs, Diseases, Tasks, Orders and the Scheduler feed **Notifications**; all modules feed **Dashboard/Reports**; **Access control** (AccessService) is shared by all.

## 12. Advanced features (implemented, separated from the core)
1. IoT soil-moisture monitoring (ESP32 firmware + simulator + UI simulation) — *core works without hardware*.
2. Smart irrigation alerts (threshold crossing, de-duplicated).
3. AI crop-disease identification (FastAPI; simulated mode by default, real model via training script).
4. Weather API integration with agronomic advice and alerts.
5. Crop production analytics (expected vs actual, yield/ha, seasonal history).
6. Automated reminders (irrigation, harvest, weather, missed schedules) via Spring `@Scheduled`.
7. Buyer–farmer marketplace with order workflow.
8. Historical farm performance (farm history, seasonal finance & production).

## 13. Feasibility study
- **Technical:** all technologies are mature, free and taught/used widely; the team has Java/JS/SQL skills; prototype runs on a standard laptop. ✔
- **Economic:** software cost RWF 0 (open source, free Open-Meteo tier, free Colab GPU for training). Optional hardware ≈ RWF 25–40k (ESP32, capacitive sensor, relay, pump). Hosting for a pilot: a small VPS (~USD 5–10/month). ✔
- **Operational:** simple green/white UI, mobile-friendly, role-specific menus; farmers with smartphones can use it; officers already work digitally. Training of ~1 hour per role. ✔
- **Schedule:** 12-week plan in §25 with parallel work streams for 3 members; core modules first, advanced features after. ✔

## 14. Recommended system architecture
```mermaid
flowchart LR
  subgraph Client["Presentation tier"]
    B[React SPA<br/>Vite · Tailwind · Recharts]
  end
  subgraph App["Application tier – Spring Boot"]
    F[JwtAuthFilter] --> C[REST Controllers]
    C --> S[Services<br/>business rules · AccessService]
    S --> R[Spring Data JPA repositories]
    SCH[ReminderScheduler] --> S
    EH[GlobalExceptionHandler]
  end
  subgraph Data["Data tier"]
    DB[(MySQL 8)]
    FS[[Protected uploads folder]]
  end
  subgraph Ext["External / integrations"]
    W[Open-Meteo API]
    AI[FastAPI AI service<br/>CNN or simulated]
    E[ESP32 + soil sensor]
  end
  B -- HTTPS JSON + JWT --> F
  R -- JDBC/Hibernate --> DB
  S -- images --> FS
  S -- REST --> W
  S -- multipart --> AI
  E -- POST /api/iot/readings + X-API-KEY --> C
```
**Authentication flow:** `POST /api/auth/login` → AuthenticationManager (BCrypt) → JWT (subject=email, role, 8 h) → client stores token → each request passes through `JwtAuthFilter` → `SecurityContext` → `@PreAuthorize` role check → service-level ownership check (AccessService) → data.

**Error handling:** services throw `ApiException(status,message)`; `GlobalExceptionHandler` maps validation (400 + `fieldErrors`), auth (401/403), not found (404), conflicts/FK violations (409), upload size (413), external failures (503) to one JSON shape; the UI shows messages in alerts/toasts.

```mermaid
sequenceDiagram
  participant D as ESP32
  participant API as Spring Boot
  participant DB as MySQL
  participant U as Farmer (UI)
  D->>API: POST /api/iot/readings {deviceId, moisture} + X-API-KEY
  API->>DB: find sensor by deviceId, compare key (constant-time)
  API->>DB: insert soil_reading, update sensor.last_moisture
  alt moisture < field.threshold and previous >= threshold
    API->>DB: insert notification (owner, manager)
  end
  API-->>D: 201 Created
  U->>API: GET /api/sensors/{id}/readings (JWT)
  API-->>U: readings → chart with threshold line
```
```mermaid
sequenceDiagram
  participant U as User
  participant FE as React
  participant API as Spring Boot
  participant AI as FastAPI
  U->>FE: choose leaf photo
  FE->>API: POST /api/ai/predict (multipart, JWT)
  API->>API: validate type + magic bytes, store random filename
  API->>AI: POST /predict (image)
  AI-->>API: class, confidence, guidance, simulated flag
  API->>API: save disease_prediction + disclaimer
  API-->>FE: prediction
  FE-->>U: result + "assistance only" warning
```

## 15. Database entities and relationships
28 tables (see `database/schema.sql`). Design decisions:
- **Roles** are an enum column on `users` (fixed set of 6 roles, one role per user) instead of a `roles` table — avoids a join without losing integrity.
- **Farmers and buyers** are `users` with the corresponding role (no duplicated `farmers`/`buyers` tables → 3NF, single login identity).
- **Fertilizers and pesticides** share identical attributes → one `agro_inputs` table with `input_type`; likewise one `input_applications` table (avoids two identical tables).
- `farm_workers` resolves the **many-to-many** farms ↔ worker users.
- `inventory_records` is a stock ledger (purchase/usage/adjustment) so stock can be audited.
- `soil_readings.field_id` is stored as well as `sensor_id` so history stays correct if a sensor is moved.
- `orders` hold one product per purchase request (an `order_items` table is future work for multi-item carts).
- `sales.product_name` is a deliberate snapshot (historical sales keep the name even if the product changes).

| Relationship | Type |
|---|---|
| users 1—N farms (owner), users 1—N farms (manager) | one-to-many |
| farms N—M users (workers) via farm_workers | many-to-many |
| farms 1—N fields 1—N planting_records 1—N crop_growth_records | one-to-many chain |
| crops 1—N crop_varieties; crops/varieties 1—N planting_records | one-to-many |
| fields 1—N irrigation_schedules/records, sensors 1—N soil_readings | one-to-many |
| users 1—N agro_inputs 1—N inventory_records / input_applications | one-to-many |
| fields 1—N disease_reports 1—N treatments | one-to-many |
| planting_records 1—N harvest_records 0..1—N products 1—N orders | one-to-many |
| users 1—N expenses, sales, notifications, tasks | one-to-many |

**Indexes:** all FKs used in filters (`farms.owner_id`, `planting_records.field_id/status`, `soil_readings(field_id, recorded_at)`, `notifications(user_id,is_read)`, `expenses(farmer_id, expense_date)`, …). **Constraints:** unique e-mail, device ID, (farm, field name), (crop, variety), (farm, worker); NOT NULL on mandatory data; enum domains; business rules in services (area ≤ farm size, stock ≥ usage, harvest after planting).

## 16. Use-case diagram
```mermaid
flowchart LR
  Admin((Administrator)); Farmer((Farmer)); Manager((Farm Manager)); Worker((Farm Worker)); Officer((Agri Officer)); Buyer((Buyer)); Device((ESP32 device)); Weather((Weather API)); AIS((AI service))
  subgraph SmartAgri
    UC1[Register / Login / Reset password]
    UC2[Manage users & view audit logs]
    UC3[Manage farms & fields]
    UC4[Manage plantings & growth]
    UC5[Schedule & record irrigation]
    UC6[Monitor soil moisture]
    UC7[View weather & alerts]
    UC8[Manage fertilizer & pesticide stock]
    UC9[Report pest / disease]
    UC10[Review report & give guidance]
    UC11[AI disease detection]
    UC12[Record harvest]
    UC13[List products / handle orders]
    UC14[Browse market & request purchase]
    UC15[Record expenses & view finance]
    UC16[Assign & complete tasks]
    UC17[View dashboards & reports]
  end
  Admin --- UC1 & UC2 & UC17
  Farmer --- UC1 & UC3 & UC4 & UC5 & UC6 & UC7 & UC8 & UC9 & UC11 & UC12 & UC13 & UC15 & UC16 & UC17
  Manager --- UC4 & UC5 & UC6 & UC9 & UC12 & UC16 & UC17
  Worker --- UC5 & UC9 & UC16
  Officer --- UC10 & UC17 & UC7
  Buyer --- UC1 & UC14
  Device --- UC6
  UC7 --- Weather
  UC11 --- AIS
```
**Sample use-case description – UC9 Report pest/disease:** *Actor:* Farmer/Manager/Worker. *Pre:* logged in, has access to the field. *Main flow:* 1) open Pests & Diseases → Report problem; 2) choose field, crop, type, severity, enter symptoms and date; 3) submit; 4) system validates, saves, notifies all officers and the farm owner; 5) user uploads a photo. *Alternative:* invalid data → field errors shown. *Post:* report status OPEN, visible to officers.

## 17. ER diagram
```mermaid
erDiagram
  USERS ||--o{ FARMS : owns
  USERS ||--o{ FARMS : manages
  FARMS ||--o{ FARM_WORKERS : employs
  USERS ||--o{ FARM_WORKERS : "works as"
  FARMS ||--o{ FIELDS : contains
  CROPS ||--o{ CROP_VARIETIES : has
  FIELDS ||--o{ PLANTING_RECORDS : "planted with"
  CROPS ||--o{ PLANTING_RECORDS : of
  CROP_VARIETIES |o--o{ PLANTING_RECORDS : variety
  PLANTING_RECORDS ||--o{ CROP_GROWTH_RECORDS : tracks
  FIELDS ||--o{ IRRIGATION_SCHEDULES : plans
  FIELDS ||--o{ IRRIGATION_RECORDS : logs
  IRRIGATION_SCHEDULES |o--o{ IRRIGATION_RECORDS : fulfils
  FIELDS ||--o{ SENSORS : hosts
  SENSORS ||--o{ SOIL_READINGS : produces
  FARMS ||--o{ WEATHER_RECORDS : observes
  USERS ||--o{ AGRO_INPUTS : stocks
  AGRO_INPUTS ||--o{ INVENTORY_RECORDS : ledger
  AGRO_INPUTS ||--o{ INPUT_APPLICATIONS : applied
  FIELDS ||--o{ INPUT_APPLICATIONS : receives
  FIELDS ||--o{ DISEASE_REPORTS : affected
  USERS ||--o{ DISEASE_REPORTS : reports
  DISEASE_REPORTS ||--o{ TREATMENTS : treated
  USERS ||--o{ DISEASE_PREDICTIONS : requests
  PLANTING_RECORDS ||--o{ HARVEST_RECORDS : yields
  USERS ||--o{ PRODUCTS : sells
  HARVEST_RECORDS |o--o{ PRODUCTS : source
  PRODUCTS ||--o{ ORDERS : requested
  USERS ||--o{ ORDERS : buys
  USERS ||--o{ SALES : earns
  USERS ||--o{ EXPENSES : spends
  FARMS |o--o{ EXPENSES : "charged to"
  USERS ||--o{ NOTIFICATIONS : receives
  FARMS ||--o{ TASKS : has
  USERS ||--o{ TASKS : "assigned to"
  USERS ||--o{ PASSWORD_RESET_TOKENS : resets
  USERS { bigint id PK; varchar email UK; varchar password_hash; enum role; bit active }
  FARMS { bigint id PK; bigint owner_id FK; bigint manager_id FK; varchar name; decimal size_hectares; double latitude; double longitude }
  FIELDS { bigint id PK; bigint farm_id FK; varchar name; decimal area_hectares; double moisture_threshold }
  PLANTING_RECORDS { bigint id PK; bigint field_id FK; bigint crop_id FK; bigint variety_id FK; date planting_date; date expected_harvest_date; enum growth_stage; enum status }
  SENSORS { bigint id PK; bigint field_id FK; varchar device_id UK; varchar api_key }
  SOIL_READINGS { bigint id PK; bigint sensor_id FK; bigint field_id FK; double moisture_percent; datetime recorded_at }
  AGRO_INPUTS { bigint id PK; bigint owner_id FK; enum input_type; decimal stock_quantity; decimal reorder_level }
  ORDERS { bigint id PK; bigint buyer_id FK; bigint product_id FK; decimal quantity; enum status }
```
*(Attributes of the remaining tables: see `database/schema.sql`.)*

**Class diagram (backend, simplified):** `Controller → Service → Repository → Entity`; e.g. `FarmController → FarmService(AccessService, AuditService, NotificationService) → FarmRepository/FieldRepository → Farm, Field`. All entities extend `BaseEntity(id, createdAt, updatedAt)`.

## 18. Technology stack justification
| Choice | Why |
|---|---|
| React + Vite | Component reuse (DataTable, FormModal), huge ecosystem, fast dev server |
| Tailwind CSS | Consistent design system without custom CSS sprawl; responsive utilities |
| Recharts | Declarative React charts (bar, line, area, pie) |
| Spring Boot | Industry-standard Java framework; Security, JPA, Validation, Scheduling built-in |
| Spring Security + JWT | Stateless auth suitable for SPA + IoT; method-level `@PreAuthorize` |
| Hibernate/JPA | Parameterised queries (SQL-injection safe), schema generation, portability (MySQL/H2) |
| MySQL 8 | Free, ACID, InnoDB FKs, taught in course, MySQL Workbench |
| FastAPI (Python) | Python is the ML ecosystem; isolating AI keeps the Java service light |
| ESP32 | Cheap Wi-Fi microcontroller with ADC for analog sensors |
| Open-Meteo | Free, no API key, forecasts + current data; ideal for a student project |

## 19. UI/UX page structure
Green/white theme, dark-green sidebar grouped by *Overview · Farm · Monitoring · Business · Administration*, top bar with notification bell (unread badge) and profile. Every list page uses the same pattern: header + actions → stat cards → charts → searchable/filterable/paginated table → modal forms with validation → confirmation dialogs.

| Page | Route | Primary users |
|---|---|---|
| Login / Register / Forgot password | `/login`, `/register`, `/forgot-password` | Public |
| Dashboard (role-specific) | `/` | All |
| Farms, Farm detail (fields, workers, history) | `/farms`, `/farms/:id` | Farm roles |
| Fields | `/fields` | Farm roles |
| Crops & plantings (+ growth timeline, catalogue) | `/crops` | Farm roles |
| Irrigation | `/irrigation` | Farm roles |
| Soil monitoring | `/soil` | Farm roles |
| Weather | `/weather` | Farm roles |
| Fertilizers & pesticides | `/inputs` | Farmer, Manager, Worker |
| Pests & diseases | `/diseases` | Farm roles, Officer |
| AI disease detection | `/ai` | Farm roles |
| Harvests | `/harvests` | Farm roles |
| Marketplace, Orders | `/marketplace`, `/orders` | Farmer, Buyer |
| Sales, Finance | `/sales`, `/finance` | Farmer |
| Reports | `/reports` | Farmer, Manager, Officer, Admin |
| Tasks | `/tasks` | Farmer, Manager, Worker |
| Users, Audit logs | `/users`, `/audit-logs` | Admin |
| Profile, Notifications | `/profile`, `/notifications` | All |

## 20. API design overview
RESTful, JSON, resource-oriented URLs under `/api`, standard verbs and status codes (200/201/204/400/401/403/404/409/413/503). Full list: [API.md](API.md). Examples: `GET /api/farms`, `POST /api/fields`, `PATCH /api/orders/{id}/status`, `GET /api/finance/summary?from=&to=&farmId=&groupBy=season`.

## 21. Security architecture
| Threat | Control |
|---|---|
| Credential theft | BCrypt(12); generic login error; failed logins audited |
| Session hijack | Short-lived signed JWT; secret from env; deactivated users rejected on every request |
| Privilege escalation | `@PreAuthorize` per endpoint + AccessService row-level checks (owner/manager/worker/officer); self-registration limited to Farmer/Buyer |
| SQL injection | JPA/Hibernate parameter binding only, no string-built SQL |
| XSS | React escapes output by default; no `dangerouslySetInnerHTML` |
| CSRF | Not applicable to bearer-token API (no cookies) – CSRF disabled deliberately |
| Malicious uploads | MIME whitelist + magic bytes + size limit + random names + path-traversal guard + authorised download only |
| Device spoofing | Per-device random API key, constant-time comparison, regenerate option |
| Information leakage | Uniform error JSON without stack traces; password hash never serialised; device keys masked for non-managers |
| Accountability | `audit_logs` (user, action, entity, IP, time) |
| Secrets | All via environment variables (`DB_PASSWORD`, `JWT_SECRET`, …) |

## 22. Testing strategy
Unit tests (pure logic), integration tests (MockMvc + H2 against the full Spring context), system/functional tests (manual scenarios per role), security tests (RBAC, auth, upload, IoT key), UAT with sample users. Details and test cases: [TESTING.md](TESTING.md).

## 23–25. Task distribution, WBS and timeline
See [TEAM_PLAN.md](TEAM_PLAN.md).

## 26. Potential risks and solutions
| Risk | Likelihood | Mitigation |
|---|---|---|
| Hardware unavailable/late | Medium | Simulated sensor mode + HTTP simulator (already implemented) |
| No trained AI model / low accuracy | Medium | Simulated mode clearly flagged; training script on free Colab; present as decision support |
| Weather API down / no internet at demo | Low–Med | Graceful 503 message; recorded weather history; demo video backup |
| Integration conflicts between members | Medium | Agreed API contract (API.md), feature branches, PR reviews, CI build |
| Scope creep | High | Core-first backlog; advanced features after core sign-off |
| Data loss | Low | Daily mysqldump backups, Git for code |
| Member unavailability | Medium | Pair on critical modules, documentation, shared knowledge in PR reviews |

## 27. Expected outcomes
A working, secure, role-based platform covering all core modules; dashboards and reports; integrated weather, IoT (real or simulated) and AI (simulated or trained); full documentation (SRS, design, API, testing, user/installation guide); a defensible demonstration with fictional data.

## 28. Future improvements
SMS/e-mail notifications (Africa's Talking, SMTP); Kinyarwanda/French localisation; mobile app (React Native) with offline sync; MQTT broker for many sensors and server-driven pump control; trained models on local field images; yield prediction (ML on historical harvests + weather); mobile-money payments; multi-item carts; cooperative/aggregator role; Docker/Kubernetes deployment with CI/CD.

## Appendix A – Deployment & maintenance
```mermaid
flowchart LR
  U[Browser] -->|HTTPS 443| N[Nginx: serves React build, proxies /api]
  N --> J[Spring Boot jar :8080]
  J --> M[(MySQL :3306)]
  J --> P[FastAPI :8000]
  S[ESP32] -->|HTTP| N
```
- **Install:** see README; production: `./mvnw package` → `java -jar target/smart-agriculture-backend-1.0.0.jar` with env vars; `npm run build` → serve `dist/` with Nginx (`try_files $uri /index.html`; proxy `/api` to :8080); run FastAPI with `uvicorn main:app --host 127.0.0.1 --port 8000` as a service.
- **Configuration:** environment variables only (table in README). Set `SEED_DEMO_DATA=false` and a strong `JWT_SECRET` in production.
- **Backup:** nightly `mysqldump --single-transaction smart_agriculture > backup_$(date +%F).sql` (keep 14 days, copy off-site) + `uploads/` folder; test restore monthly.
- **Maintenance:** dependency updates each semester, monitor logs, review audit logs, issue tracker for bugs, semantic versioning of releases.

## Appendix B – Activity diagram: order workflow
```mermaid
stateDiagram-v2
  [*] --> PENDING: buyer submits request
  PENDING --> ACCEPTED: farmer accepts (stock reserved)
  PENDING --> REJECTED: farmer rejects
  PENDING --> CANCELLED: buyer cancels
  ACCEPTED --> COMPLETED: farmer marks delivered (sale recorded)
  ACCEPTED --> CANCELLED: buyer cancels (stock released)
  REJECTED --> [*]
  COMPLETED --> [*]
  CANCELLED --> [*]
```
