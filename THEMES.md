# OP Studio theme packs

## Using a pack

Settings changes save immediately in this browser and sync across open tabs on the same origin.

White is the default background. Cream keeps the original design with your saved personal choices. Light and dark mode remain independent. The theme manager never reads or writes the typing workspace.

## Adding a bundled pack

1. Register a stable lowercase ID, display name and optional defaults in the packs map in js/themes.js. IDs come from this map only. Unrecognized saved IDs fall back to the original design.
2. Create a scoped stylesheet alongside css/packs/sample.css and import it at the top of css/themes.css. Use html[data-pack="your-id"] body.material for shared values and append .dark to the body selector for dark variants. Keep custom keyframe names unique. Leave layout sizing, positioning, scrolling and hit areas to the existing application CSS.
3. Place licensed artwork under assets and reference it with CSS url() paths relative to the pack stylesheet. Use transparent edges for overlays. Backgrounds and frames must leave text and faces visible. Include attribution and license files as required.
4. Check the pack in both modes and at phone, tablet and desktop widths. Exercise reduced motion, long notes, partial and complete typings, Saved Typings, published cards and keyboard navigation. Run node --test tests/*.test.js.

## Preference resolution

| Field | Existing localStorage key | Allowed values in pack defaults |
| --- | --- | --- |
| font | opsFont | default, pixel, times, hand, script |
| highlights | opsHighlights | glass, heritage |
| lighting | opsDecorativeLighting | off, low, medium, high |
| format | opsResultFormat | standard, functions, letters, axes |
| colors | opsResultColors | "true", "false" |

The first listed value is the application fallback except for colors, which defaults to "false". An explicit stored value always wins, including default, off and false. Missing keys inherit from the current pack. Only the selected ID is stored in opsThemePack. To add a bundled typeface, register its key in the font values in js/themes.js and add its @font-face and data-font selector to css/fonts.css. Include a radio in index.html if it should also be independently selectable.

## Style hooks

| Layer | Tokens and hooks |
| --- | --- |
| Palette | --page-bg, --surface-bg, --soft-bg, --text-color, --secondary-text, --accent-color, --control-bg, --control-hover-bg |
| Background | --pack-background, --pack-background-size, --pack-texture, --pack-texture-size. Texture repeats above the background. |
| Materials | --mat-face, --mat-sheen, --mat-key, --mat-over, --mat-well, --mat-light, --mat-edge, --pack-surface |
| Borders and depth | --pack-border and --pack-shadow accept box-shadow layers. --mat-bevel, --mat-inset, --mat-lift and --mat-pop are shared across controls and menus. |
| Buttons | --pack-button accepts a CSS image. --pack-button-shadow accepts a shadow list. |
| Lighting | The shared sunlight overlay uses --light-level. Keep data-lighting independent of panel and control styling. |
| Header and navigation | --pack-illustration, --pack-illustration-size, --pack-profile, --pack-settings, --pack-notifications accept local artwork or sizing as applicable. Button labels and sizing remain in HTML. |
| Portraits | --pack-frame accepts a transparent image and --pack-frame-shadow adds an inset edge. The shared portrait wrapper keeps the frame outside image data. |
| Coins | --pack-coin accepts a background image. Target .coin-row[data-coin="od"] to specialize it. Keep rainbow fills and note controls untouched. |
| Progress | --pack-label, --pack-track, --pack-progress, --pack-highlight, --pack-glow color the existing SVG. |
| Emblems | --pack-emblem supplies artwork for a unique remaining type. Target .center-top-stats[data-complete-type] using its canonical type label for individual emblems. The label is independent of display format. |
| Motion | --pack-loading and --pack-completion accept CSS animation shorthand. css/themes.css gates these animations on reduced-motion preferences. Completion uses exactly one remaining type. |

The default pack leaves data-pack absent. Keep pack-specific CSS scoped so importing additional packs leaves the original design unchanged.

## Appearance presets and local backdrops

Theme & background saves one selection in opsThemePack for both appearance modes. Font and lighting preferences take precedence over theme defaults. Retired themes and uploaded backgrounds fall back to White. Existing image data stays in browser storage.

The evergreen photograph is [Sylwia Bartyzel's close-up of a pine branch](https://unsplash.com/photos/close-up-of-a-pine-branch-with-bokeh-lights-NMQNlj7BkeM), bundled locally under the [Unsplash License](https://unsplash.com/license). The botanical SVG, gradient lighting and seeded bokeh and stars are original.
