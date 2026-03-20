# Feature: Colorful Theme System

## Overview

Adds 4 new color-accent themes (Ocean, Forest, Sunset, Lavender) alongside the existing Default theme. Each accent theme has full light and dark variants, giving users 10 total Vuetify theme configurations to choose from. A new color picker button in the desktop navbar provides instant theme switching, and mobile users can change the color theme via the Settings page.

## Requirements

- [x] Define 5 color themes: Default, Ocean, Forest, Sunset, Lavender — each with distinct primary color and background tones
- [x] Each color theme must work correctly in both light and dark mode
- [x] Desktop: color picker button in the navbar (palette icon) with color swatches
- [x] Desktop: Color Theme dropdown in Application Settings → Basic Settings tab
- [x] Mobile: Color Theme picker row in Settings → Application section
- [x] Selection is persisted to `localStorage` and survives page reloads
- [x] No backend changes — purely a frontend feature
- [x] No new npm dependencies

## API Contract

No backend API changes. Theme selection is stored locally only.

## Database Schema Changes

None.

## UI Components

### Desktop (Vuetify)
- `src/views/desktop/MainLayout.vue` — palette icon button in navbar top bar, opens a `v-menu` with 5 colored circular swatches
- `src/views/desktop/app/settings/tabs/AppBasicSettingTab.vue` — new **Color Theme** `v-select` in the Basic Settings card, with color-dot visual per option

### Mobile (Framework7)
- `src/views/mobile/SettingsPage.vue` — new **Color Theme** list item with a `list-item-selection-popup` below the existing Theme picker

## Color Definitions

| Theme | Primary Color | Light Background | Dark Background |
|---|---|---|---|
| Default | `#c67e48` (amber/brown) | `#faf8f4` | `#060504` |
| Ocean | `#1976D2` (blue) | `#f0f6ff` | `#040c18` |
| Forest | `#2E7D32` (green) | `#f1f8f1` | `#041004` |
| Sunset | `#E65100` (deep orange) | `#fff8f0` | `#180800` |
| Lavender | `#7B1FA2` (purple) | `#f9f0ff` | `#0f0418` |

## Files Changed

| File | Change |
|---|---|
| `src/core/theme.ts` | Added `ColorThemeType` enum, `ColorThemeDefinition` interface, `ALL_COLOR_THEMES` array |
| `src/core/setting.ts` | Added `colorTheme: string` to `ApplicationSettings` interface; default `'default'` |
| `src/stores/setting.ts` | Added `setColorTheme()` action |
| `src/lib/settings.ts` | Added `getColorTheme()` helper |
| `src/desktop-main.ts` | Added `buildVuetifyThemes()` function; registers 10 named Vuetify themes dynamically |
| `src/DesktopApp.vue` | Added `getVuetifyThemeName()` helper; startup & system theme listener now use color-specific theme names |
| `src/MobileApp.vue` | Framework7 `colors.primary` reads `colorTheme` setting at init |
| `src/styles/mobile/global.scss` | `--dp-primary-color` now uses `var(--f7-theme-color)` for datepicker consistency |
| `src/views/desktop/MainLayout.vue` | Added palette picker button + `currentColorTheme` computed |
| `src/views/base/settings/AppSettingsPageBase.ts` | Added `ColorThemeOption` interface and `allColorThemes` computed |
| `src/views/desktop/app/settings/tabs/AppBasicSettingTab.vue` | Added Color Theme `v-select` with color dot indicators |
| `src/views/mobile/SettingsPage.vue` | Added Color Theme list item and popup picker |
| `src/locales/en.json` | Added keys: `Color Theme`, `Default`, `Ocean`, `Forest`, `Sunset`, `Lavender` |

## Acceptance Criteria

- [x] Switching color theme in the desktop navbar palette picker immediately re-renders the UI with the new accent color
- [x] Switching color theme in Application Settings also immediately re-renders
- [x] Switching color theme on mobile triggers a page reload and the new color is applied
- [x] Light/dark mode toggle continues to work independently of color theme
- [x] `auto` (system default) light/dark mode respects the selected color theme
- [x] Color theme selection survives page reload
- [x] Existing users with no `colorTheme` in localStorage default to `'default'` (backward compatible)
