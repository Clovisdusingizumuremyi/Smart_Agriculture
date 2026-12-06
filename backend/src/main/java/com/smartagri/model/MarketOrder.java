package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * Marketplace order placed by a buyer from the shopping cart. A checkout containing products of several
 * farmers is split into one order per farmer, so each farmer manages only their own orders.
 */
@Entity
@Table(name = "market_orders", indexes = {
        @Index(name = "idx_morder_buyer", columnList = "buyer_id"),
        @Index(name = "idx_morder_farmer", columnList = "farmer_id"),
        @Index(name = "idx_morder_status", columnList = "status")})
@Getter @Setter @NoArgsConstructor
public class MarketOrder extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "buyer_id", nullable = false)
    @JsonIgnoreProperties({"lastLoginAt", "active", "suspended", "suspensionReason", "legacyRole", "createdAt", "updatedAt"})
    private User buyer;

    @ManyToOne(optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    @JsonIgnoreProperties({"lastLoginAt", "active", "suspended", "suspensionReason", "legacyRole", "createdAt", "updatedAt"})
    private User farmer;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private List<OrderItem> items = new ArrayList<>();

    @Column(name = "total_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalAmount;

    /** Commission rate (%) applied when the order was placed. */
    @Column(name = "commission_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal commissionRate;

    @Column(name = "commission_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal commissionAmount;

    /** Amount due to the farmer = total - commission. */
    @Column(name = "farmer_payout", nullable = false, precision = 14, scale = 2)
    private BigDecimal farmerPayout;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.OrderStatus status = Enums.OrderStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", nullable = false, length = 20)
    private Enums.OrderPaymentStatus paymentStatus = Enums.OrderPaymentStatus.UNPAID;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", nullable = false, length = 20)
    private Enums.PaymentMethod paymentMethod;

    @Column(name = "delivery_address", length = 200)
    private String deliveryAddress;

    @Column(name = "buyer_phone", length = 30)
    private String buyerPhone;

    @Column(name = "buyer_message", length = 500)
    private String buyerMessage;

    @Column(name = "farmer_response", length = 500)
    private String farmerResponse;
}
