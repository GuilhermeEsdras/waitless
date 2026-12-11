// Package route renders a live, theme-aware animated SVG hero cover for Waitless READMEs.
package route

import (
	"context"
	"net/http"
	"strings"
	"sync"
	"time"

	"tech.esdras.waitless/web/internal/waitlessapi"
)

// GET serves an animated dynamic SVG hero banner (?theme=dark|light&lang=en|pt-BR&code=DEMO42).
func GET(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()

	theme := "dark"
	if strings.EqualFold(strings.TrimSpace(q.Get("theme")), "light") {
		theme = "light"
	}

	lang := "en"
	if strings.HasPrefix(strings.ToLower(strings.TrimSpace(q.Get("lang"))), "pt") {
		lang = "pt-BR"
	}

	code := strings.ToUpper(strings.TrimSpace(q.Get("code")))
	if !waitlessapi.IsValidCode(code) {
		code = "DEMO42"
	}

	ctx, cancel := context.WithTimeout(r.Context(), 4500*time.Millisecond)
	defer cancel()

	client := &http.Client{Timeout: 4500 * time.Millisecond}
	apiURL := waitlessapi.BaseURL()

	var (
		board  waitlessapi.BoardProbe
		health waitlessapi.HealthProbe
		wg     sync.WaitGroup
	)
	wg.Add(2)
	go func() {
		defer wg.Done()
		board = waitlessapi.ProbeBoard(ctx, client, apiURL, code)
	}()
	go func() {
		defer wg.Done()
		health = waitlessapi.ProbeHealth(ctx, client, apiURL, "/actuator/health")
	}()
	wg.Wait()

	svg := waitlessapi.RenderCoverSVG(waitlessapi.CoverOptions{
		Theme:     theme,
		Lang:      lang,
		Board:     board,
		APIHealth: health,
	})

	w.Header().Set("Content-Type", "image/svg+xml; charset=utf-8")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Cache-Control", "public, max-age=30, s-maxage=30, stale-while-revalidate=60")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write([]byte(svg))
}
