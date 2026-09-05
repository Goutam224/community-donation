import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { Box, CircularProgress, Typography, Stack } from "@mui/material";
import VolunteerActivismIcon from "@mui/icons-material/VolunteerActivism";

import { AuthContext } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: (theme) =>
            theme.palette.mode === "dark" ? "#0f172a" : "#f8fafc",
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 9999,
          p: 3,
        }}
      >
        <Stack spacing={2.5} alignItems="center">
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 64,
              height: 64,
              borderRadius: 4,
              background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
              color: "#ffffff",
              boxShadow: "0 10px 25px rgba(99, 102, 241, 0.4)",
              animation: "pulse 2s infinite ease-in-out",
              "@keyframes pulse": {
                "0%": { transform: "scale(0.96)", opacity: 0.9 },
                "50%": { transform: "scale(1.04)", opacity: 1 },
                "100%": { transform: "scale(0.96)", opacity: 0.9 },
              },
            }}
          >
            <VolunteerActivismIcon sx={{ fontSize: 34 }} />
          </Box>

          <CircularProgress
            size={36}
            thickness={4}
            sx={{
              color: "primary.main",
            }}
          />

          <Typography
            variant="body2"
            color="text.secondary"
            fontWeight={700}
            sx={{ letterSpacing: "0.5px" }}
          >
            JMD Khudel
          </Typography>
        </Stack>
      </Box>
    );
  }

  return user ? children : <Navigate to="/" />;
}