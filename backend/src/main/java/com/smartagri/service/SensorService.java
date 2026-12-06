package com.smartagri.service;

import com.smartagri.dto.Requests.*;
import com.smartagri.exception.ApiException;
import com.smartagri.model.*;
import com.smartagri.model.Enums.NotificationType;
import com.smartagri.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.*;

/**
 * IoT soil-moisture monitoring. Readings arrive from real ESP32 devices (POST /api/iot/readings with
 * X-API-KEY) or from the built-in SIMULATED mode used for development and demonstrations.
 */
@Service
public class SensorService {
    private final SensorRepository sensors;
    private final SoilReadingRepository readings;
    private final FieldRepository fields;
    private final AccessService access;
    private final NotificationService notifications;
    private final SecureRandom random = new SecureRandom();

    public SensorService(SensorRepository sensors, SoilReadingRepository readings, FieldRepository fields,
                         AccessService access, NotificationService notifications) {
        this.sensors = sensors;
        this.readings = readings;
        this.fields = fields;
        this.access = access;
        this.notifications = notifications;
    }

    public List<Sensor> list() {
        List<Sensor> list = access.scoped(sensors::findAllByOrderByName, sensors::findByFieldFarmIdInOrderByName);
        // Hide device secrets from users who cannot manage the farm (officers, workers).
        return list.stream().map(s -> access.canManage(s.getField().getFarm()) ? s : masked(s)).toList();
    }

    @Transactional
    public Sensor create(SensorRequest req) {
        Field f = fields.findById(req.fieldId()).orElseThrow(() -> ApiException.notFound("Field"));
        access.requireManage(f);
        if (sensors.existsByDeviceId(req.deviceId())) throw ApiException.conflict("Device ID already registered");
        Sensor s = new Sensor();
        s.setField(f);
        s.setName(req.name().trim());
        s.setDeviceId(req.deviceId().trim());
        s.setApiKey(newKey());
        s.setActive(req.active() == null || req.active());
        return sensors.save(s);
    }

    @Transactional
    public Sensor update(Long id, SensorRequest req) {
        Sensor s = get(id);
        Field f = fields.findById(req.fieldId()).orElseThrow(() -> ApiException.notFound("Field"));
        access.requireManage(s.getField());
        access.requireManage(f);
        sensors.findByDeviceId(req.deviceId()).filter(o -> !o.getId().equals(id))
                .ifPresent(o -> { throw ApiException.conflict("Device ID already registered"); });
        s.setField(f);
        s.setName(req.name().trim());
        s.setDeviceId(req.deviceId().trim());
        s.setActive(req.active() == null || req.active());
        return s;
    }

    @Transactional
    public Sensor regenerateKey(Long id) {
        Sensor s = get(id);
        access.requireManage(s.getField());
        s.setApiKey(newKey());
        return s;
    }

    @Transactional
    public void delete(Long id) {
        Sensor s = get(id);
        access.requireManage(s.getField());
        readings.deleteBySensorId(id);
        sensors.delete(s);
    }

    public List<SoilReading> readings(Long sensorId) {
        Sensor s = get(sensorId);
        access.requireView(s.getField());
        List<SoilReading> list = new ArrayList<>(readings.findTop100BySensor_IdOrderByRecordedAtDesc(sensorId));
        Collections.reverse(list); // chronological order for charts
        return list;
    }

    public List<SoilReading> fieldReadings(Long fieldId, int hours) {
        Field f = fields.findById(fieldId).orElseThrow(() -> ApiException.notFound("Field"));
        access.requireView(f);
        return readings.findByField_IdAndRecordedAtAfterOrderByRecordedAt(fieldId, LocalDateTime.now().minusHours(hours));
    }

    /** Entry point for physical devices. */
    @Transactional
    public SoilReading ingest(String apiKey, SensorReadingRequest req) {
        Sensor s = sensors.findByDeviceId(req.deviceId())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Unknown device"));
        if (apiKey == null || !MessageDigest.isEqual(apiKey.getBytes(StandardCharsets.UTF_8), s.getApiKey().getBytes(StandardCharsets.UTF_8))) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid device API key");
        }
        if (!s.isActive()) throw new ApiException(HttpStatus.FORBIDDEN, "Sensor is deactivated");
        return store(s, req.moisture(), req.temperature(), req.humidity(), false);
    }

    /** SIMULATED mode: generates realistic readings (slow drying with random noise) for demos. */
    @Transactional
    public List<SoilReading> simulate(Long sensorId, int count) {
        Sensor s = get(sensorId);
        access.requireManage(s.getField());
        int n = Math.max(1, Math.min(count, 48));
        double m = s.getLastMoisture() != null ? s.getLastMoisture() : 45 + random.nextDouble() * 15;
        List<SoilReading> out = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            m = m - 0.5 - random.nextDouble() * 2.5;          // soil dries
            if (m < 12) m = 55 + random.nextDouble() * 15;    // simulated irrigation/rain event
            double temp = 18 + random.nextDouble() * 10;
            double hum = 50 + random.nextDouble() * 30;
            out.add(store(s, round(m), round(temp), round(hum), true));
        }
        return out;
    }

    private SoilReading store(Sensor s, Double moisture, Double temp, Double humidity, boolean simulated) {
        Double previous = s.getLastMoisture();
        SoilReading r = new SoilReading();
        r.setSensor(s);
        r.setField(s.getField());
        r.setMoisturePercent(moisture);
        r.setTemperatureC(temp);
        r.setHumidity(humidity);
        r.setSimulated(simulated);
        r.setRecordedAt(LocalDateTime.now());
        readings.save(r);
        s.setLastMoisture(moisture);
        s.setLastReadingAt(r.getRecordedAt());

        double threshold = s.getField().getMoistureThreshold() == null ? 30.0 : s.getField().getMoistureThreshold();
        // Alert only when crossing below the threshold, to avoid flooding users with repeated alerts.
        if (moisture < threshold && (previous == null || previous >= threshold)) {
            Field f = s.getField();
            String msg = String.format("Soil moisture on %s / %s dropped to %.1f%% (threshold %.0f%%). Irrigation is recommended.",
                    f.getFarm().getName(), f.getName(), moisture, threshold);
            notifications.notify(f.getFarm().getOwner(), NotificationType.IRRIGATION, "Low soil moisture alert", msg, "/soil");
            if (f.getFarm().getManager() != null) {
                notifications.notify(f.getFarm().getManager(), NotificationType.IRRIGATION, "Low soil moisture alert", msg, "/soil");
            }
        }
        return r;
    }

    private Sensor get(Long id) { return sensors.findById(id).orElseThrow(() -> ApiException.notFound("Sensor")); }

    private String newKey() {
        byte[] b = new byte[24];
        random.nextBytes(b);
        return HexFormat.of().formatHex(b);
    }

    private static double round(double v) { return Math.round(v * 10) / 10.0; }

    private static Sensor masked(Sensor s) {
        Sensor c = new Sensor();
        c.setId(s.getId());
        c.setField(s.getField());
        c.setName(s.getName());
        c.setDeviceId(s.getDeviceId());
        c.setApiKey("********");
        c.setActive(s.isActive());
        c.setLastMoisture(s.getLastMoisture());
        c.setLastReadingAt(s.getLastReadingAt());
        c.setCreatedAt(s.getCreatedAt());
        return c;
    }
}
