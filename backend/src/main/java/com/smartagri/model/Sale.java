package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "sales", indexes = @Index(name = "idx_sale_farmer_date", columnList = "farmer_id, sale_date"))
@Getter @Setter @NoArgsConstructor
public class Sale extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    private User farmer;

    @ManyToOne
    @JoinColumn(name = "product_id")
    @JsonIgnoreProperties({"farmer", "harvest", "description"})
    private Product product;

    /** Optional: the crop planting (crop + field + season) this record belongs to, for profit/loss per crop. */
    @ManyToOne
    @JoinColumn(name = "planting_id")
    @JsonIgnoreProperties({"field", "variety", "notes", "seedQuantityKg", "expectedYieldKg", "harvestReminderSent", "createdAt", "updatedAt"})
    private PlantingRecord planting;

    @Column(name = "order_id")
    private Long orderId;

    @Column(name = "buyer_name", nullable = false, length = 120)
    private String buyerName;

    @Column(name = "product_name", nullable = false, length = 120)
    private String productName;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal quantity;

    @Column(name = "unit_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal unitPrice;

    @Column(name = "total_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalAmount;

    /** Platform commission deducted for marketplace sales (0 for direct sales). */
    @Column(name = "commission_amount", precision = 14, scale = 2)
    private BigDecimal commissionAmount;

    @Column(name = "sale_date", nullable = false)
    private LocalDate saleDate;

    @Column(length = 500)
    private String notes;
}
