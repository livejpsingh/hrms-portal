# 04 — Architecture Decision Record (ADR-001): Apache Kafka vs RabbitMQ

**Last Updated:** 2026-12-29

- **Status**: Accepted
- **Requirements Addressed**: `NFR-02` (500k payroll < 30 mins), `NFR-05` (Transactional Outbox & Idempotency), `NFR-09` (DLQ & Resilience), `FR-15` (Immutable Audit Replayability)
- **Context**: Production-grade IT Services HRMS Portal (1M+ identities, 500k+ monthly payroll runs, massive campus hiring spikes, Form 16 bulk generation, external BGV webhook bursts, and mandatory immutable audit logging).

---

## 1. The Throughput & Bottleneck Problem

In an IT Services enterprise (TCS/HCL/Wipro scale), traffic is **not uniform**—it exhibits extreme bursty workloads:
1. **Monthly Payroll & Form 16 Release**: 500,000+ salary computations, PDF generations, and email/push notifications triggered within a 30-minute window.
2. **Campus Hiring & BGV Webhooks**: 50,000+ candidate applications and concurrent asynchronous BGV report callbacks hitting the gateway simultaneously.
3. **Attendance / Timesheet Cutoffs**: 200,000+ employees submitting timesheets at 6:00 PM Friday or month-end.
4. **Cross-Cutting Audit & Cache Invalidation**: Every state mutation must be captured by `audit-log-service` and `cache-management-service` without slowing down user-facing APIs.

If handled synchronously via REST/Dapr service invocation, database connection pools saturate, latency spikes above SLA, and cascading timeouts occur.

---

## 2. Evaluation: Apache Kafka vs RabbitMQ

| Criteria | Apache Kafka (Chosen) | RabbitMQ |
| :--- | :--- | :--- |
| **Throughput at Scale** | **Millions of msgs/sec** via sequential disk I/O, zero-copy (`sendfile`), and horizontal partition scaling. | ~20k–50k msgs/sec per broker; degrades significantly when queues grow large (memory pressure / paging to disk). |
| **Backpressure & Buffering** | **Pull-based consumers** control their own pace. If `notification-pdf-service` slows down during Form 16 generation, Kafka buffers millions of events safely on disk without crashing. | **Push-based** (with prefetch). Deep queues cause Erlang VM memory alarms and publisher throttling. |
| **Event Replay & Auditability** | **Immutable commit log** with configurable retention (7–30 days or compacted). Failed payroll or audit consumers can rewind offsets and replay events. | Messages are **deleted once acknowledged**. Replaying historical events requires custom dead-letter or external storage workarounds. |
| **Fan-Out to Multiple Services** | **Native Consumer Groups**: `payroll.computed` is read independently by `notification-pdf-service`, `audit-log-service`, and `analytics-service` with zero message duplication. | Requires exchange-to-queue bindings per consumer; copies messages into each queue, multiplying memory/disk usage. |
| **Ordering Guarantees** | **Strict ordering per partition key** (e.g., `employee_id` or `application_id` ensures `offer.issued` -> `joining.completed` -> `payroll.started` stay ordered). | Ordering breaks when multiple competing consumers read from the same queue or when messages are requeued. |
| **Dapr Integration** | First-class `pubsub.kafka` component with consumer groups, TLS/SASL, and dead-letter topic routing. | Supported (`pubsub.rabbitmq`), but lacks Kafka's log-compaction and partition-key scaling semantics. |

---

## 3. Decision

**Choose Apache Kafka** (accessed via **Dapr Pub/Sub `pubsub.kafka`**) as the unified event-streaming backbone for the HRMS Portal.

> **Why not RabbitMQ?** RabbitMQ excels at complex routing (topic/header exchanges) and per-message TTL/priority queues for low-to-medium volume task queues. However, for an HRMS handling **hundreds of thousands of payroll/Form 16 events, bursty BGV/timesheet traffic, multi-service fan-out, and strict audit replayability**, RabbitMQ's push model and destructive reads become an operational bottleneck. Kafka handles both **high-throughput streaming** and **reliable async task distribution** cleanly.

---

## 4. Production Kafka Design Patterns Used in HRMS

1. **Partitioning Strategy**:
   - `hrms.payroll.compute` (32 partitions, key = `employee_id`) -> Enables 32 parallel worker instances using JDK 25 Virtual Threads.
   - `hrms.bgv.events` (16 partitions, key = `application_id`) -> Guarantees ordered state transitions per candidate.
   - `hrms.audit.events` (32 partitions, key = `tenant_id` or `entity_id`) -> Absorbs all domain mutations without impacting API latency.
2. **Transactional Outbox Pattern**:
   - Services write domain changes + an `outbox_events` row in the **same PostgreSQL transaction**. A lightweight outbox relay (or Debezium CDC) publishes to Kafka, guaranteeing **at-least-once delivery** with zero dual-write data loss.
3. **Idempotent Consumers & Dead Letter Queues (DLQ)**:
   - Every event carries a `event_id` (UUID). Consumers track processed `event_id`s to guarantee **exactly-once business effect**.
   - Poison pills (e.g., malformed BGV webhook payload) are routed after 3 exponential retries to `<topic>.dlq` for ops inspection and replay.
