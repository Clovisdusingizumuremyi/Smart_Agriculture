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
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].name").value("Rwasave Gardens"));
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
}
