package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "treatments")
@Getter @Setter @NoArgsConstructor
public class Treatment extends BaseEntity {
    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "report_id", nullable = false)
    private DiseaseReport report;

    @Column(name = "treatment_date", nullable = false)
    private LocalDate treatmentDate;

    @Column(nullable = false, length = 1000)
    private String description;

    @Column(name = "product_used", length = 120)
    private String productUsed;

    /** Estimated recovery progress, 0-100 %. */
    @Column(name = "recovery_percent")
    private Integer recoveryPercent;

    @ManyToOne
    @JoinColumn(name = "recorded_by")
    private User recordedBy;
}
