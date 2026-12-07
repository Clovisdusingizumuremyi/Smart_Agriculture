package com.smartagri.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * Fertilizer or pesticide held in a farmer's store.
 * Fertilizers and pesticides share every attribute, so a single table with a type
 * discriminator avoids duplicating two identical tables (normalisation decision).
 */
@Entity
@Table(name = "agro_inputs", uniqueConstraints = @UniqueConstraint(name = "uk_input_owner_name", columnNames = {"owner_id", "name"}))
@Getter @Setter @NoArgsConstructor
public class AgroInput extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Enumerated(EnumType.STRING)
    @Column(name = "input_type", nullable = false, length = 20)
    private Enums.InputType type;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 80)
    private String brand;

    @Column(nullable = false, length = 20)
    private String unit;

    @Column(name = "stock_quantity", nullable = false, precision = 12, scale = 2)
    private BigDecimal stockQuantity = BigDecimal.ZERO;

    @Column(name = "reorder_level", nullable = false, precision = 12, scale = 2)
    private BigDecimal reorderLevel = BigDecimal.ZERO;

    @Column(name = "unit_cost", precision = 12, scale = 2)
    private BigDecimal unitCost;

    @Column(length = 500)
    private String description;

    public boolean isLowStock() {
        return stockQuantity != null && reorderLevel != null && stockQuantity.compareTo(reorderLevel) <= 0;
    }
}
