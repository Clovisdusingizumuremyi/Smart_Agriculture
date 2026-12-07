package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface IrrigationScheduleRepository extends JpaRepository<IrrigationSchedule, Long> {
    List<IrrigationSchedule> findByFieldFarmIdInOrderByScheduledAtDesc(Collection<Long> farmIds);
    List<IrrigationSchedule> findAllByOrderByScheduledAtDesc();
    List<IrrigationSchedule> findByStatusAndReminderSentFalseAndScheduledAtBetween(Enums.ScheduleStatus status, LocalDateTime from, LocalDateTime to);
    List<IrrigationSchedule> findByStatusAndScheduledAtBefore(Enums.ScheduleStatus status, LocalDateTime before);
}
