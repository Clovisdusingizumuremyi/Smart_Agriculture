package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findByFarmIdInOrderByCreatedAtDesc(Collection<Long> farmIds);
    long countByFarmIdInAndStatusIn(Collection<Long> farmIds, Collection<Enums.TaskStatus> statuses);
    List<Task> findAllByOrderByCreatedAtDesc();
}
