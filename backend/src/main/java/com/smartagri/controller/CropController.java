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
    private final com.smartagri.service.CropFinanceService cropFinance;

    public CropController(CropService service, com.smartagri.service.CropFinanceService cropFinance) {
        this.service = service;
        this.cropFinance = cropFinance;
    }

    /** Profit or loss of one crop planting: all costs from planting to harvest, and its sales. */
    @GetMapping("/plantings/{id}/finance")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public java.util.Map<String, Object> plantingFinance(@PathVariable("id") Long id) { return cropFinance.statement(id); }

    /** Profit or loss of every crop planting. */
    @GetMapping("/finance/crops")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public java.util.List<java.util.Map<String, Object>> cropsFinance() { return cropFinance.allCrops(); }

    @GetMapping("/crops")
    public List<Crop> crops() { return service.crops(); }

    @PostMapping("/crops")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public Crop createCrop(@Valid @RequestBody CropRequest req) { return service.createCrop(req); }

    @PutMapping("/crops/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Crop updateCrop(@PathVariable("id") Long id, @Valid @RequestBody CropRequest req) { return service.updateCrop(id, req); }

    @DeleteMapping("/crops/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCrop(@PathVariable("id") Long id) { service.deleteCrop(id); }

    @GetMapping("/crops/{id}/varieties")
    public List<CropVariety> varieties(@PathVariable("id") Long id) { return service.varieties(id); }

    @PostMapping("/varieties")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public CropVariety createVariety(@Valid @RequestBody VarietyRequest req) { return service.createVariety(req); }

    @DeleteMapping("/varieties/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteVariety(@PathVariable("id") Long id) { service.deleteVariety(id); }

    @GetMapping("/plantings")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public List<PlantingRecord> plantings() { return service.plantings(); }

    @GetMapping("/plantings/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public PlantingRecord planting(@PathVariable("id") Long id) { return service.getPlanting(id); }

    @PostMapping("/plantings")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public PlantingRecord create(@Valid @RequestBody PlantingRequest req) { return service.createPlanting(req); }

    @PutMapping("/plantings/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public PlantingRecord update(@PathVariable("id") Long id, @Valid @RequestBody PlantingRequest req) { return service.updatePlanting(id, req); }

    @DeleteMapping("/plantings/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") Long id) { service.deletePlanting(id); }

    @GetMapping("/plantings/{id}/growth")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public List<CropGrowthRecord> growth(@PathVariable("id") Long id) { return service.growth(id); }

    @PostMapping("/plantings/{id}/growth")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public CropGrowthRecord addGrowth(@PathVariable("id") Long id, @Valid @RequestBody GrowthRecordRequest req) { return service.addGrowth(id, req); }
}
