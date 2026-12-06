package com.smartagri.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Stock movement ledger: every purchase, usage and adjustment of an input. */
@Entity
@Table(name = "inventory_records", indexes = @Index(name = "idx_inv_input", columnList = "input_id"))
@Getter @Setter @NoArgsConstructor
public class InventoryRecord extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "input_id", nullable = false)
    private AgroInput input;

    @Enumerated(EnumType.STRING)
    @Column(name = "txn_type", nullable = false, length = 20)
    private Enums.InventoryTxnType txnType;

    /** Positive for purchases, negative for usage. */
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal quantity;

    @Column(name = "unit_cost", precision = 12, scale = 2)
    private BigDecimal unitCost;

    @Column(name = "txn_date", nullable = false)
    private LocalDate txnDate;

    @Column(length = 300)
    private String notes;

    @ManyToOne
    @JoinColumn(name = "recorded_by")
    private User recordedBy;
}
