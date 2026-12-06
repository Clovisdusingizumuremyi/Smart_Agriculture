package com.smartagri.service;

import com.smartagri.exception.ApiException;
import com.smartagri.model.Enums.Role;
import com.smartagri.model.Farm;
import com.smartagri.model.Field;
import com.smartagri.model.User;
import com.smartagri.repository.FarmRepository;
import com.smartagri.security.UserPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.function.Function;
import java.util.function.Supplier;

/**
 * Central data-ownership rules (row-level access control) for the three platform roles.
 * <ul>
 *   <li>ADMIN sees and may manage all farm data (platform supervision).</li>
 *   <li>FARMER sees and manages only the farms they own and the records under them.</li>
 *   <li>BUYER has no access to farm data (enforced here and with @PreAuthorize on the controllers).</li>
 * </ul>
 */
@Service
public class AccessService {
    private final FarmRepository farms;

    public AccessService(FarmRepository farms) { this.farms = farms; }

    public User currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal p)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        return p.getUser();
    }

    public boolean isAdmin(User u) { return u.getRole() == Role.ADMIN; }

    public boolean seesAllFarms(User u) { return isAdmin(u); }

    /** IDs of farms visible to the user. Only meaningful when {@link #seesAllFarms} is false. */
    public List<Long> visibleFarmIds(User u) {
        return u.getRole() == Role.FARMER ? farms.idsOwnedBy(u.getId()) : List.of();
    }

    /** Runs the "all" query for admins, otherwise the farm-scoped query (empty-safe). */
    public <T> List<T> scoped(Supplier<List<T>> all, Function<List<Long>, List<T>> byFarmIds) {
        User u = currentUser();
        if (seesAllFarms(u)) return all.get();
        List<Long> ids = visibleFarmIds(u);
        return ids.isEmpty() ? new ArrayList<>() : byFarmIds.apply(ids);
    }

    /** Farmer IDs whose stock/financial data the user may see; null means "all" (admin). */
    public List<Long> visibleOwnerIds(User u) {
        if (isAdmin(u)) return null;
        return u.getRole() == Role.FARMER ? List.of(u.getId()) : List.of();
    }

    public boolean canView(Farm farm) { return canManage(farm); }

    public boolean canManage(Farm farm) {
        User u = currentUser();
        return isAdmin(u) || (farm.getOwner() != null && Objects.equals(farm.getOwner().getId(), u.getId()));
    }

    public void requireView(Farm farm) { if (!canView(farm)) throw ApiException.forbidden(); }
    public void requireManage(Farm farm) { if (!canManage(farm)) throw ApiException.forbidden(); }
    public void requireView(Field field) { requireView(field.getFarm()); }
    public void requireManage(Field field) { requireManage(field.getFarm()); }
    public void requireOwner(Farm farm) { requireManage(farm); }

    /** Owner-scoped records (inputs, products, finance). */
    public void requireOwnerData(User owner) {
        User u = currentUser();
        if (!isAdmin(u) && !Objects.equals(u.getId(), owner.getId())) throw ApiException.forbidden();
    }
}
