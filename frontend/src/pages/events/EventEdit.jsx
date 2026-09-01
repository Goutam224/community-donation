import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Box,
  Grid,
  Stack,
  MenuItem,
  CircularProgress,
  Typography,
  Button,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import EventIcon from "@mui/icons-material/Event";
import CategoryIcon from "@mui/icons-material/Category";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import DescriptionIcon from "@mui/icons-material/Description";
import SaveIcon from "@mui/icons-material/Save";
import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";
import toast from "react-hot-toast";

import { getEventApi, updateEventApi } from "../../services/eventService";
import { getMasterCategoriesApi } from "../../services/categoryService";
import { useLanguage } from "../../context/LanguageContext";
import { AuthContext } from "../../context/AuthContext";
import { useContext } from "react";
import PageHeader from "../../components/common/PageHeader";
import AppCard from "../../components/common/AppCard";
import AppInput from "../../components/common/AppInput";
import AppButton from "../../components/common/AppButton";
import MasterCategoryDialog from "../../components/common/MasterCategoryDialog";

export default function EventEdit() {
  const { t, isHindi } = useLanguage();
  const { can, isAdmin } = useContext(AuthContext);
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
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
    loadEvent();
    loadEventTypes();
  }, [id]);

  const loadEventTypes = async () => {
    try {
      const res = await getMasterCategoriesApi("event_type");
      const list = res?.data?.data || res?.data || [];
      if (Array.isArray(list)) {
        setEventTypes(list);
      }
    } catch (err) {
      console.warn("Could not load dynamic event types:", err);
    }
  };

  const loadEvent = async () => {
    try {
      setFetching(true);
      const response = await getEventApi(id);
      const event = response.data?.data || response.data || response;

      const sDate = event.start_date ? event.start_date.slice(0, 10) : "";
      const eDate = event.end_date ? event.end_date.slice(0, 10) : "";

      setFormData({
        name: event.name || "",
        type: event.type || "festival",
        target_amount:
          event.target_amount !== undefined && event.target_amount !== null
            ? String(event.target_amount)
            : "",
        start_date: sDate,
        end_date: eDate,
        description: event.description || "",
      });
    } catch (error) {
      console.error(error);
      toast.error("Could not load event details");
    } finally {
      setFetching(false);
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
      target_amount: formData.target_amount
        ? Number(formData.target_amount)
        : null,
      start_date: formData.start_date || null,
      end_date: formData.end_date || null,
      description: formData.description?.trim() || "",
    };

    setLoading(true);
    try {
      await updateEventApi(id, payload);
      toast.success("Event updated successfully!");
      navigate("/events");
    } catch (error) {
      console.error(error);
      const msg = error.response?.data?.message || "Failed to update event";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 1000, mx: "auto" }}>
      <PageHeader
        title={t("events.edit_title", "Edit Event Details")}
        subtitle={isHindi ? `आयोजन #${id} के विवरण व लक्ष्य में संशोधन करें` : `Modify details and timeline for event #${id}`}
        backUrl="/events"
      />

      <AppCard
        title={t("events.edit_title", "Update Event Information")}
        subtitle={isHindi ? "आयोजन के उद्देश्य व बजट लक्ष्य का प्रबंधन" : "Manage campaign objectives and targets"}
        icon={<EditIcon />}
        headerBorder
      >
        {fetching ? (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              py: 8,
              gap: 2,
            }}
          >
            <CircularProgress color="primary" />
            <Typography variant="body2" color="text.secondary">
              {t("common.loading", "Loading event details...")}
            </Typography>
          </Box>
        ) : (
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
                  placeholder={t("events.event_name_placeholder", "e.g. Annual Ganesh Utsav")}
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
                  label={t("events.target_amount", "Target Amount (₹)")}
                  placeholder={t("events.target_placeholder", "e.g. 50000")}
                  value={formData.target_amount}
                  onChange={handleChange("target_amount")}
                  startIcon={<CurrencyRupeeIcon fontSize="small" />}
                  inputProps={{ min: 0, step: 100 }}
                />
              </Box>

              <Box sx={{ width: "100%" }}>
                <AppInput
                  type="date"
                  label={t("events.start_date", "Start Date")}
                  value={formData.start_date}
                  onChange={handleChange("start_date")}
                  startIcon={<CalendarTodayIcon fontSize="small" />}
                />
              </Box>

              <Box sx={{ width: "100%" }}>
                <AppInput
                  type="date"
                  label={t("events.end_date", "End Date")}
                  value={formData.end_date}
                  onChange={handleChange("end_date")}
                  startIcon={<CalendarTodayIcon fontSize="small" />}
                />
              </Box>

              <Box sx={{ gridColumn: "1 / -1", width: "100%" }}>
                <AppInput
                  multiline
                  rows={4}
                  label={t("events.description", "Description / Details")}
                  placeholder={isHindi ? "आयोजन का संक्षिप्त विवरण व दिशानिर्देश लिखें..." : "Provide event overview, guidelines, or schedule..."}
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
                loadingText={t("common.submitting", "Updating...")}
                startIcon={<SaveIcon />}
              >
                {t("common.save_changes", "Update Event")}
              </AppButton>
            </Stack>
          </Box>
        )}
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