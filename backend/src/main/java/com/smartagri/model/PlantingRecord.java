package com.smartagri.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

/** One crop planted on one field for one season. */
@Entity
@Table(name = "planting_records", indexes = {
        @Index(name = "idx_planting_field", columnList = "field_id"),
        @Index(name = "idx_planting_status", columnList = "status")})
@Getter @Setter @NoArgsConstructor
public class PlantingRecord extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "field_id", nullable = false)
    private Field field;

    @ManyToOne(optional = false)
    @JoinColumn(name = "crop_id", nullable = false)
    private Crop crop;

    @ManyToOne
    @JoinColumn(name = "variety_id")
    private CropVariety variety;

    @Column(name = "season", length = 30)
    private String season;

    @Column(name = "planting_date", nullable = false)
    private LocalDate plantingDate;

    @Column(name = "expected_harvest_date")
    private LocalDate expectedHarvestDate;

    @Column(name = "area_hectares", precision = 10, scale = 2)
    private BigDecimal areaHectares;

    @Column(name = "seed_quantity_kg", precision = 12, scale = 2)
    private BigDecimal seedQuantityKg;

    @Column(name = "expected_yield_kg", precision = 12, scale = 2)
    private BigDecimal expectedYieldKg;

    @Enumerated(EnumType.STRING)
    @Column(name = "growth_stage", nullable = false, length = 20)
    private Enums.GrowthStage growthStage = Enums.GrowthStage.GERMINATION;

    @Enumerated(EnumType.STRING)
    @Column(name = "crop_condition", nullable = false, length = 20)
    private Enums.CropCondition condition = Enums.CropCondition.GOOD;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.PlantingStatus status = Enums.PlantingStatus.ACTIVE;

    @Column(name = "harvest_reminder_sent", nullable = false)
    private boolean harvestReminderSent = false;

    @Column(length = 1000)
    private String notes;
}
