package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Agricultural advisory content (guides, tips) published by administrators for farmers. */
@Entity
@Table(name = "advisory_articles", indexes = @Index(name = "idx_adv_category", columnList = "category"))
@Getter @Setter @NoArgsConstructor
public class AdvisoryArticle extends BaseEntity {
    @Column(nullable = false, length = 150)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.AdvisoryCategory category;

    /** Optional crop the article is about (free text, e.g. "Maize"). */
    @Column(name = "crop_name", length = 80)
    private String cropName;

    @Column(nullable = false, length = 300)
    private String summary;

    // Long texts are stored as TEXT columns: three VARCHAR(8000) columns exceed MySQL's 65,535-byte row limit.
    @JdbcTypeCode(SqlTypes.LONG32VARCHAR)
    @Column(nullable = false, length = 8000)
    private String content;

    // ---- translations (optional; the interface falls back to the English text) ----
    @Column(name = "title_rw", length = 150) private String titleRw;
    @Column(name = "summary_rw", length = 300) private String summaryRw;
    @JdbcTypeCode(SqlTypes.LONG32VARCHAR) @Column(name = "content_rw", length = 8000) private String contentRw;
    @Column(name = "title_fr", length = 150) private String titleFr;
    @Column(name = "summary_fr", length = 300) private String summaryFr;
    @JdbcTypeCode(SqlTypes.LONG32VARCHAR) @Column(name = "content_fr", length = 8000) private String contentFr;

    @Column(nullable = false)
    private boolean published = true;

    @ManyToOne
    @JoinColumn(name = "author_id")
    @JsonIgnoreProperties({"email", "phone", "lastLoginAt", "active", "suspended", "suspensionReason", "legacyRole", "createdAt", "updatedAt", "location"})
    private User author;
}
