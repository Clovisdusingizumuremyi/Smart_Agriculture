package com.smartagri;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartagri.model.PhoneNumbers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Farmer-buyer direct communication feature (TC-P1 ... TC-P10 in docs/TESTING.md):
 * product publishing, marketplace visibility, product details, WhatsApp/e-mail contact, privacy and ownership.
 */
@SpringBootTest(properties = {"app.scheduler.enabled=false", "app.jwt.secret=test-secret-test-secret-test-secret-123"})
@AutoConfigureMockMvc
@ActiveProfiles("h2")
class ProductContactTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    private String token(String user) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + user + "@smartagri.rw\",\"password\":\"Password@123\"}")).andReturn().getResponse().getContentAsString();
        return "Bearer " + json.readTree(body).get("token").asText();
    }

    private static MockMultipartFile png() throws Exception {
        BufferedImage img = new BufferedImage(8, 8, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "png", out);
        return new MockMultipartFile("file", "leaf.png", "image/png", out.toByteArray());
    }

    private long createProduct(String farmer, String name) throws Exception {
        String body = mvc.perform(post("/api/products").header("Authorization", farmer).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"" + name + "\",\"category\":\"Vegetable\",\"unit\":\"bag\",\"quantityAvailable\":20,"
                                + "\"pricePerUnit\":15000,\"location\":\"Musanze\",\"description\":\"Fresh test produce\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.active").value(false)) // new products start as drafts
                .andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("id").asLong();
    }

    private JsonNode marketProduct(String buyer, long id) throws Exception {
        JsonNode list = json.readTree(mvc.perform(get("/api/products/market").header("Authorization", buyer)).andReturn().getResponse().getContentAsString());
        for (JsonNode p : list) if (p.get("id").asLong() == id) return p;
        return null;
    }

    @Test // TC-P1, TC-P2, TC-P3: publish -> appears in marketplace -> buyer opens details (view counted)
    void farmerPublishesAndBuyerSeesDetails() throws Exception {
        String farmer = token("farmer"), buyer = token("buyer");
        long id = createProduct(farmer, "Test Carrots");
        // publishing without a photo is refused with a clear message
        mvc.perform(patch("/api/products/" + id + "/publish").param("value", "true").header("Authorization", farmer))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message", containsString("at least one photo")));
        mvc.perform(multipart("/api/products/" + id + "/images").file(png()).header("Authorization", farmer))
                .andExpect(status().isOk()).andExpect(jsonPath("$.images", hasSize(1)));
        mvc.perform(patch("/api/products/" + id + "/publish").param("value", "true").header("Authorization", farmer))
                .andExpect(status().isOk()).andExpect(jsonPath("$.active").value(true));

        assertNotNull(marketProduct(buyer, id), "published product must appear in the marketplace");
        mvc.perform(get("/api/products/" + id).header("Authorization", buyer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Test Carrots"))
                .andExpect(jsonPath("$.description").value("Fresh test produce"))
                .andExpect(jsonPath("$.pricePerUnit").value(15000))
                .andExpect(jsonPath("$.unit").value("bag"))
                .andExpect(jsonPath("$.images", hasSize(1)))
                .andExpect(jsonPath("$.contact.farmerName").value("Jean Habimana"))
                .andExpect(jsonPath("$.viewCount").value(1));
        // the photo is publicly served (usable in <img> without a token)
        String image = json.readTree(mvc.perform(get("/api/products/" + id).header("Authorization", farmer))
                .andReturn().getResponse().getContentAsString()).get("images").get(0).asText();
        mvc.perform(get("/api/products/images/" + image)).andExpect(status().isOk()).andExpect(content().contentType("image/png"));
        mvc.perform(get("/api/products/images/00000000-0000-0000-0000-000000000000.jpg")).andExpect(status().isNotFound());
    }

    @Test // TC-P4, TC-P5, TC-P6: contact data belongs to the product owner; WhatsApp number in international format
    void contactUsesOwnersDetails() throws Exception {
        String buyer = token("buyer");
        JsonNode products = json.readTree(mvc.perform(get("/api/products/market").header("Authorization", buyer)).andReturn().getResponse().getContentAsString());
        boolean checkedFarmer1 = false, checkedFarmer2 = false;
        for (JsonNode p : products) {
            JsonNode c = p.get("contact");
            assertFalse(p.get("farmer").has("phone"), "raw phone must not be exposed");
            assertFalse(p.get("farmer").has("email"), "raw e-mail must not be exposed");
            if (c.get("farmerName").asText().equals("Jean Habimana")) {
                assertEquals("250788123456", c.get("whatsapp").asText());          // from "0788 123 456"
                assertEquals("greenvalley.farm@example.com", c.get("email").asText());
                checkedFarmer1 = true;
            }
            if (c.get("farmerName").asText().equals("Alice Uwase")) {
                assertEquals("250722654321", c.get("whatsapp").asText());          // from "+250 722 654 321"
                assertFalse(c.has("email"), "farmer 2 keeps the e-mail private");  // TC-P10 (privacy)
                checkedFarmer2 = true;
            }
        }
        assertTrue(checkedFarmer1 && checkedFarmer2);
    }

    @Test // TC-P7: availability updates; sold-out products leave normal marketplace searches
    void farmerUpdatesAvailability() throws Exception {
        String farmer = token("farmer"), buyer = token("buyer");
        long id = createProduct(farmer, "Test Cabbage");
        mvc.perform(multipart("/api/products/" + id + "/images").file(png()).header("Authorization", farmer)).andExpect(status().isOk());
        mvc.perform(patch("/api/products/" + id + "/publish").param("value", "true").header("Authorization", farmer)).andExpect(status().isOk());
        mvc.perform(patch("/api/products/" + id + "/availability").header("Authorization", farmer).contentType(MediaType.APPLICATION_JSON)
                .content("{\"availability\":\"SOLD_OUT\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.availability").value("SOLD_OUT"));
        assertNull(marketProduct(buyer, id));
        mvc.perform(patch("/api/products/" + id + "/availability").header("Authorization", farmer).contentType(MediaType.APPLICATION_JSON)
                .content("{\"availability\":\"LIMITED\",\"quantityAvailable\":3}")).andExpect(status().isOk());
        JsonNode p = marketProduct(buyer, id);
        assertNotNull(p);
        assertEquals("LIMITED", p.get("availability").asText());
        assertEquals(3, p.get("quantityAvailable").asInt());
    }

    @Test // TC-P8: a farmer cannot modify another farmer's products
    void farmerCannotModifyOthersProducts() throws Exception {
        String farmer = token("farmer"), other = token("farmer2");
        long id = createProduct(farmer, "Test Leeks");
        String body = "{\"name\":\"Hacked\",\"unit\":\"kg\",\"quantityAvailable\":1,\"pricePerUnit\":1}";
        mvc.perform(put("/api/products/" + id).header("Authorization", other).contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isForbidden());
        mvc.perform(delete("/api/products/" + id).header("Authorization", other)).andExpect(status().isForbidden());
        mvc.perform(patch("/api/products/" + id + "/publish").param("value", "true").header("Authorization", other)).andExpect(status().isForbidden());
        mvc.perform(patch("/api/products/" + id + "/availability").header("Authorization", other).contentType(MediaType.APPLICATION_JSON)
                .content("{\"availability\":\"SOLD_OUT\"}")).andExpect(status().isForbidden());
        mvc.perform(multipart("/api/products/" + id + "/images").file(png()).header("Authorization", other)).andExpect(status().isForbidden());
        mvc.perform(post("/api/products").header("Authorization", token("buyer")).contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isForbidden());
    }

    @Test // TC-P9: unpublished products are hidden from buyers (list and direct link) but visible to the owner
    void unpublishedProductsHidden() throws Exception {
        String farmer = token("farmer"), buyer = token("buyer");
        long id = createProduct(farmer, "Test Draft Peppers");
        assertNull(marketProduct(buyer, id));
        mvc.perform(get("/api/products/" + id).header("Authorization", buyer)).andExpect(status().isNotFound());
        mvc.perform(get("/api/products/" + id).header("Authorization", farmer)).andExpect(status().isOk())
                .andExpect(jsonPath("$.contact").doesNotExist()); // no contact options for unpublished products
    }

    @Test // TC-P10: privacy settings are respected immediately
    void privacySettingsRespected() throws Exception {
        String farmer = token("farmer"), buyer = token("buyer");
        String profile = "{\"fullName\":\"Jean Habimana\",\"phone\":\"0788552600\",\"location\":\"Musanze\",\"showWhatsapp\":%s,\"showEmail\":true}";
        mvc.perform(put("/api/auth/profile").header("Authorization", farmer).contentType(MediaType.APPLICATION_JSON).content(profile.formatted("false")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.showWhatsapp").value(false));
        JsonNode list = json.readTree(mvc.perform(get("/api/products/market").header("Authorization", buyer)).andReturn().getResponse().getContentAsString());
        for (JsonNode p : list) {
            if (p.get("contact").get("farmerName").asText().equals("Jean Habimana")) assertFalse(p.get("contact").has("whatsapp"));
        }
        mvc.perform(put("/api/auth/profile").header("Authorization", farmer).contentType(MediaType.APPLICATION_JSON).content(profile.formatted("true")))
                .andExpect(status().isOk());
        // invalid contact details are rejected
        mvc.perform(put("/api/auth/profile").header("Authorization", farmer).contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Jean Habimana\",\"whatsappNumber\":\"abc\",\"contactEmail\":\"not-an-email\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.whatsappNumber").exists())
                .andExpect(jsonPath("$.fieldErrors.contactEmail").exists());
    }

    @Test // unit: WhatsApp number normalisation for wa.me links
    void phoneNumbersAreInternational() {
        assertEquals("250788123456", PhoneNumbers.international("0788 123 456"));
        assertEquals("250788123456", PhoneNumbers.international("+250 788-123-456"));
        assertEquals("250788123456", PhoneNumbers.international("788123456"));
        assertEquals("254712345678", PhoneNumbers.international("00254712345678"));
        assertNull(PhoneNumbers.international("12345"));
        assertNull(PhoneNumbers.international(" "));
    }

    @Test // TC-P11: buyer's cart is visible to the product's farmer (and only to that farmer); checkout empties it
    void farmerSeesProductsInBuyersCarts() throws Exception {
        String buyer = token("buyer"), farmer = token("farmer"), other = token("farmer2");
        long id = createProduct(farmer, "Test Sweet Potatoes");
        mvc.perform(multipart("/api/products/" + id + "/images").file(png()).header("Authorization", farmer)).andExpect(status().isOk());
        mvc.perform(patch("/api/products/" + id + "/publish").param("value", "true").header("Authorization", farmer)).andExpect(status().isOk());

        mvc.perform(put("/api/cart/items").header("Authorization", buyer).contentType(MediaType.APPLICATION_JSON)
                .content("{\"productId\":" + id + ",\"quantity\":4}")).andExpect(status().isOk()).andExpect(jsonPath("$.quantity").value(4));
        mvc.perform(get("/api/cart").header("Authorization", buyer)).andExpect(jsonPath("$[*].product.id", hasItem((int) id)));

        // the owner sees the buyer and quantity
        mvc.perform(get("/api/products/cart-interest").header("Authorization", farmer))
                .andExpect(jsonPath("$[?(@.productId == " + id + ")].buyerCount").value(1))
                .andExpect(jsonPath("$[?(@.productId == " + id + ")].buyers[0].buyerName").value("Kigali Fresh Foods Ltd"))
                .andExpect(jsonPath("$[?(@.productId == " + id + ")].buyers[0].quantity").value(4.0));
        mvc.perform(get("/api/notifications").header("Authorization", farmer)).andExpect(jsonPath("$[*].title", hasItem("Product added to a cart")));
        // another farmer does not see it; buyers cannot read cart interest
        String otherView = mvc.perform(get("/api/products/cart-interest").header("Authorization", other)).andReturn().getResponse().getContentAsString();
        assertFalse(otherView.contains("Test Sweet Potatoes"));
        mvc.perform(get("/api/products/cart-interest").header("Authorization", buyer)).andExpect(status().isForbidden());
        mvc.perform(get("/api/cart").header("Authorization", farmer)).andExpect(status().isForbidden());

        // checkout removes ordered products from the cart, and the farmer no longer sees them as "in cart"
        mvc.perform(post("/api/orders/checkout").header("Authorization", buyer).contentType(MediaType.APPLICATION_JSON)
                .content("{\"items\":[{\"productId\":" + id + ",\"quantity\":4}],\"paymentMethod\":\"CASH_ON_DELIVERY\",\"deliveryAddress\":\"Kigali\"}"))
                .andExpect(status().isCreated());
        String after = mvc.perform(get("/api/products/cart-interest").header("Authorization", farmer)).andReturn().getResponse().getContentAsString();
        assertFalse(after.contains("Test Sweet Potatoes"));
    }

    @Test // TC-P12: finance summary states profit or loss and splits revenue
    void financeShowsProfitOrLoss() throws Exception {
        String farmer = token("farmer");
        String body = mvc.perform(get("/api/finance/summary").header("Authorization", farmer)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode n = json.readTree(body);
        java.math.BigDecimal profit = n.get("profit").decimalValue();
        assertEquals(profit.signum() > 0 ? "PROFIT" : profit.signum() < 0 ? "LOSS" : "BREAK_EVEN", n.get("result").asText());
        assertEquals(0, n.get("marketplaceRevenue").decimalValue().add(n.get("directRevenue").decimalValue()).compareTo(n.get("totalRevenue").decimalValue()));
        assertEquals(0, n.get("recordedExpenses").decimalValue().add(n.get("marketplaceCommissions").decimalValue()).compareTo(n.get("totalExpenses").decimalValue()));
    }
}
