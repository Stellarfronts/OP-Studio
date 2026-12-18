# OP Studio emblem studies

[Interactive prototypes](assets/emblem-preview/index.html) · [Side-by-side artwork](assets/emblem-preview/studies.png)

All three styles use the saved selection keys interpreted by `personalityResult.resolved`. A blank coin contributes no mark. The base flag, shield or circuit housing remains visible. Unresolved animals are never filled from a guessed stack. A partial slider that the result engine already treats as a choice uses that choice.

| Selection | Varsity pennant | Collegiate insignia | Ancient technology |
| --- | --- | --- | --- |
| O / D | Octagonal inset / straight left spine | Octagonal inset / straight left spine | Eight-sided core / flat-backed core |
| Oi / Oe | Left chevron points inward / outward | Same on left of shield | Left signal points inward / outward |
| Di / De | Right chevron points inward / outward | Same on right of shield | Right signal points inward / outward |
| N / S | First stitched letter | Upper-left monogram | Arch / stepped channel |
| F / T | Second stitched letter | Lower-right monogram | Fork / converging circuit |
| C / B | One / two stars above | One / two stars above | One / two upper nodes |
| S / P | One / two stars below | One / two stars below | One / two lower nodes |
| fDe / mDe | Fine broken / thick solid seam | Fine broken / thick solid trim | Interrupted / continuous inner conductor |
| fS / mS | Rising / falling navy stripes | Rising / falling navy stripes | Rising / falling etched traces |
| Int / Ext | Upper hoist ring / diamond | Upper-left ring / diamond | Upper-left ring / diamond |
| Gen / Spec | Lower hoist ring / diamond | Upper-right ring / diamond | Upper-right ring / diamond |
| Last animal | Four marks near tip | Four marks near shield foot | Four terminals below core |

The last-animal diamond occupies one of four positions from left to right in the order C, S, P, B. The two social marks use the existing stored sides (#1/#4 and #2/#3). They are independent of the combined social number.

## Reuse

Load `js/personality.js` and then `js/emblems.js`. Pass a selection object directly to `personalityEmblems.image(selections, style)` for an image element or `personalityEmblems.svg(selections, style)` for a standalone SVG document. Styles are `pennant`, `insignia` and `ancient`. Use an image context to isolate SVG paint IDs. No personal details, theme, random seed, or type label are embedded in the drawing. Use only published selections on public surfaces. No emblem needs to be stored alongside a typing.

Run `node --test tests/emblems.test.js` for the exhaustive engine and drawing checks. Full-size differences can become hard to see at icon size.
