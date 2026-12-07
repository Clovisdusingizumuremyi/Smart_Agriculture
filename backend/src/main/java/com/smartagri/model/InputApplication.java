package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Application of a fertilizer or pesticide on a field (optionally a specific planting). */
@Entity
@Table(name = "input_applications", indexes = @Index(name = "idx_app_field", columnList = "field_id"))
@Getter @Setter @NoArgsConstructor
public class InputApplication extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "input_id", nullable = false)
    @JsonIgnoreProperties({"owner", "description"})
    private AgroInput input;

    @ManyToOne(optional = false)
    @JoinColumn(name = "field_id", nullable = false)
    private Field field;

    @ManyToOne
    @JoinColumn(name = "planting_id")
    @JsonIgnoreProperties({"field", "notes"})
    private PlantingRecord planting;

    @Column(name = "application_date", nullable = false)
    private LocalDate applicationDate;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal quantity;

    @Column(length = 60)
    private String method;

    @Column(length = 500)
    private String notes;

    @ManyToOne
    @JoinColumn(name = "applied_by")
    private User appliedBy;
}
