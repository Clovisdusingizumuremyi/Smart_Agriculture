package com.smartagri.controller;

import com.smartagri.dto.Requests.*;
import com.smartagri.model.*;
import com.smartagri.service.InputService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/inputs")
@PreAuthorize("hasAnyRole('ADMIN','FARMER','FARM_MANAGER','FARM_WORKER')")
public class InputController {
    private final InputService service;

    public InputController(InputService service) { this.service = service; }

    @GetMapping
    public List<AgroInput> list() { return service.list(); }

    @PostMapping
    @PreAuthorize("hasRole('FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public AgroInput create(@Valid @RequestBody AgroInputRequest req) { return service.create(req); }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER','FARM_MANAGER')")
    public AgroInput update(@PathVariable Long id, @Valid @RequestBody AgroInputRequest req) { return service.update(id, req); }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) { service.delete(id); }

    @PostMapping("/{id}/purchase")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER','FARM_MANAGER')")
    public AgroInput purchase(@PathVariable Long id, @Valid @RequestBody StockPurchaseRequest req) { return service.purchase(id, req); }

    @GetMapping("/{id}/history")
    public List<InventoryRecord> history(@PathVariable Long id) { return service.history(id); }

    @GetMapping("/applications")
    public List<InputApplication> applications() { return service.applications(); }

    @PostMapping("/applications")
    @ResponseStatus(HttpStatus.CREATED)
    public InputApplication apply(@Valid @RequestBody ApplicationRequest req) { return service.apply(req); }
}
