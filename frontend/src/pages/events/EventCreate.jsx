import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Grid, Stack, MenuItem, Button } from "@mui/material";
import EventIcon from "@mui/icons-material/Event";
import CategoryIcon from "@mui/icons-material/Category";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import DescriptionIcon from "@mui/icons-material/Description";
import SaveIcon from "@mui/icons-material/Save";
import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";
import toast from "react-hot-toast";

import { createEventApi } from "../../services/eventService";
import { getMasterCategoriesApi } from "../../services/categoryService";
import PageHeader from "../../components/common/PageHeader";
import AppCard from "../../components/common/AppCard";
import AppInput from "../../components/common/AppInput";
import AppButton from "../../components/common/AppButton";
import MasterCategoryDialog from "../../components/common/MasterCategoryDialog";
import { useLanguage } from "../../context/LanguageContext";
import { AuthContext } from "../../context/AuthContext";
import { useContext } from "react";

export default function EventCreate() {
  const navigate = useNavigate();
  const { t, isHindi } = useLanguage();
  const { can, isAdmin } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const [eventTypes, setEventTypes] = useState([]);
  const [manageDialogOpen, setManageDialogOpen] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    type: "festival",
    target_amount: "",
    start_date: "",
    end_date: "",
    description: "",
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    loadEventTypes();
  }, []);

  const loadEventTypes = async () => {
    try {
      const res = await getMasterCategoriesApi("event_type");
      const list = res?.data?.data || res?.data || [];
      if (Array.isArray(list) && list.length > 0) {
        setEventTypes(list);
        if (!formData.type) {
          setFormData((prev) => ({ ...prev, type: list[0].key }));
        }
      }
    } catch (err) {
      console.warn("Could not load dynamic event types:", err);
    }
  };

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
    if (!formData.name?.trim()) errs.name = "Event name is required";
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload = {
      name: formData.name.trim(),
      type: formData.type,
      target_amount: formData.target_amount ? Number(formData.target_amount) : null,
      start_date: formData.start_date || null,
      end_date: formData.end_date || null,
      description: formData.description?.trim() || "",
    };

    setLoading(true);
    try {
      await createEventApi(payload);
      toast.success("Community event created successfully!");
      navigate("/events");
    } catch (error) {
      console.error(error);
      const msg = error.response?.data?.message || "Failed to create event";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 1000, mx: "auto" }}>
      <PageHeader
        title={t("events.add_button", "Create Community Event")}
        subtitle={isHindi ? "नया उत्सव, धार्मिक आयोजन या सामुदायिक अभियान बनाएं" : "Organize a new festival, welfare cause, or community campaign"}
        backUrl="/events"
      />

      <AppCard
        title={isHindi ? "आयोजन विवरण व लक्ष्य" : "Event Details & Targets"}
        subtitle={isHindi ? "आयोजन की तारीखें, बजट लक्ष्य व दिशा-निर्देश तय करें" : "Set event milestones, target collections, and timelines"}
        icon={<EventIcon />}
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
            <Box sx={{ gridColumn: "1 / -1", width: "100%" }}>
              <AppInput
                label={t("events.event_name", "Event Name / Title")}
                placeholder={isHindi ? "जैसे: वार्षिक गणेश उत्सव 2026" : "e.g. Annual Ganesh Utsav or Welfare Drive 2026"}
                required
                value={formData.name}
                onChange={handleChange("name")}
                startIcon={<EventIcon fontSize="small" />}
                error={!!errors.name}
                helperText={errors.name}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              {(isAdmin || can("categories.manage")) && (
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                  <Box />
                  <Button
                    size="small"
                    startIcon={<AddIcon fontSize="small" />}
                    onClick={() => setManageDialogOpen(true)}
                    sx={{ textTransform: "none", fontSize: "0.75rem", p: 0 }}
                  >
                    {isHindi ? "+ प्रकार जोड़ें / प्रबंधित करें" : "+ Add / Manage Types"}
                  </Button>
                </Stack>
              )}
              <AppInput
                select
                label={t("events.event_type", "Event Type")}
                required
                value={formData.type}
                onChange={handleChange("type")}
                startIcon={<CategoryIcon fontSize="small" />}
              >
                {eventTypes.length > 0 ? (
                  eventTypes.map((item) => (
                    <MenuItem key={item.key} value={item.key}>
                      {isHindi ? item.name_hi : item.name_en}
                    </MenuItem>
                  ))
                ) : (
                  <MenuItem value="festival">{isHindi ? "उत्सव व सांस्कृतिक" : "Festival & Cultural"}</MenuItem>
                )}
              </AppInput>
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                type="number"
                label={t("events.target_amount", "Fundraising Target Amount (₹)")}
                placeholder="e.g. 50000"
                value={formData.target_amount}
                onChange={handleChange("target_amount")}
                startIcon={<CurrencyRupeeIcon fontSize="small" />}
                inputProps={{ min: 0, step: 100 }}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                type="date"
                label={t("common.from_date", "Start Date")}
                value={formData.start_date}
                onChange={handleChange("start_date")}
                startIcon={<CalendarTodayIcon fontSize="small" />}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                type="date"
                label={t("common.to_date", "End Date")}
                value={formData.end_date}
                onChange={handleChange("end_date")}
                startIcon={<CalendarTodayIcon fontSize="small" />}
              />
            </Box>

            <Box sx={{ gridColumn: "1 / -1", width: "100%" }}>
              <AppInput
                multiline
                rows={4}
                label={isHindi ? "आयोजन का विवरण व उद्देश्य" : "Event Description & Objectives"}
                placeholder={isHindi ? "उद्देश्य, कार्यक्रम सूची व चंदा सहयोग दिशा-निर्देश लिखें..." : "Describe the purpose, schedule, and contribution guidelines..."}
                value={formData.description}
                onChange={handleChange("description")}
                startIcon={<DescriptionIcon fontSize="small" />}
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
              onClick={() => navigate("/events")}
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
              {isHindi ? "आयोजन सुरक्षित करें" : "Create Event"}
            </AppButton>
          </Stack>
        </Box>
      </AppCard>

      <MasterCategoryDialog
        open={manageDialogOpen}
        onClose={() => setManageDialogOpen(false)}
        type="event_type"
        onSuccess={(newCat) => {
          loadEventTypes();
          if (newCat?.key) {
            setFormData((prev) => ({ ...prev, type: newCat.key }));
          }
        }}
      />
    </Box>
  );
}