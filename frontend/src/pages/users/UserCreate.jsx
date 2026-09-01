import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Grid, Stack, MenuItem } from "@mui/material";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import SaveIcon from "@mui/icons-material/Save";
import CloseIcon from "@mui/icons-material/Close";
import toast from "react-hot-toast";

import { createUserApi } from "../../services/userService";
import PageHeader from "../../components/common/PageHeader";
import AppCard from "../../components/common/AppCard";
import AppInput from "../../components/common/AppInput";
import AppButton from "../../components/common/AppButton";
import { useLanguage } from "../../context/LanguageContext";

export default function UserCreate() {
  const navigate = useNavigate();
  const { t, isHindi } = useLanguage();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    mobile: "",
    role: "collector",
    password: "",
    password_confirmation: "",
  });

  const [errors, setErrors] = useState({});

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({
      ...prev,
      [field]: e.target.value,
    }));
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: null,
      }));
    }
  };

  const validate = () => {
    const errs = {};
    if (!formData.name?.trim()) errs.name = isHindi ? "पूरा नाम आवश्यक है" : "Full name is required";
    if (!formData.email?.trim()) errs.email = isHindi ? "ईमेल पता आवश्यक है" : "Email address is required";
    if (!formData.password) errs.password = isHindi ? "पासवर्ड आवश्यक है" : "Password is required";
    if (formData.password && formData.password.length < 6) {
      errs.password = isHindi ? "पासवर्ड कम से कम 6 अक्षरों का होना चाहिए" : "Password must be at least 6 characters";
    }
    if (formData.password !== formData.password_confirmation) {
      errs.password_confirmation = isHindi ? "पासवर्ड मेल नहीं खा रहे हैं" : "Passwords do not match";
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      mobile: formData.mobile?.trim() || null,
      role: formData.role,
      password: formData.password,
      password_confirmation: formData.password_confirmation,
    };

    setLoading(true);
    try {
      await createUserApi(payload);
      toast.success(isHindi ? "उपयोगकर्ता सफलतापूर्वक पंजीकृत किया गया!" : "Community user registered successfully!");
      navigate("/users");
    } catch (error) {
      console.error(error);
      const msg = error.response?.data?.message || (isHindi ? "उपयोगकर्ता बनाने में विफल" : "Failed to create user");
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 1000, mx: "auto" }}>
      <PageHeader
        title={t("users.add_button", "Register New User")}
        subtitle={isHindi ? "प्रबंधन टीम में नया व्यवस्थापक, संग्राहक या कार्यकर्ता जोड़ें" : "Add a new administrator, collector, or volunteer to the management team"}
        backUrl="/users"
      />

      <AppCard
        title={isHindi ? "उपयोगकर्ता क्रेडेंशियल्स व अनुमतियां" : "User Credentials & Permissions"}
        subtitle={isHindi ? "पहचान, नियत भूमिका व लॉगिन पासवर्ड दर्ज करें" : "Set user identity, assigned role, and login credentials"}
        icon={<PersonAddIcon />}
        headerBorder
      >
        <Box component="form" onSubmit={handleSubmit} noValidate sx={{ width: "100%" }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
              gap: { xs: 2.2, sm: 3 },
              width: "100%",
            }}
          >
            <Box sx={{ width: "100%" }}>
              <AppInput
                label={t("users.name", "Full Name")}
                placeholder="e.g. Anand Sharma"
                required
                value={formData.name}
                onChange={handleChange("name")}
                startIcon={<PersonOutlinedIcon fontSize="small" />}
                error={!!errors.name}
                helperText={errors.name}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                label={t("users.email", "Email Address")}
                type="email"
                placeholder="e.g. anand@example.com"
                required
                value={formData.email}
                onChange={handleChange("email")}
                startIcon={<EmailOutlinedIcon fontSize="small" />}
                error={!!errors.email}
                helperText={errors.email}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                label={isHindi ? "मोबाइल नंबर" : "Mobile Number"}
                placeholder="e.g. 9876543210 (Optional)"
                value={formData.mobile}
                onChange={handleChange("mobile")}
                startIcon={<PhoneOutlinedIcon fontSize="small" />}
                inputProps={{ maxLength: 10 }}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                select
                label={t("users.role", "System Role / Base Permissions")}
                value={formData.role}
                onChange={handleChange("role")}
                startIcon={<BadgeOutlinedIcon fontSize="small" />}
              >
                <MenuItem value="super_admin">{isHindi ? "👑 मुख्य व्यवस्थापक (Super Admin)" : "👑 Super Admin (Full Control)"}</MenuItem>
                <MenuItem value="admin">{isHindi ? "🛡️ व्यवस्थापक (Admin)" : "🛡️ Administrator"}</MenuItem>
                <MenuItem value="collector">{isHindi ? "🎒 चंदा संग्राहक (Collector)" : "🎒 Donation Collector"}</MenuItem>
                <MenuItem value="treasurer">{isHindi ? "💰 कोषाध्यक्ष (Treasurer / Cashier)" : "💰 Treasurer / Cashier"}</MenuItem>
                <MenuItem value="viewer">{isHindi ? "👁️ सामान्य दर्शक (Viewer / Member)" : "👁️ Viewer / Member"}</MenuItem>
              </AppInput>
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                label={isHindi ? "लॉगिन पासवर्ड" : "Login Password"}
                type="password"
                placeholder={isHindi ? "कम से कम 6 अक्षर" : "Minimum 6 characters"}
                required
                value={formData.password}
                onChange={handleChange("password")}
                startIcon={<LockOutlinedIcon fontSize="small" />}
                error={!!errors.password}
                helperText={errors.password}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                label={isHindi ? "पासवर्ड की पुष्टि करें" : "Confirm Password"}
                type="password"
                placeholder={isHindi ? "वही पासवर्ड दोबारा दर्ज करें" : "Re-enter same password"}
                required
                value={formData.password_confirmation}
                onChange={handleChange("password_confirmation")}
                startIcon={<LockOutlinedIcon fontSize="small" />}
                error={!!errors.password_confirmation}
                helperText={errors.password_confirmation}
              />
            </Box>
          </Box>

          {/* Unified Action Buttons */}
          <Stack
            direction={{ xs: "column-reverse", sm: "row" }}
            spacing={2}
            justifyContent="flex-end"
            sx={{
              mt: 4,
              pt: 2.5,
              borderTop: "1px solid",
              borderColor: "divider",
            }}
          >
            <AppButton
              variant="secondary"
              size="medium"
              startIcon={<CloseIcon />}
              onClick={() => navigate("/users")}
              type="button"
            >
              {t("common.cancel", "Cancel")}
            </AppButton>

            <AppButton
              type="submit"
              variant="gradient"
              size="medium"
              loading={loading}
              loadingText={isHindi ? "बनाया जा रहा है..." : "Creating..."}
              startIcon={<SaveIcon />}
            >
              {isHindi ? "उपयोगकर्ता पंजीकृत करें" : "Register User"}
            </AppButton>
          </Stack>
        </Box>
      </AppCard>
    </Box>
  );
}
