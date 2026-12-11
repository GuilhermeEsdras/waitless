// Package route renders dynamic SVG status and live queue badges directly in Go.
package route

import (
	"context"
	"fmt"
	"math"
	"net/http"
	"strings"
	"time"

	"tech.esdras.waitless/web/internal/waitlessapi"
)

const (
	colorEmerald = "#10b981"
	colorCobalt  = "#2f4ae0"
	colorAmber   = "#f59e0b"
	colorRed     = "#ef4444"
	colorSlate   = "#64748b"
)

// GET serves a shields-style flat-square SVG for /api/badge/status or /api/badge/[code].
func GET(w http.ResponseWriter, r *http.Request) {
	code := strings.TrimSpace(r.PathValue("code"))
	if !waitlessapi.IsValidCode(code) {
		http.Error(w, "Invalid badge code", http.StatusBadRequest)
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 6*time.Second)
	defer cancel()

	client := &http.Client{Timeout: 6 * time.Second}
	apiURL := waitlessapi.BaseURL()

	var svg string
	if strings.EqualFold(code, "status") {
		health := waitlessapi.ProbeHealth(ctx, client, apiURL, "/actuator/health")
		switch {
		case health.Status == "UP":
			svg = waitlessapi.RenderFlatSquareBadge("Waitless API", fmt.Sprintf("operational · %dms", health.LatencyMs), colorEmerald)
		case health.Waking:
			svg = waitlessapi.RenderFlatSquareBadge("Waitless API", "waking up", colorAmber)
		default:
			svg = waitlessapi.RenderFlatSquareBadge("Waitless API", "offline", colorRed)
		}
	} else {
		upper := strings.ToUpper(code)
		board := waitlessapi.ProbeBoard(ctx, client, apiURL, upper)
		label := "Waitless · " + upper
		switch {
		case board.Waking:
			svg = waitlessapi.RenderFlatSquareBadge(label, "waking up", colorAmber)
		case board.NotFound:
			svg = waitlessapi.RenderFlatSquareBadge(label, "not found", colorSlate)
		case board.Status == "OPEN":
			value := fmt.Sprintf("%d waiting", board.Waiting)
			if board.Waiting > 0 && board.AverageServiceSeconds != nil && *board.AverageServiceSeconds > 0 {
				totalMinutes := int(math.Max(1, math.Round(float64(board.Waiting*(*board.AverageServiceSeconds))/60.0)))
				value = fmt.Sprintf("%d waiting · ~%dm", board.Waiting, totalMinutes)
			}
			svg = waitlessapi.RenderFlatSquareBadge(label, value, colorCobalt)
		case board.Status == "PAUSED":
			svg = waitlessapi.RenderFlatSquareBadge(label, "paused", colorAmber)
		case board.Status == "CLOSED":
			svg = waitlessapi.RenderFlatSquareBadge(label, "closed", colorSlate)
		default:
			svg = waitlessapi.RenderFlatSquareBadge(label, "offline", colorRed)
		}
	}

	w.Header().Set("Content-Type", "image/svg+xml; charset=utf-8")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Cache-Control", "public, max-age=15, s-maxage=15, stale-while-revalidate=30")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write([]byte(svg))
}
