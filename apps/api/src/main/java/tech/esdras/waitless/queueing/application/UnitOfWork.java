package tech.esdras.waitless.queueing.application;

import java.util.function.Supplier;

/** Runs a use case in one database transaction, so the change and its event commit together. */
public interface UnitOfWork {
    <T> T inTransaction(Supplier<T> work);
}
