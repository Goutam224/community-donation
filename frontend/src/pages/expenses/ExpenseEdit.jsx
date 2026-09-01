import { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Box,
  Stack,
  MenuItem,
  CircularProgress,
  Typography,
  IconButton,
  Tooltip,
  Button,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import PaymentsIcon from "@mui/icons-material/Payments";
import EventIcon from "@mui/icons-material/Event";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import CategoryIcon from "@mui/icons-material/Category";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import DescriptionIcon from "@mui/icons-material/Description";
import TitleIcon from "@mui/icons-material/Title";
import StorefrontIcon from "@mui/icons-material/Storefront";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import SaveIcon from "@mui/icons-material/Save";
import CloseIcon from "@mui/icons-material/Close";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import DeleteIcon from "@mui/icons-material/Delete";
import InsertDriveFileIcon from "@mui/icons-material/InsertDriveFile";
import ImageIcon from "@mui/icons-material/Image";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import AddIcon from "@mui/icons-material/Add";
import toast from "react-hot-toast";

import {
  getExpenseApi,
  updateExpenseApi,
} from "../../services/expenseService";
import { getEventsApi } from "../../services/eventService";
import { getMasterCategoriesApi } from "../../services/categoryService";
import { useLanguage } from "../../context/LanguageContext";
import PageHeader from "../../components/common/PageHeader";
import AppCard from "../../components/common/AppCard";
import AppInput from "../../components/common/AppInput";
import AppButton from "../../components/common/AppButton";
import MasterCategoryDialog from "../../components/common/MasterCategoryDialog";
import { colors, radius } from "../../design-system";
import { AuthContext } from "../../context/AuthContext";
import { useContext } from "react";

export default function ExpenseEdit() {
  const { t, isHindi } = useLanguage();
  const { can, isAdmin } = useContext(AuthContext);
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [events, setEvents] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [manageCatDialogOpen, setManageCatDialogOpen] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [loading, setLoading] = useState(false);
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);

  const [formData, setFormData] = useState({
    event_id: "",
    category: "logistics",
    amount: "",
    payment_method: "cash",
    expense_date: "",
    description: "",
    reference_number: "",
    notes: "",
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      setFetching(true);
      const [expenseRes, eventsRes, catRes] = await Promise.all([
        getExpenseApi(id),
        getEventsApi(),
        getMasterCategoriesApi("expense_category"),
      ]);

      const expense =
        expenseRes?.data?.data || expenseRes?.data || expenseRes;
      const eList = eventsRes?.data?.data || eventsRes?.data || [];
      const cList = catRes?.data?.data || catRes?.data || [];

      const expDate = expense?.expense_date
        ? expense.expense_date.slice(0, 10)
        : "";

      setEvents(Array.isArray(eList) ? eList : []);
      setExpenseCategories(Array.isArray(cList) ? cList : []);

      // Load existing receipt images
      const rawImgs = expense?.receipt_image_urls || expense?.receipt_images || [];
      const imgArray = Array.isArray(rawImgs) ? rawImgs : [];
      setExistingImages(imgArray);

      const rawTotal = expense?.total_amount || expense?.amount || "";
      setFormData({
        event_id: expense?.event_id ? String(expense.event_id) : "",
        category: expense?.category || "logistics",
        vendor_name: expense?.vendor_name || "",
        total_amount: rawTotal !== "" ? String(rawTotal) : "",
        amount: rawTotal !== "" ? String(rawTotal) : "",
        payment_method: expense?.payment_method || "cash",
        expense_date: expDate,
        description: expense?.description || "",
        reference_number: expense?.reference_number || "",
        notes: expense?.notes || "",
      });
    } catch (error) {
      console.error(error);
      toast.error("Could not load expense details");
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

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    const added = selectedFiles.map((file) => ({
      file,
      name: file.name,
      size: (file.size / (1024 * 1024)).toFixed(2), // MB
      preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
      isPdf: file.type === "application/pdf",
    }));

    setNewFiles((prev) => [...prev, ...added]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRemoveExistingImage = (index) => {
    setExistingImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleRemoveNewFile = (index) => {
    setNewFiles((prev) => {
      const copy = [...prev];
      if (copy[index]?.preview) URL.revokeObjectURL(copy[index].preview);
      copy.splice(index, 1);
      return copy;
    });
  };

  const validate = () => {
    const errs = {};
    if (!formData.event_id) errs.event_id = "Please select an event";
    if (!formData.category) errs.category = "Please select a category";
    const total = Number(formData.total_amount || formData.amount);
    if (!total || total <= 0) {
      errs.total_amount = "Please enter a valid positive amount";
    }
    if (!formData.payment_method) {
      errs.payment_method = "Payment method is required";
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const totalVal = Number(formData.total_amount || formData.amount);
    const payload = new FormData();
    payload.append("event_id", Number(formData.event_id));
    payload.append("category", formData.category);
    if (formData.vendor_name?.trim()) payload.append("vendor_name", formData.vendor_name.trim());
    payload.append("total_amount", totalVal);
    payload.append("amount", totalVal);
    payload.append("payment_method", formData.payment_method);
    if (formData.expense_date) payload.append("expense_date", formData.expense_date);
    if (formData.description?.trim()) payload.append("description", formData.description.trim());
    if (formData.reference_number?.trim()) payload.append("reference_number", formData.reference_number.trim());
    if (formData.notes?.trim()) payload.append("notes", formData.notes.trim());

    // Explicitly sync receipt images
    payload.append("sync_receipt_images", "1");

    // Send retained existing paths separately as existing_receipt_images[]
    existingImages.forEach((imgUrl) => {
      payload.append("existing_receipt_images[]", imgUrl);
    });

    // Append newly uploaded files
    newFiles.forEach((item) => {
      payload.append("receipt_images[]", item.file);
    });

    setLoading(true);
    try {
      await updateExpenseApi(id, payload);
      toast.success("Expense updated successfully!");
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
        toast.error(firstMsg || error.response?.data?.message || "Failed to update expense");
      } else {
        const msg = error.response?.data?.message || "Failed to update expense";
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 1000, mx: "auto" }}>
      <PageHeader
        title={t("expenses.edit_title", "Edit Expense Details")}
        subtitle={isHindi ? `खर्चा रिकॉर्ड #${id} में संशोधन करें` : `Modify expenditure record #${id}`}
        backUrl="/expenses"
      />

      <AppCard
        title={t("expenses.edit_title", "Update Expense Details")}
        subtitle={isHindi ? "विक्रेता, भुगतान व बिल की प्रति का संपादन करें" : "Ensure expenditures and receipts reflect approved community payments"}
        icon={<EditIcon />}
        headerBorder
      >
        {fetching ? (
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              py: 8,
            }}
          >
            <CircularProgress color="primary" />
          </Box>
        ) : (
          <Box component="form" onSubmit={handleSubmit} noValidate>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
                gap: { xs: 2.2, sm: 3 },
                width: "100%",
              }}
            >
              {/* Event Dropdown */}
              <Box sx={{ width: "100%" }}>
                <AppInput
                  select
                  label={t("donations.event_cause", "Associated Event / Purpose")}
                  required
                  value={formData.event_id}
                  onChange={handleChange("event_id")}
                  startIcon={<EventIcon fontSize="small" />}
                  error={!!errors.event_id}
                  helperText={errors.event_id}
                >
                  <MenuItem value="" disabled>
                    <em>{t("donations.select_event", "Select Event")}</em>
                  </MenuItem>
                  {events.map((ev) => (
                    <MenuItem key={ev.id} value={String(ev.id)}>
                      {ev.name} {ev.status === "active" ? "(Active)" : ""}
                    </MenuItem>
                  ))}
                </AppInput>
              </Box>

              {/* Category */}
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

              {/* Vendor / Payee Name */}
              <Box sx={{ width: "100%" }}>
                <AppInput
                  label={t("expenses.vendor", "Vendor / Payee Name")}
                  placeholder={t("expenses.vendor_placeholder", "e.g. DJ Amit Sounds, Shree Ram Tent House")}
                  value={formData.vendor_name}
                  onChange={handleChange("vendor_name")}
                  startIcon={<StorefrontIcon fontSize="small" />}
                />
              </Box>

              {/* Total Agreed Cost */}
              <Box sx={{ width: "100%" }}>
                <AppInput
                  type="number"
                  label={t("expenses.contracted_bill", "Total Agreed Cost (₹)")}
                  placeholder="e.g. 20000"
                  required
                  value={formData.total_amount || formData.amount}
                  onChange={handleChange("total_amount")}
                  startIcon={<CurrencyRupeeIcon fontSize="small" />}
                  inputProps={{ min: 0.01, step: 1 }}
                  error={!!errors.total_amount}
                  helperText={errors.total_amount}
                />
              </Box>

              {/* Payment Method */}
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
                  <MenuItem value="bank_transfer">
                    🏦 {t("payment.bank", "Direct Bank Transfer (NEFT/IMPS)")}
                  </MenuItem>
                  <MenuItem value="other">📋 {t("payment.other", "Other")}</MenuItem>
                </AppInput>
              </Box>

              {/* Expense Date */}
              <Box sx={{ width: "100%" }}>
                <AppInput
                  type="date"
                  label={t("expenses.payment_date", "Expense Date")}
                  value={formData.expense_date}
                  onChange={handleChange("expense_date")}
                  startIcon={<CalendarTodayIcon fontSize="small" />}
                />
              </Box>

              {/* Reference / Invoice Number */}
              <Box sx={{ width: "100%" }}>
                <AppInput
                  label={isHindi ? "बिल / रसीद नंबर" : "Invoice / Receipt / Ref No."}
                  placeholder="e.g. INV-2026-081 (Optional)"
                  value={formData.reference_number}
                  onChange={handleChange("reference_number")}
                  startIcon={<ReceiptLongIcon fontSize="small" />}
                />
              </Box>

              {/* Expense Description */}
              <Box sx={{ gridColumn: "1 / -1", width: "100%" }}>
                <AppInput
                  label={t("expenses.description", "Expense Description / Purpose")}
                  placeholder={isHindi ? "उदा. स्टेज व्यवस्था, माइक व साउंड किराया" : "e.g. Stage Setup, Sound & Mic Rental for Day 1"}
                  value={formData.description}
                  onChange={handleChange("description")}
                  startIcon={<TitleIcon fontSize="small" />}
                />
              </Box>

              {/* Notes */}
              <Box sx={{ gridColumn: "1 / -1", width: "100%" }}>
                <AppInput
                  multiline
                  rows={3}
                  label={t("common.notes", "Vendor Notes / Remarks")}
                  placeholder={isHindi ? "विक्रेता का संपर्क या अन्य विवरण लिखें..." : "Add vendor name, payment contact, or additional details..."}
                  value={formData.notes}
                  onChange={handleChange("notes")}
                  startIcon={<DescriptionIcon fontSize="small" />}
                />
              </Box>

              {/* ── ATTACHED INVOICE & RECEIPT IMAGES ── */}
              <Box sx={{ gridColumn: "1 / -1", width: "100%" }}>
                <Typography
                  variant="caption"
                  fontWeight={700}
                  color="text.secondary"
                  sx={{ mb: 1, display: "block", textTransform: "uppercase", letterSpacing: "0.5px" }}
                >
                  {isHindi ? "संलग्न बिल व रसीद फोटो / पीडीएफ" : "Attached Invoice & Bill Receipts"} <Typography component="span" variant="caption" color="text.disabled">({t("common.optional", "Optional")})</Typography>
                </Typography>

                {/* Dropzone Upload Box */}
                <Box
                  onClick={() => fileInputRef.current?.click()}
                  sx={{
                    p: 3,
                    border: "2px dashed",
                    borderColor: "divider",
                    borderRadius: radius.md,
                    backgroundColor: (theme) =>
                      theme.palette.mode === "dark"
                        ? "rgba(255, 255, 255, 0.02)"
                        : "rgba(248, 250, 252, 0.8)",
                    cursor: "pointer",
                    textAlign: "center",
                    transition: "all 0.2s ease",
                    "&:hover": {
                      borderColor: "primary.main",
                      backgroundColor: colors.brand.subtleBg,
                    },
                  }}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={handleFileChange}
                    style={{ display: "none" }}
                  />

                  <CloudUploadIcon sx={{ fontSize: 36, color: "primary.main", mb: 0.5 }} />
                  <Typography variant="body2" fontWeight={700} color="text.primary">
                    Upload new invoice images or PDF receipts
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Select JPG, PNG, WEBP, or PDF files to append to this expense
                  </Typography>
                </Box>

                {/* Images & Files Grid (Existing + New) */}
                {(existingImages.length > 0 || newFiles.length > 0) && (
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: {
                        xs: "repeat(2, 1fr)",
                        sm: "repeat(3, 1fr)",
                        md: "repeat(4, 1fr)",
                      },
                      gap: 1.5,
                      mt: 2,
                    }}
                  >
                    {/* Existing Images */}
                    {existingImages.map((imgUrl, idx) => {
                      const isPdf = typeof imgUrl === "string" && imgUrl.toLowerCase().endsWith(".pdf");
                      return (
                        <Box
                          key={`existing-${idx}`}
                          sx={{
                            position: "relative",
                            borderRadius: radius.sm,
                            border: "1px solid",
                            borderColor: "primary.light",
                            p: 1,
                            backgroundColor: "background.paper",
                            overflow: "hidden",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                          }}
                        >
                          {!isPdf ? (
                            <Box
                              component="img"
                              src={imgUrl}
                              alt="Invoice receipt"
                              sx={{
                                width: "100%",
                                height: 90,
                                objectFit: "cover",
                                borderRadius: radius.xs,
                                mb: 0.75,
                              }}
                            />
                          ) : (
                            <Box
                              sx={{
                                width: "100%",
                                height: 90,
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                justifyContent: "center",
                                background: "action.hover",
                                borderRadius: radius.xs,
                                mb: 0.75,
                              }}
                            >
                              <InsertDriveFileIcon sx={{ fontSize: 36, color: "error.main" }} />
                              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, fontSize: "0.68rem" }}>
                                PDF Invoice
                              </Typography>
                            </Box>
                          )}

                          <Stack direction="row" spacing={0.5} alignItems="center">
                            <Typography variant="caption" fontWeight={700} color="primary.main">
                              Attached #{idx + 1}
                            </Typography>
                            <IconButton
                              size="small"
                              href={imgUrl}
                              target="_blank"
                              sx={{ p: 0.2 }}
                            >
                              <OpenInNewIcon sx={{ fontSize: 13 }} />
                            </IconButton>
                          </Stack>

                          <Tooltip title="Remove attached invoice">
                            <IconButton
                              size="small"
                              onClick={() => handleRemoveExistingImage(idx)}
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
                      );
                    })}

                    {/* New Uploaded Files */}
                    {newFiles.map((item, idx) => (
                      <Box
                        key={`new-${idx}`}
                        sx={{
                          position: "relative",
                          borderRadius: radius.sm,
                          border: "1px dashed",
                          borderColor: "success.main",
                          p: 1,
                          backgroundColor: "background.paper",
                          overflow: "hidden",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                        }}
                      >
                        {item.preview ? (
                          <Box
                            component="img"
                            src={item.preview}
                            alt={item.name}
                            sx={{
                              width: "100%",
                              height: 90,
                              objectFit: "cover",
                              borderRadius: radius.xs,
                              mb: 0.75,
                            }}
                          />
                        ) : (
                          <Box
                            sx={{
                              width: "100%",
                              height: 90,
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              justifyContent: "center",
                              background: "action.hover",
                              borderRadius: radius.xs,
                              mb: 0.75,
                            }}
                          >
                            {item.isPdf ? (
                              <InsertDriveFileIcon sx={{ fontSize: 36, color: "error.main" }} />
                            ) : (
                              <ImageIcon sx={{ fontSize: 36, color: "text.secondary" }} />
                            )}
                          </Box>
                        )}

                        <Typography
                          variant="caption"
                          fontWeight={600}
                          noWrap
                          sx={{ width: "100%", textAlign: "center", display: "block" }}
                        >
                          {item.name}
                        </Typography>
                        <Typography variant="caption" color="success.main" fontWeight={700} sx={{ fontSize: "0.68rem" }}>
                          New ({item.size} MB)
                        </Typography>

                        <Tooltip title="Remove file">
                          <IconButton
                            size="small"
                            onClick={() => handleRemoveNewFile(idx)}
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
                loadingText={t("common.submitting", "Updating...")}
                startIcon={<SaveIcon />}
              >
                {t("common.save_changes", "Update Expense")}
              </AppButton>
            </Stack>
          </Box>
        )}
      </AppCard>

      <MasterCategoryDialog
        open={manageCatDialogOpen}
        onClose={() => setManageCatDialogOpen(false)}
        type="expense_category"
        onSuccess={(newCat) => {
          loadData();
          if (newCat?.key) {
            setFormData((prev) => ({ ...prev, category: newCat.key }));
          }
        }}
      />
    </Box>
  );
}
