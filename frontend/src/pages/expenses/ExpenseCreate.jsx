import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Box, Stack, MenuItem, Typography, IconButton, Tooltip, Paper, Chip, FormControlLabel, Switch, Button 
} from "@mui/material";
import PaymentsIcon from "@mui/icons-material/Payments";
import EventIcon from "@mui/icons-material/Event";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import CategoryIcon from "@mui/icons-material/Category";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import DescriptionIcon from "@mui/icons-material/Description";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import StorefrontIcon from "@mui/icons-material/Storefront";
import TitleIcon from "@mui/icons-material/Title";
import NotesIcon from "@mui/icons-material/Notes";
import SaveIcon from "@mui/icons-material/Save";
import CloseIcon from "@mui/icons-material/Close";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import DeleteIcon from "@mui/icons-material/Delete";
import InsertDriveFileIcon from "@mui/icons-material/InsertDriveFile";
import ImageIcon from "@mui/icons-material/Image";
import AddIcon from "@mui/icons-material/Add";
import toast from "react-hot-toast";

import { createExpenseApi } from "../../services/expenseService";
import { getEventsApi } from "../../services/eventService";
import { getMasterCategoriesApi } from "../../services/categoryService";
import PageHeader from "../../components/common/PageHeader";
import AppCard from "../../components/common/AppCard";
import AppInput from "../../components/common/AppInput";
import AppButton from "../../components/common/AppButton";
import MasterCategoryDialog from "../../components/common/MasterCategoryDialog";
import { colors, radius } from "../../design-system";
import { useLanguage } from "../../context/LanguageContext";
import { AuthContext } from "../../context/AuthContext";
import { useContext } from "react";

export default function ExpenseCreate() {
  const navigate = useNavigate();
  const { t, isHindi } = useLanguage();
  const { can, isAdmin } = useContext(AuthContext);
  const fileInputRef = useRef(null);
  const [events, setEvents] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [manageCatDialogOpen, setManageCatDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState([]);
  const [isAdvanceMode, setIsAdvanceMode] = useState(false);

  const [formData, setFormData] = useState({
    event_id: "",
    category: "logistics",
    vendor_name: "",
    total_amount: "",
    paid_amount: "",
    payment_method: "cash",
    expense_date: new Date().toISOString().slice(0, 10),
    description: "",
    reference_number: "",
    notes: "",
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    loadEvents();
    loadExpenseCategories();
  }, []);

  const loadExpenseCategories = async () => {
    try {
      const res = await getMasterCategoriesApi("expense_category");
      const list = res?.data?.data || res?.data || [];
      if (Array.isArray(list) && list.length > 0) {
        setExpenseCategories(list);
        if (!formData.category) {
          setFormData((prev) => ({ ...prev, category: list[0].key }));
        }
      }
    } catch (err) {
      console.warn("Could not load dynamic expense categories:", err);
    }
  };

  const loadEvents = async () => {
    try {
      const response = await getEventsApi();
      const raw = response?.data?.data || response?.data || response || [];
      const arr = Array.isArray(raw) ? raw : (Array.isArray(raw?.data) ? raw.data : []);
      setEvents(arr);

      if (arr.length > 0) {
        const active = arr.filter((e) => e.status === "active" || e.is_active);
        const defaultEv = active.length > 0 ? active[0] : arr[0];
        setFormData((prev) => ({
          ...prev,
          event_id: prev.event_id || String(defaultEv.id),
        }));
      }
    } catch (err) {
      console.warn("Could not load events list:", err);
    }
  };

  const handleChange = (field) => (e) => {
    const val = e.target.value;
    setFormData((prev) => {
      const updated = { ...prev, [field]: val };
      if (!isAdvanceMode && field === "total_amount") {
        updated.paid_amount = val;
      }
      return updated;
    });
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: null,
      }));
    }
  };

  const handleToggleAdvanceMode = (e) => {
    const checked = e.target.checked;
    setIsAdvanceMode(checked);
    if (!checked) {
      setFormData((prev) => ({
        ...prev,
        paid_amount: prev.total_amount,
      }));
    }
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    const newFiles = selectedFiles.map((file) => ({
      file,
      name: file.name,
      size: (file.size / (1024 * 1024)).toFixed(2),
      preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
      isPdf: file.type === "application/pdf",
    }));

    setFiles((prev) => [...prev, ...newFiles]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRemoveFile = (index) => {
    setFiles((prev) => {
      const copy = [...prev];
      if (copy[index]?.preview) URL.revokeObjectURL(copy[index].preview);
      copy.splice(index, 1);
      return copy;
    });
  };

  const totalNum = Number(formData.total_amount || 0);
  const paidNum = isAdvanceMode ? Number(formData.paid_amount || 0) : Number(formData.total_amount || 0);
  const remainingNum = Math.max(0, totalNum - paidNum);

  const validate = () => {
    const errs = {};
    if (!formData.event_id) errs.event_id = "Please select an event";
    if (!formData.category) errs.category = "Please select a category";
    if (!formData.total_amount || Number(formData.total_amount) <= 0) {
      errs.total_amount = "Please enter the total expense / contract amount";
    }
    if (isAdvanceMode) {
      if (formData.paid_amount === "" || Number(formData.paid_amount) < 0) {
        errs.paid_amount = "Please enter the advance / initial amount paid";
      }
      if (Number(formData.paid_amount) > Number(formData.total_amount)) {
        errs.paid_amount = "Advance paid cannot exceed the total agreed cost";
      }
    }
    if (!formData.payment_method) errs.payment_method = "Payment method is required";
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload = new FormData();
    payload.append("event_id", Number(formData.event_id));
    payload.append("category", formData.category);
    if (formData.vendor_name?.trim()) payload.append("vendor_name", formData.vendor_name.trim());
    payload.append("total_amount", totalNum);
    payload.append("paid_amount", paidNum);
    payload.append("amount", totalNum);
    payload.append("payment_method", formData.payment_method);
    if (formData.expense_date) payload.append("expense_date", formData.expense_date);
    if (formData.description?.trim()) payload.append("description", formData.description.trim());
    if (formData.reference_number?.trim()) payload.append("reference_number", formData.reference_number.trim());
    if (formData.notes?.trim()) payload.append("notes", formData.notes.trim());

    files.forEach((item) => {
      payload.append("receipt_images[]", item.file);
    });

    setLoading(true);
    try {
      await createExpenseApi(payload);
      toast.success(isAdvanceMode && remainingNum > 0 
        ? `Expense created with ₹${paidNum.toLocaleString("en-IN")} advance! (₹${remainingNum.toLocaleString("en-IN")} remaining)`
        : "Expense recorded successfully!");
      navigate("/expenses");
    } catch (error) {
      console.error(error);
      const serverErrors = error.response?.data?.errors;
      if (serverErrors && typeof serverErrors === "object") {
        const formatted = {};
        let firstMsg = "";
        Object.keys(serverErrors).forEach((key) => {
          const val = Array.isArray(serverErrors[key]) ? serverErrors[key][0] : serverErrors[key];
          formatted[key] = val;
          if (!firstMsg) firstMsg = val;
        });
        setErrors(formatted);
        toast.error(firstMsg || error.response?.data?.message || "Failed to record expense");
      } else {
        toast.error(error.response?.data?.message || "Failed to record expense");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 1000, mx: "auto" }}>
      <PageHeader
        title={t("expenses.add_button", "Record Community Expense")}
        subtitle={isHindi ? "विक्रेता अनुबंध, अग्रिम भुगतान व आयोजन के खर्च दर्ज करें" : "Book vendor contracts, advance payments, and disbursements"}
        backUrl="/expenses"
      />

      <AppCard
        title={isHindi ? "खर्चा व विक्रेता बुकिंग विवरण" : "Expenditure & Vendor Booking Details"}
        subtitle={isHindi ? "मद, कुल तय राशि, दी गई अग्रिम किश्त व बिल रसीदें संलग्न करें" : "Specify category, contracted total cost, advance paid, and attachments"}
        icon={<PaymentsIcon />}
        headerBorder
      >
        <Box component="form" onSubmit={handleSubmit} noValidate>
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
                select
                label={t("events.event_name", "Associated Event / Purpose")}
                required
                value={formData.event_id}
                onChange={handleChange("event_id")}
                startIcon={<EventIcon fontSize="small" />}
                error={!!errors.event_id}
                helperText={errors.event_id}
              >
                <MenuItem value="" disabled><em>{isHindi ? "आयोजन चुनें" : "Select Event"}</em></MenuItem>
                {events.map((ev) => (
                  <MenuItem key={ev.id} value={String(ev.id)}>
                    {ev.name} {ev.status === "active" ? (isHindi ? "(सक्रिय)" : "(Active)") : ""}
                  </MenuItem>
                ))}
              </AppInput>
            </Box>

            <Box sx={{ width: "100%" }}>
              {(isAdmin || can("categories.manage")) && (
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                  <Box />
                  <Button
                    size="small"
                    startIcon={<AddIcon fontSize="small" />}
                    onClick={() => setManageCatDialogOpen(true)}
                    sx={{ textTransform: "none", fontSize: "0.75rem", p: 0 }}
                  >
                    {isHindi ? "+ श्रेणी जोड़ें / प्रबंधित करें" : "+ Add / Manage Categories"}
                  </Button>
                </Stack>
              )}
              <AppInput
                select
                label={t("expenses.category", "Expense Category")}
                required
                value={formData.category}
                onChange={handleChange("category")}
                startIcon={<CategoryIcon fontSize="small" />}
                error={!!errors.category}
                helperText={errors.category}
              >
                {expenseCategories.length > 0 ? (
                  expenseCategories.map((item) => (
                    <MenuItem key={item.key} value={item.key}>
                      {isHindi ? item.name_hi : item.name_en}
                    </MenuItem>
                  ))
                ) : (
                  <MenuItem value="logistics">{isHindi ? "ध्वनि (डीजे), साउंड व व्यवस्था" : "Logistics & Sound / DJ Setup"}</MenuItem>
                )}
              </AppInput>
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                label={t("expenses.vendor", "Vendor / Payee Name")}
                placeholder={isHindi ? "जैसे: डीजे अमित साउंड्स, श्रीराम टेंट हाउस" : "e.g. DJ Amit Sounds, Shree Ram Tent House"}
                value={formData.vendor_name}
                onChange={handleChange("vendor_name")}
                startIcon={<StorefrontIcon fontSize="small" />}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                type="date"
                label={t("common.date", "Expense / Booking Date")}
                value={formData.expense_date}
                onChange={handleChange("expense_date")}
                startIcon={<CalendarTodayIcon fontSize="small" />}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                type="number"
                label={t("expenses.contracted_bill", "Total Agreed Cost (₹)")}
                placeholder="e.g. 20000"
                required
                value={formData.total_amount}
                onChange={handleChange("total_amount")}
                startIcon={<CurrencyRupeeIcon fontSize="small" />}
                inputProps={{ min: 0.01, step: 1 }}
                error={!!errors.total_amount}
                helperText={errors.total_amount || (isHindi ? "विक्रेता के साथ तय कुल बिल राशि" : "Total price/quote agreed with vendor")}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                select
                label={t("payment.method", "Payment Method")}
                required
                value={formData.payment_method}
                onChange={handleChange("payment_method")}
                startIcon={<PaymentsIcon fontSize="small" />}
                error={!!errors.payment_method}
                helperText={errors.payment_method}
              >
                <MenuItem value="cash">💵 {t("payment.cash", "Cash")}</MenuItem>
                <MenuItem value="upi">📱 {t("payment.online", "UPI / QR Code")}</MenuItem>
                <MenuItem value="bank_transfer">🏦 {t("payment.bank", "Bank Transfer")}</MenuItem>
                <MenuItem value="other">📋 {t("payment.other", "Other")}</MenuItem>
              </AppInput>
            </Box>

            <Box sx={{ gridColumn: "1 / -1", width: "100%" }}>
              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  borderRadius: radius.md,
                  border: "1.5px solid",
                  borderColor: isAdvanceMode ? "primary.main" : "divider",
                  backgroundColor: isAdvanceMode ? colors.brand.subtleBg : "background.paper",
                  transition: "all 0.2s ease",
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 1.5,
                    mb: isAdvanceMode ? 2 : 0,
                  }}
                >
                  <Box>
                    <Typography variant="subtitle2" fontWeight={800} color="text.primary">
                      {isHindi ? "अग्रिम (एडवांस) व किश्त भुगतान" : "Advance & Multi-Installment Payment"}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {isAdvanceMode
                        ? (isHindi ? "अभी आंशिक अग्रिम भुगतान कर रहे हैं। बाकी राशि बाद में किश्तों में दी जा सकेगी।" : "Paying a partial advance now. The remaining balance can be paid in later installments.")
                        : (isHindi ? "एकमुश्त पूरा भुगतान। यदि किश्तों में देना हो तो यह चालू करें।" : "Full one-time payment. Toggle this if paying in installments.")}
                    </Typography>
                  </Box>
                  <FormControlLabel
                    control={<Switch checked={isAdvanceMode} onChange={handleToggleAdvanceMode} color="primary" />}
                    label={<Typography variant="body2" fontWeight={700}>{isAdvanceMode ? (isHindi ? "आंशिक / अग्रिम" : "Partial / Advance") : (isHindi ? "पूरा भुगतान" : "Full Payment")}</Typography>}
                  />
                </Box>

                {isAdvanceMode && (
                  <Box sx={{ mt: 2 }}>
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
                        gap: 2,
                        alignItems: "center",
                      }}
                    >
                      <Box>
                        <AppInput
                          type="number"
                          label={isHindi ? "आज दिया गया अग्रिम (₹)" : "Advance Paid Now (₹)"}
                          placeholder="e.g. 2000"
                          required
                          value={formData.paid_amount}
                          onChange={handleChange("paid_amount")}
                          startIcon={<CurrencyRupeeIcon fontSize="small" />}
                          inputProps={{ min: 0, step: 1 }}
                          error={!!errors.paid_amount}
                          helperText={errors.paid_amount || (isHindi ? "आज दी गई नकद/ऑनलाइन राशि" : "Disbursed advance amount")}
                        />
                      </Box>
                      <Box
                        sx={{
                          p: 1.8,
                          borderRadius: radius.sm,
                          backgroundColor: "background.paper",
                          border: "1px solid",
                          borderColor: remainingNum > 0 ? "warning.main" : "success.main",
                          textAlign: "center",
                        }}
                      >
                        <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase">{t("expenses.remaining_due", "Remaining Due")}</Typography>
                        <Typography variant="h5" fontWeight={900} sx={{ color: remainingNum > 0 ? "warning.dark" : "success.main", my: 0.25 }}>
                          ₹{remainingNum.toLocaleString("en-IN")}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">{remainingNum > 0 ? (isHindi ? "बाद में देना बाकी" : "To be paid later") : (isHindi ? "पूर्ण चुकता" : "Fully Settled")}</Typography>
                      </Box>
                      <Box
                        sx={{
                          p: 1.8,
                          borderRadius: radius.sm,
                          backgroundColor: "background.paper",
                          border: "1px solid",
                          borderColor: "divider",
                          textAlign: "center",
                        }}
                      >
                        <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase">{isHindi ? "भुगतान प्रगति" : "Payment Progress"}</Typography>
                        <Typography variant="h6" fontWeight={800} color="primary.main" sx={{ my: 0.25 }}>
                          {totalNum > 0 ? `${Math.min(100, Math.round((paidNum / totalNum) * 100))}%` : "0%"}
                        </Typography>
                        <Chip
                          size="small"
                          label={paidNum >= totalNum && totalNum > 0 ? (isHindi ? "पूरा भुगतान" : "Fully Paid") : paidNum > 0 ? `${isHindi ? "अग्रिम जमा" : "Advance Paid"} (₹${paidNum.toLocaleString("en-IN")})` : (isHindi ? "बाकी" : "Unpaid")}
                          color={paidNum >= totalNum && totalNum > 0 ? "success" : paidNum > 0 ? "warning" : "default"}
                          sx={{ fontWeight: 700, fontSize: "0.72rem" }}
                        />
                      </Box>
                    </Box>
                  </Box>
                )}
              </Paper>
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                label={isHindi ? "बिल / चालान / रसीद नंबर" : "Invoice / Receipt Ref No."}
                placeholder="e.g. INV-9042 or Bill #12"
                value={formData.reference_number}
                onChange={handleChange("reference_number")}
                startIcon={<ReceiptLongIcon fontSize="small" />}
              />
            </Box>

            <Box sx={{ width: "100%" }}>
              <AppInput
                label={isHindi ? "कार्य व उद्देश्य विवरण" : "Purpose / Work Description"}
                placeholder={isHindi ? "जैसे: 3 दिन के लिए स्टेज, साउंड व माइक व्यवस्था" : "e.g. Stage Setup, Sound & Mic Rental for 3 Days"}
                value={formData.description}
                onChange={handleChange("description")}
                startIcon={<TitleIcon fontSize="small" />}
              />
            </Box>

            <Box sx={{ gridColumn: "1 / -1", width: "100%" }}>
              <AppInput
                multiline
                rows={3}
                label={t("common.notes", "Notes / Remarks")}
                placeholder={isHindi ? "कोई अतिरिक्त विवरण या टिप्पणी..." : "Any other remarks or transaction details..."}
                value={formData.notes}
                onChange={handleChange("notes")}
                startIcon={<NotesIcon fontSize="small" />}
              />
            </Box>

            {/* Bill Attachments */}
            <Box sx={{ gridColumn: "1 / -1", width: "100%" }}>
              <Typography variant="subtitle2" fontWeight={800} sx={{ mb: 1 }}>
                {isHindi ? "बिल व रसीद अपलोड (प्रमाण)" : "Bill & Invoice Attachments"}
              </Typography>
              <Box
                onClick={() => fileInputRef.current?.click()}
                sx={{
                  p: 3,
                  border: "2px dashed",
                  borderColor: "primary.main",
                  borderRadius: radius.md,
                  backgroundColor: colors.brand.subtleBg,
                  textAlign: "center",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  "&:hover": { backgroundColor: "rgba(99, 102, 241, 0.12)" },
                }}
              >
                <CloudUploadIcon sx={{ fontSize: 36, color: "primary.main", mb: 1 }} />
                <Typography variant="body2" fontWeight={700} color="primary.main">
                  {isHindi ? "बिल, चालान या रसीद अपलोड करने के लिए क्लिक करें" : "Click to browse or drop vendor bill files"}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {isHindi ? "फोटो (PNG, JPG) या पीडीएफ स्वीकार्य हैं" : "Supported: Images (PNG, JPG) or PDF invoices"}
                </Typography>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,application/pdf"
                  style={{ display: "none" }}
                  onChange={handleFileChange}
                />
              </Box>

              {files.length > 0 && (
                <Box sx={{ mt: 2, display: "flex", gap: 1.5, flexWrap: "wrap" }}>
                  {files.map((item, idx) => (
                    <Box
                      key={idx}
                      sx={{
                        p: 1.5,
                        borderRadius: radius.sm,
                        border: "1px solid",
                        borderColor: "divider",
                        backgroundColor: "background.paper",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        position: "relative",
                        width: 110,
                      }}
                    >
                      {item.isPdf ? (
                        <InsertDriveFileIcon sx={{ fontSize: 40, color: "error.main", mb: 0.5 }} />
                      ) : (
                        <Box
                          component="img"
                          src={item.preview}
                          alt="preview"
                          sx={{ width: 60, height: 60, objectFit: "cover", borderRadius: 1, mb: 0.5 }}
                        />
                      )}
                      <Typography
                        variant="caption"
                        fontWeight={600}
                        noWrap
                        sx={{ width: "100%", textAlign: "center", display: "block" }}
                      >
                        {item.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.68rem" }}>
                        {item.size} MB
                      </Typography>

                      <Tooltip title={isHindi ? "हटाएं" : "Remove file"}>
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveFile(idx);
                          }}
                          sx={{
                            position: "absolute",
                            top: 4,
                            right: 4,
                            backgroundColor: "rgba(0, 0, 0, 0.6)",
                            color: "#FFFFFF",
                            p: 0.4,
                            "&:hover": { backgroundColor: colors.danger.main },
                          }}
                        >
                          <DeleteIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  ))}
                </Box>
              )}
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
              onClick={() => navigate("/expenses")}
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
              {isHindi ? "खर्चा सुरक्षित करें" : "Save Expense"}
            </AppButton>
          </Stack>
        </Box>
      </AppCard>

      <MasterCategoryDialog
        open={manageCatDialogOpen}
        onClose={() => setManageCatDialogOpen(false)}
        type="expense_category"
        onSuccess={(newCat) => {
          loadExpenseCategories();
          if (newCat?.key) {
            setFormData((prev) => ({ ...prev, category: newCat.key }));
          }
        }}
      />
    </Box>
  );
}

