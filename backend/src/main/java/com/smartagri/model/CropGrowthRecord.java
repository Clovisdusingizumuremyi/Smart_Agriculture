package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "crop_growth_records", indexes = @Index(name = "idx_growth_planting", columnList = "planting_id"))
@Getter @Setter @NoArgsConstructor
public class CropGrowthRecord extends BaseEntity {
    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "planting_id", nullable = false)
    private PlantingRecord planting;

    @Column(name = "record_date", nullable = false)
    private LocalDate recordDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.GrowthStage stage;

    @Enumerated(EnumType.STRING)
    @Column(name = "crop_condition", nullable = false, length = 20)
    private Enums.CropCondition condition;

    @Column(name = "height_cm", precision = 8, scale = 2)
    private BigDecimal heightCm;

    @Column(length = 1000)
    private String notes;

    @ManyToOne
    @JoinColumn(name = "recorded_by")
    private User recordedBy;
}
