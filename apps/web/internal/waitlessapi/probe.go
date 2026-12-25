// Package waitlessapi probes the Waitless backend and renders status/queue SVG badges.
package waitlessapi

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"html"
	"io"
	"net"
	"net/http"
	"os"
	"strings"
	"time"
)

// HealthProbe holds the result of probing an Actuator health endpoint.
type HealthProbe struct {
	Status     string `json:"status"`
	LatencyMs  int64  `json:"latencyMs"`
	HTTPStatus int    `json:"httpStatus"`
	Waking     bool   `json:"-"`
}

// BoardProbe holds the public board summary returned by GET /api/queues/{code}/board.
type BoardProbe struct {
	Code                  string   `json:"code"`
	Status                string   `json:"status"`
	Waiting               int      `json:"waiting"`
	AverageServiceSeconds *int     `json:"averageServiceSeconds"`
	LatencyMs             int64    `json:"latencyMs"`
	HTTPStatus            int      `json:"-"`
	Waking                bool     `json:"-"`
	NotFound              bool     `json:"-"`
	Name                  string   `json:"-"`
	CurrentNumber         string   `json:"-"`
	CurrentDesk           string   `json:"-"`
	NextNumbers           []string `json:"-"`
	ServedToday           int      `json:"-"`
	Viewers               int      `json:"-"`
}

type actuatorPayload struct {
	Status string `json:"status"`
}

type calledTicketPayload struct {
	Number string  `json:"number"`
	Desk   *string `json:"desk"`
}

type boardPayload struct {
	Code                  string                `json:"code"`
	Name                  string                `json:"name"`
	Status                string                `json:"status"`
	NowServing            []calledTicketPayload `json:"nowServing"`
	Waiting               []string              `json:"waiting"`
	ServedToday           int                   `json:"servedToday"`
	Viewers               int                   `json:"viewers"`
	AverageServiceSeconds *int                  `json:"averageServiceSeconds"`
}

// BaseURL returns the configured API origin without a trailing slash.
func BaseURL() string {
	raw := strings.TrimSpace(os.Getenv("NEXT_PUBLIC_API_URL"))
	if raw == "" {
		return "http://localhost:8080"
	}
	return strings.TrimRight(raw, "/")
}

// IsValidCode reports whether code is a safe 1..32 char identifier (letters, digits, hyphens).
func IsValidCode(code string) bool {
	if len(code) == 0 || len(code) > 32 {
		return false
	}
	for i := 0; i < len(code); i++ {
		c := code[i]
		if !((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c == '-') {
			return false
		}
	}
	return true
}

func isWakingError(err error) bool {
	if errors.Is(err, context.DeadlineExceeded) {
		return true
	}
	var netErr net.Error
	return errors.As(err, &netErr) && netErr.Timeout()
}

func isWakingResponse(resp *http.Response) bool {
	// A suspended Render workspace can also return HTML with status 503.
	// Only the startup interstitial should trigger the fast retry loop.
	if resp.StatusCode == http.StatusServiceUnavailable || strings.Contains(strings.ToLower(resp.Header.Get("Content-Type")), "text/html") {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 32*1024))
		page := strings.ToLower(string(body))
		return strings.Contains(page, "waking up") || strings.Contains(page, "service is starting")
	}
	return resp.StatusCode == http.StatusBadGateway || resp.StatusCode == http.StatusGatewayTimeout
}

// ProbeHealth calls an Actuator health endpoint and distinguishes cold-start waking from hard failure.
func ProbeHealth(ctx context.Context, client *http.Client, apiURL, path string) HealthProbe {
	started := time.Now()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, apiURL+path, nil)
	if err != nil {
		return HealthProbe{Status: "DOWN", LatencyMs: time.Since(started).Milliseconds()}
	}
	req.Header.Set("Accept", "application/json")

	resp, err := client.Do(req)
	latency := time.Since(started).Milliseconds()
	if err != nil {
		if isWakingError(err) {
			return HealthProbe{Status: "WAKING", LatencyMs: latency, Waking: true}
		}
		return HealthProbe{Status: "DOWN", LatencyMs: latency}
	}
	defer resp.Body.Close()

	if isWakingResponse(resp) {
		return HealthProbe{Status: "WAKING", LatencyMs: latency, HTTPStatus: resp.StatusCode, Waking: true}
	}

	body, readErr := io.ReadAll(io.LimitReader(resp.Body, 32*1024))
	if readErr != nil || resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return HealthProbe{Status: "DOWN", LatencyMs: latency, HTTPStatus: resp.StatusCode}
	}

	var parsed actuatorPayload
	if err := json.Unmarshal(body, &parsed); err != nil || parsed.Status == "" {
		return HealthProbe{Status: "DOWN", LatencyMs: latency, HTTPStatus: resp.StatusCode}
	}

	return HealthProbe{
		Status:     strings.ToUpper(parsed.Status),
		LatencyMs:  latency,
		HTTPStatus: resp.StatusCode,
	}
}

// ProbeBoard fetches a public queue board snapshot for status reporting or badge rendering.
func ProbeBoard(ctx context.Context, client *http.Client, apiURL, code string) BoardProbe {
	upper := strings.ToUpper(strings.TrimSpace(code))
	result := BoardProbe{Code: upper, Status: "UNAVAILABLE"}

	started := time.Now()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, apiURL+"/api/queues/"+upper+"/board", nil)
	if err != nil {
		return result
	}
	req.Header.Set("Accept", "application/json")

	resp, err := client.Do(req)
	result.LatencyMs = time.Since(started).Milliseconds()
	if err != nil {
		if isWakingError(err) {
			result.Status = "WAKING"
			result.Waking = true
		}
		return result
	}
	defer resp.Body.Close()
	result.HTTPStatus = resp.StatusCode

	if isWakingResponse(resp) {
		result.Status = "WAKING"
		result.Waking = true
		return result
	}
	if resp.StatusCode == http.StatusNotFound {
		result.Status = "NOT_FOUND"
		result.NotFound = true
		return result
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return result
	}

	body, readErr := io.ReadAll(io.LimitReader(resp.Body, 64*1024))
	if readErr != nil {
		return result
	}

	var parsed boardPayload
	if err := json.Unmarshal(body, &parsed); err != nil {
		return result
	}

	result.Status = strings.ToUpper(parsed.Status)
	result.Name = parsed.Name
	result.Waiting = len(parsed.Waiting)
	result.ServedToday = parsed.ServedToday
	result.Viewers = parsed.Viewers
	result.AverageServiceSeconds = parsed.AverageServiceSeconds
	if len(parsed.NowServing) > 0 {
		result.CurrentNumber = parsed.NowServing[0].Number
		if parsed.NowServing[0].Desk != nil {
			result.CurrentDesk = strings.TrimSpace(*parsed.NowServing[0].Desk)
		}
	}
	if len(parsed.Waiting) > 0 {
		limit := min(2, len(parsed.Waiting))
		result.NextNumbers = parsed.Waiting[:limit]
	}
	return result
}

func approxTextWidth(s string) int {
	// Approximate 11px DejaVu Sans / Verdana glyph advance at 6.5px average + padding.
	width := 0
	for _, r := range s {
		switch {
		case r == 'i' || r == 'l' || r == 'I' || r == '.' || r == ' ' || r == '·':
			width += 4
		case r == 'm' || r == 'w' || r == 'M' || r == 'W':
			width += 9
		case r >= 'A' && r <= 'Z':
			width += 8
		default:
			width += 6
		}
	}
	return width + 14
}

// RenderFlatSquareBadge returns a flat-square SVG badge safe for direct embedding in Markdown or <img>.
func RenderFlatSquareBadge(label, value, colorHex string) string {
	lw := approxTextWidth(label)
	rw := approxTextWidth(value)
	totalW := lw + rw

	safeLabel := html.EscapeString(label)
	safeValue := html.EscapeString(value)
	title := html.EscapeString(label + ": " + value)

	// Center X values are scaled by 10 to match shields-style crisp subpixel positioning.
	lx10 := (lw * 10) / 2
	rx10 := (lw * 10) + (rw*10)/2
	lw10 := lw * 10
	rw10 := rw * 10

	return fmt.Sprintf(`<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="20" role="img" aria-label="%s">`+
		`<title>%s</title>`+
		`<g shape-rendering="crispEdges">`+
		`<rect width="%d" height="20" fill="#0e1525"/>`+
		`<rect x="%d" width="%d" height="20" fill="%s"/>`+
		`</g>`+
		`<g fill="#ffffff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="110">`+
		`<text x="%d" y="140" transform="scale(.1)" textLength="%d">%s</text>`+
		`<text x="%d" y="140" transform="scale(.1)" textLength="%d">%s</text>`+
		`</g>`+
		`</svg>`,
		totalW, title, title,
		lw,
		lw, rw, colorHex,
		lx10, lw10-100, safeLabel,
		rx10, rw10-100, safeValue,
	)
}
