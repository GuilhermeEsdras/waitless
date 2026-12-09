package tech.esdras.waitless.organizations.application;

import java.util.function.Supplier;

/** Runs a use case in one database transaction. */
public interface UnitOfWork {
    <T> T inTransaction(Supplier<T> work);
}
