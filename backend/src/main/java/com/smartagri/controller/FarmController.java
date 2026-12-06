package com.smartagri.controller;

import com.smartagri.dto.Requests.*;
import com.smartagri.model.Farm;
import com.smartagri.model.FarmWorker;
import com.smartagri.model.Field;
import com.smartagri.service.FarmService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasAnyRole('ADMIN','FARMER')")
public class FarmController {
    private final FarmService service;

    public FarmController(FarmService service) { this.service = service; }

    @GetMapping("/farms")
    public List<Farm> farms() { return service.list(); }

    @GetMapping("/farms/{id}")
    public Farm farm(@PathVariable("id") Long id) { return service.get(id); }

    @PostMapping("/farms")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public Farm create(@Valid @RequestBody FarmRequest req) { return service.create(req); }

    @PutMapping("/farms/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public Farm update(@PathVariable("id") Long id, @Valid @RequestBody FarmRequest req) { return service.update(id, req); }

    @DeleteMapping("/farms/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") Long id) { service.delete(id); }

    @GetMapping("/fields")
    public List<Field> fields(@RequestParam(name = "farmId", required = false) Long farmId) { return service.listFields(farmId); }

    @PostMapping("/fields")
    @ResponseStatus(HttpStatus.CREATED)
    public Field createField(@Valid @RequestBody FieldRequest req) { return service.createField(req); }

    @PutMapping("/fields/{id}")
    public Field updateField(@PathVariable("id") Long id, @Valid @RequestBody FieldRequest req) { return service.updateField(id, req); }

    @DeleteMapping("/fields/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteField(@PathVariable("id") Long id) { service.deleteField(id); }

    @GetMapping("/farms/{id}/workers")
    public List<FarmWorker> workers(@PathVariable("id") Long id) { return service.workers(id); }

    @PostMapping("/farms/{id}/workers")
    @ResponseStatus(HttpStatus.CREATED)
    public FarmWorker addWorker(@PathVariable("id") Long id, @Valid @RequestBody FarmWorkerRequest req) { return service.addWorker(id, req); }

    @PutMapping("/farms/{id}/workers/{farmWorkerId}")
    public FarmWorker updateWorker(@PathVariable("id") Long id, @PathVariable("farmWorkerId") Long farmWorkerId, @Valid @RequestBody FarmWorkerRequest req) {
        return service.updateWorker(id, farmWorkerId, req);
    }

    @DeleteMapping("/farms/{id}/workers/{farmWorkerId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeWorker(@PathVariable("id") Long id, @PathVariable("farmWorkerId") Long farmWorkerId) { service.removeWorker(id, farmWorkerId); }
}
