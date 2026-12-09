/**
 * The API's error contract, shared by every module: one list of stable codes, answered as
 * RFC 9457 problem details. {@link tech.esdras.waitless.errors.ErrorCode} and
 * {@link tech.esdras.waitless.errors.DomainException} are framework-free, so domains may use them.
 */
@ApplicationModule(type = ApplicationModule.Type.OPEN)
package tech.esdras.waitless.errors;

import org.springframework.modulith.ApplicationModule;
