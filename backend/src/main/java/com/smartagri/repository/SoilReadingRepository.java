package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface SoilReadingRepository extends JpaRepository<SoilReading, Long> {
    List<SoilReading> findTop100BySensor_IdOrderByRecordedAtDesc(Long sensorId);
    List<SoilReading> findByField_IdAndRecordedAtAfterOrderByRecordedAt(Long fieldId, LocalDateTime after);
    @Modifying
    @Query("delete from SoilReading r where r.sensor.id = :sid")
    void deleteBySensorId(@Param("sid") Long sensorId);
}
