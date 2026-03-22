# CSS Architecture

This directory contains the global CSS architecture for the Alarm System Frontend application.

## Files

### `variables.css`
Contains all CSS custom properties (design tokens) including:
- **Colors**: Primary, semantic, neutral, and alarm state colors
- **Spacing**: Consistent spacing scale (xs to 2xl)
- **Typography**: Font families, sizes, weights, and line heights
- **Effects**: Shadows, border radius, and transitions
- **Breakpoints**: Responsive design breakpoints

### `globals.css`
Contains global styles and CSS reset including:
- CSS reset for consistent cross-browser rendering
- Base typography styles
- Global element styles (links, buttons, forms)
- Responsive container utility
- Utility classes (sr-only for accessibility)

## Design System

### Color Palette

**Primary Colors:**
- `--color-primary`: #007AFF (iOS blue)
- `--color-primary-hover`: #0051D5
- `--color-primary-active`: #004FC4

**Semantic Colors:**
- `--color-success`: #34C759 (green)
- `--color-warning`: #FF9500 (orange)
- `--color-danger`: #FF3B30 (red)
- `--color-inactive`: #8E8E93 (gray)

**Alarm State Colors:**
- `--color-alarm`: #FF3B30 (red - system alarming)
- `--color-active`: #34C759 (green - system armed)
- `--color-inactive-state`: #8E8E93 (gray - system disarmed)

### Spacing Scale

- `--space-xs`: 4px
- `--space-sm`: 8px
- `--space-md`: 16px
- `--space-lg`: 24px
- `--space-xl`: 32px
- `--space-2xl`: 48px

### Typography

**Font Family:**
```css
--font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Helvetica', 'Arial', sans-serif;
```

**Font Sizes:**
- `--font-size-xs`: 12px
- `--font-size-sm`: 14px
- `--font-size-md`: 16px (base)
- `--font-size-lg`: 20px
- `--font-size-xl`: 24px
- `--font-size-2xl`: 32px

**Font Weights:**
- `--font-weight-regular`: 400
- `--font-weight-medium`: 500
- `--font-weight-semibold`: 600
- `--font-weight-bold`: 700

### Shadows

- `--shadow-sm`: 0 1px 2px rgba(0, 0, 0, 0.05)
- `--shadow-md`: 0 4px 6px rgba(0, 0, 0, 0.07)
- `--shadow-lg`: 0 10px 15px rgba(0, 0, 0, 0.1)

### Border Radius

- `--radius-sm`: 8px
- `--radius-md`: 12px
- `--radius-lg`: 16px
- `--radius-full`: 9999px (fully rounded)

### Transitions

- `--transition-fast`: 150ms ease
- `--transition-normal`: 250ms ease
- `--transition-slow`: 350ms ease

## Responsive Design

### Breakpoints

- `--breakpoint-sm`: 640px (mobile)
- `--breakpoint-md`: 768px (tablet)
- `--breakpoint-lg`: 1024px (desktop)
- `--breakpoint-xl`: 1280px (large desktop)

### Mobile-First Approach

The design system follows a mobile-first approach. Base styles are optimized for mobile devices, with progressive enhancements for larger screens using media queries.

Example:
```css
.container {
  padding: var(--space-md); /* Mobile: 16px */
}

@media (min-width: 768px) {
  .container {
    padding: var(--space-lg); /* Tablet: 24px */
  }
}

@media (min-width: 1024px) {
  .container {
    padding: var(--space-xl); /* Desktop: 32px */
  }
}
```

## Usage

### In Components

Use CSS custom properties in your component styles:

```tsx
// Inline styles
<div style={{
  padding: 'var(--space-md)',
  backgroundColor: 'var(--color-surface)',
  borderRadius: 'var(--radius-md)',
  boxShadow: 'var(--shadow-sm)',
  transition: 'all var(--transition-normal)'
}}>
  Content
</div>
```

### In CSS Modules

```css
/* Component.module.css */
.card {
  padding: var(--space-lg);
  background-color: var(--color-surface);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  transition: all var(--transition-normal);
}

.card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}
```

## Apple-Inspired Design

The design system is inspired by Apple's design language, featuring:
- Clean, minimalist aesthetics
- Ample whitespace
- Subtle shadows and depth
- Smooth transitions and animations
- iOS-style color palette
- San Francisco-inspired typography (system fonts)

## Accessibility

- All interactive elements have proper focus states
- Color contrast meets WCAG AA standards
- Screen reader-only utility class (`.sr-only`) available
- Semantic HTML encouraged
- Keyboard navigation supported

## Testing

CSS architecture tests are located in `__tests__/css-variables.test.tsx` and verify:
- CSS variable references work correctly
- Utility classes are available
- Responsive container classes function properly
