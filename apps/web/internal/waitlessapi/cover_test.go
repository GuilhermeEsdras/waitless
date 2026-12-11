package waitlessapi

import (
	"encoding/xml"
	"strings"
	"testing"
)

func TestRenderCoverSVGValidXMLAndModes(t *testing.T) {
	pace := 42
	liveBoard := BoardProbe{
		Code:                  "DEMO42",
		Name:                  "Barber <Demo> & Co",
		Status:                "OPEN",
		CurrentNumber:         "A047",
		CurrentDesk:           "Chair <1>",
		NextNumbers:           []string{"A048", "A049"},
		Waiting:               5,
		ServedToday:           128,
		AverageServiceSeconds: &pace,
	}
	liveHealth := HealthProbe{Status: "UP", LatencyMs: 42, HTTPStatus: 200}

	cases := []struct {
		name     string
		opts     CoverOptions
		wantText string
	}{
		{
			name:     "dark-en-live",
			opts:     CoverOptions{Theme: "dark", Lang: "en", Board: liveBoard, APIHealth: liveHealth},
			wantText: "Leave the line.",
		},
		{
			name:     "light-en-live",
			opts:     CoverOptions{Theme: "light", Lang: "en", Board: liveBoard, APIHealth: liveHealth},
			wantText: "Keep your place.",
		},
		{
			name:     "dark-pt-live",
			opts:     CoverOptions{Theme: "dark", Lang: "pt-BR", Board: liveBoard, APIHealth: liveHealth},
			wantText: "Saia da fila.",
		},
		{
			name:     "light-pt-live",
			opts:     CoverOptions{Theme: "light", Lang: "pt-BR", Board: liveBoard, APIHealth: liveHealth},
			wantText: "Sem perder a vez.",
		},
		{
			name: "waking-fallback-en",
			opts: CoverOptions{
				Theme:     "dark",
				Lang:      "en",
				Board:     BoardProbe{Code: "DEMO42", Status: "WAKING", Waking: true},
				APIHealth: HealthProbe{Status: "WAKING", Waking: true},
			},
			wantText: "STARTING UP",
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			svg := RenderCoverSVG(tc.opts)
			if !strings.Contains(svg, tc.wantText) {
				t.Fatalf("expected SVG to contain %q", tc.wantText)
			}
			if strings.Contains(svg, "<script") || strings.Contains(svg, "<foreignObject") {
				t.Fatalf("SVG must not contain <script> or <foreignObject> for GitHub Camo compatibility")
			}
			if strings.Contains(svg, "<1>") {
				t.Fatalf("SVG failed to escape untrusted desk string")
			}
			var doc any
			if err := xml.Unmarshal([]byte(svg), &doc); err != nil {
				t.Fatalf("invalid SVG XML for %s: %v", tc.name, err)
			}
		})
	}
}
