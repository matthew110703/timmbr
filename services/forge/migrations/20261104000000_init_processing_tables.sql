-- HISTORICAL REFERENCE SNAPSHOT ONLY (ADR-0004)
-- Single source of truth for PostgreSQL DDL is `services/core/prisma/migrations/`.
-- `timmbr-forge` no longer executes this SQL at startup; it performs read-only table
-- verification against Prisma-managed tables to prevent schema drift.
--
-- Timmbr Processing Service Initial Tables
-- Creates tables for background jobs, imports, groups, issues, assets, and external references.

-- 1. Generic Processing Jobs
CREATE TABLE IF NOT EXISTS processing_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_type VARCHAR(50) NOT NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
    status VARCHAR(30) NOT NULL DEFAULT 'QUEUED',
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    retry_count INT NOT NULL DEFAULT 0,
    max_retries INT NOT NULL DEFAULT 3,
    scheduled_at TIMESTAMPTZ,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    lease_expires_at TIMESTAMPTZ,
    worker_id VARCHAR(100),
    error_details TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_processing_jobs_status_priority ON processing_jobs(status, priority);
CREATE INDEX IF NOT EXISTS idx_processing_jobs_lease_expires ON processing_jobs(lease_expires_at) WHERE status = 'PROCESSING';
CREATE INDEX IF NOT EXISTS idx_processing_jobs_created_at ON processing_jobs(created_at DESC);

-- 2. Transactional Outbox for Redis Streams publishing
CREATE TABLE IF NOT EXISTS processing_outbox (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type VARCHAR(100) NOT NULL,
    stream_name VARCHAR(100) NOT NULL,
    payload JSONB NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    retry_count INT NOT NULL DEFAULT 0,
    last_error TEXT,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_processing_outbox_pending ON processing_outbox(status, created_at) WHERE status = 'PENDING';

-- 3. Product Imports
CREATE TABLE IF NOT EXISTS product_imports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES processing_jobs(id) ON DELETE SET NULL,
    file_name VARCHAR(255) NOT NULL,
    file_key VARCHAR(500) NOT NULL,
    file_hash VARCHAR(64) NOT NULL,
    file_format VARCHAR(10) NOT NULL,
    mode VARCHAR(20) NOT NULL DEFAULT 'UPSERT',
    default_status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    default_inventory INT NOT NULL DEFAULT 25,
    status VARCHAR(30) NOT NULL DEFAULT 'UPLOADED',
    total_groups INT NOT NULL DEFAULT 0,
    processed_groups INT NOT NULL DEFAULT 0,
    successful_groups INT NOT NULL DEFAULT 0,
    failed_groups INT NOT NULL DEFAULT 0,
    warning_count INT NOT NULL DEFAULT 0,
    error_report_key VARCHAR(500),
    created_by VARCHAR(100) NOT NULL,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_product_imports_status ON product_imports(status);
CREATE INDEX IF NOT EXISTS idx_product_imports_file_hash ON product_imports(file_hash);
CREATE INDEX IF NOT EXISTS idx_product_imports_created_by ON product_imports(created_by);
CREATE INDEX IF NOT EXISTS idx_product_imports_created_at ON product_imports(created_at DESC);

-- 4. Product Import Groups
CREATE TABLE IF NOT EXISTS product_import_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    import_id UUID NOT NULL REFERENCES product_imports(id) ON DELETE CASCADE,
    group_index INT NOT NULL,
    external_ref VARCHAR(255),
    slug VARCHAR(255) NOT NULL,
    title VARCHAR(255) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    action VARCHAR(20) NOT NULL DEFAULT 'SKIPPED',
    row_count INT NOT NULL DEFAULT 1,
    product_id VARCHAR(100),
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_import_group_index UNIQUE (import_id, group_index)
);

CREATE INDEX IF NOT EXISTS idx_product_import_groups_import_status ON product_import_groups(import_id, status);
CREATE INDEX IF NOT EXISTS idx_product_import_groups_slug ON product_import_groups(slug);
CREATE INDEX IF NOT EXISTS idx_product_import_groups_external_ref ON product_import_groups(external_ref);

-- 5. Product Import Issues (Validation and Execution Errors)
CREATE TABLE IF NOT EXISTS product_import_issues (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    import_id UUID NOT NULL REFERENCES product_imports(id) ON DELETE CASCADE,
    group_id UUID REFERENCES product_import_groups(id) ON DELETE CASCADE,
    row_number INT NOT NULL,
    level VARCHAR(10) NOT NULL DEFAULT 'ERROR',
    code VARCHAR(50) NOT NULL,
    message TEXT NOT NULL,
    suggestion TEXT,
    field VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_product_import_issues_import ON product_import_issues(import_id);
CREATE INDEX IF NOT EXISTS idx_product_import_issues_group ON product_import_issues(group_id);
CREATE INDEX IF NOT EXISTS idx_product_import_issues_level ON product_import_issues(level);

-- 6. Product Import Assets (Image Download / Upload Tracking)
CREATE TABLE IF NOT EXISTS product_import_assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    import_id UUID NOT NULL REFERENCES product_imports(id) ON DELETE CASCADE,
    group_id UUID REFERENCES product_import_groups(id) ON DELETE CASCADE,
    source_url TEXT NOT NULL,
    target_scope VARCHAR(20) NOT NULL,
    target_identifier VARCHAR(255) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    storage_key VARCHAR(500),
    file_size INT,
    mime_type VARCHAR(100),
    error_message TEXT,
    attempt_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_product_import_assets_import ON product_import_assets(import_id);
CREATE INDEX IF NOT EXISTS idx_product_import_assets_status ON product_import_assets(status);

-- 7. External Reference Mapping
CREATE TABLE IF NOT EXISTS product_external_references (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source VARCHAR(50) NOT NULL DEFAULT 'DEFAULT',
    external_id VARCHAR(255) NOT NULL,
    product_id VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_product_external_ref UNIQUE (source, external_id)
);

CREATE INDEX IF NOT EXISTS idx_product_external_ref_product ON product_external_references(product_id);

