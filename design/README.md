# design

```text
design
└── tokens.json         Colors, semantic roles, ticket states, type, space, radius, shadow, motion, breakpoints
```

`tokens.json` is the single source of truth for the look of Waitless. `apps/web/scripts/tokens.mjs`
turns it into CSS custom properties (`apps/web/app/tokens.css`) before every dev run and build,
and the brand book in `docs/brand` uses the same values. To change a color or a size, edit the
token, never the generated CSS.

| Group | Examples |
|---|---|
| `color`, `semantic` | The palette (cobalt `#2f4ae0` as the accent) and its light and dark theme roles |
| `ticketState` | One look per ticket status: waiting, called, served, no-show, cancelled |
| `font`, `type` | Big Shoulders for numbers, Instrument Sans for text, Geist Mono for codes; fluid sizes for ticket and board |
| `space`, `radius`, `shadow` | 4 px grid |
| `motion` | Easing curves (`easeOut`, `easeSpring`) and durations (`fast`, `base`, `slow`) shared by every animation |

Brand rules: [BRAND.md](../docs/brand/BRAND.md).
