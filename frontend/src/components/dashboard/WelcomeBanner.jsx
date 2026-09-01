import { Box, Typography, Stack } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import VolunteerActivismIcon from "@mui/icons-material/VolunteerActivism";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../../context/LanguageContext";
import AppButton from "../common/AppButton";
import { colors, radius, shadows, transitions } from "../../design-system";

export default function WelcomeBanner({ user }) {
  const navigate = useNavigate();
  const { t, isHindi } = useLanguage();
  const userName = user?.name || "Khudel Admin";

  const today = new Date().toLocaleDateString(isHindi ? "hi-IN" : "en-US", {
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <Box
      sx={{
        py: { xs: 2.5, sm: 3 },
        px: { xs: 2.2, sm: 3.5 },
        mb: 3,
        borderRadius: radius.lg,
        position: "relative",
        overflow: "hidden",
        background: colors.brand.gradient,
        color: "#FFFFFF",
        boxShadow: shadows.brand,
        display: "flex",
        flexDirection: { xs: "column", md: "row" },
        justifyContent: "space-between",
        alignItems: { xs: "flex-start", md: "center" },
        gap: 2.5,
        transition: transitions.normal,
      }}
    >
      {/* Decorative ambient background glows */}
      <Box
        sx={{
          position: "absolute",
          top: "-50%",
          right: "-10%",
          width: "350px",
          height: "350px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 70%)",
          pointerEvents: "none",
        }}
      />
      <Box
        sx={{
          position: "absolute",
          bottom: "-60%",
          left: "20%",
          width: "280px",
          height: "280px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(168,85,247,0.3) 0%, rgba(168,85,247,0) 70%)",
          pointerEvents: "none",
        }}
      />

      <Stack spacing={0.7} sx={{ position: "relative", zIndex: 1, maxWidth: 620 }}>
        <Box sx={{ display: "inline-flex", alignItems: "center", gap: 1 }}>
          <Box
            sx={{
              display: "inline-flex",
              alignItems: "center",
              px: 1.2,
              py: 0.3,
              borderRadius: "20px",
              background: "rgba(255, 255, 255, 0.18)",
              backdropFilter: "blur(8px)",
              fontSize: "0.72rem",
              fontWeight: 700,
              letterSpacing: "0.5px",
              textTransform: "uppercase",
            }}
          >
            {today}
          </Box>
        </Box>

        <Typography
          variant="h5"
          fontWeight={800}
          sx={{
            fontSize: { xs: "1.35rem", sm: "1.7rem" },
            letterSpacing: "-0.02em",
            lineHeight: 1.2,
          }}
        >
          {isHindi ? `स्वागत है, ${userName} 👋` : `Welcome Back, ${userName} 👋`}
        </Typography>

        <Typography
          variant="body2"
          sx={{
            opacity: 0.92,
            fontSize: { xs: "0.85rem", sm: "0.925rem" },
            lineHeight: 1.5,
          }}
        >
          {t("dashboard.subtitle", "Real-time summary of community collections, ongoing events, and registered households.")}
        </Typography>
      </Stack>

      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        sx={{
          position: "relative",
          zIndex: 1,
          width: { xs: "100%", md: "auto" },
          alignItems: "stretch",
        }}
      >
        <AppButton
          variant="secondary"
          size="medium"
          startIcon={<AddIcon />}
          onClick={() => navigate("/donations/create")}
          sx={{
            background: "#FFFFFF",
            color: colors.brand[600],
            fontWeight: 700,
            border: "none",
            boxShadow: "0 4px 14px rgba(0,0,0,0.12)",
            width: { xs: "100%", sm: "auto" },
            justifyContent: "center",
            "&:hover": {
              background: "#F8FAFC",
              transform: "translateY(-1.5px)",
              boxShadow: "0 6px 18px rgba(0,0,0,0.18)",
            },
          }}
        >
          {t("donations.add_button", "Add Donation")}
        </AppButton>

        <AppButton
          variant="outlined"
          size="medium"
          startIcon={<PersonAddIcon />}
          onClick={() => navigate("/households/create")}
          sx={{
            color: "#FFFFFF",
            borderColor: "rgba(255, 255, 255, 0.6)",
            background: "rgba(255, 255, 255, 0.12)",
            backdropFilter: "blur(6px)",
            width: { xs: "100%", sm: "auto" },
            justifyContent: "center",
            "&:hover": {
              borderColor: "#FFFFFF",
              background: "rgba(255, 255, 255, 0.22)",
              transform: "translateY(-1.5px)",
            },
          }}
        >
          {t("households.add_button", "New Household")}
        </AppButton>
      </Stack>
    </Box>
  );
}