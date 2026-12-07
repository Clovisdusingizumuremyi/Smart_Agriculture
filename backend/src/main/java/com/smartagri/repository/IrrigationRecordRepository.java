package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface IrrigationRecordRepository extends JpaRepository<IrrigationRecord, Long> {
    List<IrrigationRecord> findByFieldFarmIdInOrderByIrrigatedAtDesc(Collection<Long> farmIds);
    List<IrrigationRecord> findAllByOrderByIrrigatedAtDesc();
    List<IrrigationRecord> findByFieldIdAndIrrigatedAtBetweenOrderByIrrigatedAtAsc(Long fieldId, LocalDateTime from, LocalDateTime to);
}
