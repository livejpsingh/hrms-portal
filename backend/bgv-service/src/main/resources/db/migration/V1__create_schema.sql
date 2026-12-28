CREATE TABLE bgv_case (
    id uuid NOT NULL,
    application_id character varying(64) NOT NULL,
    bgv_case_id character varying(64) NOT NULL,
    completed_at timestamp(6) with time zone,
    created_at timestamp(6) with time zone NOT NULL,
    overall_status character varying(32) NOT NULL,
    updated_at timestamp(6) with time zone NOT NULL,
    vendor_code character varying(64) NOT NULL
);

CREATE TABLE bgv_report_item (
    id uuid NOT NULL,
    bgv_case_id character varying(64) NOT NULL,
    check_type character varying(48) NOT NULL,
    doc_id character varying(64),
    sha256 character varying(128),
    status character varying(32) NOT NULL,
    updated_at timestamp(6) with time zone NOT NULL
);

ALTER TABLE ONLY bgv_case
    ADD CONSTRAINT bgv_case_pkey PRIMARY KEY (id);

ALTER TABLE ONLY bgv_report_item
    ADD CONSTRAINT bgv_report_item_pkey PRIMARY KEY (id);

ALTER TABLE ONLY bgv_case
    ADD CONSTRAINT uk1ekomneeqd2fa5le5q49tvh10 UNIQUE (bgv_case_id);

ALTER TABLE ONLY bgv_case
    ADD CONSTRAINT ukpna2rali6nquwo7y6hbirvc5w UNIQUE (application_id);
