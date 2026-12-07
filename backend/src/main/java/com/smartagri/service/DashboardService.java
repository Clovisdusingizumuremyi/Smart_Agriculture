package com.smartagri.service;

import com.smartagri.model.*;
import com.smartagri.model.Enums.*;
import com.smartagri.repository.*;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/** Aggregated statistics for the three role dashboards (admin, farmer, buyer) and the reports pages. */
@Service
public class DashboardService {
    private final AccessService access;
    private final UserRepository users;
    private final FarmRepository farmRepo;
    private final FarmService farmService;
    private final CropService cropService;
    private final IrrigationService irrigationService;
    private final SensorService sensorService;
    private final InputService inputService;
    private final DiseaseService diseaseService;
    private final HarvestService harvestService;
    private final MarketService marketService;
    private final FinanceService financeService;
    private final TaskService taskService;
    private final CropRepository crops;
    private final ProductRepository products;
    private final MarketOrderRepository orders;
    private final PaymentRepository payments;
    private final SubscriptionRepository subscriptions;
    private final SubscriptionService subscriptionService;
    private final AuditLogRepository auditLogs;
    private final CartService cartService;

    public DashboardService(AccessService access, UserRepository users, FarmRepository farmRepo, FarmService farmService,
                            CropService cropService, IrrigationService irrigationService, SensorService sensorService,
                            InputService inputService, DiseaseService diseaseService, HarvestService harvestService,
                            MarketService marketService, FinanceService financeService, TaskService taskService,
                            CropRepository crops, ProductRepository products, MarketOrderRepository orders,
                            PaymentRepository payments, SubscriptionRepository subscriptions,
                            SubscriptionService subscriptionService, AuditLogRepository auditLogs, CartService cartService) {
        this.cartService = cartService;
        this.access = access;
        this.users = users;
        this.farmRepo = farmRepo;
        this.farmService = farmService;
        this.cropService = cropService;
        this.irrigationService = irrigationService;
        this.sensorService = sensorService;
        this.inputService = inputService;
        this.diseaseService = diseaseService;
        this.harvestService = harvestService;
        this.marketService = marketService;
        this.financeService = financeService;
        this.taskService = taskService;
        this.crops = crops;
        this.products = products;
        this.orders = orders;
        this.payments = payments;
        this.subscriptions = subscriptions;
        this.subscriptionService = subscriptionService;
        this.auditLogs = auditLogs;
    }

    public Map<String, Object> summary() {
        User me = access.currentUser();
        return switch (me.getRole()) {
            case ADMIN -> admin();
            case FARMER -> farmer(me);
            case BUYER -> buyer();
        };
    }

    // ------------------------------------------------------------------ ADMIN
    private Map<String, Object> admin() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("role", Role.ADMIN);
        m.put("totalUsers", users.count());
        m.put("totalFarmers", users.countByRole(Role.FARMER));
        m.put("totalBuyers", users.countByRole(Role.BUYER));
        m.put("totalAdmins", users.countByRole(Role.ADMIN));
        m.put("totalFarms", farmRepo.count());
        m.put("cultivatedHectares", farmRepo.totalHectares());
        m.put("activeListings", products.countByActiveTrue());
        m.put("totalProducts", products.count());
        List<MarketOrder> allOrders = orders.findAllByOrderByCreatedAtDesc();
        m.put("totalOrders", allOrders.size());
        m.put("ordersByStatus", countBy(allOrders, o -> o.getStatus().name()));
        m.put("premiumFarmers", subscriptions.countActivePremium(LocalDate.now()));
        m.putAll(revenue());
        m.put("recentActivities", auditLogs.findTop10ByOrderByCreatedAtDesc());
        m.put("failedLogins24h", auditLogs.countByActionAndCreatedAtAfter("LOGIN_FAILED", LocalDateTime.now().minusHours(24)));
        m.put("openDiseaseReports", diseaseService.list().stream().filter(d -> d.getStatus() != ReportStatus.RESOLVED).count());
        List<PlantingRecord> plantings = cropService.plantings();
        m.put("activePlantings", plantings.stream().filter(p -> p.getStatus() == PlantingStatus.ACTIVE).count());
        // platform-wide agricultural activity (used by the admin reports page)
        m.put("plantingsByCrop", countBy(plantings, p -> p.getCrop().getName()));
        m.put("diseasesByStatus", countBy(diseaseService.list(), r -> r.getStatus().name()));
        m.put("irrigation", irrigationService.summary());
        return m;
    }

    /** Platform revenue = subscription payments + marketplace commissions on completed orders. */
    public Map<String, Object> revenue() {
        List<Payment> ok = payments.findAllByOrderByCreatedAtDesc().stream().filter(p -> p.getStatus() == PaymentStatus.SUCCESSFUL).toList();
        BigDecimal subscriptionRevenue = ok.stream().filter(p -> p.getType() == PaymentType.SUBSCRIPTION)
                .map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        List<MarketOrder> completed = orders.findAllByOrderByCreatedAtDesc().stream().filter(o -> o.getStatus() == OrderStatus.COMPLETED).toList();
        BigDecimal commission = completed.stream().map(MarketOrder::getCommissionAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal gmv = completed.stream().map(MarketOrder::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, BigDecimal[]> monthly = new TreeMap<>();
        ok.stream().filter(p -> p.getType() == PaymentType.SUBSCRIPTION).forEach(p -> {
            BigDecimal[] v = monthly.computeIfAbsent(p.getCreatedAt().toLocalDate().toString().substring(0, 7), k -> zero());
            v[0] = v[0].add(p.getAmount());
        });
        completed.forEach(o -> {
            String k = o.getUpdatedAt().toLocalDate().toString().substring(0, 7);
            BigDecimal[] v = monthly.computeIfAbsent(k, x -> zero());
            v[1] = v[1].add(o.getCommissionAmount());
        });

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("subscriptionRevenue", subscriptionRevenue);
        m.put("commissionRevenue", commission);
        m.put("platformRevenue", subscriptionRevenue.add(commission));
        m.put("marketplaceGmv", gmv);
        m.put("simulatedPayments", ok.stream().filter(Payment::isSimulated).count());
        m.put("revenueByMonth", monthly.entrySet().stream().map(e -> Map.of(
                "month", e.getKey(), "subscriptions", e.getValue()[0], "commissions", e.getValue()[1])).toList());
        return m;
    }

    // ------------------------------------------------------------------ FARMER
    private Map<String, Object> farmer(User me) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("role", Role.FARMER);
        m.put("plan", subscriptionService.planOf(me));

        List<Farm> farms = farmService.list();
        List<Field> fields = farmService.listFields(null);
        List<PlantingRecord> plantings = cropService.plantings();
        List<HarvestRecord> harvests = harvestService.list();
        List<DiseaseReport> diseases = diseaseService.list();

        m.put("totalFarms", farms.size());
        m.put("totalFields", fields.size());
        m.put("cultivatedHectares", farms.stream().map(Farm::getSizeHectares).reduce(BigDecimal.ZERO, BigDecimal::add));
        m.put("registeredCrops", crops.count());
        m.put("activePlantings", plantings.stream().filter(p -> p.getStatus() == PlantingStatus.ACTIVE).count());
        m.put("plantingsByStage", countBy(plantings.stream().filter(p -> p.getStatus() == PlantingStatus.ACTIVE).toList(), p -> p.getGrowthStage().name()));
        m.put("plantingsByCrop", countBy(plantings, p -> p.getCrop().getName()));
        m.put("totalHarvestKg", harvests.stream().map(HarvestRecord::getQuantityKg).reduce(BigDecimal.ZERO, BigDecimal::add));
        m.put("harvestByCrop", harvests.stream().collect(Collectors.groupingBy(h -> h.getPlanting().getCrop().getName(), TreeMap::new,
                        Collectors.reducing(BigDecimal.ZERO, HarvestRecord::getQuantityKg, BigDecimal::add)))
                .entrySet().stream().map(e -> Map.of("crop", e.getKey(), "kg", e.getValue())).toList());
        m.put("openDiseaseReports", diseases.stream().filter(d -> d.getStatus() != ReportStatus.RESOLVED).count());
        m.put("diseasesByStatus", countBy(diseases, d -> d.getStatus().name()));
        m.put("recentDiseaseReports", diseases.stream().limit(5).toList());
        m.put("irrigation", irrigationService.summary());
        m.put("sensors", sensorService.list().stream().map(s -> {
            Map<String, Object> x = new LinkedHashMap<>();
            x.put("id", s.getId());
            x.put("name", s.getName());
            x.put("field", s.getField().getFarm().getName() + " / " + s.getField().getName());
            x.put("moisture", s.getLastMoisture());
            x.put("threshold", s.getField().getMoistureThreshold());
            x.put("lastReadingAt", s.getLastReadingAt());
            return x;
        }).toList());
        m.put("upcomingHarvests", plantings.stream()
                .filter(p -> p.getStatus() == PlantingStatus.ACTIVE && p.getExpectedHarvestDate() != null
                        && !p.getExpectedHarvestDate().isAfter(LocalDate.now().plusDays(30)))
                .sorted(Comparator.comparing(PlantingRecord::getExpectedHarvestDate)).limit(6).toList());
        List<AgroInput> inputs = inputService.list();
        m.put("lowStockInputs", inputs.stream().filter(AgroInput::isLowStock).toList());
        m.put("inputStock", inputs.stream().map(i -> Map.of("name", i.getName(), "type", i.getType().name(),
                "stock", i.getStockQuantity(), "reorderLevel", i.getReorderLevel(), "unit", i.getUnit())).toList());
        List<MarketOrder> myOrders = marketService.orders();
        m.put("pendingOrders", myOrders.stream().filter(o -> o.getStatus() == OrderStatus.PENDING).count());
        List<Map<String, Object>> interest = cartService.interest();
        m.put("productsInCarts", interest.size());
        m.put("buyersWithCarts", interest.stream().mapToInt(r -> (int) r.get("buyerCount")).sum());
        m.put("cartPotentialValue", interest.stream().map(r -> (BigDecimal) r.get("potentialValue")).reduce(BigDecimal.ZERO, BigDecimal::add));
        m.put("finance", financeService.summary(null, null, null, "month"));
        return m;
    }

    // ------------------------------------------------------------------ BUYER
    private Map<String, Object> buyer() {
        Map<String, Object> m = new LinkedHashMap<>();
        List<MarketOrder> myOrders = marketService.orders();
        List<Product> market = marketService.marketplace();
        m.put("role", Role.BUYER);
        m.put("availableProducts", market.size());
        m.put("myOrders", myOrders.size());
        m.put("activeOrders", myOrders.stream().filter(o -> o.getStatus() == OrderStatus.PENDING || o.getStatus() == OrderStatus.ACCEPTED).count());
        m.put("awaitingPayment", myOrders.stream().filter(o -> o.getStatus() == OrderStatus.ACCEPTED
                && o.getPaymentStatus() == OrderPaymentStatus.UNPAID && o.getPaymentMethod() != PaymentMethod.CASH_ON_DELIVERY).count());
        m.put("ordersByStatus", countBy(myOrders, o -> o.getStatus().name()));
        m.put("totalSpent", myOrders.stream().filter(o -> o.getStatus() == OrderStatus.COMPLETED)
                .map(MarketOrder::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add));
        m.put("recentOrders", myOrders.stream().limit(5).toList());
        m.put("recentProducts", market.stream().limit(8).toList());
        m.put("categories", market.stream().map(Product::getCategory).filter(Objects::nonNull).distinct().sorted().toList());
        return m;
    }

    private static BigDecimal[] zero() { return new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO}; }

    private static <T> Map<String, Long> countBy(List<T> list, java.util.function.Function<T, String> key) {
        return list.stream().collect(Collectors.groupingBy(key, TreeMap::new, Collectors.counting()));
    }
}
