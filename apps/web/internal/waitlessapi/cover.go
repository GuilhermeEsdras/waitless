package waitlessapi

import (
	"fmt"
	"html"
	"strings"
)

// CoverOptions configures the animated dynamic SVG hero banner rendered for Waitless READMEs.
type CoverOptions struct {
	Theme     string
	Lang      string
	Board     BoardProbe
	APIHealth HealthProbe
}

type coverPalette struct {
	bgStart       string
	bgEnd         string
	cardBg        string
	cardBorder    string
	borderOuter   string
	ink           string
	muted         string
	subtleLine    string
	accent        string
	accentSoft    string
	accentBorder  string
	auraOpacity   string
	gridDot       string
	pillBg        string
	pillText      string
	statusColor   string
	shadowColor   string
	shadowOpacity string
}

var (
	darkPalette = coverPalette{
		bgStart:       "#080c16",
		bgEnd:         "#0e1525",
		cardBg:        "#121b2f",
		cardBorder:    "#243252",
		borderOuter:   "#1e2942",
		ink:           "#f8f9fb",
		muted:         "#94a3b8",
		subtleLine:    "#2a3b61",
		accent:        "#7b8fff",
		accentSoft:    "#1b2646",
		accentBorder:  "#34487e",
		auraOpacity:   "0.22",
		gridDot:       "#334155",
		pillBg:        "#112627",
		pillText:      "#34d399",
		statusColor:   "#10b981",
		shadowColor:   "#02040a",
		shadowOpacity: "0.45",
	}
	lightPalette = coverPalette{
		bgStart:       "#f8f9fb",
		bgEnd:         "#eef2ff",
		cardBg:        "#ffffff",
		cardBorder:    "#dbe3f0",
		borderOuter:   "#dce4f2",
		ink:           "#0e1525",
		muted:         "#52607a",
		subtleLine:    "#dbe3f0",
		accent:        "#2f4ae0",
		accentSoft:    "#eef2ff",
		accentBorder:  "#c7d2fe",
		auraOpacity:   "0.14",
		gridDot:       "#94a3b8",
		pillBg:        "#ecfdf5",
		pillText:      "#047857",
		statusColor:   "#059669",
		shadowColor:   "#0e1525",
		shadowOpacity: "0.08",
	}
)

func formatPace(seconds *int, isPT bool) string {
	if seconds == nil || *seconds <= 0 {
		return "--"
	}
	if *seconds < 60 {
		return fmt.Sprintf("~%ds", *seconds)
	}
	mins := (*seconds + 30) / 60
	if isPT {
		return fmt.Sprintf("~%dmin", mins)
	}
	return fmt.Sprintf("~%dm", mins)
}

func formatLiveCaption(opts CoverOptions, isPT bool) string {
	b := opts.Board
	pace := formatPace(b.AverageServiceSeconds, isPT)
	if b.Status == "OPEN" || b.Status == "PAUSED" {
		if isPT {
			return fmt.Sprintf("Ao vivo · %d na fila · %d atendidas hoje · ritmo %s", b.Waiting, b.ServedToday, pace)
		}
		return fmt.Sprintf("Live now · %d waiting · %d served today · %s pace", b.Waiting, b.ServedToday, pace)
	}
	if isPT {
		return "Spring Boot · Kafka · Next.js 16.5 · Go"
	}
	return "Spring Boot · Kafka · Next.js 16.5 · Go"
}

// RenderCoverSVG renders a self-contained animated SVG hero cover safe for GitHub READMEs.
func RenderCoverSVG(opts CoverOptions) string {
	isLight := strings.EqualFold(opts.Theme, "light")
	isPT := strings.HasPrefix(strings.ToLower(opts.Lang), "pt")

	pal := darkPalette
	if isLight {
		pal = lightPalette
	}

	b := opts.Board
	code := strings.ToUpper(strings.TrimSpace(b.Code))
	if code == "" {
		code = "DEMO42"
	}

	liveUp := b.Status == "OPEN" && opts.APIHealth.Status == "UP"
	waking := b.Waking || opts.APIHealth.Waking || b.Status == "PAUSED"

	// Adjust status badge tone when starting up or paused while preserving readable contrast.
	statusDot := pal.statusColor
	pillBg := pal.pillBg
	pillText := pal.pillText
	var pillLabel string
	switch {
	case liveUp:
		if isPT {
			pillLabel = fmt.Sprintf("FILA AO VIVO · %s · OPERACIONAL", code)
		} else {
			pillLabel = fmt.Sprintf("LIVE QUEUE · %s · OPERATIONAL", code)
		}
	case waking:
		if isLight {
			pillBg = "#fffbeb"
			pillText = "#b45309"
			statusDot = "#d97706"
		} else {
			pillBg = "#271f0f"
			pillText = "#fbbf24"
			statusDot = "#f59e0b"
		}
		if b.Status == "PAUSED" {
			if isPT {
				pillLabel = fmt.Sprintf("%s · PAUSADA", code)
			} else {
				pillLabel = fmt.Sprintf("%s · PAUSED", code)
			}
		} else if isPT {
			pillLabel = fmt.Sprintf("%s · INICIANDO", code)
		} else {
			pillLabel = fmt.Sprintf("%s · STARTING UP", code)
		}
	default:
		pillBg = pal.accentSoft
		pillText = pal.accent
		statusDot = pal.accent
		if isPT {
			pillLabel = fmt.Sprintf("WAITLESS · %s", code)
		} else {
			pillLabel = fmt.Sprintf("WAITLESS · %s", code)
		}
	}

	// Ticket content with clean defaults if backend metrics are not available.
	currentNum := strings.TrimSpace(b.CurrentNumber)
	if currentNum == "" {
		currentNum = "A042"
	}
	desk := strings.TrimSpace(b.CurrentDesk)
	if desk == "" {
		desk = code
	}

	var nextLine string
	if len(b.NextNumbers) > 0 {
		prefix := "Next"
		if isPT {
			prefix = "Próximas"
		}
		nextLine = prefix + ": " + strings.Join(b.NextNumbers, " · ")
	} else if b.Name != "" {
		nextLine = b.Name
	} else if isPT {
		nextLine = "Fila virtual em tempo real"
	} else {
		nextLine = "Live virtual queue"
	}

	waitingVal := "--"
	servedVal := "--"
	paceVal := formatPace(b.AverageServiceSeconds, isPT)
	if b.Status == "OPEN" || b.Status == "PAUSED" || b.Status == "CLOSED" {
		waitingVal = fmt.Sprintf("%d", b.Waiting)
		servedVal = fmt.Sprintf("%d", b.ServedToday)
	}

	var (
		titleText     string
		descText      string
		heroLine1     string
		heroLine2     string
		phrase0       string
		phrase1       string
		phrase2       string
		nowServingLbl string
		waitingLbl    string
		servedLbl     string
		paceLbl       string
	)
	if isPT {
		titleText = "Waitless — Saia da fila. Sem perder a vez."
		descText = "Fila virtual de código aberto: senha no celular por QR Code, painel ao vivo e TV sincronizada."
		heroLine1 = "Saia da fila."
		heroLine2 = "Sem perder a vez."
		phrase0 = "Senha por QR Code no celular, sem app e sem cadastro."
		phrase1 = "Um toque chama o próximo; celular e TV atualizam na hora."
		phrase2 = formatLiveCaption(opts, true)
		nowServingLbl = "ATENDENDO AGORA"
		waitingLbl = "NA FILA"
		servedLbl = "HOJE"
		paceLbl = "RITMO"
	} else {
		titleText = "Waitless — Leave the line. Keep your place."
		descText = "An open-source virtual queue: QR ticket on your phone, one tap to call the next one, and any TV as the board."
		heroLine1 = "Leave the line."
		heroLine2 = "Keep your place."
		phrase0 = "QR ticket on your phone. No app to install, no account needed."
		phrase1 = "One tap calls the next person; TVs and phones sync live."
		phrase2 = formatLiveCaption(opts, false)
		nowServingLbl = "NOW SERVING"
		waitingLbl = "WAITING"
		servedLbl = "SERVED"
		paceLbl = "PACE"
	}

	// Size header status pill dynamically so letter-spaced monospace text keeps generous padding.
	pillWidth := len([]rune(pillLabel))*9 + 52
	if pillWidth < 210 {
		pillWidth = 210
	}
	if pillWidth > 560 {
		pillWidth = 560
	}

	// Size desk chip inside ticket header dynamically.
	deskWidth := len([]rune(desk))*8 + 40
	if deskWidth < 74 {
		deskWidth = 74
	}
	if deskWidth > 172 {
		deskWidth = 172
	}
	deskX := 364 - deskWidth

	const fontSans = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
	const fontMono = "'SF Mono', ui-monospace, 'Cascadia Code', Consolas, monospace"

	return fmt.Sprintf(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 420" width="1200" height="420" role="img" aria-labelledby="wl-title wl-desc">
  <title id="wl-title">%s</title>
  <desc id="wl-desc">%s</desc>
  <style>
    .dot-pulse { transform-box: fill-box; transform-origin: center; animation: wlPulse 2.4s ease-out infinite; }
    .mark-dot { transform-box: fill-box; transform-origin: center; animation: wlBob 4.2s ease-in-out infinite; }
    .ticket-float { animation: wlFloat 7s ease-in-out infinite; }
    .num-breathe { animation: wlBreathe 4.5s ease-in-out infinite; }
    .aura { transform-box: fill-box; transform-origin: center; animation: wlAura 11s ease-in-out infinite; }
    .q-lead { animation: wlLead 4.2s ease-in-out infinite; }
    .q-d1 { animation: wlStep 4.2s ease-in-out infinite 0s; }
    .q-d2 { animation: wlStep 4.2s ease-in-out infinite 0.35s; }
    .q-d3 { animation: wlStep 4.2s ease-in-out infinite 0.7s; }
    .q-d4 { animation: wlStep 4.2s ease-in-out infinite 1.05s; }
    .q-d5 { animation: wlStep 4.2s ease-in-out infinite 1.4s; }
    .p0 { animation: wlPhrase0 12s ease-in-out infinite; }
    .p1 { animation: wlPhrase1 12s ease-in-out infinite; opacity: 0; }
    .p2 { animation: wlPhrase2 12s ease-in-out infinite; opacity: 0; }

    @keyframes wlPulse {
      0%% { transform: scale(1); opacity: 0.75; }
      75%%, 100%% { transform: scale(2.8); opacity: 0; }
    }
    @keyframes wlBob {
      0%%, 100%% { transform: translateY(0px); }
      50%% { transform: translateY(-4px); }
    }
    @keyframes wlFloat {
      0%%, 100%% { transform: translate(744px, 48px); }
      50%% { transform: translate(744px, 42px); }
    }
    @keyframes wlBreathe {
      0%%, 100%% { opacity: 1; }
      50%% { opacity: 0.84; }
    }
    @keyframes wlAura {
      0%%, 100%% { transform: translate(0px, 0px) scale(1); }
      50%% { transform: translate(-24px, 14px) scale(1.06); }
    }
    @keyframes wlLead {
      0%%, 100%% { transform: translate(0px, -6px); }
      50%% { transform: translate(4px, -10px); }
    }
    @keyframes wlStep {
      0%%, 100%% { opacity: 0.35; }
      50%% { opacity: 0.85; }
    }
    @keyframes wlPhrase0 {
      0%%, 27%% { opacity: 1; transform: translateY(0px); }
      33%%, 94%% { opacity: 0; transform: translateY(-4px); }
      100%% { opacity: 1; transform: translateY(0px); }
    }
    @keyframes wlPhrase1 {
      0%%, 28%% { opacity: 0; transform: translateY(4px); }
      34%%, 60%% { opacity: 1; transform: translateY(0px); }
      66%%, 100%% { opacity: 0; transform: translateY(-4px); }
    }
    @keyframes wlPhrase2 {
      0%%, 61%% { opacity: 0; transform: translateY(4px); }
      67%%, 94%% { opacity: 1; transform: translateY(0px); }
      100%% { opacity: 0; transform: translateY(-4px); }
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation: none !important; }
      .p0 { opacity: 1 !important; transform: none !important; }
      .p1, .p2 { opacity: 0 !important; }
    }
  </style>
  <defs>
    <clipPath id="wl-card-clip">
      <rect width="1200" height="420" rx="24"/>
    </clipPath>
    <linearGradient id="wl-bg" x1="0" y1="0" x2="1200" y2="420" gradientUnits="userSpaceOnUse">
      <stop offset="0%%" stop-color="%s"/>
      <stop offset="100%%" stop-color="%s"/>
    </linearGradient>
    <radialGradient id="wl-cobalt-aura" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%%" stop-color="%s" stop-opacity="%s"/>
      <stop offset="100%%" stop-color="%s" stop-opacity="0"/>
    </radialGradient>
    <pattern id="wl-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.15" fill="%s" opacity="0.22"/>
    </pattern>
    <filter id="wl-ticket-shadow" x="-10%%" y="-10%%" width="125%%" height="130%%">
      <feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="%s" flood-opacity="%s"/>
    </filter>
  </defs>

  <g clip-path="url(#wl-card-clip)">
    <rect width="1200" height="420" fill="url(#wl-bg)"/>
    <rect width="1200" height="420" fill="url(#wl-dot-grid)"/>
    <ellipse class="aura" cx="920" cy="200" rx="440" ry="300" fill="url(#wl-cobalt-aura)"/>

    <!-- Status pill -->
    <g transform="translate(68, 44)">
      <rect width="%d" height="30" rx="15" fill="%s" stroke="%s" stroke-width="1"/>
      <circle class="dot-pulse" cx="18" cy="15" r="4" fill="%s"/>
      <circle cx="18" cy="15" r="4" fill="%s"/>
      <text x="31" y="19.5" font-family="%s" font-size="11" font-weight="600" letter-spacing="0.8" fill="%s">%s</text>
    </g>

    <!-- Waitless W line mark + wordmark -->
    <g transform="translate(68, 96)">
      <g transform="scale(0.54)">
        <path d="M12 24 L29 70 L48 36 L67 70 L75 49" fill="none" stroke="%s" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
        <circle class="dot-pulse" cx="85" cy="20" r="9" fill="%s"/>
        <circle class="mark-dot" cx="85" cy="20" r="9" fill="%s"/>
      </g>
      <text x="64" y="39" font-family="%s" font-size="36" font-weight="700" letter-spacing="-1.2" fill="%s">waitless</text>
    </g>

    <!-- Headline -->
    <text x="68" y="204" font-family="%s" font-size="46" font-weight="700" letter-spacing="-1.5" fill="%s">%s</text>
    <text x="68" y="256" font-family="%s" font-size="46" font-weight="700" letter-spacing="-1.5" fill="%s">%s</text>

    <!-- Rotating 3-phrase caption -->
    <g font-family="%s" font-size="17" font-weight="500" fill="%s">
      <text class="p0" x="68" y="302">%s</text>
      <text class="p1" x="68" y="302">%s</text>
      <text class="p2" x="68" y="302">%s</text>
    </g>

    <!-- Signature Waitless queue dots (first cobalt dot lifted off the line) -->
    <g transform="translate(68, 356)">
      <line x1="28" y1="0" x2="148" y2="0" stroke="%s" stroke-width="1.5" stroke-dasharray="3 5"/>
      <circle class="q-lead" cx="8" cy="0" r="6.5" fill="%s"/>
      <circle class="q-d1" cx="38" cy="0" r="5" fill="%s"/>
      <circle class="q-d2" cx="66" cy="0" r="5" fill="%s"/>
      <circle class="q-d3" cx="94" cy="0" r="5" fill="%s"/>
      <circle class="q-d4" cx="122" cy="0" r="5" fill="%s"/>
      <circle class="q-d5" cx="150" cy="0" r="5" fill="%s"/>
    </g>

    <!-- Right floating notched ticket card -->
    <g class="ticket-float" transform="translate(744, 48)" filter="url(#wl-ticket-shadow)">
      <path d="M 20,0 H 372 Q 392,0 392,20 V 184 A 14,14 0 0 0 392,212 V 304 Q 392,324 372,324 H 20 Q 0,324 0,304 V 212 A 14,14 0 0 0 0,184 V 20 Q 0,0 20,0 Z" fill="%s" stroke="%s" stroke-width="1.2"/>

      <!-- Ticket header -->
      <text x="28" y="40" font-family="%s" font-size="11" font-weight="600" letter-spacing="1.4" fill="%s">%s</text>
      <g transform="translate(%d, 22)">
        <rect width="%d" height="24" rx="12" fill="%s" stroke="%s" stroke-width="1"/>
        <circle cx="13" cy="12" r="3.5" fill="%s"/>
        <text x="24" y="16" font-family="%s" font-size="11" font-weight="600" fill="%s">%s</text>
      </g>

      <!-- Giant tabular ticket number -->
      <text class="num-breathe" x="196" y="128" text-anchor="middle" font-family="%s" font-size="80" font-weight="800" letter-spacing="-3" fill="%s">%s</text>
      <text x="196" y="164" text-anchor="middle" font-family="%s" font-size="13.5" font-weight="500" fill="%s">%s</text>

      <!-- Perforated tear line -->
      <line x1="22" y1="198" x2="370" y2="198" stroke="%s" stroke-width="1.5" stroke-dasharray="6 6"/>

      <!-- Bottom telemetry grid -->
      <g text-anchor="middle">
        <text x="74" y="236" font-family="%s" font-size="10.5" font-weight="600" letter-spacing="1.2" fill="%s">%s</text>
        <text x="74" y="268" font-family="%s" font-size="28" font-weight="700" fill="%s">%s</text>

        <text x="196" y="236" font-family="%s" font-size="10.5" font-weight="600" letter-spacing="1.2" fill="%s">%s</text>
        <text x="196" y="268" font-family="%s" font-size="28" font-weight="700" fill="%s">%s</text>

        <text x="318" y="236" font-family="%s" font-size="10.5" font-weight="600" letter-spacing="1.2" fill="%s">%s</text>
        <text x="318" y="268" font-family="%s" font-size="28" font-weight="700" fill="%s">%s</text>
      </g>

      <!-- Subtle card footer -->
      <text x="196" y="303" text-anchor="middle" font-family="%s" font-size="11" fill="%s" opacity="0.8">lab.esdras.tech/waitless · Go route.go</text>
    </g>
  </g>
  <rect x="0.5" y="0.5" width="1199" height="419" rx="23.5" fill="none" stroke="%s"/>
</svg>`,
		html.EscapeString(titleText),
		html.EscapeString(descText),
		pal.bgStart, pal.bgEnd,
		pal.accent, pal.auraOpacity, pal.accent,
		pal.gridDot,
		pal.shadowColor, pal.shadowOpacity,
		// Pill
		pillWidth, pillBg, pal.subtleLine,
		statusDot, statusDot,
		fontMono, pillText, html.EscapeString(pillLabel),
		// Brand mark
		pal.ink, pal.accent, pal.accent,
		fontSans, pal.ink,
		// Headline
		fontSans, pal.ink, html.EscapeString(heroLine1),
		fontSans, pal.accent, html.EscapeString(heroLine2),
		// Rotating captions
		fontSans, pal.muted,
		html.EscapeString(phrase0),
		html.EscapeString(phrase1),
		html.EscapeString(phrase2),
		// Queue dots
		pal.subtleLine,
		pal.accent, pal.muted, pal.muted, pal.muted, pal.muted, pal.muted,
		// Ticket shell
		pal.cardBg, pal.cardBorder,
		fontMono, pal.muted, html.EscapeString(nowServingLbl),
		deskX, deskWidth, pal.accentSoft, pal.accentBorder,
		statusDot, fontMono, pal.accent, html.EscapeString(desk),
		// Ticket number + next line
		fontSans, pal.ink, html.EscapeString(currentNum),
		fontSans, pal.muted, html.EscapeString(nextLine),
		// Perforation
		pal.subtleLine,
		// 3 telemetry columns
		fontMono, pal.muted, html.EscapeString(waitingLbl),
		fontSans, pal.ink, html.EscapeString(waitingVal),
		fontMono, pal.muted, html.EscapeString(servedLbl),
		fontSans, pal.ink, html.EscapeString(servedVal),
		fontMono, pal.muted, html.EscapeString(paceLbl),
		fontSans, pal.ink, html.EscapeString(paceVal),
		// Footer + outer frame
		fontMono, pal.muted,
		pal.borderOuter,
	)
}
