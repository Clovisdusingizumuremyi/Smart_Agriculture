package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface HarvestRecordRepository extends JpaRepository<HarvestRecord, Long> {
    List<HarvestRecord> findByPlantingFieldFarmIdInOrderByHarvestDateDesc(Collection<Long> farmIds);
    List<HarvestRecord> findAllByOrderByHarvestDateDesc();
    List<HarvestRecord> findByPlantingIdOrderByHarvestDateAsc(Long plantingId);
}
