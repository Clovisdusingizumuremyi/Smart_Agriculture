package com.smartagri.service;

import com.smartagri.dto.Requests.HarvestRequest;
import com.smartagri.exception.ApiException;
import com.smartagri.model.*;
import com.smartagri.model.Enums.*;
import com.smartagri.repository.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
public class HarvestService {
    private final HarvestRecordRepository harvests;
    private final PlantingRecordRepository plantings;
    private final AccessService access;
    private final AuditService audit;

    public HarvestService(HarvestRecordRepository harvests, PlantingRecordRepository plantings, AccessService access, AuditService audit) {
        this.harvests = harvests;
        this.plantings = plantings;
        this.access = access;
        this.audit = audit;
    }

    public List<HarvestRecord> list() {
        return access.scoped(harvests::findAllByOrderByHarvestDateDesc, harvests::findByPlantingFieldFarmIdInOrderByHarvestDateDesc);
    }

    @Transactional
    public HarvestRecord create(HarvestRequest req) {
        HarvestRecord h = new HarvestRecord();
        apply(h, req);
        h.setRecordedBy(access.currentUser());
        harvests.save(h);
        audit.log("HARVEST_RECORDED", "HarvestRecord", h.getId(), h.getQuantityKg() + " kg");
        return h;
    }

    @Transactional
    public HarvestRecord update(Long id, HarvestRequest req) {
        HarvestRecord h = harvests.findById(id).orElseThrow(() -> ApiException.notFound("Harvest"));
        access.requireManage(h.getPlanting().getField());
        apply(h, req);
        return h;
    }

    @Transactional
    public void delete(Long id) {
        HarvestRecord h = harvests.findById(id).orElseThrow(() -> ApiException.notFound("Harvest"));
        access.requireManage(h.getPlanting().getField());
        try {
            harvests.delete(h);
            harvests.flush();
        } catch (DataIntegrityViolationException e) {
            throw ApiException.conflict("This harvest is linked to a marketplace product and cannot be deleted.");
        }
    }

    private void apply(HarvestRecord h, HarvestRequest req) {
        PlantingRecord p = plantings.findById(req.plantingId()).orElseThrow(() -> ApiException.notFound("Planting"));
        access.requireManage(p.getField());
        if (req.harvestDate().isBefore(p.getPlantingDate())) throw ApiException.badRequest("Harvest date cannot be before the planting date");
        h.setPlanting(p);
        h.setHarvestDate(req.harvestDate());
        h.setQuantityKg(req.quantityKg());
        h.setQualityGrade(req.qualityGrade());
        h.setNotes(req.notes());
        if (Boolean.TRUE.equals(req.markPlantingHarvested())) {
            p.setStatus(PlantingStatus.HARVESTED);
            p.setGrowthStage(GrowthStage.HARVESTED);
        }
    }

    /** Expected vs actual production per planting, and production per crop. */
    public Map<String, Object> report() {
        List<HarvestRecord> list = list();
        Map<Long, BigDecimal> actualByPlanting = new LinkedHashMap<>();
        Map<String, BigDecimal> byCrop = new TreeMap<>();
        Map<String, BigDecimal> bySeason = new TreeMap<>();
        for (HarvestRecord h : list) {
            actualByPlanting.merge(h.getPlanting().getId(), h.getQuantityKg(), BigDecimal::add);
            byCrop.merge(h.getPlanting().getCrop().getName(), h.getQuantityKg(), BigDecimal::add);
            String season = h.getPlanting().getSeason() != null ? h.getPlanting().getSeason() : String.valueOf(h.getHarvestDate().getYear());
            bySeason.merge(season, h.getQuantityKg(), BigDecimal::add);
        }
        List<Map<String, Object>> comparison = new ArrayList<>();
        for (var e : actualByPlanting.entrySet()) {
            PlantingRecord p = plantings.findById(e.getKey()).orElseThrow();
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("plantingId", p.getId());
            row.put("label", p.getCrop().getName() + " - " + p.getField().getName() + (p.getSeason() != null ? " (" + p.getSeason() + ")" : ""));
            row.put("expectedKg", p.getExpectedYieldKg());
            row.put("actualKg", e.getValue());
            if (p.getExpectedYieldKg() != null && p.getExpectedYieldKg().signum() > 0) {
                row.put("achievementPercent", e.getValue().multiply(BigDecimal.valueOf(100)).divide(p.getExpectedYieldKg(), 1, RoundingMode.HALF_UP));
            }
            if (p.getAreaHectares() != null && p.getAreaHectares().signum() > 0) {
                row.put("yieldPerHectare", e.getValue().divide(p.getAreaHectares(), 1, RoundingMode.HALF_UP));
            }
            comparison.add(row);
        }
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("totalHarvestKg", list.stream().map(HarvestRecord::getQuantityKg).reduce(BigDecimal.ZERO, BigDecimal::add));
        m.put("harvestCount", list.size());
        m.put("byCrop", byCrop.entrySet().stream().map(e -> Map.of("crop", e.getKey(), "kg", e.getValue())).toList());
        m.put("bySeason", bySeason.entrySet().stream().map(e -> Map.of("season", e.getKey(), "kg", e.getValue())).toList());
        m.put("expectedVsActual", comparison);
        return m;
    }
}
