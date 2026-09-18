import { useState, useEffect, useContext } from "react";
import {
  Grid,
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
  Stack,
  CircularProgress,
  IconButton,
  Tooltip,
} from "@mui/material";
import PaidIcon from "@mui/icons-material/Paid";
import HomeIcon from "@mui/icons-material/Home";
import EventIcon from "@mui/icons-material/Event";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import HistoryIcon from "@mui/icons-material/History";
import VolunteerActivismIcon from "@mui/icons-material/VolunteerActivism";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { useNavigate } from "react-router-dom";

import { AuthContext } from "../../context/AuthContext";
import { getDashboardApi } from "../../services/dashboardService";
import { getDonationsApi } from "../../services/donationService";
import WelcomeBanner from "../../components/dashboard/WelcomeBanner";
import KpiCard from "../../components/dashboard/KpiCard";
import DonationChart from "../../components/dashboard/DonationChart";
import PaymentChart from "../../components/dashboard/PaymentChart";
import AppCard from "../../components/common/AppCard";
import AppButton from "../../components/common/AppButton";
import StatusBadge from "../../components/common/StatusBadge";
import { colors, radius, shadows } from "../../design-system";
import { useLanguage } from "../../context/LanguageContext";

export default function Dashboard() {
  const { user, can } = useContext(AuthContext);
  const { t, isHindi } = useLanguage();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState({
    totalDonations: 0,
    totalExpenses: 0,
    netBalance: 0,
    totalHouseholds: 0,
    totalEvents: 0,
    activeEvents: 0,
    totalTransactions: 0,
  });

  const [recentDonations, setRecentDonations] = useState([]);
  const [monthlyGrowth, setMonthlyGrowth] = useState([]);
  const [paymentBreakdown, setPaymentBreakdown] = useState([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [dashRes, donationsRes] = await Promise.allSettled([
        getDashboardApi(),
        getDonationsApi({ per_page: 20 }),
      ]);

      let totalDonationVal = 0;
      let totalExpenseVal = 0;
      let balanceVal = 0;
      let totalHouseholdsVal = 0;
      let totalEventsVal = 0;
      let activeEventsVal = 0;
      let totalTxVal = 0;

      if (dashRes.status === "fulfilled" && dashRes.value?.data) {
        const d = dashRes.value.data?.data || dashRes.value.data;
        totalDonationVal = Number(d.financial?.total_donation || 0);
        totalExpenseVal = Number(d.financial?.total_expense || 0);
        balanceVal = Number(d.financial?.balance || totalDonationVal - totalExpenseVal);
        totalHouseholdsVal = Number(d.households?.total_registered || d.donations?.households_donated || 0);
        totalEventsVal = Number(d.events?.total_events || 0);
        activeEventsVal = Number(d.events?.active_events || 0);
        totalTxVal = Number(d.donations?.total_transactions || 0);
      }

      let donationList = [];
      if (donationsRes.status === "fulfilled" && donationsRes.value) {
        const raw = donationsRes.value?.data?.data || donationsRes.value?.data || donationsRes.value || [];
        donationList = Array.isArray(raw) ? raw : [];
      }

      if (totalDonationVal === 0 && donationList.length > 0) {
        totalDonationVal = donationList.reduce((sum, item) => sum + Number(item.amount || 0), 0);
        balanceVal = totalDonationVal - totalExpenseVal;
      }
      if (totalTxVal === 0 && donationList.length > 0) {
        totalTxVal = donationList.length;
      }

      setMetrics({
        totalDonations: totalDonationVal,
        totalExpenses: totalExpenseVal,
        netBalance: balanceVal,
        totalHouseholds: totalHouseholdsVal,
        totalEvents: totalEventsVal,
        activeEvents: activeEventsVal,
        totalTransactions: totalTxVal,
      });

      setRecentDonations(donationList.slice(0, 6));

      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const currentMonthIndex = new Date().getMonth();
      const last8Months = [];
      for (let i = 7; i >= 0; i--) {
        const mIdx = (currentMonthIndex - i + 12) % 12;
        last8Months.push({ month: months[mIdx], monthNum: mIdx + 1, amount: 0, donations: 0 });
      }

      donationList.forEach((don) => {
        if (don.donated_at) {
          const dDate = new Date(don.donated_at);
          const dMonth = dDate.getMonth() + 1;
          const found = last8Months.find((m) => m.monthNum === dMonth);
          if (found) {
            found.amount += Number(don.amount || 0);
            found.donations += 1;
          }
        }
      });
      setMonthlyGrowth(last8Months);

      const paymentCounts = { upi: { count: 0, amount: 0 }, cash: { count: 0, amount: 0 }, bank: { count: 0, amount: 0 } };
      donationList.forEach((don) => {
        const method = (don.payment_method || "").toLowerCase();
        const amt = Number(don.amount || 0);
        if (method.includes("upi") || method.includes("qr") || method.includes("online")) {
          paymentCounts.upi.count += 1;
          paymentCounts.upi.amount += amt;
        } else if (method.includes("cash")) {
          paymentCounts.cash.count += 1;
          paymentCounts.cash.amount += amt;
        } else {
          paymentCounts.bank.count += 1;
          paymentCounts.bank.amount += amt;
        }
      });

      const totalDonationCount = donationList.length || 1;
      const upiPct = Math.round((paymentCounts.upi.count / totalDonationCount) * 100);
      const cashPct = Math.round((paymentCounts.cash.count / totalDonationCount) * 100);
      const bankPct = donationList.length ? Math.max(0, 100 - upiPct - cashPct) : 0;

      setPaymentBreakdown([
        { name: "UPI / Online", value: upiPct, amount: paymentCounts.upi.amount, color: "#6366F1" },
        { name: "Cash", value: cashPct, amount: paymentCounts.cash.amount, color: "#22C55E" },
        { name: "Bank Transfer", value: bankPct, amount: paymentCounts.bank.amount, color: "#F59E0B" },
      ]);
    } catch (err) {
      console.error("Dashboard data load error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: 1320,
        mx: "auto",
      }}
    >
      {/* 1. WELCOME HERO BANNER */}
      <WelcomeBanner user={user} />

      {/* 2. KPI METRICS CARDS (CSS Grid for perfect symmetry & 0 margin-shift) */}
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
          title={t("dashboard.total_collections", "Total Collections")}
          value={`₹${metrics.totalDonations.toLocaleString("en-IN")}`}
          trend={`${metrics.totalTransactions} ${isHindi ? "कुल" : "Total"}`}
          trendPositive={true}
          trendLabel={isHindi ? "लेनदेन / रसीदें" : "transactions"}
          icon={<PaidIcon />}
          gradient="linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)"
          onClick={() => navigate("/donations")}
        />

        <KpiCard
          title={t("dashboard.households_count", "Households")}
          value={metrics.totalHouseholds}
          trend={isHindi ? "सक्रिय" : "Active"}
          trendPositive={true}
          trendLabel={isHindi ? "पंजीकृत परिवार" : "registered"}
          icon={<HomeIcon />}
          gradient="linear-gradient(135deg, #0EA5E9 0%, #3B82F6 100%)"
          onClick={() => navigate("/households")}
        />

        <KpiCard
          title={t("dashboard.events_count", "Community Events")}
          value={metrics.totalEvents}
          trend={`${metrics.activeEvents} ${isHindi ? "सक्रिय" : "Active"}`}
          trendPositive={metrics.activeEvents > 0}
          trendLabel={isHindi ? "अभियान" : "campaigns"}
          icon={<EventIcon />}
          gradient="linear-gradient(135deg, #A855F7 0%, #EC4899 100%)"
          onClick={() => navigate("/events")}
        />

        {can("expenses.view") ? (
          <KpiCard
            title={t("dashboard.net_treasury", "Net Treasury Balance")}
            value={`₹${metrics.netBalance.toLocaleString("en-IN")}`}
            trend={metrics.netBalance >= 0 ? (isHindi ? "बचत" : "Surplus") : (isHindi ? "घाटा" : "Deficit")}
            trendPositive={metrics.netBalance >= 0}
            trendLabel={isHindi ? "आरक्षित रोकड़" : "reserve funds"}
            icon={<AccountBalanceWalletIcon />}
            gradient="linear-gradient(135deg, #22C55E 0%, #16A34A 100%)"
            onClick={() => navigate("/expenses")}
          />
        ) : (
          <KpiCard
            title={isHindi ? "दैनिक संग्रह व रोकड़ सुपुर्दगी" : "Daily Collection & Handover"}
            value={isHindi ? "सुपुर्दगी / हैंडओवर" : "Handover / Settle"}
            trend={isHindi ? "दैनिक रोकड़" : "Daily Cash"}
            trendPositive={true}
            trendLabel={isHindi ? "रोकड़ सुपुर्दगी" : "settlements"}
            icon={<AccountBalanceWalletIcon />}
            gradient="linear-gradient(135deg, #22C55E 0%, #16A34A 100%)"
            onClick={() => navigate("/daily-collection")}
          />
        )}
      </Box>

      {/* 3. CHARTS ROW (CSS Grid for symmetrical 2-column desktop & 1-column mobile) */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            lg: "1.8fr 1fr",
          },
          gap: { xs: 2, sm: 2.5 },
          mb: 3,
          width: "100%",
        }}
      >
        <DonationChart data={monthlyGrowth} />
        <PaymentChart data={paymentBreakdown} />
      </Box>

      {/* 4. RECENT ACTIVITY TABLE */}
      <AppCard
        title={t("dashboard.recent_contributions", "Recent Community Contributions")}
        subtitle={t("dashboard.recent_subtitle", "Latest verified donations received across community events")}
        icon={<HistoryIcon />}
        headerBorder
        action={
          <AppButton
            variant="ghost"
            size="small"
            endIcon={<ArrowForwardIcon fontSize="small" />}
            onClick={() => navigate("/donations")}
          >
            {t("dashboard.view_all", "View All")}
          </AppButton>
        }
      >
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
            <CircularProgress size={32} color="primary" />
          </Box>
        ) : recentDonations.length === 0 ? (
          <Box sx={{ textAlign: "center", py: 6 }}>
            <VolunteerActivismIcon sx={{ fontSize: 44, color: "text.disabled", mb: 1 }} />
            <Typography variant="body1" fontWeight={700}>
              {t("dashboard.no_donations", "No donations recorded yet")}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2.5 }}>
              {isHindi ? "पहली चंदा रसीद दर्ज करके शुरुआत करें।" : "Get started by recording your community's first contribution."}
            </Typography>
            <AppButton
              variant="gradient"
              size="medium"
              onClick={() => navigate("/donations/create")}
            >
              {t("dashboard.record_first", "+ Record First Donation")}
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
                    {t("donations.donor_household", "DONOR / HOUSEHOLD")}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700, color: "text.secondary", fontSize: "0.72rem", textTransform: "uppercase", py: 1.4, px: 2 }}>
                    {t("donations.receipt_no", "RECEIPT NO")}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700, color: "text.secondary", fontSize: "0.72rem", textTransform: "uppercase", py: 1.4, px: 2 }}>
                    {t("donations.event_cause", "EVENT / CAUSE")}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700, color: "text.secondary", fontSize: "0.72rem", textTransform: "uppercase", py: 1.4, px: 2 }}>
                    {t("payment.method", "PAYMENT MODE")}
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: "text.secondary", fontSize: "0.72rem", textTransform: "uppercase", py: 1.4, px: 2 }}>
                    {t("common.amount", "AMOUNT")}
                  </TableCell>
                  <TableCell align="right" sx={{ width: 60, py: 1.4, pr: 2 }}>
                    {t("common.actions", "ACTION")}
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {recentDonations.map((row) => {
                  const donorName = row.household?.head_name || row.household?.name || `Household #${row.household_id || row.id}`;
                  const receiptNo = row.receipt_number || `REC-${row.id}`;
                  const eventName = row.event?.name || "General Contribution";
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
                            <Typography variant="caption" color="text.secondary">
                              {dateStr}
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>

                      <TableCell sx={{ py: 1.4, px: 2 }}>
                        <Typography variant="body2" fontWeight={700} color="primary.main">
                          {receiptNo}
                        </Typography>
                      </TableCell>

                      <TableCell sx={{ py: 1.4, px: 2 }}>
                        <StatusBadge
                          status="brand"
                          label={eventName}
                          showDot={false}
                          variant="subtle"
                        />
                      </TableCell>

                      <TableCell sx={{ py: 1.4, px: 2 }}>
                        <StatusBadge status={row.payment_method || "upi"} />
                      </TableCell>

                      <TableCell align="right" sx={{ py: 1.4, px: 2 }}>
                        <Typography variant="body2" fontWeight={800} color="text.primary">
                          ₹{Number(row.amount || 0).toLocaleString("en-IN")}
                        </Typography>
                      </TableCell>

                      <TableCell align="right" sx={{ py: 1.4, pr: 2 }}>
                        <Tooltip title={isHindi ? "रसीद देखें" : "View Receipt"}>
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
      </AppCard>
    </Box>
  );
}