package com.smartagri.service;

import com.smartagri.dto.Requests.*;
import com.smartagri.exception.ApiException;
import com.smartagri.model.*;
import com.smartagri.model.Enums.*;
import com.smartagri.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

@Service
public class DiseaseService {
    private final DiseaseReportRepository reports;
    private final TreatmentRepository treatments;
    private final FieldRepository fields;
    private final PlantingRecordRepository plantings;
    private final AccessService access;
    private final NotificationService notifications;
    private final FileStorageService files;
    private final AuditService audit;

    public DiseaseService(DiseaseReportRepository reports, TreatmentRepository treatments, FieldRepository fields,
                          PlantingRecordRepository plantings, AccessService access, NotificationService notifications,
                          FileStorageService files, AuditService audit) {
        this.reports = reports;
        this.treatments = treatments;
        this.fields = fields;
        this.plantings = plantings;
        this.access = access;
        this.notifications = notifications;
        this.files = files;
        this.audit = audit;
    }

    public List<DiseaseReport> list() {
        return access.scoped(reports::findAllByOrderByCreatedAtDesc, reports::findByFieldFarmIdInOrderByCreatedAtDesc);
    }

    public DiseaseReport get(Long id) {
        DiseaseReport r = reports.findById(id).orElseThrow(() -> ApiException.notFound("Report"));
        access.requireView(r.getField());
        return r;
    }

    @Transactional
    public DiseaseReport create(DiseaseReportRequest req) {
        Field f = fields.findById(req.fieldId()).orElseThrow(() -> ApiException.notFound("Field"));
        access.requireView(f);
        if (access.currentUser().getRole() == Role.AGRI_OFFICER) throw ApiException.forbidden();
        DiseaseReport r = new DiseaseReport();
        r.setField(f);
        r.setReportedBy(access.currentUser());
        apply(r, req);
        reports.save(r);
        String msg = String.format("%s reported (%s severity) on %s / %s: %s", r.getType(), r.getSeverity(),
                f.getFarm().getName(), f.getName(), r.getTitle());
        notifications.notifyRole(Role.AGRI_OFFICER, NotificationType.DISEASE, "New " + r.getType().name().toLowerCase() + " report", msg, "/diseases");
        if (!Objects.equals(f.getFarm().getOwner().getId(), access.currentUser().getId())) {
            notifications.notify(f.getFarm().getOwner(), NotificationType.DISEASE, "New field problem reported", msg, "/diseases");
        }
        audit.log("DISEASE_REPORTED", "DiseaseReport", r.getId(), r.getTitle());
        return r;
    }

    @Transactional
    public DiseaseReport update(Long id, DiseaseReportRequest req) {
        DiseaseReport r = get(id);
        requireEditable(r);
        Field f = fields.findById(req.fieldId()).orElseThrow(() -> ApiException.notFound("Field"));
        access.requireView(f);
        r.setField(f);
        apply(r, req);
        return r;
    }

    private void apply(DiseaseReport r, DiseaseReportRequest req) {
        if (req.plantingId() != null) {
            PlantingRecord p = plantings.findById(req.plantingId()).orElseThrow(() -> ApiException.notFound("Planting"));
            if (!p.getField().getId().equals(r.getField().getId())) throw ApiException.badRequest("Planting is on a different field");
            r.setPlanting(p);
        } else r.setPlanting(null);
        r.setType(req.type());
        r.setTitle(req.title().trim());
        r.setSymptoms(req.symptoms());
        r.setSeverity(req.severity());
        r.setAffectedAreaPercent(req.affectedAreaPercent());
        r.setObservedDate(req.observedDate());
    }

    @Transactional
    public void delete(Long id) {
        DiseaseReport r = get(id);
        requireEditable(r);
        treatments.deleteAll(treatments.findByReportIdOrderByTreatmentDateDesc(id));
        reports.delete(r);
    }

    @Transactional
    public DiseaseReport uploadImage(Long id, MultipartFile file) {
        DiseaseReport r = get(id);
        requireEditable(r);
        r.setImagePath(files.storeImage(file));
        return r;
    }

    /** Agricultural officer reviews a report and gives guidance. */
    @Transactional
    public DiseaseReport review(Long id, ReviewRequest req) {
        DiseaseReport r = reports.findById(id).orElseThrow(() -> ApiException.notFound("Report"));
        r.setOfficerGuidance(req.guidance());
        r.setStatus(req.status());
        r.setReviewedBy(access.currentUser());
        r.setReviewedAt(LocalDateTime.now());
        notifications.notify(r.getReportedBy(), NotificationType.DISEASE, "Guidance received: " + r.getTitle(),
                "An agricultural officer reviewed your report and provided guidance.", "/diseases");
        if (!Objects.equals(r.getReportedBy().getId(), r.getField().getFarm().getOwner().getId())) {
            notifications.notify(r.getField().getFarm().getOwner(), NotificationType.DISEASE, "Guidance received: " + r.getTitle(),
                    "An agricultural officer reviewed a report on your farm.", "/diseases");
        }
        audit.log("DISEASE_REVIEWED", "DiseaseReport", id, req.status().name());
        return r;
    }

    @Transactional
    public DiseaseReport setStatus(Long id, ReportStatus status) {
        DiseaseReport r = get(id);
        requireEditable(r);
        r.setStatus(status);
        return r;
    }

    public List<Treatment> treatments(Long id) {
        get(id);
        return treatments.findByReportIdOrderByTreatmentDateDesc(id);
    }

    @Transactional
    public Treatment addTreatment(Long id, TreatmentRequest req) {
        DiseaseReport r = get(id);
        requireEditable(r);
        Treatment t = new Treatment();
        t.setReport(r);
        t.setTreatmentDate(req.treatmentDate());
        t.setDescription(req.description());
        t.setProductUsed(req.productUsed());
        t.setRecoveryPercent(req.recoveryPercent());
        t.setRecordedBy(access.currentUser());
        treatments.save(t);
        if (r.getStatus() == ReportStatus.OPEN || r.getStatus() == ReportStatus.UNDER_REVIEW) r.setStatus(ReportStatus.TREATING);
        if (req.recoveryPercent() != null && req.recoveryPercent() >= 100) r.setStatus(ReportStatus.RESOLVED);
        return t;
    }

    /** Reporter, farm owner/manager or admin may edit; officers use review(). */
    private void requireEditable(DiseaseReport r) {
        User me = access.currentUser();
        if (Objects.equals(r.getReportedBy().getId(), me.getId())) return;
        access.requireManage(r.getField());
    }

    /** Ensures the current user may see a stored image before it is served. */
    public void requireImageAccess(String fileName) {
        list().stream().filter(r -> fileName.equals(r.getImagePath())).findFirst()
                .orElseThrow(ApiException::forbidden);
    }
}
