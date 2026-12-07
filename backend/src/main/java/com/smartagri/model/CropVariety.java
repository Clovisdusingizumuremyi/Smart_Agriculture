package com.smartagri.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "crop_varieties", uniqueConstraints = @UniqueConstraint(name = "uk_variety", columnNames = {"crop_id", "name"}))
@Getter @Setter @NoArgsConstructor
public class CropVariety extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "crop_id", nullable = false)
    private Crop crop;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(name = "maturity_days")
    private Integer maturityDays;

    @Column(length = 500)
    private String description;
}
