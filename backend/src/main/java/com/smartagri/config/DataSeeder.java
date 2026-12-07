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
 * Roles: ADMIN, FARMER (farmer = Premium, farmer2 = Free plan), BUYER.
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
    private final MarketOrderRepository orders;
    private final SubscriptionRepository subscriptions;
    private final PaymentRepository payments;
    private final AdvisoryArticleRepository advisory;
    private final SaleRepository sales;
    private final ExpenseRepository expenses;
    private final TaskRepository tasks;
    private final NotificationRepository notifications;
    private final com.smartagri.service.FileStorageService fileStorage;

    public DataSeeder(@Value("${app.seed-demo-data}") boolean enabled, PasswordEncoder encoder, UserRepository users,
                      FarmRepository farms, FieldRepository fields, FarmWorkerRepository farmWorkers, CropRepository crops,
                      CropVarietyRepository varieties, PlantingRecordRepository plantings, CropGrowthRecordRepository growth,
                      IrrigationScheduleRepository schedules, IrrigationRecordRepository irrigationRecords, SensorRepository sensors,
                      SoilReadingRepository readings, AgroInputRepository inputs, InventoryRecordRepository inventory,
                      InputApplicationRepository applications, DiseaseReportRepository diseases, HarvestRecordRepository harvests,
                      ProductRepository products, MarketOrderRepository orders, SubscriptionRepository subscriptions,
                      PaymentRepository payments, AdvisoryArticleRepository advisory, SaleRepository sales, ExpenseRepository expenses,
                      TaskRepository tasks, NotificationRepository notifications,
                      com.smartagri.service.FileStorageService fileStorage) {
        this.fileStorage = fileStorage;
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
        this.subscriptions = subscriptions;
        this.payments = payments;
        this.advisory = advisory;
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
        // Marketplace contact settings: farmer 1 shares WhatsApp + e-mail, farmer 2 keeps the e-mail private
        farmer.setWhatsappNumber("0788 123 456");
        farmer.setContactEmail("greenvalley.farm@example.com");
        farmer2.setWhatsappNumber("+250 722 654 321");
        farmer2.setShowEmail(false);
        User buyer = user("Kigali Fresh Foods Ltd", "buyer@smartagri.rw", Role.BUYER, "Kigali", hash);
        User buyer2 = user("Huye Hotel & Restaurant", "buyer2@smartagri.rw", Role.BUYER, "Huye", hash);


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
        Farm green = farm(farmer, "Eric Niyonzima", "Green Valley Farm", "Kinigi, Musanze", "Musanze", -1.4998, 29.6347, "12.00");
        Farm hill = farm(farmer, null, "Hillside Plot", "Busogo, Musanze", "Musanze", -1.5560, 29.5540, "4.50");
        Farm huye = farm(farmer2, null, "Rwasave Gardens", "Rwasave, Huye", "Huye", -2.5967, 29.7394, "6.00");
        Field f1 = field(green, "North Block", "4.00", "Volcanic loam", "Drip", 35.0);
        Field f2 = field(green, "South Block", "5.00", "Volcanic loam", "Sprinkler", 30.0);
        Field f3 = field(green, "Greenhouse 1", "0.50", "Potting mix", "Drip", 40.0);
        Field f4 = field(hill, "Terrace A", "2.50", "Clay loam", "Rain-fed", 25.0);
        Field f5 = field(huye, "Valley Plot", "3.00", "Alluvial", "Furrow", 30.0);

        FarmWorker claude = staff(green, "Claude Mugisha", "+250788100201", "Field hand", "2500", today.minusMonths(8));
        FarmWorker diane = staff(green, "Diane Ingabire", "+250788100202", "Irrigation assistant", "3000", today.minusMonths(5));
        staff(green, "Eric Niyonzima", "+250788100203", "Farm supervisor", "5000", today.minusMonths(12));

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

        growthRec(pMaize, today.minusDays(60), GrowthStage.SEEDLING, CropCondition.GOOD, "25", farmer);
        growthRec(pMaize, today.minusDays(30), GrowthStage.VEGETATIVE, CropCondition.GOOD, "120", farmer);
        growthRec(pMaize, today.minusDays(5), GrowthStage.FLOWERING, CropCondition.FAIR, "210", farmer);
        pTomato.setCondition(CropCondition.FAIR);

        // ----- Harvests from the previous season -----
        HarvestRecord hBeans = harvest(pBeansOld, today.minusDays(170), "5400", "A", farmer);
        HarvestRecord hPotato = harvest(pPotatoOld, today.minusDays(140), "88000", "B", farmer);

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
            r.setRecordedBy(farmer);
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
        application(npk, f1, pMaize, today.minusDays(80), "200", "Basal application", farmer);
        application(urea, f1, pMaize, today.minusDays(40), "100", "Top dressing", farmer);
        application(mancozeb, f2, pPotato, today.minusDays(30), "6", "Preventive spray - late blight", farmer);

        // ----- Disease reports -----
        DiseaseReport d1 = new DiseaseReport();
        d1.setField(f2);
        d1.setPlanting(pPotato);
        d1.setReportedBy(farmer);
        d1.setType(ReportType.DISEASE);
        d1.setTitle("Dark lesions on potato leaves");
        d1.setSymptoms("Brown-black water-soaked lesions on lower leaves with pale green halo; white growth under leaves after rain.");
        d1.setSeverity(Severity.HIGH);
        d1.setAffectedAreaPercent(15.0);
        d1.setObservedDate(today.minusDays(3));
        d1.setStatus(ReportStatus.UNDER_REVIEW);
        d1.setOfficerGuidance("Symptoms are consistent with late blight. Remove heavily affected plants, avoid overhead irrigation, "
                + "and consult the extension office for an approved fungicide programme. Re-inspect in 5 days.");
        d1.setReviewedBy(admin);
        d1.setReviewedAt(LocalDateTime.now().minusDays(1));
        diseases.save(d1);
        DiseaseReport d2 = new DiseaseReport();
        d2.setField(f1);
        d2.setPlanting(pMaize);
        d2.setReportedBy(farmer);
        d2.setType(ReportType.PEST);
        d2.setTitle("Fall armyworm damage suspected");
        d2.setSymptoms("Ragged holes in maize leaves and sawdust-like frass in the whorl on several plants.");
        d2.setSeverity(Severity.MEDIUM);
        d2.setAffectedAreaPercent(5.0);
        d2.setObservedDate(today.minusDays(1));
        diseases.save(d2);

        // ----- Market -----
        Product prodPotato = product(farmer, hPotato, "Irish Potatoes (Kinigi)", "Tuber", "kg", "12000", "450", "Musanze",
                "Clean, well-sorted Kinigi potatoes from the volcanic soils of Musanze. Ideal for restaurants, schools and retailers. Sold per kg; bulk discounts can be negotiated.", "potatoes.jpg");
        product(farmer, hBeans, "Dry Beans (RWR 2245)", "Legume", "kg", "900", "1100", "Musanze",
                "Sun-dried RWR 2245 beans, sorted and bagged. Good cooking quality.", "beans.jpg");
        product(farmer2, null, "Fresh Tomatoes", "Vegetable", "basket", "60", "7000", "Huye",
                "Firm Roma tomatoes picked to order. One basket holds about 10 kg.", "tomatoes.jpg");
        product(farmer2, null, "Red Onions", "Vegetable", "bag", "25", "18000", "Huye",
                "Red onions in 25 kg bags, cured and ready for storage.", "onions.jpg");
        Product draft = product(farmer, null, "Green Maize Cobs", "Cereal", "piece", "3000", "150", "Musanze",
                "Fresh maize cobs - available from next month.", "maize.jpg");
        draft.setActive(false); // unpublished draft: visible only to the farmer
        MarketOrder o = new MarketOrder();
        o.setBuyer(buyer);
        o.setFarmer(farmer);
        o.setPaymentMethod(PaymentMethod.MOBILE_MONEY);
        o.setDeliveryAddress("KN 5 Rd, Kigali");
        o.setBuyerPhone(buyer.getPhone());
        o.setBuyerMessage("Weekly supply for our Kigali outlets. Can you deliver on Friday?");
        OrderItem it = new OrderItem();
        it.setOrder(o);
        it.setProduct(prodPotato);
        it.setProductName(prodPotato.getName());
        it.setUnit(prodPotato.getUnit());
        it.setQuantity(new BigDecimal("2000"));
        it.setUnitPrice(prodPotato.getPricePerUnit());
        it.setSubtotal(prodPotato.getPricePerUnit().multiply(it.getQuantity()));
        o.getItems().add(it);
        o.setTotalAmount(it.getSubtotal());
        o.setCommissionRate(new BigDecimal("5"));
        o.setCommissionAmount(it.getSubtotal().multiply(new BigDecimal("0.05")));
        o.setFarmerPayout(o.getTotalAmount().subtract(o.getCommissionAmount()));
        orders.save(o);

        // ----- Business model: farmer 1 is on Premium (test payment), farmer 2 on the Free plan -----
        Payment pay = new Payment();
        pay.setPayer(farmer);
        pay.setType(PaymentType.SUBSCRIPTION);
        pay.setAmount(new BigDecimal("15000"));
        pay.setMethod(PaymentMethod.MOBILE_MONEY);
        pay.setStatus(PaymentStatus.SUCCESSFUL);
        pay.setProvider("SIMULATED");
        pay.setSimulated(true);
        pay.setTransactionRef("SIM-DEMO000001");
        pay.setPaidAt(LocalDateTime.now().minusDays(20));
        pay.setDescription("Premium subscription, 3 month(s) (demo data)");
        payments.save(pay);
        Subscription sub = new Subscription();
        sub.setFarmer(farmer);
        sub.setStartDate(today.minusDays(20));
        sub.setEndDate(today.minusDays(20).plusMonths(3).minusDays(1));
        sub.setAmount(pay.getAmount());
        sub.setPaymentId(pay.getId());
        subscriptions.save(sub);
        pay.setReferenceId(sub.getId());

        // ----- Agricultural advisory content (general guidance, not prescriptions) -----
        AdvisoryArticle a1 = article(admin, AdvisoryCategory.SEASONAL_TIPS, null, "Preparing for Season A planting",
                "Plan land preparation, seed and inputs before the September rains.",
                "1. Clear and till fields 2-3 weeks before the expected onset of rains.\n2. Buy certified seed from registered agro-dealers.\n3. Test soil (pH and nutrients) to plan fertilizer needs.\n4. Repair terraces and drainage channels on slopes.\n5. Plan planting dates using the 7-day forecast on the Weather page.");
        AdvisoryArticle a2 = article(admin, AdvisoryCategory.PEST_DISEASE, "Maize", "Recognising fall armyworm early",
                "Scout maize twice a week: look for window-pane feeding and frass in the whorl.",
                "Fall armyworm larvae feed inside the maize whorl. Early signs are small transparent 'window panes' on young leaves, later ragged holes and sawdust-like frass.\n\nWhat to do:\n- Scout 20 plants in a W pattern across the field twice a week.\n- Record the percentage of damaged plants in a disease/pest report.\n- Hand-pick egg masses and larvae on small plots.\n- Contact your local extension office before using any pesticide; follow label instructions and safety rules.");
        AdvisoryArticle a3 = article(admin, AdvisoryCategory.PEST_DISEASE, "Irish Potato", "Late blight: prevention in wet weather",
                "Late blight spreads quickly in cool, humid weather. Prevention is key.",
                "- Use healthy seed tubers and resistant varieties where available.\n- Avoid overhead irrigation; keep foliage dry.\n- Remove and destroy infected plants.\n- Watch the weather page: several cool wet days increase risk.\n- Ask an agronomist for an approved spray programme for your area.");
        AdvisoryArticle a4 = article(admin, AdvisoryCategory.FERTILIZER, null, "Using fertilizer efficiently",
                "Apply the right product, at the right rate, time and place.",
                "- Base fertilizer decisions on a soil test.\n- Apply basal fertilizer at planting, placed near (not touching) the seed.\n- Split nitrogen top-dressing to reduce losses.\n- Avoid applying before heavy rain (check the forecast).\n- Record every application in the Fertilizers & Pesticides page to track costs and stock.");
        AdvisoryArticle a5 = article(admin, AdvisoryCategory.IRRIGATION, null, "Irrigating with soil-moisture data",
                "Irrigate when soil moisture drops below the field threshold, not by habit.",
                "Set a moisture threshold for each field (e.g. 30% for most vegetables). The system alerts you when a sensor reading falls below it. Irrigate early in the morning or evening, and record each irrigation so water use can be compared between fields.");

        translations(a1,
                new String[]{"Kwitegura guhinga mu Gihembwe A", "Tegura isuka, imbuto n'inyongeramusaruro mbere y'imvura yo muri Nzeri.",
                        "1. Tunganya kandi uhinge imirima ibyumweru 2-3 mbere y'uko imvura igwa.\n2. Gura imbuto zemewe ku bacuruzi banditswe.\n3. Pima ubutaka (pH n'intungamubiri) kugira ngo umenye ifumbire ukeneye.\n4. Sana amaterasi n'imiyoboro y'amazi ku misozi.\n5. Hitamo amatariki yo gutera ukoresheje iteganyagihe ry'iminsi 7 ku rupapuro rw'Iteganyagihe."},
                new String[]{"Préparer les semis de la saison A", "Planifiez la préparation du sol, les semences et les intrants avant les pluies de septembre.",
                        "1. Défrichez et labourez les parcelles 2 à 3 semaines avant le début prévu des pluies.\n2. Achetez des semences certifiées chez des agro-fournisseurs agréés.\n3. Analysez le sol (pH et nutriments) pour planifier les besoins en engrais.\n4. Réparez les terrasses et les canaux de drainage sur les pentes.\n5. Choisissez les dates de semis à l'aide des prévisions à 7 jours de la page Météo."});
        translations(a2,
                new String[]{"Kumenya hakiri kare nkongwa y'ibigori", "Genzura ibigori kabiri mu cyumweru: reba amababi yariwe n'imyanda mu gihuru cy'ibigori.",
                        "Nkongwa (fall armyworm) irya mu gihuru cy'ibigori. Ibimenyetso bya mbere ni udusate tubonerana ku mababi akiri mato, nyuma hakaza imyobo n'imyanda imeze nk'ivu ry'ibiti.\n\nIcyo wakora:\n- Genzura ibigori 20 ukoresheje ishusho ya W mu murima, kabiri mu cyumweru.\n- Andika ijanisha ry'ibigori byangiritse muri raporo y'udukoko/indwara.\n- Tora amagi n'inyo n'intoki ku mirima mito.\n- Baza abashinzwe ubuhinzi mbere yo gukoresha umuti wica udukoko; kurikiza amabwiriza ari ku gipfunyika n'amategeko y'umutekano."},
                new String[]{"Reconnaître tôt la chenille légionnaire d'automne", "Inspectez le maïs deux fois par semaine : recherchez les feuilles « fenêtrées » et les déjections dans le cornet.",
                        "Les larves de la chenille légionnaire d'automne se nourrissent dans le cornet du maïs. Les premiers signes sont de petites « fenêtres » transparentes sur les jeunes feuilles, puis des trous irréguliers et des déjections ressemblant à de la sciure.\n\nQue faire :\n- Inspectez 20 plants en suivant un parcours en W dans la parcelle, deux fois par semaine.\n- Notez le pourcentage de plants touchés dans un signalement ravageur/maladie.\n- Ramassez à la main les masses d'œufs et les larves sur les petites parcelles.\n- Contactez le service de vulgarisation local avant tout pesticide ; respectez l'étiquette et les consignes de sécurité."});
        translations(a3,
                new String[]{"Kurwanya uburure bw'ibirayi mu gihe cy'imvura", "Uburure (late blight) bukwirakwira vuba mu gihe cy'ubukonje n'ubuhehere. Kwirinda ni ingenzi.",
                        "- Koresha imbuto z'ibirayi nzima n'amoko arwanya indwara aho bishoboka.\n- Irinde kuhira hejuru y'ibimera; amababi agume yumutse.\n- Randura kandi utwike ibimera byafashwe.\n- Kurikirana iteganyagihe: iminsi myinshi y'ubukonje n'imvura yongera ibyago.\n- Baza umuhanga mu buhinzi gahunda y'imiti yemewe mu karere kawe."},
                new String[]{"Mildiou de la pomme de terre : prévention par temps humide", "Le mildiou se propage vite par temps frais et humide. La prévention est essentielle.",
                        "- Utilisez des tubercules sains et des variétés résistantes si possible.\n- Évitez l'irrigation par aspersion ; gardez le feuillage sec.\n- Arrachez et détruisez les plants infectés.\n- Surveillez la météo : plusieurs jours frais et pluvieux augmentent le risque.\n- Demandez à un agronome un programme de traitement homologué pour votre région."});
        translations(a4,
                new String[]{"Gukoresha ifumbire neza", "Koresha ifumbire ikwiye, ku rugero rukwiye, igihe gikwiye n'ahantu hakwiye.",
                        "- Hitamo ifumbire ushingiye ku isuzuma ry'ubutaka.\n- Shyira ifumbire y'ibanze igihe cyo gutera, hafi y'imbuto ariko itazikoraho.\n- Gabanyamo kabiri ifumbire ya azote kugira ngo itapfa ubusa.\n- Irinde gufumbira mbere y'imvura nyinshi (reba iteganyagihe).\n- Andika buri ikoreshwa ku rupapuro rw'Ifumbire n'Imiti kugira ngo ukurikirane ikiguzi n'ububiko."},
                new String[]{"Utiliser les engrais efficacement", "Appliquez le bon produit, à la bonne dose, au bon moment et au bon endroit.",
                        "- Basez vos choix d'engrais sur une analyse de sol.\n- Apportez l'engrais de fond au semis, près de la semence sans la toucher.\n- Fractionnez l'azote en couverture pour limiter les pertes.\n- Évitez d'épandre avant une forte pluie (consultez les prévisions).\n- Enregistrez chaque application dans la page Engrais et pesticides pour suivre les coûts et le stock."});
        translations(a5,
                new String[]{"Kuhira ukoresheje amakuru y'ubuhehere bw'ubutaka", "Uhira iyo ubuhehere bw'ubutaka bugiye munsi y'urugero rw'umurima, atari ku bw'akamenyero.",
                        "Shyiraho urugero rw'ubuhehere kuri buri murima (urugero 30% ku mboga nyinshi). Sisitemu ikumenyesha iyo igipimo cy'icyuma gipima kigiye munsi yarwo. Uhira mu gitondo cya kare cyangwa nimugoroba, kandi wandike buri kuhira kugira ngo ugereranye amazi akoreshwa mu mirima itandukanye."},
                new String[]{"Irriguer grâce aux données d'humidité du sol", "Irriguez lorsque l'humidité du sol passe sous le seuil de la parcelle, pas par habitude.",
                        "Définissez un seuil d'humidité pour chaque parcelle (par ex. 30 % pour la plupart des légumes). Le système vous alerte lorsqu'une mesure de capteur passe en dessous. Irriguez tôt le matin ou le soir, et enregistrez chaque irrigation pour comparer la consommation d'eau entre parcelles."});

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
            // link each sale to the crop it came from (profit/loss per crop)
            sale.setPlanting(s[1].startsWith("Irish") ? pPotatoOld : pBeansOld);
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
            // crop costs are linked to their planting; general farm costs (equipment, fuel...) stay farm-wide
            String d = (String) e[3];
            long days = (Long) e[2];
            if (d.startsWith("Potato seed")) ex.setPlanting(days > 200 ? pPotatoOld : pPotato);
            else if (d.equals("Bean seed")) ex.setPlanting(pBeansOld);
            else if (d.equals("Planting labour") || d.equals("Harvest labour") || d.equals("Truck hire to market") || d.equals("Fungicide")) ex.setPlanting(pPotatoOld);
            else if (d.startsWith("Maize seed") || d.equals("Weeding")) ex.setPlanting(pMaize);
            else if (d.equals("Delivery to Kigali") || d.equals("Casual labour")) ex.setPlanting(pPotato);
            expenses.save(ex);
        }

        // ----- Tasks -----
        task(green, f1, claude, farmer, "Scout North Block for armyworm", "Check 20 plants per row, record damage.", today.plusDays(1), TaskPriority.HIGH, TaskStatus.TODO);
        task(green, f2, diane, farmer, "Remove blighted potato plants", "Bag and remove plants with heavy lesions.", today, TaskPriority.HIGH, TaskStatus.IN_PROGRESS);
        task(green, f3, claude, farmer, "Stake tomato plants", null, today.plusDays(3), TaskPriority.MEDIUM, TaskStatus.TODO);
        Task doneTask = task(green, f1, claude, farmer, "Apply urea top dressing", null, today.minusDays(40), TaskPriority.MEDIUM, TaskStatus.DONE);
        doneTask.setCompletedAt(LocalDateTime.now().minusDays(40));
        doneTask.setCompletionNotes("Applied 100 kg along rows.");

        // ----- Notifications -----
        notify(farmer, NotificationType.STOCK, "Low stock: Urea 46%", "Urea 46% is down to 40 kg (reorder level 50).", "/inputs");
        notify(farmer, NotificationType.ORDER, "New order #" + o.getId(), "Kigali Fresh Foods Ltd ordered 2000 kg of Irish Potatoes (Kinigi).", "/orders");
        notify(farmer, NotificationType.DISEASE, "Guidance received: Dark lesions on potato leaves", "The advisory team reviewed a report on your farm.", "/diseases");
        notify(admin, NotificationType.DISEASE, "New pest report", "PEST reported (MEDIUM severity) on Green Valley Farm / North Block: Fall armyworm damage suspected", "/diseases");
        notify(buyer, NotificationType.ORDER, "Order placed", "Your order #" + o.getId() + " was sent to Jean Habimana.", "/orders");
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

    private Farm farm(User owner, String managerName, String name, String loc, String district, double lat, double lon, String size) {
        Farm f = new Farm();
        f.setOwner(owner);
        f.setManagerName(managerName);
        f.setManagerPhone(managerName == null ? null : "+250788100203");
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

    private Product product(User farmer, HarvestRecord h, String name, String cat, String unit, String qty, String price, String loc,
                            String description, String photo) {
        Product p = new Product();
        p.setFarmer(farmer);
        p.setHarvest(h);
        p.setName(name);
        p.setCategory(cat);
        p.setUnit(unit);
        p.setQuantityAvailable(new BigDecimal(qty));
        p.setPricePerUnit(new BigDecimal(price));
        p.setLocation(loc);
        p.setDescription(description);
        if (photo != null) {
            try (var in = getClass().getResourceAsStream("/seed-images/" + photo)) {
                if (in != null) p.getImages().add(fileStorage.storeStream(in, ".jpg"));
            } catch (java.io.IOException e) {
                log.warn("Could not copy demo photo {}", photo);
            }
        }
        return products.save(p);
    }

    private FarmWorker staff(Farm farm, String name, String phone, String position, String wage, LocalDate start) {
        FarmWorker w = new FarmWorker();
        w.setFarm(farm);
        w.setFullName(name);
        w.setPhone(phone);
        w.setPosition(position);
        w.setDailyWage(new BigDecimal(wage));
        w.setStartDate(start);
        return farmWorkers.save(w);
    }

    private AdvisoryArticle article(User author, AdvisoryCategory cat, String crop, String title, String summary, String content) {
        AdvisoryArticle a = new AdvisoryArticle();
        a.setAuthor(author);
        a.setCategory(cat);
        a.setCropName(crop);
        a.setTitle(title);
        a.setSummary(summary);
        a.setContent(content);
        return advisory.save(a);
    }

    /** Kinyarwanda and French versions of an advisory article: {title, summary, content}. */
    private void translations(AdvisoryArticle a, String[] rw, String[] fr) {
        a.setTitleRw(rw[0]); a.setSummaryRw(rw[1]); a.setContentRw(rw[2]);
        a.setTitleFr(fr[0]); a.setSummaryFr(fr[1]); a.setContentFr(fr[2]);
    }

    private Task task(Farm farm, Field field, FarmWorker to, User by, String title, String desc, LocalDate due, TaskPriority pr, TaskStatus st) {
        Task t = new Task();
        t.setFarm(farm);
        t.setField(field);
        t.setWorker(to);
        t.setAssigneeName(to.getFullName());
        t.setAssigneePhone(to.getPhone());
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
