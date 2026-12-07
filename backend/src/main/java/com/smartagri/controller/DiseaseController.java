package com.smartagri.controller;

import com.smartagri.dto.Requests.*;
import com.smartagri.exception.ApiException;
import com.smartagri.model.*;
import com.smartagri.service.AiService;
import com.smartagri.service.DiseaseService;
import com.smartagri.service.FileStorageService;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasAnyRole('ADMIN','FARMER')")
public class DiseaseController {
    private final DiseaseService diseases;
    private final AiService ai;
    private final FileStorageService files;

    public DiseaseController(DiseaseService diseases, AiService ai, FileStorageService files) {
        this.diseases = diseases;
        this.ai = ai;
        this.files = files;
    }

    @GetMapping("/diseases")
    public List<DiseaseReport> list() { return diseases.list(); }

    @GetMapping("/diseases/{id}")
    public DiseaseReport get(@PathVariable("id") Long id) { return diseases.get(id); }

    @PostMapping("/diseases")
    @ResponseStatus(HttpStatus.CREATED)
    public DiseaseReport create(@Valid @RequestBody DiseaseReportRequest req) { return diseases.create(req); }

    @PutMapping("/diseases/{id}")
    public DiseaseReport update(@PathVariable("id") Long id, @Valid @RequestBody DiseaseReportRequest req) { return diseases.update(id, req); }

    @DeleteMapping("/diseases/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") Long id) { diseases.delete(id); }

    @PostMapping(value = "/diseases/{id}/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public DiseaseReport upload(@PathVariable("id") Long id, @RequestParam("file") MultipartFile file) { return diseases.uploadImage(id, file); }

    @PutMapping("/diseases/{id}/review")
    @PreAuthorize("hasRole('ADMIN')")
    public DiseaseReport review(@PathVariable("id") Long id, @Valid @RequestBody ReviewRequest req) { return diseases.review(id, req); }

    @PatchMapping("/diseases/{id}/status")
    public DiseaseReport status(@PathVariable("id") Long id, @Valid @RequestBody StatusRequest req) { return diseases.setStatus(id, req.status()); }

    @GetMapping("/diseases/{id}/treatments")
    public List<Treatment> treatments(@PathVariable("id") Long id) { return diseases.treatments(id); }

    @PostMapping("/diseases/{id}/treatments")
    @ResponseStatus(HttpStatus.CREATED)
    public Treatment addTreatment(@PathVariable("id") Long id, @Valid @RequestBody TreatmentRequest req) { return diseases.addTreatment(id, req); }

    // ----- AI disease detection -----
    @PostMapping(value = "/ai/predict", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public DiseasePrediction predict(@RequestParam("file") MultipartFile file, @RequestParam(name = "reportId", required = false) Long reportId) {
        return ai.predict(file, reportId);
    }

    @GetMapping("/ai/predictions")
    public List<DiseasePrediction> predictions() { return ai.history(); }

    @GetMapping("/ai/status")
    public Map<String, Object> aiStatus() { return Map.of("available", ai.isServiceUp(), "disclaimer", AiService.DISCLAIMER); }

    /** Protected image download - the caller must be allowed to see the report or prediction using it. */
    @GetMapping("/files/{name:[a-f0-9-]+\\.(?:jpg|png|webp)}")
    public ResponseEntity<Resource> file(@PathVariable("name") String name) {
        try {
            diseases.requireImageAccess(name);
        } catch (ApiException notInReports) {
            ai.requireImageAccess(name);
        }
        Resource r = files.load(name);
        MediaType type = name.endsWith(".png") ? MediaType.IMAGE_PNG
                : name.endsWith(".webp") ? MediaType.parseMediaType("image/webp") : MediaType.IMAGE_JPEG;
        return ResponseEntity.ok().contentType(type).header(HttpHeaders.CACHE_CONTROL, "private, max-age=3600").body(r);
    }
}
