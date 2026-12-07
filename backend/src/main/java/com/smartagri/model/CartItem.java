package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * A product in a buyer's shopping cart. Stored on the server so the cart follows the buyer across devices
 * and so the farmer can see interest in their products before an order is placed.
 */
@Entity
@Table(name = "cart_items",
        uniqueConstraints = @UniqueConstraint(name = "uk_cart_buyer_product", columnNames = {"buyer_id", "product_id"}),
        indexes = @Index(name = "idx_cart_product", columnList = "product_id"))
@Getter @Setter @NoArgsConstructor
public class CartItem extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "buyer_id", nullable = false)
    @JsonIgnoreProperties({"email", "lastLoginAt", "active", "suspended", "suspensionReason", "legacyRole", "role", "createdAt", "updatedAt",
            "whatsappNumber", "contactEmail", "showWhatsapp", "showEmail", "language"})
    private User buyer;

    @ManyToOne(optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal quantity;
}
