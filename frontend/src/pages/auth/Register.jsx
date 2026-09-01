import { useState, useContext } from "react";
import {
  Box,
  Typography,
  IconButton,
  InputAdornment,
  Grid,
  Stack,
  Divider,
  MenuItem,
} from "@mui/material";
import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import HowToRegIcon from "@mui/icons-material/HowToReg";
import { useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";

import { AuthContext } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { registerApi, loginApi, meApi } from "../../services/authService";
import AuthLayout from "../../layouts/AuthLayout";
import AppInput from "../../components/common/AppInput";
import AppButton from "../../components/common/AppButton";

export default function Register() {
  const { t, isHindi } = useLanguage();
  const [form, setForm] = useState({
    name: "",
    email: "",
    mobile: "",
    role: "volunteer",
    password: "",
    password_confirmation: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { setUser } = useContext(AuthContext);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Basic client validation
    if (!form.name.trim()) {
      toast.error("Please enter your full name");
      return;
    }
    if (!form.email.trim()) {
      toast.error("Please enter a valid email address");
      return;
    }
    if (!form.password || form.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (form.password !== form.password_confirmation) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const response = await registerApi({
        name: form.name,
        email: form.email,
        mobile: form.mobile,
        role: form.role,
        password: form.password,
        password_confirmation: form.password_confirmation,
      });

      toast.success("Account created successfully!");

      // If registration returns token directly
      const token =
        response.token ||
        response.access_token ||
        response.data?.token;

      if (token) {
        localStorage.setItem("token", token);
        try {
          const me = await meApi();
          const userData = me.data || me.user || me;
          setUser(userData);
          localStorage.setItem("user", JSON.stringify(userData));
        } catch (err) {
          console.warn("Could not fetch profile:", err);
        }
        navigate("/dashboard");
      } else {
        // Attempt auto-login or redirect to login
        try {
          const loginRes = await loginApi({
            email: form.email,
            password: form.password,
          });
          const loginToken =
            loginRes.token ||
            loginRes.access_token ||
            loginRes.data?.token;
          if (loginToken) {
            localStorage.setItem("token", loginToken);
            const me = await meApi();
            const userData = me.data || me.user || me;
            setUser(userData);
            localStorage.setItem("user", JSON.stringify(userData));
            navigate("/dashboard");
            return;
          }
        } catch (err) {
          // Redirect to login page
          navigate("/");
        }
      }
    } catch (error) {
      console.error("Registration failed:", error.response?.data || error);
      const msg =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Registration failed. Please check your details.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={t("auth.register_title", "Create an Account")}
      subtitle={t("auth.register_subtitle", "Set up your community organization and start collecting")}
    >
      <Box component="form" onSubmit={handleSubmit} noValidate>
        <Stack spacing={2.5}>
          <AppInput
            label={t("auth.name", "Full Name")}
            name="name"
            placeholder={t("auth.name_placeholder", "e.g. Goutam Mukati")}
            value={form.name}
            onChange={handleChange}
            required
            startIcon={<PersonOutlinedIcon fontSize="small" />}
          />

          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <AppInput
                label={t("auth.email", "Email Address")}
                name="email"
                type="email"
                placeholder={t("auth.email_placeholder", "name@example.com")}
                value={form.email}
                onChange={handleChange}
                required
                startIcon={<EmailOutlinedIcon fontSize="small" />}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <AppInput
                label={t("households.mobile", "Mobile Number")}
                name="mobile"
                placeholder={t("households.mobile_placeholder", "9876543210")}
                value={form.mobile}
                onChange={handleChange}
                startIcon={<PhoneOutlinedIcon fontSize="small" />}
              />
            </Grid>
          </Grid>

          <AppInput
            select
            label={t("users.role", "Role / Capacity")}
            name="role"
            value={form.role}
            onChange={handleChange}
            startIcon={<BadgeOutlinedIcon fontSize="small" />}
          >
            <MenuItem value="volunteer">{t("users.collector_role", "Volunteer / Field Collector")}</MenuItem>
            <MenuItem value="admin">{t("users.admin_role", "Super Admin / Committee President")}</MenuItem>
          </AppInput>

          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <AppInput
                label={t("auth.password", "Password")}
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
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
            </Grid>

            <Grid item xs={12} sm={6}>
              <AppInput
                label={t("auth.confirm_password", "Confirm Password")}
                name="password_confirmation"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="••••••••"
                value={form.password_confirmation}
                onChange={handleChange}
                required
                startIcon={<LockOutlinedIcon fontSize="small" />}
                endAdornment={
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      edge="end"
                      size="small"
                      aria-label="toggle confirm password visibility"
                    >
                      {showConfirmPassword ? (
                        <VisibilityOffOutlinedIcon fontSize="small" />
                      ) : (
                        <VisibilityOutlinedIcon fontSize="small" />
                      )}
                    </IconButton>
                  </InputAdornment>
                }
              />
            </Grid>
          </Grid>

          <AppButton
            type="submit"
            variant="gradient"
            size="large"
            fullWidth
            loading={loading}
            loadingText={t("auth.registering", "Registering...")}
            endIcon={<HowToRegIcon />}
            sx={{ mt: 1 }}
          >
            {t("auth.register_btn", "Register Organization")}
          </AppButton>
        </Stack>

        <Divider sx={{ my: 3.5 }}>
          <Typography variant="caption" color="text.secondary">
            {isHindi ? "पहले से पंजीकृत हैं?" : "ALREADY REGISTERED?"}
          </Typography>
        </Divider>

        <Box sx={{ textAlign: "center" }}>
          <Typography variant="body2" color="text.secondary">
            {t("auth.have_account", "Already have an account?")}{" "}
            <Typography
              component={Link}
              to="/"
              variant="body2"
              sx={{
                color: "primary.main",
                fontWeight: 700,
                textDecoration: "none",
                "&:hover": { textDecoration: "underline" },
              }}
            >
              {t("auth.login_link", "Sign In")}
            </Typography>
          </Typography>
        </Box>
      </Box>
    </AuthLayout>
  );
}
