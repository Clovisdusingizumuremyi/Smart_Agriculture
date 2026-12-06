/*
 * SmartAgri - ESP32 soil moisture node
 * Hardware: ESP32 DevKit + capacitive soil moisture sensor v1.2 (AOUT -> GPIO34)
 *           optional: relay module (IN -> GPIO26) driving a 5V water pump
 * Library:  ArduinoJson (Library Manager) ; WiFi + HTTPClient are part of the ESP32 core.
 *
 * Every READ_INTERVAL_MS the node reads the sensor, converts it to % moisture using the
 * calibration values below, and POSTs JSON to the backend:
 *   POST /api/iot/readings   header X-API-KEY: <key shown in the Soil Monitoring page>
 *   {"deviceId":"ESP32-GV-001","moisture":41.2}
 */
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

// ---------- configure (copy from the "Device configuration" dialog) ----------
const char* WIFI_SSID     = "YOUR_WIFI";
const char* WIFI_PASSWORD = "YOUR_PASSWORD";
const char* SERVER_URL    = "http://192.168.1.10:8080/api/iot/readings"; // PC running the backend (same network)
const char* DEVICE_ID     = "ESP32-GV-001";
const char* API_KEY       = "PASTE_DEVICE_API_KEY";

// ---------- hardware ----------
const int SENSOR_PIN = 34;
const int PUMP_PIN   = 26;          // optional relay
const bool AUTO_IRRIGATION = false; // set true to demo local automatic irrigation
const float PUMP_ON_BELOW  = 30.0;  // %
const float PUMP_OFF_ABOVE = 45.0;  // % (hysteresis avoids rapid switching)

// Calibrate: read raw value in dry air (DRY) and in a glass of water (WET)
const int RAW_DRY = 3200;
const int RAW_WET = 1300;
const unsigned long READ_INTERVAL_MS = 60UL * 1000UL; // 1 minute for demos (use 15 min in the field)

bool pumpOn = false;

float readMoisturePercent() {
  long sum = 0;
  for (int i = 0; i < 10; i++) { sum += analogRead(SENSOR_PIN); delay(20); }   // simple averaging
  float raw = sum / 10.0;
  float pct = (RAW_DRY - raw) * 100.0 / (RAW_DRY - RAW_WET);
  return constrain(pct, 0, 100);
}

void connectWifi() {
  if (WiFi.status() == WL_CONNECTED) return;
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to WiFi");
  for (int i = 0; i < 40 && WiFi.status() != WL_CONNECTED; i++) { delay(500); Serial.print("."); }
  Serial.println(WiFi.status() == WL_CONNECTED ? " connected: " + WiFi.localIP().toString() : " FAILED");
}

void sendReading(float moisture) {
  connectWifi();
  if (WiFi.status() != WL_CONNECTED) return;
  HTTPClient http;
  http.begin(SERVER_URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-API-KEY", API_KEY);
  JsonDocument doc;
  doc["deviceId"] = DEVICE_ID;
  doc["moisture"] = round(moisture * 10) / 10.0;
  String body;
  serializeJson(doc, body);
  int code = http.POST(body);
  Serial.printf("POST %s -> HTTP %d\n", body.c_str(), code);
  http.end();
}

void controlPump(float moisture) {
  if (!AUTO_IRRIGATION) return;
  if (!pumpOn && moisture < PUMP_ON_BELOW) { pumpOn = true; digitalWrite(PUMP_PIN, HIGH); Serial.println("Pump ON"); }
  else if (pumpOn && moisture > PUMP_OFF_ABOVE) { pumpOn = false; digitalWrite(PUMP_PIN, LOW); Serial.println("Pump OFF"); }
}

void setup() {
  Serial.begin(115200);
  pinMode(PUMP_PIN, OUTPUT);
  digitalWrite(PUMP_PIN, LOW);
  analogReadResolution(12);
  connectWifi();
}

void loop() {
  float m = readMoisturePercent();
  Serial.printf("Soil moisture: %.1f%%\n", m);
  controlPump(m);
  sendReading(m);
  delay(READ_INTERVAL_MS);
}
