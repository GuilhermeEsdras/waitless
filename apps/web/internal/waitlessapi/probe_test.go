package waitlessapi

import (
	"io"
	"net/http"
	"strings"
	"testing"
)

func TestWakingResponse(t *testing.T) {
	for _, tc := range []struct {
		name   string
		body   string
		waking bool
	}{
		{"suspended", "<title>Service Suspended</title>", false},
		{"suspended message", "This service has been suspended by its owner.", false},
		{"starting", "<title>Service Waking Up</title>", true},
		{"unavailable", "Service unavailable", false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			resp := &http.Response{StatusCode: 503, Header: http.Header{"Content-Type": {"text/html"}}, Body: io.NopCloser(strings.NewReader(tc.body))}
			if got := isWakingResponse(resp); got != tc.waking {
				t.Fatalf("waking = %v, want %v", got, tc.waking)
			}
		})
	}
}
