import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Grid, Stack } from "@mui/material";
import HomeIcon from "@mui/icons-material/Home";
import PersonIcon from "@mui/icons-material/Person";
import PhoneIcon from "@mui/icons-material/Phone";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import MapIcon from "@mui/icons-material/Map";
import LocationCityIcon from "@mui/icons-material/LocationCity";
import PinDropIcon from "@mui/icons-material/PinDrop";
import SaveIcon from "@mui/icons-material/Save";
import CloseIcon from "@mui/icons-material/Close";
import toast from "react-hot-toast";

import { createHouseholdApi } from "../../services/householdService";
import PageHeader from "../../components/common/PageHeader";
import AppCard from "../../components/common/AppCard";
import AppInput from "../../components/common/AppInput";
import AppButton from "../../components/common/AppButton";
import { useLanguage } from "../../context/LanguageContext";

export default function HouseholdCreate() {
  const navigate = useNavigate();
  const { t, isHindi } = useLanguage();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    house_number: "",
    name: "",
    mobile: "",
    alternate_mobile: "",
    address: "",
    area: "",
    city: "",
    state: "",
    pincode: "",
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
    if (!formData.house_number?.trim()) errs.house_number = "House number is required";
    if (!formData.name?.trim()) errs.name = "Head of family / name is required";
    if (!formData.mobile?.trim()) errs.mobile = "Primary mobile number is required";
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload = {
      house_number: formData.house_number.trim(),
      name: formData.name.trim(),
      mobile: formData.mobile.trim(),
      alternate_mobile: formData.alternate_mobile?.trim() || null,
      address: formData.address?.trim() || null,
      area: formData.area?.trim() || null,
      city: formData.city?.trim() || null,
      state: formData.state?.trim() || null,
      pincode: formData.pincode?.trim() || null,
    };

    setLoading(true);
    try {
      await createHouseholdApi(payload);
      toast.success("Household registered successfully!");
      navigate("/households");
    } catch (error) {
      console.error(error);
      const msg = error.response?.data?.message || "Failed to create household";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 1000, mx: "auto" }}>
      <PageHeader
        title={t("households.add_button", "Add New Household")}
        subtitle={isHindi ? "समुदाय डायरेक्टरी में नया परिवार पंजीकृत करें" : "Register a new family or household in the community directory"}
        backUrl="/households"
      />

      <AppCard
        title={isHindi ? "परिवार की जानकारी" : "Household Information"}
        subtitle={isHindi ? "कृपया संपर्क विवरण और निवास का पता दर्ज करें" : "Please enter the contact details and residential address"}
        icon={<HomeIcon />}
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
                label={isHindi ? "मकान / फ्लैट नंबर" : "House Number / Flat No."}
                placeholder="e.g. A-101 or Flat 402"
                required
                value={formData.house_number}
                onChange={handleChange("house_number")}
                startIcon={<HomeIcon fontSize="small" />}
                error={!!errors.house_number}
                helperText={errors.house_number}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                label={t("households.head_name", "Head of Family / Name")}
                placeholder="e.g. Rajesh Sharma"
                required
                value={formData.name}
                onChange={handleChange("name")}
                startIcon={<PersonIcon fontSize="small" />}
                error={!!errors.name}
                helperText={errors.name}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                label={t("households.mobile", "Primary Mobile Number")}
                placeholder="e.g. 9876543210"
                required
                value={formData.mobile}
                onChange={handleChange("mobile")}
                startIcon={<PhoneIcon fontSize="small" />}
                inputProps={{ maxLength: 10 }}
                error={!!errors.mobile}
                helperText={errors.mobile}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                label={isHindi ? "वैकल्पिक मोबाइल" : "Alternate Mobile"}
                placeholder="e.g. 9123456780 (Optional)"
                value={formData.alternate_mobile}
                onChange={handleChange("alternate_mobile")}
                startIcon={<PhoneIcon fontSize="small" />}
                inputProps={{ maxLength: 10 }}
              />
            </Box>

            <Box sx={{ gridColumn: "1 / -1", width: "100%" }}>
              <AppInput
                label={isHindi ? "पूरा पता / सड़क" : "Complete Address / Street"}
                placeholder="e.g. 12th Cross, Green Valley Layout"
                multiline
                rows={2}
                value={formData.address}
                onChange={handleChange("address")}
                startIcon={<LocationOnIcon fontSize="small" />}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                label={t("households.area", "Area / Locality")}
                placeholder="e.g. Sector 5"
                value={formData.area}
                onChange={handleChange("area")}
                startIcon={<MapIcon fontSize="small" />}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                label={t("households.city", "City")}
                placeholder="e.g. Mumbai"
                value={formData.city}
                onChange={handleChange("city")}
                startIcon={<LocationCityIcon fontSize="small" />}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                label={isHindi ? "राज्य" : "State"}
                placeholder="e.g. Maharashtra"
                value={formData.state}
                onChange={handleChange("state")}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                label={isHindi ? "पिनकोड" : "Pincode"}
                placeholder="e.g. 400001"
                value={formData.pincode}
                onChange={handleChange("pincode")}
                startIcon={<PinDropIcon fontSize="small" />}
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
              onClick={() => navigate("/households")}
              type="button"
            >
              {t("common.cancel", "Cancel")}
            </AppButton>

            <AppButton
              type="submit"
              variant="gradient"
              size="medium"
              loading={loading}
              loadingText={isHindi ? "सुरक्षित हो रहा है..." : "Saving..."}
              startIcon={<SaveIcon />}
            >
              {isHindi ? "परिवार सुरक्षित करें" : "Save Household"}
            </AppButton>
          </Stack>
        </Box>
      </AppCard>
    </Box>
  );
}