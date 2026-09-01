import { useEffect, useState, useRef } from "react";
import {
  Box,
  Typography,
  Stack,
  Avatar,
  Chip,
  Paper,
  Divider,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  LinearProgress,
} from "@mui/material";
import AssessmentIcon from "@mui/icons-material/Assessment";
import PrintIcon from "@mui/icons-material/Print";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import PaymentsIcon from "@mui/icons-material/Payments";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import EventIcon from "@mui/icons-material/Event";
import VolunteerActivismIcon from "@mui/icons-material/VolunteerActivism";
import toast from "react-hot-toast";

import PageHeader from "../../components/common/PageHeader";
import AppButton from "../../components/common/AppButton";
import AppInput from "../../components/common/AppInput";
import { getEventsApi } from "../../services/eventService";
import { getEventFinancialReportApi } from "../../services/reportService";
import { radius, shadows } from "../../design-system";
import { useLanguage } from "../../context/LanguageContext";

export default function EventFinancialReport() {
  const { language, t, isHindi } = useLanguage();
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);

  const printRef = useRef();

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    loadReport();
  }, [selectedEventId, dateFrom, dateTo]);

  const loadEvents = async () => {
    try {
      const response = await getEventsApi();
      const list = response?.data?.data || response?.data || response || [];
      const evts = Array.isArray(list) ? list : [];
      setEvents(evts);
      if (evts.length > 0 && !selectedEventId) {
        setSelectedEventId(String(evts[0].id));
      }
    } catch (err) {
      console.warn("Could not load events list:", err);
    }
  };

  const loadReport = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedEventId && selectedEventId !== "all") {
        params.event_id = selectedEventId;
      }
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;

      const res = await getEventFinancialReportApi(params);
      const data = res?.data?.data || res?.data || res || null;
      setReport(data);
    } catch (err) {
      console.error("Failed to load event financials:", err);
      toast.error("Failed to load financial report");
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShareWhatsApp = () => {
    if (!report) return;

    const orgName = report.organization?.name || "Samiti";
    const evtName = report.event?.name || "All Events Consolidated";
    const income = report.income || {};
    const expenses = report.expenses || {};
    const bs = report.balance_sheet || {};

    const isProfit = (bs.net_in_hand_balance || 0) >= 0;
    const balanceEmoji = isProfit ? "🟢" : "🔴";

    const text = encodeURIComponent(
      isHindi
        ? `📊 *${orgName} - वित्तीय ब्योरा*\n` +
          `🎪 *आयोजन:* ${evtName}\n` +
          `📅 *तारीख:* ${report.audit_metadata?.generated_at ? new Date(report.audit_metadata.generated_at).toLocaleDateString("en-IN") : "हालिया"}\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `💰 *कुल प्राप्त आय (चंदा)*\n` +
          `• कुल संकल्प: ₹${Number(income.total_pledged || 0).toLocaleString("en-IN")}\n` +
          `• कुल प्राप्त (हाथ में): ₹${Number(income.total_collected || 0).toLocaleString("en-IN")}\n` +
          `  ↳ नकद: ₹${Number(income.cash_collected || 0).toLocaleString("en-IN")} | ऑनलाइन: ₹${Number(income.online_collected || 0).toLocaleString("en-IN")}\n` +
          `• शेष बाकी चंदा: ₹${Number(income.donor_dues_pending || 0).toLocaleString("en-IN")}\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `💳 *कुल खर्चे (व्यय)*\n` +
          `• कुल तय बिल: ₹${Number(expenses.total_contracted || 0).toLocaleString("en-IN")}\n` +
          `• भुगतान किया: ₹${Number(expenses.total_paid || 0).toLocaleString("en-IN")}\n` +
          `  ↳ नकद: ₹${Number(expenses.cash_paid || 0).toLocaleString("en-IN")} | ऑनलाइन: ₹${Number(expenses.online_paid || 0).toLocaleString("en-IN")}\n` +
          `• विक्रेताओं की बाकी देनदारी: ₹${Number(expenses.vendor_liabilities_pending || 0).toLocaleString("en-IN")}\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `${balanceEmoji} *शुद्ध वित्तीय स्थिति*\n` +
          `• नकद रोकड़: ₹${Number(bs.cash_in_hand || 0).toLocaleString("en-IN")}\n` +
          `• बैंक / यूपीआई: ₹${Number(bs.online_in_bank || 0).toLocaleString("en-IN")}\n` +
          `• *कुल शुद्ध शेष (हाथ में):* ₹${Number(bs.net_in_hand_balance || 0).toLocaleString("en-IN")} (${isProfit ? "बचत" : "कमी / घाटा"})\n` +
          `• *अनुमानित कुल शुद्ध शेष:* ₹${Number(bs.projected_net_surplus || 0).toLocaleString("en-IN")}\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `✨ सत्यापित आधिकारिक वित्तीय ब्योरा।`
        : `📊 *${orgName} - Financial Audit Statement*\n` +
          `🎪 *Event:* ${evtName}\n` +
          `📅 *Date:* ${report.audit_metadata?.generated_at ? new Date(report.audit_metadata.generated_at).toLocaleDateString("en-IN") : "Recent"}\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `💰 *TOTAL COLLECTIONS (INCOME)*\n` +
          `• Total Pledged: ₹${Number(income.total_pledged || 0).toLocaleString("en-IN")}\n` +
          `• Collected In Hand: ₹${Number(income.total_collected || 0).toLocaleString("en-IN")}\n` +
          `  ↳ Cash: ₹${Number(income.cash_collected || 0).toLocaleString("en-IN")} | Online: ₹${Number(income.online_collected || 0).toLocaleString("en-IN")}\n` +
          `• Pending Donor Dues: ₹${Number(income.donor_dues_pending || 0).toLocaleString("en-IN")}\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `💳 *TOTAL EXPENSES (OUTFLOW)*\n` +
          `• Total Incurred: ₹${Number(expenses.total_contracted || 0).toLocaleString("en-IN")}\n` +
          `• Paid Out: ₹${Number(expenses.total_paid || 0).toLocaleString("en-IN")}\n` +
          `  ↳ Cash: ₹${Number(expenses.cash_paid || 0).toLocaleString("en-IN")} | Online: ₹${Number(expenses.online_paid || 0).toLocaleString("en-IN")}\n` +
          `• Pending Vendor Liabilities: ₹${Number(expenses.vendor_liabilities_pending || 0).toLocaleString("en-IN")}\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `${balanceEmoji} *NET FINANCIAL POSITION*\n` +
          `• Cash in Hand: ₹${Number(bs.cash_in_hand || 0).toLocaleString("en-IN")}\n` +
          `• Bank / UPI Balance: ₹${Number(bs.online_in_bank || 0).toLocaleString("en-IN")}\n` +
          `• *Total In-Hand Balance:* ₹${Number(bs.net_in_hand_balance || 0).toLocaleString("en-IN")} (${isProfit ? "Surplus" : "Deficit"})\n` +
          `• *Projected Overall Net:* ₹${Number(bs.projected_net_surplus || 0).toLocaleString("en-IN")}\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `✨ Verified Official Financial Statement.`
    );

    window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank");
  };

  const handleCopySummary = () => {
    if (!report) return;
    const orgName = report.organization?.name || "Samiti";
    const evtName = report.event?.name || "All Events";
    const income = report.income || {};
    const expenses = report.expenses || {};
    const bs = report.balance_sheet || {};

    const summaryText =
      `=== ${orgName} Financial Statement ===\n` +
      `Event: ${evtName}\n` +
      `Total Income Collected: ₹${Number(income.total_collected || 0).toLocaleString("en-IN")}\n` +
      `Total Expenses Paid: ₹${Number(expenses.total_paid || 0).toLocaleString("en-IN")}\n` +
      `Net Cash In Hand: ₹${Number(bs.net_in_hand_balance || 0).toLocaleString("en-IN")}\n` +
      `Pending Vendor Liabilities: ₹${Number(expenses.vendor_liabilities_pending || 0).toLocaleString("en-IN")}\n` +
      `Pending Donor Pledges: ₹${Number(income.donor_dues_pending || 0).toLocaleString("en-IN")}\n` +
      `Generated: ${report.audit_metadata?.generated_at || "Now"}`;

    navigator.clipboard.writeText(summaryText);
    toast.success("Financial statement copied to clipboard!");
  };

  const income = report?.income || {};
  const expenses = report?.expenses || {};
  const bs = report?.balance_sheet || {};
  const event = report?.event;
  const categories = expenses?.categories || [];
  const items = expenses?.items || [];

  const isNetSurplus = (bs?.net_in_hand_balance ?? 0) >= 0;

  return (
    <Box sx={{ width: "100%", maxWidth: 1400, mx: "auto" }}>
      {/* ── SCREEN PAGE HEADER (Hidden on Print) ── */}
      <Box sx={{ "@media print": { display: "none" } }}>
        <PageHeader
          title={t("financial_reports.title", "Event Financial Statement")}
          subtitle={t("financial_reports.subtitle", "Comprehensive income, itemized expenses, vendor liabilities, and audit balance sheet")}
          icon={<AssessmentIcon />}
          action={
            <Stack direction="row" spacing={1.5}>
              <AppButton
                variant="outlined"
                startIcon={<ContentCopyIcon />}
                onClick={handleCopySummary}
                disabled={!report || loading}
              >
                {t("common.copy", "Copy")}
              </AppButton>
              <AppButton
                variant="outlined"
                color="success"
                startIcon={<WhatsAppIcon />}
                onClick={handleShareWhatsApp}
                disabled={!report || loading}
              >
                {t("common.whatsapp", "WhatsApp")}
              </AppButton>
              <AppButton
                variant="gradient"
                startIcon={<PrintIcon />}
                onClick={handlePrint}
                disabled={!report || loading}
              >
                {isHindi ? "स्टेटमेंट प्रिंट करें" : "Print Statement"}
              </AppButton>
            </Stack>
          }
        />

        {/* ── FILTER CONTROLS ── */}
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            mb: 3,
            borderRadius: radius.md,
            border: "1px solid",
            borderColor: "divider",
            boxShadow: shadows.sm,
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            alignItems={{ xs: "stretch", sm: "center" }}
          >
            <Box sx={{ minWidth: { xs: "100%", sm: 260 }, flex: 1 }}>
              <AppInput
                select
                label={t("financial_reports.select_event", "Select Event")}
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                startIcon={<EventIcon fontSize="small" />}
              >
                <MenuItem value="all">{isHindi ? "🎪 सभी आयोजन (संयुक्त ब्योरा)" : "🎪 All Events (Consolidated)"}</MenuItem>
                {events.map((evt) => (
                  <MenuItem key={evt.id} value={String(evt.id)}>
                    {evt.name}
                  </MenuItem>
                ))}
              </AppInput>
            </Box>

            <Box sx={{ width: { xs: "100%", sm: 180 } }}>
              <AppInput
                type="date"
                label={t("common.from_date", "From Date")}
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Box>

            <Box sx={{ width: { xs: "100%", sm: 180 } }}>
              <AppInput
                type="date"
                label={t("common.to_date", "To Date")}
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Box>

            {(dateFrom || dateTo || (selectedEventId && selectedEventId !== "all")) && (
              <AppButton
                variant="secondary"
                size="medium"
                onClick={() => {
                  setDateFrom("");
                  setDateTo("");
                  if (events.length > 0) setSelectedEventId(String(events[0].id));
                }}
                sx={{ height: 42 }}
              >
                {t("common.reset", "Reset")}
              </AppButton>
            )}
          </Stack>
        </Paper>
      </Box>

      {/* ── LOADING STATE ── */}
      {loading && (
        <Box sx={{ textAlign: "center", py: 8 }}>
          <CircularProgress color="primary" />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Compiling audit statement & financial aggregates...
          </Typography>
        </Box>
      )}

      {/* ── AUDIT REPORT DOCUMENT (Screen + Print Friendly) ── */}
      {!loading && report && (
        <Box ref={printRef} sx={{ "@media print": { m: 0, p: 0 } }}>
          {/* Print Letterhead Header */}
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2.5, md: 3.5 },
              mb: 3,
              borderRadius: radius.md,
              border: "1px solid",
              borderColor: "divider",
              boxShadow: shadows.sm,
              "@media print": {
                border: "2px solid #333",
                boxShadow: "none",
                p: 2,
                mb: 2,
              },
            }}
          >
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", sm: "center" }}
              spacing={2}
              sx={{ pb: 2, borderBottom: "1.5px dashed", borderColor: "divider" }}
            >
              <Box>
                <Typography
                  variant="h5"
                  fontWeight={900}
                  color="primary.main"
                  sx={{ "@media print": { color: "#111", fontSize: "1.4rem" } }}
                >
                  {report.organization?.name || "Community Organization"}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.2 }}>
                  {report.organization?.address ? `${report.organization.address} · ` : ""}
                  {report.organization?.mobile ? `Mob: +91 ${report.organization.mobile}` : ""}
                </Typography>
              </Box>

              <Box sx={{ textAlign: { sm: "right" } }}>
                <Chip
                  label="Official Financial Audit Statement"
                  color="primary"
                  size="small"
                  sx={{ fontWeight: 800, textTransform: "uppercase", fontSize: "0.75rem" }}
                />
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                  Statement As Of: {report.audit_metadata?.generated_at || new Date().toLocaleString("en-IN")}
                </Typography>
              </Box>
            </Stack>

            {/* Event Meta Banner */}
            <Box
              sx={{
                mt: 2,
                p: 1.5,
                borderRadius: radius.sm,
                bgcolor: "action.hover",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 1.5,
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center">
                <EventIcon color="primary" fontSize="small" />
                <Typography variant="subtitle1" fontWeight={800}>
                  {event?.name || "All Events Consolidated Report"}
                </Typography>
                {event?.type && (
                  <Chip
                    size="small"
                    label={event.type.toUpperCase()}
                    variant="outlined"
                    sx={{ height: 20, fontSize: "0.68rem", fontWeight: 700 }}
                  />
                )}
              </Stack>

              {event?.target_amount ? (
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Target Budget: ₹{Number(event.target_amount).toLocaleString("en-IN")}
                </Typography>
              ) : null}
            </Box>
          </Paper>

          {/* ── 4 MASTER FINANCIAL SUMMARY CARDS ── */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
              gap: 2,
              mb: 3,
            }}
          >
            {/* Card 1: Total Collections (Inflow) */}
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: radius.md,
                border: "1px solid",
                borderColor: "divider",
                boxShadow: shadows.sm,
                bgcolor: "background.paper",
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase">
                    {t("financial_reports.total_income", "Total Income Collected")}
                  </Typography>
                  <Typography variant="h5" fontWeight={900} color="success.main" sx={{ my: 0.5 }}>
                    ₹{Number(income.total_collected || 0).toLocaleString("en-IN")}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: "success.main", width: 40, height: 40 }}>
                  <VolunteerActivismIcon fontSize="small" />
                </Avatar>
              </Stack>

              <Divider sx={{ my: 1.5 }} />

              <Stack spacing={0.5}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">
                    {isHindi ? "💵 नकद प्राप्त:" : "💵 Cash Received:"}
                  </Typography>
                  <Typography variant="caption" fontWeight={700}>₹{Number(income.cash_collected || 0).toLocaleString("en-IN")}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">
                    {isHindi ? "📱 ऑनलाइन / यूपीआई:" : "📱 Online / UPI:"}
                  </Typography>
                  <Typography variant="caption" fontWeight={700}>₹{Number(income.online_collected || 0).toLocaleString("en-IN")}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">
                    {isHindi ? "कुल संकल्प राशि:" : "Total Pledged:"}
                  </Typography>
                  <Typography variant="caption" fontWeight={800}>₹{Number(income.total_pledged || 0).toLocaleString("en-IN")}</Typography>
                </Stack>
              </Stack>
            </Paper>

            {/* Card 2: Total Expenses (Outflow) */}
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: radius.md,
                border: "1px solid",
                borderColor: "divider",
                boxShadow: shadows.sm,
                bgcolor: "background.paper",
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase">
                    {t("financial_reports.total_expenses", "Total Expenses Paid")}
                  </Typography>
                  <Typography variant="h5" fontWeight={900} color="error.main" sx={{ my: 0.5 }}>
                    ₹{Number(expenses.total_paid || 0).toLocaleString("en-IN")}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: "error.main", width: 40, height: 40 }}>
                  <PaymentsIcon fontSize="small" />
                </Avatar>
              </Stack>

              <Divider sx={{ my: 1.5 }} />

              <Stack spacing={0.5}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">
                    {isHindi ? "कुल तय बिल:" : "Total Contracted:"}
                  </Typography>
                  <Typography variant="caption" fontWeight={800}>₹{Number(expenses.total_contracted || 0).toLocaleString("en-IN")}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">
                    {isHindi ? "💵 नकद भुगतान:" : "💵 Cash Paid Out:"}
                  </Typography>
                  <Typography variant="caption" fontWeight={700}>₹{Number(expenses.cash_paid || 0).toLocaleString("en-IN")}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">
                    {isHindi ? "📱 ऑनलाइन भुगतान:" : "📱 Online Paid Out:"}
                  </Typography>
                  <Typography variant="caption" fontWeight={700}>₹{Number(expenses.online_paid || 0).toLocaleString("en-IN")}</Typography>
                </Stack>
              </Stack>
            </Paper>

            {/* Card 3: Net In-Hand Cash Balance */}
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: radius.md,
                border: "1px solid",
                borderColor: "divider",
                boxShadow: shadows.sm,
                bgcolor: isNetSurplus ? "rgba(16, 185, 129, 0.04)" : "rgba(239, 68, 68, 0.04)",
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase">
                    {t("financial_reports.net_cash", "Net Cash in Hand")}
                  </Typography>
                  <Typography
                    variant="h5"
                    fontWeight={900}
                    color={isNetSurplus ? "success.main" : "error.main"}
                    sx={{ my: 0.5 }}
                  >
                    ₹{Number(bs.net_in_hand_balance || 0).toLocaleString("en-IN")}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: isNetSurplus ? "success.main" : "error.main", width: 40, height: 40 }}>
                  {isNetSurplus ? <TrendingUpIcon fontSize="small" /> : <TrendingDownIcon fontSize="small" />}
                </Avatar>
              </Stack>

              <Divider sx={{ my: 1.5 }} />

              <Stack spacing={0.5}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">
                    {isHindi ? "भौतिक नकद:" : "Physical Cash:"}
                  </Typography>
                  <Typography variant="caption" fontWeight={700} color={bs.cash_in_hand >= 0 ? "success.main" : "error.main"}>
                    ₹{Number(bs.cash_in_hand || 0).toLocaleString("en-IN")}
                  </Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">
                    {isHindi ? "बैंक / यूपीआई वॉलेट:" : "Bank / UPI Wallet:"}
                  </Typography>
                  <Typography variant="caption" fontWeight={700} color={bs.online_in_bank >= 0 ? "info.main" : "error.main"}>
                    ₹{Number(bs.online_in_bank || 0).toLocaleString("en-IN")}
                  </Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">
                    {t("common.status", "Status")}:
                  </Typography>
                  <Chip
                    size="small"
                    label={isNetSurplus ? (isHindi ? "🟢 बचत (शुद्ध धनात्मक)" : "🟢 Surplus (Net Positive)") : (isHindi ? "🔴 घाटा (ऋणात्मक)" : "🔴 Deficit (Net Negative)")}
                    color={isNetSurplus ? "success" : "error"}
                    sx={{ height: 18, fontSize: "0.65rem", fontWeight: 800 }}
                  />
                </Stack>
              </Stack>
            </Paper>

            {/* Card 4: Outstanding Liabilities & Pledges */}
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: radius.md,
                border: "1px solid",
                borderColor: "divider",
                boxShadow: shadows.sm,
                bgcolor: "background.paper",
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase">
                    {t("financial_reports.vendor_dues", "Vendor Dues to Pay")}
                  </Typography>
                  <Typography variant="h5" fontWeight={900} color="warning.main" sx={{ my: 0.5 }}>
                    ₹{Number(expenses.vendor_liabilities_pending || 0).toLocaleString("en-IN")}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: "warning.main", width: 40, height: 40 }}>
                  <WarningAmberIcon fontSize="small" />
                </Avatar>
              </Stack>

              <Divider sx={{ my: 1.5 }} />

              <Stack spacing={0.5}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">
                    {isHindi ? "लंबित बाकी चंदा:" : "Pending Donor Pledges:"}
                  </Typography>
                  <Typography variant="caption" fontWeight={700} color="info.main">
                    ₹{Number(income.donor_dues_pending || 0).toLocaleString("en-IN")}
                  </Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">
                    {isHindi ? "अनुमानित कुल शुद्ध शेष:" : "Projected Net Profit:"}
                  </Typography>
                  <Typography variant="caption" fontWeight={800} color={bs.projected_net_surplus >= 0 ? "success.main" : "error.main"}>
                    ₹{Number(bs.projected_net_surplus || 0).toLocaleString("en-IN")}
                  </Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">
                    {isHindi ? "निपटान दर:" : "Settlement Rate:"}
                  </Typography>
                  <Typography variant="caption" fontWeight={800}>{expenses.settlement_rate_percentage || 100}%</Typography>
                </Stack>
              </Stack>
            </Paper>
          </Box>

          {/* ── EXPENSE CATEGORY DISTRIBUTION ── */}
          {categories.length > 0 && (
            <Paper
              elevation={0}
              sx={{
                p: 3,
                mb: 3,
                borderRadius: radius.md,
                border: "1px solid",
                borderColor: "divider",
                boxShadow: shadows.sm,
              }}
            >
              <Typography variant="h6" fontWeight={800} sx={{ mb: 2 }}>
                {isHindi ? "मद व श्रेणी-वार खर्च विवरण" : "Expense Breakdown by Category & Vendor"}
              </Typography>

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" },
                  gap: 2,
                }}
              >
                {categories.map((cat, idx) => (
                  <Box
                    key={idx}
                    sx={{
                      p: 2,
                      borderRadius: radius.sm,
                      border: "1px solid",
                      borderColor: "divider",
                      bgcolor: "action.hover",
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                      <Typography variant="subtitle2" fontWeight={800}>
                        {cat.category}
                      </Typography>
                      <Chip
                        size="small"
                        label={`${cat.percentage}%`}
                        color="primary"
                        variant="outlined"
                        sx={{ height: 20, fontSize: "0.68rem", fontWeight: 700 }}
                      />
                    </Stack>

                    <LinearProgress
                      variant="determinate"
                      value={Number(cat.percentage)}
                      sx={{ height: 6, borderRadius: 3, my: 1 }}
                    />

                    <Stack spacing={0.3} sx={{ mt: 1 }}>
                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="caption" color="text.secondary">
                          {isHindi ? "तय लागत:" : "Contracted Cost:"}
                        </Typography>
                        <Typography variant="caption" fontWeight={800}>₹{Number(cat.total_contracted).toLocaleString("en-IN")}</Typography>
                      </Stack>
                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="caption" color="text.secondary">
                          {isHindi ? "भुगतान किया:" : "Paid Out:"}
                        </Typography>
                        <Typography variant="caption" fontWeight={700} color="success.main">₹{Number(cat.total_paid).toLocaleString("en-IN")}</Typography>
                      </Stack>
                      {cat.balance_due > 0 && (
                        <Stack direction="row" justifyContent="space-between">
                          <Typography variant="caption" color="warning.main" fontWeight={700}>
                            {isHindi ? "विक्रेता को देय:" : "Owed to Vendor:"}
                          </Typography>
                          <Typography variant="caption" fontWeight={800} color="warning.main">₹{Number(cat.balance_due).toLocaleString("en-IN")}</Typography>
                        </Stack>
                      )}
                    </Stack>
                  </Box>
                ))}
              </Box>
            </Paper>
          )}

          {/* ── ITEMIZED VENDOR LIABILITIES & EXPENSES TABLE ── */}
          <Paper
            elevation={0}
            sx={{
              p: 3,
              mb: 3,
              borderRadius: radius.md,
              border: "1px solid",
              borderColor: "divider",
              boxShadow: shadows.sm,
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Box>
                <Typography variant="h6" fontWeight={800}>
                  {isHindi ? "खर्च व विक्रेता देनदारी बही" : "Itemized Expenses & Vendor Liabilities Ledger"}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {isHindi ? "खर्च, अग्रिम भुगतान व बाकी देय राशि का पूर्ण विवरण" : "Complete record of expenses, advance payments, and remaining balance due to vendors"}
                </Typography>
              </Box>
              <Chip
                label={`${items.length} ${isHindi ? "प्रविष्टियां" : "Expense Records"}`}
                size="small"
                sx={{ fontWeight: 700 }}
              />
            </Stack>

            {items.length === 0 ? (
              <Box sx={{ textAlign: "center", py: 4 }}>
                <Typography variant="body2" color="text.secondary">
                  {isHindi ? "चयनित अवधि के लिए कोई खर्च रिकॉर्ड नहीं मिला।" : "No expense records found for the selected criteria."}
                </Typography>
              </Box>
            ) : (
              <TableContainer component={Paper} elevation={0} sx={{ border: "1px solid", borderColor: "divider" }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: "action.hover" }}>
                      <TableCell sx={{ fontWeight: 800 }}>{t("common.date", "Date")}</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>{t("expenses.category", "Category")}</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>{isHindi ? "विक्रेता / विवरण" : "Vendor / Description"}</TableCell>
                      <TableCell sx={{ fontWeight: 800 }} align="right">{isHindi ? "तय बिल" : "Contracted Bill"}</TableCell>
                      <TableCell sx={{ fontWeight: 800 }} align="right">{isHindi ? "भुगतान किया" : "Paid Out"}</TableCell>
                      <TableCell sx={{ fontWeight: 800 }} align="right">{isHindi ? "बाकी देय" : "Remaining Due"}</TableCell>
                      <TableCell sx={{ fontWeight: 800 }} align="center">{t("common.status", "Status")}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {items.map((it) => (
                      <TableRow key={it.id} hover>
                        <TableCell>
                          <Typography variant="caption" fontWeight={600} display="block">
                            {it.expense_date ? new Date(it.expense_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={it.category}
                            sx={{ height: 22, fontSize: "0.72rem", fontWeight: 700 }}
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={700}>
                            {it.vendor_name !== "—" ? it.vendor_name : it.description}
                          </Typography>
                          {it.vendor_name !== "—" && it.description !== "—" && (
                            <Typography variant="caption" color="text.secondary" display="block">
                              {it.description}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="body2" fontWeight={800}>
                            ₹{Number(it.total_amount).toLocaleString("en-IN")}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="body2" fontWeight={800} color="success.main">
                            ₹{Number(it.paid_amount).toLocaleString("en-IN")}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          {Number(it.remaining_amount) > 0 ? (
                            <Typography variant="body2" fontWeight={900} color="warning.main">
                              ₹{Number(it.remaining_amount).toLocaleString("en-IN")}
                            </Typography>
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              {isHindi ? "चुकता (₹0)" : "Settled (₹0)"}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell align="center">
                          <Chip
                            size="small"
                            label={
                              it.payment_status === "paid" || it.payment_status === "fully_paid"
                                ? (isHindi ? "🟢 पूर्ण चुकता" : "🟢 Settled")
                                : it.payment_status === "partially_paid" || Number(it.paid_amount) > 0
                                ? (isHindi ? "🟡 आंशिक" : "🟡 Partial")
                                : (isHindi ? "🔴 लंबित" : "🔴 Pending")
                            }
                            color={
                              it.payment_status === "paid" || it.payment_status === "fully_paid"
                                ? "success"
                                : it.payment_status === "partially_paid" || Number(it.paid_amount) > 0
                                ? "warning"
                                : "error"
                            }
                            sx={{ height: 20, fontSize: "0.68rem", fontWeight: 700 }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>

          {/* ── OFFICIAL AUDIT & SIGNATURE VERIFICATION SECTION ── */}
          <Paper
            elevation={0}
            sx={{
              p: 3.5,
              borderRadius: radius.md,
              border: "1px solid",
              borderColor: "divider",
              boxShadow: shadows.sm,
              pageBreakInside: "avoid",
            }}
          >
            <Typography variant="subtitle2" fontWeight={800} textTransform="uppercase" color="text.secondary" sx={{ mb: 2 }}>
              {isHindi ? "लेखा परीक्षण सत्यापन व समिति हस्ताक्षर" : "Audit Verification & Committee Signatures"}
            </Typography>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
                gap: 4,
                pt: 3,
                mt: 1,
              }}
            >
              {/* Signatory 1: President */}
              <Box sx={{ textAlign: "center" }}>
                <Box sx={{ borderBottom: "1.5px dashed #666", width: "70%", mx: "auto", mb: 1, minHeight: 40 }} />
                <Typography variant="body2" fontWeight={800}>
                  {isHindi ? "अध्यक्ष" : "President"}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {report.organization?.name || (isHindi ? "समिति" : "Organization Committee")}
                </Typography>
              </Box>

              {/* Signatory 2: Cashier / Treasurer */}
              <Box sx={{ textAlign: "center" }}>
                <Box sx={{ borderBottom: "1.5px dashed #666", width: "70%", mx: "auto", mb: 1, minHeight: 40 }} />
                <Typography variant="body2" fontWeight={800}>
                  {isHindi ? "कोषाध्यक्ष / रोकड़िया" : "Treasurer / Cashier"}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {isHindi ? "रोकड़ बही प्रभारी" : "Accounts & Cash In-Charge"}
                </Typography>
              </Box>

              {/* Signatory 3: Secretary / Auditor */}
              <Box sx={{ textAlign: "center" }}>
                <Box sx={{ borderBottom: "1.5px dashed #666", width: "70%", mx: "auto", mb: 1, minHeight: 40 }} />
                <Typography variant="body2" fontWeight={800}>
                  {isHindi ? "सचिव / लेखा परीक्षक" : "Secretary / Auditor"}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {isHindi ? "लेखा सत्यापन अधिकारी" : "Verification & Audit In-Charge"}
                </Typography>
              </Box>
            </Box>
          </Paper>
        </Box>
      )}
    </Box>
  );
}
