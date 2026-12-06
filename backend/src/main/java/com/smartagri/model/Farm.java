package com.smartagri.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "farms", indexes = {
        @Index(name = "idx_farms_owner", columnList = "owner_id")})
@Getter @Setter @NoArgsConstructor
public class Farm extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    /** Optional on-site manager (a person without a platform account). */
    @Column(name = "manager_name", length = 120)
    private String managerName;

    @Column(name = "manager_phone", length = 30)
    private String managerPhone;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, length = 150)
    private String location;

    @Column(length = 80)
    private String district;

    private Double latitude;
    private Double longitude;

    @Column(name = "size_hectares", nullable = false, precision = 10, scale = 2)
    private BigDecimal sizeHectares;

    @Column(length = 1000)
    private String description;
}
