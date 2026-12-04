# Uncertainty display style

Use the same state label, icon, and color wherever a traveler sees these data
states. Keep the value and its context visible beside the badge.

| State | English label | Japanese label | Icon | Color |
| --- | --- | --- | --- | --- |
| Partial | Partial | 一部 | `CircleDashed` | Amber |
| Estimated | Estimated | 推定 | `Calculator` | Sky blue |
| Unverified | Not verified | 未確認 | `CircleHelp` | Slate |
| Unavailable | Unavailable | 不明 | `CircleMinus` | Zinc |

An estimate or partial result keeps its existing range and scope explanation.
An unavailable value stays unavailable; this presentation never supplies a
numeric fallback or suppresses the state.
