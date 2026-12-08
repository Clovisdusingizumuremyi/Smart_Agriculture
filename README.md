# Smart Agriculture Management and Monitoring System

Final-year Software Engineering project — an integrated web platform that helps farmers manage farms, fields,
crops, irrigation, fertilizers/pesticides, pest & disease reports, harvests, sales and finances, with
IoT soil-moisture monitoring, weather integration and AI-assisted crop disease detection.

| Layer | Technology |
|---|---|
| Frontend | React 18 (Vite), Tailwind CSS, React Router, Axios, Recharts, lucide-react |
| Backend | Java 21+, Spring Boot 3.5 (Web, Data JPA/Hibernate, Security, Validation), JWT, Maven |
| Database | MySQL 8 (H2 in-memory profile for quick demos & tests) |
| AI service | Python, FastAPI, Pillow/NumPy (+ optional TensorFlow/ONNX model) |
| IoT | ESP32 + capacitive soil-moisture sensor (HTTP), Python device simulator |
| Weather | Open-Meteo API (free, no API key) |

```
Smart_Agriculture/
├── backend/      Spring Boot REST API  (com.smartagri: config, security, model, repository, dto, service, controller, exception)
├── frontend/     React single-page application (pages, components, api, context, utils)
├── ai-service/   FastAPI disease-detection micro-service (simulated mode + real-model support, training script)
├── iot/          ESP32 firmware (.ino) + HTTP sensor simulator
├── database/     MySQL schema script (36 tables) + migrations V2–V5
└── docs/         Blueprint/SRS, API reference, testing, team plan
```

## 1. Quick start (demo in ~3 minutes, no MySQL needed)

Prerequisites: JDK 21+ (tested on JDK 25), Node.js 18+, Python 3.10+.

```bash
# Terminal 1 – backend with in-memory H2 + fictional demo data
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=h2        # Windows: mvnw.cmd ...

# Terminal 2 – frontend
cd frontend
npm install
npm run dev                                                   # http://localhost:5173

# Terminal 3 – AI service (optional)
cd ai-service
py -m venv .venv && .venv\Scripts\activate                    # Linux/macOS: python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python -m uvicorn main:app --port 8000
```

Open http://localhost:5173 – the public **landing page** appears. Click **Sign In** and use a demo account (password **Password@123**):

| Role | Email | Lands on |
|---|---|---|
| Administrator | admin@smartagri.rw | `/admin/dashboard` |
| Farmer (Premium plan) | farmer@smartagri.rw | `/farmer/dashboard` |
| Farmer (Free plan) | farmer2@smartagri.rw | `/farmer/dashboard` |
| Buyer | buyer@smartagri.rw (also buyer2@smartagri.rw) | `/buyer/dashboard` |

All demo names, farms and figures are **fictional**.

### Roles (v2)
The platform has exactly **three roles**: **ADMIN**, **FARMER** and **BUYER**.
- Public registration (`/register`) creates **Farmer** or **Buyer** accounts only. Admin accounts are created by an existing admin, or once at first start through `ADMIN_EMAIL` / `ADMIN_PASSWORD` (≥ 12 characters) when no admin exists.
- The former Agricultural Officer role is replaced by the **Advisory** module (admin publishes guides) and admin review of disease reports.
- Upgrading an existing v1 database: back it up, then start the new backend (automatic `LegacyRoleMigration`) or run `database/migrations/V2__three_roles.sql`. Users with retired roles are **kept**, converted to deactivated Farmer accounts and flagged with their old role.

### Features added in v3/v4
- **Farmer–buyer direct contact**: product photos, WhatsApp / e-mail buttons, privacy settings, publish/unpublish, availability, view counts.
- **Buyer cart saved on the server**: farmers see which products are in buyers' carts and are notified.
- **Profit or loss per crop**: all costs from planting to harvest (recorded costs + fertilizer/pesticide used + irrigation) against the crop's sales; cost per kg.
- **Three languages**: English (default), Kinyarwanda, French – switch in the top bar, browser-language suggestion, choice saved per user; server messages, notifications, weather advice, AI results and advisory articles are translated.
- Upgrading an existing MySQL database: run `database/migrations/V3__product_contact.sql` and `V4__cart_crop_finance_languages.sql` (or let `ddl-auto=update` add the columns).

## 2. Running with MySQL (production-like)

```bash
mysql -u root -p < database/schema.sql          # optional – Hibernate can also create the tables
```
Set environment variables (never commit secrets):

| Variable | Example | Purpose |
|---|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/smart_agriculture?createDatabaseIfNotExist=true&serverTimezone=UTC` | JDBC URL |
| `DB_USERNAME` / `DB_PASSWORD` | `root` / `***` | MySQL credentials |
| `JWT_SECRET` | 32+ random characters | Token signing key (random per start if unset) |
| `SEED_DEMO_DATA` | `true` / `false` | Load fictional demo data into an empty DB |
| `AI_SERVICE_URL` | `http://localhost:8000` | AI micro-service |
| `CORS_ORIGINS` | `http://localhost:5173` | Allowed frontend origin(s) |
| `UPLOAD_DIR` | `uploads` | Protected image storage folder |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | – | Creates the first administrator if none exists (production setup) |

PowerShell example:
```powershell
$env:DB_PASSWORD="your-mysql-password"; $env:JWT_SECRET="change-me-to-a-long-random-string-123456"
cd backend; .\mvnw.cmd spring-boot:run
```

## 3. Tests
```bash
cd backend && ./mvnw test        # unit + integration tests (H2), see docs/TESTING.md
cd frontend && npm test          # contact-link and translation unit tests
cd frontend && npm run build     # compile check of the React app
```

## 4. Simulated vs real features (stated honestly)
| Feature | Real | Simulated alternative |
|---|---|---|
| Weather | Live Open-Meteo API | – (internet required) |
| Soil sensors | ESP32 posting to `/api/iot/readings` | “Simulate reading” button and `iot/sensor_simulator.py` (readings flagged `simulated`) |
| AI disease detection | Trained CNN (`ai-service/train_model.py`, PlantVillage) | Colour-heuristic demo mode, every result flagged **SIMULATED** |
| Password reset email | Token generated and validated | Token shown in demo mode / written to server log (no SMTP configured) |
| Payments (orders, Premium) | Payment records, order/payment status, commission | **Simulated provider** (`SIMULATED`, refs `SIM-…`), labelled “Test mode” in the UI; cash on delivery recorded by the farmer |

## 5. Documentation
- [docs/BLUEPRINT.md](docs/BLUEPRINT.md) – project blueprint / proposal & SRS (sections 1–28, diagrams)
- [docs/API.md](docs/API.md) – REST API reference
- [docs/TESTING.md](docs/TESTING.md) – test strategy & test cases
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) – putting the app online (Render + Aiven, free)
- [docs/TEAM_PLAN.md](docs/TEAM_PLAN.md) – WBS, timeline, Git workflow, risks
- [ai-service/README.md](ai-service/README.md), [iot/README.md](iot/README.md)
