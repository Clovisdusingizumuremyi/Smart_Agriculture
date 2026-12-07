package com.smartagri.service;

import com.smartagri.exception.ApiException;
import com.smartagri.model.*;
import com.smartagri.model.Enums.PlantingStatus;
import com.smartagri.repository.*;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Profit or loss of ONE crop planting, from planting to harvest and sale.
 *
 * Costs of the crop:
 *  - expenses the farmer linked to the planting (seeds, labour, transport, equipment, other...)
 *  - fertilizers / pesticides applied to the planting  (quantity x unit cost of the input)   [automatic]
 *  - irrigation of the field during the growing period (cost entered on irrigation records)  [automatic]
 * Revenue of the crop:
 *  - sales linked to the planting, or sales of products made from its harvest                 [automatic]
 * Result = revenue - costs  (PROFIT / LOSS), plus cost per kg harvested and break-even price.
 *
 * Note: this is an allocation view per crop. The farm-wide Finance summary counts input PURCHASES
 * (cash spent); here inputs are counted when they are USED on the crop.
 */
@Service
public class CropFinanceService {
    private final PlantingRecordRepository plantings;
    private final ExpenseRepository expenses;
    private final InputApplicationRepository applications;
    private final IrrigationRecordRepository irrigation;
    private final HarvestRecordRepository harvests;
    private final SaleRepository sales;
    private final AccessService access;
    private final CropService crops;

    public CropFinanceService(PlantingRecordRepository plantings, ExpenseRepository expenses, InputApplicationRepository applications,
                              IrrigationRecordRepository irrigation, HarvestRecordRepository harvests, SaleRepository sales,
                              AccessService access, CropService crops) {
        this.plantings = plantings;
        this.expenses = expenses;
        this.applications = applications;
        this.irrigation = irrigation;
        this.harvests = harvests;
        this.sales = sales;
        this.access = access;
        this.crops = crops;
    }

    /** Full statement for one planting: every cost and every sale, with totals and the result. */
    public Map<String, Object> statement(Long plantingId) {
        PlantingRecord p = plantings.findById(plantingId).orElseThrow(() -> ApiException.notFound("Planting"));
        access.requireView(p.getField());
        return build(p, true);
    }

    /** Profit or loss of every crop planting the user can see (newest first). */
    public List<Map<String, Object>> allCrops() {
        return crops.plantings().stream().map(p -> build(p, false)).toList();
    }

    private Map<String, Object> build(PlantingRecord p, boolean details) {
        List<Map<String, Object>> costs = new ArrayList<>();

        for (Expense e : expenses.findByPlantingIdOrderByExpenseDateAsc(p.getId())) {
            costs.add(item(e.getExpenseDate(), "EXPENSE", e.getCategory().name(), e.getDescription(), e.getAmount(), e.getId()));
        }
        for (InputApplication a : applications.findByPlantingIdOrderByApplicationDateAsc(p.getId())) {
            BigDecimal unitCost = a.getInput().getUnitCost();
            if (unitCost == null) continue;
            String what = a.getQuantity().stripTrailingZeros().toPlainString() + " " + a.getInput().getUnit() + " " + a.getInput().getName();
            costs.add(item(a.getApplicationDate(), "INPUT", a.getInput().getType().name(), what, a.getQuantity().multiply(unitCost), null));
        }
        List<HarvestRecord> hs = harvests.findByPlantingIdOrderByHarvestDateAsc(p.getId());
        LocalDate end = p.getStatus() != PlantingStatus.ACTIVE && !hs.isEmpty() ? hs.get(hs.size() - 1).getHarvestDate() : LocalDate.now();
        for (IrrigationRecord r : irrigation.findByFieldIdAndIrrigatedAtBetweenOrderByIrrigatedAtAsc(
                p.getField().getId(), p.getPlantingDate().atStartOfDay(), end.atTime(23, 59))) {
            if (r.getCost() == null || r.getCost().signum() == 0) continue;
            costs.add(item(r.getIrrigatedAt().toLocalDate(), "IRRIGATION", "IRRIGATION",
                    r.getWaterUsedLiters().stripTrailingZeros().toPlainString() + " L, " + r.getDurationMinutes() + " min", r.getCost(), null));
        }
        costs.sort(Comparator.comparing(m -> (LocalDate) m.get("date")));

        List<Sale> sl = sales.findForPlanting(p.getId());
        BigDecimal totalCost = sum(costs.stream().map(c -> (BigDecimal) c.get("amount")).toList());
        BigDecimal commission = sum(sl.stream().map(s -> s.getCommissionAmount() == null ? BigDecimal.ZERO : s.getCommissionAmount()).toList());
        BigDecimal revenue = sum(sl.stream().map(Sale::getTotalAmount).toList());
        BigDecimal allCosts = totalCost.add(commission);
        BigDecimal profit = revenue.subtract(allCosts);
        BigDecimal harvestedKg = sum(hs.stream().map(HarvestRecord::getQuantityKg).toList());

        Map<String, BigDecimal> byCategory = new TreeMap<>();
        costs.forEach(c -> byCategory.merge((String) c.get("category"), (BigDecimal) c.get("amount"), BigDecimal::add));
        if (commission.signum() > 0) byCategory.merge("MARKETPLACE_FEE", commission, BigDecimal::add);

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("plantingId", p.getId());
        m.put("crop", p.getCrop().getName());
        m.put("variety", p.getVariety() != null ? p.getVariety().getName() : null);
        m.put("field", p.getField().getName());
        m.put("farm", p.getField().getFarm().getName());
        m.put("season", p.getSeason());
        m.put("status", p.getStatus());
        m.put("plantingDate", p.getPlantingDate());
        m.put("expectedHarvestDate", p.getExpectedHarvestDate());
        m.put("areaHectares", p.getAreaHectares());
        m.put("expectedYieldKg", p.getExpectedYieldKg());
        m.put("harvestedKg", harvestedKg);
        m.put("soldQuantity", sum(sl.stream().map(Sale::getQuantity).toList()));
        m.put("totalCost", allCosts);
        m.put("productionCost", totalCost);
        m.put("marketplaceCommission", commission);
        m.put("revenue", revenue);
        m.put("profit", profit);
        m.put("result", profit.signum() > 0 ? "PROFIT" : profit.signum() < 0 ? "LOSS" : "BREAK_EVEN");
        m.put("costPerKg", harvestedKg.signum() > 0 ? allCosts.divide(harvestedKg, 2, RoundingMode.HALF_UP) : null);
        m.put("costPerHectare", p.getAreaHectares() != null && p.getAreaHectares().signum() > 0
                ? allCosts.divide(p.getAreaHectares(), 0, RoundingMode.HALF_UP) : null);
        m.put("costsByCategory", byCategory.entrySet().stream().map(e -> Map.of("category", e.getKey(), "amount", e.getValue())).toList());
        if (details) {
            m.put("costs", costs);
            m.put("sales", sl.stream().map(s -> {
                Map<String, Object> x = new LinkedHashMap<>();
                x.put("id", s.getId());
                x.put("date", s.getSaleDate());
                x.put("buyerName", s.getBuyerName());
                x.put("productName", s.getProductName());
                x.put("quantity", s.getQuantity());
                x.put("unitPrice", s.getUnitPrice());
                x.put("totalAmount", s.getTotalAmount());
                x.put("commission", s.getCommissionAmount());
                x.put("marketplace", s.getOrderId() != null);
                return x;
            }).toList());
            m.put("harvests", hs.stream().map(h -> Map.of("date", h.getHarvestDate(), "quantityKg", h.getQuantityKg(), "grade", h.getQualityGrade())).toList());
        }
        return m;
    }

    private static Map<String, Object> item(LocalDate date, String source, String category, String description, BigDecimal amount, Long expenseId) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("date", date);
        m.put("source", source);         // EXPENSE (recorded by the farmer) | INPUT | IRRIGATION (automatic)
        m.put("category", category);
        m.put("description", description);
        m.put("amount", amount.setScale(2, RoundingMode.HALF_UP));
        m.put("expenseId", expenseId);
        return m;
    }

    private static BigDecimal sum(List<BigDecimal> values) {
        return values.stream().filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    @SuppressWarnings("unused")
    private static LocalDateTime start(LocalDate d) { return d.atStartOfDay(); }
}
