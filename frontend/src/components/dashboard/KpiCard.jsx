import { Card, CardContent, Typography, Stack, Box } from "@mui/material";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import { colors, radius, shadows, transitions } from "../../design-system";

export default function KpiCard({
  title,
  value,
  icon,
  gradient = "linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)",
  trend,
  trendPositive = true,
  trendLabel = "",
  onClick,
}) {
  return (
    <Card
      elevation={0}
      onClick={onClick}
      sx={{
        borderRadius: radius.lg,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        border: "1px solid",
        borderColor: "divider",
        backgroundColor: "background.paper",
        boxShadow: (theme) =>
          theme.palette.mode === "dark" ? shadows.card.dark : shadows.card.light,
        transition: transitions.normal,
        cursor: onClick ? "pointer" : "default",
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: (theme) =>
            theme.palette.mode === "dark" ? shadows.xl : shadows.lg,
          borderColor: colors.brand[400],
        },
      }}
    >
      <CardContent sx={{ p: { xs: 2.2, sm: 2.6 }, "&:last-child": { pb: { xs: 2.2, sm: 2.6 } } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5}>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography
              variant="caption"
              fontWeight={700}
              color="text.secondary"
              noWrap
              sx={{
                textTransform: "uppercase",
                letterSpacing: "0.6px",
                fontSize: "0.72rem",
                display: "block",
              }}
            >
              {title}
            </Typography>

            <Typography
              variant="h4"
              fontWeight={800}
              noWrap
              sx={{
                my: 0.8,
                fontSize: { xs: "1.45rem", sm: "1.7rem" },
                letterSpacing: "-0.025em",
                color: "text.primary",
              }}
            >
              {value}
            </Typography>

            {trend && (
              <Stack direction="row" alignItems="center" spacing={0.75} flexWrap="wrap">
                <Box
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 0.25,
                    px: 0.9,
                    py: 0.25,
                    borderRadius: "6px",
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    backgroundColor: trendPositive ? colors.success.bg : colors.danger.bg,
                    color: trendPositive ? colors.success.main : colors.danger.main,
                    border: "1px solid",
                    borderColor: trendPositive ? colors.success.border : colors.danger.border,
                  }}
                >
                  {trendPositive ? (
                    <TrendingUpIcon sx={{ fontSize: 13 }} />
                  ) : (
                    <TrendingDownIcon sx={{ fontSize: 13 }} />
                  )}
                  {trend}
                </Box>
                {trendLabel && (
                  <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.72rem" }}>
                    {trendLabel}
                  </Typography>
                )}
              </Stack>
            )}
          </Box>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 46,
              height: 46,
              borderRadius: radius.md,
              background: gradient,
              color: "#FFFFFF",
              boxShadow: "0 6px 16px rgba(0, 0, 0, 0.15)",
              flexShrink: 0,
              "& svg": {
                fontSize: 24,
              },
            }}
          >
            {icon}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}