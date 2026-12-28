CREATE TABLE legal_document (
    id uuid NOT NULL,
    application_id character varying(64) NOT NULL,
    created_at timestamp(6) with time zone NOT NULL,
    doc_id character varying(64) NOT NULL,
    doc_type character varying(64) NOT NULL,
    employee_id character varying(64),
    esign_status character varying(32) NOT NULL,
    minio_object_key character varying(256) NOT NULL,
    sha256_checksum character varying(128) NOT NULL,
    template_version character varying(32) NOT NULL,
    updated_at timestamp(6) with time zone NOT NULL,
    worm_locked boolean NOT NULL
);

ALTER TABLE ONLY legal_document
    ADD CONSTRAINT legal_document_pkey PRIMARY KEY (id);

ALTER TABLE ONLY legal_document
    ADD CONSTRAINT ukovxneewtqiwv4cf63chuovmxe UNIQUE (doc_id);
