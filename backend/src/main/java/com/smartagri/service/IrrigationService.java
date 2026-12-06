package com.smartagri.service;

import com.smartagri.dto.Requests.*;
import com.smartagri.exception.ApiException;
import com.smartagri.model.*;
import com.smartagri.model.Enums.ScheduleStatus;
import com.smartagri.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Service
public class IrrigationService {
    private final IrrigationScheduleRepository schedules;
    private final IrrigationRecordRepository records;
    private final FieldRepository fields;
    private final ExpenseRepository expenses;
    private final AccessService access;

    public IrrigationService(IrrigationScheduleRepository schedules, IrrigationRecordRepository records, FieldRepository fields,
                             ExpenseRepository expenses, AccessService access) {
        this.schedules = schedules;
        this.records = records;
        this.fields = fields;
        this.expenses = expenses;
        this.access = access;
    }

    public List<IrrigationSchedule> schedules() {
        return access.scoped(schedules::findAllByOrderByScheduledAtDesc, schedules::findByFieldFarmIdInOrderByScheduledAtDesc);
    }

    @Transactional
    public IrrigationSchedule createSchedule(IrrigationScheduleRequest req) {
        IrrigationSchedule s = new IrrigationSchedule();
        applySchedule(s, req);
        return schedules.save(s);
    }

    @Transactional
    public IrrigationSchedule updateSchedule(Long id, IrrigationScheduleRequest req) {
        IrrigationSchedule s = schedules.findById(id).orElseThrow(() -> ApiException.notFound("Schedule"));
        access.requireManage(s.getField());
        if (!s.getScheduledAt().equals(req.scheduledAt())) s.setReminderSent(false);
        applySchedule(s, req);
        return s;
    }

    @Transactional
    public void deleteSchedule(Long id) {
        IrrigationSchedule s = schedules.findById(id).orElseThrow(() -> ApiException.notFound("Schedule"));
        access.requireManage(s.getField());
        records.findAll().stream().filter(r -> r.getSchedule() != null && r.getSchedule().getId().equals(id))
                .forEach(r -> r.setSchedule(null));
        schedules.delete(s);
    }

    private void applySchedule(IrrigationSchedule s, IrrigationScheduleRequest req) {
        Field f = fields.findById(req.fieldId()).orElseThrow(() -> ApiException.notFound("Field"));
        access.requireManage(f);
        s.setField(f);
        s.setScheduledAt(req.scheduledAt());
        s.setDurationMinutes(req.durationMinutes());
        s.setPlannedWaterLiters(req.plannedWaterLiters());
        if (req.status() != null) s.setStatus(req.status());
        s.setNotes(req.notes());
    }

    public List<IrrigationRecord> records() {
        return access.scoped(records::findAllByOrderByIrrigatedAtDesc, records::findByFieldFarmIdInOrderByIrrigatedAtDesc);
    }

    /** Records an irrigation; completes the linked schedule and books the cost as an irrigation expense. */
    @Transactional
    public IrrigationRecord createRecord(IrrigationRecordRequest req) {
        Field f = fields.findById(req.fieldId()).orElseThrow(() -> ApiException.notFound("Field"));
        access.requireView(f);
        if (access.currentUser().getRole() == Enums.Role.AGRI_OFFICER) throw ApiException.forbidden();
        IrrigationRecord r = new IrrigationRecord();
        r.setField(f);
        if (req.scheduleId() != null) {
            IrrigationSchedule s = schedules.findById(req.scheduleId()).orElseThrow(() -> ApiException.notFound("Schedule"));
            if (!s.getField().getId().equals(f.getId())) throw ApiException.badRequest("Schedule belongs to a different field");
            s.setStatus(ScheduleStatus.DONE);
            r.setSchedule(s);
        }
        r.setIrrigatedAt(req.irrigatedAt());
        r.setDurationMinutes(req.durationMinutes());
        r.setWaterUsedLiters(req.waterUsedLiters());
        r.setMethod(req.method() != null ? req.method() : f.getIrrigationMethod());
        r.setCost(req.cost());
        r.setNotes(req.notes());
        r.setRecordedBy(access.currentUser());
        records.save(r);
        if (req.cost() != null && req.cost().compareTo(BigDecimal.ZERO) > 0) {
            Expense e = new Expense();
            e.setFarmer(f.getFarm().getOwner());
            e.setFarm(f.getFarm());
            e.setCategory(Enums.ExpenseCategory.IRRIGATION);
            e.setAmount(req.cost());
            e.setExpenseDate(req.irrigatedAt().toLocalDate());
            e.setDescription("Irrigation of " + f.getName());
            expenses.save(e);
        }
        return r;
    }

    @Transactional
    public void deleteRecord(Long id) {
        IrrigationRecord r = records.findById(id).orElseThrow(() -> ApiException.notFound("Irrigation record"));
        access.requireManage(r.getField());
        records.delete(r);
    }

    /** Water usage per field and per month for the irrigation report. */
    public Map<String, Object> summary() {
        List<IrrigationRecord> list = records();
        Map<String, BigDecimal> byField = new TreeMap<>();
        Map<String, BigDecimal> byMonth = new TreeMap<>();
        BigDecimal total = BigDecimal.ZERO;
        for (IrrigationRecord r : list) {
            String fieldName = r.getField().getFarm().getName() + " / " + r.getField().getName();
            byField.merge(fieldName, r.getWaterUsedLiters(), BigDecimal::add);
            byMonth.merge(r.getIrrigatedAt().toLocalDate().withDayOfMonth(1).toString().substring(0, 7), r.getWaterUsedLiters(), BigDecimal::add);
            total = total.add(r.getWaterUsedLiters());
        }
        long pending = schedules().stream().filter(s -> s.getStatus() == ScheduleStatus.PENDING).count();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("totalWaterLiters", total);
        m.put("irrigationCount", list.size());
        m.put("pendingSchedules", pending);
        m.put("byField", byField.entrySet().stream().map(e -> Map.of("name", e.getKey(), "liters", e.getValue())).toList());
        m.put("byMonth", byMonth.entrySet().stream().map(e -> Map.of("month", e.getKey(), "liters", e.getValue())).toList());
        return m;
    }
}
