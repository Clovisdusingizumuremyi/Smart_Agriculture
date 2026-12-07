package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "expenses", indexes = @Index(name = "idx_expense_farmer_date", columnList = "farmer_id, expense_date"))
@Getter @Setter @NoArgsConstructor
public class Expense extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    private User farmer;

    @ManyToOne
    @JoinColumn(name = "farm_id")
    @JsonIgnoreProperties({"owner", "description", "createdAt", "updatedAt"})
    private Farm farm;

    /** Optional: the crop planting (crop + field + season) this record belongs to, for profit/loss per crop. */
    @ManyToOne
    @JoinColumn(name = "planting_id")
    @JsonIgnoreProperties({"field", "variety", "notes", "seedQuantityKg", "expectedYieldKg", "harvestReminderSent", "createdAt", "updatedAt"})
    private PlantingRecord planting;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.ExpenseCategory category;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal amount;

    @Column(name = "expense_date", nullable = false)
    private LocalDate expenseDate;

    @Column(length = 300)
    private String description;

    @Column(length = 30)
    private String season;
}
