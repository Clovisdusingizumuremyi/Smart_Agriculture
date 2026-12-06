package com.smartagri.controller;

import com.smartagri.dto.Requests.*;
import com.smartagri.model.*;
import com.smartagri.service.HarvestService;
import com.smartagri.service.MarketService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class MarketController {
    private final MarketService market;
    private final HarvestService harvests;

    public MarketController(MarketService market, HarvestService harvests) {
        this.market = market;
        this.harvests = harvests;
    }

    // ----- Harvests -----
    @GetMapping("/harvests")
    @PreAuthorize("!hasRole('BUYER')")
    public List<HarvestRecord> harvests() { return harvests.list(); }

    @PostMapping("/harvests")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER','FARM_MANAGER')")
    @ResponseStatus(HttpStatus.CREATED)
    public HarvestRecord createHarvest(@Valid @RequestBody HarvestRequest req) { return harvests.create(req); }

    @PutMapping("/harvests/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER','FARM_MANAGER')")
    public HarvestRecord updateHarvest(@PathVariable Long id, @Valid @RequestBody HarvestRequest req) { return harvests.update(id, req); }

    @DeleteMapping("/harvests/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER','FARM_MANAGER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteHarvest(@PathVariable Long id) { harvests.delete(id); }

    @GetMapping("/harvests/report")
    @PreAuthorize("!hasRole('BUYER')")
    public Map<String, Object> harvestReport() { return harvests.report(); }

    // ----- Products -----
    @GetMapping("/products/market")
    public List<Product> marketplace() { return market.marketplace(); }

    @GetMapping("/products")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public List<Product> myProducts() { return market.myProducts(); }

    @PostMapping("/products")
    @PreAuthorize("hasRole('FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public Product createProduct(@Valid @RequestBody ProductRequest req) { return market.createProduct(req); }

    @PutMapping("/products/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public Product updateProduct(@PathVariable Long id, @Valid @RequestBody ProductRequest req) { return market.updateProduct(id, req); }

    @DeleteMapping("/products/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProduct(@PathVariable Long id) { market.deleteProduct(id); }

    // ----- Orders -----
    @GetMapping("/orders")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER','BUYER')")
    public List<PurchaseOrder> orders() { return market.orders(); }

    @PostMapping("/orders")
    @PreAuthorize("hasRole('BUYER')")
    @ResponseStatus(HttpStatus.CREATED)
    public PurchaseOrder placeOrder(@Valid @RequestBody OrderRequest req) { return market.placeOrder(req); }

    @PatchMapping("/orders/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER','BUYER')")
    public PurchaseOrder status(@PathVariable Long id, @Valid @RequestBody OrderStatusRequest req) { return market.changeStatus(id, req); }

    // ----- Sales -----
    @GetMapping("/sales")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    public List<Sale> sales() { return market.sales(); }

    @PostMapping("/sales")
    @PreAuthorize("hasRole('FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public Sale recordSale(@Valid @RequestBody SaleRequest req) { return market.recordSale(req); }

    @DeleteMapping("/sales/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FARMER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSale(@PathVariable Long id) { market.deleteSale(id); }
}
