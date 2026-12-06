package com.smartagri.service;

import com.smartagri.model.*;
import com.smartagri.model.Enums.*;
import com.smartagri.repository.*;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

/** Aggregated statistics for the role-specific dashboards and the reports page. */
@Service
public class DashboardService {
    private final AccessService access;
    private final UserRepository users;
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

    public DashboardService(AccessService access, UserRepository users, FarmService farmService, CropService cropService,
                            IrrigationService irrigationService, SensorService sensorService, InputService inputService,
                            DiseaseService diseaseService, HarvestService harvestService, MarketService marketService,
                            FinanceService financeService, TaskService taskService, CropRepository crops) {
        this.access = access;
        this.users = users;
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
    }

    public Map<String, Object> summary() {
        User me = access.currentUser();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("role", me.getRole());

        if (me.getRole() == Role.BUYER) {
            List<PurchaseOrder> orders = marketService.orders();
            m.put("availableProducts", marketService.marketplace().size());
            m.put("myOrders", orders.size());
            m.put("ordersByStatus", countBy(orders, o -> o.getStatus().name()));
            m.put("totalSpent", orders.stream().filter(o -> o.getStatus() == OrderStatus.COMPLETED)
                    .map(PurchaseOrder::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add));
            m.put("recentProducts", marketService.marketplace().stream().limit(6).toList());
            return m;
        }

        if (me.getRole() == Role.ADMIN) {
            Map<String, Long> byRole = new LinkedHashMap<>();
            for (Role r : Role.values()) byRole.put(r.name(), users.countByRole(r));
            m.put("usersByRole", byRole);
            m.put("totalUsers", users.count());
            m.put("totalFarmers", byRole.get(Role.FARMER.name()));
        }

        List<Farm> farms = farmService.list();
        List<Field> fields = farmService.listFields(null);
        List<PlantingRecord> plantings = cropService.plantings();
        List<HarvestRecord> harvests = harvestService.list();
        List<DiseaseReport> diseases = diseaseService.list();
        List<Task> tasks = taskService.list();
        List<Sensor> sensors = sensorService.list();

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
        m.put("sensors", sensors.stream().map(s -> {
            Map<String, Object> x = new LinkedHashMap<>();
            x.put("id", s.getId());
            x.put("name", s.getName());
            x.put("field", s.getField().getFarm().getName() + " / " + s.getField().getName());
            x.put("moisture", s.getLastMoisture());
            x.put("threshold", s.getField().getMoistureThreshold());
            x.put("lastReadingAt", s.getLastReadingAt());
            return x;
        }).toList());
        m.put("openTasks", tasks.stream().filter(t -> t.getStatus() == TaskStatus.TODO || t.getStatus() == TaskStatus.IN_PROGRESS).count());
        m.put("tasksByStatus", countBy(tasks, t -> t.getStatus().name()));
        m.put("myTasks", tasks.stream().filter(t -> t.getAssignedTo().getId().equals(me.getId())
                && t.getStatus() != TaskStatus.DONE && t.getStatus() != TaskStatus.CANCELLED).limit(8).toList());
        m.put("upcomingHarvests", plantings.stream()
                .filter(p -> p.getStatus() == PlantingStatus.ACTIVE && p.getExpectedHarvestDate() != null
                        && !p.getExpectedHarvestDate().isAfter(LocalDate.now().plusDays(30)))
                .sorted(Comparator.comparing(PlantingRecord::getExpectedHarvestDate)).limit(6).toList());

        if (me.getRole() == Role.ADMIN || me.getRole() == Role.FARMER || me.getRole() == Role.FARM_MANAGER) {
            List<AgroInput> inputs = inputService.list();
            m.put("lowStockInputs", inputs.stream().filter(AgroInput::isLowStock).toList());
            m.put("inputStock", inputs.stream().map(i -> Map.of("name", i.getName(), "type", i.getType().name(),
                    "stock", i.getStockQuantity(), "reorderLevel", i.getReorderLevel(), "unit", i.getUnit())).toList());
        }
        if (me.getRole() == Role.ADMIN || me.getRole() == Role.FARMER) {
            m.put("finance", financeService.summary(null, null, null, "month"));
        }
        return m;
    }

    private static <T> Map<String, Long> countBy(List<T> list, java.util.function.Function<T, String> key) {
        return list.stream().collect(Collectors.groupingBy(key, TreeMap::new, Collectors.counting()));
    }
}
