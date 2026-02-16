# KodNest Premium Build System

Design system for a serious B2C product. Calm, intentional, coherent, confident.

---

## Design philosophy

- **Calm, intentional, coherent, confident**
- Not flashy, not loud, not playful, not hackathon-style
- No gradients, no glassmorphism, no neon, no animation noise

---

## Color system (max 4 in use)

| Role       | Token              | Value     |
|-----------|--------------------|-----------|
| Background| `--kn-color-bg`    | `#F7F6F3` |
| Primary text | `--kn-color-text` | `#111111` |
| Accent    | `--kn-color-accent`| `#8B0000` (deep red) |
| Success   | `--kn-color-success` | `#4A5D4A` (muted green) |
| Warning   | `--kn-color-warning` | `#8B6914` (muted amber) |

Derivatives (borders, muted text) use the same palette. No extra colors.

---

## Typography

- **Headings:** Serif (Libre Baskerville), large, confident, generous spacing
- **Body:** Sans-serif (Source Sans 3), 16–18px, line-height 1.6–1.8
- **Text blocks:** Max width 720px
- No decorative fonts, no random sizes

---

## Spacing scale

Use only: **8px, 16px, 24px, 40px, 64px**

Tokens: `--kn-space-1` (8px) through `--kn-space-5` (64px). Never use values like 13px or 27px.

---

## Global layout (every page)

1. **Top Bar** — Project name (left), Progress Step X / Y (center), Status badge (right)
2. **Context Header** — One large serif headline, one-line subtext, clear purpose
3. **Primary Workspace (70%)** — Main product interaction; clean cards, predictable components
4. **Secondary Panel (30%)** — Step explanation, copyable prompt box, actions (Copy, Build in Lovable, It Worked, Error, Add Screenshot)
5. **Proof Footer** — Checklist: □ UI Built □ Logic Working □ Test Passed □ Deployed (each requires user proof)

---

## Components

- **Primary button:** Solid deep red (`--kn-color-accent`)
- **Secondary button:** Outlined, same radius and hover behavior
- **Hover:** 150–200ms ease-in-out everywhere
- **Border radius:** 6px (`--kn-radius`) everywhere
- **Inputs:** Clean borders, no heavy shadows, clear focus (accent border)
- **Cards:** Subtle border only, no drop shadows, padding from spacing scale

---

## Interaction

- **Transitions:** 150–200ms, ease-in-out. No bounce, no parallax.

---

## Error & empty states

- **Errors:** Explain what went wrong and how to fix it. Never blame the user.
- **Empty states:** Provide the next action. Never feel dead.

---

## File structure

```
kodnest-design-system/
  index.css      ← Entry (imports all)
  tokens.css     ← Colors, spacing, type, duration
  base.css       ← Reset, typography
  layout.css     ← Top bar, context header, workspace, panel, proof footer
  components.css ← Buttons, inputs, cards, badges, prompt box, proof items, error/empty
  demo.html      ← Layout + component demo (no product features)
  DESIGN-SYSTEM.md
```

Use `index.css` in the app. Use class names prefixed with `kn-` for all design-system UI. No visual drift: one mind designed it.
