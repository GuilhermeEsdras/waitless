/**
 * Outgoing email, shared by every module that writes to people: Resend's HTTP API in production,
 * plain SMTP (Mailpit) locally, one branded layout, and words from the web app's message files.
 */
@ApplicationModule(type = ApplicationModule.Type.OPEN)
package tech.esdras.waitless.mail;

import org.springframework.modulith.ApplicationModule;
