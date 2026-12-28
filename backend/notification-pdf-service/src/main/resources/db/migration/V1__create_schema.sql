CREATE TABLE notification_record (
    id uuid NOT NULL,
    channel character varying(16) NOT NULL,
    read_at timestamp(6) with time zone,
    read_flag boolean NOT NULL,
    recipient character varying(256) NOT NULL,
    sent_at timestamp(6) with time zone,
    status character varying(16) NOT NULL,
    subject character varying(512) NOT NULL,
    template_code character varying(64) NOT NULL,
    CONSTRAINT notification_record_channel_check CHECK (((channel)::text = ANY ((ARRAY['EMAIL'::character varying, 'SMS'::character varying, 'IN_APP'::character varying])::text[]))),
    CONSTRAINT notification_record_status_check CHECK (((status)::text = ANY ((ARRAY['PENDING'::character varying, 'SENT'::character varying, 'FAILED'::character varying])::text[])))
);

ALTER TABLE ONLY notification_record
    ADD CONSTRAINT notification_record_pkey PRIMARY KEY (id);
