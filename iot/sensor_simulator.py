"""
Simulates an ESP32 soil-moisture node over HTTP - exactly the same request the real device sends.
Use it to demonstrate the IoT data flow without hardware.

  python sensor_simulator.py --device ESP32-GV-001 --key <API key> [--url http://localhost:8080] [--interval 5]

The API key is shown in the web app: Soil Monitoring -> select sensor -> key icon.
Only the Python standard library is used.
"""
import argparse
import json
import random
import time
import urllib.error
import urllib.request

p = argparse.ArgumentParser()
p.add_argument("--device", required=True)
p.add_argument("--key", required=True)
p.add_argument("--url", default="http://localhost:8080")
p.add_argument("--interval", type=float, default=5.0, help="seconds between readings")
p.add_argument("--start", type=float, default=45.0, help="initial moisture (percent)")
a = p.parse_args()

moisture = a.start
print(f"Simulating {a.device} -> {a.url}/api/iot/readings (Ctrl+C to stop)")
while True:
    moisture -= random.uniform(0.5, 2.5)               # soil dries out
    if moisture < 15:
        moisture = random.uniform(55, 70)              # simulated irrigation
        print("  ~ irrigation event ~")
    body = {"deviceId": a.device, "moisture": round(moisture, 1),
            "temperature": round(random.uniform(18, 28), 1), "humidity": round(random.uniform(50, 80), 1)}
    req = urllib.request.Request(f"{a.url}/api/iot/readings", data=json.dumps(body).encode(), method="POST",
                                 headers={"Content-Type": "application/json", "X-API-KEY": a.key})
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            print(f"{time.strftime('%H:%M:%S')} moisture={body['moisture']}% -> HTTP {r.status}")
    except urllib.error.HTTPError as e:
        print(f"HTTP {e.code}: {e.read().decode()[:200]}")
    except urllib.error.URLError as e:
        print(f"Backend unreachable: {e.reason}")
    time.sleep(a.interval)
