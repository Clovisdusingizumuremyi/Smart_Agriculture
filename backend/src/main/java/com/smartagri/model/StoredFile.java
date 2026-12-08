package com.smartagri.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * An uploaded image kept in the database (product photos, disease report photos, AI scans).
 * Storing images in the database keeps them when the app runs on hosting with a temporary
 * disk (e.g. Render free plan), where files written to disk are lost on every restart.
 */
@Entity
@Table(name = "stored_files")
@Getter @Setter @NoArgsConstructor
public class StoredFile {
    @Id
    @Column(length = 100)
    private String name;

    @Column(name = "content_type", nullable = false, length = 50)
    private String contentType;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Lob
    @Column(nullable = false, length = 20_000_000) // LONGBLOB on MySQL
    private byte[] data;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
