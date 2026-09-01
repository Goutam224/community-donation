import { createTheme } from "@mui/material/styles";
import { colors, shadows, radius, typography, transitions } from "../design-system";

export const buildAppTheme = (mode = "light") => {
  const isDark = mode === "dark";
  const paletteMode = isDark ? colors.neutral.dark : colors.neutral.light;

  return createTheme({
    palette: {
      mode,
      primary: {
        main: colors.brand[500],
        light: colors.brand[400],
        dark: colors.brand[600],
        contrastText: "#FFFFFF",
      },
      secondary: {
        main: "#8B5CF6",
        light: "#A78BFA",
        dark: "#7C3AED",
      },
      success: {
        main: colors.success.main,
        light: colors.success.light,
        dark: colors.success.dark,
      },
      warning: {
        main: colors.warning.main,
        light: colors.warning.light,
        dark: colors.warning.dark,
      },
      error: {
        main: colors.danger.main,
        light: colors.danger.light,
        dark: colors.danger.dark,
      },
      info: {
        main: colors.info.main,
        light: colors.info.light,
        dark: colors.info.dark,
      },
      background: {
        default: paletteMode.bg,
        paper: paletteMode.surface,
      },
      text: {
        primary: paletteMode.textPrimary,
        secondary: paletteMode.textSecondary,
        disabled: paletteMode.textMuted,
      },
      divider: paletteMode.border,
      action: {
        hover: isDark ? "rgba(255, 255, 255, 0.04)" : "rgba(0, 0, 0, 0.03)",
        selected: isDark ? "rgba(99, 102, 241, 0.16)" : "rgba(99, 102, 241, 0.08)",
      },
    },

    shape: {
      borderRadius: 12,
    },

    typography: {
      fontFamily: typography.fontFamily,
      h4: {
        fontWeight: typography.fontWeights.extrabold,
        letterSpacing: typography.letterSpacing.tight,
        fontSize: "1.75rem",
      },
      h5: {
        fontWeight: typography.fontWeights.bold,
        letterSpacing: typography.letterSpacing.tight,
        fontSize: "1.4rem",
      },
      h6: {
        fontWeight: typography.fontWeights.bold,
        letterSpacing: typography.letterSpacing.tight,
        fontSize: "1.15rem",
      },
      subtitle1: {
        fontWeight: typography.fontWeights.semibold,
        fontSize: "1rem",
      },
      subtitle2: {
        fontWeight: typography.fontWeights.semibold,
        fontSize: "0.875rem",
      },
      body1: {
        fontSize: typography.fontSizes.base,
        lineHeight: typography.lineHeights.relaxed,
      },
      body2: {
        fontSize: typography.fontSizes.sm,
        lineHeight: typography.lineHeights.normal,
      },
      button: {
        textTransform: "none",
        fontWeight: typography.fontWeights.semibold,
        letterSpacing: "0.2px",
      },
      caption: {
        fontSize: typography.fontSizes.xs,
        fontWeight: typography.fontWeights.medium,
      },
    },

    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            scrollbarWidth: "thin",
            "&::-webkit-scrollbar": {
              width: "6px",
              height: "6px",
            },
            "&::-webkit-scrollbar-track": {
              background: "transparent",
            },
            "&::-webkit-scrollbar-thumb": {
              background: isDark ? "rgba(255, 255, 255, 0.15)" : "rgba(0, 0, 0, 0.15)",
              borderRadius: "999px",
            },
          },
        },
      },

      MuiCard: {
        defaultProps: {
          elevation: 0,
        },
        styleOverrides: {
          root: {
            borderRadius: radius.lg,
            border: `1px solid ${paletteMode.border}`,
            backgroundImage: "none",
            backgroundColor: paletteMode.surface,
            boxShadow: isDark ? shadows.card.dark : shadows.card.light,
            transition: transitions.normal,
          },
        },
      },

      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
        styleOverrides: {
          root: {
            borderRadius: radius.md,
            fontWeight: typography.fontWeights.semibold,
            textTransform: "none",
            letterSpacing: "0.2px",
            transition: transitions.normal,
          },
        },
      },

      MuiTextField: {
        defaultProps: {
          variant: "outlined",
          fullWidth: true,
        },
      },

      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: radius.md,
            minHeight: "52px",
            fontSize: typography.fontSizes.base,
            backgroundColor: isDark ? "rgba(15, 23, 42, 0.4)" : "#FFFFFF",
            transition: transitions.fast,
            "& .MuiOutlinedInput-notchedOutline": {
              borderColor: paletteMode.border,
              borderWidth: "1.5px",
            },
            "&:hover .MuiOutlinedInput-notchedOutline": {
              borderColor: colors.brand[400],
            },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderColor: colors.brand[500],
              borderWidth: "2px",
              boxShadow: "0 0 0 4px rgba(99, 102, 241, 0.15)",
            },
          },
        },
      },

      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
          },
        },
      },

      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            backgroundColor: isDark ? "#1F2937" : "#0F172A",
            color: "#FFFFFF",
            fontSize: "0.75rem",
            fontWeight: 600,
            borderRadius: radius.sm,
            padding: "6px 12px",
          },
        },
      },

      MuiChip: {
        styleOverrides: {
          root: {
            fontWeight: typography.fontWeights.semibold,
            borderRadius: radius.sm,
          },
        },
      },
    },
  });
};

export default buildAppTheme;
