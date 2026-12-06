package com.smartagri.config;

import com.smartagri.model.*;
import com.smartagri.model.Enums.*;
import com.smartagri.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Random;

/**
 * Loads FICTIONAL demonstration data on first start (only when the users table is empty
 * and SEED_DEMO_DATA=true). All names, farms and figures are invented for demonstration.
 * Demo password for every account: Password@123  (change or disable seeding in production).
 */
@Component
public class DataSeeder implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);
    public static final String DEMO_PASSWORD = "Password@123";

    private final boolean enabled;
    private final PasswordEncoder encoder;
    private final UserRepository users;
    private final FarmRepository farms;
    private final FieldRepository fields;
    private final FarmWorkerRepository farmWorkers;
    private final CropRepository crops;
    private final CropVarietyRepository varieties;
    private final PlantingRecordRepository plantings;
    private final CropGrowthRecordRepository growth;
    private final IrrigationScheduleRepository schedules;
    private final IrrigationRecordRepository irrigationRecords;
    private final SensorRepository sensors;
    private final SoilReadingRepository readings;
    private final AgroInputRepository inputs;
    private final InventoryRecordRepository inventory;
    private final InputApplicationRepository applications;
    private final DiseaseReportRepository diseases;
    private final HarvestRecordRepository harvests;
    private final ProductRepository products;
    private final PurchaseOrderRepository orders;
    private final SaleRepository sales;
    private final ExpenseRepository expenses;
    private final TaskRepository tasks;
    private final NotificationRepository notifications;

    public DataSeeder(@Value("${app.seed-demo-data}") boolean enabled, PasswordEncoder encoder, UserRepository users,
                      FarmRepository farms, FieldRepository fields, FarmWorkerRepository farmWorkers, CropRepository crops,
                      CropVarietyRepository varieties, PlantingRecordRepository plantings, CropGrowthRecordRepository growth,
                      IrrigationScheduleRepository schedules, IrrigationRecordRepository irrigationRecords, SensorRepository sensors,
                      SoilReadingRepository readings, AgroInputRepository inputs, InventoryRecordRepository inventory,
                      InputApplicationRepository applications, DiseaseReportRepository diseases, HarvestRecordRepository harvests,
                      ProductRepository products, PurchaseOrderRepository orders, SaleRepository sales, ExpenseRepository expenses,
                      TaskRepository tasks, NotificationRepository notifications) {
        this.enabled = enabled;
        this.encoder = encoder;
        this.users = users;
        this.farms = farms;
        this.fields = fields;
        this.farmWorkers = farmWorkers;
        this.crops = crops;
        this.varieties = varieties;
        this.plantings = plantings;
        this.growth = growth;
        this.schedules = schedules;
        this.irrigationRecords = irrigationRecords;
        this.sensors = sensors;
        this.readings = readings;
        this.inputs = inputs;
        this.inventory = inventory;
        this.applications = applications;
        this.diseases = diseases;
        this.harvests = harvests;
        this.products = products;
        this.orders = orders;
        this.sales = sales;
        this.expenses = expenses;
        this.tasks = tasks;
        this.notifications = notifications;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!enabled || users.count() > 0) return;
        log.info("Seeding fictional demo data...");
        LocalDate today = LocalDate.now();
        String hash = encoder.encode(DEMO_PASSWORD);

        User admin = user("System Administrator", "admin@smartagri.rw", Role.ADMIN, "Kigali", hash);
        User farmer = user("Jean Habimana", "farmer@smartagri.rw", Role.FARMER, "Musanze", hash);
        User farmer2 = user("Alice Uwase", "farmer2@smartagri.rw", Role.FARMER, "Huye", hash);
        User manager = user("Eric Niyonzima", "manager@smartagri.rw", Role.FARM_MANAGER, "Musanze", hash);
        User worker = user("Claude Mugisha", "worker@smartagri.rw", Role.FARM_WORKER, "Musanze", hash);
        User officer = user("Dr. Grace Mukamana", "officer@smartagri.rw", Role.AGRI_OFFICER, "Musanze", hash);
        User buyer = user("Kigali Fresh Foods Ltd", "buyer@smartagri.rw", Role.BUYER, "Kigali", hash);

        // ----- Crop catalogue -----
        Crop maize = crop("Maize", "Cereal", 120, "Staple cereal crop");
        Crop beans = crop("Beans", "Legume", 90, "Common bean, high-protein legume");
        Crop potato = crop("Irish Potato", "Tuber", 110, "Highland tuber crop");
        Crop tomato = crop("Tomato", "Vegetable", 100, "Fruit vegetable");
        crop("Cassava", "Tuber", 300, "Drought-tolerant root crop");
        crop("Rice", "Cereal", 130, "Grown in irrigated marshlands");
        CropVariety zm607 = variety(maize, "ZM 607", 125);
        variety(maize, "H 629", 140);
        CropVariety rwr = variety(beans, "RWR 2245", 85);
        CropVariety kinigi = variety(potato, "Kinigi", 105);
        CropVariety roma = variety(tomato, "Roma VF", 95);

        // ----- Farms & fields -----
        Farm green = farm(farmer, manager, "Green Valley Farm", "Kinigi, Musanze", "Musanze", -1.4998, 29.6347, "12.00");
        Farm hill = farm(farmer, null, "Hillside Plot", "Busogo, Musanze", "Musanze", -1.5560, 29.5540, "4.50");
        Farm huye = farm(farmer2, null, "Rwasave Gardens", "Rwasave, Huye", "Huye", -2.5967, 29.7394, "6.00");
        Field f1 = field(green, "North Block", "4.00", "Volcanic loam", "Drip", 35.0);
        Field f2 = field(green, "South Block", "5.00", "Volcanic loam", "Sprinkler", 30.0);
        Field f3 = field(green, "Greenhouse 1", "0.50", "Potting mix", "Drip", 40.0);
        Field f4 = field(hill, "Terrace A", "2.50", "Clay loam", "Rain-fed", 25.0);
        Field f5 = field(huye, "Valley Plot", "3.00", "Alluvial", "Furrow", 30.0);

        FarmWorker fw = new FarmWorker();
        fw.setFarm(green);
        fw.setWorker(worker);
        fw.setPosition("Field hand");
        fw.setDailyWage(new BigDecimal("2500"));
        fw.setStartDate(today.minusMonths(8));
        farmWorkers.save(fw);

        // ----- Plantings -----
        PlantingRecord pMaize = planting(f1, maize, zm607, "2026A", today.minusDays(85), "4.00", "100", "18000", GrowthStage.FLOWERING);
        PlantingRecord pPotato = planting(f2, potato, kinigi, "2026A", today.minusDays(100), "5.00", "9000", "100000", GrowthStage.MATURITY);
        PlantingRecord pTomato = planting(f3, tomato, roma, "2026A", today.minusDays(60), "0.50", "0.2", "20000", GrowthStage.FLOWERING);
        PlantingRecord pBeans = planting(f4, beans, rwr, "2026A", today.minusDays(40), "2.50", "250", "4000", GrowthStage.VEGETATIVE);
        PlantingRecord pBeansOld = planting(f1, beans, rwr, "2026B", today.minusDays(260), "4.00", "400", "6000", GrowthStage.HARVESTED);
        pBeansOld.setStatus(PlantingStatus.HARVESTED);
        PlantingRecord pPotatoOld = planting(f2, potato, kinigi, "2026B", today.minusDays(250), "5.00", "9000", "95000", GrowthStage.HARVESTED);
        pPotatoOld.setStatus(PlantingStatus.HARVESTED);
        planting(f5, maize, zm607, "2026A", today.minusDays(70), "3.00", "75", "12000", GrowthStage.VEGETATIVE);

        growthRec(pMaize, today.minusDays(60), GrowthStage.SEEDLING, CropCondition.GOOD, "25", worker);
        growthRec(pMaize, today.minusDays(30), GrowthStage.VEGETATIVE, CropCondition.GOOD, "120", worker);
        growthRec(pMaize, today.minusDays(5), GrowthStage.FLOWERING, CropCondition.FAIR, "210", manager);
        pTomato.setCondition(CropCondition.FAIR);

        // ----- Harvests from the previous season -----
        HarvestRecord hBeans = harvest(pBeansOld, today.minusDays(170), "5400", "A", manager);
        HarvestRecord hPotato = harvest(pPotatoOld, today.minusDays(140), "88000", "B", manager);

        // ----- Irrigation -----
        schedule(f1, LocalDateTime.now().plusHours(6), 60, "8000", ScheduleStatus.PENDING);
        schedule(f3, LocalDateTime.now().plusDays(1).withHour(6).withMinute(30), 30, "1200", ScheduleStatus.PENDING);
        IrrigationSchedule done = schedule(f2, LocalDateTime.now().minusDays(2), 90, "15000", ScheduleStatus.DONE);
        for (int i = 1; i <= 10; i++) {
            IrrigationRecord r = new IrrigationRecord();
            Field f = i % 3 == 0 ? f3 : (i % 2 == 0 ? f2 : f1);
            r.setField(f);
            r.setSchedule(i == 2 ? done : null);
            r.setIrrigatedAt(LocalDateTime.now().minusDays(i * 6L).withHour(7));
            r.setDurationMinutes(f == f3 ? 30 : 75);
            r.setWaterUsedLiters(new BigDecimal(f == f3 ? 1100 + i * 20 : 9000 + i * 350));
            r.setMethod(f.getIrrigationMethod());
            r.setRecordedBy(i % 2 == 0 ? worker : manager);
            irrigationRecords.save(r);
        }

        // ----- IoT sensors with SIMULATED history -----
        Sensor s1 = sensor(f1, "North Block Probe", "ESP32-GV-001");
        Sensor s2 = sensor(f3, "Greenhouse Probe", "ESP32-GV-002");
        Random rnd = new Random(42);
        seedReadings(s1, 48.0, rnd);
        seedReadings(s2, 55.0, rnd);

        // ----- Inputs -----
        AgroInput npk = input(farmer, InputType.FERTILIZER, "NPK 17-17-17", "YaraMila", "kg", "180", "100", "950");
        AgroInput urea = input(farmer, InputType.FERTILIZER, "Urea 46%", "Yara", "kg", "40", "50", "800");
        AgroInput mancozeb = input(farmer, InputType.PESTICIDE, "Mancozeb 80WP", "Dithane", "kg", "12", "5", "7000");
        input(farmer, InputType.PESTICIDE, "Cypermethrin 5EC", "Cyperkill", "litre", "3", "2", "9500");
        application(npk, f1, pMaize, today.minusDays(80), "200", "Basal application", worker);
        application(urea, f1, pMaize, today.minusDays(40), "100", "Top dressing", worker);
        application(mancozeb, f2, pPotato, today.minusDays(30), "6", "Preventive spray - late blight", manager);

        // ----- Disease reports -----
        DiseaseReport d1 = new DiseaseReport();
        d1.setField(f2);
        d1.setPlanting(pPotato);
        d1.setReportedBy(worker);
        d1.setType(ReportType.DISEASE);
        d1.setTitle("Dark lesions on potato leaves");
        d1.setSymptoms("Brown-black water-soaked lesions on lower leaves with pale green halo; white growth under leaves after rain.");
        d1.setSeverity(Severity.HIGH);
        d1.setAffectedAreaPercent(15.0);
        d1.setObservedDate(today.minusDays(3));
        d1.setStatus(ReportStatus.UNDER_REVIEW);
        d1.setOfficerGuidance("Symptoms are consistent with late blight. Remove heavily affected plants, avoid overhead irrigation, "
                + "and consult the extension office for an approved fungicide programme. Re-inspect in 5 days.");
        d1.setReviewedBy(officer);
        d1.setReviewedAt(LocalDateTime.now().minusDays(1));
        diseases.save(d1);
        DiseaseReport d2 = new DiseaseReport();
        d2.setField(f1);
        d2.setPlanting(pMaize);
        d2.setReportedBy(manager);
        d2.setType(ReportType.PEST);
        d2.setTitle("Fall armyworm damage suspected");
        d2.setSymptoms("Ragged holes in maize leaves and sawdust-like frass in the whorl on several plants.");
        d2.setSeverity(Severity.MEDIUM);
        d2.setAffectedAreaPercent(5.0);
        d2.setObservedDate(today.minusDays(1));
        diseases.save(d2);

        // ----- Market -----
        Product prodPotato = product(farmer, hPotato, "Irish Potatoes (Kinigi)", "Tuber", "kg", "12000", "450", "Musanze");
        product(farmer, hBeans, "Dry Beans (RWR 2245)", "Legume", "kg", "900", "1100", "Musanze");
        product(farmer2, null, "Fresh Tomatoes", "Vegetable", "kg", "600", "700", "Huye");
        PurchaseOrder o = new PurchaseOrder();
        o.setBuyer(buyer);
        o.setProduct(prodPotato);
        o.setQuantity(new BigDecimal("2000"));
        o.setUnitPrice(prodPotato.getPricePerUnit());
        o.setTotalAmount(prodPotato.getPricePerUnit().multiply(o.getQuantity()));
        o.setBuyerMessage("Weekly supply for our Kigali outlets. Can you deliver on Friday?");
        o.setDeliveryAddress("KN 5 Rd, Kigali");
        orders.save(o);

        // ----- Sales & expenses spread over the last months (for the finance charts) -----
        String[][] saleData = {
                {"Musanze Market Cooperative", "Irish Potatoes", "30000", "400", "135"},
                {"Kigali Fresh Foods Ltd", "Irish Potatoes", "25000", "420", "120"},
                {"Local school feeding programme", "Dry Beans", "3000", "1000", "160"},
                {"Musanze Market Cooperative", "Irish Potatoes", "15000", "430", "90"},
                {"Ruhengeri Hotel", "Dry Beans", "1500", "1150", "60"},
                {"Kigali Fresh Foods Ltd", "Irish Potatoes", "6000", "450", "20"}};
        for (String[] s : saleData) {
            Sale sale = new Sale();
            sale.setFarmer(farmer);
            sale.setBuyerName(s[0]);
            sale.setProductName(s[1]);
            sale.setQuantity(new BigDecimal(s[2]));
            sale.setUnitPrice(new BigDecimal(s[3]));
            sale.setTotalAmount(sale.getQuantity().multiply(sale.getUnitPrice()));
            sale.setSaleDate(today.minusDays(Long.parseLong(s[4])));
            sales.save(sale);
        }
        Object[][] expenseData = {
                {ExpenseCategory.SEEDS, "1800000", 255L, "Potato seed tubers"}, {ExpenseCategory.SEEDS, "350000", 260L, "Bean seed"},
                {ExpenseCategory.LABOR, "600000", 240L, "Planting labour"}, {ExpenseCategory.FERTILIZER, "950000", 230L, "NPK purchase"},
                {ExpenseCategory.PESTICIDE, "280000", 200L, "Fungicide"}, {ExpenseCategory.LABOR, "750000", 150L, "Harvest labour"},
                {ExpenseCategory.TRANSPORT, "320000", 135L, "Truck hire to market"}, {ExpenseCategory.SEEDS, "300000", 100L, "Maize seed ZM 607"},
                {ExpenseCategory.SEEDS, "2000000", 98L, "Potato seed tubers"}, {ExpenseCategory.FERTILIZER, "190000", 80L, "NPK top-up"},
                {ExpenseCategory.EQUIPMENT, "450000", 70L, "Drip kit repair"}, {ExpenseCategory.LABOR, "520000", 45L, "Weeding"},
                {ExpenseCategory.IRRIGATION, "85000", 30L, "Pump fuel"}, {ExpenseCategory.PESTICIDE, "42000", 30L, "Mancozeb"},
                {ExpenseCategory.TRANSPORT, "60000", 18L, "Delivery to Kigali"}, {ExpenseCategory.LABOR, "300000", 10L, "Casual labour"}};
        for (Object[] e : expenseData) {
            Expense ex = new Expense();
            ex.setFarmer(farmer);
            ex.setFarm(green);
            ex.setCategory((ExpenseCategory) e[0]);
            ex.setAmount(new BigDecimal((String) e[1]));
            ex.setExpenseDate(today.minusDays((Long) e[2]));
            ex.setDescription((String) e[3]);
            expenses.save(ex);
        }

        // ----- Tasks -----
        task(green, f1, worker, manager, "Scout North Block for armyworm", "Check 20 plants per row, record damage.", today.plusDays(1), TaskPriority.HIGH, TaskStatus.TODO);
        task(green, f2, worker, manager, "Remove blighted potato plants", "Bag and remove plants with heavy lesions.", today, TaskPriority.HIGH, TaskStatus.IN_PROGRESS);
        task(green, f3, worker, farmer, "Stake tomato plants", null, today.plusDays(3), TaskPriority.MEDIUM, TaskStatus.TODO);
        Task doneTask = task(green, f1, worker, manager, "Apply urea top dressing", null, today.minusDays(40), TaskPriority.MEDIUM, TaskStatus.DONE);
        doneTask.setCompletedAt(LocalDateTime.now().minusDays(40));
        doneTask.setCompletionNotes("Applied 100 kg along rows.");

        // ----- Notifications -----
        notify(farmer, NotificationType.STOCK, "Low stock: Urea 46%", "Urea 46% is down to 40 kg (reorder level 50).", "/inputs");
        notify(farmer, NotificationType.ORDER, "New purchase request", "Kigali Fresh Foods Ltd requested 2000 kg of Irish Potatoes (Kinigi).", "/orders");
        notify(farmer, NotificationType.DISEASE, "Guidance received: Dark lesions on potato leaves", "An agricultural officer reviewed a report on your farm.", "/diseases");
        notify(officer, NotificationType.DISEASE, "New pest report", "PEST reported (MEDIUM severity) on Green Valley Farm / North Block: Fall armyworm damage suspected", "/diseases");
        notify(worker, NotificationType.TASK, "New task assigned", "\"Scout North Block for armyworm\" on Green Valley Farm", "/tasks");
        notify(admin, NotificationType.SYSTEM, "Welcome", "Demo data loaded. All demo accounts use the password " + DEMO_PASSWORD, "/");

        log.info("Demo data ready. Log in with e.g. farmer@smartagri.rw / {}", DEMO_PASSWORD);
    }

    // ---------------- helpers ----------------
    private User user(String name, String email, Role role, String location, String hash) {
        User u = new User();
        u.setFullName(name);
        u.setEmail(email);
        u.setRole(role);
        u.setLocation(location);
        u.setPhone("+2507" + (88000000 + Math.abs(email.hashCode() % 999999)));
        u.setPasswordHash(hash);
        return users.save(u);
    }

    private Crop crop(String name, String cat, int days, String desc) {
        Crop c = new Crop();
        c.setName(name);
        c.setCategory(cat);
        c.setTypicalSeasonDays(days);
        c.setDescription(desc);
        return crops.save(c);
    }

    private CropVariety variety(Crop crop, String name, int days) {
        CropVariety v = new CropVariety();
        v.setCrop(crop);
        v.setName(name);
        v.setMaturityDays(days);
        return varieties.save(v);
    }

    private Farm farm(User owner, User manager, String name, String loc, String district, double lat, double lon, String size) {
        Farm f = new Farm();
        f.setOwner(owner);
        f.setManager(manager);
        f.setName(name);
        f.setLocation(loc);
        f.setDistrict(district);
        f.setLatitude(lat);
        f.setLongitude(lon);
        f.setSizeHectares(new BigDecimal(size));
        f.setDescription("Fictional demonstration farm");
        return farms.save(f);
    }

    private Field field(Farm farm, String name, String area, String soil, String irrigation, double threshold) {
        Field f = new Field();
        f.setFarm(farm);
        f.setName(name);
        f.setAreaHectares(new BigDecimal(area));
        f.setSoilType(soil);
        f.setIrrigationMethod(irrigation);
        f.setMoistureThreshold(threshold);
        return fields.save(f);
    }

    private PlantingRecord planting(Field f, Crop c, CropVariety v, String season, LocalDate date, String area, String seed,
                                    String expected, GrowthStage stage) {
        PlantingRecord p = new PlantingRecord();
        p.setField(f);
        p.setCrop(c);
        p.setVariety(v);
        p.setSeason(season);
        p.setPlantingDate(date);
        p.setExpectedHarvestDate(date.plusDays(v.getMaturityDays()));
        p.setAreaHectares(new BigDecimal(area));
        p.setSeedQuantityKg(new BigDecimal(seed));
        p.setExpectedYieldKg(new BigDecimal(expected));
        p.setGrowthStage(stage);
        return plantings.save(p);
    }

    private void growthRec(PlantingRecord p, LocalDate d, GrowthStage s, CropCondition c, String h, User by) {
        CropGrowthRecord g = new CropGrowthRecord();
        g.setPlanting(p);
        g.setRecordDate(d);
        g.setStage(s);
        g.setCondition(c);
        g.setHeightCm(new BigDecimal(h));
        g.setRecordedBy(by);
        growth.save(g);
    }

    private HarvestRecord harvest(PlantingRecord p, LocalDate d, String kg, String grade, User by) {
        HarvestRecord h = new HarvestRecord();
        h.setPlanting(p);
        h.setHarvestDate(d);
        h.setQuantityKg(new BigDecimal(kg));
        h.setQualityGrade(grade);
        h.setRecordedBy(by);
        return harvests.save(h);
    }

    private IrrigationSchedule schedule(Field f, LocalDateTime at, int min, String liters, ScheduleStatus status) {
        IrrigationSchedule s = new IrrigationSchedule();
        s.setField(f);
        s.setScheduledAt(at);
        s.setDurationMinutes(min);
        s.setPlannedWaterLiters(new BigDecimal(liters));
        s.setStatus(status);
        return schedules.save(s);
    }

    private Sensor sensor(Field f, String name, String deviceId) {
        Sensor s = new Sensor();
        s.setField(f);
        s.setName(name);
        s.setDeviceId(deviceId);
        s.setApiKey(java.util.HexFormat.of().formatHex(java.util.UUID.randomUUID().toString().getBytes()).substring(0, 48));
        return sensors.save(s);
    }

    private void seedReadings(Sensor s, double start, Random rnd) {
        double m = start;
        LocalDateTime t = LocalDateTime.now().minusHours(48);
        for (int i = 0; i < 48; i++) {
            m -= 0.3 + rnd.nextDouble() * 0.6;
            if (i == 24) m += 22; // simulated irrigation event
            SoilReading r = new SoilReading();
            r.setSensor(s);
            r.setField(s.getField());
            r.setMoisturePercent(Math.round(m * 10) / 10.0);
            r.setTemperatureC(Math.round((17 + rnd.nextDouble() * 8) * 10) / 10.0);
            r.setHumidity(Math.round((55 + rnd.nextDouble() * 25) * 10) / 10.0);
            r.setSimulated(true);
            r.setRecordedAt(t.plusHours(i));
            readings.save(r);
            s.setLastMoisture(r.getMoisturePercent());
            s.setLastReadingAt(r.getRecordedAt());
        }
    }

    private AgroInput input(User owner, InputType type, String name, String brand, String unit, String stock, String reorder, String cost) {
        AgroInput i = new AgroInput();
        i.setOwner(owner);
        i.setType(type);
        i.setName(name);
        i.setBrand(brand);
        i.setUnit(unit);
        i.setStockQuantity(new BigDecimal(stock));
        i.setReorderLevel(new BigDecimal(reorder));
        i.setUnitCost(new BigDecimal(cost));
        inputs.save(i);
        InventoryRecord r = new InventoryRecord();
        r.setInput(i);
        r.setTxnType(InventoryTxnType.PURCHASE);
        r.setQuantity(new BigDecimal(stock));
        r.setUnitCost(new BigDecimal(cost));
        r.setTxnDate(LocalDate.now().minusDays(90));
        r.setNotes("Opening stock");
        inventory.save(r);
        return i;
    }

    private void application(AgroInput i, Field f, PlantingRecord p, LocalDate d, String qty, String notes, User by) {
        InputApplication a = new InputApplication();
        a.setInput(i);
        a.setField(f);
        a.setPlanting(p);
        a.setApplicationDate(d);
        a.setQuantity(new BigDecimal(qty));
        a.setMethod("Manual");
        a.setNotes(notes);
        a.setAppliedBy(by);
        applications.save(a);
    }

    private Product product(User farmer, HarvestRecord h, String name, String cat, String unit, String qty, String price, String loc) {
        Product p = new Product();
        p.setFarmer(farmer);
        p.setHarvest(h);
        p.setName(name);
        p.setCategory(cat);
        p.setUnit(unit);
        p.setQuantityAvailable(new BigDecimal(qty));
        p.setPricePerUnit(new BigDecimal(price));
        p.setLocation(loc);
        p.setDescription("Fresh produce from a fictional demo farm.");
        return products.save(p);
    }

    private Task task(Farm farm, Field field, User to, User by, String title, String desc, LocalDate due, TaskPriority pr, TaskStatus st) {
        Task t = new Task();
        t.setFarm(farm);
        t.setField(field);
        t.setAssignedTo(to);
        t.setCreatedBy(by);
        t.setTitle(title);
        t.setDescription(desc);
        t.setDueDate(due);
        t.setPriority(pr);
        t.setStatus(st);
        return tasks.save(t);
    }

    private void notify(User u, NotificationType type, String title, String msg, String link) {
        Notification n = new Notification();
        n.setUser(u);
        n.setType(type);
        n.setTitle(title);
        n.setMessage(msg);
        n.setLink(link);
        notifications.save(n);
    }
}
