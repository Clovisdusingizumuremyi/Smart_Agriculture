package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Premium subscription period of a farmer (freemium model: no record = FREE plan). */
@Entity
@Table(name = "subscriptions", indexes = @Index(name = "idx_sub_farmer", columnList = "farmer_id"))
@Getter @Setter @NoArgsConstructor
public class Subscription extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    @JsonIgnoreProperties({"lastLoginAt", "suspensionReason", "legacyRole", "createdAt", "updatedAt"})
    private User farmer;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Enums.Plan plan = Enums.Plan.PREMIUM;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.SubscriptionStatus status = Enums.SubscriptionStatus.ACTIVE;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(name = "payment_id")
    private Long paymentId;
}
