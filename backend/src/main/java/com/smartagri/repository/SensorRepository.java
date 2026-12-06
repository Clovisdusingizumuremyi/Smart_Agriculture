package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface SensorRepository extends JpaRepository<Sensor, Long> {
    Optional<Sensor> findByDeviceId(String deviceId);
    boolean existsByDeviceId(String deviceId);
    List<Sensor> findByFieldFarmIdInOrderByName(Collection<Long> farmIds);
    List<Sensor> findAllByOrderByName();
    long countByFieldFarmOwnerId(Long ownerId);
}
