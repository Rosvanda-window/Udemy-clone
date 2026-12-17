package com.elearning.payment.bakong;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import kh.gov.nbc.bakong_khqr.BakongKHQR;
import kh.gov.nbc.bakong_khqr.model.IndividualInfo;
import kh.gov.nbc.bakong_khqr.model.KHQRCurrency;
import kh.gov.nbc.bakong_khqr.model.KHQRData;
import kh.gov.nbc.bakong_khqr.model.KHQRResponse;

/**
 * Makes a REAL KHQR with the official NBC SDK. Any banking app in Cambodia can pay it.
 * The money goes to {@code BAKONG_ACCOUNT_ID}. Turn it on with {@code BAKONG_KHQR_GENERATOR=sdk}.
 */
@Component
@ConditionalOnProperty(name = "bakong.khqr-generator", havingValue = "sdk")
class SdkKhqrGenerator implements KhqrGenerator {

    private final String accountId;
    private final String merchantName;
    private final String merchantCity;
    private final Duration expiry;

    SdkKhqrGenerator(@Value("${bakong.account-id:}") String accountId,
                     @Value("${bakong.merchant-name}") String merchantName,
                     @Value("${bakong.merchant-city:Phnom Penh}") String merchantCity,
                     @Value("${payment.expiry-minutes:10}") long expiryMinutes) {
        if (accountId.isBlank() || accountId.startsWith("replace-me")) {
            throw new IllegalStateException(
                    "BAKONG_KHQR_GENERATOR=sdk needs a real BAKONG_ACCOUNT_ID (for example yourname@bank).");
        }
        this.accountId = accountId;
        this.merchantName = merchantName;
        this.merchantCity = merchantCity;
        // A little longer than the payment itself, so a payment made in the last second still counts.
        this.expiry = Duration.ofMinutes(expiryMinutes + 5);
    }

    @Override
    public String generate(String billNumber, BigDecimal amount) {
        IndividualInfo info = new IndividualInfo();
        info.setBakongAccountId(accountId);
        info.setMerchantName(merchantName);
        info.setMerchantCity(merchantCity);
        info.setCurrency(KHQRCurrency.USD);
        info.setAmount(amount.doubleValue());
        info.setBillNumber(billNumber);
        info.setExpirationTimestamp(Instant.now().plus(expiry).toEpochMilli());

        KHQRResponse<KHQRData> response = BakongKHQR.generateIndividual(info);
        if (response.getKHQRStatus().getCode() != 0 || response.getData() == null) {
            throw new IllegalStateException("The KHQR SDK refused the data: code "
                    + response.getKHQRStatus().getCode() + ", " + response.getKHQRStatus().getMessage());
        }
        return response.getData().getQr();
    }
}
