import { createTheme, ThemeOptions } from '@mui/material/styles';

// Arc-inspired + Material-You color palette
export const lightPalette = {
  primary: {
    main: '#6366f1', // Indigo
    light: '#8b87ff',
    dark: '#4f46e5',
    contrastText: '#ffffff',
  },
  secondary: {
    main: '#ec4899', // Pink
    light: '#f472b6',
    dark: '#db2777',
    contrastText: '#ffffff',
  },
  tertiary: {
    main: '#06b6d4', // Cyan
    light: '#22d3ee',
    dark: '#0891b2',
    contrastText: '#ffffff',
  },
  background: {
    default: '#fafbfe',
    paper: '#ffffff',
    sidebar: '#f8fafc',
    elevated: '#ffffff',
  },
  surface: {
    main: '#f1f5f9',
    light: '#f8fafc',
    dark: '#e2e8f0',
  },
  text: {
    primary: '#0f172a',
    secondary: '#64748b',
    disabled: '#94a3b8',
  },
  border: {
    light: '#e2e8f0',
    main: '#cbd5e1',
    dark: '#94a3b8',
  },
  accent: {
    purple: '#8b5cf6',
    blue: '#3b82f6',
    green: '#10b981',
    yellow: '#f59e0b',
    red: '#ef4444',
    orange: '#f97316',
  },
};

export const darkPalette = {
  primary: {
    main: '#818cf8', // Lighter indigo for dark mode
    light: '#a5b4fc',
    dark: '#6366f1',
    contrastText: '#ffffff',
  },
  secondary: {
    main: '#f472b6', // Lighter pink for dark mode
    light: '#f9a8d4',
    dark: '#ec4899',
    contrastText: '#000000',
  },
  tertiary: {
    main: '#22d3ee', // Lighter cyan for dark mode
    light: '#67e8f9',
    dark: '#06b6d4',
    contrastText: '#000000',
  },
  background: {
    default: '#0f172a',
    paper: '#1e293b',
    sidebar: '#1e293b',
    elevated: '#334155',
  },
  surface: {
    main: '#334155',
    light: '#475569',
    dark: '#1e293b',
  },
  text: {
    primary: '#f8fafc',
    secondary: '#cbd5e1',
    disabled: '#64748b',
  },
  border: {
    light: '#334155',
    main: '#475569',
    dark: '#64748b',
  },
  accent: {
    purple: '#a78bfa',
    blue: '#60a5fa',
    green: '#34d399',
    yellow: '#fbbf24',
    red: '#f87171',
    orange: '#fb923c',
  },
};

// Arc-inspired spacing and sizing
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const borderRadius = {
  none: 0,
  sm: 6,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
};

export const shadows = {
  light: {
    sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
    xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
  },
  dark: {
    sm: '0 1px 2px 0 rgb(0 0 0 / 0.3)',
    md: '0 4px 6px -1px rgb(0 0 0 / 0.4), 0 2px 4px -2px rgb(0 0 0 / 0.4)',
    lg: '0 10px 15px -3px rgb(0 0 0 / 0.4), 0 4px 6px -4px rgb(0 0 0 / 0.4)',
    xl: '0 20px 25px -5px rgb(0 0 0 / 0.4), 0 8px 10px -6px rgb(0 0 0 / 0.4)',
  },
};

// Animation settings
export const animation = {
  fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)',
  medium: '250ms cubic-bezier(0.4, 0, 0.2, 1)',
  slow: '350ms cubic-bezier(0.4, 0, 0.2, 1)',
  spring: '300ms cubic-bezier(0.175, 0.885, 0.32, 1.275)',
};

declare module '@mui/material/styles' {
  interface Palette {
    tertiary: Palette['primary'];
    surface: {
      main: string;
      light: string;
      dark: string;
    };
    border: {
      light: string;
      main: string;
      dark: string;
    };
    accent: {
      purple: string;
      blue: string;
      green: string;
      yellow: string;
      red: string;
      orange: string;
    };
  }

  interface PaletteOptions {
    tertiary?: PaletteOptions['primary'];
    surface?: {
      main: string;
      light: string;
      dark: string;
    };
    border?: {
      light: string;
      main: string;
      dark: string;
    };
    accent?: {
      purple: string;
      blue: string;
      green: string;
      yellow: string;
      red: string;
      orange: string;
    };
  }

  interface TypeBackground {
    sidebar: string;
    elevated: string;
  }
}

export const createArcTheme = (mode: 'light' | 'dark'): ThemeOptions => {
  const palette = mode === 'light' ? lightPalette : darkPalette;
  const currentShadows = mode === 'light' ? shadows.light : shadows.dark;

  return {
    palette: {
      mode,
      ...palette,
    },
    typography: {
      fontFamily: '"Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      h1: {
        fontSize: '2.25rem',
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacing: '-0.025em',
      },
      h2: {
        fontSize: '1.875rem',
        fontWeight: 600,
        lineHeight: 1.3,
        letterSpacing: '-0.025em',
      },
      h3: {
        fontSize: '1.5rem',
        fontWeight: 600,
        lineHeight: 1.4,
        letterSpacing: '-0.02em',
      },
      h4: {
        fontSize: '1.25rem',
        fontWeight: 600,
        lineHeight: 1.5,
      },
      h5: {
        fontSize: '1.125rem',
        fontWeight: 600,
        lineHeight: 1.5,
      },
      h6: {
        fontSize: '1rem',
        fontWeight: 600,
        lineHeight: 1.5,
      },
      body1: {
        fontSize: '1rem',
        lineHeight: 1.6,
      },
      body2: {
        fontSize: '0.875rem',
        lineHeight: 1.5,
      },
      caption: {
        fontSize: '0.75rem',
        lineHeight: 1.4,
        color: palette.text.secondary,
      },
    },
    shape: {
      borderRadius: borderRadius.md,
    },
    spacing: (factor: number) => spacing.sm * factor,
    shadows: [
      'none',
      currentShadows.sm,
      currentShadows.md,
      currentShadows.lg,
      currentShadows.xl,
      // Add more shadow levels as needed
      ...Array(20).fill(currentShadows.xl),
    ] as any,
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          '*': {
            boxSizing: 'border-box',
          },
          'html, body': {
            height: '100%',
            margin: 0,
            padding: 0,
          },
          '#root': {
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
          },
          '::-webkit-scrollbar': {
            width: 8,
            height: 8,
          },
          '::-webkit-scrollbar-track': {
            backgroundColor: 'transparent',
          },
          '::-webkit-scrollbar-thumb': {
            backgroundColor: palette.border.main,
            borderRadius: borderRadius.full,
            '&:hover': {
              backgroundColor: palette.border.dark,
            },
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 500,
            borderRadius: borderRadius.md,
            transition: animation.fast,
            '&:hover': {
              transform: 'translateY(-1px)',
            },
          },
          contained: {
            boxShadow: currentShadows.sm,
            '&:hover': {
              boxShadow: currentShadows.md,
            },
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: borderRadius.lg,
            border: `1px solid ${palette.border.light}`,
            boxShadow: currentShadows.sm,
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
          elevation1: {
            boxShadow: currentShadows.sm,
          },
          elevation2: {
            boxShadow: currentShadows.md,
          },
          elevation3: {
            boxShadow: currentShadows.lg,
          },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            backgroundColor: palette.background.paper,
            color: palette.text.primary,
            boxShadow: 'none',
            borderBottom: `1px solid ${palette.border.light}`,
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: {
            backgroundColor: palette.background.sidebar,
            border: 'none',
            borderRight: `1px solid ${palette.border.light}`,
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            borderRadius: borderRadius.md,
            transition: animation.fast,
            '&:hover': {
              backgroundColor: palette.surface.light,
              transform: 'scale(1.05)',
            },
          },
        },
      },
      MuiTextField: {
        styleOverrides: {
          root: {
            '& .MuiOutlinedInput-root': {
              borderRadius: borderRadius.md,
              '& fieldset': {
                borderColor: palette.border.light,
              },
              '&:hover fieldset': {
                borderColor: palette.border.main,
              },
              '&.Mui-focused fieldset': {
                borderColor: palette.primary.main,
                borderWidth: 2,
              },
            },
          },
        },
      },
    },
  };
};