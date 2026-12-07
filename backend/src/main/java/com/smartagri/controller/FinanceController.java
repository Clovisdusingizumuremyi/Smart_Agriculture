package com.smartagri.controller;

import com.smartagri.dto.Requests.*;
import com.smartagri.model.*;
import com.smartagri.service.*;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** Finance, tasks, notifications and dashboard endpoints. */
@RestController
@RequestMapping("/api")
public class FinanceController {
    private final FinanceService finance;
    private final TaskService tasks;
    private final NotificationService notifications;
    private final DashboardService dashboard;

    public FinanceController(FinanceService finance, TaskService tasks, NotificationService notifications, DashboardService dashboard) {
        this.finance = finance;
        this.tasks = tasks;
        this.notifications = notifications;
        this.dashboard = dashboard;
    }

    // ----- Expenses & finance -----
    @GetMapping("/expenses")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public List<Expense> expenses() { return finance.expenses(); }

    @PostMapping("/expenses")
    @PreAuthorize("hasRole('FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public Expense create(@Valid @RequestBody ExpenseRequest req) { return finance.create(req); }

    @PutMapping("/expenses/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public Expense update(@PathVariable("id") Long id, @Valid @RequestBody ExpenseRequest req) { return finance.update(id, req); }

    @DeleteMapping("/expenses/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") Long id) { finance.delete(id); }

    @GetMapping("/finance/summary")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public Map<String, Object> summary(@RequestParam(name = "from", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                       @RequestParam(name = "to", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                       @RequestParam(name = "farmId", required = false) Long farmId,
                                       @RequestParam(name = "groupBy", defaultValue = "month") String groupBy) {
        return finance.summary(from, to, farmId, groupBy);
    }

    // ----- Tasks -----
    @GetMapping("/tasks")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public List<Task> tasks() { return tasks.list(); }

    @PostMapping("/tasks")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public Task createTask(@Valid @RequestBody TaskRequest req) { return tasks.create(req); }

    @PutMapping("/tasks/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public Task updateTask(@PathVariable("id") Long id, @Valid @RequestBody TaskRequest req) { return tasks.update(id, req); }

    @PatchMapping("/tasks/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public Task taskStatus(@PathVariable("id") Long id, @Valid @RequestBody TaskStatusRequest req) { return tasks.updateStatus(id, req); }

    @DeleteMapping("/tasks/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTask(@PathVariable("id") Long id) { tasks.delete(id); }

    // ----- Notifications -----
    @GetMapping("/notifications")
    public List<Notification> notifications() { return notifications.mine(); }

    @GetMapping("/notifications/unread-count")
    public Map<String, Long> unread() { return Map.of("count", notifications.unreadCount()); }

    @PatchMapping("/notifications/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void read(@PathVariable("id") Long id) { notifications.markRead(id); }

    @PatchMapping("/notifications/read-all")
    public Map<String, Integer> readAll() { return Map.of("updated", notifications.markAllRead()); }

    @DeleteMapping("/notifications/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteNotification(@PathVariable("id") Long id) { notifications.delete(id); }

    // ----- Dashboard & health -----
    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() { return dashboard.summary(); }

    @GetMapping("/health")
    public Map<String, String> health() { return Map.of("status", "UP"); }
}
