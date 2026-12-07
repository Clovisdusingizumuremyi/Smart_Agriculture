package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Payment record for a subscription or a marketplace order.
 * No real payment gateway is integrated yet: provider = "SIMULATED" and simulated = true mark
 * test transactions so they can never be mistaken for real money movements.
 */
@Entity
@Table(name = "payments", indexes = {
        @Index(name = "idx_pay_payer", columnList = "payer_id"),
        @Index(name = "idx_pay_ref", columnList = "payment_type, reference_id")})
@Getter @Setter @NoArgsConstructor
public class Payment extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "payer_id", nullable = false)
    @JsonIgnoreProperties({"lastLoginAt", "suspensionReason", "legacyRole", "createdAt", "updatedAt"})
    private User payer;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_type", nullable = false, length = 20)
    private Enums.PaymentType type;

    /** Subscription id or market order id. */
    @Column(name = "reference_id")
    private Long referenceId;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.PaymentMethod method;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.PaymentStatus status;

    @Column(nullable = false, length = 40)
    private String provider;

    @Column(name = "transaction_ref", nullable = false, unique = true, length = 40)
    private String transactionRef;

    @Column(nullable = false)
    private boolean simulated;

    @Column(name = "paid_at")
    private LocalDateTime paidAt;

    @Column(length = 300)
    private String description;
}
