package com.smartagri.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "irrigation_schedules", indexes = @Index(name = "idx_irr_sched_time", columnList = "scheduled_at"))
@Getter @Setter @NoArgsConstructor
public class IrrigationSchedule extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "field_id", nullable = false)
    private Field field;

    @Column(name = "scheduled_at", nullable = false)
    private LocalDateTime scheduledAt;

    @Column(name = "duration_minutes", nullable = false)
    private Integer durationMinutes;

    @Column(name = "planned_water_liters", precision = 12, scale = 2)
    private BigDecimal plannedWaterLiters;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.ScheduleStatus status = Enums.ScheduleStatus.PENDING;

    @Column(name = "reminder_sent", nullable = false)
    private boolean reminderSent = false;

    @Column(length = 500)
    private String notes;
}
