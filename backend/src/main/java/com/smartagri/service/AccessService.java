package com.smartagri.service;

import com.smartagri.exception.ApiException;
import com.smartagri.model.Enums.Role;
import com.smartagri.model.Farm;
import com.smartagri.model.Field;
import com.smartagri.model.User;
import com.smartagri.repository.FarmRepository;
import com.smartagri.repository.FarmWorkerRepository;
import com.smartagri.security.UserPrincipal;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.function.Function;
import java.util.function.Supplier;

/**
 * Central data-ownership rules (row-level access control).
 * <ul>
 *   <li>ADMIN and AGRI_OFFICER can see every farm (officers are read-only for farm data).</li>
 *   <li>FARMER sees farms they own; FARM_MANAGER sees farms they manage;
 *       FARM_WORKER sees farms they are assigned to.</li>
 *   <li>Only ADMIN, the owner and the farm's manager can modify farm operation data.</li>
 * </ul>
 */
@Service
public class AccessService {
    private final FarmRepository farms;
    private final FarmWorkerRepository farmWorkers;

    public AccessService(FarmRepository farms, FarmWorkerRepository farmWorkers) {
        this.farms = farms;
        this.farmWorkers = farmWorkers;
    }

    public User currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal p)) {
            throw new ApiException(org.springframework.http.HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        return p.getUser();
    }

    public boolean seesAllFarms(User u) {
        return u.getRole() == Role.ADMIN || u.getRole() == Role.AGRI_OFFICER;
    }

    /** IDs of farms visible to the user. Only call when {@link #seesAllFarms} is false. */
    public List<Long> visibleFarmIds(User u) {
        return switch (u.getRole()) {
            case FARMER -> farms.idsOwnedBy(u.getId());
            case FARM_MANAGER -> farms.idsManagedBy(u.getId());
            case FARM_WORKER -> farmWorkers.farmIdsForWorker(u.getId());
            default -> List.of();
        };
    }

    /** Runs the "all" query for global roles, otherwise the farm-scoped query (empty-safe). */
    public <T> List<T> scoped(Supplier<List<T>> all, Function<List<Long>, List<T>> byFarmIds) {
        User u = currentUser();
        if (seesAllFarms(u)) return all.get();
        List<Long> ids = visibleFarmIds(u);
        return ids.isEmpty() ? new ArrayList<>() : byFarmIds.apply(ids);
    }

    /** Farmer IDs whose financial/stock data the user may see; null means "all". */
    public List<Long> visibleOwnerIds(User u) {
        if (seesAllFarms(u)) return null;
        if (u.getRole() == Role.FARMER) return List.of(u.getId());
        List<Long> farmIds = visibleFarmIds(u);
        return farmIds.isEmpty() ? List.of() : farms.ownerIdsOf(farmIds);
    }

    public boolean canView(Farm farm) {
        User u = currentUser();
        return seesAllFarms(u) || isOwner(u, farm) || isManager(u, farm)
                || (u.getRole() == Role.FARM_WORKER && farmWorkers.existsByFarmIdAndWorkerIdAndActiveTrue(farm.getId(), u.getId()));
    }

    public boolean canManage(Farm farm) {
        User u = currentUser();
        return u.getRole() == Role.ADMIN || isOwner(u, farm) || isManager(u, farm);
    }

    public void requireView(Farm farm) { if (!canView(farm)) throw ApiException.forbidden(); }
    public void requireManage(Farm farm) { if (!canManage(farm)) throw ApiException.forbidden(); }
    public void requireView(Field field) { requireView(field.getFarm()); }
    public void requireManage(Field field) { requireManage(field.getFarm()); }

    /** Only the owner (or admin) may change ownership-level data such as deleting a farm. */
    public void requireOwner(Farm farm) {
        User u = currentUser();
        if (!(u.getRole() == Role.ADMIN || isOwner(u, farm))) throw ApiException.forbidden();
    }

    /** Owner-scoped records (inputs, products, finance). */
    public void requireOwnerData(User owner) {
        User u = currentUser();
        if (u.getRole() == Role.ADMIN || Objects.equals(u.getId(), owner.getId())) return;
        List<Long> owners = visibleOwnerIds(u);
        boolean manager = u.getRole() == Role.FARM_MANAGER && owners != null && owners.contains(owner.getId());
        if (!manager) throw ApiException.forbidden();
    }

    private boolean isOwner(User u, Farm f) { return f.getOwner() != null && Objects.equals(f.getOwner().getId(), u.getId()); }
    private boolean isManager(User u, Farm f) { return f.getManager() != null && Objects.equals(f.getManager().getId(), u.getId()); }
}
