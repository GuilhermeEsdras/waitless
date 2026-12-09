package tech.esdras.waitless.organizations.application;

import tech.esdras.waitless.organizations.Role;

/** Emails an invite link. Its words come from the web app's message files, in the inviter's language. */
public interface InviteMailer {

    void sendInvite(String to, String link, String organizationName, String inviterName, Role role, String language);
}
