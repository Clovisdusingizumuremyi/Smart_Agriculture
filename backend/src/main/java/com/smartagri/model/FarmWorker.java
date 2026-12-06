package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Associative entity resolving the many-to-many relation between farms and worker accounts. */
@Entity
@Table(name = "farm_workers", uniqueConstraints = @UniqueConstraint(name = "uk_farm_worker", columnNames = {"farm_id", "worker_id"}))
@Getter @Setter @NoArgsConstructor
public class FarmWorker extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "farm_id", nullable = false)
    @JsonIgnoreProperties({"owner", "manager", "description", "createdAt", "updatedAt"})
    private Farm farm;

    @ManyToOne(optional = false)
    @JoinColumn(name = "worker_id", nullable = false)
    private User worker;

    @Column(length = 80)
    private String position;

    @Column(name = "daily_wage", precision = 12, scale = 2)
    private BigDecimal dailyWage;

    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(nullable = false)
    private boolean active = true;
}
