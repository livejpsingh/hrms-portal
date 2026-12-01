package com.enterprise.hrms.platform.crypto;

import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Objects;

/**
 * Vault-backed AES-256-GCM field-level PII encryption and log masking utility (HRMS-106).
 */
public class PiiCryptoService {

    private static final String AES_ALGORITHM = "AES";
    private static final String AES_GCM_TRANSFORMATION = "AES/GCM/NoPadding";
    private static final int GCM_IV_LENGTH_BYTES = 12;
    private static final int GCM_TAG_LENGTH_BITS = 128;
    private static final int AES_256_KEY_BYTES = 32;

    private final SecretKey secretKey;
    private final SecureRandom secureRandom;

    public PiiCryptoService(String configuredKey) {
        this(deriveKey(configuredKey, "SHA-256"), new SecureRandom());
    }

    public PiiCryptoService(SecretKey secretKey) {
        this(secretKey, new SecureRandom());
    }

    PiiCryptoService(SecretKey secretKey, SecureRandom secureRandom) {
        this.secretKey = Objects.requireNonNull(secretKey, "secretKey must not be null");
        this.secureRandom = Objects.requireNonNull(secureRandom, "secureRandom must not be null");
    }

    static SecretKey deriveKey(String configuredKey, String digestAlgorithm) {
        if (configuredKey == null || configuredKey.isBlank()) {
            throw new IllegalArgumentException("PII encryption key must not be blank");
        }
        try {
            byte[] decoded = Base64.getDecoder().decode(configuredKey);
            if (decoded.length == AES_256_KEY_BYTES) {
                return new SecretKeySpec(decoded, AES_ALGORITHM);
            }
        } catch (IllegalArgumentException ignored) {
            // Treat non-Base64 strings as raw passphrase material and hash to 256 bits.
        }
        try {
            MessageDigest digest = MessageDigest.getInstance(digestAlgorithm);
            byte[] keyBytes = digest.digest(configuredKey.getBytes(StandardCharsets.UTF_8));
            return new SecretKeySpec(keyBytes, AES_ALGORITHM);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("Unsupported digest algorithm: " + digestAlgorithm, ex);
        }
    }

    /**
     * Encrypts plaintext using AES-256-GCM with a random 12-byte IV.
     *
     * @param plaintext sensitive value to encrypt
     * @return Base64-encoded {@code IV || ciphertext || tag}, or {@code null} if input is {@code null}
     */
    public String encrypt(String plaintext) {
        if (plaintext == null) {
            return null;
        }
        byte[] iv = new byte[GCM_IV_LENGTH_BYTES];
        secureRandom.nextBytes(iv);
        byte[] cipherBytes = runCipher(Cipher.ENCRYPT_MODE, iv, plaintext.getBytes(StandardCharsets.UTF_8));
        ByteBuffer buffer = ByteBuffer.allocate(iv.length + cipherBytes.length);
        buffer.put(iv);
        buffer.put(cipherBytes);
        return Base64.getEncoder().encodeToString(buffer.array());
    }

    /**
     * Decrypts a Base64-encoded {@code IV || ciphertext || tag} payload.
     *
     * @param encryptedBase64 Base64-encoded ciphertext
     * @return decrypted UTF-8 plaintext, or {@code null} if input is {@code null}
     */
    public String decrypt(String encryptedBase64) {
        if (encryptedBase64 == null) {
            return null;
        }
        byte[] combined = Base64.getDecoder().decode(encryptedBase64);
        if (combined.length <= GCM_IV_LENGTH_BYTES) {
            throw new IllegalArgumentException("Encrypted payload is too short");
        }
        byte[] iv = new byte[GCM_IV_LENGTH_BYTES];
        byte[] cipherBytes = new byte[combined.length - GCM_IV_LENGTH_BYTES];
        ByteBuffer buffer = ByteBuffer.wrap(combined);
        buffer.get(iv);
        buffer.get(cipherBytes);
        byte[] plainBytes = runCipher(Cipher.DECRYPT_MODE, iv, cipherBytes);
        return new String(plainBytes, StandardCharsets.UTF_8);
    }

    private byte[] runCipher(int mode, byte[] iv, byte[] input) {
        try {
            Cipher cipher = Cipher.getInstance(AES_GCM_TRANSFORMATION);
            cipher.init(mode, secretKey, new GCMParameterSpec(GCM_TAG_LENGTH_BITS, iv));
            return cipher.doFinal(input);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("AES-256-GCM operation failed", ex);
        }
    }

    /**
     * Masks an Indian PAN number for safe logging (retains last 4 characters).
     *
     * @param pan PAN string
     * @return masked PAN string
     */
    public String maskPan(String pan) {
        return maskTrailing(pan);
    }

    /**
     * Masks a bank account number for safe logging (retains last 4 characters).
     *
     * @param accountNumber bank account number
     * @return masked bank account string
     */
    public String maskBankAccount(String accountNumber) {
        return maskTrailing(accountNumber);
    }

    private String maskTrailing(String value) {
        if (value == null || value.isBlank()) {
            return value;
        }
        String trimmed = value.trim();
        if (trimmed.length() <= 4) {
            return "****";
        }
        return "*".repeat(trimmed.length() - 4) + trimmed.substring(trimmed.length() - 4);
    }
}
