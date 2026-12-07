package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "soil_readings", indexes = {
        @Index(name = "idx_soil_field_time", columnList = "field_id, recorded_at"),
        @Index(name = "idx_soil_sensor_time", columnList = "sensor_id, recorded_at")})
@Getter @Setter @NoArgsConstructor
public class SoilReading {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "sensor_id", nullable = false)
    private Sensor sensor;

    /** Field at the time of the reading (kept even if the sensor is later moved). */
    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "field_id", nullable = false)
    private Field field;

    @Column(name = "moisture_percent", nullable = false)
    private Double moisturePercent;

    @Column(name = "temperature_c")
    private Double temperatureC;

    private Double humidity;

    @Column(nullable = false)
    private boolean simulated = false;

    @Column(name = "recorded_at", nullable = false)
    private LocalDateTime recordedAt;

    public Long getSensorId() { return sensor == null ? null : sensor.getId(); }
    public Long getFieldId() { return field == null ? null : field.getId(); }
}
