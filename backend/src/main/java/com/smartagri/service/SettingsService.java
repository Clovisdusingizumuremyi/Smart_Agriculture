package com.smartagri.service;

import com.smartagri.exception.ApiException;
import com.smartagri.model.PlatformSetting;
import com.smartagri.repository.PlatformSettingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

/** Platform settings with safe defaults; administrators can change them at runtime. */
@Service
public class SettingsService {
    public static final String COMMISSION_RATE = "marketplace.commissionRatePercent";
    public static final String PREMIUM_PRICE = "subscription.premiumMonthlyPrice";
    public static final String FREE_MAX_FARMS = "freePlan.maxFarms";
    public static final String FREE_MAX_LISTINGS = "freePlan.maxActiveListings";
    public static final String FREE_AI_PER_MONTH = "freePlan.aiScansPerMonth";
    public static final String FREE_MAX_SENSORS = "freePlan.maxSensors";

    /** key -> {default value, description, numeric bounds "min:max"} */
    private static final Map<String, String[]> DEFAULTS = new LinkedHashMap<>();
    static {
        DEFAULTS.put(COMMISSION_RATE, new String[]{"5", "Marketplace commission charged on completed orders (%)", "0:50"});
        DEFAULTS.put(PREMIUM_PRICE, new String[]{"5000", "Premium farmer subscription price per month (RWF)", "0:1000000"});
        DEFAULTS.put(FREE_MAX_FARMS, new String[]{"2", "Maximum farms on the Free plan", "1:100"});
        DEFAULTS.put(FREE_MAX_LISTINGS, new String[]{"5", "Maximum active marketplace listings on the Free plan", "1:1000"});
        DEFAULTS.put(FREE_AI_PER_MONTH, new String[]{"3", "AI disease scans per month on the Free plan", "0:1000"});
        DEFAULTS.put(FREE_MAX_SENSORS, new String[]{"1", "IoT sensors allowed on the Free plan", "0:100"});
    }

    private final PlatformSettingRepository repo;
    private final AuditService audit;

    public SettingsService(PlatformSettingRepository repo, AuditService audit) {
        this.repo = repo;
        this.audit = audit;
    }

    public List<PlatformSetting> all() {
        List<PlatformSetting> out = new ArrayList<>();
        DEFAULTS.forEach((k, d) -> out.add(repo.findById(k).orElseGet(() -> {
            PlatformSetting s = new PlatformSetting();
            s.setKey(k);
            s.setValue(d[0]);
            s.setDescription(d[1]);
            return s;
        })));
        return out;
    }

    public BigDecimal decimal(String key) {
        return new BigDecimal(repo.findById(key).map(PlatformSetting::getValue).orElse(DEFAULTS.get(key)[0]));
    }

    public int integer(String key) { return decimal(key).intValue(); }

    @Transactional
    public PlatformSetting update(String key, String value, String byEmail) {
        String[] d = DEFAULTS.get(key);
        if (d == null) throw ApiException.notFound("Setting");
        BigDecimal v;
        try { v = new BigDecimal(value.trim()); } catch (NumberFormatException e) { throw ApiException.badRequest("Value must be a number"); }
        String[] range = d[2].split(":");
        if (v.compareTo(new BigDecimal(range[0])) < 0 || v.compareTo(new BigDecimal(range[1])) > 0) {
            throw ApiException.badRequest("Value must be between " + range[0] + " and " + range[1]);
        }
        PlatformSetting s = repo.findById(key).orElseGet(PlatformSetting::new);
        s.setKey(key);
        s.setValue(v.stripTrailingZeros().toPlainString());
        s.setDescription(d[1]);
        s.setUpdatedAt(LocalDateTime.now());
        s.setUpdatedBy(byEmail);
        repo.save(s);
        audit.log("SETTING_UPDATED", "PlatformSetting", null, key + " = " + s.getValue());
        return s;
    }
}
