package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Entity
@Table(name = "products", indexes = @Index(name = "idx_product_farmer", columnList = "farmer_id"))
@Getter @Setter @NoArgsConstructor
public class Product extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    // Public seller card: name and location only. Contact details are exposed ONLY through getContact(),
    // which applies the farmer's privacy settings and only works for published products.
    @JsonIgnoreProperties({"email", "phone", "whatsappNumber", "contactEmail", "showWhatsapp", "showEmail", "lastLoginAt",
            "active", "suspended", "suspensionReason", "legacyRole", "role", "createdAt", "updatedAt"})
    private User farmer;

    @ManyToOne
    @JoinColumn(name = "harvest_id")
    @JsonIgnoreProperties({"planting", "recordedBy", "notes"})
    private HarvestRecord harvest;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(length = 50)
    private String category;

    @Column(nullable = false, length = 20)
    private String unit = "kg";

    @Column(name = "quantity_available", nullable = false, precision = 12, scale = 2)
    private BigDecimal quantityAvailable;

    @Column(name = "price_per_unit", nullable = false, precision = 12, scale = 2)
    private BigDecimal pricePerUnit;

    @Column(length = 150)
    private String location;

    @Column(length = 1000)
    private String description;

    /** Published (visible on the marketplace) or unpublished draft. */
    @Column(nullable = false)
    private boolean active = true;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.Availability availability = Enums.Availability.AVAILABLE;

    /** Product photos (file names in the upload folder), in display order; the first is the cover image. */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "product_images", joinColumns = @JoinColumn(name = "product_id"))
    @OrderColumn(name = "position")
    @Column(name = "file_name", nullable = false, length = 100)
    private List<String> images = new ArrayList<>();

    /** Number of times buyers opened the product page. */
    @Column(name = "view_count", nullable = false)
    private long viewCount = 0;

    /** True when buyers can find it in normal marketplace searches. */
    public boolean isListed() {
        return active && availability != Enums.Availability.SOLD_OUT && quantityAvailable != null && quantityAvailable.signum() > 0;
    }

    /**
     * Contact details of the product OWNER shown to buyers: only for published products and only the
     * channels the farmer made public. The WhatsApp number is returned in international format (digits only).
     */
    @JsonProperty("contact")
    public Map<String, Object> getContact() {
        if (!active || farmer == null) return null;
        Map<String, Object> c = new LinkedHashMap<>();
        c.put("farmerName", farmer.getFullName());
        c.put("location", location != null && !location.isBlank() ? location : farmer.getLocation());
        if (farmer.isShowWhatsapp()) {
            String wa = PhoneNumbers.international(farmer.getWhatsappNumber() != null && !farmer.getWhatsappNumber().isBlank()
                    ? farmer.getWhatsappNumber() : farmer.getPhone());
            if (wa != null) c.put("whatsapp", wa);
        }
        if (farmer.isShowEmail()) {
            c.put("email", farmer.getContactEmail() != null && !farmer.getContactEmail().isBlank() ? farmer.getContactEmail() : farmer.getEmail());
        }
        return c;
    }
}
