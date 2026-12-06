package com.smartagri.controller;

import com.smartagri.dto.Requests.*;
import com.smartagri.model.*;
import com.smartagri.service.CropService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class CropController {
    private final CropService service;

    public CropController(CropService service) { this.service = service; }

    @GetMapping("/crops")
    public List<Crop> crops() { return service.crops(); }

    @PostMapping("/crops")
    @PreAuthorize("hasAnyRole('ADMIN','AGRI_OFFICER','FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public Crop createCrop(@Valid @RequestBody CropRequest req) { return service.createCrop(req); }

    @PutMapping("/crops/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','AGRI_OFFICER')")
    public Crop updateCrop(@PathVariable Long id, @Valid @RequestBody CropRequest req) { return service.updateCrop(id, req); }

    @DeleteMapping("/crops/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','AGRI_OFFICER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCrop(@PathVariable Long id) { service.deleteCrop(id); }

    @GetMapping("/crops/{id}/varieties")
    public List<CropVariety> varieties(@PathVariable Long id) { return service.varieties(id); }

    @PostMapping("/varieties")
    @PreAuthorize("hasAnyRole('ADMIN','AGRI_OFFICER','FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public CropVariety createVariety(@Valid @RequestBody VarietyRequest req) { return service.createVariety(req); }

    @DeleteMapping("/varieties/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','AGRI_OFFICER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteVariety(@PathVariable Long id) { service.deleteVariety(id); }

    @GetMapping("/plantings")
    @PreAuthorize("!hasRole('BUYER')")
    public List<PlantingRecord> plantings() { return service.plantings(); }

    @GetMapping("/plantings/{id}")
    @PreAuthorize("!hasRole('BUYER')")
    public PlantingRecord planting(@PathVariable Long id) { return service.getPlanting(id); }

    @PostMapping("/plantings")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER','FARM_MANAGER')")
    @ResponseStatus(HttpStatus.CREATED)
    public PlantingRecord create(@Valid @RequestBody PlantingRequest req) { return service.createPlanting(req); }

    @PutMapping("/plantings/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER','FARM_MANAGER')")
    public PlantingRecord update(@PathVariable Long id, @Valid @RequestBody PlantingRequest req) { return service.updatePlanting(id, req); }

    @DeleteMapping("/plantings/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER','FARM_MANAGER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) { service.deletePlanting(id); }

    @GetMapping("/plantings/{id}/growth")
    @PreAuthorize("!hasRole('BUYER')")
    public List<CropGrowthRecord> growth(@PathVariable Long id) { return service.growth(id); }

    @PostMapping("/plantings/{id}/growth")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER','FARM_MANAGER','FARM_WORKER')")
    @ResponseStatus(HttpStatus.CREATED)
    public CropGrowthRecord addGrowth(@PathVariable Long id, @Valid @RequestBody GrowthRecordRequest req) { return service.addGrowth(id, req); }
}
