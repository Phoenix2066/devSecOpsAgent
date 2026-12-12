package intelligence

import "testing"

func TestComputeConfidence_AutoApproved(t *testing.T) {
	res := ComputeConfidence(ConfidenceInput{
		PipelineID:      "pipe-1",
		ProjectID:       "proj-1",
		HistoricalScore: 90,
		TestScore:       95,
		ImpactScore:     85,
		SecurityScore:   90,
		Threshold:       80,
	})
	if res.RequiresApproval {
		t.Fatalf("expected auto-approval, got requires_approval=true (score=%.2f)", res.ConfidenceScore)
	}
	if res.ApprovalStatus != "auto_approved" {
		t.Fatalf("expected auto_approved, got %s", res.ApprovalStatus)
	}
}

func TestComputeConfidence_LowSecurityRequiresApproval(t *testing.T) {
	res := ComputeConfidence(ConfidenceInput{
		PipelineID:      "pipe-2",
		ProjectID:       "proj-1",
		HistoricalScore: 95,
		TestScore:       95,
		ImpactScore:     90,
		SecurityScore:   40,
		Threshold:       80,
	})
	if !res.RequiresApproval {
		t.Fatalf("expected requires_approval=true for low security score")
	}
}

func TestAnalyzeBlastRadius(t *testing.T) {
	res := AnalyzeBlastRadius(BlastRadiusRequest{
		ProjectID:    "proj-1",
		CommitSHA:    "abc1234",
		ChangedFiles: []string{"services/auth/token.go"},
		ServiceDeps: map[string][]string{
			"auth": {"api-gateway", "billing", "notifications"},
		},
	})
	if res.RiskLevel != "critical" {
		t.Fatalf("expected critical risk level, got %s", res.RiskLevel)
	}
	if len(res.AffectedServices) != 4 {
		t.Fatalf("expected 4 affected services, got %d", len(res.AffectedServices))
	}
}

func TestCalculateErrorBudget(t *testing.T) {
	res := CalculateErrorBudget(99.9, 99.82)
	if !res.ReleaseWarning {
		t.Fatalf("expected release warning when error budget remaining is %.2f%%", res.ErrorBudgetRemainingPct)
	}
}
