package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * A person working on a farm. Workers do NOT have platform accounts: the farmer records
 * their name and contact details and assigns them tasks.
 */
@Entity
@Table(name = "farm_workers", indexes = @Index(name = "idx_worker_farm", columnList = "farm_id"))
@Getter @Setter @NoArgsConstructor
public class FarmWorker extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "farm_id", nullable = false)
    @JsonIgnoreProperties({"owner", "description", "createdAt", "updatedAt"})
    private Farm farm;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(length = 30)
    private String phone;

    @Column(length = 80)
    private String position;

    @Column(name = "daily_wage", precision = 12, scale = 2)
    private BigDecimal dailyWage;

    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(nullable = false)
    private boolean active = true;
}
