import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  LinearProgress,
  Stack,
  Tabs,
  Tab,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
  IconButton,
  Tooltip,
} from "@mui/material";
import EventIcon from "@mui/icons-material/Event";
import PaidIcon from "@mui/icons-material/Paid";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import EditIcon from "@mui/icons-material/Edit";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import PaymentsIcon from "@mui/icons-material/Payments";
import ReceiptIcon from "@mui/icons-material/ReceiptLong";
import VolunteerActivismIcon from "@mui/icons-material/VolunteerActivism";
import DescriptionIcon from "@mui/icons-material/Description";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import AddIcon from "@mui/icons-material/Add";
import toast from "react-hot-toast";

import { getEventApi } from "../../services/eventService";
import { getDonationsApi } from "../../services/donationService";
import { getExpensesApi } from "../../services/expenseService";
import { useLanguage } from "../../context/LanguageContext";
import PageHeader from "../../components/common/PageHeader";
import AppCard from "../../components/common/AppCard";
import AppButton from "../../components/common/AppButton";
import StatusBadge from "../../components/common/StatusBadge";
import KpiCard from "../../components/dashboard/KpiCard";
import { colors, radius, shadows } from "../../design-system";

export default function EventView() {
  const { t, isHindi } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [donations, setDonations] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tabValue, setTabValue] = useState(0);

  useEffect(() => {
    loadEventData();
  }, [id]);

  const loadEventData = async () => {
    setLoading(true);
    try {
      const [eventRes, donationsRes, expensesRes] = await Promise.allSettled([
        getEventApi(id),
        getDonationsApi(),
        getExpensesApi(),
      ]);

      if (eventRes.status === "fulfilled" && eventRes.value) {
        const ev = eventRes.value?.data?.data || eventRes.value?.data || eventRes.value;
        setEvent(ev);
      }

      const eventIdNum = Number(id);

      // Parse Donations
      if (donationsRes.status === "fulfilled" && donationsRes.value) {
        const rawD = donationsRes.value?.data?.data || donationsRes.value?.data || donationsRes.value || [];
        const allDonations = Array.isArray(rawD) ? rawD : (Array.isArray(rawD?.data) ? rawD.data : []);
        const filteredD = allDonations.filter(
          (d) => Number(d.event_id) === eventIdNum || Number(d.event?.id) === eventIdNum
        );
        setDonations(filteredD);
      }

      // Parse Expenses
      if (expensesRes.status === "fulfilled" && expensesRes.value) {
        const rawE = expensesRes.value?.data?.data || expensesRes.value?.data || expensesRes.value || [];
        const allExpenses = Array.isArray(rawE) ? rawE : (Array.isArray(rawE?.data) ? rawE.data : []);
        const filteredE = allExpenses.filter(
          (e) => Number(e.event_id) === eventIdNum || Number(e.event?.id) === eventIdNum
        );
        setExpenses(filteredE);
      }
    } catch (error) {
      console.error("Failed to load event details:", error);
      toast.error("Failed to load event data");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: 400,
          gap: 2,
        }}
      >
        <CircularProgress color="primary" />
        <Typography variant="body2" color="text.secondary">
          Loading event overview and contributions...
        </Typography>
      </Box>
    );
  }

  if (!event) {
    return (
      <Box sx={{ textAlign: "center", py: 8 }}>
        <Typography variant="h6" fontWeight={700} color="text.secondary">
          Event Not Found
        </Typography>
        <AppButton
          variant="gradient"
          size="medium"
          sx={{ mt: 2 }}
          onClick={() => navigate("/events")}
        >
          Back to Events
        </AppButton>
      </Box>
    );
  }

  // Calculate Real Dynamic Financials
  const target = Number(event.target_amount || 0);
  const collected = donations.reduce((sum, d) => sum + Number(d.amount || 0), 0);
  const totalExpensesCommitted = expenses.reduce((sum, e) => sum + Number(e.total_amount || e.amount || 0), 0);
  const totalExpensesPaid = expenses.reduce((sum, e) => sum + Number(e.paid_amount || e.amount || 0), 0);
  const netBalance = collected - totalExpensesPaid;

  const progressPct = target > 0 ? (collected / target) * 100 : 0;
  const progressCapped = Math.min(100, progressPct);
  const remaining = Math.max(0, target - collected);
  const isSurplus = collected >= target && target > 0;

  // Dates
  const startDateStr = event.start_date
    ? new Date(event.start_date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Not specified";

  const endDateStr = event.end_date
    ? new Date(event.end_date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Ongoing";

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: 1320,
        mx: "auto",
        pb: { xs: 4, sm: 6 },
      }}
    >
      {/* 1. PAGE HEADER WITH ACTION CONTROLS */}
      <PageHeader
        title={event.name}
        subtitle={isHindi ? `आयोजन • समिति द्वारा संचालित` : `${event.type ? event.type.toUpperCase() : "COMMUNITY"} CAMPAIGN • ORGANIZED BY COMMUNITY WELFARE`}
        backUrl="/events"
        action={
          <Stack direction="row" spacing={1.5} flexWrap="wrap">
            <AppButton
              variant="outlined"
              size="small"
              startIcon={<EditIcon />}
              onClick={() => navigate(`/events/${id}/edit`)}
            >
              {t("common.edit", "Edit Event")}
            </AppButton>
            <AppButton
              variant="gradient"
              size="small"
              startIcon={<AddIcon />}
              onClick={() => navigate("/donations/create")}
            >
              {t("donations.add_button", "Add Donation")}
            </AppButton>
          </Stack>
        }
      />

      {/* 2. DYNAMIC KPI METRICS CARDS */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            lg: "repeat(4, 1fr)",
          },
          gap: { xs: 2, sm: 2.5 },
          mb: 3,
          width: "100%",
        }}
      >
        <KpiCard
          title={t("events.target_amount", "Target Goal")}
          value={`₹${target.toLocaleString("en-IN")}`}
          trend={target > 0 ? (isHindi ? "लक्ष्य निर्धारित" : "Goal Set") : (isHindi ? "ओपन लक्ष्य" : "Open Goal")}
          trendPositive={true}
          trendLabel={isHindi ? "लक्ष्य" : "milestone"}
          icon={<TrendingUpIcon />}
          gradient="linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)"
        />

        <KpiCard
          title={t("donations.collected_amount", "Total Collected")}
          value={`₹${collected.toLocaleString("en-IN")}`}
          trend={`${donations.length} ${t("donations.title", "Contributions")}`}
          trendPositive={true}
          trendLabel={isHindi ? "सत्यापित" : "verified"}
          icon={<PaidIcon />}
          gradient="linear-gradient(135deg, #0EA5E9 0%, #3B82F6 100%)"
        />

        <KpiCard
          title={t("events.total_expenses", "Total Expenditures")}
          value={`₹${totalExpensesPaid.toLocaleString("en-IN")}`}
          trend={`${expenses.length} ${t("expenses.title", "Records")}`}
          trendPositive={false}
          trendLabel={isHindi ? "भुगतान" : "disbursed"}
          icon={<PaymentsIcon />}
          gradient="linear-gradient(135deg, #EC4899 0%, #F43F5E 100%)"
        />

        <KpiCard
          title={t("dashboard.net_treasury", "Net Treasury Balance")}
          value={`₹${netBalance.toLocaleString("en-IN")}`}
          trend={netBalance >= 0 ? (isHindi ? "शुद्ध बचत" : "Surplus") : (isHindi ? "घाटा" : "Deficit")}
          trendPositive={netBalance >= 0}
          trendLabel={isHindi ? "उपलब्ध" : "available"}
          icon={<AccountBalanceWalletIcon />}
          gradient="linear-gradient(135deg, #22C55E 0%, #16A34A 100%)"
        />
      </Box>

      {/* 3. CAMPAIGN PROGRESS WIDGET & TIMELINE */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "2fr 1fr" },
          gap: { xs: 2, sm: 2.5 },
          mb: 3,
          width: "100%",
        }}
      >
        {/* Collection Progress Card */}
        <AppCard
          title={isHindi ? "चंदा वसूली प्रगति" : "Fundraising Progress"}
          subtitle={isHindi ? `₹${target.toLocaleString("en-IN")} लक्ष्य के सापेक्ष वास्तविक प्रगति` : `Track real-time community contributions against the ₹${target.toLocaleString("en-IN")} target`}
          icon={<VolunteerActivismIcon />}
          headerBorder
        >
          <Box sx={{ py: 1 }}>
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                mb: 1.5,
              }}
            >
              <Box>
                <Typography variant="h4" fontWeight={800} color="primary.main" sx={{ letterSpacing: "-0.02em" }}>
                  {progressPct.toFixed(1)}%
                </Typography>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                  {isHindi ? "लक्ष्य का पूर्ण प्रतिशत" : "OF TARGET RAISED"}
                </Typography>
              </Box>

              <Box sx={{ textAlign: "right" }}>
                <Typography variant="body2" fontWeight={800} color="text.primary">
                  ₹{collected.toLocaleString("en-IN")} / ₹{target.toLocaleString("en-IN")}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {isSurplus
                    ? (isHindi ? "🎉 लक्ष्य पूर्ण (अधिशेष)" : "🎉 Target Exceeded!")
                    : (isHindi ? `₹${remaining.toLocaleString("en-IN")} बाकी लक्ष्य` : `₹${remaining.toLocaleString("en-IN")} remaining`)}
                </Typography>
              </Box>
            </Box>

            <LinearProgress
              variant="determinate"
              value={progressCapped}
              sx={{
                height: 10,
                borderRadius: "8px",
                backgroundColor: (theme) =>
                  theme.palette.mode === "dark"
                    ? "rgba(255, 255, 255, 0.08)"
                    : "rgba(0, 0, 0, 0.06)",
                "& .MuiLinearProgress-bar": {
                  borderRadius: "8px",
                  background: isSurplus
                    ? "linear-gradient(90deg, #22C55E 0%, #16A34A 100%)"
                    : colors.brand.gradient,
                },
              }}
            />

            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mt: 2,
                pt: 2,
                borderTop: "1px dashed",
                borderColor: "divider",
                flexWrap: "wrap",
                gap: 1.5,
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Box
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    backgroundColor: colors.brand[500],
                  }}
                />
                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                  {donations.length} {t("donations.title", "Community Contributions")}
                </Typography>
              </Box>

              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Box
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    backgroundColor: colors.danger.main,
                  }}
                />
                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                  {expenses.length} {t("expenses.title", "Expenditures Logged")}
                </Typography>
              </Box>
            </Box>
          </Box>
        </AppCard>

        {/* Campaign Timeline & Status */}
        <AppCard
          title={isHindi ? "आयोजन स्थिति व समय-सारणी" : "Campaign Schedule"}
          subtitle={isHindi ? "स्थिति व महत्वपूर्ण तिथियां" : "Event status & milestone dates"}
          icon={<CalendarTodayIcon />}
          headerBorder
        >
          <Stack spacing={2} sx={{ py: 0.5 }}>
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                p: 1.5,
                borderRadius: radius.sm,
                backgroundColor: (theme) =>
                  theme.palette.mode === "dark"
                    ? "rgba(255, 255, 255, 0.02)"
                    : "rgba(248, 250, 252, 0.8)",
                border: "1px solid",
                borderColor: "divider",
              }}
            >
              <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase">
                {t("common.status", "Current Status")}
              </Typography>
              {(() => {
                let effStatus = event.status || "active";
                if (effStatus !== "cancelled") {
                  const today = new Date().toISOString().slice(0, 10);
                  const start = event.start_date ? String(event.start_date).slice(0, 10) : null;
                  const end = event.end_date ? String(event.end_date).slice(0, 10) : null;
                  if (end && today > end) effStatus = "completed";
                  else if (start && today >= start) effStatus = "active";
                  else if (start && today < start) effStatus = "draft";
                }
                return <StatusBadge status={effStatus} />;
              })()}
            </Box>

            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                p: 1.5,
                borderRadius: radius.sm,
                backgroundColor: (theme) =>
                  theme.palette.mode === "dark"
                    ? "rgba(255, 255, 255, 0.02)"
                    : "rgba(248, 250, 252, 0.8)",
                border: "1px solid",
                borderColor: "divider",
              }}
            >
              <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase">
                {t("events.start_date", "Start Date")}
              </Typography>
              <Typography variant="body2" fontWeight={700}>
                {startDateStr}
              </Typography>
            </Box>

            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                p: 1.5,
                borderRadius: radius.sm,
                backgroundColor: (theme) =>
                  theme.palette.mode === "dark"
                    ? "rgba(255, 255, 255, 0.02)"
                    : "rgba(248, 250, 252, 0.8)",
                border: "1px solid",
                borderColor: "divider",
              }}
            >
              <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase">
                {t("events.end_date", "End Date")}
              </Typography>
              <Typography variant="body2" fontWeight={700}>
                {endDateStr}
              </Typography>
            </Box>
          </Stack>
        </AppCard>
      </Box>

      {/* 4. EVENT DESCRIPTION (If present) */}
      {event.description && (
        <AppCard
          title={isHindi ? "आयोजन विवरण व दिशानिर्देश" : "About this Cause / Guidelines"}
          subtitle={isHindi ? "उद्देश्य व नियम" : "Event overview, objectives, and disbursement rules"}
          icon={<DescriptionIcon />}
          headerBorder
          sx={{ mb: 3 }}
        >
          <Typography variant="body2" color="text.primary" sx={{ lineHeight: 1.7 }}>
            {event.description}
          </Typography>
        </AppCard>
      )}

      {/* 5. TABBED EVENT ACTIVITY (DONATIONS & EXPENSES) */}
      <AppCard headerBorder>
        <Box sx={{ borderBottom: "1px solid", borderColor: "divider", mb: 2.5 }}>
          <Tabs
            value={tabValue}
            onChange={(e, val) => setTabValue(val)}
            textColor="primary"
            indicatorColor="primary"
            sx={{
              "& .MuiTab-root": {
                textTransform: "none",
                fontWeight: 700,
                fontSize: "0.9rem",
                minHeight: 48,
              },
            }}
          >
            <Tab
              label={`${t("donations.title", "Donations Received")} (${donations.length})`}
              icon={<PaidIcon fontSize="small" />}
              iconPosition="start"
            />
            <Tab
              label={`${t("expenses.title", "Expenses Logged")} (${expenses.length})`}
              icon={<PaymentsIcon fontSize="small" />}
              iconPosition="start"
            />
          </Tabs>
        </Box>

        {/* ── TAB 1: DONATIONS LIST ── */}
        {tabValue === 0 && (
          <Box>
            {donations.length === 0 ? (
              <Box sx={{ textAlign: "center", py: 6 }}>
                <VolunteerActivismIcon sx={{ fontSize: 44, color: "text.disabled", mb: 1 }} />
                <Typography variant="body1" fontWeight={700}>
                  {t("dashboard.no_donations", "No contributions recorded for this event yet")}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2.5 }}>
                  {isHindi ? "इस आयोजन में पहली दान रसीद दर्ज करें।" : "Be the first to record a donation towards this community cause."}
                </Typography>
                <AppButton
                  variant="gradient"
                  size="medium"
                  startIcon={<AddIcon />}
                  onClick={() => navigate("/donations/create")}
                >
                  {t("dashboard.record_first", "Record First Donation")}
                </AppButton>
              </Box>
            ) : (
              <TableContainer sx={{ overflowX: "auto" }}>
                <Table sx={{ minWidth: 640 }}>
                  <TableHead>
                    <TableRow
                      sx={{
                        backgroundColor: (theme) =>
                          theme.palette.mode === "dark"
                            ? "rgba(255, 255, 255, 0.02)"
                            : "rgba(248, 250, 252, 0.8)",
                      }}
                    >
                      <TableCell sx={{ fontWeight: 700, color: "text.secondary", fontSize: "0.72rem", textTransform: "uppercase", py: 1.4, px: 2 }}>
                        DONOR / HOUSEHOLD
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700, color: "text.secondary", fontSize: "0.72rem", textTransform: "uppercase", py: 1.4, px: 2 }}>
                        RECEIPT NO
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700, color: "text.secondary", fontSize: "0.72rem", textTransform: "uppercase", py: 1.4, px: 2 }}>
                        PAYMENT METHOD
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700, color: "text.secondary", fontSize: "0.72rem", textTransform: "uppercase", py: 1.4, px: 2 }}>
                        DATE
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: "text.secondary", fontSize: "0.72rem", textTransform: "uppercase", py: 1.4, px: 2 }}>
                        AMOUNT
                      </TableCell>
                      <TableCell align="right" sx={{ width: 60, py: 1.4, pr: 2 }}>
                        ACTION
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {donations.map((row) => {
                      const donorName =
                        row.household?.head_name || row.household?.name || `Household #${row.household_id || row.id}`;
                      const receiptNo = row.receipt_number || `REC-${row.id}`;
                      const dateStr = row.donated_at
                        ? new Date(row.donated_at).toLocaleDateString("en-IN", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : "Recent";

                      return (
                        <TableRow
                          key={row.id}
                          hover
                          sx={{
                            transition: "background-color 0.15s ease",
                            "&:last-child td, &:last-child th": { border: 0 },
                          }}
                        >
                          <TableCell sx={{ py: 1.4, px: 2 }}>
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
                                {donorName.charAt(0)}
                              </Avatar>
                              <Box>
                                <Typography variant="body2" fontWeight={700} sx={{ lineHeight: 1.3 }}>
                                  {donorName}
                                </Typography>
                                {row.household?.house_number && (
                                  <Typography variant="caption" color="text.secondary">
                                    House: {row.household.house_number}
                                  </Typography>
                                )}
                              </Box>
                            </Stack>
                          </TableCell>

                          <TableCell sx={{ py: 1.4, px: 2 }}>
                            <Typography variant="body2" fontWeight={700} color="primary.main">
                              {receiptNo}
                            </Typography>
                          </TableCell>

                          <TableCell sx={{ py: 1.4, px: 2 }}>
                            <StatusBadge status={row.payment_method || "upi"} />
                          </TableCell>

                          <TableCell sx={{ py: 1.4, px: 2 }}>
                            <Typography variant="body2" color="text.secondary">
                              {dateStr}
                            </Typography>
                          </TableCell>

                          <TableCell align="right" sx={{ py: 1.4, px: 2 }}>
                            <Typography variant="body2" fontWeight={800} color="text.primary">
                              ₹{Number(row.amount || 0).toLocaleString("en-IN")}
                            </Typography>
                          </TableCell>

                          <TableCell align="right" sx={{ py: 1.4, pr: 2 }}>
                            <Tooltip title="View Receipt">
                              <IconButton
                                size="small"
                                color="primary"
                                onClick={() => navigate(`/donations/${row.id}/receipt`)}
                                sx={{
                                  p: 0.7,
                                  borderRadius: radius.sm,
                                  "&:hover": { background: colors.brand.subtleBg },
                                }}
                              >
                                <VisibilityOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Box>
        )}

        {/* ── TAB 2: EXPENSES LIST ── */}
        {tabValue === 1 && (
          <Box>
            {expenses.length === 0 ? (
              <Box sx={{ textAlign: "center", py: 6 }}>
                <PaymentsIcon sx={{ fontSize: 44, color: "text.disabled", mb: 1 }} />
                <Typography variant="body1" fontWeight={700}>
                  No expenditures recorded for this event
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2.5 }}>
                  Log event vendor payments, logistics, and material costs.
                </Typography>
                <AppButton
                  variant="gradient"
                  size="medium"
                  startIcon={<AddIcon />}
                  onClick={() => navigate("/expenses/create")}
                >
                  Record First Expense
                </AppButton>
              </Box>
            ) : (
              <TableContainer sx={{ overflowX: "auto" }}>
                <Table sx={{ minWidth: 640 }}>
                  <TableHead>
                    <TableRow
                      sx={{
                        backgroundColor: (theme) =>
                          theme.palette.mode === "dark"
                            ? "rgba(255, 255, 255, 0.02)"
                            : "rgba(248, 250, 252, 0.8)",
                      }}
                    >
                      <TableCell sx={{ fontWeight: 700, color: "text.secondary", fontSize: "0.72rem", textTransform: "uppercase", py: 1.4, px: 2 }}>
                        VENDOR & PURPOSE
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700, color: "text.secondary", fontSize: "0.72rem", textTransform: "uppercase", py: 1.4, px: 2 }}>
                        TOTAL COST
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700, color: "text.secondary", fontSize: "0.72rem", textTransform: "uppercase", py: 1.4, px: 2 }}>
                        PAID SO FAR
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700, color: "text.secondary", fontSize: "0.72rem", textTransform: "uppercase", py: 1.4, px: 2 }}>
                        REMAINING DUE
                      </TableCell>
                      <TableCell align="right" sx={{ width: 60, py: 1.4, pr: 2 }}>
                        ACTION
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {expenses.map((row) => {
                      const categoryName = (row.category || "General Expense").toUpperCase();
                      const desc = row.description || row.notes || "Event operational expense";
                      const total = Number(row.total_amount || row.amount || 0);
                      const paid = Number(row.paid_amount || row.amount || 0);
                      const remainingDue = Math.max(0, total - paid);

                      return (
                        <TableRow
                          key={row.id}
                          hover
                          sx={{
                            transition: "background-color 0.15s ease",
                            "&:last-child td, &:last-child th": { border: 0 },
                          }}
                        >
                          <TableCell sx={{ py: 1.4, px: 2 }}>
                            <Box>
                              <Stack direction="row" spacing={0.8} alignItems="center">
                                {row.vendor_name && (
                                  <Chip
                                    size="small"
                                    label={row.vendor_name}
                                    color="primary"
                                    variant="outlined"
                                    sx={{ fontWeight: 800, fontSize: "0.7rem", height: 20 }}
                                  />
                                )}
                                <StatusBadge
                                  status="brand"
                                  label={categoryName}
                                  showDot={false}
                                  variant="subtle"
                                />
                              </Stack>
                              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, fontSize: "0.82rem" }}>
                                {desc}
                              </Typography>
                            </Box>
                          </TableCell>

                          <TableCell sx={{ py: 1.4, px: 2 }}>
                            <Typography variant="body2" fontWeight={800} color="text.primary">
                              ₹{total.toLocaleString("en-IN")}
                            </Typography>
                          </TableCell>

                          <TableCell sx={{ py: 1.4, px: 2 }}>
                            <Typography variant="body2" fontWeight={800} color="success.main">
                              ₹{paid.toLocaleString("en-IN")}
                            </Typography>
                          </TableCell>

                          <TableCell sx={{ py: 1.4, px: 2 }}>
                            {remainingDue === 0 ? (
                              <Chip size="small" label="Settled (₹0)" color="success" sx={{ fontWeight: 700, fontSize: "0.68rem", height: 20 }} />
                            ) : (
                              <Typography variant="body2" fontWeight={800} sx={{ color: "warning.dark" }}>
                                ₹{remainingDue.toLocaleString("en-IN")}
                              </Typography>
                            )}
                          </TableCell>

                          <TableCell align="right" sx={{ py: 1.4, pr: 2 }}>
                            <Tooltip title="View / Edit Expense">
                              <IconButton
                                size="small"
                                color="primary"
                                onClick={() => navigate(`/expenses`)}
                                sx={{
                                  p: 0.7,
                                  borderRadius: radius.sm,
                                  "&:hover": { background: colors.brand.subtleBg },
                                }}
                              >
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Box>
        )}
      </AppCard>
    </Box>
  );
}