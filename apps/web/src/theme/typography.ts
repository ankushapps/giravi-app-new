export const typography = {
  fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Helvetica Neue", sans-serif',
  
  // Mobile-first responsive typography
  h1: {
    fontSize: '1.75rem',    // 28px mobile
    fontWeight: 700,
    lineHeight: 1.2,
    letterSpacing: '-0.02em',
    '@media (min-width:600px)': {
      fontSize: '2.25rem',  // 36px tablet+
    },
  },
  h2: {
    fontSize: '1.5rem',     // 24px mobile
    fontWeight: 600,
    lineHeight: 1.3,
    letterSpacing: '-0.01em',
    '@media (min-width:600px)': {
      fontSize: '1.875rem', // 30px tablet+
    },
  },
  h3: {
    fontSize: '1.25rem',    // 20px mobile
    fontWeight: 600,
    lineHeight: 1.4,
    '@media (min-width:600px)': {
      fontSize: '1.5rem',   // 24px tablet+
    },
  },
  h4: {
    fontSize: '1.125rem',   // 18px mobile
    fontWeight: 600,
    lineHeight: 1.4,
    '@media (min-width:600px)': {
      fontSize: '1.25rem',  // 20px tablet+
    },
  },
  h5: {
    fontSize: '1rem',       // 16px mobile
    fontWeight: 600,
    lineHeight: 1.5,
    '@media (min-width:600px)': {
      fontSize: '1.125rem', // 18px tablet+
    },
  },
  h6: {
    fontSize: '0.9375rem',  // 15px mobile
    fontWeight: 600,
    lineHeight: 1.5,
    '@media (min-width:600px)': {
      fontSize: '1rem',     // 16px tablet+
    },
  },
  body1: {
    fontSize: '1rem',       // 16px
    fontWeight: 400,
    lineHeight: 1.6,
    letterSpacing: '0.00938em',
  },
  body2: {
    fontSize: '0.875rem',   // 14px
    fontWeight: 400,
    lineHeight: 1.57,
    letterSpacing: '0.01071em',
  },
  button: {
    fontSize: '0.9375rem',  // 15px
    fontWeight: 500,
    lineHeight: 1.75,
    letterSpacing: '0.02857em',
    textTransform: 'none' as const,
  },
  caption: {
    fontSize: '0.75rem',    // 12px
    fontWeight: 400,
    lineHeight: 1.66,
    letterSpacing: '0.03333em',
  },
  overline: {
    fontSize: '0.75rem',    // 12px
    fontWeight: 600,
    lineHeight: 2.66,
    letterSpacing: '0.08333em',
    textTransform: 'uppercase' as const,
  },
  subtitle1: {
    fontSize: '1rem',       // 16px
    fontWeight: 500,
    lineHeight: 1.75,
    letterSpacing: '0.00938em',
  },
  subtitle2: {
    fontSize: '0.875rem',   // 14px
    fontWeight: 500,
    lineHeight: 1.57,
    letterSpacing: '0.00714em',
  },
}
