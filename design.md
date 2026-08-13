# Snip Design System

Inspired by the lovable.dev visual language: dark, minimal, warm-gradient hero, pill-input centerpiece, rounded surface cards.

---

## Color tokens

| Token | Value | Usage |
|-------|-------|-------|
| `--bg` | `#0d0d10` | Page background |
| `--surface` | `#17171c` | Card / form surface |
| `--surface-raised` | `#1e1e26` | Table row hover, input focus bg |
| `--border` | `rgba(255,255,255,0.08)` | Subtle borders |
| `--border-strong` | `rgba(255,255,255,0.15)` | Input border on hover/focus |
| `--text` | `#f0f0f4` | Primary body text |
| `--text-muted` | `#7a7a99` | Sublines, table headers, placeholder |
| `--accent-start` | `#ff6b6b` | Gradient left / coral |
| `--accent-mid` | `#e040a0` | Gradient center / pink |
| `--accent-end` | `#7c5cfc` | Gradient right / violet |
| `--success` | `#34d97b` | Success messages |
| `--error` | `#ff6b6b` | Error messages |
| `--link` | `#a78bfa` | Anchor text |

### Accent gradient
```css
background: linear-gradient(135deg, #ff6b6b 0%, #e040a0 50%, #7c5cfc 100%);
```

---

## Typography

| Token | Value |
|-------|-------|
| Font stack | `"Inter", "Segoe UI", system-ui, sans-serif` |
| `--text-hero` | `clamp(2rem, 5vw, 3rem)`, weight 700 |
| `--text-subline` | `1rem`, weight 400, `--text-muted` |
| `--text-label` | `0.8125rem`, weight 600, letter-spacing 0.06em, uppercase |
| `--text-body` | `0.9375rem`, weight 400 |
| `--text-small` | `0.8125rem` |

---

## Spacing scale

`4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96 px`

---

## Border radii

| Token | Value | Usage |
|-------|-------|-------|
| `--radius-pill` | `9999px` | Main URL input + Shorten button |
| `--radius-card` | `20px` | Surface cards |
| `--radius-badge` | `8px` | Small buttons, Refresh |

---

## Shadows & glow

```css
/* Card lift */
box-shadow: 0 0 0 1px rgba(255,255,255,0.06), 0 8px 40px rgba(0,0,0,0.5);

/* Input focus ring */
box-shadow: 0 0 0 3px rgba(224,64,160,0.35);

/* Hero glow — MUST be position:fixed; left:0; right:0 to span full viewport */
background: radial-gradient(ellipse 80% 60% at 50% -10%, rgba(224,64,160,0.22) 0%, transparent 70%);
```

---

## Element mapping

| Snip element | Design role |
|---|---|
| Page `<h1>Snip</h1>` | Hero headline — `--text-hero`, centered |
| Subline paragraph | Hero subline — `--text-subline`, centered, `--text-muted` |
| URL form + Shorten button | Chat-style pill input — `--radius-pill`, full-width max-capped, gradient button |
| Success / error notices | Inline badge below input — `--success` / `--error`, small text |
| All Links heading + Refresh | Card section header |
| Links table | Surface card — `--surface`, `--radius-card`, card shadow |

---

## Glow rule (critical)

The hero gradient band **must** be rendered as a `position: fixed` pseudo-element or
separate `div` with `left: 0; right: 0; pointer-events: none` so it spans the full
viewport width on any screen size. Do NOT nest it inside the max-width content column —
on wide screens that clips the glow to the column width and leaves the page edges dark.
