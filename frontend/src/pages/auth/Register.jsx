import { useState, useEffect } from "react";
import {
  Box,
  Typography,
  IconButton,
  InputAdornment,
  Grid,
  Stack,
  Divider,
  MenuItem,
  Alert,
  AlertTitle,
} from "@mui/material";
import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import HowToRegIcon from "@mui/icons-material/HowToReg";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";

import { useLanguage } from "../../context/LanguageContext";
import { registerApi, getAuthConfigApi } from "../../services/authService";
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
  const [hasAdmin, setHasAdmin] = useState(true); // Default to true for security
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    loadAuthConfig();
  }, []);

  const loadAuthConfig = async () => {
    try {
      const res = await getAuthConfigApi();
      const adminExists = res?.data?.has_admin !== false;
      setHasAdmin(adminExists);
      if (adminExists) {
        setForm((prev) => ({ ...prev, role: "volunteer" }));
      } else {
        setForm((prev) => ({ ...prev, role: "admin" }));
      }
    } catch (err) {
      console.warn("Could not load auth config, defaulting to secure volunteer role:", err);
      setHasAdmin(true);
      setForm((prev) => ({ ...prev, role: "volunteer" }));
    }
  };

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
      toast.error(isHindi ? "कृपया अपना पूरा नाम दर्ज करें" : "Please enter your full name");
      return;
    }
    if (!form.email.trim()) {
      toast.error(isHindi ? "कृपया वैध ईमेल दर्ज करें" : "Please enter a valid email address");
      return;
    }
    if (!form.password || form.password.length < 6) {
      toast.error(isHindi ? "पासवर्ड कम से कम 6 अक्षरों का होना चाहिए" : "Password must be at least 6 characters");
      return;
    }
    if (form.password !== form.password_confirmation) {
      toast.error(isHindi ? "पासवर्ड मेल नहीं खाते" : "Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      await registerApi({
        name: form.name,
        email: form.email,
        mobile: form.mobile,
        role: form.role,
        password: form.password,
        password_confirmation: form.password_confirmation,
      });

      setRegisteredEmail(form.email);
      setRegistrationComplete(true);
      toast.success(
        isHindi
          ? "खाता सफलतापूर्वक बन गया! व्यवस्थापक सत्यापन की प्रतीक्षा करें।"
          : "Registration submitted! Awaiting administrator verification."
      );
    } catch (error) {
      console.error("Registration failed:", error.response?.data || error);
      const msg =
        error.response?.data?.errors?.role?.[0] ||
        error.response?.data?.errors?.email?.[0] ||
        error.response?.data?.message ||
        error.response?.data?.error ||
        (isHindi ? "पंजीकरण विफल रहा। कृपया पुनः प्रयास करें।" : "Registration failed. Please check your details.");
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  if (registrationComplete) {
    return (
      <AuthLayout
        title={isHindi ? "पंजीकरण अनुरोध प्राप्त हुआ" : "Registration Submitted"}
        subtitle={isHindi ? "खाता सत्यापन प्रक्रियाधीन है" : "Account verification is pending"}
      >
        <Box sx={{ textAlign: "center", py: 2 }}>
          <Box
            sx={{
              display: "inline-flex",
              p: 2,
              borderRadius: "50%",
              bgcolor: "warning.light",
              color: "warning.dark",
              mb: 2.5,
            }}
          >
            <HourglassEmptyIcon sx={{ fontSize: 48 }} />
          </Box>

          <Typography variant="h6" fontWeight={800} sx={{ mb: 1 }}>
            {isHindi ? "सत्यापन की प्रतीक्षा है" : "Awaiting Admin Verification"}
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mb: 3, px: { xs: 1, sm: 3 } }}>
            {isHindi
              ? `आपका खाता (${registeredEmail}) सफलतापूर्वक पंजीकृत हो गया है। व्यवस्थापक (Admin) द्वारा इसे सत्यापित (Verify) करने के बाद ही आप लॉगिन कर पाएंगे।`
              : `Your account (${registeredEmail}) has been registered. You will be able to log in once the administrator verifies and activates your account.`}
          </Typography>

          <Alert severity="info" sx={{ mb: 3, textAlign: "left", borderRadius: 3 }}>
            <AlertTitle sx={{ fontWeight: 700 }}>
              {isHindi ? "व्यवस्थापक से संपर्क करें" : "Next Steps"}
            </AlertTitle>
            {isHindi
              ? "कृपया समिति व्यवस्थापक को सूचित करें ताकि वे व्यवस्थापक पैनल से आपका खाता सत्यापित कर सकें।"
              : "Please notify your committee admin to approve and verify your account in the Users panel."}
          </Alert>

          <AppButton
            variant="gradient"
            size="large"
            fullWidth
            endIcon={<ArrowForwardIcon />}
            onClick={() => navigate("/login")}
          >
            {isHindi ? "लॉगिन पृष्ठ पर जाएं" : "Go to Sign In"}
          </AppButton>
        </Box>
      </AuthLayout>
    );
  }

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
            // helperText={
            //   hasAdmin
            //     ? (isHindi
            //         ? "व्यवस्थापक खाता पहले से मौजूद है। केवल कार्यकर्ता / कोषाध्यक्ष के रूप में पंजीकरण करें।"
            //         : "Administrator account already exists. Register as volunteer or collector.")
            //     : (isHindi
            //         ? "समिति के प्रथम व्यवस्थापक (Admin) के रूप में पंजीकरण करें।"
            //         : "Registering as the initial committee administrator.")
            // }
          >
            <MenuItem value="volunteer">
              {isHindi ? "कार्यकर्ता / फील्ड संग्राहक (Volunteer / Field Collector)" : "Volunteer / Field Collector"}
            </MenuItem>
            <MenuItem value="treasurer">
              {isHindi ? "कोषाध्यक्ष / हिसाब प्रबंधक (Treasurer)" : "Treasurer / Accounts Manager"}
            </MenuItem>
            {!hasAdmin && (
              <MenuItem value="admin">
                {t("users.admin_role", "Super Admin / Committee President")}
              </MenuItem>
            )}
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
                autoComplete="new-password"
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
                autoComplete="new-password"
                startIcon={<LockOutlinedIcon fontSize="small" />}
                endAdornment={
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      edge="end"
                      size="small"
                      aria-label="toggle password confirmation visibility"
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
            loadingText={t("auth.registering", "Creating Account...")}
            startIcon={<HowToRegIcon />}
            sx={{ mt: 1 }}
          >
            {t("auth.register_submit", "Register")}
          </AppButton>
        </Stack>

        <Divider sx={{ my: 3 }}>
          <Typography variant="caption" color="text.secondary">
            {t("auth.or", "OR")}
          </Typography>
        </Divider>

        <Typography variant="body2" align="center" color="text.secondary">
          {t("auth.have_account", "Already have an account?")}{" "}
          <Typography
            component={Link}
            to="/login"
            variant="body2"
            color="primary.main"
            fontWeight={700}
            sx={{
              textDecoration: "none",
              "&:hover": { textDecoration: "underline" },
            }}
          >
            {t("auth.sign_in", "Sign In")}
          </Typography>
        </Typography>
      </Box>
    </AuthLayout>
  );
}
