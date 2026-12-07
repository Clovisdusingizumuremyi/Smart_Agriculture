package com.smartagri.model;

/** Phone number helpers for WhatsApp click-to-chat links (https://wa.me/{number}). */
public final class PhoneNumbers {
    /** Country code used for local numbers such as 0788123456 (Rwanda). */
    public static final String DEFAULT_COUNTRY_CODE = "250";

    private PhoneNumbers() {}

    /**
     * Converts a phone number to international digits without '+' or spaces, e.g.
     * "0788 123 456" -> "250788123456", "+250 788 123 456" -> "250788123456".
     * Returns null when the value cannot be a valid number.
     */
    public static String international(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String trimmed = raw.trim();
        String digits = trimmed.replaceAll("[^0-9]", "");
        if (trimmed.startsWith("+") || trimmed.startsWith("00")) {
            if (trimmed.startsWith("00")) digits = digits.substring(2);
        } else if (digits.startsWith("0")) {
            digits = DEFAULT_COUNTRY_CODE + digits.substring(1);
        } else if (digits.length() == 9) {
            digits = DEFAULT_COUNTRY_CODE + digits;
        }
        return digits.length() >= 10 && digits.length() <= 15 ? digits : null;
    }
}
