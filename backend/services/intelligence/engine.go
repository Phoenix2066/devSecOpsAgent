package intelligence

import (
	"encoding/json"
	"math"
	"net/http"
	"strings"
	"time"
)

// ConfidenceInput holds the signals used to score an autonomous repair.
type ConfidenceInput struct {
	PipelineID      string  `json:"pipeline_id"`
	ProjectID       string  `json:"project_id"`
	HistoricalScore float64 `json:"historical_score"` // 0-100
	TestScore       float64 `json:"test_score"`       // 0-100
	ImpactScore     float64 `json:"impact_score"`     // 0-100 (higher = lower blast radius)
	SecurityScore   float64 `json:"security_score"`   // 0-100 (higher = lower security risk)
	Threshold       float64 `json:"threshold"`        // default 80
}

// ConfidenceAssessment is the computed repair confidence result.
type ConfidenceAssessment struct {
	ID               string    `json:"id"`
	PipelineID       string    `json:"pipeline_id"`
	ProjectID        string    `json:"project_id"`
	ConfidenceScore  float64   `json:"confidence_score"`
	ThresholdScore   float64   `json:"threshold_score"`
	RequiresApproval bool      `json:"requires_approval"`
	ApprovalStatus   string    `json:"approval_status"`
	Rationale        string    `json:"rationale"`
	CreatedAt        time.Time `json:"created_at"`
}

// ComputeConfidence calculates weighted repair confidence and determines whether human approval is required.
func ComputeConfidence(in ConfidenceInput) ConfidenceAssessment {
	threshold := in.Threshold
	if threshold <= 0 {
		threshold = 80.0
	}
	// Weighted average: tests (35%), historical (25%), impact (20%), security (20%)
	score := (in.TestScore*0.35 + in.HistoricalScore*0.25 + in.ImpactScore*0.20 + in.SecurityScore*0.20)
	score = math.Round(score*100) / 100
	if score < 0 {
		score = 0
	}
	if score > 100 {
		score = 100
	}

	requiresApproval := score < threshold || in.SecurityScore < 60 || in.ImpactScore < 50
	status := "auto_approved"
	rationale := "Confidence exceeds threshold with acceptable impact and security posture."
	if requiresApproval {
		status = "pending"
		rationale = "Human approval required: confidence below threshold or elevated impact/security risk."
	}

	return ConfidenceAssessment{
		PipelineID:       in.PipelineID,
		ProjectID:        in.ProjectID,
		ConfidenceScore:  score,
		ThresholdScore:   threshold,
		RequiresApproval: requiresApproval,
		ApprovalStatus:   status,
		Rationale:        rationale,
		CreatedAt:        time.Now().UTC(),
	}
}

// BlastRadiusRequest represents a commit blast-radius analysis request.
type BlastRadiusRequest struct {
	ProjectID    string              `json:"project_id"`
	CommitSHA    string              `json:"commit_sha"`
	ChangedFiles []string            `json:"changed_files"`
	ServiceDeps  map[string][]string `json:"service_deps"` // service -> downstream dependents
}

// BlastRadiusResult holds the computed downstream impact and recommended safeguards.
type BlastRadiusResult struct {
	CommitSHA        string   `json:"commit_sha"`
	AffectedServices []string `json:"affected_services"`
	RiskLevel        string   `json:"risk_level"`
	Safeguards       []string `json:"safeguards"`
}

// AnalyzeBlastRadius traverses service dependencies to determine downstream impact.
func AnalyzeBlastRadius(req BlastRadiusRequest) BlastRadiusResult {
	affectedSet := make(map[string]struct{})
	for _, f := range req.ChangedFiles {
		lower := strings.ToLower(f)
		for svc := range req.ServiceDeps {
			if strings.Contains(lower, strings.ToLower(svc)) {
				affectedSet[svc] = struct{}{}
				for _, dep := range req.ServiceDeps[svc] {
					affectedSet[dep] = struct{}{}
				}
			}
		}
	}

	affected := make([]string, 0, len(affectedSet))
	for svc := range affectedSet {
		affected = append(affected, svc)
	}

	risk := "low"
	safeguards := []string{"Standard CI verification"}
	if len(affected) >= 4 {
		risk = "critical"
		safeguards = []string{"Canary deployment (5% traffic)", "Mandatory human approval", "Automated rollback trigger on 5xx > 1%"}
	} else if len(affected) >= 2 {
		risk = "high"
		safeguards = []string{"Staged rollout", "Integration test suite required"}
	} else if len(affected) == 1 {
		risk = "medium"
		safeguards = []string{"Targeted service smoke tests"}
	}

	return BlastRadiusResult{
		CommitSHA:        req.CommitSHA,
		AffectedServices: affected,
		RiskLevel:        risk,
		Safeguards:       safeguards,
	}
}

// ErrorBudgetResult represents calculated SLO error budget status.
type ErrorBudgetResult struct {
	TargetPercentage         float64 `json:"target_percentage"`
	CurrentPercentage        float64 `json:"current_percentage"`
	ErrorBudgetRemainingPct  float64 `json:"error_budget_remaining_pct"`
	ReleaseWarning           bool    `json:"release_warning"`
}

// CalculateErrorBudget computes remaining error budget and release-risk warning.
func CalculateErrorBudget(target, current float64) ErrorBudgetResult {
	allowedError := 100.0 - target
	actualError := 100.0 - current
	remainingPct := 100.0
	if allowedError > 0 {
		remainingPct = ((allowedError - actualError) / allowedError) * 100.0
	}
	if remainingPct < 0 {
		remainingPct = 0
	}
	if remainingPct > 100 {
		remainingPct = 100
	}
	remainingPct = math.Round(remainingPct*100) / 100

	return ErrorBudgetResult{
		TargetPercentage:        target,
		CurrentPercentage:       current,
		ErrorBudgetRemainingPct: remainingPct,
		ReleaseWarning:          remainingPct < 25.0,
	}
}

// RegisterRoutes mounts NEXOPS 4.0 intelligence endpoints onto the provided mux.
func RegisterRoutes(mux *http.ServeMux) {
	mux.HandleFunc("POST /api/v4/confidence/evaluate", func(w http.ResponseWriter, r *http.Request) {
		var in ConfidenceInput
		if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
			http.Error(w, "invalid request body", http.StatusBadRequest)
			return
		}
		res := ComputeConfidence(in)
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(res)
	})

	mux.HandleFunc("POST /api/v4/blast-radius/analyze", func(w http.ResponseWriter, r *http.Request) {
		var req BlastRadiusRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, "invalid request body", http.StatusBadRequest)
			return
		}
		res := AnalyzeBlastRadius(req)
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(res)
	})

	mux.HandleFunc("POST /api/v4/slos/evaluate", func(w http.ResponseWriter, r *http.Request) {
		var body struct {
			Target  float64 `json:"target_percentage"`
			Current float64 `json:"current_percentage"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			http.Error(w, "invalid request body", http.StatusBadRequest)
			return
		}
		res := CalculateErrorBudget(body.Target, body.Current)
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(res)
	})
}
