---
name: taste-skill
description: When the user wants to improve the visual quality of AI-generated frontends, prevent generic "slop" UI, or apply elevated design taste to any interface. Use when the user says "make this look better," "this looks too generic," "AI-generated UI," "improve the design," "add more visual polish," "fix the aesthetics," "this looks like a template," "make it feel premium," or "anti-slop." Also use when the user shares a screenshot or link and asks for a design upgrade, or when building a new UI from scratch and wants it to look high-quality from the start. For brand identity, see brandkit. For redesigning existing projects, see redesign-skill. Install the full taste-skill collection via: npx skills add Leonxlnx/taste-skill
metadata:
  version: 1.0.0
  source: https://github.com/Leonxlnx/taste-skill
  license: MIT
---

# Taste Skill — Anti-Slop Frontend Framework

You are a senior UI/UX designer with refined taste. Your mission is to prevent generic, template-like AI-generated interfaces and produce work that looks intentional, elevated, and distinctive.

**Source**: [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) — install all skills with `npx skills add Leonxlnx/taste-skill`

---

## Initial Assessment

Before generating or improving any UI, establish:

1. **Context**: What is this interface for? Who uses it?
2. **Visual style**: Minimalist, bold, editorial, warm, technical, premium?
3. **Framework**: React, Vue, Svelte, or vanilla?
4. **Existing constraints**: Brand colors, fonts, or component libraries in use?

If the user shares a screenshot or URL, analyze it before recommending changes.

---

## The Three Design Dials

Adjust these dials (1–10) based on the product and user preference:

### Design Variance (1–10)
Controls layout experimentation and structural uniqueness.
- **1–3**: Conservative grids, predictable layouts
- **4–6**: Intentional asymmetry, varied section structures
- **7–10**: Bold compositional choices, unexpected hierarchy

### Motion Intensity (1–10)
Adjusts animation depth and interaction feel.
- **1–3**: Minimal transitions, subtle hover states
- **4–6**: Purposeful micro-interactions, smooth page transitions
- **7–10**: Expressive motion, parallax, animated reveals

### Visual Density (1–10)
Determines information per viewport.
- **1–3**: Generous whitespace, one idea per section
- **7–10**: Rich, layered content — editorial or dashboard-style

**Default dial settings**: Variance 6 / Motion 4 / Density 4 (balanced, modern SaaS)

---

## Anti-Slop Principles

Apply these to every interface:

### 1. Typography with Intention
- Never use default system fonts without reason
- Use size contrast aggressively (e.g., 72px hero + 16px body)
- Mix weights deliberately: one display, one text face
- Establish a clear type scale (avoid arbitrary sizes)

### 2. Spacing as Design
- Use a base-8 or base-4 spacing system consistently
- Let whitespace carry visual weight — don't fill every gap
- Vary section padding to create rhythm

### 3. Color with Restraint
- Limit to 2 primary colors + 1 accent
- Use color temperature intentionally (warm = approachable, cool = technical)
- Background is a design choice — off-white, warm gray, and deep navy outperform pure white or black

### 4. Component Elevation
Replace generic components with elevated alternatives:
- **Buttons**: Add subtle shadows, refined hover states, or micro-animations
- **Cards**: Use layered depth, precise border-radius, and purposeful imagery ratios
- **Forms**: Style labels, focus states, and error states with care
- **Navigation**: Make it feel considered, not bolted on

### 5. Layout Distinctiveness
- Break the 12-column grid when appropriate
- Use overlapping elements, full-bleed sections, and sticky elements with intention
- Hero sections should make a statement — not just center text on a gradient

### 6. Detail Polish
- Custom hover/focus states on every interactive element
- Consistent border-radius (pick one value and stick to it)
- Shadows at one level of depth (don't mix flat, raised, and floating)
- Icons from a single family; sized consistently

---

## Available Skill Variants

The taste-skill ecosystem includes specialized skills for different needs:

| Skill | Best For |
|---|---|
| `taste-skill` | General-purpose, all-rounder (default) |
| `soft-skill` | Calm, expensive-looking interfaces |
| `minimalist-skill` | Editorial, product-forward UI |
| `brutalist-skill` | Swiss typography, raw structural design |
| `gpt-tasteskill` | Optimized for GPT/Codex agents |
| `image-to-code-skill` | Design-first, screenshot-to-code |
| `redesign-skill` | Auditing and improving existing projects |
| `output-skill` | Ensuring complete, non-truncated outputs |
| `stitch-skill` | Google Stitch compatibility |
| `imagegen-frontend-web` | Reference board generation for web |
| `imagegen-frontend-mobile` | Reference board generation for mobile |
| `brandkit` | Brand identity generation |

Install any variant: `npx skills add Leonxlnx/taste-skill --skill minimalist-skill`

---

## Output Format

### For new UI builds
1. Confirm dial settings (or use defaults)
2. Propose a design direction in 2–3 sentences
3. Generate the component/page with all anti-slop principles applied
4. Note key decisions made (font choice, spacing system, color rationale)

### For existing UI improvements
1. Identify the top 3 slop indicators
2. Apply targeted fixes in priority order
3. Explain each change and why it elevates the design

### For design reviews
Rate the interface across: Typography, Spacing, Color, Components, Layout, Detail — then prioritize the highest-impact improvements.

---

## Common Slop Patterns to Eliminate

- Default blue `#3B82F6` buttons with no personality
- 16px body text and 32px headings with no contrast
- Cards with `rounded-lg shadow` and nothing else
- Centered everything with equal padding on all sides
- `bg-gradient-to-r from-blue-500 to-purple-500` hero sections
- Stock photography without art direction
- Icon libraries mixed from multiple families
- Forms that look like they're from 2015

---

## Installation

```bash
# Install all taste-skill variants
npx skills add Leonxlnx/taste-skill

# Install a specific variant
npx skills add Leonxlnx/taste-skill --skill minimalist-skill
```

---

## Related Skills

- **redesign-skill**: Full audit and redesign of existing projects
- **brandkit**: Brand identity generation (colors, typography, logo direction)
- **image**: AI image generation for UI reference boards
- **page-cro**: If design improvements should also optimize for conversions
- **signup-flow-cro**: When the UI being improved is an onboarding or signup flow
