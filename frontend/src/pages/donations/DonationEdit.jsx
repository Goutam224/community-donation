import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Box,
  Grid,
  Stack,
  MenuItem,
  CircularProgress,
  Typography,
  FormControlLabel,
  Checkbox,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import HomeIcon from "@mui/icons-material/Home";
import EventIcon from "@mui/icons-material/Event";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import PaymentsIcon from "@mui/icons-material/Payments";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import NotesIcon from "@mui/icons-material/Notes";
import SaveIcon from "@mui/icons-material/Save";
import CloseIcon from "@mui/icons-material/Close";
import toast from "react-hot-toast";

import {
  getDonationApi,
  updateDonationApi,
} from "../../services/donationService";
import { getHouseholdsApi } from "../../services/householdService";
import { getEventsApi } from "../../services/eventService";
import { useLanguage } from "../../context/LanguageContext";
import PageHeader from "../../components/common/PageHeader";
import AppCard from "../../components/common/AppCard";
import AppInput from "../../components/common/AppInput";
import AppButton from "../../components/common/AppButton";

export default function DonationEdit() {
  const { t, isHindi } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();

  const [households, setHouseholds] = useState([]);
  const [events, setEvents] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [loading, setLoading] = useState(false);

  const [donationData, setDonationData] = useState(null);
  const [isFullPayment, setIsFullPayment] = useState(true);

  // Controlled form state
  const [formData, setFormData] = useState({
    household_id: "",
    event_id: "",
    amount: "", // Total Pledged
    paid_amount: "", // Actual Paid
    payment_method: "cash",
    donated_at: "",
    notes: "",
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      setFetching(true);
      const [donationRes, householdsRes, eventsRes] = await Promise.all([
        getDonationApi(id),
        getHouseholdsApi(),
        getEventsApi(),
      ]);

      const donation =
        donationRes?.data?.data || donationRes?.data || donationRes;
      const hList =
        householdsRes?.data?.data || householdsRes?.data || [];
      const eList = eventsRes?.data?.data || eventsRes?.data || [];

      setDonationData(donation);

      // Format date as YYYY-MM-DD for <input type="date">
      let formattedDate = "";
      if (donation?.donated_at) {
        formattedDate = String(donation.donated_at).slice(0, 10);
      } else if (donation?.created_at) {
        formattedDate = String(donation.created_at).slice(0, 10);
      }

      setHouseholds(Array.isArray(hList) ? hList : []);
      setEvents(Array.isArray(eList) ? eList : []);

      const pledged = donation?.pledged_amount ?? donation?.amount ?? "";
      const paid = donation?.paid_amount !== undefined && donation?.paid_amount !== null ? String(donation.paid_amount) : String(pledged);
      const isFull = donation?.payment_status === "paid" || Number(paid) >= Number(pledged);
      setIsFullPayment(isFull);

      setFormData({
        household_id: donation?.household_id ? String(donation.household_id) : "",
        event_id: donation?.event_id ? String(donation.event_id) : "",
        amount: pledged !== undefined ? String(pledged) : "",
        paid_amount: paid !== undefined ? String(paid) : "",
        payment_method: donation?.payment_method || "cash",
        donated_at: formattedDate,
        notes: donation?.notes || "",
      });
    } catch (error) {
      console.error(error);
      toast.error("Could not load donation record");
    } finally {
      setFetching(false);
    }
  };

  const handleChange = (field) => (e) => {
    const val = e.target.value;
    if (field === "amount" && isFullPayment) {
      setFormData((prev) => ({
        ...prev,
        amount: val,
        paid_amount: val,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [field]: val,
      }));
    }
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: null,
      }));
    }
  };

  const handleToggleFullPayment = (e) => {
    const checked = e.target.checked;
    setIsFullPayment(checked);
    if (checked) {
      setFormData((prev) => ({
        ...prev,
        paid_amount: prev.amount,
      }));
    }
  };

  const validate = () => {
    const errs = {};
    if (!formData.household_id) errs.household_id = "Please select a household";
    if (!formData.event_id) errs.event_id = "Please select an event";
    if (!formData.amount || Number(formData.amount) <= 0) {
      errs.amount = "Please enter a valid positive contribution amount";
    }
    if (!isFullPayment && (formData.paid_amount === "" || Number(formData.paid_amount) < 0)) {
      errs.paid_amount = "Please enter a valid paid amount (or 0 if unpaid)";
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const actualAmount = Number(formData.amount);
    const actualPaid = isFullPayment ? actualAmount : Number(formData.paid_amount || 0);

    const payload = {
      household_id: Number(formData.household_id),
      event_id: Number(formData.event_id),
      amount: actualAmount,
      pledged_amount: actualAmount,
      paid_amount: actualPaid,
      payment_method: formData.payment_method,
      donated_at: formData.donated_at || null,
      notes: formData.notes?.trim() || null,
    };

    setLoading(true);
    try {
      await updateDonationApi(id, payload);
      toast.success(isHindi ? "दान रसीद सफलतापूर्वक अपडेट की गई!" : "Donation record updated successfully!");
      navigate("/donations");
    } catch (error) {
      console.error(error);
      const msg =
        error.response?.data?.message || "Failed to update donation";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 1000, mx: "auto" }}>
      <PageHeader
        title={t("donations.edit_title", "Edit Donation Record")}
        subtitle={isHindi ? `दान रिकॉर्ड #${id} में संशोधन करें` : `Modify contribution record #${id}`}
        backUrl="/donations"
      />

      <AppCard
        title={t("donations.edit_title", "Update Contribution Details")}
        subtitle={isHindi ? "दानदाता, राशि और भुगतान विवरण का संपादन करें" : "Correct amount, contributor link, or payment details"}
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
              {t("common.loading", "Loading contribution details...")}
            </Typography>
          </Box>
        ) : (
          <Box component="form" onSubmit={handleSubmit} noValidate sx={{ width: "100%" }}>
            {/* Financial Overview Banner */}
            <Box
              sx={{
                p: 2.5,
                mb: 3.5,
                borderRadius: 3,
                border: "1px solid",
                borderColor: "divider",
                bgcolor: "action.hover",
              }}
            >
              <Grid container spacing={2}>
                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                    {t("donations.pledged_amount", "Total Pledged")}
                  </Typography>
                  <Typography variant="h6" fontWeight={800} color="primary.main">
                    ₹{Number(formData.amount || 0).toLocaleString("en-IN")}
                  </Typography>
                </Grid>
                <Grid item xs={6} sm={4}>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                    {t("donations.collected_amount", "Paid / Collected")}
                  </Typography>
                  <Typography variant="h6" fontWeight={800} color="success.main">
                    ₹{Number(isFullPayment ? formData.amount : (formData.paid_amount || 0)).toLocaleString("en-IN")}
                  </Typography>
                </Grid>
                <Grid item xs={6} sm={4}>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                    {t("donations.remaining_balance", "Balance Due")}
                  </Typography>
                  <Typography
                    variant="h6"
                    fontWeight={800}
                    color={
                      Math.max(0, Number(formData.amount || 0) - Number(isFullPayment ? formData.amount : (formData.paid_amount || 0))) > 0
                        ? "warning.main"
                        : "text.secondary"
                    }
                  >
                    ₹{Math.max(0, Number(formData.amount || 0) - Number(isFullPayment ? formData.amount : (formData.paid_amount || 0))).toLocaleString("en-IN")}
                  </Typography>
                </Grid>
              </Grid>
            </Box>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
                gap: { xs: 2.2, sm: 3 },
                width: "100%",
              }}
            >
              {/* Household Select */}
              <Box sx={{ width: "100%" }}>
                <AppInput
                  select
                  label={t("donations.donor_household", "Household / Donor")}
                  value={formData.household_id}
                  onChange={handleChange("household_id")}
                  required
                  error={!!errors.household_id}
                  helperText={errors.household_id}
                  startIcon={<HomeIcon fontSize="small" />}
                >
                  <MenuItem value="" disabled>
                    <em>{t("donations.select_household", "Select a Household")}</em>
                  </MenuItem>
                  {households.map((item) => (
                    <MenuItem key={item.id} value={String(item.id)}>
                      {item.house_number ? `[${item.house_number}] ` : ""}
                      {item.name} {item.mobile ? `(${item.mobile})` : ""}
                    </MenuItem>
                  ))}
                </AppInput>
              </Box>

              {/* Event Select */}
              <Box sx={{ width: "100%" }}>
                <AppInput
                  select
                  label={t("donations.event_cause", "Event / Purpose")}
                  value={formData.event_id}
                  onChange={handleChange("event_id")}
                  required
                  error={!!errors.event_id}
                  helperText={errors.event_id}
                  startIcon={<EventIcon fontSize="small" />}
                >
                  <MenuItem value="" disabled>
                    <em>{t("donations.select_event", "Select an Event")}</em>
                  </MenuItem>
                  {events.map((item) => (
                    <MenuItem key={item.id} value={String(item.id)}>
                      {item.name}
                    </MenuItem>
                  ))}
                </AppInput>
              </Box>

              {/* Contribution Amount */}
              <Box sx={{ width: "100%" }}>
                <AppInput
                  type="number"
                  label={t("donations.pledged_amount", "Total Donation Amount (₹)")}
                  placeholder="e.g. 2500"
                  value={formData.amount}
                  onChange={handleChange("amount")}
                  required
                  error={!!errors.amount}
                  helperText={errors.amount}
                  startIcon={<CurrencyRupeeIcon fontSize="small" />}
                  inputProps={{ min: 1, step: 10 }}
                />
                <Box sx={{ mt: 1 }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={isFullPayment}
                        onChange={handleToggleFullPayment}
                        color="primary"
                        size="small"
                      />
                    }
                    label={
                      <Typography variant="body2" fontWeight={600}>
                        {isHindi ? "पूर्ण भुगतान (पूरी राशि प्राप्त)" : "Full Payment (Entire amount collected)"}
                      </Typography>
                    }
                  />
                </Box>
              </Box>

              {/* Paid / Collected Amount (if not full) */}
              {!isFullPayment && (
                <Box sx={{ width: "100%" }}>
                  <AppInput
                    type="number"
                    label={t("donations.collected_amount", "Collected / Paid Amount (₹)")}
                    placeholder="e.g. 1000"
                    value={formData.paid_amount}
                    onChange={handleChange("paid_amount")}
                    required
                    error={!!errors.paid_amount}
                    helperText={errors.paid_amount || (isHindi ? "आज प्राप्त नकद या ऑनलाइन राशि" : "Amount received in hand or online today")}
                    startIcon={<CurrencyRupeeIcon fontSize="small" />}
                    inputProps={{ min: 0, max: Number(formData.amount) || undefined, step: 10 }}
                  />
                </Box>
              )}

              {/* Payment Method */}
              <Box sx={{ width: "100%" }}>
                <AppInput
                  select
                  label={t("payment.method", "Payment Method")}
                  value={formData.payment_method}
                  onChange={handleChange("payment_method")}
                  required
                  error={!!errors.payment_method}
                  helperText={errors.payment_method}
                  startIcon={<PaymentsIcon fontSize="small" />}
                >
                  <MenuItem value="cash">💵 {t("payment.cash", "Cash")}</MenuItem>
                  <MenuItem value="upi">📱 {t("payment.online", "UPI / QR Code")}</MenuItem>
                  <MenuItem value="bank_transfer">
                    🏦 {t("payment.bank", "Bank Transfer / Cheque")}
                  </MenuItem>
                  <MenuItem value="other">📋 {t("payment.other", "Other")}</MenuItem>
                </AppInput>
              </Box>

              {/* Date */}
              <Box sx={{ width: "100%" }}>
                <AppInput
                  type="date"
                  label={t("common.date", "Donation Date")}
                  value={formData.donated_at}
                  onChange={handleChange("donated_at")}
                  startIcon={<CalendarTodayIcon fontSize="small" />}
                />
              </Box>

              {/* Notes */}
              <Box sx={{ gridColumn: { sm: "1 / -1" }, width: "100%" }}>
                <AppInput
                  multiline
                  rows={3}
                  label={t("common.notes", "Remarks & Contribution Notes")}
                  placeholder={isHindi ? "उदा. गणेश उत्सव 2026 चंदा, रसीद जारी की गई" : "e.g. Paid in full for Ganesh Utsav 2026, issued official receipt"}
                  value={formData.notes}
                  onChange={handleChange("notes")}
                  startIcon={<NotesIcon fontSize="small" />}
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
                onClick={() => navigate("/donations")}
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
                {t("common.save_changes", "Update Donation")}
              </AppButton>
            </Stack>
          </Box>
        )}
      </AppCard>
    </Box>
  );
}