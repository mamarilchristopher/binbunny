// Values drawn on the design canvas (docs/design/screens/*.dc.html) that theme.ts does not name.
// theme.ts stays exactly as the brand pack ships it.
export const canvas = {
  /** Inactive step dots, Welcome. */
  dotInactive: '#D9CBB4',
  /** Secondary text on Ink, Junk report total card. */
  inkMuted: '#C9CCE0',
  /** Photo tile before its image loads, Review. */
  tilePlaceholder: '#EADFCB',
  /** Quiet pack rows, Home "Everything else I found". */
  quietRow: '#FFFBF4',
  /** Wash over a kept photo, Review. */
  keepOverlay: 'rgba(255, 246, 233, 0.6)',
  /** Corner radius of secondary buttons and stat cards on the canvas. */
  radiusSecondary: 16,
  /** Corner radius of the Ink total card, Junk report. */
  radiusTotalCard: 22,
} as const;
