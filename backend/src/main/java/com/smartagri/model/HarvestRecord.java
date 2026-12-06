package com.smartagri.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "harvest_records", indexes = @Index(name = "idx_harvest_date", columnList = "harvest_date"))
@Getter @Setter @NoArgsConstructor
public class HarvestRecord extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "planting_id", nullable = false)
    private PlantingRecord planting;

    @Column(name = "harvest_date", nullable = false)
    private LocalDate harvestDate;

    @Column(name = "quantity_kg", nullable = false, precision = 12, scale = 2)
    private BigDecimal quantityKg;

    @Column(name = "quality_grade", nullable = false, length = 10)
    private String qualityGrade;

    @Column(length = 500)
    private String notes;

    @ManyToOne
    @JoinColumn(name = "recorded_by")
    private User recordedBy;
}
