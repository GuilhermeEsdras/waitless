package tech.esdras.waitless.queueing.application;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;
import tech.esdras.waitless.queueing.application.DisplayStore.DisplayState;
import tech.esdras.waitless.queueing.application.DisplayStore.PairedDisplay;
import tech.esdras.waitless.queueing.domain.PairingCode;
import tech.esdras.waitless.queueing.domain.QueueCode;

/**
 * TV boards. A TV starts a pairing and shows its code; staff of a queue type that code to bind the
 * TV to their queue. The TV's token only ever reads which queue to show, so it holds no staff
 * power, and it survives reloads because the TV keeps it in local storage.
 */
public final class Displays {

    public static final Duration PAIRING_TTL = Duration.ofMinutes(10);
    public static final int MAX_DISPLAYS_PER_QUEUE = 20;

    private final DisplayStore displays;
    private final QueueStore queues;
    private final QueueCommands commands;
    private final UnitOfWork unitOfWork;
    private final Tokens tokens;
    private final Clock clock;

    public Displays(
            DisplayStore displays,
            QueueStore queues,
            QueueCommands commands,
            UnitOfWork unitOfWork,
            Tokens tokens,
            Clock clock) {
        this.displays = displays;
        this.queues = queues;
        this.commands = commands;
        this.unitOfWork = unitOfWork;
        this.tokens = tokens;
        this.clock = clock;
    }

    public record Pairing(String token, PairingCode code, Instant expiresAt) {}

    /** A TV asks to be paired. Anyone may: the token it gets can do nothing until staff bind it. */
    public Pairing start() {
        var now = clock.instant();
        displays.deleteExpiredPairings(now);
        var token = tokens.randomSecret();
        var expiresAt = now.plus(PAIRING_TTL);
        for (int attempt = 0; attempt < 5; attempt++) {
            var code = PairingCode.random();
            if (displays.insertPending(UUID.randomUUID(), Tokens.hash(token), code, expiresAt)) {
                return new Pairing(token, code, expiresAt);
            }
        }
        throw new IllegalStateException("No free pairing code after 5 attempts");
    }

    /** What the TV holding this token should show. An expired pairing or an unpaired TV is not found. */
    public DisplayState current(@Nullable String token) {
        if (token == null || token.isBlank()) {
            throw notFound();
        }
        var now = clock.instant();
        var state = displays.findByToken(Tokens.hash(token.strip())).orElseThrow(Displays::notFound);
        if (state.queueCode() == null
                && state.pairingExpiresAt() != null
                && !state.pairingExpiresAt().isAfter(now)) {
            throw notFound();
        }
        if (state.queueCode() != null) {
            displays.touch(state.id(), now);
        }
        return state;
    }

    public PairedDisplay pair(QueueCode code, Staff staff, String rawPairingCode) {
        commands.requireStaff(code, staff);
        var pairingCode = PairingCode.parse(rawPairingCode);
        return unitOfWork.inTransaction(() -> {
            var queue = queues.findByCode(code).orElseThrow(Displays::queueNotFound);
            if (displays.countPaired(queue.id()) >= MAX_DISPLAYS_PER_QUEUE) {
                throw new DomainException(
                        ErrorCode.DISPLAY_LIMIT_REACHED, "This queue has " + MAX_DISPLAYS_PER_QUEUE + " TVs already");
            }
            var now = clock.instant();
            var id = displays.pair(pairingCode, queue.id(), now)
                    .orElseThrow(
                            () -> new DomainException(ErrorCode.PAIRING_CODE_INVALID, "No TV is showing that code"));
            return new PairedDisplay(id, now, null);
        });
    }

    public List<PairedDisplay> list(QueueCode code, Staff staff) {
        commands.requireStaff(code, staff);
        var queue = queues.findByCode(code).orElseThrow(Displays::queueNotFound);
        return displays.paired(queue.id());
    }

    public void unpair(QueueCode code, Staff staff, UUID displayId) {
        commands.requireStaff(code, staff);
        var queue = queues.findByCode(code).orElseThrow(Displays::queueNotFound);
        if (!displays.unpair(queue.id(), displayId)) {
            throw notFound();
        }
    }

    private static DomainException notFound() {
        return new DomainException(ErrorCode.DISPLAY_NOT_FOUND, "This TV is not paired");
    }

    private static DomainException queueNotFound() {
        return new DomainException(ErrorCode.QUEUE_NOT_FOUND, "Unknown queue code");
    }
}
