import { Card, Box, Typography, Divider } from "@mui/material";
import { colors, shadows, radius, transitions } from "../../design-system";

export default function AppCard({
  children,
  title,
  subtitle,
  icon,
  action,
  headerBorder = false,
  noPadding = false,
  hoverable = false,
  sx = {},
  ...props
}) {
  const hasHeader = Boolean(title || subtitle || icon || action);

  return (
    <Card
      elevation={0}
      {...props}
      sx={{
        borderRadius: radius.lg,
        border: "1px solid",
        borderColor: "divider",
        backgroundColor: "background.paper",
        boxShadow: (theme) =>
          theme.palette.mode === "dark" ? shadows.card.dark : shadows.card.light,
        transition: transitions.normal,
        ...(hoverable && {
          "&:hover": {
            transform: "translateY(-2px)",
            boxShadow: (theme) =>
              theme.palette.mode === "dark" ? shadows.xl : shadows.lg,
          },
        }),
        ...sx,
      }}
    >
      {hasHeader && (
        <>
          <Box
            sx={{
              p: { xs: 2.2, sm: 2.8 },
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
              flexWrap: "wrap",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              {icon && (
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 40,
                    height: 40,
                    borderRadius: radius.md,
                    background: colors.brand.subtleBg,
                    color: "primary.main",
                    flexShrink: 0,
                  }}
                >
                  {icon}
                </Box>
              )}
              <Box>
                {title && (
                  <Typography
                    variant="h6"
                    fontWeight={700}
                    sx={{ fontSize: { xs: "1.05rem", sm: "1.15rem" }, lineHeight: 1.25 }}
                  >
                    {title}
                  </Typography>
                )}
                {subtitle && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 0.3, fontSize: "0.85rem" }}
                  >
                    {subtitle}
                  </Typography>
                )}
              </Box>
            </Box>
            {action && <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>{action}</Box>}
          </Box>
          {headerBorder && <Divider sx={{ borderColor: "divider" }} />}
        </>
      )}

      <Box sx={{ p: noPadding ? 0 : { xs: 2.2, sm: 3 } }}>{children}</Box>
    </Card>
  );
}