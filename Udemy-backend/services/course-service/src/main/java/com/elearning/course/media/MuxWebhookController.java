package com.elearning.course.media;

import java.util.Map;

import com.elearning.common.error.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.json.JsonMapper;

/** Public route, but only Mux can use it: the signature is checked on the raw body. */
@RestController
public class MuxWebhookController {

    private final MuxSignatureVerifier verifier;
    private final MuxWebhookService service;
    private final JsonMapper jsonMapper;

    MuxWebhookController(MuxSignatureVerifier verifier, MuxWebhookService service, JsonMapper jsonMapper) {
        this.verifier = verifier;
        this.service = service;
        this.jsonMapper = jsonMapper;
    }

    @PostMapping("/api/v1/webhooks/mux")
    @ResponseStatus(HttpStatus.OK)
    @SuppressWarnings("unchecked")
    public void receive(@RequestBody String body,
                        @RequestHeader(value = "Mux-Signature", required = false) String signature) {
        if (!verifier.verify(signature, body)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_SIGNATURE", "The webhook signature is not valid.");
        }
        service.handle(jsonMapper.readValue(body, Map.class));
    }
}
