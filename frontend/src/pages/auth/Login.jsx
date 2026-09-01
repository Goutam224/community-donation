import { useState, useContext } from "react";
import {
  Box,
  Typography,
  IconButton,
  InputAdornment,
  FormControlLabel,
  Checkbox,
  Stack,
  Divider,
} from "@mui/material";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import LoginIcon from "@mui/icons-material/Login";
import { useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";

import { AuthContext } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { loginApi, meApi } from "../../services/authService";
import AuthLayout from "../../layouts/AuthLayout";
import AppInput from "../../components/common/AppInput";
import AppButton from "../../components/common/AppButton";

export default function Login() {
  const { t, isHindi } = useLanguage();
  const [form, setForm] = useState({
    email: "",
    password: "",
    rememberMe: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { setUser } = useContext(AuthContext);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.email || !form.password) {
      toast.error("Please enter both email and password");
      return;
    }

    setLoading(true);
    try {
      const response = await loginApi({
        email: form.email,
        password: form.password,
      });

      const token =
        response.token ||
        response.access_token ||
        response.data?.token;

      if (!token) {
        toast.error("Token not found in login response");
        return;
      }

      localStorage.setItem("token", token);

      // Fetch active user details
      try {
        const me = await meApi();
        const userData = me.data || me.user || me;
        setUser(userData);
        localStorage.setItem("user", JSON.stringify(userData));
      } catch (err) {
        console.warn("Could not fetch full user profile:", err);
      }

      toast.success("Welcome back! Login successful");
      navigate("/dashboard");
    } catch (error) {
      console.error("Login failed:", error.response?.data || error);
      const msg =
        error.response?.data?.errors?.email?.[0] ||
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Invalid email or password";
      toast.error(msg, { duration: 5000 });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={t("auth.login_title", "Welcome Back")}
      subtitle={t("auth.login_subtitle", "Sign in to manage donations, events, and community members")}
    >
      <Box component="form" onSubmit={handleSubmit} noValidate>
        <Stack spacing={2.5}>
          <AppInput
            label={t("auth.email", "Email Address")}
            name="email"
            type="email"
            placeholder={t("auth.email_placeholder", "admin@example.com")}
            value={form.email}
            onChange={handleChange}
            required
            startIcon={<EmailOutlinedIcon fontSize="small" />}
          />

          <AppInput
            label={t("auth.password", "Password")}
            name="password"
            type={showPassword ? "text" : "password"}
            placeholder={t("auth.password_placeholder", "••••••••")}
            value={form.password}
            onChange={handleChange}
            required
            startIcon={<LockOutlinedIcon fontSize="small" />}
            endAdornment={
              <InputAdornment position="end">
                <IconButton
                  onClick={() => setShowPassword(!showPassword)}
                  edge="end"
                  size="small"
                  aria-label="toggle password visibility"
                >
                  {showPassword ? (
                    <VisibilityOffOutlinedIcon fontSize="small" />
                  ) : (
                    <VisibilityOutlinedIcon fontSize="small" />
                  )}
                </IconButton>
              </InputAdornment>
            }
          />

          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ pt: 0.5 }}
          >
            <FormControlLabel
              control={
                <Checkbox
                  name="rememberMe"
                  checked={form.rememberMe}
                  onChange={handleChange}
                  size="small"
                  color="primary"
                  sx={{ borderRadius: 1.5 }}
                />
              }
              label={
                <Typography variant="body2" color="text.secondary">
                  {t("auth.remember_me", "Remember me")}
                </Typography>
              }
            />
          </Stack>

          <AppButton
            type="submit"
            variant="gradient"
            size="large"
            fullWidth
            loading={loading}
            loadingText={t("auth.signing_in", "Signing in...")}
            endIcon={<LoginIcon />}
            sx={{ mt: 1 }}
          >
            {t("auth.sign_in_btn", "Sign In to Dashboard")}
          </AppButton>
        </Stack>

        <Divider sx={{ my: 3.5 }}>
          <Typography variant="caption" color="text.secondary">
            {isHindi ? "समिति में नया खाता" : "NEW TO COMMUNITY DONATION?"}
          </Typography>
        </Divider>

        <Box sx={{ textAlign: "center" }}>
          <Typography variant="body2" color="text.secondary">
            {t("auth.no_account", "Don't have an account?")}{" "}
            <Typography
              component={Link}
              to="/register"
              variant="body2"
              sx={{
                color: "primary.main",
                fontWeight: 700,
                textDecoration: "none",
                "&:hover": { textDecoration: "underline" },
              }}
            >
              {t("auth.register_link", "Create an account")}
            </Typography>
          </Typography>
        </Box>
      </Box>
    </AuthLayout>
  );
}