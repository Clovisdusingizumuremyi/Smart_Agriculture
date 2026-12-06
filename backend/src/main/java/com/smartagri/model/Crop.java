package com.smartagri.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "crops")
@Getter @Setter @NoArgsConstructor
public class Crop extends BaseEntity {
    @Column(nullable = false, unique = true, length = 80)
    private String name;

    @Column(length = 50)
    private String category;

    @Column(name = "typical_season_days")
    private Integer typicalSeasonDays;

    @Column(length = 1000)
    private String description;
}
