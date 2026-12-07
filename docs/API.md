# REST API Reference

Base URL: `http://localhost:8080/api` · JSON everywhere · Authentication: `Authorization: Bearer <JWT>` (except where marked *public*).
Roles: ADMIN, FARMER, FARM_MANAGER (MGR), FARM_WORKER (WRK), AGRI_OFFICER (OFF), BUYER. "Farm roles" = all except BUYER.
Besides the role check, services enforce **row-level access** (owners/managers/workers only see their farms; officers and admins see all).

**Error format** (all errors):
```json
{ "timestamp": "...", "status": 400, "error": "Bad Request", "message": "Validation failed", "path": "/api/fields",
  "fieldErrors": { "areaHectares": "must be greater than 0" } }
```
Status codes: 200 OK · 201 Created · 204 No Content · 400 validation/business rule · 401 not authenticated · 403 forbidden · 404 not found · 409 conflict (duplicate / record in use) · 413 file too large · 503 external service unavailable.

## Authentication & profile
| Method | Path | Access | Body / notes |
|---|---|---|---|
| POST | /auth/login | public | `{email, password}` → `{token, expiresInMs, user}` |
| POST | /auth/register | public | `{fullName, email, password(≥8), phone?, location?, role: FARMER|BUYER}` → 201 `{token, user}` |
| POST | /auth/forgot-password | public | `{email}` → generic message (+ `demoResetToken` in demo mode) |
| POST | /auth/reset-password | public | `{token, newPassword}` |
| GET | /auth/me | any | current user |
| PUT | /auth/profile | any | `{fullName, phone, location}` |
| PUT | /auth/password | any | `{currentPassword, newPassword}` |

## Users & audit (ADMIN)
| GET /users · POST /users · PUT /users/{id} · PATCH /users/{id}/active?value=true\|false · DELETE /users/{id} · GET /audit-logs |
|---|
| `UserAdminRequest {fullName, email, password?, phone, location, role, active}` |
| GET /users/directory?role=FARM_MANAGER\|FARM_WORKER\|FARMER — ADMIN, FARMER, MGR (for selection lists) |

## Farms, fields, workers (farm roles)
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | /farms, /farms/{id} | farm roles | scoped |
| POST/PUT/DELETE | /farms, /farms/{id} | ADMIN, FARMER (owner) | `{name, location, district, latitude, longitude, sizeHectares, description, managerId, ownerId(admin)}` |
| GET | /fields?farmId= | farm roles | |
| POST/PUT/DELETE | /fields, /fields/{id} | owner/manager | `{farmId, name, areaHectares, soilType, irrigationMethod, moistureThreshold, notes}`; Σ field area ≤ farm size |
| GET/POST | /farms/{id}/workers | view / owner, manager | `{workerId, position, dailyWage, startDate}` |
| DELETE | /farms/{id}/workers/{farmWorkerId} | owner, manager | |

## Crops & plantings
| GET /crops · POST /crops (ADMIN, OFF, FARMER) · PUT/DELETE /crops/{id} (ADMIN, OFF) |
|---|
| GET /crops/{id}/varieties · POST /varieties `{cropId, name, maturityDays}` · DELETE /varieties/{id} |
| GET /plantings · GET /plantings/{id} · POST/PUT/DELETE /plantings (ADMIN, FARMER, MGR) `{fieldId, cropId, varietyId, season, plantingDate, expectedHarvestDate?, areaHectares, seedQuantityKg, expectedYieldKg, growthStage, condition, status, notes}` |
| GET /plantings/{id}/growth · POST /plantings/{id}/growth (incl. WRK) `{recordDate, stage, condition, heightCm, notes}` |

## Irrigation, sensors, weather
| Method | Path | Access | Notes |
|---|---|---|---|
| GET/POST | /irrigation/schedules | farm roles / ADMIN, FARMER, MGR | `{fieldId, scheduledAt, durationMinutes, plannedWaterLiters, status, notes}` |
| PUT/DELETE | /irrigation/schedules/{id} | ADMIN, FARMER, MGR | |
| GET/POST | /irrigation/records | farm roles / + WRK | `{fieldId, scheduleId?, irrigatedAt, durationMinutes, waterUsedLiters, method, cost?, notes}` (cost → expense) |
| GET | /irrigation/summary | farm roles | totals, by field, by month |
| GET/POST | /sensors | farm roles / ADMIN, FARMER, MGR | `{fieldId, name, deviceId, active}` → apiKey generated |
| PUT/DELETE | /sensors/{id} | ADMIN, FARMER, MGR | |
| POST | /sensors/{id}/regenerate-key | ADMIN, FARMER, MGR | |
| GET | /sensors/{id}/readings | farm roles | last 100, chronological |
| GET | /fields/{id}/readings?hours=72 | farm roles | |
| POST | /sensors/{id}/simulate?count=1..48 | ADMIN, FARMER, MGR | **simulated** readings |
| POST | /iot/readings | *device* (`X-API-KEY`) | `{deviceId, moisture(0-100), temperature?, humidity?}` → 201 |
| GET | /weather/farm/{farmId} | farm roles | `{current, forecast[7], advice[], history[]}` (Open-Meteo) |

## Fertilizers & pesticides
| GET /inputs · POST /inputs (FARMER) `{type, name, brand, unit, stockQuantity, reorderLevel, unitCost, description}` · PUT /inputs/{id} · DELETE /inputs/{id} |
|---|
| POST /inputs/{id}/purchase `{quantity, unitCost, date, farmId?, notes, recordExpense}` · GET /inputs/{id}/history |
| GET /inputs/applications · POST /inputs/applications `{inputId, fieldId, plantingId?, applicationDate, quantity, method, notes}` (stock check) |

## Pests, diseases & AI (farm roles)
| Method | Path | Notes |
|---|---|---|
| GET/POST | /diseases | `{fieldId, plantingId?, type: DISEASE|PEST, title, symptoms, severity, affectedAreaPercent, observedDate}` |
| GET/PUT/DELETE | /diseases/{id} | reporter, owner, manager |
| POST | /diseases/{id}/image | multipart `file` (JPEG/PNG/WEBP ≤ 5 MB) |
| PUT | /diseases/{id}/review | AGRI_OFFICER, ADMIN `{guidance, status}` |
| PATCH | /diseases/{id}/status | `{status}` |
| GET/POST | /diseases/{id}/treatments | `{treatmentDate, description, productUsed, recoveryPercent}` |
| POST | /ai/predict | multipart `file`, `reportId?` → `{predictedClass, confidence, guidance, modelName, simulated}` |
| GET | /ai/predictions · /ai/status | history · `{available, disclaimer}` |
| GET | /files/{name} | protected image download (authorised users only) |

## Harvest, market, sales
| GET /harvests · POST/PUT/DELETE /harvests (ADMIN, FARMER, MGR) `{plantingId, harvestDate, quantityKg, qualityGrade: A|B|C|REJECTED, notes, markPlantingHarvested}` · GET /harvests/report |
|---|
| GET /products/market (any) · GET /products (own) · POST/PUT/DELETE /products (FARMER) `{harvestId?, name, category, unit, quantityAvailable, pricePerUnit, location, description, active}` |
| GET /orders (ADMIN, FARMER: incoming, BUYER: own) · POST /orders (BUYER) `{productId, quantity, message, deliveryAddress}` |
| PATCH /orders/{id}/status `{status, response?}` — farmer: PENDING→ACCEPTED/REJECTED, ACCEPTED→COMPLETED (creates sale); buyer: →CANCELLED |
| GET /sales · POST /sales (FARMER) `{productId?, productName?, buyerName, quantity, unitPrice, saleDate, notes}` · DELETE /sales/{id} |

## Finance, tasks, notifications, dashboard
| GET /expenses · POST/PUT/DELETE /expenses (FARMER) `{farmId?, category, amount, expenseDate, description, season}` |
|---|
| GET /finance/summary?from=YYYY-MM-DD&to=&farmId=&groupBy=day\|month\|season → `{totalRevenue, totalExpenses, profit, expensesByCategory[], series[]}` |
| GET /tasks · POST/PUT/DELETE /tasks (ADMIN, FARMER, MGR) `{farmId, fieldId?, assignedToId, title, description, dueDate, priority}` · PATCH /tasks/{id}/status `{status, notes}` (assignee or manager) |
| GET /notifications · GET /notifications/unread-count · PATCH /notifications/{id}/read · PATCH /notifications/read-all · DELETE /notifications/{id} |
| GET /dashboard — role-specific aggregates · GET /health (public) |

## Example (curl)
```bash
TOKEN=$(curl -s -X POST localhost:8080/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"farmer@smartagri.rw","password":"Password@123"}' | jq -r .token)
curl -H "Authorization: Bearer $TOKEN" localhost:8080/api/farms
```

---
## v2 changes – three roles, marketplace cart, business model
Roles are now **ADMIN, FARMER, BUYER** only ("farm roles" above = ADMIN and FARMER; MGR/WRK/OFF no longer exist).
`POST /auth/login` accepts an e-mail **or phone** in `email`, plus `rememberMe` (30-day token); the response includes `dashboard` (`/admin|farmer|buyer/dashboard`).
`POST /auth/register` requires `phone` and `location`; `role` must be FARMER or BUYER.

| Method | Path | Access | Notes |
|---|---|---|---|
| PATCH | /users/{id}/suspend · /users/{id}/reinstate | ADMIN | `{reason}` – suspended users cannot log in |
| GET/POST/PUT/DELETE | /farms/{id}/workers[/{workerId}] | owner, ADMIN | farm staff records `{fullName, phone, position, dailyWage, startDate, active}` (no accounts) |
| POST/PUT | /tasks | FARMER, ADMIN | `{farmId, fieldId?, workerId? \| assigneeName+assigneePhone, title, description, dueDate, priority}` |
| GET | /products/{id} | any | product details (seller card without e-mail) |
| PATCH | /products/{id}/active?value= | ADMIN | moderate listings |
| POST | /orders/checkout | BUYER | `{items:[{productId, quantity}], paymentMethod: MOBILE_MONEY\|CARD\|CASH_ON_DELIVERY, deliveryAddress, buyerPhone, message}` → one order per farmer, with commission |
| GET | /orders, /orders/{id}, /orders/{id}/payments | buyer/farmer of the order, ADMIN | |
| PATCH | /orders/{id}/status | farmer: ACCEPTED/REJECTED/COMPLETED; buyer: CANCELLED | completion requires payment (or cash on delivery) and records sales + commission |
| POST | /orders/{id}/pay | BUYER | `{method, simulateFailure?}` – **simulated** payment of an accepted order |
| GET | /subscriptions/me | FARMER | plan, limits, usage, history |
| POST | /subscriptions/upgrade · /subscriptions/cancel | FARMER | `{months 1-12, method, simulateFailure?}` – **simulated** payment |
| GET | /payments/me | any | own payments |
| GET | /admin/payments · /admin/subscriptions · /admin/revenue | ADMIN | revenue = subscription payments + commissions on completed orders |
| GET/PUT | /admin/settings[/{key}] | ADMIN | `{value}`: commission %, Premium price, Free-plan limits |
| GET | /advisory, /advisory/{id} | ADMIN, FARMER | published guides (admins also see drafts) |
| POST/PUT/DELETE | /advisory[/{id}] | ADMIN | `{title, category, cropName, summary, content, published}` |

`402 Payment Required` is returned when a Free-plan limit is reached (farms, active listings, AI scans per month, sensors).

---
## v3 – Farmer–buyer direct contact
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | /products | FARMER | creates a **draft** (`active=false`); fields `name, category, description, pricePerUnit, unit, quantityAvailable, location, availability, harvestId?` |
| PATCH | /products/{id}/publish?value=true\|false | owner, ADMIN | publishing requires category, description, location, quantity > 0, ≥ 1 photo and at least one visible contact method |
| PATCH | /products/{id}/availability | owner, ADMIN | `{availability: AVAILABLE\|LIMITED\|SOLD_OUT, quantityAvailable?}` (0 ⇒ SOLD_OUT) |
| POST | /products/{id}/images | owner, ADMIN | multipart `file` (JPEG/PNG/WEBP ≤ 5 MB), max 5 photos; first = cover |
| DELETE | /products/{id}/images/{file} | owner, ADMIN | removing the last photo unpublishes the product |
| GET | /products/images/{file} | **public** | photo of an existing product (used in `<img>` tags) |
| GET | /products/{id} | any logged-in user | unpublished ⇒ 404 except owner/admin; buyer visits increment `viewCount` |
| PUT | /auth/profile | any | + `whatsappNumber, contactEmail, showWhatsapp, showEmail` (validated) |

Every product JSON contains `contact` (only when published), built from the **product owner's** profile and privacy settings:
```json
"contact": { "farmerName": "Jean Habimana", "location": "Musanze", "whatsapp": "250788123456", "email": "greenvalley.farm@example.com" }
```
`whatsapp` is international digits without `+` (local `07…` numbers get `250`), ready for `https://wa.me/{whatsapp}?text=…`.
The raw `phone`/`email` of the farmer are never included in product data. Contact links are built in `frontend/src/utils/contact.js`.
