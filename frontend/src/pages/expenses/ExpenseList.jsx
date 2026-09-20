import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Stack,
  Paper,
  LinearProgress,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
  Divider,
  MenuItem,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import PaymentsIcon from "@mui/icons-material/Payments";
import StorefrontIcon from "@mui/icons-material/Storefront";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PendingIcon from "@mui/icons-material/Pending";
import HistoryIcon from "@mui/icons-material/History";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import CloseIcon from "@mui/icons-material/Close";
import InsertDriveFileIcon from "@mui/icons-material/InsertDriveFile";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import DeleteIcon from "@mui/icons-material/Delete";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import DescriptionIcon from "@mui/icons-material/Description";
import PrintIcon from "@mui/icons-material/Print";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import EventIcon from "@mui/icons-material/Event";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import toast from "react-hot-toast";

import PageHeader from "../../components/common/PageHeader";
import SearchToolbar from "../../components/common/SearchToolbar";
import AppTable from "../../components/common/AppTable";
import AppCard from "../../components/common/AppCard";
import AppButton from "../../components/common/AppButton";
import AppInput from "../../components/common/AppInput";
import StatusBadge from "../../components/common/StatusBadge";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { colors, radius, shadows } from "../../design-system";
import { useLanguage } from "../../context/LanguageContext";
import { AuthContext } from "../../context/AuthContext";
import { useContext } from "react";
import {
  getExpensesApi,
  deleteExpenseApi,
  addExpensePaymentApi,
  deleteExpensePaymentApi,
  downloadExpenseStatementPdfApi,
} from "../../services/expenseService";
import { getEventsApi } from "../../services/eventService";
import useDebounce from "../../hooks/useDebounce";

export default function ExpenseList() {
  const navigate = useNavigate();
  const { t, isHindi } = useLanguage();
  const { user, can } = useContext(AuthContext);
  const fileInputRef = useRef(null);

  const [expenses, setExpenses] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(false);

  // Event & Date Filters
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [quickDateFilter, setQuickDateFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedVendor, setSelectedVendor] = useState("");
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [showVendorSummary, setShowVendorSummary] = useState(true);

  // Server-side pagination states
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [totalRows, setTotalRows] = useState(0);
  const [summaryMetrics, setSummaryMetrics] = useState(null);

  const debouncedSearch = useDebounce(search, 350);

  // Modals state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [activeHistoryExpense, setActiveHistoryExpense] = useState(null);
  const [activePayExpense, setActivePayExpense] = useState(null);
  const [payLoading, setPayLoading] = useState(false);
  const [payFiles, setPayFiles] = useState([]);
  const [payFormData, setPayFormData] = useState({
    amount: "",
    payment_method: "cash",
    payment_date: new Date().toISOString().slice(0, 10),
    reference_number: "",
    notes: "",
  });
  const [payErrors, setPayErrors] = useState({});

  // Date helper functions
  const getTodayStr = () => new Date().toISOString().slice(0, 10);
  const getYesterdayStr = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  };
  const getDaysAgoStr = (days) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().slice(0, 10);
  };
  const getMonthStartStr = () => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  };

  const handleQuickDateFilter = (preset) => {
    setQuickDateFilter(preset);
    const today = getTodayStr();
    let from = "";
    let to = "";

    if (preset === "all") {
      from = "";
      to = "";
    } else if (preset === "today") {
      from = today;
      to = today;
    } else if (preset === "yesterday") {
      from = getYesterdayStr();
      to = getYesterdayStr();
    } else if (preset === "week") {
      from = getDaysAgoStr(6);
      to = today;
    } else if (preset === "month") {
      from = getMonthStartStr();
      to = today;
    }

    setDateFrom(from);
    setDateTo(to);
    setPage(0);
  };

  const loadEvents = async () => {
    try {
      const res = await getEventsApi();
      const list = res?.data?.data || res?.data || res || [];
      setEvents(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("Failed to load events", err);
    }
  };

  const loadExpenses = async () => {
    setLoading(true);
    try {
      const params = {
        page: page + 1,
        per_page: rowsPerPage,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (statusFilter !== "all") params.payment_status = statusFilter;
      if (selectedEventId) params.event_id = selectedEventId;
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      if (selectedVendor) params.vendor_name = selectedVendor;

      const response = await getExpensesApi(params);
      const paginator = response?.data;
      const list = paginator?.data || response?.data?.data || response?.data || response || [];
      const arr = Array.isArray(list) ? list : Array.isArray(list?.data) ? list.data : [];
      setExpenses(arr);
      setTotalRows(paginator?.total ?? arr.length);
      if (response?.summary) {
        setSummaryMetrics(response.summary);
      }

      // Keep active history expense updated if open
      if (activeHistoryExpense) {
        const refreshed = arr.find((e) => e.id === activeHistoryExpense.id);
        if (refreshed) setActiveHistoryExpense(refreshed);
      }
    } catch (err) {
      console.warn("Could not load expenses list", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch, statusFilter, selectedEventId, dateFrom, dateTo, selectedVendor]);

  useEffect(() => {
    loadExpenses();
  }, [page, rowsPerPage, debouncedSearch, statusFilter, selectedEventId, dateFrom, dateTo, selectedVendor]);

  const handleDownloadPdf = async () => {
    try {
      setDownloadingPdf(true);
      toast.loading(
        isHindi ? "PDF व्यय विवरणी तैयार हो रही है..." : "Generating expense statement PDF...",
        { id: "expense-pdf-toast" }
      );

      const params = {};
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (statusFilter !== "all") params.payment_status = statusFilter;
      if (selectedEventId) params.event_id = selectedEventId;
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      if (selectedVendor) params.vendor_name = selectedVendor;

      const res = await downloadExpenseStatementPdfApi(params);
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const dateSuffix =
        dateFrom && dateTo
          ? `_${dateFrom}${dateTo !== dateFrom ? `_to_${dateTo}` : ""}`
          : `_${new Date().toISOString().slice(0, 10)}`;
      link.setAttribute("download", `Expense_Statement${dateSuffix}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success(isHindi ? "PDF सफलतापूर्वक डाउनलोड हो गई!" : "PDF downloaded successfully!", {
        id: "expense-pdf-toast",
      });
    } catch (err) {
      console.error("PDF download error", err);
      toast.error(isHindi ? "PDF डाउनलोड करने में त्रुटि हुई" : "Failed to download PDF", {
        id: "expense-pdf-toast",
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await deleteExpenseApi(deleteTarget.id);
      toast.success("Expense deleted successfully");
      setDeleteTarget(null);
      loadExpenses();
    } catch (err) {
      toast.error("Failed to delete expense");
    } finally {
      setDeleteLoading(false);
    }
  };

  // Open Payment Dialog
  const handleOpenPayDialog = (expense) => {
    const remaining = Number(expense.remaining_amount ?? (Number(expense.total_amount || expense.amount) - Number(expense.paid_amount || 0)));
    setActivePayExpense(expense);
    setPayFormData({
      amount: remaining > 0 ? String(remaining) : "",
      payment_method: "cash",
      payment_date: new Date().toISOString().slice(0, 10),
      reference_number: "",
      notes: "",
    });
    setPayFiles([]);
    setPayErrors({});
  };

  const handlePayFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    const newFiles = selectedFiles.map((file) => ({
      file,
      name: file.name,
      size: (file.size / (1024 * 1024)).toFixed(2),
      preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
      isPdf: file.type === "application/pdf",
    }));

    setPayFiles((prev) => [...prev, ...newFiles]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRemovePayFile = (index) => {
    setPayFiles((prev) => {
      const copy = [...prev];
      if (copy[index]?.preview) URL.revokeObjectURL(copy[index].preview);
      copy.splice(index, 1);
      return copy;
    });
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!activePayExpense) return;

    const payAmt = Number(payFormData.amount);
    if (!payAmt || payAmt <= 0) {
      setPayErrors({ amount: "Please enter a valid amount" });
      return;
    }

    const maxRemaining = Math.max(
      0,
      Number(activePayExpense.total_amount || activePayExpense.amount || 0) -
        Number(activePayExpense.paid_amount || 0)
    );

    if (maxRemaining > 0 && payAmt > maxRemaining) {
      const errText = `Installment amount (₹${payAmt.toLocaleString("en-IN")}) cannot exceed the remaining balance of ₹${maxRemaining.toLocaleString("en-IN")}`;
      setPayErrors({ amount: errText });
      toast.error(errText);
      return;
    }

    const payload = new FormData();
    payload.append("amount", payAmt);
    payload.append("payment_method", payFormData.payment_method);
    if (payFormData.payment_date) payload.append("payment_date", payFormData.payment_date);
    if (payFormData.reference_number?.trim()) payload.append("reference_number", payFormData.reference_number.trim());
    if (payFormData.notes?.trim()) payload.append("notes", payFormData.notes.trim());

    payFiles.forEach((f) => {
      payload.append("receipt_images[]", f.file);
    });

    setPayLoading(true);
    try {
      const res = await addExpensePaymentApi(activePayExpense.id, payload);
      toast.success(`Disbursement of ₹${payAmt.toLocaleString("en-IN")} recorded!`);
      setActivePayExpense(null);
      await loadExpenses();

      // If history dialog is open, update it
      const updatedExpense = res?.data?.data || res?.data;
      if (updatedExpense && activeHistoryExpense?.id === updatedExpense.id) {
        setActiveHistoryExpense(updatedExpense);
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to record installment payment");
    } finally {
      setPayLoading(false);
    }
  };

  const handleDeletePayment = async (paymentId) => {
    if (!activeHistoryExpense) return;
    try {
      const res = await deleteExpensePaymentApi(activeHistoryExpense.id, paymentId);
      toast.success("Installment payment removed");
      const updated = res?.data?.data || res?.data;
      if (updated) {
        setActiveHistoryExpense(updated);
      }
      loadExpenses();
    } catch (err) {
      toast.error("Failed to delete installment payment");
    }
  };

  // Financial KPI Calculations (uses backend summary if available)
  const totalAgreed = summaryMetrics?.totalAgreed ?? expenses.reduce((sum, e) => sum + Number(e.total_amount || e.amount || 0), 0);
  const totalPaid = summaryMetrics?.totalPaid ?? expenses.reduce((sum, e) => sum + Number(e.paid_amount || e.amount || 0), 0);
  const totalRemaining = summaryMetrics?.totalRemaining ?? expenses.reduce((sum, e) => sum + Math.max(0, Number(e.remaining_amount ?? (Number(e.total_amount || e.amount) - Number(e.paid_amount || 0)))), 0);

  // Table Columns
  const columns = [
    {
      field: "vendor_name",
      headerName: t("expenses.vendor", "Vendor / Purpose"),
      flex: 1.2,
      minWidth: 220,
      renderCell: (params) => {
        const vendor = params.row.vendor_name;
        const desc = params.row.description || params.row.category;
        const images = params.row.receipt_image_urls || params.row.receipt_images || [];
        const hasImages = Array.isArray(images) && images.length > 0;

        return (
          <Box sx={{ py: 0.5 }}>
            <Stack direction="row" spacing={0.8} alignItems="center">
              {vendor && (
                <Chip
                  size="small"
                  icon={<StorefrontIcon sx={{ fontSize: "14px !important" }} />}
                  label={vendor}
                  color="primary"
                  variant="outlined"
                  sx={{ fontWeight: 800, fontSize: "0.72rem", height: 22 }}
                />
              )}
              <Typography variant="body2" fontWeight={700} color="text.primary">
                {desc}
              </Typography>
            </Stack>

            {hasImages && (
              <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mt: 0.5 }}>
                {images.slice(0, 3).map((url, i) => {
                  const urlStr = typeof url === "string" ? url : "";
                  const isPdf = urlStr.toLowerCase().endsWith(".pdf");
                  return (
                    <Box
                      key={i}
                      component="a"
                      href={urlStr}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      sx={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 22,
                        height: 22,
                        borderRadius: "4px",
                        overflow: "hidden",
                        border: "1px solid",
                        borderColor: "divider",
                        backgroundColor: "background.paper",
                        cursor: "pointer",
                        "&:hover": { borderColor: "primary.main" },
                      }}
                    >
                      {isPdf ? (
                        <InsertDriveFileIcon sx={{ fontSize: 15, color: "error.main" }} />
                      ) : (
                        <Box component="img" src={urlStr} alt="Bill" sx={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      )}
                    </Box>
                  );
                })}
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.68rem" }}>
                  {images.length} {images.length === 1 ? (isHindi ? "बिल" : "Bill") : (isHindi ? "बिल" : "Bills")}
                </Typography>
              </Stack>
            )}
          </Box>
        );
      },
    },
    {
      field: "category",
      headerName: t("expenses.category", "Category & Cause"),
      minWidth: 150,
      renderCell: (params) => (
        <Box>
          <StatusBadge
            status="brand"
            label={params.value ? params.value.toUpperCase() : (isHindi ? "सामान्य" : "GENERAL")}
            showDot={false}
            variant="subtle"
          />
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.25 }}>
            {params.row.event?.name || (isHindi ? "सामान्य आयोजन" : "General Event")}
          </Typography>
        </Box>
      ),
    },
    {
      field: "total_amount",
      headerName: t("expenses.contracted_bill", "Total Cost (₹)"),
      width: 130,
      renderCell: (params) => {
        const total = Number(params.row.total_amount || params.row.amount || 0);
        return (
          <Typography fontWeight={800} color="text.primary">
            ₹{total.toLocaleString("en-IN")}
          </Typography>
        );
      },
    },
    {
      field: "paid_amount",
      headerName: t("expenses.paid_amount", "Paid So Far (₹)"),
      width: 170,
      renderCell: (params) => {
        const total = Number(params.row.total_amount || params.row.amount || 0);
        const paid = Number(params.row.paid_amount || params.row.amount || 0);
        const percent = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 100;
        const isSettled = paid >= total && total > 0;

        return (
          <Box sx={{ width: "100%", pr: 1 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="baseline">
              <Typography fontWeight={800} color={isSettled ? "success.main" : "primary.main"} sx={{ fontSize: "0.88rem" }}>
                ₹{paid.toLocaleString("en-IN")}
              </Typography>
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                {percent}%
              </Typography>
            </Stack>
            <LinearProgress
              variant="determinate"
              value={percent}
              sx={{
                height: 5,
                borderRadius: 3,
                mt: 0.4,
                backgroundColor: (theme) => (theme.palette.mode === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"),
                "& .MuiLinearProgress-bar": {
                  borderRadius: 3,
                  backgroundColor: isSettled ? "success.main" : "primary.main",
                },
              }}
            />
          </Box>
        );
      },
    },
    {
      field: "remaining_amount",
      headerName: t("expenses.remaining_due", "Remaining Due"),
      width: 140,
      renderCell: (params) => {
        const total = Number(params.row.total_amount || params.row.amount || 0);
        const paid = Number(params.row.paid_amount || params.row.amount || 0);
        const remaining = Math.max(0, total - paid);

        if (remaining === 0) {
          return (
            <Chip
              size="small"
              icon={<CheckCircleIcon sx={{ fontSize: "14px !important" }} />}
              label={t("common.settled", "Settled (₹0)")}
              color="success"
              variant="outlined"
              sx={{ fontWeight: 700, fontSize: "0.72rem" }}
            />
          );
        }

        return (
          <Box>
            <Typography fontWeight={900} sx={{ color: "warning.dark", fontSize: "0.9rem" }}>
              ₹{remaining.toLocaleString("en-IN")}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t("common.due", "Pending Due")}
            </Typography>
          </Box>
        );
      },
    },
    {
      field: "payments_history",
      headerName: t("expenses.payments_history", "Installments"),
      width: 140,
      renderCell: (params) => {
        const payments = params.row.payments || [];
        const count = payments.length;
        const total = Number(params.row.total_amount || params.row.amount || 0);
        const paid = Number(params.row.paid_amount || params.row.amount || 0);
        const remaining = Math.max(0, total - paid);

        return (
          <Stack direction="row" spacing={0.5} alignItems="center">
            <AppButton
              size="small"
              variant="outlined"
              color="inherit"
              startIcon={<HistoryIcon sx={{ fontSize: "14px !important" }} />}
              onClick={() => setActiveHistoryExpense(params.row)}
              sx={{ py: 0.25, px: 1, fontSize: "0.72rem", fontWeight: 700 }}
            >
              {count} {isHindi ? "किश्तें" : (count === 1 ? "Payment" : "Payments")}
            </AppButton>

            {remaining > 0 && (
              <Tooltip title={isHindi ? "अगली किश्त भुगतान करें" : "Pay Next Installment"}>
                <IconButton
                  size="small"
                  color="primary"
                  onClick={() => handleOpenPayDialog(params.row)}
                  sx={{
                    backgroundColor: colors.brand.subtleBg,
                    "&:hover": { backgroundColor: "primary.main", color: "#fff" },
                  }}
                >
                  <AddIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Stack>
        );
      },
    },
    {
      field: "expense_date",
      headerName: "Date",
      width: 110,
      renderCell: (params) => (params.row.expense_date ? params.row.expense_date.slice(0, 10) : "—"),
    },
  ];

  // Server-side filtered and paginated expenses
  const filtered = expenses;

  return (
    <Box sx={{ width: "100%", maxWidth: 1400, mx: "auto" }}>
      {/* ── SCREEN HEADER (HIDDEN ON PRINT) ── */}
      <Box className="no-print">
        <PageHeader
          title={t("expenses.title", "Community Expenses & Vendor Bookings")}
          subtitle={
            isHindi
              ? "विक्रेता अनुबंध, अग्रिम भुगतान, किश्त वितरण व बकाया राशि प्रबंधित करें"
              : "Manage vendor contracts, advance payments, multi-installment disbursements, and pending dues"
          }
          icon={<PaymentsIcon />}
          action={
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(3, auto)" },
                gap: 1,
                width: { xs: "100%", sm: "auto" },
                mt: { xs: 1.5, sm: 0 },
              }}
            >
              <AppButton
                fullWidth
                variant="secondary"
                size="small"
                disabled={downloadingPdf || loading}
                startIcon={
                  downloadingPdf ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <PictureAsPdfIcon sx={{ color: "#EF4444" }} />
                  )
                }
                onClick={handleDownloadPdf}
              >
                {downloadingPdf
                  ? isHindi ? "तैयार हो रहा..." : "Generating..."
                  : isHindi ? "PDF स्टेटमेंट" : "PDF Statement"}
              </AppButton>

              <AppButton
                fullWidth
                variant="secondary"
                size="small"
                startIcon={<PrintIcon />}
                onClick={handlePrint}
              >
                {isHindi ? "प्रिंट शीट" : "Print Sheet"}
              </AppButton>

              {can("expenses.create") && (
                <AppButton
                  fullWidth
                  variant="gradient"
                  size="small"
                  startIcon={<AddIcon />}
                  onClick={() => navigate("/expenses/create")}
                  sx={{ gridColumn: { xs: "span 2", sm: "auto" } }}
                >
                  {t("expenses.add_button", "Record Expense / Booking")}
                </AppButton>
              )}
            </Box>
          }
        />
      </Box>

      {/* ── PRINT-ONLY HEADER ── */}
      <Box
        className="print-only"
        sx={{
          display: "none",
          "@media print": { display: "block", mb: 2.5, textAlign: "center" },
        }}
      >
        <Typography variant="h5" fontWeight={900} sx={{ textTransform: "uppercase", color: "#C2410C", letterSpacing: 0.5 }}>
          {user?.organization?.name || "Community Donation Management"}
        </Typography>
        <Box
          sx={{
            display: "inline-block",
            bgcolor: "#FFEDD5",
            color: "#9A3412",
            border: "1px solid #FDBA74",
            px: 2,
            py: 0.5,
            borderRadius: 1,
            fontWeight: 800,
            fontSize: "0.85rem",
            textTransform: "uppercase",
            my: 1,
          }}
        >
          {isHindi ? "व्यय व विक्रेता भुगतान विवरणी" : "Expense & Vendor Disbursement Statement"}
        </Box>
        <Typography variant="body2" color="text.secondary" fontWeight={600}>
          {isHindi ? "अवधि / तारीख" : "Period / Date"}:{" "}
          {dateFrom && dateTo
            ? `${dateFrom} ${isHindi ? "से" : "to"} ${dateTo}`
            : (isHindi ? "सभी दर्ज व्यय" : "All Recorded Expenses")}{" "}
          {selectedEventId && events.find((e) => String(e.id) === String(selectedEventId))
            ? `• Event: ${events.find((e) => String(e.id) === String(selectedEventId)).name}`
            : ""}
          {selectedVendor ? ` • Vendor: ${selectedVendor}` : ""}
        </Typography>
        <Divider sx={{ my: 1.5 }} />
      </Box>

      {/* ── TOP KPI SUMMARY CARDS ── */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
          gap: 2.5,
          mb: 3,
        }}
      >
        {/* Total Committed */}
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            borderRadius: radius.md,
            border: "1px solid",
            borderColor: "divider",
            backgroundColor: "background.paper",
            boxShadow: shadows.sm,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Box>
            <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase">
              {isHindi ? "कुल बजट / अनुबंध" : "Total Contracted / Budget"}
            </Typography>
            <Typography variant="h4" fontWeight={900} color="text.primary" sx={{ my: 0.5 }}>
              ₹{totalAgreed.toLocaleString("en-IN")}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {totalRows || expenses.length} {isHindi ? "कुल खर्च प्रविष्टियां" : "expense entries"}
            </Typography>
          </Box>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: "12px",
              backgroundColor: colors.brand.subtleBg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "primary.main",
            }}
          >
            <AccountBalanceWalletIcon />
          </Box>
        </Paper>

        {/* Total Paid So Far */}
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            borderRadius: radius.md,
            border: "1px solid",
            borderColor: "success.light",
            backgroundColor: (theme) => (theme.palette.mode === "dark" ? "rgba(16,185,129,0.08)" : "#F0FDF4"),
            boxShadow: shadows.sm,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Box>
            <Typography variant="caption" fontWeight={700} color="success.dark" textTransform="uppercase">
              {isHindi ? "कुल भुगतान किया" : "Total Disbursed / Paid"}
            </Typography>
            <Typography variant="h4" fontWeight={900} color="success.main" sx={{ my: 0.5 }}>
              ₹{totalPaid.toLocaleString("en-IN")}
            </Typography>
            <Typography variant="caption" color="success.dark">
              {totalAgreed > 0
                ? `${Math.round((totalPaid / totalAgreed) * 100)}% ${isHindi ? "बजट का भुगतान" : "of total budget"}`
                : "100%"}
            </Typography>
          </Box>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: "12px",
              backgroundColor: "rgba(16,185,129,0.15)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "success.main",
            }}
          >
            <CheckCircleIcon />
          </Box>
        </Paper>

        {/* Total Remaining Due */}
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            borderRadius: radius.md,
            border: "1px solid",
            borderColor: totalRemaining > 0 ? "warning.light" : "divider",
            backgroundColor: (theme) =>
              totalRemaining > 0
                ? theme.palette.mode === "dark"
                  ? "rgba(245,158,11,0.08)"
                  : "#FFFBEB"
                : "background.paper",
            boxShadow: shadows.sm,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Box>
            <Typography
              variant="caption"
              fontWeight={700}
              color={totalRemaining > 0 ? "warning.dark" : "text.secondary"}
              textTransform="uppercase"
            >
              {isHindi ? "शेष बकाया राशि" : "Pending Balance / Due"}
            </Typography>
            <Typography
              variant="h4"
              fontWeight={900}
              sx={{ color: totalRemaining > 0 ? "warning.dark" : "text.primary", my: 0.5 }}
            >
              ₹{totalRemaining.toLocaleString("en-IN")}
            </Typography>
            <Typography variant="caption" color={totalRemaining > 0 ? "warning.dark" : "text.secondary"}>
              {totalRemaining > 0
                ? (isHindi ? "भविष्य की किश्तें बाकी हैं" : "Pending future installments")
                : (isHindi ? "सभी खर्च पूर्ण चुकता" : "All expenses settled")}
            </Typography>
          </Box>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: "12px",
              backgroundColor: totalRemaining > 0 ? "rgba(245,158,11,0.15)" : colors.brand.subtleBg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: totalRemaining > 0 ? "warning.dark" : "text.secondary",
            }}
          >
            <PendingIcon />
          </Box>
        </Paper>
      </Box>

      {/* ── FILTER & DATE SELECTION BAR (HIDDEN ON PRINT) ── */}
      <AppCard sx={{ mb: 3 }} className="no-print">
        <Stack spacing={2}>
          {/* Quick Date Preset Chips */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
            <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ textTransform: "uppercase", mr: 0.5 }}>
              {isHindi ? "त्वरित तिथियां:" : "Quick Dates:"}
            </Typography>
            {[
              { id: "all", label: isHindi ? "सभी समय" : "All Time" },
              { id: "today", label: isHindi ? "आज" : "Today" },
              { id: "yesterday", label: isHindi ? "कल (बीता)" : "Yesterday" },
              { id: "week", label: isHindi ? "इस सप्ताह" : "This Week" },
              { id: "month", label: isHindi ? "इस माह" : "This Month" },
              { id: "custom", label: isHindi ? "कस्टम तारीख" : "Custom Dates" },
            ].map((p) => (
              <Chip
                key={p.id}
                label={p.label}
                clickable
                color={quickDateFilter === p.id ? "primary" : "default"}
                variant={quickDateFilter === p.id ? "filled" : "outlined"}
                onClick={() => handleQuickDateFilter(p.id)}
                sx={{ fontWeight: 700 }}
              />
            ))}
          </Box>

          {/* Event Dropdown & Custom Dates */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: quickDateFilter === "custom" ? "repeat(2, 1fr)" : "1fr",
                md: quickDateFilter === "custom" ? "1.5fr 1fr 1fr" : "1fr",
              },
              gap: 1.5,
              alignItems: "center",
            }}
          >
            {/* Event Dropdown */}
            <AppInput
              select
              label={isHindi ? "आयोजन अनुसार फ़िल्टर (Event)" : "Filter by Event"}
              value={selectedEventId}
              onChange={(e) => {
                setSelectedEventId(e.target.value);
                setPage(0);
              }}
              size="small"
              startIcon={<EventIcon fontSize="small" />}
              fullWidth
            >
              <MenuItem value="">
                {isHindi ? "सभी आयोजन (All Events & General)" : "All Events & General"}
              </MenuItem>
              {events.map((evt) => (
                <MenuItem key={evt.id} value={String(evt.id)}>
                  {evt.name}
                </MenuItem>
              ))}
            </AppInput>

            {/* Custom Dates (if quickDateFilter === "custom") */}
            {quickDateFilter === "custom" && (
              <>
                <AppInput
                  type="date"
                  label={isHindi ? "प्रारंभ तिथि (From)" : "From Date"}
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  size="small"
                  startIcon={<CalendarMonthIcon fontSize="small" />}
                  InputLabelProps={{ shrink: true }}
                />
                <AppInput
                  type="date"
                  label={isHindi ? "अंतिम तिथि (To)" : "To Date"}
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  size="small"
                  startIcon={<CalendarMonthIcon fontSize="small" />}
                  InputLabelProps={{ shrink: true }}
                />
              </>
            )}
          </Box>

          {/* Active Vendor Filter Notification */}
          {selectedVendor && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", pt: 0.5 }}>
              <Chip
                icon={<StorefrontIcon fontSize="small" />}
                label={`${isHindi ? "चयनित विक्रेता:" : "Filtered by Vendor:"} ${selectedVendor}`}
                color="primary"
                onDelete={() => setSelectedVendor("")}
                sx={{ fontWeight: 800 }}
              />
              <AppButton size="small" variant="text" onClick={() => setSelectedVendor("")}>
                {isHindi ? "सभी विक्रेता देखें (Show All)" : "Show All Vendors"}
              </AppButton>
            </Box>
          )}
        </Stack>
      </AppCard>

      {/* ── 1. VENDOR-WISE PAYMENT SUMMARY ("in which vendor how much we paid total list wise summary") ── */}
      {summaryMetrics?.vendors && summaryMetrics.vendors.length > 0 && (
        <AppCard
          sx={{
            mb: 3.5,
            p: { xs: 2, sm: 2.5 },
          }}
        >
          {/* Header */}
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mb: 2 }}
          >
            <Box>
              <Stack direction="row" alignItems="center" spacing={1}>
                <StorefrontIcon color="primary" />
                <Typography variant="h6" fontWeight={800} color="text.primary">
                  {isHindi ? "विक्रेता-वार भुगतान विवरणी" : "Vendor-Wise Payment Summary"}
                </Typography>
                <Chip
                  size="small"
                  label={`${summaryMetrics.vendors.length} ${isHindi ? "विक्रेता" : "Vendors"}`}
                  sx={{ fontWeight: 700, height: 22 }}
                />
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.25 }}>
                {isHindi
                  ? "प्रत्येक विक्रेता को कुल अनुबंध, भुगतान की गई राशि व शेष देनदारी का विवरण"
                  : "Complete breakdown of contracted costs, disbursements, and pending dues per vendor"}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1} className="no-print">
              <IconButton
                size="small"
                onClick={() => setShowVendorSummary(!showVendorSummary)}
                title={showVendorSummary ? "Collapse" : "Expand"}
              >
                {showVendorSummary ? <ExpandLessIcon /> : <ExpandMoreIcon />}
              </IconButton>
            </Stack>
          </Stack>

          {showVendorSummary && (
            <>
              {/* Desktop Table View (≥ 900px, and ALWAYS on print) */}
              <Box
                sx={{
                  display: { xs: "none", md: "block" },
                  "@media print": { display: "block !important" },
                }}
              >
                <TableContainer
                  component={Paper}
                  elevation={0}
                  sx={{
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: radius.sm,
                    maxHeight: 380,
                  }}
                >
                  <Table stickyHeader size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 800, width: "4%" }}>#</TableCell>
                        <TableCell sx={{ fontWeight: 800, width: "26%" }}>
                          {isHindi ? "विक्रेता का नाम" : "Vendor Name"}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 800, width: "18%" }}>
                          {isHindi ? "संबंधित आयोजन" : "Associated Event(s)"}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 800, width: "8%" }} align="center">
                          {isHindi ? "बिल" : "Bills"}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 800, width: "13%" }} align="right">
                          {isHindi ? "कुल अनुबंध (₹)" : "Total Cost (₹)"}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 800, width: "13%" }} align="right">
                          {isHindi ? "भुगतान किया (₹)" : "Paid So Far (₹)"}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 800, width: "13%" }} align="right">
                          {isHindi ? "बकाया राशि (₹)" : "Balance Due (₹)"}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 800, width: "10%" }} align="center">
                          {isHindi ? "स्थिति" : "Status"}
                        </TableCell>
                        <TableCell className="no-print" sx={{ fontWeight: 800, width: "8%" }} align="center">
                          {isHindi ? "फ़िल्टर" : "Action"}
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {summaryMetrics.vendors.map((v, idx) => {
                        const isSelected = selectedVendor === v.vendor_name;
                        const isSettled = v.status === "fully_paid";
                        const isPartial = v.status === "partial";

                        return (
                          <TableRow
                            key={v.vendor_name}
                            hover
                            sx={{
                              bgcolor: isSelected ? "action.selected" : "inherit",
                            }}
                          >
                            <TableCell sx={{ color: "text.secondary", fontWeight: 700 }}>
                              {idx + 1}
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2" fontWeight={800} color="text.primary">
                                {v.vendor_name}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography variant="caption" color="text.secondary">
                                {v.events && v.events.length > 0 ? v.events.join(", ") : "—"}
                              </Typography>
                            </TableCell>
                            <TableCell align="center">
                              <Chip
                                size="small"
                                label={v.count}
                                sx={{ height: 20, fontSize: "0.7rem", fontWeight: 700 }}
                              />
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" fontWeight={800}>
                                ₹{Number(v.total_amount).toLocaleString("en-IN")}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" fontWeight={800} color="success.main">
                                ₹{Number(v.paid_amount).toLocaleString("en-IN")}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" display="block">
                                {v.payment_progress_percentage}%
                              </Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Typography
                                variant="body2"
                                fontWeight={900}
                                sx={{ color: v.remaining_amount > 0 ? "warning.dark" : "text.secondary" }}
                              >
                                ₹{Number(v.remaining_amount).toLocaleString("en-IN")}
                              </Typography>
                            </TableCell>
                            <TableCell align="center">
                              <Chip
                                size="small"
                                label={
                                  isSettled
                                    ? (isHindi ? "पूर्ण चुकता" : "SETTLED")
                                    : isPartial
                                    ? (isHindi ? "आंशिक" : "PARTIAL")
                                    : (isHindi ? "अदत्त" : "UNPAID")
                                }
                                sx={{
                                  height: 20,
                                  fontSize: "0.68rem",
                                  fontWeight: 800,
                                  bgcolor: isSettled ? "#DCFCE7" : isPartial ? "#FEF3C7" : "#FEE2E2",
                                  color: isSettled ? "#15803D" : isPartial ? "#B45309" : "#B91C1C",
                                }}
                              />
                            </TableCell>
                            <TableCell className="no-print" align="center">
                              <AppButton
                                size="small"
                                variant={isSelected ? "primary" : "secondary"}
                                onClick={() => setSelectedVendor(isSelected ? "" : v.vendor_name)}
                                sx={{ py: 0.25, px: 1, fontSize: "0.7rem", height: 24 }}
                              >
                                {isSelected ? (isHindi ? "हटाएं" : "Clear") : (isHindi ? "खर्च देखें" : "View")}
                              </AppButton>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>

              {/* Mobile Cards View (< 900px, hidden on print) */}
              <Box
                sx={{
                  display: { xs: "block", md: "none" },
                  "@media print": { display: "none !important" },
                }}
              >
                <Stack spacing={1.5}>
                  {summaryMetrics.vendors.map((v) => {
                    const isSelected = selectedVendor === v.vendor_name;
                    const isSettled = v.status === "fully_paid";
                    const isPartial = v.status === "partial";

                    return (
                      <Paper
                        key={v.vendor_name}
                        elevation={0}
                        sx={{
                          p: 2,
                          borderRadius: radius.sm,
                          border: "1px solid",
                          borderColor: isSelected ? "primary.main" : "divider",
                          bgcolor: isSelected ? "action.selected" : "background.paper",
                        }}
                      >
                        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                          <Typography variant="subtitle2" fontWeight={800} color="text.primary">
                            {v.vendor_name}
                          </Typography>
                          <Chip
                            size="small"
                            label={
                              isSettled
                                ? (isHindi ? "पूर्ण चुकता" : "SETTLED")
                                : isPartial
                                ? (isHindi ? "आंशिक" : "PARTIAL")
                                : (isHindi ? "अदत्त" : "UNPAID")
                            }
                            sx={{
                              height: 20,
                              fontSize: "0.68rem",
                              fontWeight: 800,
                              bgcolor: isSettled ? "#DCFCE7" : isPartial ? "#FEF3C7" : "#FEE2E2",
                              color: isSettled ? "#15803D" : isPartial ? "#B45309" : "#B91C1C",
                            }}
                          />
                        </Stack>

                        {v.events && v.events.length > 0 && (
                          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                            {isHindi ? "आयोजन:" : "Events:"} {v.events.join(", ")} • {v.count} {isHindi ? "बिल" : "bills"}
                          </Typography>
                        )}

                        <Box sx={{ my: 1 }}>
                          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                            <Typography variant="caption" color="text.secondary">
                              {isHindi ? "भुगतान:" : "Paid:"} <strong>₹{Number(v.paid_amount).toLocaleString("en-IN")}</strong> / ₹{Number(v.total_amount).toLocaleString("en-IN")}
                            </Typography>
                            <Typography variant="caption" fontWeight={700} color="text.secondary">
                              {v.payment_progress_percentage}%
                            </Typography>
                          </Stack>
                          <LinearProgress
                            variant="determinate"
                            value={Math.min(100, v.payment_progress_percentage)}
                            sx={{
                              height: 6,
                              borderRadius: 3,
                              bgcolor: "rgba(0,0,0,0.08)",
                              "& .MuiLinearProgress-bar": {
                                bgcolor: isSettled ? "success.main" : "primary.main",
                              },
                            }}
                          />
                        </Box>

                        <Divider sx={{ my: 1 }} />

                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Box>
                            <Typography variant="caption" color="text.secondary">
                              {isHindi ? "शेष देनदारी" : "Remaining Due"}
                            </Typography>
                            <Typography
                              variant="h6"
                              fontWeight={900}
                              sx={{
                                color: v.remaining_amount > 0 ? "warning.dark" : "text.secondary",
                                lineHeight: 1.2,
                              }}
                            >
                              ₹{Number(v.remaining_amount).toLocaleString("en-IN")}
                            </Typography>
                          </Box>

                          <AppButton
                            size="small"
                            variant={isSelected ? "primary" : "secondary"}
                            onClick={() => setSelectedVendor(isSelected ? "" : v.vendor_name)}
                          >
                            {isSelected ? (isHindi ? "सभी देखें" : "Show All") : (isHindi ? "खर्च देखें" : "View Bills")}
                          </AppButton>
                        </Stack>
                      </Paper>
                    );
                  })}
                </Stack>
              </Box>
            </>
          )}
        </AppCard>
      )}

      {/* ── 2. EVENT-WISE SUMMARY CARDS (if multi-event and no single event selected) ── */}
      {summaryMetrics?.events && summaryMetrics.events.length > 1 && !selectedEventId && (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" },
            gap: 2,
            mb: 3,
          }}
          className="no-print"
        >
          {summaryMetrics.events.map((evt) => (
            <Paper
              key={evt.event_id || evt.event_name}
              elevation={0}
              sx={{
                p: 2,
                borderRadius: radius.sm,
                border: "1px solid",
                borderColor: "divider",
                backgroundColor: "background.paper",
              }}
            >
              <Typography variant="caption" fontWeight={800} color="primary.main" textTransform="uppercase">
                {evt.event_name}
              </Typography>
              <Typography variant="h6" fontWeight={800} color="text.primary" sx={{ my: 0.5 }}>
                ₹{Number(evt.total_amount).toLocaleString("en-IN")}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {isHindi ? "भुगतान:" : "Paid:"} ₹{Number(evt.paid_amount).toLocaleString("en-IN")} ({evt.count} {isHindi ? "बिल" : "bills"})
              </Typography>
            </Paper>
          ))}
        </Box>
      )}

      {/* ── 3. DETAILED CHRONOLOGICAL EXPENSE LIST (DESC: LATEST FIRST) ── */}
      <Box sx={{ mb: 4 }}>
        {/* Filter Chips & Search Toolbar */}
        <Box className="no-print">
          <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: "wrap", gap: 1 }}>
            <Chip
              label={`${isHindi ? "सभी" : "All"} (${totalRows || expenses.length})`}
              onClick={() => setStatusFilter("all")}
              color={statusFilter === "all" ? "primary" : "default"}
              variant={statusFilter === "all" ? "filled" : "outlined"}
              sx={{ fontWeight: 700 }}
            />
            <Chip
              label={`🟡 ${isHindi ? "अग्रिम / आंशिक" : "Advance / Partial"}`}
              onClick={() => setStatusFilter("partial")}
              color={statusFilter === "partial" ? "warning" : "default"}
              variant={statusFilter === "partial" ? "filled" : "outlined"}
              sx={{ fontWeight: 700 }}
            />
            <Chip
              label={`🟢 ${isHindi ? "पूर्ण चुकता" : "Fully Settled"}`}
              onClick={() => setStatusFilter("fully_paid")}
              color={statusFilter === "fully_paid" ? "success" : "default"}
              variant={statusFilter === "fully_paid" ? "filled" : "outlined"}
              sx={{ fontWeight: 700 }}
            />
            <Chip
              label={`⚪ ${isHindi ? "अदत्त / बाकी" : "Unpaid"}`}
              onClick={() => setStatusFilter("unpaid")}
              color={statusFilter === "unpaid" ? "default" : "default"}
              variant={statusFilter === "unpaid" ? "filled" : "outlined"}
              sx={{ fontWeight: 700 }}
            />
          </Stack>

          <SearchToolbar
            search={search}
            setSearch={setSearch}
            placeholder={isHindi ? "विक्रेता, कार्य या आयोजन के नाम से खोजें..." : "Search expenses by vendor name, purpose, or event..."}
          />
        </Box>

        {/* Desktop Table View (≥ 900px, and ALWAYS in print) */}
        <Box
          sx={{
            display: { xs: "none", md: "block" },
            "@media print": { display: "block !important" },
          }}
        >
          <AppTable
            columns={columns}
            rows={filtered}
            loading={loading}
            totalRows={totalRows}
            page={page}
            rowsPerPage={rowsPerPage}
            onPageChange={(event, newPage) => setPage(newPage)}
            onRowsPerPageChange={(event) => {
              setRowsPerPage(parseInt(event.target.value, 10));
              setPage(0);
            }}
            onEdit={can("expenses.create") ? (row) => navigate(`/expenses/${row.id}/edit`) : null}
            onDelete={can("expenses.delete") ? (row) => setDeleteTarget(row) : null}
          />
        </Box>

        {/* Mobile Cards View (< 900px, hidden on print) */}
        <Box
          sx={{
            display: { xs: "block", md: "none" },
            "@media print": { display: "none !important" },
          }}
        >
          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress size={32} />
            </Box>
          ) : filtered.length === 0 ? (
            <Paper elevation={0} sx={{ p: 4, textAlign: "center", border: "1px solid", borderColor: "divider" }}>
              <Typography variant="body2" color="text.secondary">
                {isHindi ? "कोई खर्च रिकॉर्ड नहीं मिला।" : "No expense records found."}
              </Typography>
            </Paper>
          ) : (
            <Stack spacing={1.5} sx={{ mb: 2 }}>
              {filtered.map((row) => {
                const total = Number(row.total_amount || row.amount || 0);
                const paid = Number(row.paid_amount || row.amount || 0);
                const percent = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 100;
                const remaining = Math.max(0, total - paid);
                const isSettled = remaining <= 0.01 && total > 0;
                const isPartial = paid > 0 && remaining > 0;
                const payments = row.payments || [];

                return (
                  <Paper
                    key={row.id}
                    elevation={0}
                    sx={{
                      p: 2,
                      borderRadius: radius.sm,
                      border: "1px solid",
                      borderColor: "divider",
                      backgroundColor: "background.paper",
                    }}
                  >
                    {/* Card Top: Ref #, Date & Status */}
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                      <Typography variant="caption" fontWeight={800} color="primary.main">
                        {row.reference_number || `EXP-#${row.id}`}
                      </Typography>
                      <Stack direction="row" spacing={0.8} alignItems="center">
                        <Typography variant="caption" color="text.secondary">
                          {row.expense_date ? row.expense_date.slice(0, 10) : "—"}
                        </Typography>
                        <Chip
                          size="small"
                          label={
                            isSettled
                              ? (isHindi ? "पूर्ण चुकता" : "SETTLED")
                              : isPartial
                              ? (isHindi ? "आंशिक" : "PARTIAL")
                              : (isHindi ? "अदत्त" : "UNPAID")
                          }
                          sx={{
                            height: 20,
                            fontSize: "0.65rem",
                            fontWeight: 800,
                            bgcolor: isSettled ? "#DCFCE7" : isPartial ? "#FEF3C7" : "#FEE2E2",
                            color: isSettled ? "#15803D" : isPartial ? "#B45309" : "#B91C1C",
                          }}
                        />
                      </Stack>
                    </Stack>

                    {/* Card Middle: Vendor & Description */}
                    <Box sx={{ my: 1 }}>
                      <Typography variant="subtitle2" fontWeight={800} color="text.primary">
                        {row.vendor_name || (isHindi ? "सीधा व्यय" : "Direct Expense")}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                        {row.description || row.category}
                      </Typography>
                      <Typography variant="caption" color="primary.dark" display="block" sx={{ mt: 0.5, fontWeight: 700 }}>
                        {isHindi ? "आयोजन:" : "Event:"} {row.event?.name || (isHindi ? "सामान्य आयोजन" : "General Event")}
                      </Typography>
                    </Box>

                    {/* Financial Progress */}
                    <Box sx={{ my: 1 }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                        <Typography variant="caption" color="text.secondary">
                          {isHindi ? "भुगतान:" : "Paid:"} <strong>₹{paid.toLocaleString("en-IN")}</strong> / ₹{total.toLocaleString("en-IN")}
                        </Typography>
                        <Typography variant="caption" fontWeight={700} color="text.secondary">
                          {percent}%
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={percent}
                        sx={{
                          height: 5,
                          borderRadius: 3,
                          mt: 0.5,
                          bgcolor: "rgba(0,0,0,0.08)",
                          "& .MuiLinearProgress-bar": {
                            bgcolor: isSettled ? "success.main" : "primary.main",
                          },
                        }}
                      />
                    </Box>

                    <Divider sx={{ my: 1 }} />

                    {/* Card Bottom: Remaining Due & Actions */}
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          {isHindi ? "बकाया देनदारी" : "Remaining Due"}
                        </Typography>
                        <Typography
                          variant="subtitle1"
                          fontWeight={900}
                          sx={{
                            color: remaining > 0 ? "warning.dark" : "success.main",
                            lineHeight: 1.2,
                          }}
                        >
                          {remaining > 0 ? `₹${remaining.toLocaleString("en-IN")}` : "₹0 (Settled)"}
                        </Typography>
                      </Box>

                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <AppButton
                          size="small"
                          variant="outlined"
                          color="inherit"
                          startIcon={<HistoryIcon sx={{ fontSize: "14px !important" }} />}
                          onClick={() => setActiveHistoryExpense(row)}
                          sx={{ py: 0.25, px: 0.8, fontSize: "0.7rem", fontWeight: 700 }}
                        >
                          {payments.length} {isHindi ? "किश्तें" : "Pymts"}
                        </AppButton>

                        {remaining > 0 && (
                          <Tooltip title={isHindi ? "अगली किश्त भुगतान करें" : "Pay Next Installment"}>
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => handleOpenPayDialog(row)}
                              sx={{
                                backgroundColor: colors.brand.subtleBg,
                                "&:hover": { backgroundColor: "primary.main", color: "#fff" },
                              }}
                            >
                              <AddIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}

                        {can("expenses.create") && (
                          <IconButton
                            size="small"
                            onClick={() => navigate(`/expenses/${row.id}/edit`)}
                          >
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                        )}

                        {can("expenses.delete") && (
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => setDeleteTarget(row)}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        )}
                      </Stack>
                    </Stack>
                  </Paper>
                );
              })}
            </Stack>
          )}
        </Box>
      </Box>

      {/* ── PRINT-ONLY SIGNATURES ── */}
      <Box
        className="print-only"
        sx={{
          display: "none",
          "@media print": { display: "block", mt: 6, pt: 3 },
        }}
      >
        <Box sx={{ display: "flex", justifyContent: "space-between", px: 4 }}>
          <Box sx={{ textAlign: "center", width: "30%" }}>
            <Box sx={{ borderTop: "1px dashed #94A3B8", pt: 1 }}>
              <Typography variant="caption" fontWeight={700}>
                {isHindi ? "कोषाध्यक्ष / लेखापाल" : "Treasurer / Cashier"}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ textAlign: "center", width: "30%" }}>
            <Box sx={{ borderTop: "1px dashed #94A3B8", pt: 1 }}>
              <Typography variant="caption" fontWeight={700}>
                {isHindi ? "सचिव" : "Secretary"}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ textAlign: "center", width: "30%" }}>
            <Box sx={{ borderTop: "1px dashed #94A3B8", pt: 1 }}>
              <Typography variant="caption" fontWeight={700}>
                {isHindi ? "अध्यक्ष / मुख्य ट्रस्टी" : "President / Trustee"}
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* ── RECORD INSTALLMENT PAYMENT DIALOG ── */}
      <Dialog
        open={Boolean(activePayExpense)}
        onClose={() => setActivePayExpense(null)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: radius.md } }}
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", pb: 1 }}>
          <Box>
            <Typography variant="h6" fontWeight={800} color="text.primary">
              {isHindi ? "किश्त भुगतान / वितरण दर्ज करें" : "Record Installment Disbursement"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {activePayExpense?.vendor_name ? `${activePayExpense.vendor_name} • ` : ""}
              {activePayExpense?.description || activePayExpense?.category}
            </Typography>
          </Box>
          <IconButton size="small" onClick={() => setActivePayExpense(null)}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>

        <Divider />

        <Box component="form" onSubmit={handlePaySubmit} noValidate>
          <DialogContent sx={{ pt: 2.5 }}>
            {/* Financial Overview Banner */}
            {activePayExpense && (
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  mb: 2.5,
                  borderRadius: radius.sm,
                  backgroundColor: colors.brand.subtleBg,
                  border: "1px solid",
                  borderColor: "divider",
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={700}>
                      {isHindi ? "कुल लागत" : "Total Cost"}
                    </Typography>
                    <Typography variant="body1" fontWeight={800}>
                      ₹{Number(activePayExpense.total_amount || activePayExpense.amount || 0).toLocaleString("en-IN")}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={700}>
                      {isHindi ? "अब तक भुगतान" : "Paid So Far"}
                    </Typography>
                    <Typography variant="body1" fontWeight={800} color="success.main">
                      ₹{Number(activePayExpense.paid_amount || activePayExpense.amount || 0).toLocaleString("en-IN")}
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: "right" }}>
                    <Typography variant="caption" color="warning.dark" fontWeight={700}>
                      {isHindi ? "शेष देय राशि" : "Remaining Due"}
                    </Typography>
                    <Typography variant="h6" fontWeight={900} color="warning.dark">
                      ₹{Math.max(
                        0,
                        Number(activePayExpense.total_amount || activePayExpense.amount || 0) -
                          Number(activePayExpense.paid_amount || activePayExpense.amount || 0)
                      ).toLocaleString("en-IN")}
                    </Typography>
                  </Box>
                </Stack>
              </Paper>
            )}

            <Stack spacing={2.2}>
              {/* Payment Amount */}
              {(() => {
                const payRemainingLimit = activePayExpense
                  ? Math.max(
                      0,
                      Number(activePayExpense.total_amount || activePayExpense.amount || 0) -
                        Number(activePayExpense.paid_amount || 0)
                    )
                  : 0;

                return (
                  <AppInput
                    type="number"
                    label={isHindi ? "भुगतान की जाने वाली राशि (₹)" : "Installment Amount to Pay (₹)"}
                    required
                    value={payFormData.amount}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPayFormData((p) => ({ ...p, amount: val }));
                      if (payRemainingLimit > 0 && Number(val) > payRemainingLimit) {
                        setPayErrors({
                          amount: isHindi
                            ? `शेष देय राशि ₹${payRemainingLimit.toLocaleString("en-IN")} से अधिक नहीं हो सकती`
                            : `Cannot exceed remaining balance of ₹${payRemainingLimit.toLocaleString("en-IN")}`,
                        });
                      } else {
                        setPayErrors({});
                      }
                    }}
                    startIcon={<CurrencyRupeeIcon fontSize="small" />}
                    inputProps={{ min: 1, max: payRemainingLimit || undefined, step: 1 }}
                    error={!!payErrors.amount}
                    helperText={
                      payErrors.amount ||
                      (payRemainingLimit > 0
                        ? `${isHindi ? "अधिकतम देय" : "Maximum payable"}: ₹${payRemainingLimit.toLocaleString("en-IN")}`
                        : "")
                    }
                  />
                );
              })()}

              {/* Payment Method */}
              <AppInput
                select
                label={t("payment.method", "Payment Mode")}
                required
                value={payFormData.payment_method}
                onChange={(e) => setPayFormData((p) => ({ ...p, payment_method: e.target.value }))}
                startIcon={<PaymentsIcon fontSize="small" />}
              >
                <MenuItem value="cash">💵 {t("payment.cash", "Cash")}</MenuItem>
                <MenuItem value="upi">📱 {t("payment.online", "UPI / QR Code")}</MenuItem>
                <MenuItem value="bank_transfer">🏦 {t("payment.bank", "Bank Transfer")}</MenuItem>
                <MenuItem value="other">📋 {t("payment.other", "Other")}</MenuItem>
              </AppInput>

              {/* Date & Ref */}
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <Box sx={{ flex: 1 }}>
                  <AppInput
                    type="date"
                    label={t("common.date", "Payment Date")}
                    value={payFormData.payment_date}
                    onChange={(e) => setPayFormData((p) => ({ ...p, payment_date: e.target.value }))}
                    startIcon={<CalendarTodayIcon fontSize="small" />}
                  />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <AppInput
                    label={isHindi ? "संदर्भ / ट्रांजेक्शन नंबर" : "Reference / Transaction ID"}
                    placeholder={isHindi ? "जैसे: UPI Ref #8912" : "e.g. UPI Ref #8912"}
                    value={payFormData.reference_number}
                    onChange={(e) => setPayFormData((p) => ({ ...p, reference_number: e.target.value }))}
                    startIcon={<ReceiptLongIcon fontSize="small" />}
                  />
                </Box>
              </Stack>

              {/* Notes */}
              <AppInput
                multiline
                rows={2}
                label={t("common.notes", "Payment Notes")}
                placeholder={isHindi ? "जैसे: साउंड ऑपरेटर को दूसरी किश्त दी" : "e.g. 2nd Installment paid to sound engineer"}
                value={payFormData.notes}
                onChange={(e) => setPayFormData((p) => ({ ...p, notes: e.target.value }))}
                startIcon={<DescriptionIcon fontSize="small" />}
              />

              {/* Optional Receipt Attachment */}
              <Box>
                <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" sx={{ mb: 1 }}>
                  {isHindi ? "बिल / पावती वाउचर संलग्न करें (वैकल्पिक)" : "Attach Installment Voucher / Receipt (Optional)"}
                </Typography>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handlePayFileChange}
                  multiple
                  accept="image/jpeg,image/png,image/jpg,image/webp,application/pdf"
                  style={{ display: "none" }}
                />
                <AppButton
                  size="small"
                  variant="outlined"
                  startIcon={<CloudUploadIcon fontSize="small" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {isHindi ? "रसीद अपलोड करें" : "Upload Receipt"}
                </AppButton>

                {payFiles.length > 0 && (
                  <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: "wrap", gap: 1 }}>
                    {payFiles.map((f, idx) => (
                      <Chip
                        key={idx}
                        size="small"
                        icon={f.isPdf ? <InsertDriveFileIcon /> : undefined}
                        label={`${f.name} (${f.size}MB)`}
                        onDelete={() => handleRemovePayFile(idx)}
                      />
                    ))}
                  </Stack>
                )}
              </Box>
            </Stack>
          </DialogContent>

          <DialogActions sx={{ p: 2.5, pt: 1.5 }}>
            <AppButton variant="outlined" color="inherit" onClick={() => setActivePayExpense(null)}>
              {t("common.cancel", "Cancel")}
            </AppButton>
            <AppButton variant="gradient" type="submit" loading={payLoading}>
              {isHindi ? "भुगतान दर्ज करें" : "Record Payment"}
            </AppButton>
          </DialogActions>
        </Box>
      </Dialog>

      {/* ── INSTALLMENT PAYMENT HISTORY BREAKDOWN DIALOG ── */}
      <Dialog
        open={Boolean(activeHistoryExpense)}
        onClose={() => setActiveHistoryExpense(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: radius.md } }}
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", pb: 1 }}>
          <Box>
            <Typography variant="h6" fontWeight={800} color="text.primary">
              {isHindi ? "किश्त भुगतान व विवरण इतिहास" : "Payment & Installments History"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {activeHistoryExpense?.vendor_name ? `${activeHistoryExpense.vendor_name} • ` : ""}
              {activeHistoryExpense?.description || activeHistoryExpense?.category}
            </Typography>
          </Box>
          <IconButton size="small" onClick={() => setActiveHistoryExpense(null)}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ p: 3 }}>
          {activeHistoryExpense && (
            <Box>
              {/* Financial Progress Summary */}
              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  mb: 3,
                  borderRadius: radius.md,
                  backgroundColor: colors.brand.subtleBg,
                  border: "1px solid",
                  borderColor: "divider",
                }}
              >
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
                    gap: 2,
                    textAlign: "center",
                  }}
                >
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase">
                      {isHindi ? "कुल तय लागत" : "Total Agreed Cost"}
                    </Typography>
                    <Typography variant="h5" fontWeight={900} color="text.primary">
                      ₹{Number(activeHistoryExpense.total_amount || activeHistoryExpense.amount || 0).toLocaleString("en-IN")}
                    </Typography>
                  </Box>

                  <Box>
                    <Typography variant="caption" color="success.dark" fontWeight={700} textTransform="uppercase">
                      {isHindi ? "अब तक कुल भुगतान" : "Total Paid So Far"}
                    </Typography>
                    <Typography variant="h5" fontWeight={900} color="success.main">
                      ₹{Number(activeHistoryExpense.paid_amount || activeHistoryExpense.amount || 0).toLocaleString("en-IN")}
                    </Typography>
                  </Box>

                  <Box>
                    <Typography variant="caption" color="warning.dark" fontWeight={700} textTransform="uppercase">
                      {isHindi ? "शेष बकाया राशि" : "Remaining Balance"}
                    </Typography>
                    <Typography
                      variant="h5"
                      fontWeight={900}
                      sx={{
                        color:
                          Number(activeHistoryExpense.total_amount || activeHistoryExpense.amount) -
                            Number(activeHistoryExpense.paid_amount || activeHistoryExpense.amount) >
                          0
                            ? "warning.dark"
                            : "success.main",
                      }}
                    >
                      ₹{Math.max(
                        0,
                        Number(activeHistoryExpense.total_amount || activeHistoryExpense.amount || 0) -
                          Number(activeHistoryExpense.paid_amount || activeHistoryExpense.amount || 0)
                      ).toLocaleString("en-IN")}
                    </Typography>
                  </Box>
                </Box>
              </Paper>

              {/* Installments Timeline / Table */}
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                <Typography variant="subtitle1" fontWeight={800} color="text.primary">
                  {isHindi ? "दर्ज की गई किश्तें" : "Recorded Installments"} ({activeHistoryExpense.payments?.length || 0})
                </Typography>

                {Math.max(
                  0,
                  Number(activeHistoryExpense.total_amount || activeHistoryExpense.amount || 0) -
                    Number(activeHistoryExpense.paid_amount || activeHistoryExpense.amount || 0)
                ) > 0 && (
                  <AppButton
                    size="small"
                    variant="gradient"
                    startIcon={<AddIcon />}
                    onClick={() => handleOpenPayDialog(activeHistoryExpense)}
                  >
                    {isHindi ? "+ अगली किश्त का भुगतान करें" : "+ Pay Next Installment"}
                  </AppButton>
                )}
              </Box>

              {(!activeHistoryExpense.payments || activeHistoryExpense.payments.length === 0) ? (
                <Paper
                  elevation={0}
                  sx={{
                    p: 4,
                    textAlign: "center",
                    borderRadius: radius.sm,
                    border: "1px dashed",
                    borderColor: "divider",
                  }}
                >
                  <Typography variant="body2" color="text.secondary">
                    {isHindi ? "अभी तक कोई किश्त भुगतान दर्ज नहीं किया गया है।" : "No installment disbursements logged yet."}
                  </Typography>
                </Paper>
              ) : (
                <Stack spacing={1.5}>
                  {(activeHistoryExpense.payments || [])
                    .slice()
                    .sort((a, b) => {
                      const dateA = new Date(a.payment_date || a.created_at || 0).getTime();
                      const dateB = new Date(b.payment_date || b.created_at || 0).getTime();
                      if (dateA !== dateB) return dateA - dateB;
                      return (a.id || 0) - (b.id || 0);
                    })
                    .map((p, index, allSorted) => {
                      const totalCost = Number(activeHistoryExpense.total_amount || activeHistoryExpense.amount || 0);
                      const totalPaidSoFar = Number(activeHistoryExpense.paid_amount || 0);
                      const isFullyPaid = totalPaidSoFar >= totalCost && totalCost > 0;

                      const images = p.receipt_image_urls || p.receipt_images || [];
                      const isAdvance = p.is_advance === true || (p.is_advance !== false && index === 0);
                      const isFinalSettlement = !isAdvance && index === allSorted.length - 1 && isFullyPaid;

                      return (
                        <Paper
                          key={p.id}
                          elevation={0}
                          sx={{
                            p: 2,
                            borderRadius: radius.sm,
                            border: "1px solid",
                            borderColor: "divider",
                            backgroundColor: "background.paper",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            flexWrap: "wrap",
                            gap: 1.5,
                          }}
                        >
                          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                            <Box
                              sx={{
                                width: 36,
                                height: 36,
                                borderRadius: "50%",
                                backgroundColor: isAdvance
                                  ? colors.brand.subtleBg
                                  : isFinalSettlement
                                  ? "rgba(16,185,129,0.12)"
                                  : "rgba(99,102,241,0.1)",
                                color: isAdvance
                                  ? "primary.main"
                                  : isFinalSettlement
                                  ? "success.main"
                                  : "info.main",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontWeight: 900,
                                fontSize: "0.85rem",
                              }}
                            >
                              #{index + 1}
                            </Box>

                            <Box>
                              <Stack direction="row" spacing={1} alignItems="center">
                                <Typography variant="subtitle2" fontWeight={800} color="text.primary">
                                  ₹{Number(p.amount).toLocaleString("en-IN")}
                                </Typography>
                                <Chip
                                  size="small"
                                  label={p.payment_method ? p.payment_method.toUpperCase() : "CASH"}
                                  sx={{ height: 20, fontSize: "0.68rem", fontWeight: 700 }}
                                />
                                {isAdvance ? (
                                  <Chip
                                    size="small"
                                    label={isHindi ? "अग्रिम" : "Advance"}
                                    color="warning"
                                    variant="outlined"
                                    sx={{ height: 20, fontSize: "0.68rem", fontWeight: 700 }}
                                  />
                                ) : isFinalSettlement ? (
                                  <Chip
                                    size="small"
                                    label={isHindi ? "अंतिम भुगतान" : "Final Settlement"}
                                    color="success"
                                    variant="outlined"
                                    sx={{ height: 20, fontSize: "0.68rem", fontWeight: 700 }}
                                  />
                                ) : (
                                  <Chip
                                    size="small"
                                    label={`${isHindi ? "किश्त" : "Installment"} #${index + 1}`}
                                    color="info"
                                    variant="outlined"
                                    sx={{ height: 20, fontSize: "0.68rem", fontWeight: 700 }}
                                  />
                                )}
                              </Stack>

                              <Typography variant="caption" color="text.secondary" display="block">
                                {p.payment_date ? p.payment_date.slice(0, 10) : "—"}
                                {p.reference_number ? ` • Ref: ${p.reference_number}` : ""}
                                {p.notes ? ` • ${p.notes}` : ""}
                              </Typography>
                            </Box>
                          </Box>

                          {/* Attachments & Delete */}
                          <Stack direction="row" spacing={1} alignItems="center">
                            {images.length > 0 && (
                              <Stack direction="row" spacing={0.5}>
                                {images.map((url, imgIdx) => (
                                  <Box
                                    key={imgIdx}
                                    component="a"
                                    href={typeof url === "string" ? url : ""}
                                    target="_blank"
                                    rel="noreferrer"
                                    sx={{
                                      width: 28,
                                      height: 28,
                                      borderRadius: "4px",
                                      overflow: "hidden",
                                      border: "1px solid",
                                      borderColor: "divider",
                                      display: "inline-flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      "&:hover": { borderColor: "primary.main" },
                                    }}
                                  >
                                    {typeof url === "string" && url.toLowerCase().endsWith(".pdf") ? (
                                      <InsertDriveFileIcon sx={{ fontSize: 16, color: "error.main" }} />
                                    ) : (
                                      <Box component="img" src={url} alt="Bill" sx={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                    )}
                                  </Box>
                                ))}
                              </Stack>
                            )}

                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => handleDeletePayment(p.id)}
                              title={isHindi ? "इस किश्त को हटाएं" : "Delete this installment entry"}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Stack>
                        </Paper>
                      );
                    })}
                </Stack>
              )}
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <AppButton variant="outlined" color="inherit" onClick={() => setActiveHistoryExpense(null)}>
            {isHindi ? "बंद करें" : "Close"}
          </AppButton>
        </DialogActions>
      </Dialog>

      {/* ── CONFIRM DELETE DIALOG ── */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        loading={deleteLoading}
        title={isHindi ? "खर्च व सभी संबंधित भुगतान हटाएं" : "Delete Expense & All Associated Disbursements"}
        message={
          isHindi
            ? `क्या आप वाकई ₹${Number(
                deleteTarget?.total_amount || deleteTarget?.amount || 0
              ).toLocaleString("en-IN")} का यह खर्च हटाना चाहते हैं? दर्ज किए गए सभी किश्त भुगतान भी हटा दिए जाएंगे।`
            : `Are you sure you want to delete this expense for ₹${Number(
                deleteTarget?.total_amount || deleteTarget?.amount || 0
              ).toLocaleString("en-IN")}? All logged installment payments will also be removed.`
        }
      />
    </Box>
  );
}
