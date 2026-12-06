# User Manual – SmartAgri

## Getting started
1. Open the application (e.g. http://localhost:5173).
2. **Farmers and buyers** click *Create an account*, choose their role and fill the form. Managers, workers and officers receive their accounts from the administrator.
3. Sign in with e-mail and password. Forgot it? Click *Forgot password?* and follow the steps.
4. The left menu shows only the pages for your role. The bell (top right) shows unread notifications; click your name for your profile.

## Farmer
| Task | Where | How |
|---|---|---|
| Register a farm | Farms → *New farm* | Name, location, size (ha), optionally manager and GPS coordinates (needed for weather) |
| Divide into fields | Farm → *Add field* or Fields page | Area, soil, irrigation method, moisture alert threshold (%) |
| Add workers | Farm → Workers tab → *Assign worker* | Choose a worker account, position, daily wage |
| Plant a crop | Crops & Plantings → *New planting* | Field, crop, variety, date; expected harvest date is calculated automatically |
| Track growth | Plantings table → activity icon | Add observations: stage, condition, height |
| Plan irrigation | Irrigation → *Schedule* | You are reminded 24 h before; *Mark done* records the irrigation |
| Monitor soil | Soil Monitoring | Register a sensor, connect the ESP32 (key icon shows its config) or press *Simulate reading* |
| Weather | Weather | Select a farm: current weather, 7-day forecast and advice |
| Inputs | Fertilizers & Pesticides | Register product → *Purchase* (adds stock and expense) → *Record application* |
| Report a problem | Pests & Diseases → *Report problem* | Then open the report to upload a photo and record treatments |
| AI check | AI Disease Detection | Upload a clear leaf photo → *Analyse*. Results are guidance only |
| Harvest | Harvests → *Record harvest* | Quantity and grade; compare expected vs actual in the charts |
| Sell | Marketplace → *List product*; Orders → Accept / Reject / *Mark delivered* | Delivered orders create sales automatically |
| Money | Finance (expenses, profit), Sales (direct sales) | Filter by dates/farm; daily, monthly or seasonal view |
| Reports | Reports → *Print / Save as PDF* | |

## Farm Manager
Same farm operations as the farmer on the farms you manage (fields, plantings, irrigation, inputs, harvests, tasks). Assign tasks under **Tasks → Assign task**.

## Farm Worker
**Tasks**: ▶ to start, ✓ to complete (describe what you did). You can also record irrigation, growth observations, input applications and report pests/diseases on your farms.

## Agricultural Officer
**Pests & Diseases** → open a report → *Review & guide*: set status and write guidance (farmer is notified). Dashboards and Reports show all farms (read-only).

## Buyer
**Marketplace** → *Request* on a product → quantity and message. Follow status in **Orders**; you may cancel while pending/accepted.

## Administrator
**Users**: create accounts for any role, edit, activate/deactivate (power icon), delete. **Audit Logs**: who did what and when. Dashboard shows platform-wide statistics.

## Troubleshooting
| Message | Meaning / fix |
|---|---|
| “Cannot reach the server” | Backend not running – start it (see README) |
| “Session expired” | Sign in again |
| “AI service is offline” | Start the AI service (`python -m uvicorn main:app --port 8000`) |
| “Add latitude and longitude…” | Edit the farm and add GPS coordinates |
| “…would exceed the farm size” | Total field area must not exceed the farm size |
| “Insufficient stock” | Purchase more of that input first |
