package com.smartagri.service;

import com.smartagri.exception.ApiException;
import com.smartagri.model.DiseasePrediction;
import com.smartagri.model.Enums.Role;
import com.smartagri.model.User;
import com.smartagri.repository.DiseasePredictionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Bridges to the Python AI micro-service (ai-service/). The backend stores the image, forwards it,
 * and saves the prediction. Results are decision support only - never a confirmed diagnosis.
 */
@Service
public class AiService {
    private static final Logger log = LoggerFactory.getLogger(AiService.class);
    public static final String DISCLAIMER = "This AI result is an assistance tool, not a confirmed diagnosis. "
            + "Report the problem to an agricultural officer before applying any treatment.";

    private final RestClient client;
    private final String aiUrl;
    private final FileStorageService files;
    private final DiseasePredictionRepository predictions;
    private final AccessService access;
    private final SubscriptionService plans;

    public AiService(RestClient.Builder builder, @Value("${app.ai-service.url}") String aiUrl,
                     FileStorageService files, DiseasePredictionRepository predictions, AccessService access,
                     SubscriptionService plans) {
        this.plans = plans;
        this.client = builder.build();
        this.aiUrl = aiUrl;
        this.files = files;
        this.predictions = predictions;
        this.access = access;
    }

    @SuppressWarnings("unchecked")
    public DiseasePrediction predict(MultipartFile image, Long reportId) {
        plans.checkAiLimit(access.currentUser());
        String stored = files.storeImage(image);
        var body = new LinkedMultiValueMap<String, Object>();
        body.add("file", new FileSystemResource(files.path(stored)));
        Map<String, Object> res;
        try {
            res = client.post().uri(aiUrl + "/predict").contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body).retrieve().body(Map.class);
        } catch (RestClientException e) {
            log.warn("AI service unreachable at {}: {}", aiUrl, e.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "The AI disease detection service is not running. Start it with: cd ai-service && python -m uvicorn main:app --port 8000");
        }
        if (res == null || res.get("predicted_class") == null) throw new ApiException(HttpStatus.BAD_GATEWAY, "Invalid response from AI service");

        DiseasePrediction p = new DiseasePrediction();
        p.setUser(access.currentUser());
        p.setReportId(reportId);
        p.setImagePath(stored);
        p.setPredictedClass(String.valueOf(res.get("predicted_class")));
        p.setConfidence(res.get("confidence") instanceof Number n ? n.doubleValue() : null);
        p.setGuidance(Objects.toString(res.get("guidance"), "") + "\n\n" + DISCLAIMER);
        p.setModelName(Objects.toString(res.get("model"), "unknown"));
        p.setSimulated(Boolean.TRUE.equals(res.get("simulated")));
        return predictions.save(p);
    }

    public List<DiseasePrediction> history() {
        User me = access.currentUser();
        if (me.getRole() == Role.ADMIN) return predictions.findAllByOrderByCreatedAtDesc();
        return predictions.findByUserIdOrderByCreatedAtDesc(me.getId());
    }

    public void requireImageAccess(String fileName) {
        history().stream().filter(p -> fileName.equals(p.getImagePath())).findFirst().orElseThrow(ApiException::forbidden);
    }

    public boolean isServiceUp() {
        try {
            client.get().uri(aiUrl + "/health").retrieve().toBodilessEntity();
            return true;
        } catch (RestClientException e) {
            return false;
        }
    }
}
