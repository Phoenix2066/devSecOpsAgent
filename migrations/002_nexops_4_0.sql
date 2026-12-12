-- NEXOPS 4.0 Engineering Intelligence & Reliability schema.
-- Run with: psql "$DATABASE_URL" -f migrations/002_nexops_4_0.sql

-- 1. Autonomous Repair Confidence Engine
CREATE TABLE IF NOT EXISTS repair_confidence_assessments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pipeline_id TEXT NOT NULL,
    project_id TEXT NOT NULL,
    confidence_score NUMERIC(5,2) NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 100),
    threshold_score NUMERIC(5,2) NOT NULL DEFAULT 80.00,
    historical_score NUMERIC(5,2) NOT NULL DEFAULT 0,
    test_score NUMERIC(5,2) NOT NULL DEFAULT 0,
    impact_score NUMERIC(5,2) NOT NULL DEFAULT 0,
    security_score NUMERIC(5,2) NOT NULL DEFAULT 0,
    requires_approval BOOLEAN NOT NULL DEFAULT TRUE,
    approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected', 'auto_approved')),
    approved_by TEXT,
    rationale TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_repair_conf_pipeline ON repair_confidence_assessments(pipeline_id);

-- 2. Service Catalog & Deployment Blast-Radius Analyzer
CREATE TABLE IF NOT EXISTS service_catalog (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id TEXT NOT NULL,
    name TEXT NOT NULL,
    owner_team TEXT NOT NULL DEFAULT 'platform',
    tier TEXT NOT NULL DEFAULT 'tier-1' CHECK (tier IN ('tier-0', 'tier-1', 'tier-2', 'tier-3')),
    repository TEXT NOT NULL,
    health_status TEXT NOT NULL DEFAULT 'healthy' CHECK (health_status IN ('healthy', 'degraded', 'critical', 'unknown')),
    dependencies JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS blast_radius_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id TEXT NOT NULL,
    commit_sha TEXT NOT NULL,
    changed_files JSONB NOT NULL DEFAULT '[]'::jsonb,
    affected_services JSONB NOT NULL DEFAULT '[]'::jsonb,
    risk_level TEXT NOT NULL CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
    safeguards JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Pipeline Time Machine
CREATE TABLE IF NOT EXISTS pipeline_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pipeline_id TEXT NOT NULL,
    project_id TEXT NOT NULL,
    commit_sha TEXT NOT NULL,
    environment_spec JSONB NOT NULL DEFAULT '{}'::jsonb,
    failure_evidence TEXT NOT NULL DEFAULT '',
    exit_code INT NOT NULL DEFAULT 0,
    duration_ms BIGINT NOT NULL DEFAULT 0,
    replay_status TEXT NOT NULL DEFAULT 'archived' CHECK (replay_status IN ('archived', 'replaying', 'reproduced', 'diverged', 'failed')),
    replay_diff TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Policy-as-Code Engine
CREATE TABLE IF NOT EXISTS policy_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL CHECK (category IN ('security', 'deployment', 'compliance', 'reliability')),
    severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'blocking')),
    expression TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS policy_evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    policy_id UUID REFERENCES policy_rules(id) ON DELETE CASCADE,
    target_ref TEXT NOT NULL,
    passed BOOLEAN NOT NULL,
    explanation TEXT NOT NULL,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. SLO & Error Budget Manager
CREATE TABLE IF NOT EXISTS slo_objectives (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_name TEXT NOT NULL,
    project_id TEXT NOT NULL,
    target_percentage NUMERIC(6,3) NOT NULL CHECK (target_percentage > 0 AND target_percentage <= 100),
    current_percentage NUMERIC(6,3) NOT NULL CHECK (current_percentage >= 0 AND current_percentage <= 100),
    window_days INT NOT NULL DEFAULT 30,
    error_budget_remaining_pct NUMERIC(6,2) NOT NULL DEFAULT 100.00,
    burn_rate NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    release_warning BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Infrastructure Drift Detection
CREATE TABLE IF NOT EXISTS infrastructure_drifts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    resource_name TEXT NOT NULL,
    declared_hash TEXT NOT NULL,
    observed_hash TEXT NOT NULL,
    drift_summary TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    proposed_pr_branch TEXT,
    status TEXT NOT NULL DEFAULT 'detected' CHECK (status IN ('detected', 'pr_proposed', 'resolved', 'ignored')),
    detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Engineering Memory
CREATE TABLE IF NOT EXISTS engineering_memory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id TEXT NOT NULL,
    entry_type TEXT NOT NULL CHECK (entry_type IN ('incident_summary', 'verified_repair', 'adr', 'repo_knowledge')),
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    tags JSONB NOT NULL DEFAULT '[]'::jsonb,
    freshness_score NUMERIC(4,2) NOT NULL DEFAULT 1.00,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Multi-Repository Workspace Permissions
CREATE TABLE IF NOT EXISTS repository_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id TEXT NOT NULL,
    principal TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('viewer', 'operator', 'approver', 'admin')),
    can_auto_repair BOOLEAN NOT NULL DEFAULT FALSE,
    can_promote_pr BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(project_id, principal)
);

-- 9. Unified Notification Center
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category TEXT NOT NULL CHECK (category IN ('approval', 'policy', 'slo', 'drift', 'incident', 'system')),
    severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'critical')),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    read BOOLEAN NOT NULL DEFAULT FALSE,
    action_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
