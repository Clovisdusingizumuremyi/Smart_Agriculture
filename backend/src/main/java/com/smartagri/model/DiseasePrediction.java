package com.smartagri.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "disease_predictions", indexes = @Index(name = "idx_pred_user", columnList = "user_id"))
@Getter @Setter @NoArgsConstructor
public class DiseasePrediction extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "report_id")
    private Long reportId;

    @Column(name = "image_path", nullable = false, length = 255)
    private String imagePath;

    @Column(name = "predicted_class", nullable = false, length = 120)
    private String predictedClass;

    private Double confidence;

    @Column(length = 2000)
    private String guidance;

    @Column(name = "model_name", length = 120)
    private String modelName;

    /** True when the AI service ran in simulated (demo) mode, not a trained model. */
    @Column(nullable = false)
    private boolean simulated;
}
