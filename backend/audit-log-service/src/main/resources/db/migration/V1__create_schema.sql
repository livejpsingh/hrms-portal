CREATE TABLE audit_logs (
    audit_id uuid NOT NULL,
    action character varying(64) NOT NULL,
    actor_id character varying(64) NOT NULL,
    actor_roles character varying(256),
    correlation_id character varying(64),
    created_at timestamp(6) with time zone NOT NULL,
    diff_json text,
    entity_id character varying(64) NOT NULL,
    entity_type character varying(64) NOT NULL,
    service_name character varying(64) NOT NULL
);

ALTER TABLE ONLY audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (audit_id);
