CREATE TABLE pre_onboarding_risk_audit (
    id uuid NOT NULL,
    application_id character varying(64) NOT NULL,
    audit_status character varying(48) NOT NULL,
    bgv_overall_status character varying(32) NOT NULL,
    candidate_name character varying(160) NOT NULL,
    checker_user character varying(64),
    cooling_off_flag boolean NOT NULL,
    created_at timestamp(6) with time zone NOT NULL,
    duplicate_pan_flag boolean NOT NULL,
    jd_match_score integer NOT NULL,
    justification character varying(1024),
    maker_user character varying(64),
    requisition_id character varying(64) NOT NULL,
    risk_level character varying(32) NOT NULL,
    updated_at timestamp(6) with time zone NOT NULL
);

ALTER TABLE ONLY pre_onboarding_risk_audit
    ADD CONSTRAINT pre_onboarding_risk_audit_pkey PRIMARY KEY (id);

ALTER TABLE ONLY pre_onboarding_risk_audit
    ADD CONSTRAINT ukn857uq9y5exi8c0twcam5br6n UNIQUE (application_id);
