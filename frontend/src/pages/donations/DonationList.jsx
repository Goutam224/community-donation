import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Stack,
  Avatar,
  Chip,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  MenuItem,
  Alert,
  Divider,
  CircularProgress,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import VolunteerActivismIcon from "@mui/icons-material/VolunteerActivism";
import PaymentsIcon from "@mui/icons-material/Payments";
import HistoryIcon from "@mui/icons-material/History";
import CloseIcon from "@mui/icons-material/Close";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PendingActionsIcon from "@mui/icons-material/PendingActions";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import NotesIcon from "@mui/icons-material/Notes";
import DeleteIcon from "@mui/icons-material/Delete";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import toast from "react-hot-toast";

import PageHeader from "../../components/common/PageHeader";
import SearchToolbar from "../../components/common/SearchToolbar";
import AppTable from "../../components/common/AppTable";
import AppButton from "../../components/common/AppButton";
import AppInput from "../../components/common/AppInput";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import {
  getDonationsApi,
  getDonationApi,
  deleteDonationApi,
  addDonationPaymentApi,
  deleteDonationPaymentApi,
} from "../../services/donationService";
import useDebounce from "../../hooks/useDebounce";
import { colors, radius, shadows } from "../../design-system";
import { useLanguage } from "../../context/LanguageContext";
import { AuthContext } from "../../context/AuthContext";
import { useContext } from "react";

const nowLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

export default function DonationList() {
  const navigate = useNavigate();
  const { t, isHindi } = useLanguage();
  const { can } = useContext(AuthContext);
  const [donations, setDonations] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | paid | partially_paid | unpaid
  const [loading, setLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Server-side pagination states
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [totalRows, setTotalRows] = useState(0);
  const [summaryMetrics, setSummaryMetrics] = useState(null);

  const debouncedSearch = useDebounce(search, 350);

  // Installment collection modal state
  const [collectTarget, setCollectTarget] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentDate, setPaymentDate] = useState(() => nowLocal());
  const [paymentNotes, setPaymentNotes] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [collectSubmitting, setCollectSubmitting] = useState(false);

  // Payment history modal state
  const [historyTarget, setHistoryTarget] = useState(null);
  const [deletingPaymentId, setDeletingPaymentId] = useState(null);

  const loadDonations = async () => {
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
      const response = await getDonationsApi(params);
      const paginator = response?.data;
      const list = paginator?.data || response?.data?.data || response?.data || response || [];
      setDonations(Array.isArray(list) ? list : []);
      setTotalRows(paginator?.total ?? (Array.isArray(list) ? list.length : 0));
      if (response?.summary) {
        setSummaryMetrics(response.summary);
      }
    } catch (error) {
      console.warn("Could not load donations:", error);
      toast.error(isHindi ? "दान सूची लोड करने में विफल" : "Failed to load donations list");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    loadDonations();
  }, [page, rowsPerPage, debouncedSearch, statusFilter]);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await deleteDonationApi(deleteTarget.id);
      toast.success("Donation deleted successfully");
      setDeleteTarget(null);
      loadDonations();
    } catch (err) {
      toast.error("Failed to delete donation");
    } finally {
      setDeleteLoading(false);
    }
  };

  // Open Installment Collection Modal
  const handleOpenCollect = (row) => {
    setCollectTarget(row);
    const remaining = Number(row.remaining_amount ?? (Number(row.pledged_amount || row.amount || 0) - Number(row.paid_amount || 0)));
    setPaymentAmount(remaining > 0 ? String(remaining) : "");
    setPaymentMethod("cash");
    setPaymentDate(nowLocal());
    setPaymentNotes("");
    setReferenceNumber("");
  };

  // Submit Installment Collection
  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    if (!collectTarget) return;

    const amt = Number(paymentAmount);
    const remaining = Number(collectTarget.remaining_amount ?? (Number(collectTarget.pledged_amount || collectTarget.amount || 0) - Number(collectTarget.paid_amount || 0)));

    if (isNaN(amt) || amt <= 0) {
      toast.error("Enter a valid installment amount");
      return;
    }

    if (amt > remaining) {
      toast.error(`Amount cannot exceed remaining balance of ₹${remaining.toLocaleString("en-IN")}`);
      return;
    }

    setCollectSubmitting(true);
    try {
      await addDonationPaymentApi(collectTarget.id, {
        amount: amt,
        payment_method: paymentMethod,
        payment_date: paymentDate ? paymentDate.replace("T", " ") + ":00" : undefined,
        reference_number: referenceNumber.trim() || undefined,
        notes: paymentNotes.trim() || undefined,
      });

      toast.success("🎉 Installment payment recorded successfully!");
      setCollectTarget(null);
      loadDonations();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to record payment");
    } finally {
      setCollectSubmitting(false);
    }
  };

  // Delete an installment payment
  const handleDeletePayment = async (donationId, paymentId) => {
    if (!window.confirm("Are you sure you want to remove this installment payment?")) return;
    setDeletingPaymentId(paymentId);
    try {
      await deleteDonationPaymentApi(donationId, paymentId);
      toast.success("Payment installment deleted");
      loadDonations();
      // Update local historyTarget view
      try {
        const refreshedTarget = await getDonationApi(donationId);
        const rowData = refreshedTarget?.data || refreshedTarget;
        if (rowData) setHistoryTarget(rowData);
      } catch (e) {
        // fallback
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete payment");
    } finally {
      setDeletingPaymentId(null);
    }
  };

  // Summary Metrics Computation (uses database-level totals from backend if available)
  const summary = useMemo(() => {
    if (summaryMetrics) {
      return summaryMetrics;
    }
    let pledged = 0;
    let paid = 0;
    let due = 0;
    let totalCount = totalRows || donations.length;
    let fullyPaidCount = 0;
    let partialCount = 0;
    let unpaidCount = 0;

    donations.forEach((d) => {
      const p = Number(d.pledged_amount ?? d.amount ?? 0);
      const pd = Number(d.paid_amount ?? 0);
      const r = Number(d.remaining_amount ?? Math.max(0, p - pd));

      pledged += p;
      paid += pd;
      due += r;

      if (pd >= p && p > 0) fullyPaidCount++;
      else if (pd > 0 && pd < p) partialCount++;
      else unpaidCount++;
    });

    return { pledged, paid, due, totalCount, fullyPaidCount, partialCount, unpaidCount };
  }, [summaryMetrics, donations, totalRows]);

  // Server-side filtered and paginated donations
  const filtered = donations;

  const columns = [
    {
      field: "receipt_number",
      headerName: t("donations.receipt_no", "Receipt No"),
      width: 140,
      renderCell: (params) => (
        <Box>
          <Typography variant="body2" fontWeight={800} color="primary.main">
            {params.value || `REC-${params.row?.id}`}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {params.row?.donated_at
              ? new Date(params.row.donated_at).toLocaleDateString("en-IN", {
                  month: "short",
                  day: "numeric",
                })
              : "—"}
          </Typography>
        </Box>
      ),
    },
    {
      field: "household",
      headerName: t("donations.donor_household", "Donor / Household"),
      flex: 1.2,
      minWidth: 190,
      renderCell: (params) => {
        const name =
          params.row?.household?.name ||
          params.row?.household?.head_name ||
          `Household #${params.row?.household_id || "-"}`;
        const mobile = params.row?.household?.mobile;
        return (
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Avatar
              sx={{
                width: 34,
                height: 34,
                fontSize: "0.85rem",
                fontWeight: 700,
                background: colors.brand.gradient,
                color: "#FFFFFF",
              }}
            >
              {name.charAt(0)}
            </Avatar>
            <Box minWidth={0}>
              <Typography variant="body2" fontWeight={700} noWrap>
                {name}
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block" noWrap>
                {mobile || params.row?.household?.address || "—"}
              </Typography>
            </Box>
          </Stack>
        );
      },
    },
    {
      field: "event",
      headerName: t("donations.event_cause", "Event / Cause"),
      flex: 1,
      minWidth: 150,
      renderCell: (params) => (
        <Typography variant="body2" fontWeight={600} color="text.secondary" noWrap>
          {params.row?.event?.name || (isHindi ? "सामान्य सहयोग" : "General Contribution")}
        </Typography>
      ),
    },
    {
      field: "pledged_amount",
      headerName: t("donations.pledged_amount", "Total Pledged"),
      width: 130,
      align: "right",
      renderCell: (params) => {
        const total = Number(params.row?.pledged_amount ?? params.row?.amount ?? 0);
        return (
          <Typography variant="body2" fontWeight={800} color="text.primary">
            ₹{total.toLocaleString("en-IN")}
          </Typography>
        );
      },
    },
    {
      field: "paid_amount",
      headerName: t("donations.collected_amount", "Collected"),
      width: 150,
      renderCell: (params) => {
        const total = Number(params.row?.pledged_amount ?? params.row?.amount ?? 0);
        const paid = Number(params.row?.paid_amount ?? 0);
        const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 100;
        return (
          <Box sx={{ width: "100%", pr: 1 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" fontWeight={800} color={paid > 0 ? "success.main" : "text.disabled"}>
                ₹{paid.toLocaleString("en-IN")}
              </Typography>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                {pct}%
              </Typography>
            </Stack>
            <LinearProgress
              variant="determinate"
              value={pct}
              color={pct >= 100 ? "success" : pct > 0 ? "warning" : "inherit"}
              sx={{ height: 5, borderRadius: 2.5, mt: 0.5 }}
            />
          </Box>
        );
      },
    },
    {
      field: "remaining_amount",
      headerName: t("donations.remaining_balance", "Balance Due"),
      width: 140,
      align: "right",
      renderCell: (params) => {
        const total = Number(params.row?.pledged_amount ?? params.row?.amount ?? 0);
        const paid = Number(params.row?.paid_amount ?? 0);
        const remaining = Number(params.row?.remaining_amount ?? Math.max(0, total - paid));

        if (remaining <= 0) {
          return (
            <Chip
              size="small"
              label={t("common.settled", "Settled")}
              color="success"
              variant="outlined"
              sx={{ height: 22, fontSize: "0.72rem", fontWeight: 700 }}
            />
          );
        }

        return (
          <Box sx={{ textAlign: "right" }}>
            <Typography variant="body2" fontWeight={800} color="warning.main">
              ₹{remaining.toLocaleString("en-IN")}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t("common.due", "Due")}
            </Typography>
          </Box>
        );
      },
    },
    {
      field: "status_badge",
      headerName: t("common.status", "Status"),
      width: 140,
      align: "center",
      renderCell: (params) => {
        const total = Number(params.row?.pledged_amount ?? params.row?.amount ?? 0);
        const paid = Number(params.row?.paid_amount ?? 0);
        const status = params.row?.payment_status || (paid >= total ? "paid" : paid > 0 ? "partially_paid" : "unpaid");

        if (status === "paid") {
          return (
            <Chip
              size="small"
              label={`🟢 ${t("payment.fully_paid", "Paid")}`}
              color="success"
              sx={{ fontWeight: 700, fontSize: "0.75rem" }}
            />
          );
        }
        if (status === "partially_paid") {
          return (
            <Chip
              size="small"
              label={`🟡 ${t("payment.partially_paid", "Partial")}`}
              color="warning"
              sx={{ fontWeight: 700, fontSize: "0.75rem" }}
            />
          );
        }
        return (
          <Chip
            size="small"
            label={`⚪ ${t("payment.unpaid", "Unpaid Pledge")}`}
            color="default"
            variant="outlined"
            sx={{ fontWeight: 700, fontSize: "0.75rem" }}
          />
        );
      },
    },
    {
      field: "actions_collect",
      headerName: t("payment.installment", "Installments"),
      width: 150,
      align: "center",
      renderCell: (params) => {
        const total = Number(params.row?.pledged_amount ?? params.row?.amount ?? 0);
        const paid = Number(params.row?.paid_amount ?? 0);
        const remaining = Number(params.row?.remaining_amount ?? Math.max(0, total - paid));

        return (
          <Stack direction="row" spacing={1} alignItems="center" justifyContent="center">
            {remaining > 0 ? (
              <AppButton
                variant="outlined"
                size="small"
                startIcon={<CurrencyRupeeIcon sx={{ fontSize: "0.95rem" }} />}
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenCollect(params.row);
                }}
                sx={{ py: 0.3, px: 1, fontSize: "0.75rem" }}
              >
                {t("payment.collect", "+ Collect")}
              </AppButton>
            ) : null}

            <Tooltip title={isHindi ? "किश्त इतिहास देखें" : "View Payment History"}>
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  setHistoryTarget(params.row);
                }}
                sx={{
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: radius.sm,
                  p: 0.5,
                }}
              >
                <HistoryIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            {can("donations.delete") && (
              <Tooltip title={isHindi ? "चंदा रसीद हटाएं" : "Delete Donation"}>
                <IconButton
                  size="small"
                  color="error"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(params.row);
                  }}
                  sx={{
                    border: "1px solid",
                    borderColor: "error.light",
                    borderRadius: radius.sm,
                    p: 0.5,
                  }}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Stack>
        );
      },
    },
  ];

  return (
    <Box sx={{ width: "100%", maxWidth: 1400, mx: "auto" }}>
      <PageHeader
        title={t("donations.title", "Donations & Pledges")}
        subtitle={t("donations.subtitle", "Manage contributions, collect installments, and track outstanding pledge balances")}
        icon={<VolunteerActivismIcon />}
        action={
          can("donations.create") ? (
            <AppButton
              variant="gradient"
              size="medium"
              startIcon={<AddIcon />}
              onClick={() => navigate("/donations/create")}
            >
              {t("donations.add_button", "Add Donation / Pledge")}
            </AppButton>
          ) : null
        }
      />

      {/* ── KPI METRICS CARDS ── */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
          gap: 2,
          mb: 3,
        }}
      >
        {/* Card 1: Total Pledged */}
        <Paper
          elevation={0}
          sx={{
            p: 2.2,
            borderRadius: radius.md,
            border: "1px solid",
            borderColor: "divider",
            boxShadow: shadows.sm,
          }}
        >
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase">
                {t("donations.pledged_amount", "Total Pledged")}
              </Typography>
              <Typography variant="h5" fontWeight={900} color="text.primary" sx={{ my: 0.5 }}>
                ₹{summary.pledged.toLocaleString("en-IN")}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {summary.totalCount} {isHindi ? "कुल रसीदें" : "total receipts"}
              </Typography>
            </Box>
            <Avatar sx={{ bgcolor: "primary.main", width: 42, height: 42 }}>
              <VolunteerActivismIcon />
            </Avatar>
          </Stack>
        </Paper>

        {/* Card 2: Total Collected */}
        <Paper
          elevation={0}
          sx={{
            p: 2.2,
            borderRadius: radius.md,
            border: "1px solid",
            borderColor: "divider",
            boxShadow: shadows.sm,
          }}
        >
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase">
                {t("donations.collected_amount", "Collected (In Hand)")}
              </Typography>
              <Typography variant="h5" fontWeight={900} color="success.main" sx={{ my: 0.5 }}>
                ₹{summary.paid.toLocaleString("en-IN")}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {summary.fullyPaidCount} {isHindi ? "पूर्ण चुकता" : "fully settled"}
              </Typography>
            </Box>
            <Avatar sx={{ bgcolor: "success.main", width: 42, height: 42 }}>
              <AccountBalanceWalletIcon />
            </Avatar>
          </Stack>
        </Paper>

        {/* Card 3: Remaining Due */}
        <Paper
          elevation={0}
          sx={{
            p: 2.2,
            borderRadius: radius.md,
            border: "1px solid",
            borderColor: "divider",
            boxShadow: shadows.sm,
          }}
        >
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase">
                {t("donations.remaining_balance", "Remaining Balance Due")}
              </Typography>
              <Typography variant="h5" fontWeight={900} color="warning.main" sx={{ my: 0.5 }}>
                ₹{summary.due.toLocaleString("en-IN")}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {summary.partialCount + summary.unpaidCount} {isHindi ? "लंबित बाकी" : "pending follow-ups"}
              </Typography>
            </Box>
            <Avatar sx={{ bgcolor: "warning.main", width: 42, height: 42 }}>
              <PendingActionsIcon />
            </Avatar>
          </Stack>
        </Paper>

        {/* Card 4: Settlement Rate */}
        <Paper
          elevation={0}
          sx={{
            p: 2.2,
            borderRadius: radius.md,
            border: "1px solid",
            borderColor: "divider",
            boxShadow: shadows.sm,
          }}
        >
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase">
                {isHindi ? "वसूली दर" : "Collection Rate"}
              </Typography>
              <Typography variant="h5" fontWeight={900} color="info.main" sx={{ my: 0.5 }}>
                {summary.pledged > 0 ? Math.round((summary.paid / summary.pledged) * 100) : 100}%
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {isHindi ? "लक्ष्य प्राप्ति" : "Target achievement"}
              </Typography>
            </Box>
            <Avatar sx={{ bgcolor: "info.main", width: 42, height: 42 }}>
              <CheckCircleIcon />
            </Avatar>
          </Stack>
        </Paper>
      </Box>

      {/* ── FILTER TABS & SEARCH BAR ── */}
      <Box sx={{ mb: 2 }}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", md: "center" }}
          gap={2}
          sx={{ mb: 2 }}
        >
          {/* Status Filter Chips (Horizontally touch-scrollable on mobile) */}
          <Box
            sx={{
              display: "flex",
              gap: 1,
              overflowX: "auto",
              pb: 0.5,
              maxWidth: "100%",
              scrollbarWidth: "none",
              "&::-webkit-scrollbar": { display: "none" },
              WebkitOverflowScrolling: "touch",
              whiteSpace: "nowrap",
            }}
          >
            <Chip
              clickable
              label={`${isHindi ? "सभी" : "All"} (${summary.totalCount})`}
              color={statusFilter === "all" ? "primary" : "default"}
              variant={statusFilter === "all" ? "filled" : "outlined"}
              onClick={() => setStatusFilter("all")}
              sx={{ fontWeight: 700, flexShrink: 0 }}
            />
            <Chip
              clickable
              label={`🟢 ${t("payment.fully_paid", "Fully Paid")} (${summary.fullyPaidCount})`}
              color={statusFilter === "paid" ? "success" : "default"}
              variant={statusFilter === "paid" ? "filled" : "outlined"}
              onClick={() => setStatusFilter("paid")}
              sx={{ fontWeight: 700, flexShrink: 0 }}
            />
            <Chip
              clickable
              label={`🟡 ${t("payment.partially_paid", "Partial / Due")} (${summary.partialCount})`}
              color={statusFilter === "partially_paid" ? "warning" : "default"}
              variant={statusFilter === "partially_paid" ? "filled" : "outlined"}
              onClick={() => setStatusFilter("partially_paid")}
              sx={{ fontWeight: 700, flexShrink: 0 }}
            />
            <Chip
              clickable
              label={`⚪ ${t("payment.unpaid", "Unpaid Pledges")} (${summary.unpaidCount})`}
              color={statusFilter === "unpaid" ? "info" : "default"}
              variant={statusFilter === "unpaid" ? "filled" : "outlined"}
              onClick={() => setStatusFilter("unpaid")}
              sx={{ fontWeight: 700, flexShrink: 0 }}
            />
          </Box>
        </Stack>

        <SearchToolbar
          search={search}
          setSearch={setSearch}
          placeholder={isHindi ? "रसीद नंबर, दानदाता, मोबाइल या आयोजन से खोजें..." : "Search by receipt number, donor name, phone, or event..."}
        />
      </Box>

      {/* ── DESKTOP DATA TABLE (≥ 900px) ── */}
      <Box sx={{ display: { xs: "none", md: "block" } }}>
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
          onView={(row) => navigate(`/donations/${row.id}/receipt`)}
          onEdit={can("donations.edit") ? (row) => navigate(`/donations/${row.id}/edit`) : null}
          onDelete={can("donations.delete") ? (row) => setDeleteTarget(row) : null}
        />
      </Box>

      {/* ── MOBILE TOUCH CARDS VIEW (< 900px) ── */}
      <Box sx={{ display: { xs: "block", md: "none" } }}>
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
            <CircularProgress size={32} />
          </Box>
        ) : filtered.length === 0 ? (
          <Paper elevation={0} sx={{ p: 4, textAlign: "center", border: "1px solid", borderColor: "divider" }}>
            <Typography variant="body2" color="text.secondary">
              {t("common.no_records", "No donation records found.")}
            </Typography>
          </Paper>
        ) : (
          <Stack spacing={1.5} sx={{ mb: 2 }}>
            {filtered.map((row) => {
              const total = Number(row?.pledged_amount ?? row?.amount ?? 0);
              const paid = Number(row?.paid_amount ?? 0);
              const remaining = Number(row?.remaining_amount ?? Math.max(0, total - paid));
              const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 100;
              const status = row?.payment_status || (paid >= total ? "paid" : paid > 0 ? "partially_paid" : "unpaid");
              const isSettled = status === "paid" || remaining <= 0;
              const isPartial = status === "partially_paid" || (paid > 0 && remaining > 0);
              const donorName = row?.household?.name || row?.household?.head_name || row?.donor_name || "General Donor";
              const mobile = row?.household?.mobile || row?.donor_mobile;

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
                  {/* Card Top: Receipt #, Date & Status Badge */}
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                    <Typography variant="caption" fontWeight={800} color="primary.main">
                      {row.receipt_number || `REC-#${row.id}`}
                    </Typography>
                    <Stack direction="row" spacing={0.8} alignItems="center">
                      <Typography variant="caption" color="text.secondary">
                        {row.donated_at
                          ? new Date(row.donated_at).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })
                          : "—"}
                      </Typography>
                      <Chip
                        size="small"
                        label={
                          isSettled
                            ? `🟢 ${t("payment.fully_paid", "Paid")}`
                            : isPartial
                            ? `🟡 ${t("payment.partially_paid", "Partial")}`
                            : `⚪ ${t("payment.unpaid", "Due")}`
                        }
                        sx={{
                          height: 20,
                          fontSize: "0.65rem",
                          fontWeight: 800,
                          bgcolor: isSettled ? "#DCFCE7" : isPartial ? "#FEF3C7" : "#F1F5F9",
                          color: isSettled ? "#15803D" : isPartial ? "#B45309" : "#475569",
                        }}
                      />
                    </Stack>
                  </Stack>

                  {/* Card Middle: Donor Name, Phone, Event */}
                  <Box sx={{ my: 1 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Avatar
                        sx={{
                          width: 28,
                          height: 28,
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          background: colors.brand.gradient,
                          color: "#FFFFFF",
                        }}
                      >
                        {donorName.charAt(0)}
                      </Avatar>
                      <Box minWidth={0}>
                        <Typography variant="subtitle2" fontWeight={800} color="text.primary" noWrap>
                          {donorName}
                        </Typography>
                        {mobile && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            {mobile}
                          </Typography>
                        )}
                      </Box>
                    </Stack>

                    <Typography variant="caption" color="primary.dark" display="block" sx={{ mt: 0.75, fontWeight: 600 }}>
                      {isHindi ? "आयोजन:" : "Event:"} {row.event?.name || (isHindi ? "सामान्य सहयोग" : "General Contribution")}
                    </Typography>
                  </Box>

                  {/* Financial Progress: Paid vs Pledged */}
                  <Box sx={{ my: 1 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                      <Typography variant="caption" color="text.secondary">
                        {isHindi ? "प्राप्त राशि:" : "Collected:"} <strong>₹{paid.toLocaleString("en-IN")}</strong> / ₹{total.toLocaleString("en-IN")}
                      </Typography>
                      <Typography variant="caption" fontWeight={700} color="text.secondary">
                        {pct}%
                      </Typography>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={pct}
                      sx={{
                        height: 5,
                        borderRadius: 3,
                        mt: 0.5,
                        bgcolor: "rgba(0,0,0,0.08)",
                        "& .MuiLinearProgress-bar": {
                          bgcolor: isSettled ? "success.main" : isPartial ? "warning.main" : "text.disabled",
                        },
                      }}
                    />
                  </Box>

                  <Divider sx={{ my: 1 }} />

                  {/* Card Bottom: Balance Due & Actions */}
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        {isHindi ? "बकाया राशि" : "Balance Due"}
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
                      {remaining > 0 && (
                        <AppButton
                          variant="outlined"
                          size="small"
                          startIcon={<CurrencyRupeeIcon sx={{ fontSize: "0.85rem" }} />}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenCollect(row);
                          }}
                          sx={{ py: 0.25, px: 0.8, fontSize: "0.7rem", fontWeight: 800 }}
                        >
                          {t("payment.collect", "+ Collect")}
                        </AppButton>
                      )}

                      <Tooltip title={isHindi ? "किश्त इतिहास" : "Payment History"}>
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            setHistoryTarget(row);
                          }}
                          sx={{ border: "1px solid", borderColor: "divider", borderRadius: radius.sm, p: 0.4 }}
                        >
                          <HistoryIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title={isHindi ? "रसीद देखें" : "View Receipt"}>
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => navigate(`/donations/${row.id}/receipt`)}
                          sx={{ border: "1px solid", borderColor: "divider", borderRadius: radius.sm, p: 0.4 }}
                        >
                          <VisibilityOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      {can("donations.edit") && (
                        <IconButton
                          size="small"
                          onClick={() => navigate(`/donations/${row.id}/edit`)}
                          sx={{ p: 0.4 }}
                        >
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      )}

                      {can("donations.delete") && (
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => setDeleteTarget(row)}
                          sx={{ p: 0.4 }}
                        >
                          <DeleteOutlinedIcon fontSize="small" />
                        </IconButton>
                      )}
                    </Stack>
                  </Stack>
                </Paper>
              );
            })}

            {/* Mobile Pagination Controls */}
            {totalRows > rowsPerPage && (
              <Paper
                elevation={0}
                sx={{
                  p: 1.5,
                  mt: 1.5,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: radius.sm,
                }}
              >
                <AppButton
                  size="small"
                  variant="secondary"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  {isHindi ? "पिछला" : "Previous"}
                </AppButton>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  {page + 1} / {Math.ceil(totalRows / rowsPerPage)} ({totalRows} {isHindi ? "कुल" : "total"})
                </Typography>
                <AppButton
                  size="small"
                  variant="secondary"
                  disabled={(page + 1) * rowsPerPage >= totalRows}
                  onClick={() => setPage((p) => p + 1)}
                >
                  {isHindi ? "अगला" : "Next"}
                </AppButton>
              </Paper>
            )}
          </Stack>
        )}
      </Box>

      {/* ── 1. COLLECT INSTALLMENT MODAL ── */}
      <Dialog
        open={Boolean(collectTarget)}
        onClose={() => setCollectTarget(null)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: radius.lg } }}
      >
        <DialogTitle sx={{ pb: 1, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Box>
            <Typography variant="h6" fontWeight={800}>
              {t("payment.collect_installment", "Collect Installment")}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t("donations.receipt_no", "Receipt")} #{collectTarget?.receipt_number} · {collectTarget?.household?.name || collectTarget?.donor_name}
            </Typography>
          </Box>
          <IconButton onClick={() => setCollectTarget(null)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <Box component="form" onSubmit={handleSubmitPayment}>
          <DialogContent dividers sx={{ pt: 2 }}>
            {/* Balance Overview Box */}
            <Box
              sx={{
                p: 2,
                mb: 2.5,
                borderRadius: 2.5,
                border: "1px solid",
                borderColor: "divider",
                bgcolor: "action.hover",
              }}
            >
              <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.8 }}>
                <Typography variant="caption" color="text.secondary">{t("donations.pledged_amount", "Total Pledged")}:</Typography>
                <Typography variant="body2" fontWeight={800}>
                  ₹{Number(collectTarget?.pledged_amount ?? collectTarget?.amount ?? 0).toLocaleString("en-IN")}
                </Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.8 }}>
                <Typography variant="caption" color="text.secondary">{t("donations.collected_amount", "Paid So Far")}:</Typography>
                <Typography variant="body2" fontWeight={800} color="success.main">
                  ₹{Number(collectTarget?.paid_amount ?? 0).toLocaleString("en-IN")}
                </Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between" sx={{ pt: 0.8, borderTop: "1px dashed", borderColor: "divider" }}>
                <Typography variant="subtitle2" fontWeight={800} color="warning.main">{t("donations.remaining_balance", "Remaining Due")}:</Typography>
                <Typography variant="subtitle2" fontWeight={900} color="warning.main">
                  ₹{Number(collectTarget?.remaining_amount ?? Math.max(0, (Number(collectTarget?.pledged_amount ?? collectTarget?.amount ?? 0) - Number(collectTarget?.paid_amount ?? 0)))).toLocaleString("en-IN")}
                </Typography>
              </Stack>
            </Box>

            <Stack spacing={2}>
              <AppInput
                type="number"
                label={isHindi ? "किश्त राशि (₹)" : "Installment Amount (₹)"}
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                required
                startIcon={<CurrencyRupeeIcon fontSize="small" />}
                helperText={`${isHindi ? "अधिकतम देय" : "Max payable"}: ₹${Number(collectTarget?.remaining_amount ?? (Number(collectTarget?.pledged_amount || collectTarget?.amount || 0) - Number(collectTarget?.paid_amount || 0))).toLocaleString("en-IN")}`}
                inputProps={{
                  min: 1,
                  max: Number(collectTarget?.remaining_amount ?? (Number(collectTarget?.pledged_amount || collectTarget?.amount || 0) - Number(collectTarget?.paid_amount || 0))),
                  step: 1,
                }}
              />

              <AppInput
                select
                label={t("payment.method", "Payment Method")}
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                startIcon={<PaymentsIcon fontSize="small" />}
              >
                <MenuItem value="cash">💵 {t("payment.cash", "Cash")}</MenuItem>
                <MenuItem value="upi">📱 {t("payment.online", "UPI / QR")}</MenuItem>
                <MenuItem value="bank_transfer">🏦 {t("payment.bank", "Bank Transfer")}</MenuItem>
                <MenuItem value="other">📋 {t("payment.other", "Other")}</MenuItem>
              </AppInput>

              {paymentMethod === "upi" && (
                <AppInput
                  label={isHindi ? "यूपीआई संदर्भ / ट्रांजेक्शन आईडी" : "UPI Transaction ID / Ref #"}
                  placeholder="e.g. 329847120938"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                />
              )}

              <AppInput
                type="datetime-local"
                label={isHindi ? "वसूली का समय व तारीख" : "Collection Date & Time"}
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                startIcon={<CalendarTodayIcon fontSize="small" />}
              />

              <AppInput
                label={t("common.notes", "Notes / Remarks")}
                placeholder={isHindi ? "जैसे: घर पर दूसरी किश्त जमा की" : "e.g. 2nd installment collected at home"}
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                startIcon={<NotesIcon fontSize="small" />}
              />
            </Stack>
          </DialogContent>

          <DialogActions sx={{ p: 2 }}>
            <AppButton variant="secondary" onClick={() => setCollectTarget(null)}>
              {t("common.cancel", "Cancel")}
            </AppButton>
            <AppButton
              type="submit"
              variant="gradient"
              loading={collectSubmitting}
              loadingText={isHindi ? "जमा हो रहा है..." : "Recording..."}
              startIcon={<PaymentsIcon />}
            >
              {isHindi ? "किश्त जमा करें" : "Record Payment"}
            </AppButton>
          </DialogActions>
        </Box>
      </Dialog>

      {/* ── 2. PAYMENT BREAKDOWN HISTORY MODAL ── */}
      <Dialog
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: radius.lg } }}
      >
        <DialogTitle sx={{ pb: 1, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Box>
            <Typography variant="h6" fontWeight={800}>
              {isHindi ? "किश्त भुगतान इतिहास" : "Payment Installment Breakdown"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t("donations.receipt_no", "Receipt")} #{historyTarget?.receipt_number} · {historyTarget?.household?.name || historyTarget?.donor_name}
            </Typography>
          </Box>
          <IconButton onClick={() => setHistoryTarget(null)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ p: 2.5 }}>
          {/* Summary Box */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 2,
              p: 2,
              mb: 2.5,
              borderRadius: 2.5,
              border: "1px solid",
              borderColor: "divider",
              bgcolor: "action.hover",
              textAlign: "center",
            }}
          >
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase">
                {t("donations.pledged_amount", "Total Pledged")}
              </Typography>
              <Typography variant="h6" fontWeight={900} sx={{ mt: 0.5 }}>
                ₹{Number(historyTarget?.pledged_amount ?? historyTarget?.amount ?? 0).toLocaleString("en-IN")}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase">
                {t("donations.collected_amount", "Paid So Far")}
              </Typography>
              <Typography variant="h6" fontWeight={900} color="success.main" sx={{ mt: 0.5 }}>
                ₹{Number(historyTarget?.paid_amount ?? 0).toLocaleString("en-IN")}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase">
                {t("donations.remaining_balance", "Remaining Due")}
              </Typography>
              <Typography
                variant="h6"
                fontWeight={900}
                color={
                  Math.max(
                    0,
                    Number(historyTarget?.pledged_amount ?? historyTarget?.amount ?? 0) -
                      Number(historyTarget?.paid_amount ?? 0)
                  ) > 0
                    ? "warning.main"
                    : "text.secondary"
                }
                sx={{ mt: 0.5 }}
              >
                ₹{Math.max(
                  0,
                  Number(historyTarget?.pledged_amount ?? historyTarget?.amount ?? 0) -
                    Number(historyTarget?.paid_amount ?? 0)
                ).toLocaleString("en-IN")}
              </Typography>
            </Box>
          </Box>

          {/* Timeline Table */}
          {!historyTarget?.payments || historyTarget.payments.length === 0 ? (
            <Alert severity="info" sx={{ borderRadius: 2 }}>
              {isHindi ? "इस संकल्प के लिए अभी कोई किश्त दर्ज नहीं की गई है।" : "No payments have been recorded yet for this pledge. Click \"+ Collect\" to log the first payment."}
            </Alert>
          ) : (
            <TableContainer component={Paper} elevation={0} sx={{ border: "1px solid", borderColor: "divider" }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 800 }}>{isHindi ? "# किश्त" : "# Tranche"}</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>{t("common.date", "Date")}</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>{t("payment.method", "Mode")}</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>{isHindi ? "संग्राहक" : "Collector"}</TableCell>
                    <TableCell sx={{ fontWeight: 800 }} align="right">{t("donations.amount", "Amount")}</TableCell>
                    <TableCell sx={{ fontWeight: 800 }} align="center">{t("common.actions", "Action")}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {[...(historyTarget.payments || [])]
                    .sort((a, b) => (b.is_initial ? 1 : 0) - (a.is_initial ? 1 : 0) || (a.id - b.id))
                    .map((pay, idx, arr) => (
                      <TableRow key={pay.id} hover>
                        <TableCell sx={{ fontWeight: 700 }}>
                          <Chip
                            size="small"
                            label={
                              pay.is_initial
                                ? (isHindi ? "शुरुआती भुगतान" : "Initial Payment")
                                : idx === arr.length - 1 && Number(historyTarget.paid_amount) >= Number(historyTarget.pledged_amount)
                                ? `${isHindi ? "अंतिम भुगतान" : "Final Settlement"} (#${idx + 1})`
                                : `${isHindi ? "किश्त" : "Installment"} #${idx + 1}`
                            }
                            color={pay.is_initial ? "primary" : idx === arr.length - 1 && Number(historyTarget.paid_amount) >= Number(historyTarget.pledged_amount) ? "success" : "default"}
                            sx={{ height: 20, fontSize: "0.68rem", fontWeight: 700 }}
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption" fontWeight={600} display="block">
                            {pay.payment_date ? new Date(pay.payment_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={pay.payment_method?.toUpperCase()}
                            color={pay.payment_method === "cash" ? "success" : "info"}
                            sx={{ height: 18, fontSize: "0.65rem", fontWeight: 700 }}
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption" color="text.secondary">
                            {pay.collector?.name || (isHindi ? "व्यवस्थापक" : "Direct / Admin")}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="body2" fontWeight={800} color="success.main">
                            ₹{Number(pay.amount).toLocaleString("en-IN")}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          {can("donations.delete") ? (
                            <IconButton
                              size="small"
                              color="error"
                              disabled={deletingPaymentId === pay.id}
                              onClick={() => handleDeletePayment(historyTarget.id, pay.id)}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          ) : (
                            <Typography variant="caption" color="text.disabled">—</Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <AppButton variant="secondary" onClick={() => setHistoryTarget(null)}>
            {isHindi ? "बंद करें" : "Close"}
          </AppButton>
        </DialogActions>
      </Dialog>

      {/* ── 3. DELETE CONFIRMATION MODAL ── */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        loading={deleteLoading}
        title={isHindi ? "दान रसीद हटाएं" : "Delete Donation Record"}
        message={isHindi ? `क्या आप वाकई रसीद "${deleteTarget?.receipt_number || deleteTarget?.id}" को हटाना चाहते हैं? यह क्रिया स्थायी है।` : `Are you sure you want to delete receipt "${deleteTarget?.receipt_number || deleteTarget?.id}"? This change is permanent.`}
      />
    </Box>
  );
}