package com.smartagri.service;

import com.smartagri.dto.Requests.*;
import com.smartagri.exception.ApiException;
import com.smartagri.model.*;
import com.smartagri.model.Enums.PlantingStatus;
import com.smartagri.repository.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CropService {
    private final CropRepository crops;
    private final CropVarietyRepository varieties;
    private final PlantingRecordRepository plantings;
    private final CropGrowthRecordRepository growth;
    private final FieldRepository fields;
    private final AccessService access;
    private final AuditService audit;

    public CropService(CropRepository crops, CropVarietyRepository varieties, PlantingRecordRepository plantings,
                       CropGrowthRecordRepository growth, FieldRepository fields, AccessService access, AuditService audit) {
        this.crops = crops;
        this.varieties = varieties;
        this.plantings = plantings;
        this.growth = growth;
        this.fields = fields;
        this.access = access;
        this.audit = audit;
    }

    // ----- Crop catalogue (shared reference data) -----
    public List<Crop> crops() { return crops.findAllByOrderByName(); }

    @Transactional
    public Crop createCrop(CropRequest req) {
        if (crops.existsByNameIgnoreCase(req.name().trim())) throw ApiException.conflict("Crop already exists");
        Crop c = new Crop();
        applyCrop(c, req);
        return crops.save(c);
    }

    @Transactional
    public Crop updateCrop(Long id, CropRequest req) {
        Crop c = crops.findById(id).orElseThrow(() -> ApiException.notFound("Crop"));
        applyCrop(c, req);
        return c;
    }

    @Transactional
    public void deleteCrop(Long id) {
        try {
            crops.deleteById(id);
            crops.flush();
        } catch (DataIntegrityViolationException e) {
            throw ApiException.conflict("This crop is used by varieties or plantings and cannot be deleted.");
        }
    }

    private void applyCrop(Crop c, CropRequest req) {
        c.setName(req.name().trim());
        c.setCategory(req.category());
        c.setTypicalSeasonDays(req.typicalSeasonDays());
        c.setDescription(req.description());
    }

    public List<CropVariety> varieties(Long cropId) { return varieties.findByCropIdOrderByName(cropId); }

    @Transactional
    public CropVariety createVariety(VarietyRequest req) {
        CropVariety v = new CropVariety();
        v.setCrop(crops.findById(req.cropId()).orElseThrow(() -> ApiException.notFound("Crop")));
        v.setName(req.name().trim());
        v.setMaturityDays(req.maturityDays());
        v.setDescription(req.description());
        return varieties.save(v);
    }

    @Transactional
    public void deleteVariety(Long id) {
        try {
            varieties.deleteById(id);
            varieties.flush();
        } catch (DataIntegrityViolationException e) {
            throw ApiException.conflict("This variety is used by plantings and cannot be deleted.");
        }
    }

    // ----- Plantings -----
    public List<PlantingRecord> plantings() {
        return access.scoped(plantings::findAllByOrderByPlantingDateDesc, plantings::findByFieldFarmIdInOrderByPlantingDateDesc);
    }

    public PlantingRecord getPlanting(Long id) {
        PlantingRecord p = plantings.findById(id).orElseThrow(() -> ApiException.notFound("Planting record"));
        access.requireView(p.getField());
        return p;
    }

    @Transactional
    public PlantingRecord createPlanting(PlantingRequest req) {
        PlantingRecord p = new PlantingRecord();
        applyPlanting(p, req);
        plantings.save(p);
        audit.log("PLANTING_CREATED", "PlantingRecord", p.getId(), p.getCrop().getName() + " on " + p.getField().getName());
        return p;
    }

    @Transactional
    public PlantingRecord updatePlanting(Long id, PlantingRequest req) {
        PlantingRecord p = plantings.findById(id).orElseThrow(() -> ApiException.notFound("Planting record"));
        access.requireManage(p.getField());
        applyPlanting(p, req);
        return p;
    }

    @Transactional
    public void deletePlanting(Long id) {
        PlantingRecord p = plantings.findById(id).orElseThrow(() -> ApiException.notFound("Planting record"));
        access.requireManage(p.getField());
        try {
            growth.deleteAll(growth.findByPlantingIdOrderByRecordDateDesc(id));
            plantings.delete(p);
            plantings.flush();
        } catch (DataIntegrityViolationException e) {
            throw ApiException.conflict("This planting has harvests or other records and cannot be deleted.");
        }
        audit.log("PLANTING_DELETED", "PlantingRecord", id, null);
    }

    private void applyPlanting(PlantingRecord p, PlantingRequest req) {
        Field field = fields.findById(req.fieldId()).orElseThrow(() -> ApiException.notFound("Field"));
        access.requireManage(field);
        Crop crop = crops.findById(req.cropId()).orElseThrow(() -> ApiException.notFound("Crop"));
        CropVariety variety = null;
        if (req.varietyId() != null) {
            variety = varieties.findById(req.varietyId()).orElseThrow(() -> ApiException.notFound("Variety"));
            if (!variety.getCrop().getId().equals(crop.getId())) throw ApiException.badRequest("Variety does not belong to the selected crop");
        }
        if (req.expectedHarvestDate() != null && req.expectedHarvestDate().isBefore(req.plantingDate())) {
            throw ApiException.badRequest("Expected harvest date must be after the planting date");
        }
        p.setField(field);
        p.setCrop(crop);
        p.setVariety(variety);
        p.setSeason(req.season());
        p.setPlantingDate(req.plantingDate());
        // default expected harvest date from the variety maturity / crop season length
        if (req.expectedHarvestDate() != null) p.setExpectedHarvestDate(req.expectedHarvestDate());
        else if (variety != null && variety.getMaturityDays() != null) p.setExpectedHarvestDate(req.plantingDate().plusDays(variety.getMaturityDays()));
        else if (crop.getTypicalSeasonDays() != null) p.setExpectedHarvestDate(req.plantingDate().plusDays(crop.getTypicalSeasonDays()));
        p.setAreaHectares(req.areaHectares() == null ? field.getAreaHectares() : req.areaHectares());
        p.setSeedQuantityKg(req.seedQuantityKg());
        p.setExpectedYieldKg(req.expectedYieldKg());
        if (req.growthStage() != null) p.setGrowthStage(req.growthStage());
        if (req.condition() != null) p.setCondition(req.condition());
        if (req.status() != null) p.setStatus(req.status());
        p.setNotes(req.notes());
    }

    // ----- Growth monitoring -----
    public List<CropGrowthRecord> growth(Long plantingId) {
        getPlanting(plantingId);
        return growth.findByPlantingIdOrderByRecordDateDesc(plantingId);
    }

    /** Workers on the farm may also record growth observations. */
    @Transactional
    public CropGrowthRecord addGrowth(Long plantingId, GrowthRecordRequest req) {
        PlantingRecord p = getPlanting(plantingId);
        if (p.getStatus() != PlantingStatus.ACTIVE) throw ApiException.badRequest("Growth can only be recorded for active plantings");
        if (access.currentUser().getRole() == Enums.Role.AGRI_OFFICER) throw ApiException.forbidden();
        CropGrowthRecord g = new CropGrowthRecord();
        g.setPlanting(p);
        g.setRecordDate(req.recordDate());
        g.setStage(req.stage());
        g.setCondition(req.condition());
        g.setHeightCm(req.heightCm());
        g.setNotes(req.notes());
        g.setRecordedBy(access.currentUser());
        growth.save(g);
        // keep the planting's current stage/condition in sync with the latest observation
        p.setGrowthStage(req.stage());
        p.setCondition(req.condition());
        return g;
    }
}
