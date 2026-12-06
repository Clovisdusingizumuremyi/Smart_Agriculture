package com.smartagri.service;

import com.smartagri.dto.Requests.*;
import com.smartagri.exception.ApiException;
import com.smartagri.model.*;
import com.smartagri.model.Enums.*;
import com.smartagri.repository.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Fertilizer & pesticide stock, purchases (which create expenses) and field applications (which reduce stock). */
@Service
public class InputService {
    private final AgroInputRepository inputs;
    private final InventoryRecordRepository inventory;
    private final InputApplicationRepository applications;
    private final FieldRepository fields;
    private final FarmRepository farms;
    private final PlantingRecordRepository plantings;
    private final ExpenseRepository expenses;
    private final AccessService access;
    private final NotificationService notifications;

    public InputService(AgroInputRepository inputs, InventoryRecordRepository inventory, InputApplicationRepository applications,
                        FieldRepository fields, FarmRepository farms, PlantingRecordRepository plantings, ExpenseRepository expenses,
                        AccessService access, NotificationService notifications) {
        this.inputs = inputs;
        this.inventory = inventory;
        this.applications = applications;
        this.fields = fields;
        this.farms = farms;
        this.plantings = plantings;
        this.expenses = expenses;
        this.access = access;
        this.notifications = notifications;
    }

    public List<AgroInput> list() {
        List<Long> owners = access.visibleOwnerIds(access.currentUser());
        if (owners == null) return inputs.findAllByOrderByName();
        return owners.isEmpty() ? List.of() : inputs.findByOwnerIdInOrderByName(owners);
    }

    public AgroInput get(Long id) {
        AgroInput i = inputs.findById(id).orElseThrow(() -> ApiException.notFound("Input"));
        List<Long> owners = access.visibleOwnerIds(access.currentUser());
        if (owners != null && !owners.contains(i.getOwner().getId())) throw ApiException.forbidden();
        return i;
    }

    @Transactional
    public AgroInput create(AgroInputRequest req) {
        User me = access.currentUser();
        if (me.getRole() != Role.FARMER) throw ApiException.badRequest("Only farmers keep an input store");
        AgroInput i = new AgroInput();
        i.setOwner(me);
        apply(i, req);
        i.setStockQuantity(req.stockQuantity() == null ? BigDecimal.ZERO : req.stockQuantity());
        inputs.save(i);
        if (i.getStockQuantity().signum() > 0) ledger(i, InventoryTxnType.ADJUSTMENT, i.getStockQuantity(), i.getUnitCost(), LocalDate.now(), "Opening stock");
        return i;
    }

    @Transactional
    public AgroInput update(Long id, AgroInputRequest req) {
        AgroInput i = get(id);
        access.requireOwnerData(i.getOwner());
        apply(i, req);
        if (req.stockQuantity() != null && req.stockQuantity().compareTo(i.getStockQuantity()) != 0) {
            ledger(i, InventoryTxnType.ADJUSTMENT, req.stockQuantity().subtract(i.getStockQuantity()), null, LocalDate.now(), "Manual stock adjustment");
            i.setStockQuantity(req.stockQuantity());
        }
        return i;
    }

    @Transactional
    public void delete(Long id) {
        AgroInput i = get(id);
        access.requireOwnerData(i.getOwner());
        try {
            inventory.deleteAll(inventory.findByInputIdOrderByTxnDateDescIdDesc(id));
            inputs.delete(i);
            inputs.flush();
        } catch (DataIntegrityViolationException e) {
            throw ApiException.conflict("This input has application records and cannot be deleted.");
        }
    }

    private void apply(AgroInput i, AgroInputRequest req) {
        i.setType(req.type());
        i.setName(req.name().trim());
        i.setBrand(req.brand());
        i.setUnit(req.unit());
        i.setReorderLevel(req.reorderLevel());
        i.setUnitCost(req.unitCost());
        i.setDescription(req.description());
    }

    @Transactional
    public AgroInput purchase(Long id, StockPurchaseRequest req) {
        AgroInput i = get(id);
        access.requireOwnerData(i.getOwner());
        i.setStockQuantity(i.getStockQuantity().add(req.quantity()));
        i.setUnitCost(req.unitCost());
        ledger(i, InventoryTxnType.PURCHASE, req.quantity(), req.unitCost(), req.date(), req.notes());
        if (!Boolean.FALSE.equals(req.recordExpense())) {
            Expense e = new Expense();
            e.setFarmer(i.getOwner());
            if (req.farmId() != null) {
                Farm farm = farms.findById(req.farmId()).orElseThrow(() -> ApiException.notFound("Farm"));
                if (!farm.getOwner().getId().equals(i.getOwner().getId())) throw ApiException.badRequest("Farm belongs to another farmer");
                e.setFarm(farm);
            }
            e.setCategory(i.getType() == InputType.FERTILIZER ? ExpenseCategory.FERTILIZER : ExpenseCategory.PESTICIDE);
            e.setAmount(req.quantity().multiply(req.unitCost()));
            e.setExpenseDate(req.date());
            e.setDescription("Purchase of " + req.quantity().stripTrailingZeros().toPlainString() + " " + i.getUnit() + " " + i.getName());
            expenses.save(e);
        }
        return i;
    }

    public List<InventoryRecord> history(Long id) {
        get(id);
        return inventory.findByInputIdOrderByTxnDateDescIdDesc(id);
    }

    public List<InputApplication> applications() {
        return access.scoped(applications::findAllByOrderByApplicationDateDesc, applications::findByFieldFarmIdInOrderByApplicationDateDesc);
    }

    @Transactional
    public InputApplication apply(ApplicationRequest req) {
        if (access.currentUser().getRole() == Role.AGRI_OFFICER) throw ApiException.forbidden();
        AgroInput input = get(req.inputId());
        Field field = fields.findById(req.fieldId()).orElseThrow(() -> ApiException.notFound("Field"));
        access.requireView(field);
        if (!field.getFarm().getOwner().getId().equals(input.getOwner().getId())) {
            throw ApiException.badRequest("This input belongs to a different farmer's store");
        }
        if (input.getStockQuantity().compareTo(req.quantity()) < 0) {
            throw ApiException.badRequest("Insufficient stock: only " + input.getStockQuantity().stripTrailingZeros().toPlainString() + " " + input.getUnit() + " available");
        }
        InputApplication a = new InputApplication();
        a.setInput(input);
        a.setField(field);
        if (req.plantingId() != null) {
            PlantingRecord p = plantings.findById(req.plantingId()).orElseThrow(() -> ApiException.notFound("Planting"));
            if (!p.getField().getId().equals(field.getId())) throw ApiException.badRequest("Planting is on a different field");
            a.setPlanting(p);
        }
        a.setApplicationDate(req.applicationDate());
        a.setQuantity(req.quantity());
        a.setMethod(req.method());
        a.setNotes(req.notes());
        a.setAppliedBy(access.currentUser());
        applications.save(a);

        boolean wasLow = input.isLowStock();
        input.setStockQuantity(input.getStockQuantity().subtract(req.quantity()));
        ledger(input, InventoryTxnType.USAGE, req.quantity().negate(), null, req.applicationDate(), "Applied on " + field.getName());
        if (!wasLow && input.isLowStock()) {
            notifications.notify(input.getOwner(), NotificationType.STOCK, "Low stock: " + input.getName(),
                    input.getName() + " is down to " + input.getStockQuantity().stripTrailingZeros().toPlainString() + " " + input.getUnit()
                            + " (reorder level " + input.getReorderLevel().stripTrailingZeros().toPlainString() + ").", "/inputs");
        }
        return a;
    }

    private void ledger(AgroInput i, InventoryTxnType type, BigDecimal qty, BigDecimal unitCost, LocalDate date, String notes) {
        InventoryRecord r = new InventoryRecord();
        r.setInput(i);
        r.setTxnType(type);
        r.setQuantity(qty);
        r.setUnitCost(unitCost);
        r.setTxnDate(date);
        r.setNotes(notes);
        r.setRecordedBy(access.currentUser());
        inventory.save(r);
    }
}
