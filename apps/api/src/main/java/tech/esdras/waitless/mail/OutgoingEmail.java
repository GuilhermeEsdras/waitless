package tech.esdras.waitless.mail;

/** One email, ready to send: the same words as plain text and as HTML. */
public record OutgoingEmail(String to, String subject, String text, String html) {}
