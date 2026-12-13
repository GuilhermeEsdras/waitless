package tech.esdras.waitless.queueing.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import tech.esdras.waitless.errors.DomainException;

class ValueObjectsTest {

    @Test
    void ticketNumbersPadToThreeDigitsAndRoundTrip() {
        assertThat(new TicketNumber('A', 42).label()).isEqualTo("A042");
        assertThat(new TicketNumber('B', 1234).label()).isEqualTo("B1234");
        assertThat(TicketNumber.parse("a042")).isEqualTo(new TicketNumber('A', 42));
        assertThatThrownBy(() -> TicketNumber.parse("42")).isInstanceOf(DomainException.class);
    }

    @Test
    void queueCodesAreSixReadableCharacters() {
        for (int i = 0; i < 1000; i++) {
            assertThat(QueueCode.random().value()).matches("[A-HJKMNP-Z2-9]{6}");
        }
        assertThat(QueueCode.parse(" brb7k2 ").value()).isEqualTo("BRB7K2");
        assertThatThrownBy(() -> QueueCode.parse("../etc")).isInstanceOf(DomainException.class);
    }

    @Test
    void policyTrimsAndLimitsInput() {
        assertThat(QueuePolicy.name("  Haircut ")).isEqualTo("Haircut");
        assertThat(QueuePolicy.prefix(null)).isEqualTo('A');
        assertThat(QueuePolicy.firstName("  ")).isNull();
        assertThat(QueuePolicy.desks(java.util.List.of("  Chair 1 ", "chair 1", " ", "Table 2")))
                .containsExactly("Chair 1", "Table 2");
        assertThatThrownBy(() -> QueuePolicy.prefix("AB")).isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> QueuePolicy.name("x".repeat(61))).isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> QueuePolicy.desks(java.util.List.of("x".repeat(21))))
                .isInstanceOf(DomainException.class);
    }
}
