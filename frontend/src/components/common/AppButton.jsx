import { Button, CircularProgress } from "@mui/material";
import { colors, shadows, radius, transitions } from "../../design-system";

export default function AppButton({
  children,
  variant = "gradient", // "gradient" | "secondary" | "outlined" | "danger" | "success" | "ghost" | "soft"
  size = "medium",      // "small" | "medium" | "large"
  loading = false,
  loadingText,
  disabled = false,
  fullWidth = false,
  startIcon,
  endIcon,
  sx = {},
  ...props
}) {
  let variantStyles = {};

  if (variant === "gradient") {
    variantStyles = {
      background: colors.brand.gradient,
      color: "#FFFFFF",
      boxShadow: shadows.brand,
      border: "none",
      "&:hover": {
        background: colors.brand.gradientHover,
        boxShadow: shadows.brandHover,
        transform: "translateY(-1.5px)",
      },
      "&:active": {
        transform: "translateY(0px)",
        boxShadow: shadows.sm,
      },
    };
  } else if (variant === "secondary") {
    variantStyles = {
      background: (theme) =>
        theme.palette.mode === "dark" ? "rgba(255, 255, 255, 0.06)" : "rgba(15, 23, 42, 0.05)",
      color: "text.primary",
      boxShadow: "none",
      border: "1px solid",
      borderColor: "divider",
      "&:hover": {
        background: (theme) =>
          theme.palette.mode === "dark" ? "rgba(255, 255, 255, 0.12)" : "rgba(15, 23, 42, 0.08)",
        transform: "translateY(-1px)",
      },
    };
  } else if (variant === "outlined") {
    variantStyles = {
      background: "transparent",
      color: "primary.main",
      border: "1.5px solid",
      borderColor: "primary.main",
      boxShadow: "none",
      "&:hover": {
        background: colors.brand.subtleBg,
        borderColor: colors.brand[600],
        transform: "translateY(-1px)",
      },
    };
  } else if (variant === "danger") {
    variantStyles = {
      background: "linear-gradient(135deg, #EF4444 0%, #DC2626 100%)",
      color: "#FFFFFF",
      boxShadow: "0 4px 14px rgba(239, 68, 68, 0.35)",
      "&:hover": {
        background: "linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)",
        boxShadow: "0 6px 18px rgba(239, 68, 68, 0.45)",
        transform: "translateY(-1.5px)",
      },
    };
  } else if (variant === "success") {
    variantStyles = {
      background: "linear-gradient(135deg, #22C55E 0%, #16A34A 100%)",
      color: "#FFFFFF",
      boxShadow: "0 4px 14px rgba(34, 197, 94, 0.35)",
      "&:hover": {
        background: "linear-gradient(135deg, #16A34A 0%, #15803D 100%)",
        boxShadow: "0 6px 18px rgba(34, 197, 94, 0.45)",
        transform: "translateY(-1.5px)",
      },
    };
  } else if (variant === "ghost") {
    variantStyles = {
      background: "transparent",
      color: "text.secondary",
      boxShadow: "none",
      "&:hover": {
        background: (theme) =>
          theme.palette.mode === "dark" ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.04)",
        color: "text.primary",
      },
    };
  } else if (variant === "soft") {
    variantStyles = {
      background: colors.brand.subtleBg,
      color: "primary.main",
      boxShadow: "none",
      "&:hover": {
        background: "rgba(99, 102, 241, 0.16)",
      },
    };
  }

  // Sizing specs
  const sizeStyles = {
    small: { py: 0.8, px: 2, fontSize: "0.8125rem", borderRadius: radius.sm, minHeight: 36 },
    medium: { py: 1.15, px: 2.8, fontSize: "0.9375rem", borderRadius: radius.md, minHeight: 46 },
    large: { py: 1.5, px: 3.5, fontSize: "1.05rem", borderRadius: radius.lg, minHeight: 52 },
  }[size] || { py: 1.15, px: 2.8, fontSize: "0.9375rem", borderRadius: radius.md, minHeight: 46 };

  return (
    <Button
      variant={variant === "outlined" || variant === "ghost" ? "text" : "contained"}
      disabled={disabled || loading}
      fullWidth={fullWidth}
      startIcon={!loading ? startIcon : null}
      endIcon={!loading ? endIcon : null}
      {...props}
      sx={{
        fontWeight: 600,
        textTransform: "none",
        letterSpacing: "0.2px",
        transition: transitions.normal,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        whiteSpace: "nowrap",
        ...sizeStyles,
        ...variantStyles,
        ...(disabled && {
          opacity: 0.5,
          cursor: "not-allowed",
          pointerEvents: "none",
        }),
        ...sx,
      }}
    >
      {loading ? (
        <>
          <CircularProgress
            size={size === "small" ? 16 : 20}
            color="inherit"
            sx={{ mr: loadingText || children ? 1.5 : 0 }}
          />
          {loadingText || children}
        </>
      ) : (
        children
      )}
    </Button>
  );
}