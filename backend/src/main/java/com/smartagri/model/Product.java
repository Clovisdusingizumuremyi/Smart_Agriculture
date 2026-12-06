package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "products", indexes = @Index(name = "idx_product_farmer", columnList = "farmer_id"))
@Getter @Setter @NoArgsConstructor
public class Product extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    // Public seller card: name, phone (business contact) and location only - no e-mail or account data
    @JsonIgnoreProperties({"email", "lastLoginAt", "active", "suspended", "suspensionReason", "legacyRole", "role", "createdAt", "updatedAt"})
    private User farmer;

    @ManyToOne
    @JoinColumn(name = "harvest_id")
    @JsonIgnoreProperties({"planting", "recordedBy", "notes"})
    private HarvestRecord harvest;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(length = 50)
    private String category;

    @Column(nullable = false, length = 20)
    private String unit = "kg";

    @Column(name = "quantity_available", nullable = false, precision = 12, scale = 2)
    private BigDecimal quantityAvailable;

    @Column(name = "price_per_unit", nullable = false, precision = 12, scale = 2)
    private BigDecimal pricePerUnit;

    @Column(length = 150)
    private String location;

    @Column(length = 1000)
    private String description;

    @Column(nullable = false)
    private boolean active = true;
}
