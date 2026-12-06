package com.smartagri.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * A buyer's purchase request for one product listing.
 * (One product per request keeps the accept/reject workflow simple; a multi-item
 * cart would add an order_items table.)
 */
@Entity
@Table(name = "orders", indexes = {
        @Index(name = "idx_order_buyer", columnList = "buyer_id"),
        @Index(name = "idx_order_status", columnList = "status")})
@Getter @Setter @NoArgsConstructor
public class PurchaseOrder extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "buyer_id", nullable = false)
    private User buyer;

    @ManyToOne(optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal quantity;

    @Column(name = "unit_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal unitPrice;

    @Column(name = "total_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.OrderStatus status = Enums.OrderStatus.PENDING;

    @Column(name = "buyer_message", length = 500)
    private String buyerMessage;

    @Column(name = "farmer_response", length = 500)
    private String farmerResponse;

    @Column(name = "delivery_address", length = 200)
    private String deliveryAddress;
}
