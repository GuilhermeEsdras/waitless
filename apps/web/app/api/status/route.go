// Package route provides an aggregated backend health and demo status endpoint running on Go.
package route

import (
	"context"
	"encoding/json"
	"net/http"
	"sync"
	"time"

	"tech.esdras.waitless/web/internal/waitlessapi"
)

type statusResponse struct {
	Status    string                  `json:"status"`
	API       waitlessapi.HealthProbe `json:"api"`
	Liveness  waitlessapi.HealthProbe `json:"liveness"`
	Demo      waitlessapi.BoardProbe  `json:"demo"`
	CheckedAt string                  `json:"checkedAt"`
	Runtime   string                  `json:"runtime"`
}

// GET concurrently probes /actuator/health, /actuator/health/liveness, and DEMO42 board status.
func GET(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 7*time.Second)
	defer cancel()

	client := &http.Client{Timeout: 7 * time.Second}
	apiURL := waitlessapi.BaseURL()

	var (
		apiHealth waitlessapi.HealthProbe
		liveness  waitlessapi.HealthProbe
		demoBoard waitlessapi.BoardProbe
		wg        sync.WaitGroup
	)

	wg.Add(3)
	go func() {
		defer wg.Done()
		apiHealth = waitlessapi.ProbeHealth(ctx, client, apiURL, "/actuator/health")
	}()
	go func() {
		defer wg.Done()
		liveness = waitlessapi.ProbeHealth(ctx, client, apiURL, "/actuator/health/liveness")
	}()
	go func() {
		defer wg.Done()
		demoBoard = waitlessapi.ProbeBoard(ctx, client, apiURL, "DEMO42")
	}()
	wg.Wait()

	overall := "down"
	switch {
	case apiHealth.Waking || liveness.Waking || demoBoard.Waking:
		overall = "waking"
	case apiHealth.Status == "UP" && liveness.Status == "UP" && demoBoard.Status == "OPEN":
		overall = "operational"
	case apiHealth.Status == "UP" || liveness.Status == "UP":
		overall = "degraded"
	}

	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(statusResponse{
		Status:    overall,
		API:       apiHealth,
		Liveness:  liveness,
		Demo:      demoBoard,
		CheckedAt: time.Now().UTC().Format(time.RFC3339),
		Runtime:   "go",
	})
}
