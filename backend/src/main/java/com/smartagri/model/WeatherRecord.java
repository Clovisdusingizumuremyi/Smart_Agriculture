package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** Snapshot of the weather at a farm, saved each time the scheduler checks it (weather history). */
@Entity
@Table(name = "weather_records", indexes = @Index(name = "idx_weather_farm_time", columnList = "farm_id, recorded_at"))
@Getter @Setter @NoArgsConstructor
public class WeatherRecord {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "farm_id", nullable = false)
    private Farm farm;

    @Column(name = "recorded_at", nullable = false)
    private LocalDateTime recordedAt;

    @Column(name = "temperature_c")
    private Double temperatureC;

    private Double humidity;

    @Column(name = "precipitation_mm")
    private Double precipitationMm;

    @Column(name = "wind_speed_kmh")
    private Double windSpeedKmh;

    @Column(name = "weather_code")
    private Integer weatherCode;

    @Column(length = 120)
    private String summary;
}
