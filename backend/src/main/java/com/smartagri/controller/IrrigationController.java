package com.smartagri.controller;

import com.smartagri.dto.Requests.*;
import com.smartagri.model.*;
import com.smartagri.service.IrrigationService;
import com.smartagri.service.SensorService;
import com.smartagri.service.WeatherService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class IrrigationController {
    private final IrrigationService irrigation;
    private final SensorService sensors;
    private final WeatherService weather;

    public IrrigationController(IrrigationService irrigation, SensorService sensors, WeatherService weather) {
        this.irrigation = irrigation;
        this.sensors = sensors;
        this.weather = weather;
    }

    // ----- Irrigation -----
    @GetMapping("/irrigation/schedules")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public List<IrrigationSchedule> schedules() { return irrigation.schedules(); }

    @PostMapping("/irrigation/schedules")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public IrrigationSchedule createSchedule(@Valid @RequestBody IrrigationScheduleRequest req) { return irrigation.createSchedule(req); }

    @PutMapping("/irrigation/schedules/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public IrrigationSchedule updateSchedule(@PathVariable("id") Long id, @Valid @RequestBody IrrigationScheduleRequest req) {
        return irrigation.updateSchedule(id, req);
    }

    @DeleteMapping("/irrigation/schedules/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSchedule(@PathVariable("id") Long id) { irrigation.deleteSchedule(id); }

    @GetMapping("/irrigation/records")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public List<IrrigationRecord> records() { return irrigation.records(); }

    @PostMapping("/irrigation/records")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public IrrigationRecord createRecord(@Valid @RequestBody IrrigationRecordRequest req) { return irrigation.createRecord(req); }

    @DeleteMapping("/irrigation/records/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteRecord(@PathVariable("id") Long id) { irrigation.deleteRecord(id); }

    @GetMapping("/irrigation/summary")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public Map<String, Object> summary() { return irrigation.summary(); }

    // ----- Sensors (IoT) -----
    @GetMapping("/sensors")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public List<Sensor> sensors() { return sensors.list(); }

    @PostMapping("/sensors")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public Sensor createSensor(@Valid @RequestBody SensorRequest req) { return sensors.create(req); }

    @PutMapping("/sensors/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public Sensor updateSensor(@PathVariable("id") Long id, @Valid @RequestBody SensorRequest req) { return sensors.update(id, req); }

    @PostMapping("/sensors/{id}/regenerate-key")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public Sensor regenerate(@PathVariable("id") Long id) { return sensors.regenerateKey(id); }

    @DeleteMapping("/sensors/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSensor(@PathVariable("id") Long id) { sensors.delete(id); }

    @GetMapping("/sensors/{id}/readings")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public List<SoilReading> readings(@PathVariable("id") Long id) { return sensors.readings(id); }

    @GetMapping("/fields/{id}/readings")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public List<SoilReading> fieldReadings(@PathVariable("id") Long id, @RequestParam(name = "hours", defaultValue = "72") int hours) {
        return sensors.fieldReadings(id, Math.min(Math.max(hours, 1), 24 * 90));
    }

    /** SIMULATED sensor mode for demos without hardware. */
    @PostMapping("/sensors/{id}/simulate")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public List<SoilReading> simulate(@PathVariable("id") Long id, @RequestParam(name = "count", defaultValue = "1") int count) {
        return sensors.simulate(id, count);
    }

    /** Endpoint called by the ESP32. Authenticated by the device's X-API-KEY header (no user JWT). */
    @PostMapping("/iot/readings")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> ingest(@RequestHeader(value = "X-API-KEY", required = false) String apiKey,
                                      @Valid @RequestBody SensorReadingRequest req) {
        SoilReading r = sensors.ingest(apiKey, req);
        return Map.of("id", r.getId(), "status", "stored", "recordedAt", r.getRecordedAt().toString());
    }

    // ----- Weather -----
    @GetMapping("/weather/farm/{farmId}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public Map<String, Object> weather(@PathVariable("farmId") Long farmId) { return weather.forFarm(farmId); }
}
