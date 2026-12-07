package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface PlantingRecordRepository extends JpaRepository<PlantingRecord, Long> {
    List<PlantingRecord> findByFieldFarmIdInOrderByPlantingDateDesc(Collection<Long> farmIds);
    List<PlantingRecord> findAllByOrderByPlantingDateDesc();
    long countByStatus(Enums.PlantingStatus status);
    long countByStatusAndFieldFarmIdIn(Enums.PlantingStatus status, Collection<Long> farmIds);
    List<PlantingRecord> findByStatusAndHarvestReminderSentFalseAndExpectedHarvestDateBetween(Enums.PlantingStatus status, LocalDate from, LocalDate to);
}
