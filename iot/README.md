# IoT Soil Moisture Monitoring

## Hardware (optional, ~ RWF 25,000–40,000)
| Item | Notes |
|---|---|
| ESP32 DevKit V1 | Wi-Fi microcontroller |
| Capacitive soil moisture sensor v1.2 | Prefer capacitive (resistive probes corrode) – AOUT → GPIO34, VCC → 3.3V, GND → GND |
| 1-channel 5V relay + mini submersible pump (optional) | Relay IN → GPIO26; pump powered separately |

## Steps
1. In the web app: **Soil Monitoring → Register sensor** (choose field + Device ID). Copy the API key from the key icon.
2. Arduino IDE → install ESP32 board support + *ArduinoJson* library.
3. Open `esp32_soil_sensor/esp32_soil_sensor.ino`, fill Wi-Fi, `SERVER_URL` (your PC's LAN IP), `DEVICE_ID`, `API_KEY`.
4. Calibrate `RAW_DRY` / `RAW_WET` (print `analogRead(34)` in air and in water). Upload.
5. Readings appear on the Soil Monitoring page; when moisture drops below the field threshold, the farm owner/manager gets an irrigation alert.

## No hardware? Two simulated options
- **In the UI:** “Simulate reading” buttons (readings flagged *simulated*).
- **Over HTTP like a real device:** `python sensor_simulator.py --device ESP32-GV-001 --key <API_KEY>`

## Data flow
ESP32 → `POST /api/iot/readings` (X-API-KEY) → Spring Boot validates key → saves `soil_readings` → compares with
`fields.moisture_threshold` → creates notification on downward crossing → React dashboard displays the data.
MQTT (e.g. Mosquitto) is a possible future upgrade for many devices; HTTP is used here for simplicity.
