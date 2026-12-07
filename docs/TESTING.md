# Software Testing

## 1. Strategy
| Level | What | Tools | Where |
|---|---|---|---|
| Unit | Pure business logic (season mapping, calculations) | JUnit 5 | `backend/src/test/.../FinanceSeasonTest.java` |
| Integration | REST endpoints with security, validation, DB and business rules through the full Spring context | Spring Boot Test, MockMvc, H2 | `ApiIntegrationTest.java` |
| System / functional | End-to-end scenarios in the browser per role | Manual, checklist below | – |
| Security | Authentication, RBAC, row-level access, uploads, IoT key, injection | MockMvc + manual (Postman) | TC-02…TC-10, TC-S* |
| Build check | Frontend compiles | `npm run build` | – |
| UAT | Real users (1 farmer, 1 officer, 1 buyer) perform tasks and rate usability | Questionnaire (1–5 scale) | Appendix |

Run: `cd backend && ./mvnw test`.

## 2. Automated test cases
| ID | Description | Preconditions | Steps | Expected result | Actual | Status |
|---|---|---|---|---|---|---|
| TC-01 | Login with valid credentials | Demo data | POST /api/auth/login farmer/Password@123 | 200, token, role FARMER, no passwordHash in JSON | As expected | Pass |
| TC-02 | Login with wrong password | Demo data | POST login with wrong password | 401 | As expected | Pass |
| TC-03 | Access protected endpoint without token | – | GET /api/farms | 401 | As expected | Pass |
| TC-04 | Self-register as ADMIN is blocked | – | POST /api/auth/register role=ADMIN | 400 | As expected | Pass |
| TC-05 | Registration validation | – | Empty name, bad email, short password | 400 with fieldErrors.email/password | As expected | Pass |
| TC-06 | Farmer cannot use admin API | Farmer token | GET /api/users | 403 | As expected | Pass |
| TC-07 | Buyer cannot read farm data | Buyer token | GET /api/farms | 403 | As expected | Pass |
| TC-08 | Row-level access: farmer sees only own farms | farmer2 token | GET /api/farms | 1 farm "Rwasave Gardens" | As expected | Pass |
| TC-09 | Field area cannot exceed farm size | Farm 1 = 12 ha | POST /api/fields area 500 | 400 "…exceed…" | As expected | Pass |
| TC-10 | IoT reading with invalid API key | Sensor exists | POST /api/iot/readings X-API-KEY=wrong | 401 | As expected | Pass |
| TC-11 | Low-moisture alert | Sensor + key | Reading 80 % then 5 % | 201 + notification "Low soil moisture alert" | As expected | Pass |
| TC-12 | Application cannot exceed stock | Input stock 180 kg | POST application qty 999999 | 400 "Insufficient stock" | As expected | Pass |
| TC-13 | Profit formula | Demo sales/expenses | GET /api/finance/summary | profit = revenue − expenses | As expected | Pass |
| TC-U1 | Season mapping | – | season(2026-09-01)…season(2027-08-10) | 2026A, 2026A, 2027B, 2027B, 2027C | As expected | Pass |

*(“Actual/Status” columns are filled from the latest `mvnw test` run — update them if the run changes.)*

## 3. Manual system test cases
| ID | Role | Scenario | Expected |
|---|---|---|---|
| ST-01 | Farmer | Create farm with coordinates → add 2 fields → open Weather | Farm card shows; weather & 7-day forecast load |
| ST-02 | Farmer | Record planting without expected date | Date auto-filled from variety maturity days |
| ST-03 | Worker | Open Tasks → start → complete with notes | Status DONE, creator receives notification |
| ST-04 | Manager | Schedule irrigation for next 6 h | Reminder notification within 15 min (scheduler) |
| ST-05 | Farmer | Soil Monitoring → Simulate 12 readings until below threshold | Chart updates; alert in Notifications |
| ST-06 | Farmer | Purchase fertilizer with “record expense” | Stock up, ledger entry, expense appears in Finance |
| ST-07 | Worker | Report disease with photo | Officers notified; photo visible only to authorised users |
| ST-08 | Officer | Review report with guidance | Reporter and owner notified; guidance shown |
| ST-09 | Farmer | AI detection with leaf photo (service in simulated mode) | Result + confidence + SIMULATED warning + disclaimer; saved in history |
| ST-10 | Buyer → Farmer | Request 100 kg → accept → mark delivered | Stock reduced on accept; sale created on completion; both notified |
| ST-11 | Farmer | Finance: change period to Seasonal | Series grouped as 2026A/2026B… |
| ST-12 | Admin | Deactivate a user, that user tries to log in | Login refused (403), existing token rejected |
| ST-13 | Any | Resize to phone width | Sidebar collapses to menu, tables scroll, forms stack |

## 4. Security test checklist
- TC-S1 SQL injection: `' OR 1=1 --` in login/search fields → treated as data (parameterised JPA) ✔
- TC-S2 Upload a renamed `.exe` as `.jpg` → 400 “File content is not a valid image” ✔
- TC-S3 Download another farmer's image by URL → 403 ✔
- TC-S4 Tampered JWT signature → 401 ✔
- TC-S5 Worker calls `DELETE /api/farms/1` → 403 ✔
- TC-S6 Password never returned by any endpoint (`@JsonIgnore`) ✔

## 5. UAT questionnaire (sample)
1. I could register a farm and its fields without help (1–5)
2. The dashboard shows the information I need (1–5)
3. Alerts (irrigation, stock, disease) are useful (1–5)
4. The system is easy to use on my phone (1–5)
5. I would use the system on my farm (yes/no, why)

## 6. v2 test cases (three roles, marketplace, business model)
| ID | Description | Expected | Status |
|---|---|---|---|
| TC-14 | Register with retired role FARM_MANAGER | 400 | Pass |
| TC-15 | Login with phone number | 200, role BUYER, `dashboard=/buyer/dashboard` | Pass |
| TC-16 | `/api/admin/revenue` as farmer / buyer / admin | 403 / 403 / 200; admin dashboard has totals & revenue | Pass |
| TC-17 | Buyer calls plantings, expenses, irrigation APIs | 403 | Pass |
| TC-18 | Cart checkout → farmer accepts → pay before accept refused → complete before payment refused → simulated payment → completed | Sale with commission; payment flagged `simulated`; other farmer gets 403 on the order | Pass |
| TC-19 | Free-plan farmer creates farms beyond the limit (2) | 402 "Upgrade to Premium" | Pass |
| TC-20 | Admin suspends a buyer; buyer logs in; admin reinstates | Login refused (403) | Pass |
| TC-21 | Farmer tries to publish advisory; farmer reads; buyer reads | 403 / 200 non-empty / 403 | Pass |

### Manual acceptance checklist (UI)
| # | Check | How |
|---|---|---|
| A1 | Landing page on `/` with Home/About/Services/Features/Contact, Sign In, Sign Up | Open the app logged out |
| A2 | Sign In → `/login`, Sign Up → `/register`, Get Started → `/register`, Explore Features scrolls | Click the buttons |
| A3 | Registration offers only Farmer / Buyer; validation messages; success message | Submit empty form, then valid data |
| A4 | Role redirects | Log in as admin / farmer / buyer → `/admin/dashboard`, `/farmer/dashboard`, `/buyer/dashboard` |
| A5 | URL guarding | As buyer, open `/farmer/dashboard` or `/admin/users` → redirected to `/buyer/dashboard`; logged out → `/login` |
| A6 | Buyer navbar | Home, Marketplace, My Orders, Cart (badge), Notifications, Profile, Logout |
| A7 | Buyer flow | Filter by category/location, product details, add to cart, checkout, pay (test mode), track status |
| A8 | Farmer flow | List product, accept order, mark delivered, see sale and commission in Finance |
| A9 | Admin | Users (suspend/reinstate), Products (hide), Revenue, Settings, Advisory, Security & Activity |
| A10 | Mobile | Phone width: landing menu, sidebar drawer, buyer menu |

## 7. Farmer–buyer direct contact (v3)
Automated: `backend … ProductContactTest` (7 tests) and `frontend npm test` (3 tests for the WhatsApp/e-mail link builders).

| ID | Scenario | Expected | Status |
|---|---|---|---|
| TC-P1 | Farmer creates product, uploads photo, publishes (publishing without photo refused) | 201 draft → 400 "at least one photo" → 200 `active=true` | Pass |
| TC-P2 | Published product appears in the marketplace | present in `/products/market` | Pass |
| TC-P3 | Buyer opens product details | name, description, price, unit, photos, farmer; `viewCount` +1; photo served publicly | Pass |
| TC-P4 | WhatsApp opens the correct farmer | `contact.whatsapp = 250788123456` for farmer 1, `250722654321` for farmer 2; UI link `https://wa.me/250788123456?text=…` (verified in Edge) | Pass |
| TC-P5 | WhatsApp message contains the product name | "Hello, I found your Irish Potatoes (Kinigi) on Smart Agriculture…" | Pass |
| TC-P6 | E-mail opens the correct farmer | `mailto:greenvalley.farm@example.com?subject=Inquiry About …` with the required body | Pass |
| TC-P7 | Farmer updates availability | SOLD_OUT hides the product; LIMITED + quantity shows again | Pass |
| TC-P8 | Farmer cannot modify another farmer's product | PUT/DELETE/publish/availability/photo → 403; buyer cannot create products | Pass |
| TC-P9 | Unpublished products hidden | not in marketplace; buyer GET → 404; owner sees it without contact block | Pass |
| TC-P10 | Privacy settings respected | farmer 2 e-mail hidden; hiding WhatsApp removes it immediately; invalid number/e-mail → 400 | Pass |

## 8. Cart, crop profit/loss and languages (v4)
Automated: backend `mvnw test` → **33 tests, 0 failures** (ApiIntegrationTest 23, ProductContactTest 9, FinanceSeasonTest 1); frontend `npm test` → **8 tests, 0 failures** (3 contact links, 5 translation engine).

| ID | Scenario | Expected | Status |
|---|---|---|---|
| TC-22 | Preferred language saved on the account | default `en`; PATCH /auth/language `rw` → saved and returned at login; `de` → 400 | Pass |
| TC-23 | Profit or loss of one crop | fertilizer applied to the planting counted automatically; a labour cost and a sale linked to the planting change `totalCost`, `revenue` and `profit`; `result` PROFIT/LOSS | Pass |
| TC-P11 | Buyer's cart visible to the farmer | buyer adds product → farmer notified and sees it in /products/cart-interest; another farmer does not; checkout removes it from the cart | Pass |
| TC-P12 | Finance summary states profit or loss | `result`, `marginPercent`, marketplace vs direct revenue | Pass |
| TC-L1 | English is the default; translation is exact in RW/FR | `t('Explore Features')` → "Reba Ibiranga" / "Découvrir les fonctionnalités" | Pass |
| TC-L2 | Server messages with values are translated | "Only 40 kg available" → "Seulement 40 kg disponibles" | Pass |
| TC-L3 | No half-translated sentences | "All marketplace orders, payments and commissions" is not matched by the pattern "All {what}" | Pass |

### Full-interface language check (system test)
An automated headless-browser script opened **49 pages** (public, farmer, admin and buyer areas, including an open advisory article) in **Kinyarwanda** and in **French** and listed every visible text, tooltip and placeholder still in English.
Result: only data typed by users (farm, field, person and product names, product descriptions) and technical identifiers (e.g. `marketplace.commissionRatePercent`) remain in their original form, which is intended.
Note: the Kinyarwanda and French texts were written by the development team and should be reviewed by native speakers.
