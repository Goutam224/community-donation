import React from "react";
import { Box, Typography, Container, Paper, Stack, Button } from "@mui/material";
import VolunteerActivismIcon from "@mui/icons-material/VolunteerActivism";
import TranslateIcon from "@mui/icons-material/Translate";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

export default function AuthLayout({ children, title, subtitle }) {
  const { t, language, toggleLanguage, isHindi } = useLanguage();

  return (
    <Box
      sx={{
        minHeight: "100vh",
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        overflow: "hidden",
        p: { xs: 2, sm: 3, md: 4 },
        background: (theme) =>
          theme.palette.mode === "dark"
            ? "radial-gradient(ellipse at top, #1e1b4b 0%, #0f172a 60%, #020617 100%)"
            : "radial-gradient(ellipse at top, #e0e7ff 0%, #f8fafc 60%, #f1f5f9 100%)",
      }}
    >
      {/* Top Language Toggle Button */}
      <Box sx={{ position: "absolute", top: 18, right: 18, zIndex: 10 }}>
        <Button
          variant="outlined"
          size="small"
          onClick={toggleLanguage}
          startIcon={<TranslateIcon sx={{ fontSize: 17 }} />}
          sx={{
            borderRadius: 3,
            textTransform: "none",
            fontWeight: 700,
            fontSize: "0.82rem",
            px: 1.8,
            py: 0.5,
            backgroundColor: "background.paper",
            backdropFilter: "blur(10px)",
          }}
        >
          {isHindi ? "English" : "हिंदी"}
        </Button>
      </Box>

      {/* Ambient background glow blobs */}
      <Box
        sx={{
          position: "absolute",
          top: "-15%",
          left: "20%",
          width: "500px",
          height: "500px",
          borderRadius: "50%",
          background: "rgba(99, 102, 241, 0.25)",
          filter: "blur(120px)",
          pointerEvents: "none",
        }}
      />
      <Box
        sx={{
          position: "absolute",
          bottom: "-10%",
          right: "15%",
          width: "450px",
          height: "450px",
          borderRadius: "50%",
          background: "rgba(168, 85, 247, 0.2)",
          filter: "blur(130px)",
          pointerEvents: "none",
        }}
      />

      <Container maxWidth="sm" sx={{ position: "relative", zIndex: 1, my: "auto" }}>
        {/* Brand Header */}
        <Box sx={{ textAlign: "center", mb: 3.5 }}>
          <Box
            component={Link}
            to="/"
            sx={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 58,
              height: 58,
              borderRadius: 3.5,
              background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
              color: "#ffffff",
              boxShadow: "0 10px 25px rgba(99, 102, 241, 0.4)",
              mb: 2,
              transition: "transform 0.2s ease",
              "&:hover": {
                transform: "scale(1.05)",
              },
            }}
          >
            <VolunteerActivismIcon sx={{ fontSize: 32 }} />
          </Box>

          <Typography
            variant="h4"
            fontWeight={800}
            sx={{
              fontSize: { xs: "1.6rem", sm: "2rem" },
              letterSpacing: "-0.02em",
              background: "linear-gradient(135deg, #6366F1 0%, #8B5CF6 50%, #A855F7 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            {t("app.title", "Community Donation")}
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {t("app.subtitle", "Empowering communities through seamless contribution")}
          </Typography>
        </Box>

        {/* Main Auth Card */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, sm: 4.5 },
            borderRadius: 5,
            border: "1px solid",
            borderColor: (theme) =>
              theme.palette.mode === "dark"
                ? "rgba(255, 255, 255, 0.1)"
                : "rgba(255, 255, 255, 0.8)",
            background: (theme) =>
              theme.palette.mode === "dark"
                ? "rgba(30, 41, 59, 0.75)"
                : "rgba(255, 255, 255, 0.85)",
            backdropFilter: "blur(20px)",
            boxShadow: (theme) =>
              theme.palette.mode === "dark"
                ? "0 25px 50px -12px rgba(0, 0, 0, 0.6)"
                : "0 20px 40px -15px rgba(99, 102, 241, 0.12)",
          }}
        >
          {title && (
            <Box sx={{ mb: 3, textAlign: "left" }}>
              <Typography
                variant="h5"
                fontWeight={700}
                sx={{ fontSize: { xs: "1.25rem", sm: "1.5rem" }, letterSpacing: "-0.01em" }}
              >
                {title}
              </Typography>
              {subtitle && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {subtitle}
                </Typography>
              )}
            </Box>
          )}

          {children}
        </Paper>
      </Container>
    </Box>
  );
}
