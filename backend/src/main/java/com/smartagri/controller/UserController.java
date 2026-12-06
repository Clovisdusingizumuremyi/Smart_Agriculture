package com.smartagri.controller;

import com.smartagri.dto.Requests.UserAdminRequest;
import com.smartagri.model.AuditLog;
import com.smartagri.model.Enums.Role;
import com.smartagri.model.User;
import com.smartagri.service.AuditService;
import com.smartagri.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class UserController {
    private final UserService users;
    private final AuditService audit;

    public UserController(UserService users, AuditService audit) {
        this.users = users;
        this.audit = audit;
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public List<User> all() { return users.all(); }

    /** Directory for selection lists (owners, managers, workers). */
    @GetMapping("/users/directory")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER','FARM_MANAGER')")
    public List<User> byRole(@RequestParam Role role) {
        if (role != Role.FARM_MANAGER && role != Role.FARM_WORKER && role != Role.FARMER) return List.of();
        return users.byRole(role);
    }

    @PostMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public User create(@Valid @RequestBody UserAdminRequest req) { return users.create(req); }

    @PutMapping("/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public User update(@PathVariable Long id, @Valid @RequestBody UserAdminRequest req) { return users.update(id, req); }

    @PatchMapping("/users/{id}/active")
    @PreAuthorize("hasRole('ADMIN')")
    public User setActive(@PathVariable Long id, @RequestParam boolean value) { return users.setActive(id, value); }

    @DeleteMapping("/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) { users.delete(id); }

    @GetMapping("/audit-logs")
    @PreAuthorize("hasRole('ADMIN')")
    public List<AuditLog> auditLogs() { return audit.recent(); }
}
