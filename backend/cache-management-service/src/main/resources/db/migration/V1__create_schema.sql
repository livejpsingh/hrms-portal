CREATE TABLE cache_policy (
    id uuid NOT NULL,
    created_at timestamp(6) with time zone NOT NULL,
    description character varying(512),
    eviction_strategy character varying(32) NOT NULL,
    l1_enabled boolean NOT NULL,
    max_entries bigint NOT NULL,
    namespace character varying(128) NOT NULL,
    pii_masked boolean NOT NULL,
    ttl_seconds bigint NOT NULL,
    updated_at timestamp(6) with time zone NOT NULL
);

ALTER TABLE ONLY cache_policy
    ADD CONSTRAINT cache_policy_pkey PRIMARY KEY (id);

ALTER TABLE ONLY cache_policy
    ADD CONSTRAINT ukfm63fn350pqimoe98vypr7tdv UNIQUE (namespace);
