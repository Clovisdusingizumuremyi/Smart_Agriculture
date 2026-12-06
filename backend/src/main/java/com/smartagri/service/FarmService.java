package com.smartagri.service;

import com.smartagri.dto.Requests.*;
import com.smartagri.exception.ApiException;
import com.smartagri.model.*;
import com.smartagri.model.Enums.Role;
import com.smartagri.repository.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class FarmService {
    private final FarmRepository farms;
    private final FieldRepository fields;
    private final FarmWorkerRepository farmWorkers;
    private final UserRepository users;
    private final AccessService access;
    private final AuditService audit;
    private final SubscriptionService plans;

    public FarmService(FarmRepository farms, FieldRepository fields, FarmWorkerRepository farmWorkers, UserRepository users,
                       AccessService access, AuditService audit, SubscriptionService plans) {
        this.farms = farms;
        this.fields = fields;
        this.farmWorkers = farmWorkers;
        this.users = users;
        this.access = access;
        this.audit = audit;
        this.plans = plans;
    }

    // ---------------- Farms ----------------
    public List<Farm> list() {
        return access.scoped(() -> farms.findAll(org.springframework.data.domain.Sort.by("name")), farms::findByIdInOrderByName);
    }

    public Farm get(Long id) {
        Farm f = farms.findById(id).orElseThrow(() -> ApiException.notFound("Farm"));
        access.requireView(f);
        return f;
    }

    @Transactional
    public Farm create(FarmRequest req) {
        User me = access.currentUser();
        Farm f = new Farm();
        if (me.getRole() == Role.ADMIN) {
            if (req.ownerId() == null) throw ApiException.badRequest("Select the farmer who owns this farm");
            f.setOwner(requireUser(req.ownerId(), Role.FARMER, "Owner"));
        } else if (me.getRole() == Role.FARMER) {
            plans.checkFarmLimit(me);
            f.setOwner(me);
        } else {
            throw ApiException.forbidden();
        }
        apply(f, req);
        farms.save(f);
        audit.log("FARM_CREATED", "Farm", f.getId(), f.getName());
        return f;
    }

    @Transactional
    public Farm update(Long id, FarmRequest req) {
        Farm f = farms.findById(id).orElseThrow(() -> ApiException.notFound("Farm"));
        access.requireOwner(f);
        apply(f, req);
        audit.log("FARM_UPDATED", "Farm", f.getId(), f.getName());
        return f;
    }

    @Transactional
    public void delete(Long id) {
        Farm f = farms.findById(id).orElseThrow(() -> ApiException.notFound("Farm"));
        access.requireOwner(f);
        try {
            farms.delete(f);
            farms.flush();
        } catch (DataIntegrityViolationException e) {
            throw ApiException.conflict("This farm still has fields or records. Delete them first.");
        }
        audit.log("FARM_DELETED", "Farm", id, f.getName());
    }

    private void apply(Farm f, FarmRequest req) {
        f.setName(req.name().trim());
        f.setLocation(req.location().trim());
        f.setDistrict(req.district());
        f.setLatitude(req.latitude());
        f.setLongitude(req.longitude());
        f.setSizeHectares(req.sizeHectares());
        f.setDescription(req.description());
        f.setManagerName(req.managerName());
        f.setManagerPhone(req.managerPhone());
    }

    private User requireUser(Long id, Role role, String label) {
        User u = users.findById(id).orElseThrow(() -> ApiException.notFound(label));
        if (u.getRole() != role) throw ApiException.badRequest(label + " must have role " + role);
        return u;
    }

    // ---------------- Fields ----------------
    public List<Field> listFields(Long farmId) {
        if (farmId != null) {
            get(farmId);
            return fields.findByFarmIdOrderByName(farmId);
        }
        return access.scoped(() -> fields.findAll(org.springframework.data.domain.Sort.by("name")), fields::findByFarmIdInOrderByName);
    }

    public Field getField(Long id) {
        Field f = fields.findById(id).orElseThrow(() -> ApiException.notFound("Field"));
        access.requireView(f);
        return f;
    }

    @Transactional
    public Field createField(FieldRequest req) {
        Farm farm = farms.findById(req.farmId()).orElseThrow(() -> ApiException.notFound("Farm"));
        access.requireManage(farm);
        Field f = new Field();
        f.setFarm(farm);
        applyField(f, req);
        checkArea(farm, f, null);
        fields.save(f);
        audit.log("FIELD_CREATED", "Field", f.getId(), farm.getName() + " / " + f.getName());
        return f;
    }

    @Transactional
    public Field updateField(Long id, FieldRequest req) {
        Field f = fields.findById(id).orElseThrow(() -> ApiException.notFound("Field"));
        access.requireManage(f);
        applyField(f, req);
        checkArea(f.getFarm(), f, f.getId());
        return f;
    }

    @Transactional
    public void deleteField(Long id) {
        Field f = fields.findById(id).orElseThrow(() -> ApiException.notFound("Field"));
        access.requireManage(f);
        try {
            fields.delete(f);
            fields.flush();
        } catch (DataIntegrityViolationException e) {
            throw ApiException.conflict("This field has plantings, sensors or other records and cannot be deleted.");
        }
        audit.log("FIELD_DELETED", "Field", id, f.getName());
    }

    private void applyField(Field f, FieldRequest req) {
        f.setName(req.name().trim());
        f.setAreaHectares(req.areaHectares());
        f.setSoilType(req.soilType());
        f.setIrrigationMethod(req.irrigationMethod());
        f.setMoistureThreshold(req.moistureThreshold() == null ? 30.0 : req.moistureThreshold());
        f.setNotes(req.notes());
    }

    /** Business rule: the fields of a farm cannot exceed the farm's total size. */
    private void checkArea(Farm farm, Field field, Long excludeId) {
        var total = fields.findByFarmIdOrderByName(farm.getId()).stream()
                .filter(x -> excludeId == null || !x.getId().equals(excludeId))
                .map(Field::getAreaHectares).reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add)
                .add(field.getAreaHectares());
        if (total.compareTo(farm.getSizeHectares()) > 0) {
            throw ApiException.badRequest("Total field area (" + total + " ha) would exceed the farm size (" + farm.getSizeHectares() + " ha)");
        }
    }

    // ---------------- Workers (farm staff without platform accounts) ----------------
    public List<FarmWorker> workers(Long farmId) {
        get(farmId);
        return farmWorkers.findByFarmIdOrderByFullName(farmId);
    }

    @Transactional
    public FarmWorker addWorker(Long farmId, FarmWorkerRequest req) {
        Farm farm = farms.findById(farmId).orElseThrow(() -> ApiException.notFound("Farm"));
        access.requireManage(farm);
        FarmWorker fw = new FarmWorker();
        fw.setFarm(farm);
        applyWorker(fw, req);
        return farmWorkers.save(fw);
    }

    @Transactional
    public FarmWorker updateWorker(Long farmId, Long workerId, FarmWorkerRequest req) {
        FarmWorker fw = worker(farmId, workerId);
        applyWorker(fw, req);
        return fw;
    }

    @Transactional
    public void removeWorker(Long farmId, Long workerId) {
        FarmWorker fw = worker(farmId, workerId);
        try {
            farmWorkers.delete(fw);
            farmWorkers.flush();
        } catch (DataIntegrityViolationException e) {
            throw ApiException.conflict("This worker has tasks. Mark the worker inactive instead.");
        }
    }

    private FarmWorker worker(Long farmId, Long workerId) {
        FarmWorker fw = farmWorkers.findById(workerId).orElseThrow(() -> ApiException.notFound("Farm worker"));
        if (!fw.getFarm().getId().equals(farmId)) throw ApiException.badRequest("Worker does not belong to this farm");
        access.requireManage(fw.getFarm());
        return fw;
    }

    private void applyWorker(FarmWorker fw, FarmWorkerRequest req) {
        fw.setFullName(req.fullName().trim());
        fw.setPhone(req.phone());
        fw.setPosition(req.position());
        fw.setDailyWage(req.dailyWage());
        fw.setStartDate(req.startDate() == null ? java.time.LocalDate.now() : req.startDate());
        fw.setActive(req.active() == null || req.active());
    }
}
