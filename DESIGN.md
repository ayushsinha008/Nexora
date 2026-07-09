---
name: Nexora Fluid System
colors:
  surface: '#fcf8f8'
  surface-dim: '#dcd9d9'
  surface-bright: '#fcf8f8'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f6f3f2'
  surface-container: '#f1eded'
  surface-container-high: '#ebe7e7'
  surface-container-highest: '#e5e2e1'
  on-surface: '#1c1b1b'
  on-surface-variant: '#444749'
  inverse-surface: '#313030'
  inverse-on-surface: '#f3f0ef'
  outline: '#74777a'
  outline-variant: '#c4c7c9'
  surface-tint: '#5c5f61'
  primary: '#010203'
  on-primary: '#ffffff'
  primary-container: '#1a1d1f'
  on-primary-container: '#828587'
  inverse-primary: '#c5c7c9'
  secondary: '#306578'
  on-secondary: '#ffffff'
  secondary-container: '#b3e7fe'
  on-secondary-container: '#35697d'
  tertiary: '#020014'
  on-tertiary: '#ffffff'
  tertiary-container: '#1e124a'
  on-tertiary-container: '#887cba'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e1e2e5'
  primary-fixed-dim: '#c5c7c9'
  on-primary-fixed: '#191c1e'
  on-primary-fixed-variant: '#444749'
  secondary-fixed: '#baeaff'
  secondary-fixed-dim: '#9acee4'
  on-secondary-fixed: '#001f29'
  on-secondary-fixed-variant: '#114d60'
  tertiary-fixed: '#e6deff'
  tertiary-fixed-dim: '#cbbeff'
  on-tertiary-fixed: '#1d1149'
  on-tertiary-fixed-variant: '#493e77'
  background: '#fcf8f8'
  on-background: '#1c1b1b'
  surface-variant: '#e5e2e1'
typography:
  hero-display:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
  title-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-xs:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  container-max: 1440px
  margin-desktop: 32px
  margin-mobile: 16px
  gutter: 24px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 24px
---

## Brand & Style

The design system is centered on a **Modern Corporate** aesthetic with a focus on high-clarity productivity. It balances professional utility with a soft, approachable friendliness, moving away from rigid enterprise software toward a more "human" workspace.

The style leverages **Minimalism** and **Soft Tonal Layering**. It utilizes a light gray-to-white canvas to reduce cognitive load, punctuated by a sophisticated pastel palette that serves as functional signifiers for categories, priorities, and status updates. The interface should feel spacious, organized, and lightweight, evoking an emotional response of calm focus and accomplishment.

## Colors

The color strategy uses a **Deep Charcoal (#1A1D1F)** for primary actions and high-contrast text, ensuring accessibility. The background is a very soft **Cool Gray (#F4F7F9)**, which allows white surface cards to pop with minimal shadow work.

The accent palette is composed of six desaturated pastels. These are not merely decorative; they are assigned to task categories and progress states:
- **Uranian Blue & Columbia:** Navigation, neutral tasks, and calm states.
- **Celadon:** Success, completion, and low priority.
- **Sunset & Peach:** Warnings, high priority, and active attention.
- **Periwinkle:** Creative tasks and secondary highlights.

## Typography

This design system uses **Inter** exclusively to maintain a clean, systematic look that prioritizes legibility at small sizes (essential for task lists and metadata). 

The hierarchy is strictly enforced:
- **Display and Headlines:** Use Bold (700) or Semi-Bold (600) weights with slight negative letter spacing to feel "tight" and modern.
- **Body Text:** Uses Regular (400) for high readability in task descriptions and comments.
- **Labels:** Use Medium (500) or Semi-Bold (600) at smaller scales (11px-12px) to ensure metadata remains scannable without competing with primary headings.

## Layout & Spacing

The layout utilizes a **Fixed Grid** system for desktop, centered within a maximum container width of 1440px. The interface is split into a fixed-width sidebar (280px) and a fluid content area.

- **Desktop (12 columns):** 32px outer margins, 24px gutters.
- **Tablet (8 columns):** 24px outer margins, 16px gutters.
- **Mobile (4 columns):** 16px outer margins, 12px gutters.

Spacing follows an 8px base unit. Most card internals use 16px or 24px padding to maintain the "airy" feel observed in the reference style.

## Elevation & Depth

Visual hierarchy is achieved through **Tonal Layers** rather than heavy shadows. 

1. **Level 0 (Background):** The neutral light gray base (#F4F7F9).
2. **Level 1 (Cards/Sidebar):** Pure white surfaces (#FFFFFF) with a very soft, diffused ambient shadow (Color: #000, Opacity: 4%, Y: 4, Blur: 20).
3. **Level 2 (Modals/Overlays):** White surfaces with a more pronounced shadow (Opacity: 8%, Y: 8, Blur: 30) and a subtle 1px border (#E8ECEF).

Interactive elements like buttons use a subtle "press" effect, decreasing elevation rather than increasing it, to simulate a tactile physical surface.

## Shapes

The design system uses a generous **2xl (Rounded)** shape language to reinforce the approachable brand personality.

- **Main Containers/Cards:** 1.5rem (24px) corner radius.
- **Buttons and Inputs:** 0.75rem (12px) corner radius.
- **Chips/Badges:** Full pill-shape (999px) for status indicators.
- **Progress Rings:** Use rounded stroke caps for a smoother visual finish.

## Components

### Buttons
Primary buttons are solid charcoal (#1A1D1F) with white text. Secondary buttons use a light gray ghost style or a subtle tint of the primary color with 10% opacity.

### Cards
Cards are the primary organizational unit. They must have a white background, 24px corner radius, and 24px internal padding. For task cards, use a 4px left-border accent using the status palette to indicate priority or category.

### Progress Rings
Circular indicators should use a 10-12% stroke width. The background track should be a very light gray (#E8ECEF) with the active track using a primary or secondary accent color.

### Navigation (Sidebar)
The sidebar uses a clean, vertical list. Active states are indicated by a soft background highlight (using #F4F7F9 or a pastel tint) and a Bold font weight. Icons should be linear, 24px, with a 2px stroke weight.

### Input Fields
Fields use a subtle #F4F7F9 background with no border in their default state. Upon focus, they transition to a white background with a 1px border in Uranian Blue and a soft glow effect.

### Chips & Tags
Used for status (e.g., "In Progress," "Completed"). These should have 12px padding (horizontal) and use the pastel palette with high-contrast text of the same hue (darkened).