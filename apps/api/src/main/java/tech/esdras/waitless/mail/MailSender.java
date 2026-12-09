package tech.esdras.waitless.mail;

/** Sends an email. Resend in production, Mailpit when running locally, an in-memory list in tests. */
public interface MailSender {

    void send(OutgoingEmail email);
}
