package com.smartagri;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Integration tests against the full Spring context with the in-memory H2 database and
 * fictional demo data. Covers authentication, role-based access control, validation and
 * key business rules (test cases TC-01 ... TC-12 in docs/TESTING.md).
 */
@SpringBootTest(properties = {"app.scheduler.enabled=false", "app.jwt.secret=test-secret-test-secret-test-secret-123"})
@AutoConfigureMockMvc
@ActiveProfiles("h2")
class ApiIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    private String token(String user) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + user + "@smartagri.rw\",\"password\":\"Password@123\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + json.readTree(body).get("token").asText();
    }

    @Test // TC-01
    void loginSucceedsWithValidCredentials() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"farmer@smartagri.rw\",\"password\":\"Password@123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token", not(emptyString())))
                .andExpect(jsonPath("$.user.role").value("FARMER"))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());
    }

    @Test // TC-02
    void loginFailsWithWrongPassword() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"farmer@smartagri.rw\",\"password\":\"wrong-password\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test // TC-03
    void protectedEndpointRequiresToken() throws Exception {
        mvc.perform(get("/api/farms")).andExpect(status().isUnauthorized());
    }

    @Test // TC-04
    void cannotSelfRegisterAsAdmin() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"X\",\"email\":\"x@test.rw\",\"password\":\"Password@123\",\"role\":\"ADMIN\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test // TC-05
    void registrationValidatesInput() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"\",\"email\":\"not-an-email\",\"password\":\"123\",\"role\":\"FARMER\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.email").exists())
                .andExpect(jsonPath("$.fieldErrors.password").exists());
    }

    @Test // TC-06
    void farmerCannotAccessAdminEndpoints() throws Exception {
        mvc.perform(get("/api/users").header("Authorization", token("farmer"))).andExpect(status().isForbidden());
    }

    @Test // TC-07
    void buyerCannotSeeFarms() throws Exception {
        mvc.perform(get("/api/farms").header("Authorization", token("buyer"))).andExpect(status().isForbidden());
    }

    @Test // TC-08
    void farmerSeesOnlyOwnFarms() throws Exception {
        mvc.perform(get("/api/farms").header("Authorization", token("farmer2")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].owner.email", everyItem(is("farmer2@smartagri.rw"))))
                .andExpect(jsonPath("$[*].name", hasItem("Rwasave Gardens")));
    }

    @Test // TC-09
    void fieldAreaCannotExceedFarmSize() throws Exception {
        mvc.perform(post("/api/fields").header("Authorization", token("farmer")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"farmId\":1,\"name\":\"Huge\",\"areaHectares\":500}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("exceed")));
    }

    @Test // TC-10
    void iotRejectsInvalidApiKey() throws Exception {
        mvc.perform(post("/api/iot/readings").header("X-API-KEY", "wrong").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"deviceId\":\"ESP32-GV-001\",\"moisture\":20}"))
                .andExpect(status().isUnauthorized());
    }

    @Test // TC-11
    void lowMoistureReadingCreatesAlert() throws Exception {
        String farmer = token("farmer");
        String sensors = mvc.perform(get("/api/sensors").header("Authorization", farmer)).andReturn().getResponse().getContentAsString();
        JsonNode s = json.readTree(sensors).get(0);
        String key = s.get("apiKey").asText();
        String device = s.get("deviceId").asText();
        // first a high reading (above threshold), then a low one -> downward crossing triggers alert
        mvc.perform(post("/api/iot/readings").header("X-API-KEY", key).contentType(MediaType.APPLICATION_JSON)
                .content("{\"deviceId\":\"" + device + "\",\"moisture\":80}")).andExpect(status().isCreated());
        mvc.perform(post("/api/iot/readings").header("X-API-KEY", key).contentType(MediaType.APPLICATION_JSON)
                .content("{\"deviceId\":\"" + device + "\",\"moisture\":5}")).andExpect(status().isCreated());
        mvc.perform(get("/api/notifications").header("Authorization", farmer))
                .andExpect(jsonPath("$[*].title", hasItem("Low soil moisture alert")));
    }

    @Test // TC-12
    void applicationCannotExceedStock() throws Exception {
        mvc.perform(post("/api/inputs/applications").header("Authorization", token("farmer")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"inputId\":1,\"fieldId\":1,\"applicationDate\":\"2026-01-01\",\"quantity\":999999}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Insufficient stock")));
    }

    @Test // TC-13
    void financeProfitEqualsRevenueMinusExpenses() throws Exception {
        String body = mvc.perform(get("/api/finance/summary").header("Authorization", token("farmer")))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        JsonNode n = json.readTree(body);
        org.junit.jupiter.api.Assertions.assertEquals(
                n.get("totalRevenue").decimalValue().subtract(n.get("totalExpenses").decimalValue()).compareTo(n.get("profit").decimalValue()), 0);
    }

    // ------------------------------------------------------------------ 3-role restructuring & business model
    @Test // TC-14
    void retiredRolesCannotRegister() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"X\",\"email\":\"m@test.rw\",\"password\":\"Password@123\",\"phone\":\"0788000111\",\"location\":\"Musanze\",\"role\":\"FARM_MANAGER\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test // TC-15
    void loginReturnsRoleDashboardAndAcceptsPhone() throws Exception {
        String phone = json.readTree(mvc.perform(get("/api/auth/me").header("Authorization", token("buyer")))
                .andReturn().getResponse().getContentAsString()).get("phone").asText();
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + phone + "\",\"password\":\"Password@123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("BUYER"))
                .andExpect(jsonPath("$.dashboard").value("/buyer/dashboard"));
    }

    @Test // TC-16
    void onlyAdminReachesAdminApis() throws Exception {
        mvc.perform(get("/api/admin/revenue").header("Authorization", token("farmer"))).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/revenue").header("Authorization", token("buyer"))).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/revenue").header("Authorization", token("admin"))).andExpect(status().isOk());
        mvc.perform(get("/api/dashboard").header("Authorization", token("admin")))
                .andExpect(jsonPath("$.totalBuyers").exists()).andExpect(jsonPath("$.platformRevenue").exists());
    }

    @Test // TC-17
    void buyerCannotUseFarmerApis() throws Exception {
        String b = token("buyer");
        mvc.perform(get("/api/plantings").header("Authorization", b)).andExpect(status().isForbidden());
        mvc.perform(get("/api/expenses").header("Authorization", b)).andExpect(status().isForbidden());
        mvc.perform(get("/api/irrigation/schedules").header("Authorization", b)).andExpect(status().isForbidden());
    }

    @Test // TC-18
    void cartCheckoutPaymentAndCommissionFlow() throws Exception {
        String buyer = token("buyer"), farmer = token("farmer");
        JsonNode products = json.readTree(mvc.perform(get("/api/products/market").header("Authorization", buyer))
                .andReturn().getResponse().getContentAsString());
        long productId = -1;
        for (JsonNode p : products) if (p.get("farmer").get("fullName").asText().equals("Jean Habimana")) { productId = p.get("id").asLong(); break; }
        String checkout = mvc.perform(post("/api/orders/checkout").header("Authorization", buyer).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"productId\":" + productId + ",\"quantity\":10}],\"paymentMethod\":\"MOBILE_MONEY\",\"deliveryAddress\":\"Kigali\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$[0].status").value("PENDING"))
                .andExpect(jsonPath("$[0].commissionAmount").isNumber())
                .andReturn().getResponse().getContentAsString();
        long orderId = json.readTree(checkout).get(0).get("id").asLong();
        // cannot pay before acceptance
        mvc.perform(post("/api/orders/" + orderId + "/pay").header("Authorization", buyer).contentType(MediaType.APPLICATION_JSON)
                .content("{\"method\":\"MOBILE_MONEY\"}")).andExpect(status().isBadRequest());
        mvc.perform(patch("/api/orders/" + orderId + "/status").header("Authorization", farmer).contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"ACCEPTED\"}")).andExpect(status().isOk());
        // cannot complete before payment
        mvc.perform(patch("/api/orders/" + orderId + "/status").header("Authorization", farmer).contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"COMPLETED\"}")).andExpect(status().isBadRequest());
        mvc.perform(post("/api/orders/" + orderId + "/pay").header("Authorization", buyer).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"method\":\"MOBILE_MONEY\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.payment.simulated").value(true))
                .andExpect(jsonPath("$.payment.provider").value("SIMULATED"))
                .andExpect(jsonPath("$.order.paymentStatus").value("PAID"));
        mvc.perform(patch("/api/orders/" + orderId + "/status").header("Authorization", farmer).contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"COMPLETED\"}")).andExpect(status().isOk());
        mvc.perform(get("/api/sales").header("Authorization", farmer))
                .andExpect(jsonPath("$[?(@.orderId == " + orderId + ")].commissionAmount").isNotEmpty());
        // another farmer cannot see this order
        mvc.perform(get("/api/orders/" + orderId).header("Authorization", token("farmer2"))).andExpect(status().isForbidden());
    }

    @Test // TC-19
    void freePlanLimitsFarms() throws Exception {
        String f2 = token("farmer2"); // Free plan, 1 farm in demo data, limit 2
        String body = "{\"name\":\"Plot %s\",\"location\":\"Huye\",\"sizeHectares\":1}";
        mvc.perform(post("/api/farms").header("Authorization", f2).contentType(MediaType.APPLICATION_JSON).content(body.formatted("B")))
                .andExpect(status().isCreated());
        mvc.perform(post("/api/farms").header("Authorization", f2).contentType(MediaType.APPLICATION_JSON).content(body.formatted("C")))
                .andExpect(status().isPaymentRequired())
                .andExpect(jsonPath("$.message", containsString("Upgrade to Premium")));
    }

    @Test // TC-20
    void suspendedUserCannotLogIn() throws Exception {
        String admin = token("admin");
        long id = json.readTree(mvc.perform(get("/api/auth/me").header("Authorization", token("buyer2")))
                .andReturn().getResponse().getContentAsString()).get("id").asLong();
        mvc.perform(patch("/api/users/" + id + "/suspend").header("Authorization", admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Test suspension\"}")).andExpect(status().isOk());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"buyer2@smartagri.rw\",\"password\":\"Password@123\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(patch("/api/users/" + id + "/reinstate").header("Authorization", admin)).andExpect(status().isOk());
    }

    @Test // TC-21
    void advisoryPublishedByAdminReadByFarmer() throws Exception {
        mvc.perform(post("/api/advisory").header("Authorization", token("farmer")).contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"x\",\"category\":\"GENERAL\",\"summary\":\"s\",\"content\":\"c\"}")).andExpect(status().isForbidden());
        mvc.perform(get("/api/advisory").header("Authorization", token("farmer"))).andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThan(0))));
        mvc.perform(get("/api/advisory").header("Authorization", token("buyer"))).andExpect(status().isForbidden());
    }
}
