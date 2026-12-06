package com.smartagri.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "tasks", indexes = {
        @Index(name = "idx_task_worker", columnList = "worker_id"),
        @Index(name = "idx_task_status", columnList = "status")})
@Getter @Setter @NoArgsConstructor
public class Task extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "farm_id", nullable = false)
    @JsonIgnoreProperties({"owner", "description", "createdAt", "updatedAt"})
    private Farm farm;

    @ManyToOne
    @JoinColumn(name = "field_id")
    @JsonIgnoreProperties({"farm", "notes"})
    private Field field;

    /** Worker from the farm staff list (optional). */
    @ManyToOne
    @JoinColumn(name = "worker_id")
    @JsonIgnoreProperties({"farm"})
    private FarmWorker worker;

    /** Name and contact of the person doing the task (copied from the worker or typed in). */
    @Column(name = "assignee_name", nullable = false, length = 120)
    private String assigneeName;

    @Column(name = "assignee_phone", length = 30)
    private String assigneePhone;

    @ManyToOne(optional = false)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(length = 1000)
    private String description;

    @Column(name = "due_date")
    private LocalDate dueDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Enums.TaskPriority priority = Enums.TaskPriority.MEDIUM;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.TaskStatus status = Enums.TaskStatus.TODO;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(name = "completion_notes", length = 1000)
    private String completionNotes;
}
