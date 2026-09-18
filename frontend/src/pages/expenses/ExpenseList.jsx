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
import DescriptionIcon from "@mui/icons-material/Description";
import toast from "react-hot-toast";

import PageHeader from "../../components/common/PageHeader";
import SearchToolbar from "../../components/common/SearchToolbar";
import AppTable from "../../components/common/AppTable";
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
} from "../../services/expenseService";
import useDebounce from "../../hooks/useDebounce";

export default function ExpenseList() {
  const navigate = useNavigate();
  const { t, isHindi } = useLanguage();
  const { can } = useContext(AuthContext);
  const fileInputRef = useRef(null);

  const [expenses, setExpenses] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(false);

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

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    loadExpenses();
  }, [page, rowsPerPage, debouncedSearch, statusFilter]);

  const loadExpenses = async () => {
    setLoading(true);
    try {
      const params = {
        page: page + 1,
        per_page: rowsPerPage,
      };
      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }
      if (statusFilter !== "all") {
        params.payment_status = statusFilter;
      }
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
      <PageHeader
        title={t("expenses.title", "Community Expenses & Vendor Bookings")}
        subtitle={isHindi ? "विक्रेता अनुबंध, अग्रिम भुगतान, किश्त वितरण व बकाया राशि प्रबंधित करें" : "Manage vendor contracts, advance payments, multi-installment disbursements, and pending dues"}
        icon={<PaymentsIcon />}
        action={
          can("expenses.create") ? (
            <AppButton
              variant="gradient"
              startIcon={<AddIcon />}
              onClick={() => navigate("/expenses/create")}
            >
              {t("expenses.add_button", "Record Expense / Booking")}
            </AppButton>
          ) : null
        }
      />

      {/* ── TOP KPI SUMMARY CARDS ── */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
          gap: 2.5,
          mb: 3.5,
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
              {expenses.length} {isHindi ? "कुल खर्च प्रविष्टियां" : "expense entries"}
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
              {totalAgreed > 0 ? `${Math.round((totalPaid / totalAgreed) * 100)}% ${isHindi ? "बजट का भुगतान" : "of total budget"}` : "100%"}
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
            <Typography variant="caption" fontWeight={700} color={totalRemaining > 0 ? "warning.dark" : "text.secondary"} textTransform="uppercase">
              {isHindi ? "शेष बकाया राशि" : "Pending Balance / Due"}
            </Typography>
            <Typography variant="h4" fontWeight={900} sx={{ color: totalRemaining > 0 ? "warning.dark" : "text.primary", my: 0.5 }}>
              ₹{totalRemaining.toLocaleString("en-IN")}
            </Typography>
            <Typography variant="caption" color={totalRemaining > 0 ? "warning.dark" : "text.secondary"}>
              {totalRemaining > 0 ? (isHindi ? "भविष्य की किश्तें बाकी हैं" : "Pending future installments") : (isHindi ? "सभी खर्च पूर्ण चुकता" : "All expenses settled")}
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

      {/* ── FILTER CHIPS & SEARCH ── */}
      <Stack direction="row" spacing={1} sx={{ mb: 2.5, flexWrap: "wrap", gap: 1 }}>
        <Chip
          label={`${isHindi ? "सभी" : "All"} (${expenses.length})`}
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
