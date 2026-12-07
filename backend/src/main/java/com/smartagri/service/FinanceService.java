package com.smartagri.service;

import com.smartagri.dto.Requests.ExpenseRequest;
import com.smartagri.exception.ApiException;
import com.smartagri.model.*;
import com.smartagri.model.Enums.Role;
import com.smartagri.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;

/** Expenses, revenue and profit (Profit = Total Revenue - Total Expenses). */
@Service
public class FinanceService {
    private final ExpenseRepository expenses;
    private final SaleRepository sales;
    private final FarmRepository farms;
    private final com.smartagri.repository.PlantingRecordRepository plantings;
    private final AccessService access;

    public FinanceService(ExpenseRepository expenses, SaleRepository sales, FarmRepository farms, AccessService access, com.smartagri.repository.PlantingRecordRepository plantings) {
        this.plantings = plantings;
        this.expenses = expenses;
        this.sales = sales;
        this.farms = farms;
        this.access = access;
    }

    public List<Expense> expenses() {
        User me = access.currentUser();
        return me.getRole() == Role.ADMIN ? expenses.findAllByOrderByExpenseDateDesc() : expenses.findByFarmerIdOrderByExpenseDateDesc(me.getId());
    }

    @Transactional
    public Expense create(ExpenseRequest req) {
        User me = access.currentUser();
        if (me.getRole() != Role.FARMER) throw ApiException.badRequest("Only farmers record expenses");
        Expense e = new Expense();
        e.setFarmer(me);
        apply(e, req);
        return expenses.save(e);
    }

    @Transactional
    public Expense update(Long id, ExpenseRequest req) {
        Expense e = own(id);
        apply(e, req);
        return e;
    }

    @Transactional
    public void delete(Long id) { expenses.delete(own(id)); }

    private Expense own(Long id) {
        Expense e = expenses.findById(id).orElseThrow(() -> ApiException.notFound("Expense"));
        User me = access.currentUser();
        if (me.getRole() != Role.ADMIN && !Objects.equals(e.getFarmer().getId(), me.getId())) throw ApiException.forbidden();
        return e;
    }

    private void apply(Expense e, ExpenseRequest req) {
        e.setPlanting(null);
        if (req.plantingId() != null) {
            // a crop cost: belongs to that planting and to the farm where it grows
            PlantingRecord p = plantings.findById(req.plantingId()).orElseThrow(() -> ApiException.notFound("Planting"));
            Farm pf = p.getField().getFarm();
            if (!Objects.equals(pf.getOwner().getId(), e.getFarmer().getId())) throw ApiException.badRequest("This crop belongs to another farmer");
            e.setPlanting(p);
            e.setFarm(pf);
        } else if (req.farmId() != null) {
            Farm f = farms.findById(req.farmId()).orElseThrow(() -> ApiException.notFound("Farm"));
            if (!Objects.equals(f.getOwner().getId(), e.getFarmer().getId())) throw ApiException.badRequest("Farm belongs to another farmer");
            e.setFarm(f);
        } else e.setFarm(null);
        e.setCategory(req.category());
        e.setAmount(req.amount());
        e.setExpenseDate(req.expenseDate());
        e.setDescription(req.description());
        e.setSeason(req.season());
    }

    /**
     * Financial summary for a date range, optionally one farm.
     * groupBy: day | month | season (season = Rwanda's A: Sep-Jan, B: Feb-Jun, C: Jul-Aug).
     */
    public Map<String, Object> summary(LocalDate from, LocalDate to, Long farmId, String groupBy) {
        LocalDate start = from != null ? from : LocalDate.now().minusMonths(11).withDayOfMonth(1);
        LocalDate end = to != null ? to : LocalDate.now();
        List<Expense> ex = expenses().stream()
                .filter(e -> !e.getExpenseDate().isBefore(start) && !e.getExpenseDate().isAfter(end))
                .filter(e -> farmId == null || (e.getFarm() != null && farmId.equals(e.getFarm().getId())))
                .toList();
        // Sales are not tied to a single farm, so the farm filter applies to expenses only.
        User me = access.currentUser();
        List<Sale> allSales = me.getRole() == Role.ADMIN ? sales.findAllByOrderBySaleDateDesc() : sales.findByFarmerIdOrderBySaleDateDesc(me.getId());
        List<Sale> sl = allSales.stream()
                .filter(s -> !s.getSaleDate().isBefore(start) && !s.getSaleDate().isAfter(end))
                .toList();

        // Marketplace commissions are a cost for the farmer (computed from sales, not stored as expenses)
        BigDecimal commissions = sl.stream().map(s -> s.getCommissionAmount() == null ? BigDecimal.ZERO : s.getCommissionAmount())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalExpenses = ex.stream().map(Expense::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add).add(commissions);
        BigDecimal totalRevenue = sl.stream().map(Sale::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, BigDecimal> byCategory = new TreeMap<>();
        ex.forEach(e -> byCategory.merge(e.getCategory().name(), e.getAmount(), BigDecimal::add));
        if (commissions.signum() > 0) byCategory.merge("MARKETPLACE_FEE", commissions, BigDecimal::add);

        Function<LocalDate, String> key = switch (groupBy == null ? "month" : groupBy) {
            case "day" -> LocalDate::toString;
            case "season" -> d -> season(d);
            default -> d -> d.toString().substring(0, 7);
        };
        Map<String, BigDecimal[]> series = new TreeMap<>();
        for (Expense e : ex) {
            BigDecimal[] v = series.computeIfAbsent(key.apply(e.getExpenseDate()), k -> zero());
            v[0] = v[0].add(e.getAmount());
        }
        for (Sale s : sl) {
            BigDecimal[] v = series.computeIfAbsent(key.apply(s.getSaleDate()), k -> zero());
            v[1] = v[1].add(s.getTotalAmount());
            if (s.getCommissionAmount() != null) v[0] = v[0].add(s.getCommissionAmount());
        }

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("from", start);
        m.put("to", end);
        m.put("totalExpenses", totalExpenses);
        m.put("totalRevenue", totalRevenue);
        BigDecimal profit = totalRevenue.subtract(totalExpenses);
        BigDecimal marketplaceRevenue = sl.stream().filter(s -> s.getOrderId() != null).map(Sale::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        m.put("profit", profit);
        // PROFIT when revenue > expenses, LOSS when expenses > revenue
        m.put("result", profit.signum() > 0 ? "PROFIT" : profit.signum() < 0 ? "LOSS" : "BREAK_EVEN");
        m.put("marginPercent", totalRevenue.signum() == 0 ? null
                : profit.multiply(BigDecimal.valueOf(100)).divide(totalRevenue, 1, java.math.RoundingMode.HALF_UP));
        m.put("marketplaceRevenue", marketplaceRevenue);
        m.put("directRevenue", totalRevenue.subtract(marketplaceRevenue));
        m.put("recordedExpenses", totalExpenses.subtract(commissions));
        m.put("salesCount", sl.size());
        m.put("expenseCount", ex.size());
        m.put("marketplaceCommissions", commissions);
        m.put("expensesByCategory", byCategory.entrySet().stream().map(e -> Map.of("category", e.getKey(), "amount", e.getValue())).toList());
        m.put("series", series.entrySet().stream().map(e -> Map.of(
                "period", e.getKey(), "expenses", e.getValue()[0], "revenue", e.getValue()[1],
                "profit", e.getValue()[1].subtract(e.getValue()[0]))).toList());
        return m;
    }

    private static BigDecimal[] zero() { return new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO}; }

    static String season(LocalDate d) {
        int m = d.getMonthValue();
        if (m >= 9) return d.getYear() + "A";
        if (m == 1) return (d.getYear() - 1) + "A";
        if (m <= 6) return d.getYear() + "B";
        return d.getYear() + "C";
    }
}
