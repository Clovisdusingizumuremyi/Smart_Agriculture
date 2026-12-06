package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "disease_reports", indexes = {
        @Index(name = "idx_disease_status", columnList = "status"),
        @Index(name = "idx_disease_field", columnList = "field_id")})
@Getter @Setter @NoArgsConstructor
public class DiseaseReport extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "field_id", nullable = false)
    private Field field;

    @ManyToOne
    @JoinColumn(name = "planting_id")
    @JsonIgnoreProperties({"field", "notes"})
    private PlantingRecord planting;

    @ManyToOne(optional = false)
    @JoinColumn(name = "reported_by", nullable = false)
    private User reportedBy;

    @Enumerated(EnumType.STRING)
    @Column(name = "report_type", nullable = false, length = 10)
    private Enums.ReportType type;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(nullable = false, length = 2000)
    private String symptoms;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Enums.Severity severity;

    @Column(name = "affected_area_percent")
    private Double affectedAreaPercent;

    @Column(name = "observed_date", nullable = false)
    private LocalDate observedDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.ReportStatus status = Enums.ReportStatus.OPEN;

    /** Stored file name inside the protected upload directory. */
    @Column(name = "image_path", length = 255)
    private String imagePath;

    @Column(name = "officer_guidance", length = 2000)
    private String officerGuidance;

    @ManyToOne
    @JoinColumn(name = "reviewed_by")
    private User reviewedBy;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;
}
