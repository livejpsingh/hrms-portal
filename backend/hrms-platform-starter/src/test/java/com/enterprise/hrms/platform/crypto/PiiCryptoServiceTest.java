package com.enterprise.hrms.platform.crypto;

import org.junit.jupiter.api.Test;

import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PiiCryptoServiceTest {

    @Test
    void shouldEncryptAndDecryptWithBase64RawAndSecretKey() throws Exception {
        byte[] raw32 = "0123456789abcdef0123456789abcdef".getBytes(StandardCharsets.UTF_8);
        String base64Key = Base64.getEncoder().encodeToString(raw32);

        PiiCryptoService base64Service = new PiiCryptoService(base64Key);
        String encrypted1 = base64Service.encrypt("ABCDE1234F");
        String encrypted2 = base64Service.encrypt("ABCDE1234F");
        assertThat(encrypted1).isNotEqualTo(encrypted2);
        assertThat(base64Service.decrypt(encrypted1)).isEqualTo("ABCDE1234F");
        assertThat(base64Service.decrypt(encrypted2)).isEqualTo("ABCDE1234F");

        PiiCryptoService rawService = new PiiCryptoService("vault-passphrase-not-base64!");
        String encRaw = rawService.encrypt("987654321012");
        assertThat(rawService.decrypt(encRaw)).isEqualTo("987654321012");

        PiiCryptoService shortBase64Service = new PiiCryptoService(Base64.getEncoder().encodeToString("short".getBytes(StandardCharsets.UTF_8)));
        assertThat(shortBase64Service.decrypt(shortBase64Service.encrypt("secret"))).isEqualTo("secret");

        KeyGenerator keyGen = KeyGenerator.getInstance("AES");
        keyGen.init(256);
        SecretKey secretKey = keyGen.generateKey();
        PiiCryptoService keyService = new PiiCryptoService(secretKey);
        assertThat(keyService.decrypt(keyService.encrypt("5000000"))).isEqualTo("5000000");
    }

    @Test
    void shouldHandleNullShortTamperedAndInvalidKeys() {
        PiiCryptoService service = new PiiCryptoService("test-secret-key-for-hrms");
        assertThat(service.encrypt(null)).isNull();
        assertThat(service.decrypt(null)).isNull();

        String tooShort = Base64.getEncoder().encodeToString(new byte[]{1, 2, 3});
        assertThatThrownBy(() -> service.decrypt(tooShort))
                .isInstanceOf(IllegalArgumentException.class);

        String encrypted = service.encrypt("sensitive");
        byte[] bytes = Base64.getDecoder().decode(encrypted);
        bytes[bytes.length - 1] ^= 0xFF;
        String tampered = Base64.getEncoder().encodeToString(bytes);
        assertThatThrownBy(() -> service.decrypt(tampered))
                .isInstanceOf(IllegalStateException.class);

        assertThatThrownBy(() -> new PiiCryptoService((String) null))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new PiiCryptoService("  "))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> PiiCryptoService.deriveKey("raw-key", "NO-SUCH-DIGEST"))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void shouldMaskPanAndBankAccount() {
        PiiCryptoService service = new PiiCryptoService("mask-test-key");

        assertThat(service.maskPan(null)).isNull();
        assertThat(service.maskPan("  ")).isEqualTo("  ");
        assertThat(service.maskPan("ABCD")).isEqualTo("****");
        assertThat(service.maskPan("ABCDE1234F")).isEqualTo("******234F");

        assertThat(service.maskBankAccount(null)).isNull();
        assertThat(service.maskBankAccount("")).isEmpty();
        assertThat(service.maskBankAccount("123")).isEqualTo("****");
        assertThat(service.maskBankAccount("123456789012")).isEqualTo("********9012");
    }
}
