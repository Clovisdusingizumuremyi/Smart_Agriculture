package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {
    List<Subscription> findByFarmerIdOrderByCreatedAtDesc(Long farmerId);
    List<Subscription> findAllByOrderByCreatedAtDesc();
    @Query("select s from Subscription s where s.farmer.id = :fid and s.status = com.smartagri.model.Enums.SubscriptionStatus.ACTIVE and s.endDate >= :today order by s.endDate desc")
    List<Subscription> findActive(@Param("fid") Long farmerId, @Param("today") LocalDate today);
    @Query("select count(distinct s.farmer.id) from Subscription s where s.status = com.smartagri.model.Enums.SubscriptionStatus.ACTIVE and s.endDate >= :today")
    long countActivePremium(@Param("today") LocalDate today);
    List<Subscription> findByStatusAndEndDateBefore(Enums.SubscriptionStatus status, LocalDate date);
}
