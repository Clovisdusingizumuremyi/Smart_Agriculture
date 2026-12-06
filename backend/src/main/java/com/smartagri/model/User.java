package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "users", indexes = @Index(name = "idx_users_role", columnList = "role"))
@Getter @Setter @NoArgsConstructor
public class User extends BaseEntity {
    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(nullable = false, unique = true, length = 150)
    private String email;

    @JsonIgnore
    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(length = 30)
    private String phone;

    @Column(length = 150)
    private String location;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.Role role;

    @Column(nullable = false)
    private boolean active = true;

    /** Suspension blocks login without deactivating the account (e.g. policy violation). */
    @Column(nullable = false)
    private boolean suspended = false;

    @Column(name = "suspension_reason", length = 300)
    private String suspensionReason;

    /** Role the user had before the 3-role restructuring (FARM_MANAGER, FARM_WORKER, AGRI_OFFICER), if any. */
    @Column(name = "legacy_role", length = 20)
    private String legacyRole;

    @Column(name = "last_login_at")
    private LocalDateTime lastLoginAt;
}
