package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "fields", uniqueConstraints = @UniqueConstraint(name = "uk_field_farm_name", columnNames = {"farm_id", "name"}))
@Getter @Setter @NoArgsConstructor
public class Field extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "farm_id", nullable = false)
    @JsonIgnoreProperties({"owner", "manager", "description", "createdAt", "updatedAt"})
    private Farm farm;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(name = "area_hectares", nullable = false, precision = 10, scale = 2)
    private BigDecimal areaHectares;

    @Column(name = "soil_type", length = 50)
    private String soilType;

    @Column(name = "irrigation_method", length = 50)
    private String irrigationMethod;

    /** Soil moisture (%) below which an irrigation alert is generated. */
    @Column(name = "moisture_threshold", nullable = false)
    private Double moistureThreshold = 30.0;

    @Column(length = 1000)
    private String notes;
}
