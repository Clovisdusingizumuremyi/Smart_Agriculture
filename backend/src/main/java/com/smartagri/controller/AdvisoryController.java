package com.smartagri.controller;

import com.smartagri.dto.Requests.AdvisoryRequest;
import com.smartagri.model.AdvisoryArticle;
import com.smartagri.service.AdvisoryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Agricultural advisory: admins publish, farmers read. */
@RestController
@RequestMapping("/api/advisory")
@PreAuthorize("hasAnyRole('ADMIN','FARMER')")
public class AdvisoryController {
    private final AdvisoryService service;

    public AdvisoryController(AdvisoryService service) { this.service = service; }

    @GetMapping
    public List<AdvisoryArticle> list() { return service.list(); }

    @GetMapping("/{id}")
    public AdvisoryArticle get(@PathVariable("id") Long id) { return service.get(id); }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public AdvisoryArticle create(@Valid @RequestBody AdvisoryRequest req) { return service.create(req); }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public AdvisoryArticle update(@PathVariable("id") Long id, @Valid @RequestBody AdvisoryRequest req) { return service.update(id, req); }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") Long id) { service.delete(id); }
}
