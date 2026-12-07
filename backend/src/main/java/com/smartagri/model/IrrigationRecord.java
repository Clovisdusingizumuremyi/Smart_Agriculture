package com.smartagri.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "irrigation_records", indexes = @Index(name = "idx_irr_rec_field_time", columnList = "field_id, irrigated_at"))
@Getter @Setter @NoArgsConstructor
public class IrrigationRecord extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "field_id", nullable = false)
    private Field field;

    @ManyToOne
    @JoinColumn(name = "schedule_id")
    private IrrigationSchedule schedule;

    @Column(name = "irrigated_at", nullable = false)
    private LocalDateTime irrigatedAt;

    @Column(name = "duration_minutes", nullable = false)
    private Integer durationMinutes;

    @Column(name = "water_used_liters", nullable = false, precision = 12, scale = 2)
    private BigDecimal waterUsedLiters;

    @Column(length = 50)
    private String method;

    @Column(precision = 12, scale = 2)
    private BigDecimal cost;

    @ManyToOne
    @JoinColumn(name = "recorded_by")
    private User recordedBy;

    @Column(length = 500)
    private String notes;
}
