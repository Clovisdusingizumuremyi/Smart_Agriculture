package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface FarmRepository extends JpaRepository<Farm, Long> {
    List<Farm> findByOwnerIdOrderByName(Long ownerId);
    List<Farm> findByIdInOrderByName(Collection<Long> ids);
    @Query("select f.id from Farm f where f.owner.id = :uid")
    List<Long> idsOwnedBy(@Param("uid") Long uid);
    @Query("select f.id from Farm f where f.manager.id = :uid")
    List<Long> idsManagedBy(@Param("uid") Long uid);
    @Query("select coalesce(sum(f.sizeHectares),0) from Farm f")
    BigDecimal totalHectares();
    @Query("select coalesce(sum(f.sizeHectares),0) from Farm f where f.id in :ids")
    BigDecimal totalHectares(@Param("ids") Collection<Long> ids);
    @Query("select distinct f.owner.id from Farm f where f.id in :ids")
    List<Long> ownerIdsOf(@Param("ids") Collection<Long> ids);
    List<Farm> findByLatitudeIsNotNullAndLongitudeIsNotNull();
}
