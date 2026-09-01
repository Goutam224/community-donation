import { Box, Typography, Paper } from "@mui/material";
import InboxOutlinedIcon from "@mui/icons-material/InboxOutlined";
import { colors, radius, shadows } from "../../design-system";

export default function EmptyState({
  title = "No records found",
  description = "Get started by creating a new entry or adjust your filters.",
  icon,
  action,
  sx = {},
}) {
  return (
    <Paper
      elevation={0}
      sx={{
        py: 7,
        px: 3,
        textAlign: "center",
        borderRadius: radius.lg,
        border: "1px dashed",
        borderColor: "divider",
        backgroundColor: "background.paper",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        ...sx,
      }}
    >
      <Box
        sx={{
          width: 56,
          height: 56,
          borderRadius: radius.md,
          backgroundColor: colors.brand.subtleBg,
          color: colors.brand[500],
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          mb: 2,
        }}
      >
        {icon || <InboxOutlinedIcon sx={{ fontSize: 32 }} />}
      </Box>

      <Typography variant="h6" fontWeight={700} sx={{ fontSize: "1.1rem", mb: 0.5 }}>
        {title}
      </Typography>

      {description && (
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 400, mb: action ? 3 : 0 }}>
          {description}
        </Typography>
      )}

      {action && <Box sx={{ mt: 2 }}>{action}</Box>}
    </Paper>
  );
}