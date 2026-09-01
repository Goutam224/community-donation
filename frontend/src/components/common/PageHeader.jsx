import { Box, Typography, IconButton } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useNavigate } from "react-router-dom";
import { colors, radius, transitions } from "../../design-system";

export default function PageHeader({
  title,
  subtitle,
  action,
  backUrl,
  icon,
  mb = 3.5,
}) {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        mb,
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        justifyContent: "space-between",
        alignItems: { xs: "flex-start", sm: "center" },
        gap: 2,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.8 }}>
        {backUrl && (
          <IconButton
            onClick={() => (typeof backUrl === "string" ? navigate(backUrl) : navigate(-1))}
            sx={{
              border: "1px solid",
              borderColor: "divider",
              borderRadius: radius.md,
              p: 1,
              backgroundColor: "background.paper",
              transition: transitions.fast,
              "&:hover": {
                background: colors.brand.subtleBg,
                borderColor: colors.brand[500],
                transform: "translateX(-2px)",
              },
            }}
          >
            <ArrowBackIcon fontSize="small" />
          </IconButton>
        )}

        {icon && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 44,
              height: 44,
              borderRadius: radius.md,
              background: colors.brand.gradient,
              color: "#FFFFFF",
              boxShadow: "0 4px 12px rgba(99, 102, 241, 0.25)",
              flexShrink: 0,
            }}
          >
            {icon}
          </Box>
        )}

        <Box>
          <Typography
            variant="h4"
            fontWeight={800}
            sx={{
              fontSize: { xs: "1.35rem", sm: "1.75rem" },
              letterSpacing: "-0.025em",
              color: "text.primary",
              lineHeight: 1.2,
            }}
          >
            {title}
          </Typography>

          {subtitle && (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.5, fontSize: { xs: "0.85rem", sm: "0.9rem" } }}
            >
              {subtitle}
            </Typography>
          )}
        </Box>
      </Box>

      {action && (
        <Box sx={{ width: { xs: "100%", sm: "auto" }, alignSelf: { xs: "stretch", sm: "center" } }}>
          {action}
        </Box>
      )}
    </Box>
  );
}