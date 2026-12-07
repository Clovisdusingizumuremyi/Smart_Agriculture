package com.smartagri.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "sensors")
@Getter @Setter @NoArgsConstructor
public class Sensor extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "field_id", nullable = false)
    private Field field;

    @Column(nullable = false, length = 80)
    private String name;

    /** Identifier flashed into the ESP32 firmware. */
    @Column(name = "device_id", nullable = false, unique = true, length = 60)
    private String deviceId;

    /** Secret the device sends in the X-API-KEY header. Visible only to users who can manage the farm. */
    @Column(name = "api_key", nullable = false, length = 64)
    private String apiKey;

    @Column(name = "sensor_type", nullable = false, length = 40)
    private String sensorType = "SOIL_MOISTURE";

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "last_reading_at")
    private LocalDateTime lastReadingAt;

    @Column(name = "last_moisture")
    private Double lastMoisture;
}
