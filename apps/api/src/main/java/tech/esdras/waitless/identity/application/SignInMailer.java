package tech.esdras.waitless.identity.application;

import tech.esdras.waitless.identity.domain.Email;

/** Sends the sign-in link. Resend in production, Mailpit when running locally. */
public interface SignInMailer {

    void sendSignInLink(Email to, String link, Language language);

    /** The languages the emails are written in, as the web app names them. */
    enum Language {
        EN("en"),
        PT_BR("pt-BR");

        private final String tag;

        Language(String tag) {
            this.tag = tag;
        }

        public String tag() {
            return tag;
        }

        /** Unknown or missing tags fall back to English, the source language. */
        public static Language of(String tag) {
            for (Language language : values()) {
                if (language.tag.equalsIgnoreCase(tag)) {
                    return language;
                }
            }
            return EN;
        }
    }
}
