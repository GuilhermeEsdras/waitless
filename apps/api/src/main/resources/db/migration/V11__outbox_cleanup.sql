-- The outbox now deletes each event once Kafka has it. This clears the ones delivered before that.
delete from event_publication where completion_date is not null;
