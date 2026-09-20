import { useState, useEffect, useContext } from "react";
import { Link } from "react-router-dom";
import {
  Box,
  Stack,
  Typography,
  Paper,
  Chip,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  CircularProgress,
  Avatar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  MenuItem,
  useTheme,
  useMediaQuery,
} from "@mui/material";

// Icons
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import PaymentsIcon from "@mui/icons-material/Payments";
import QrCode2Icon from "@mui/icons-material/QrCode2";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import PeopleAltIcon from "@mui/icons-material/PeopleAlt";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import PrintIcon from "@mui/icons-material/Print";
import RefreshIcon from "@mui/icons-material/Refresh";
import CloseIcon from "@mui/icons-material/Close";
import SearchIcon from "@mui/icons-material/Search";
import FilterListIcon from "@mui/icons-material/FilterList";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PendingActionsIcon from "@mui/icons-material/PendingActions";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import HistoryIcon from "@mui/icons-material/History";
import DeleteIcon from "@mui/icons-material/Delete";
import DownloadIcon from "@mui/icons-material/Download";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import toast from "react-hot-toast";

// Services & Components
import { getDailyCollectionReportApi, downloadDailyCollectionPdfApi } from "../../services/reportService";
import { getEventsApi } from "../../services/eventService";
import { getUsersApi } from "../../services/userService";
import { recordCashHandoverApi, getCashHandoversApi, deleteCashHandoverApi } from "../../services/cashHandoverService";
import PageHeader from "../../components/common/PageHeader";
import AppCard from "../../components/common/AppCard";
import AppInput from "../../components/common/AppInput";
import AppButton from "../../components/common/AppButton";
import EmptyState from "../../components/common/EmptyState";
import { colors, radius, shadows } from "../../design-system";
import { useLanguage } from "../../context/LanguageContext";
import { AuthContext } from "../../context/AuthContext";

export default function DailyCollection() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const { t, isHindi } = useLanguage();
  const { isSuperAdmin, can } = useContext(AuthContext);

  // Date helper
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

  // State
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState([]);
  const [users, setUsers] = useState([]);
  const [reportData, setReportData] = useState(null);

  // Filters
  const [quickFilter, setQuickFilter] = useState("today");
  const [dateFrom, setDateFrom] = useState(getTodayStr());
  const [dateTo, setDateTo] = useState(getTodayStr());
  const [selectedEventId, setSelectedEventId] = useState("");

  // Collector Drill-down Modal
  const [selectedCollector, setSelectedCollector] = useState(null);
  const [collectorSearchQuery, setCollectorSearchQuery] = useState("");

  // Handover Modal State
  const [handoverModalOpen, setHandoverModalOpen] = useState(false);
  const [handoverCollector, setHandoverCollector] = useState(null);
  const [handoverForm, setHandoverForm] = useState({
    amount: "",
    received_by: "",
    handover_date: "",
    notes: "",
  });
  const [handoverSubmitting, setHandoverSubmitting] = useState(false);

  // Handover History Modal State
  const [allHandoversModalOpen, setAllHandoversModalOpen] = useState(false);
  const [handoversList, setHandoversList] = useState([]);
  const [handoversLoading, setHandoversLoading] = useState(false);

  useEffect(() => {
    loadEvents();
    loadUsers();
    fetchReport(dateFrom, dateTo, selectedEventId);
  }, []);

  const loadEvents = async () => {
    try {
      const res = await getEventsApi();
      setEvents(res.data?.data || res.data || []);
    } catch (err) {
      console.error("Failed to load events", err);
    }
  };

  const loadUsers = async () => {
    try {
      const res = await getUsersApi();
      const list = Array.isArray(res?.data?.data)
        ? res.data.data
        : Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
        ? res
        : [];
      setUsers(list);
    } catch (err) {
      console.error("Failed to load users", err);
    }
  };

  const fetchReport = async (from, to, eventId) => {
    setLoading(true);
    try {
      const params = {
        date_from: from,
        date_to: to,
      };
      if (eventId) params.event_id = eventId;

      const res = await getDailyCollectionReportApi(params);
      setReportData(res.data?.data || res.data);
    } catch (err) {
      console.error("Failed to fetch daily collection report", err);
      toast.error("Failed to load daily collection data");
    } finally {
      setLoading(false);
    }
  };

  // Quick preset filter change
  const handleQuickFilter = (preset) => {
    setQuickFilter(preset);
    const today = getTodayStr();

    let from = today;
    let to = today;

    if (preset === "today") {
      from = today;
      to = today;
    } else if (preset === "yesterday") {
      from = getYesterdayStr();
      to = getYesterdayStr();
    } else if (preset === "last2days") {
      from = getYesterdayStr();
      to = today;
    } else if (preset === "week") {
      from = getDaysAgoStr(6);
      to = today;
    } else if (preset === "month") {
      from = getMonthStartStr();
      to = today;
    }

    setDateFrom(from);
    setDateTo(to);
    fetchReport(from, to, selectedEventId);
  };

  const handleCustomDateApply = () => {
    setQuickFilter("custom");
    fetchReport(dateFrom, dateTo, selectedEventId);
  };

  const handleEventChange = (e) => {
    const val = e.target.value;
    setSelectedEventId(val);
    fetchReport(dateFrom, dateTo, val);
  };

  // Summary figures
  const summary = reportData?.summary || {
    total_amount: 0,
    cash_amount: 0,
    online_amount: 0,
    upi_amount: 0,
    bank_amount: 0,
    other_amount: 0,
    total_receipts: 0,
    total_households: 0,
    collectors_count: 0,
  };

  const collectors = reportData?.collectors || [];
  const paymentMethods = reportData?.payment_methods || {};
  const allDonations = reportData?.donations || [];
  const organization = reportData?.organization || {};

  const [donorSearchQuery, setDonorSearchQuery] = useState("");
  const [donorModeFilter, setDonorModeFilter] = useState("all");
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Filtered donor collection statement list (latest entry first - DESC)
  const filteredDonations = allDonations.filter((d) => {
    if (donorModeFilter === "cash" && d.payment_method !== "cash") return false;
    if (donorModeFilter === "online" && d.payment_method === "cash") return false;

    if (!donorSearchQuery.trim()) return true;
    const q = donorSearchQuery.toLowerCase();
    const receiptNo = String(d.receipt_number || "").toLowerCase();
    const donor = String(d.donor_name || d.household?.name || "").toLowerCase();
    const phone = String(d.donor_mobile || d.household?.mobile || "");
    const address = String(d.donor_address || d.household?.address || "").toLowerCase();
    const collector = String(d.collector_name || d.collector?.name || "").toLowerCase();
    const event = String(d.event_name || d.event?.name || "").toLowerCase();

    return (
      receiptNo.includes(q) ||
      donor.includes(q) ||
      phone.includes(q) ||
      address.includes(q) ||
      collector.includes(q) ||
      event.includes(q)
    );
  });

  const cashDonationsCount = allDonations.filter((d) => d.payment_method === "cash").length;
  const onlineDonationsCount = allDonations.filter((d) => d.payment_method !== "cash").length;

  // Generate WhatsApp Message (English or Hindi based on active language)
  const generateWhatsAppText = () => {
    const dateLabel =
      dateFrom === dateTo
        ? new Date(dateFrom).toLocaleDateString(isHindi ? "hi-IN" : "en-IN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          })
        : `${new Date(dateFrom).toLocaleDateString(isHindi ? "hi-IN" : "en-IN", {
            day: "2-digit",
            month: "2-digit",
          })} to ${new Date(dateTo).toLocaleDateString(isHindi ? "hi-IN" : "en-IN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          })}`;

    let text = "";
    if (isHindi) {
      text += `*दैनिक चंदा संग्रह व रोकड़ सुपुर्दगी रिपोर्ट*\n`;
      text += `अवधि / तारीख: ${dateLabel}\n`;
      text += `────────────────────\n`;

      if (collectors.length > 0) {
        text += `*कार्यकर्ता-वार संग्रह विवरण:*\n`;
        collectors.forEach((c, idx) => {
          const inHand = c.cash_in_hand !== undefined ? c.cash_in_hand : (c.cash_amount || 0);
          text += `${idx + 1}. *${c.collector_name}*: कुल ₹${c.total_amount.toLocaleString("en-IN")}\n`;
          text += `   हाथ में रोकड़: ₹${inHand.toLocaleString("en-IN")} | जमा: ₹${(c.total_cash_handed_over || 0).toLocaleString("en-IN")} | ऑनलाइन: ₹${c.online_amount.toLocaleString("en-IN")} (${c.receipts_count} रसीदें)\n`;
        });
        text += `────────────────────\n`;
      }

      text += `*कुल वसूली:* ₹${summary.total_amount.toLocaleString("en-IN")}\n`;
      text += `*समिति को जमा कुल रोकड़:* ₹${(summary.total_cash_handed_over || 0).toLocaleString("en-IN")}\n`;
      text += `*कार्यकर्ताओं के पास शेष नकद:* ₹${(summary.total_cash_in_hand !== undefined ? summary.total_cash_in_hand : summary.cash_amount).toLocaleString("en-IN")}\n`;
      text += `*कुल ऑनलाइन (UPI/बैंक):* ₹${summary.online_amount.toLocaleString("en-IN")}\n`;
      text += `*कुल रसीदें:* ${summary.total_receipts}\n`;
      text += `────────────────────\n`;
      text += `_समिति प्रबंधन प्रणाली द्वारा जारी_`;
    } else {
      text += `*Daily Donation Collection & Settlement Report*\n`;
      text += `Date / Period: ${dateLabel}\n`;
      text += `────────────────────\n`;

      if (collectors.length > 0) {
        text += `*Collector-wise Summary:*\n`;
        collectors.forEach((c, idx) => {
          const inHand = c.cash_in_hand !== undefined ? c.cash_in_hand : (c.cash_amount || 0);
          text += `${idx + 1}. *${c.collector_name}*: ₹${c.total_amount.toLocaleString("en-IN")}\n`;
          text += `   Cash in Hand: ₹${inHand.toLocaleString("en-IN")} | Handed Over: ₹${(c.total_cash_handed_over || 0).toLocaleString("en-IN")} | Online: ₹${c.online_amount.toLocaleString("en-IN")} (${c.receipts_count} slips)\n`;
        });
        text += `────────────────────\n`;
      }

      text += `*Total Collection:* ₹${summary.total_amount.toLocaleString("en-IN")}\n`;
      text += `*Total Handed Over to Admin:* ₹${(summary.total_cash_handed_over || 0).toLocaleString("en-IN")}\n`;
      text += `*Cash Remaining in Hand:* ₹${(summary.total_cash_in_hand !== undefined ? summary.total_cash_in_hand : summary.cash_amount).toLocaleString("en-IN")}\n`;
      text += `*Total Online (UPI/Bank):* ₹${summary.online_amount.toLocaleString("en-IN")}\n`;
      text += `*Total Receipts:* ${summary.total_receipts}\n`;
      text += `────────────────────\n`;
      text += `_Generated by Community Donation Management System_`;
    }

    return text;
  };

  const handleCopyWhatsApp = () => {
    const text = generateWhatsAppText();
    navigator.clipboard.writeText(text);
    toast.success(isHindi ? "दैनिक रिपोर्ट क्लिपबोर्ड पर कॉपी हो गई!" : "Daily report copied to clipboard!");
  };

  const handleShareWhatsApp = () => {
    const text = generateWhatsAppText();
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  };

  const handlePrint = () => {
    window.print();
  };

  // Open Handover Modal for specific collector
  const openHandoverModal = (collector) => {
    const inHand = Number(
      collector.cash_in_hand !== undefined ? collector.cash_in_hand : (collector.cash_amount || 0)
    );

    if (inHand <= 0) {
      toast.error(
        isHindi
          ? "इस कार्यकर्ता का सारा नकद पहले ही समिति को जमा हो चुका है (हाथ में ₹0 रोकड़ शेष है)।"
          : "All cash from this collector has already been handed over (₹0 cash in hand)."
      );
      return;
    }

    setHandoverCollector(collector);
    const now = new Date();
    const nowIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);

    const adminOrTreasurer =
      users.find((u) => u.role === "super_admin" || u.role === "admin" || u.role === "treasurer") ||
      users[0];

    setHandoverForm({
      amount: String(inHand),
      received_by: adminOrTreasurer ? String(adminOrTreasurer.id) : "",
      handover_date: nowIso,
      notes: "",
    });
    setHandoverModalOpen(true);
  };

  // Submit Cash Handover
  const handleHandoverSubmit = async (e) => {
    e.preventDefault();
    const enteredAmount = Number(handoverForm.amount);
    const inHand = Number(
      handoverCollector?.cash_in_hand !== undefined
        ? handoverCollector.cash_in_hand
        : (handoverCollector?.cash_amount || 0)
    );

    if (!enteredAmount || enteredAmount <= 0) {
      toast.error(isHindi ? "कृपया वैध राशि दर्ज करें" : "Please enter a valid amount");
      return;
    }

    if (enteredAmount > inHand) {
      toast.error(
        isHindi
          ? `सुपुर्दगी राशि हाथ में उपलब्ध नकद (₹${inHand.toLocaleString("en-IN")}) से अधिक नहीं हो सकती।`
          : `Handover amount cannot exceed available cash in hand (₹${inHand.toLocaleString("en-IN")}).`
      );
      return;
    }

    setHandoverSubmitting(true);
    try {
      const formattedDatePayload = handoverForm.handover_date
        ? handoverForm.handover_date.replace("T", " ") + (handoverForm.handover_date.length === 16 ? ":00" : "")
        : new Date().toISOString().slice(0, 19).replace("T", " ");

      const payload = {
        collector_id: handoverCollector.collector_id,
        amount: enteredAmount,
        received_by: handoverForm.received_by ? Number(handoverForm.received_by) : null,
        event_id: selectedEventId ? Number(selectedEventId) : null,
        handover_date: formattedDatePayload,
        notes: handoverForm.notes || null,
      };

      const res = await recordCashHandoverApi(payload);
      toast.success(
        isHindi
          ? `₹${Number(handoverForm.amount).toLocaleString("en-IN")} रोकड़ सुपुर्दगी दर्ज हो गई!`
          : `Cash handover of ₹${Number(handoverForm.amount).toLocaleString("en-IN")} recorded!`
      );
      setHandoverModalOpen(false);

      // Refresh report data
      fetchReport(dateFrom, dateTo, selectedEventId);

      // Share WhatsApp slip
      const createdHandover = res.data || res;
      if (createdHandover) {
        shareHandoverSlipWhatsApp(
          {
            ...createdHandover,
            handover_date: formattedDatePayload,
          },
          handoverCollector.collector_name
        );
      }
    } catch (err) {
      console.error("Handover submission error", err);
      toast.error(err.response?.data?.message || "Failed to record cash handover");
    } finally {
      setHandoverSubmitting(false);
    }
  };

  // Generate & Share Handover WhatsApp Slip (Language dependent)
  const shareHandoverSlipWhatsApp = (handover, collectorName) => {
    const formatHandoverDate = (dateVal) => {
      if (!dateVal) return new Date().toLocaleString(isHindi ? "hi-IN" : "en-IN");
      const clean = typeof dateVal === "string" ? dateVal.replace(" ", "T") : dateVal;
      const d = new Date(clean);
      if (isNaN(d.getTime())) return String(dateVal);
      return d.toLocaleString(isHindi ? "hi-IN" : "en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    };

    const dateStr = formatHandoverDate(handover.handover_date || handoverForm.handover_date);

    let msg = "";
    if (isHindi) {
      msg += `*रोकड़ सुपुर्दगी रसीद (Cash Handover Receipt)*\n`;
      msg += `─────────────────────────\n`;
      msg += `रसीद क्र.: *${handover.reference_number || `HND-#${handover.id}`}*\n`;
      msg += `कार्यकर्ता / संग्राहक: *${collectorName || "कार्यकर्ता"}*\n`;
      msg += `जमा नकद राशि: *₹${Number(handover.amount).toLocaleString("en-IN")}/-*\n`;
      msg += `प्राप्तकर्ता (समिति): *${handover.received_by_name || handover.receiver?.name || "कोषाध्यक्ष / अध्यक्ष"}*\n`;
      msg += `तारीख व समय: *${dateStr}*\n`;
      if (handover.notes) {
        msg += `विवरण / टिप्पणी: ${handover.notes}\n`;
      }
      msg += `─────────────────────────\n`;
      msg += `_यह डिजिटल पावती समिति द्वारा सत्यापित व सुरक्षित है।_`;
    } else {
      msg += `*Cash Handover Receipt*\n`;
      msg += `─────────────────────────\n`;
      msg += `Receipt No.: *${handover.reference_number || `HND-#${handover.id}`}*\n`;
      msg += `Collector / Volunteer: *${collectorName || "Volunteer"}*\n`;
      msg += `Handover Amount: *₹${Number(handover.amount).toLocaleString("en-IN")}/-*\n`;
      msg += `Received By (Treasury): *${handover.received_by_name || handover.receiver?.name || "Treasurer / Admin"}*\n`;
      msg += `Date & Time: *${dateStr}*\n`;
      if (handover.notes) {
        msg += `Notes / Remarks: ${handover.notes}\n`;
      }
      msg += `─────────────────────────\n`;
      msg += `_Verified & officially recorded by Community Management System._`;
    }

    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
  };

  // Open Handover History
  const openAllHandoversModal = async () => {
    setAllHandoversModalOpen(true);
    setHandoversLoading(true);
    try {
      const res = await getCashHandoversApi({
        event_id: selectedEventId || undefined,
      });
      setHandoversList(res.data?.data || res.data || []);
    } catch (err) {
      console.error("Failed to load handovers", err);
      toast.error("Failed to load handover history");
    } finally {
      setHandoversLoading(false);
    }
  };

  const handleDeleteHandover = async (handoverId) => {
    if (
      !window.confirm(
        isHindi
          ? "क्या आप वाकई यह रोकड़ सुपुर्दगी रिकॉर्ड हटाना चाहते हैं?"
          : "Are you sure you want to delete this cash handover record?"
      )
    ) {
      return;
    }
    try {
      await deleteCashHandoverApi(handoverId);
      toast.success(
        isHindi
          ? "रोकड़ सुपुर्दगी रिकॉर्ड सफलतापूर्वक हटा दिया गया!"
          : "Cash handover record deleted successfully!"
      );
      // Refresh handovers modal list
      const res = await getCashHandoversApi({
        event_id: selectedEventId || undefined,
      });
      setHandoversList(res.data?.data || res.data || []);
      // Refresh daily collection data
      fetchReport(dateFrom, dateTo, selectedEventId);
    } catch (err) {
      console.error("Failed to delete handover", err);
      toast.error(err.response?.data?.message || "Failed to delete handover record");
    }
  };

  // Helper to format payment date and time
  const formatPaymentDateTime = (dateVal) => {
    if (!dateVal) return { date: "—", time: "—" };
    try {
      const clean = typeof dateVal === "string" ? dateVal.replace(" ", "T") : dateVal;
      const dt = new Date(clean);
      if (isNaN(dt.getTime())) return { date: String(dateVal), time: "" };
      return {
        date: dt.toLocaleDateString(isHindi ? "hi-IN" : "en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        time: dt.toLocaleTimeString(isHindi ? "hi-IN" : "en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }),
      };
    } catch {
      return { date: String(dateVal), time: "" };
    }
  };

  // Download Daily Collection PDF Statement
  const handleDownloadPdf = async () => {
    try {
      setDownloadingPdf(true);
      toast.loading(isHindi ? "PDF रिपोर्ट तैयार हो रही है..." : "Generating PDF statement...", { id: "pdf-toast" });
      const params = {
        date_from: dateFrom,
        date_to: dateTo,
      };
      if (selectedEventId) params.event_id = selectedEventId;

      const res = await downloadDailyCollectionPdfApi(params);
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Daily_Collection_${dateFrom}${dateTo !== dateFrom ? `_to_${dateTo}` : ""}.pdf`
      );
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success(isHindi ? "PDF सफलतापूर्वक डाउनलोड हो गई!" : "PDF downloaded successfully!", { id: "pdf-toast" });
    } catch (err) {
      console.error("PDF download error", err);
      toast.error(isHindi ? "PDF डाउनलोड करने में त्रुटि हुई" : "Failed to download PDF", { id: "pdf-toast" });
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Status Tag Renderer
  const renderHandoverStatusChip = (collector) => {
    const status = collector.handover_status || (collector.cash_in_hand <= 0 ? "settled" : "pending");
    const cashInHand = collector.cash_in_hand !== undefined ? collector.cash_in_hand : (collector.cash_amount || 0);

    if (collector.total_cash_collected === 0 && collector.cash_amount === 0) {
      return (
        <Chip
          size="small"
          label={isHindi ? "नकद ₹0" : "No Cash"}
          variant="outlined"
          sx={{ fontSize: "0.72rem", fontWeight: 700 }}
        />
      );
    }

    if (status === "settled" || cashInHand <= 0.001) {
      return (
        <Chip
          size="small"
          icon={<CheckCircleIcon sx={{ fontSize: "14px !important", color: "#16A34A !important" }} />}
          label={isHindi ? "पूर्ण जमा (Settled)" : "Handed Over (Settled)"}
          sx={{
            bgcolor: (theme) => (theme.palette.mode === "dark" ? "rgba(34, 197, 94, 0.2)" : "#DCFCE7"),
            color: "#15803D",
            fontWeight: 800,
            fontSize: "0.72rem",
            border: "1px solid #86EFAC",
          }}
        />
      );
    }

    if (status === "partial") {
      return (
        <Chip
          size="small"
          icon={<HourglassEmptyIcon sx={{ fontSize: "14px !important", color: "#D97706 !important" }} />}
          label={
            isHindi
              ? `आंशिक जमा (₹${cashInHand.toLocaleString("en-IN")} बाकी)`
              : `Partial (₹${cashInHand.toLocaleString("en-IN")} in hand)`
          }
          sx={{
            bgcolor: (theme) => (theme.palette.mode === "dark" ? "rgba(245, 158, 11, 0.2)" : "#FEF3C7"),
            color: "#B45309",
            fontWeight: 800,
            fontSize: "0.72rem",
            border: "1px solid #FDE68A",
          }}
        />
      );
    }

    // Pending Handover
    return (
      <Chip
        size="small"
        icon={<PendingActionsIcon sx={{ fontSize: "14px !important", color: "#EA580C !important" }} />}
        label={
          isHindi
            ? `जमा बाकी (₹${cashInHand.toLocaleString("en-IN")} हाथ में)`
            : `Pending Handover (₹${cashInHand.toLocaleString("en-IN")})`
        }
        sx={{
          bgcolor: (theme) => (theme.palette.mode === "dark" ? "rgba(234, 88, 12, 0.2)" : "#FFEDD5"),
          color: "#C2410C",
          fontWeight: 800,
          fontSize: "0.72rem",
          border: "1px solid #FDBA74",
        }}
      />
    );
  };

  // Filtered donations in drilldown modal
  const modalDonations = (selectedCollector?.donations || []).filter((d) => {
    if (!collectorSearchQuery.trim()) return true;
    const q = collectorSearchQuery.toLowerCase();
    const receiptNo = String(d.receipt_number || "").toLowerCase();
    const donor = String(d.household?.name || d.household?.head_name || d.donor_name || "").toLowerCase();
    const phone = String(d.household?.mobile || d.household?.contact_number || d.donor_phone || "");
    const address = String(d.household?.address || d.household?.city || "").toLowerCase();
    return receiptNo.includes(q) || donor.includes(q) || phone.includes(q) || address.includes(q);
  });

  return (
    <Box sx={{ pb: 6 }}>
      {/* ── SCREEN HEADER (HIDDEN ON PRINT) ── */}
      <Box className="no-print">
        <PageHeader
          title={t("daily_collection.title", "Daily Collection & Settlement")}
          subtitle={t("daily_collection.subtitle", "Daily donation tally, cash reconciliation, and online collection summary")}
          icon={<AccountBalanceWalletIcon />}
          action={
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(3, auto)", md: "repeat(6, auto)" },
                gap: 1,
                width: { xs: "100%", sm: "auto" },
                mt: { xs: 1.5, sm: 0 },
              }}
            >
              <AppButton
                fullWidth
                variant="secondary"
                size="small"
                startIcon={<RefreshIcon />}
                onClick={() => fetchReport(dateFrom, dateTo, selectedEventId)}
              >
                {isHindi ? "ताज़ा करें" : "Refresh"}
              </AppButton>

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
                startIcon={<HistoryIcon />}
                onClick={openAllHandoversModal}
              >
                {isHindi ? "सुपुर्दगी इतिहास" : "Handover Log"}
              </AppButton>

              <AppButton
                fullWidth
                variant="secondary"
                size="small"
                startIcon={<ContentCopyIcon />}
                onClick={handleCopyWhatsApp}
              >
                {isHindi ? "टेक्स्ट कॉपी" : "Copy Text"}
              </AppButton>

              <AppButton
                fullWidth
                variant="secondary"
                size="small"
                startIcon={<PrintIcon />}
                onClick={handlePrint}
              >
                {t("financial_reports.print_report", "Print Sheet")}
              </AppButton>

              <AppButton
                fullWidth
                variant="gradient"
                size="small"
                startIcon={<WhatsAppIcon sx={{ color: "#25D366" }} />}
                onClick={handleShareWhatsApp}
              >
                {t("financial_reports.share_whatsapp", "Share on WhatsApp")}
              </AppButton>
            </Box>
          }
        />

        {/* ── FILTER & DATE PRESET BAR ── */}
        <AppCard sx={{ mb: 3 }}>
          <Stack spacing={2}>
            {/* Quick Preset Chips */}
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
              <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ textTransform: "uppercase", mr: 0.5 }}>
                {isHindi ? "त्वरित तिथियां:" : "Quick Dates:"}
              </Typography>
              {[
                { id: "today", label: isHindi ? "आज" : "Today" },
                { id: "yesterday", label: isHindi ? "कल (बीता)" : "Yesterday" },
                { id: "last2days", label: isHindi ? "पिछले 2 दिन" : "Last 2 Days" },
                { id: "week", label: isHindi ? "इस सप्ताह" : "This Week" },
                { id: "month", label: isHindi ? "इस माह" : "This Month" },
              ].map((p) => (
                <Chip
                  key={p.id}
                  label={p.label}
                  clickable
                  color={quickFilter === p.id ? "primary" : "default"}
                  variant={quickFilter === p.id ? "filled" : "outlined"}
                  onClick={() => handleQuickFilter(p.id)}
                  sx={{
                    fontWeight: 700,
                    fontSize: "0.8rem",
                    transition: "all 0.2s ease",
                  }}
                />
              ))}
            </Box>

            {/* Custom Date Controls & Event Filter */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "1.2fr 1.2fr 1.5fr auto" },
                gap: 1.5,
                alignItems: "center",
              }}
            >
              <AppInput
                type="date"
                label={t("common.from_date", "Date From")}
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                size="small"
                startIcon={<CalendarMonthIcon fontSize="small" />}
                InputLabelProps={{ shrink: true }}
              />

              <AppInput
                type="date"
                label={t("common.to_date", "Date To")}
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                size="small"
                startIcon={<CalendarMonthIcon fontSize="small" />}
                InputLabelProps={{ shrink: true }}
              />

              <AppInput
                select
                label={t("events.event_name", "Filter by Event")}
                value={selectedEventId}
                onChange={handleEventChange}
                size="small"
                startIcon={<FilterListIcon fontSize="small" />}
              >
                <MenuItem value="">{isHindi ? "सभी आयोजन" : "All Events"}</MenuItem>
                {events.map((ev) => (
                  <MenuItem key={ev.id} value={String(ev.id)}>
                    {ev.name}
                  </MenuItem>
                ))}
              </AppInput>

              <AppButton
                variant="primary"
                size="medium"
                onClick={handleCustomDateApply}
                sx={{ height: 42, px: 3 }}
              >
                {isHindi ? "फ़िल्टर लागू करें" : "Apply Filter"}
              </AppButton>
            </Box>
          </Stack>
        </AppCard>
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
          {organization?.name || "Community Donation Management"}
        </Typography>
        {(organization?.address || organization?.phone) && (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.25 }}>
            {[organization?.address, organization?.phone && `Phone: ${organization.phone}`].filter(Boolean).join(" • ")}
          </Typography>
        )}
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
          {isHindi ? "दैनिक चंदा संग्रह व रोकड़ सुपुर्दगी विवरणी" : "Daily Donation Collection Statement"}
        </Box>
        <Typography variant="body2" color="text.secondary" fontWeight={600}>
          {isHindi ? "अवधि / तारीख" : "Period / Date"}: {dateFrom === dateTo ? dateFrom : `${dateFrom} to ${dateTo}`}
        </Typography>
        <Divider sx={{ my: 1.5 }} />
      </Box>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress size={48} />
        </Box>
      ) : (
        <>
          {/* ── TOP FINANCIAL KPI CARDS ── */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" },
              gap: 2,
              mb: 3.5,
            }}
          >
            {/* 1. Total Daily Collection */}
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: radius.md,
                border: "1.5px solid",
                borderColor: "primary.main",
                backgroundColor: (theme) =>
                  theme.palette.mode === "dark" ? "rgba(230,81,0,0.1)" : "#FFF7ED",
                boxShadow: shadows.sm,
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography variant="caption" fontWeight={800} color="primary.dark" textTransform="uppercase">
                    {t("daily_collection.total_collected", "Total Collection")}
                  </Typography>
                  <Typography variant="h4" fontWeight={900} color="primary.main" sx={{ my: 0.5 }}>
                    ₹{summary.total_amount.toLocaleString("en-IN")}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    {summary.total_receipts} {isHindi ? "रसीदें" : "receipts"} • {summary.collectors_count} {isHindi ? "संग्राहक" : "collectors"}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: "primary.main", width: 44, height: 44 }}>
                  <AccountBalanceWalletIcon />
                </Avatar>
              </Stack>
            </Paper>

            {/* 2. Total Cash Handed Over to Admin (Settled) */}
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: radius.md,
                border: "1.5px solid",
                borderColor: "success.main",
                backgroundColor: (theme) =>
                  theme.palette.mode === "dark" ? "rgba(16,185,129,0.1)" : "#F0FDF4",
                boxShadow: shadows.sm,
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography variant="caption" fontWeight={800} color="success.dark" textTransform="uppercase">
                    🟢 {isHindi ? "समिति को जमा रोकड़" : "Handed Over to Admin"}
                  </Typography>
                  <Typography variant="h4" fontWeight={900} color="success.main" sx={{ my: 0.5 }}>
                    ₹{(summary.total_cash_handed_over || 0).toLocaleString("en-IN")}
                  </Typography>
                  <Chip
                    size="small"
                    icon={<CheckCircleIcon sx={{ fontSize: "14px !important", color: "#16A34A !important" }} />}
                    label={isHindi ? "सुरक्षित समिति कोष" : "Treasury Settled"}
                    color="success"
                    sx={{ height: 20, fontSize: "0.68rem", fontWeight: 700 }}
                  />
                </Box>
                <Avatar sx={{ bgcolor: "success.main", width: 44, height: 44 }}>
                  <FactCheckIcon />
                </Avatar>
              </Stack>
            </Paper>

            {/* 3. Cash Remaining in Hand (Pending Handover) */}
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: radius.md,
                border: "1.5px solid",
                borderColor: "warning.main",
                backgroundColor: (theme) =>
                  theme.palette.mode === "dark" ? "rgba(245,158,11,0.1)" : "#FFFBEB",
                boxShadow: shadows.sm,
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography variant="caption" fontWeight={800} color="warning.dark" textTransform="uppercase">
                    🟠 {isHindi ? "हाथ में रोकड़ (जमा बाकी)" : "Cash in Hand (Pending)"}
                  </Typography>
                  <Typography variant="h4" fontWeight={900} color="warning.main" sx={{ my: 0.5 }}>
                    ₹{(summary.total_cash_in_hand !== undefined ? summary.total_cash_in_hand : summary.cash_amount).toLocaleString("en-IN")}
                  </Typography>
                  <Chip
                    size="small"
                    icon={<PendingActionsIcon sx={{ fontSize: "14px !important", color: "#D97706 !important" }} />}
                    label={isHindi ? "कार्यकर्ताओं से जमा लेना बाकी" : "Due for Handover"}
                    color="warning"
                    sx={{ height: 20, fontSize: "0.68rem", fontWeight: 700 }}
                  />
                </Box>
                <Avatar sx={{ bgcolor: "warning.main", width: 44, height: 44 }}>
                  <PaymentsIcon />
                </Avatar>
              </Stack>
            </Paper>

            {/* 4. Total Online / UPI */}
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: radius.md,
                border: "1.5px solid",
                borderColor: "info.main",
                backgroundColor: (theme) =>
                  theme.palette.mode === "dark" ? "rgba(2,132,199,0.1)" : "#F0F9FF",
                boxShadow: shadows.sm,
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography variant="caption" fontWeight={800} color="info.dark" textTransform="uppercase">
                    📱 {t("daily_collection.online_collection", "Online (UPI / Bank)")}
                  </Typography>
                  <Typography variant="h4" fontWeight={900} color="info.main" sx={{ my: 0.5 }}>
                    ₹{summary.online_amount.toLocaleString("en-IN")}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    UPI: ₹{summary.upi_amount.toLocaleString("en-IN")} • Bank: ₹{summary.bank_amount.toLocaleString("en-IN")}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: "info.main", width: 44, height: 44 }}>
                  <QrCode2Icon />
                </Avatar>
              </Stack>
            </Paper>
          </Box>

          {/* ── COLLECTOR-WISE CASH & ONLINE SETTLEMENT ── */}
          <AppCard
            sx={{ mb: 3.5 }}
            header={
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", flexWrap: "wrap", gap: 1 }}>
                <Box>
                  <Typography variant="h6" fontWeight={800} color="text.primary">
                    {isHindi ? "कार्यकर्ता-वार रोकड़ सुपुर्दगी व चंदा विवरण" : "Collector-Wise Cash Handover & Donation Breakdown"}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {isHindi
                      ? "किस कार्यकर्ता के पास कितनी नकद राशि है और कितनी समिति में जमा हो चुकी है"
                      : "Track who holds physical cash, who has handed over to treasurer, and settle dues in 1-click"}
                  </Typography>
                </Box>
                <Chip
                  label={`${collectors.length} ${isHindi ? "सक्रिय संग्राहक" : "Active Collectors"}`}
                  color="primary"
                  variant="outlined"
                  size="small"
                  sx={{ fontWeight: 700 }}
                />
              </Box>
            }
          >
            {collectors.length === 0 ? (
              <EmptyState
                icon={<PeopleAltIcon sx={{ fontSize: 48 }} />}
                title={isHindi ? "इस तिथि के लिए कोई चंदा नहीं मिला" : "No Donations Found For This Date"}
                description={isHindi ? "तारीख फ़िल्टर बदलें या अन्य आयोजन चुनें।" : "Try changing the date filter or select another event."}
              />
            ) : (
              <>
                {/* Desktop Table View */}
                <TableContainer sx={{ display: { xs: "none", md: "block" } }}>
                  <Table sx={{ minWidth: 750 }}>
                    <TableHead>
                      <TableRow sx={{ backgroundColor: (theme) => theme.palette.mode === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)" }}>
                        <TableCell sx={{ fontWeight: 800 }}>{isHindi ? "संग्राहक / कार्यकर्ता" : "Collector / Volunteer"}</TableCell>
                        <TableCell sx={{ fontWeight: 800 }} align="center">{isHindi ? "सुपुर्दगी स्थिति" : "Handover Status"}</TableCell>
                        <TableCell sx={{ fontWeight: 800 }} align="right">{t("donations.collected_amount", "Total Collected")}</TableCell>
                        <TableCell sx={{ fontWeight: 800, color: "warning.dark" }} align="right">
                          🟠 {isHindi ? "हाथ में रोकड़ (बाकी)" : "Cash in Hand"}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 800, color: "success.dark" }} align="right">
                          🟢 {isHindi ? "जमा रोकड़" : "Handed Over"}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 800, color: "info.main" }} align="right">
                          📱 Online / UPI
                        </TableCell>
                        <TableCell sx={{ fontWeight: 800 }} align="center">{isHindi ? "रसीदें" : "Receipts"}</TableCell>
                        <TableCell sx={{ fontWeight: 800 }} align="center">{isHindi ? "कार्यवाही" : "Action"}</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {collectors.map((c, idx) => {
                        const cashInHand = c.cash_in_hand !== undefined ? c.cash_in_hand : (c.cash_amount || 0);
                        const hasHandoverDue = cashInHand > 0.001;

                        return (
                          <TableRow
                            key={idx}
                            hover
                            sx={{
                              "&:last-child td, &:last-child th": { border: 0 },
                              transition: "background-color 0.2s",
                              backgroundColor: hasHandoverDue ? (theme) => theme.palette.mode === "dark" ? "rgba(245,158,11,0.03)" : "rgba(255,247,237,0.4)" : "inherit",
                            }}
                          >
                            {/* Collector Info */}
                            <TableCell>
                              <Stack direction="row" spacing={1.5} alignItems="center">
                                <Avatar
                                  sx={{
                                    width: 38,
                                    height: 38,
                                    bgcolor: colors.brand.primary,
                                    fontWeight: 800,
                                    fontSize: "0.85rem",
                                  }}
                                >
                                  {c.collector_name.charAt(0).toUpperCase()}
                                </Avatar>
                                <Box>
                                  <Typography variant="body2" fontWeight={800} color="text.primary">
                                    {c.collector_name}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    {c.collector_mobile}
                                  </Typography>
                                </Box>
                              </Stack>
                            </TableCell>

                            {/* Handover Status Chip */}
                            <TableCell align="center">
                              {renderHandoverStatusChip(c)}
                            </TableCell>

                            {/* Total Collected */}
                            <TableCell align="right">
                              <Typography variant="body1" fontWeight={800} color="text.primary">
                                ₹{c.total_amount.toLocaleString("en-IN")}
                              </Typography>
                            </TableCell>

                            {/* Cash in Hand (Due) */}
                            <TableCell align="right">
                              <Typography variant="body1" fontWeight={900} color={hasHandoverDue ? "warning.main" : "text.secondary"}>
                                ₹{cashInHand.toLocaleString("en-IN")}
                              </Typography>
                            </TableCell>

                            {/* Handed Over to Admin */}
                            <TableCell align="right">
                              <Typography variant="body1" fontWeight={800} color="success.main">
                                ₹{(c.total_cash_handed_over || 0).toLocaleString("en-IN")}
                              </Typography>
                            </TableCell>

                            {/* Online (UPI/Bank) */}
                            <TableCell align="right">
                              <Box sx={{ display: "inline-flex", flexDirection: "column", alignItems: "flex-end" }}>
                                <Typography variant="body1" fontWeight={800} color="info.main">
                                  ₹{c.online_amount.toLocaleString("en-IN")}
                                </Typography>
                                <Typography variant="caption" sx={{ fontSize: "0.68rem", color: "text.secondary" }}>
                                  {c.upi_amount > 0 ? `UPI: ₹${c.upi_amount.toLocaleString("en-IN")}` : ""}
                                </Typography>
                              </Box>
                            </TableCell>

                            {/* Receipts Count */}
                            <TableCell align="center">
                              <Chip
                                size="small"
                                label={`${c.receipts_count} ${isHindi ? "रसीदें" : "Receipts"}`}
                                variant="outlined"
                                sx={{ fontWeight: 700, fontSize: "0.75rem" }}
                              />
                            </TableCell>

                            {/* Actions */}
                            <TableCell align="center">
                              <Stack direction="row" spacing={1} justifyContent="center">
                                {c.collector_id && (
                                  <Tooltip
                                    title={
                                      hasHandoverDue
                                        ? (isHindi ? "समिति को रोकड़ जमा करें" : "Handover cash to Treasurer/Admin")
                                        : (isHindi ? "कोई रोकड़ शेष नहीं है (हिसाब चुकता)" : "All cash settled (₹0 in hand)")
                                    }
                                  >
                                    <span>
                                      <AppButton
                                        size="small"
                                        variant={hasHandoverDue ? "primary" : "secondary"}
                                        disabled={!hasHandoverDue}
                                        startIcon={<PaymentsIcon fontSize="small" />}
                                        onClick={() => openHandoverModal(c)}
                                        sx={{
                                          fontSize: "0.75rem",
                                          py: 0.5,
                                          px: 1.2,
                                          opacity: hasHandoverDue ? 1 : 0.6,
                                        }}
                                      >
                                        {hasHandoverDue
                                          ? (isHindi ? "रोकड़ जमा" : "Handover")
                                          : (isHindi ? "हिसाब चुकता" : "Settled")}
                                      </AppButton>
                                    </span>
                                  </Tooltip>
                                )}

                                <Tooltip title={isHindi ? "रसीदें देखें" : "View collection receipts"}>
                                  <AppButton
                                    size="small"
                                    variant="secondary"
                                    startIcon={<ReceiptLongIcon fontSize="small" />}
                                    onClick={() => {
                                      setSelectedCollector(c);
                                      setCollectorSearchQuery("");
                                    }}
                                    sx={{ fontSize: "0.75rem", py: 0.5, px: 1 }}
                                  >
                                    {isHindi ? "पर्ची" : "Slips"}
                                  </AppButton>
                                </Tooltip>
                              </Stack>
                            </TableCell>
                          </TableRow>
                        );
                      })}

                      {/* Grand Total Row */}
                      <TableRow
                        sx={{
                          backgroundColor: (theme) =>
                            theme.palette.mode === "dark" ? "rgba(230,81,0,0.15)" : "#FFF7ED",
                          borderTop: "2px solid",
                          borderColor: "primary.main",
                        }}
                      >
                        <TableCell colSpan={2} sx={{ fontWeight: 900, fontSize: "0.95rem" }}>
                          {isHindi ? "कुल योग व रोकड़ मिलान" : "TOTAL SETTLEMENT SUMMARY"}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 900, fontSize: "1.05rem", color: "primary.main" }}>
                          ₹{summary.total_amount.toLocaleString("en-IN")}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 900, fontSize: "1.05rem", color: "warning.main" }}>
                          ₹{(summary.total_cash_in_hand !== undefined ? summary.total_cash_in_hand : summary.cash_amount).toLocaleString("en-IN")}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 900, fontSize: "1.05rem", color: "success.main" }}>
                          ₹{(summary.total_cash_handed_over || 0).toLocaleString("en-IN")}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 900, fontSize: "1.05rem", color: "info.main" }}>
                          ₹{summary.online_amount.toLocaleString("en-IN")}
                        </TableCell>
                        <TableCell align="center" sx={{ fontWeight: 900 }}>
                          {summary.total_receipts}
                        </TableCell>
                        <TableCell align="center">—</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>

                {/* Mobile Responsive Cards View */}
                <Stack spacing={2} sx={{ display: { xs: "flex", md: "none" } }}>
                  {collectors.map((c, idx) => {
                    const cashInHand = c.cash_in_hand !== undefined ? c.cash_in_hand : (c.cash_amount || 0);
                    const hasHandoverDue = cashInHand > 0.001;

                    return (
                      <Paper
                        key={idx}
                        elevation={0}
                        sx={{
                          p: 2,
                          borderRadius: radius.sm,
                          border: "1.5px solid",
                          borderColor: hasHandoverDue ? "warning.main" : "divider",
                          backgroundColor: "background.paper",
                        }}
                      >
                        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                          <Stack direction="row" spacing={1.2} alignItems="center">
                            <Avatar sx={{ width: 34, height: 34, bgcolor: "primary.main", fontSize: "0.8rem", fontWeight: 800 }}>
                              {c.collector_name.charAt(0).toUpperCase()}
                            </Avatar>
                            <Box>
                              <Typography variant="body2" fontWeight={800} color="text.primary">
                                {c.collector_name}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {c.collector_mobile}
                              </Typography>
                            </Box>
                          </Stack>
                          {renderHandoverStatusChip(c)}
                        </Stack>

                        <Divider sx={{ my: 1 }} />

                        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1, my: 1.5 }}>
                          <Box sx={{ p: 1, borderRadius: "6px", backgroundColor: "action.hover" }}>
                            <Typography variant="caption" color="text.secondary" fontWeight={700} display="block">
                              {isHindi ? "कुल वसूली" : "Total"}
                            </Typography>
                            <Typography variant="subtitle2" fontWeight={900}>
                              ₹{c.total_amount.toLocaleString("en-IN")}
                            </Typography>
                          </Box>

                          <Box sx={{ p: 1, borderRadius: "6px", backgroundColor: hasHandoverDue ? "rgba(245,158,11,0.1)" : "action.hover" }}>
                            <Typography variant="caption" color={hasHandoverDue ? "warning.dark" : "text.secondary"} fontWeight={700} display="block">
                              🟠 {isHindi ? "हाथ में रोकड़" : "Cash in Hand"}
                            </Typography>
                            <Typography variant="subtitle2" fontWeight={900} color={hasHandoverDue ? "warning.main" : "text.primary"}>
                              ₹{cashInHand.toLocaleString("en-IN")}
                            </Typography>
                          </Box>

                          <Box sx={{ p: 1, borderRadius: "6px", backgroundColor: "rgba(16,185,129,0.1)" }}>
                            <Typography variant="caption" color="success.dark" fontWeight={700} display="block">
                              🟢 {isHindi ? "जमा रोकड़" : "Handed Over"}
                            </Typography>
                            <Typography variant="subtitle2" fontWeight={900} color="success.main">
                              ₹{(c.total_cash_handed_over || 0).toLocaleString("en-IN")}
                            </Typography>
                          </Box>

                          <Box sx={{ p: 1, borderRadius: "6px", backgroundColor: "rgba(2,132,199,0.1)" }}>
                            <Typography variant="caption" color="info.dark" fontWeight={700} display="block">
                              📱 {isHindi ? "ऑनलाइन" : "Online"}
                            </Typography>
                            <Typography variant="subtitle2" fontWeight={900} color="info.main">
                              ₹{c.online_amount.toLocaleString("en-IN")}
                            </Typography>
                          </Box>
                        </Box>

                        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                          {c.collector_id && (
                            <AppButton
                              fullWidth
                              size="small"
                              variant={hasHandoverDue ? "primary" : "secondary"}
                              disabled={!hasHandoverDue}
                              startIcon={<PaymentsIcon fontSize="small" />}
                              onClick={() => openHandoverModal(c)}
                              sx={{ opacity: hasHandoverDue ? 1 : 0.6 }}
                            >
                              {hasHandoverDue
                                ? (isHindi ? "रोकड़ जमा करें" : "Handover Cash")
                                : (isHindi ? "हिसाब चुकता (₹0 रोकड़)" : "Settled (₹0 Cash)")}
                            </AppButton>
                          )}

                          <AppButton
                            fullWidth
                            size="small"
                            variant="secondary"
                            startIcon={<ReceiptLongIcon fontSize="small" />}
                            onClick={() => {
                              setSelectedCollector(c);
                              setCollectorSearchQuery("");
                            }}
                          >
                            {c.receipts_count} {isHindi ? "पर्ची" : "Slips"}
                          </AppButton>
                        </Stack>
                      </Paper>
                    );
                  })}
                </Stack>
              </>
            )}
          </AppCard>

          {/* ── PAYMENT METHODS BREAKDOWN ── */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
              gap: 2,
              mb: 3.5,
            }}
          >
            {Object.entries(paymentMethods).map(([key, data]) => (
              <Paper
                key={key}
                elevation={0}
                sx={{
                  p: 2,
                  borderRadius: radius.sm,
                  border: "1px solid",
                  borderColor: "divider",
                  backgroundColor: "background.paper",
                }}
              >
                <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase">
                  {data.label}
                </Typography>
                <Typography variant="h6" fontWeight={800} color="text.primary" sx={{ my: 0.5 }}>
                  ₹{Number(data.amount || 0).toLocaleString("en-IN")}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {data.count || 0} {isHindi ? "लेनदेन" : "transactions"} (
                  {summary.total_amount > 0
                    ? `${Math.round(((data.amount || 0) / summary.total_amount) * 100)}%`
                    : "0%"}
                  )
                </Typography>
              </Paper>
            ))}
          </Box>

          {/* ── 4. DONOR COLLECTION STATEMENT (LATEST FIRST - DESC) ── */}
          <AppCard
            sx={{
              mb: 3.5,
              p: { xs: 2, sm: 2.5 },
            }}
          >
            {/* Header with Title, Count Summary & Action Buttons */}
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", sm: "center" }}
              spacing={2}
              sx={{ mb: 2.5 }}
            >
              <Box>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <ReceiptLongIcon color="primary" />
                  <Typography variant="h6" fontWeight={800} color="text.primary">
                    {isHindi ? "दानदाता संग्रह विवरणी (नवीनतम पहले)" : "Donor Collection Statement (Latest First)"}
                  </Typography>
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                  {dateFrom === dateTo
                    ? `${isHindi ? "तारीख" : "Date"}: ${dateFrom}`
                    : `${isHindi ? "अवधि" : "Period"}: ${dateFrom} ${isHindi ? "से" : "to"} ${dateTo}`}{" "}
                  • <strong>{filteredDonations.length}</strong> {isHindi ? "रसीदें" : "slips"} •{" "}
                  <strong>₹{filteredDonations.reduce((acc, curr) => acc + Number(curr.amount || 0), 0).toLocaleString("en-IN")}</strong>{" "}
                  {isHindi ? "कुल संग्रह" : "collected"}
                </Typography>
              </Box>

              <Stack direction="row" spacing={1} className="no-print" sx={{ width: { xs: "100%", sm: "auto" } }}>
                <AppButton
                  size="small"
                  variant="secondary"
                  disabled={downloadingPdf || loading}
                  startIcon={
                    downloadingPdf ? (
                      <CircularProgress size={16} color="inherit" />
                    ) : (
                      <PictureAsPdfIcon sx={{ color: "#EF4444" }} />
                    )
                  }
                  onClick={handleDownloadPdf}
                  sx={{ flex: { xs: 1, sm: "initial" } }}
                >
                  {downloadingPdf
                    ? (isHindi ? "तैयार हो रहा..." : "Generating...")
                    : (isHindi ? "PDF डाउनलोड" : "Download PDF")}
                </AppButton>
                <AppButton
                  size="small"
                  variant="secondary"
                  startIcon={<PrintIcon />}
                  onClick={handlePrint}
                  sx={{ flex: { xs: 1, sm: "initial" } }}
                >
                  {isHindi ? "प्रिंट विवरणी" : "Print Statement"}
                </AppButton>
              </Stack>
            </Stack>

            {/* Filter and Search Bar (Hidden on Print) */}
            <Stack
              className="no-print"
              direction={{ xs: "column", md: "row" }}
              spacing={1.5}
              alignItems={{ xs: "stretch", md: "center" }}
              justifyContent="space-between"
              sx={{
                mb: 2.5,
                p: 1.5,
                borderRadius: radius.sm,
                bgcolor: (theme) => (theme.palette.mode === "dark" ? "rgba(255,255,255,0.03)" : "grey.50"),
                border: "1px solid",
                borderColor: "divider",
              }}
            >
              {/* Search input */}
              <Box sx={{ flex: 1 }}>
                <AppInput
                  placeholder={
                    isHindi
                      ? "दानदाता नाम, मोबाइल, पता, रसीद क्र., कार्यकर्ता से खोजें..."
                      : "Search by donor name, phone, address, receipt #, collector..."
                  }
                  value={donorSearchQuery}
                  onChange={(e) => setDonorSearchQuery(e.target.value)}
                  startIcon={<SearchIcon fontSize="small" />}
                  size="small"
                  fullWidth
                />
              </Box>

              {/* Payment Mode filter chips */}
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                <Chip
                  size="small"
                  label={`${isHindi ? "सभी" : "All"} (${allDonations.length})`}
                  clickable
                  color={donorModeFilter === "all" ? "primary" : "default"}
                  variant={donorModeFilter === "all" ? "filled" : "outlined"}
                  onClick={() => setDonorModeFilter("all")}
                  sx={{ fontWeight: 700 }}
                />
                <Chip
                  size="small"
                  label={`${isHindi ? "रोकड़ (Cash)" : "Cash"} (${cashDonationsCount})`}
                  clickable
                  color={donorModeFilter === "cash" ? "success" : "default"}
                  variant={donorModeFilter === "cash" ? "filled" : "outlined"}
                  onClick={() => setDonorModeFilter("cash")}
                  sx={{ fontWeight: 700 }}
                />
                <Chip
                  size="small"
                  label={`${isHindi ? "ऑनलाइन (UPI/Bank)" : "Online"} (${onlineDonationsCount})`}
                  clickable
                  color={donorModeFilter === "online" ? "info" : "default"}
                  variant={donorModeFilter === "online" ? "filled" : "outlined"}
                  onClick={() => setDonorModeFilter("online")}
                  sx={{ fontWeight: 700 }}
                />
              </Stack>
            </Stack>

            {/* List / Table Content */}
            {filteredDonations.length === 0 ? (
              <Box sx={{ textAlign: "center", py: 5 }}>
                <ReceiptLongIcon sx={{ fontSize: 44, color: "text.disabled", mb: 1 }} />
                <Typography variant="body2" color="text.secondary" fontWeight={600}>
                  {donorSearchQuery || donorModeFilter !== "all"
                    ? (isHindi ? "दिए गए फ़िल्टर के अनुसार कोई रसीद नहीं मिली।" : "No receipts found matching the filter criteria.")
                    : (isHindi ? "इस चयनित अवधि में कोई चंदा संग्रह दर्ज नहीं हुआ है।" : "No donation collections recorded for this period.")}
                </Typography>
              </Box>
            ) : (
              <>
                {/* ── DESKTOP TABLE VIEW (≥ 900px, and ALWAYS in Print) ── */}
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
                      maxHeight: { xs: "none", md: 540 },
                    }}
                  >
                    <Table stickyHeader size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 800, width: "4%" }}>#</TableCell>
                          <TableCell sx={{ fontWeight: 800, width: "13%" }}>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                              <AccessTimeIcon sx={{ fontSize: 15 }} />
                              <span>{isHindi ? "समय व दिनांक" : "Time & Date"}</span>
                            </Box>
                          </TableCell>
                          <TableCell sx={{ fontWeight: 800, width: "13%" }}>
                            {isHindi ? "रसीद क्र." : "Receipt #"}
                          </TableCell>
                          <TableCell sx={{ fontWeight: 800, width: "26%" }}>
                            {isHindi ? "दानदाता / परिवार" : "Donor / Household"}
                          </TableCell>
                          <TableCell sx={{ fontWeight: 800, width: "14%" }}>
                            {isHindi ? "आयोजन" : "Event"}
                          </TableCell>
                          <TableCell sx={{ fontWeight: 800, width: "10%" }} align="center">
                            {isHindi ? "माध्यम" : "Mode"}
                          </TableCell>
                          <TableCell sx={{ fontWeight: 800, width: "12%" }} align="right">
                            {isHindi ? "राशि (₹)" : "Amount (₹)"}
                          </TableCell>
                          <TableCell sx={{ fontWeight: 800, width: "12%" }}>
                            {isHindi ? "कार्यकर्ता" : "Collector"}
                          </TableCell>
                          <TableCell className="no-print" sx={{ fontWeight: 800, width: "6%" }} align="center">
                            {isHindi ? "पर्ची" : "Slip"}
                          </TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {filteredDonations.map((d, index) => {
                          const dt = formatPaymentDateTime(d.payment_date || d.created_at);
                          const isCash = d.payment_method === "cash";

                          return (
                            <TableRow key={d.payment_id || d.id} hover>
                              <TableCell sx={{ color: "text.secondary", fontWeight: 700 }}>
                                {index + 1}
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" fontWeight={700} color="text.primary">
                                  {dt.time}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {dt.date}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" fontWeight={800} color="primary.main">
                                  {d.receipt_number || `#${d.id}`}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" fontWeight={700} color="text.primary">
                                  {d.donor_name || d.household?.name || "General Donor"}
                                </Typography>
                                {(d.donor_mobile || d.donor_address) && (
                                  <Typography variant="caption" color="text.secondary" display="block">
                                    {[d.donor_mobile, d.donor_address].filter(Boolean).join(" • ")}
                                  </Typography>
                                )}
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" color="text.secondary">
                                  {d.event_name || "—"}
                                </Typography>
                              </TableCell>
                              <TableCell align="center">
                                <Chip
                                  size="small"
                                  label={isCash ? "CASH" : (d.payment_method ? d.payment_method.toUpperCase() : "ONLINE")}
                                  sx={{
                                    height: 22,
                                    fontSize: "0.68rem",
                                    fontWeight: 800,
                                    bgcolor: isCash
                                      ? (theme) => (theme.palette.mode === "dark" ? "rgba(34, 197, 94, 0.2)" : "#DCFCE7")
                                      : (theme) => (theme.palette.mode === "dark" ? "rgba(14, 165, 233, 0.2)" : "#E0F2FE"),
                                    color: isCash ? "#15803D" : "#0369A1",
                                    border: "1px solid",
                                    borderColor: isCash ? "#86EFAC" : "#7DD3FC",
                                  }}
                                />
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="body2" fontWeight={900} color="success.main">
                                  ₹{Number(d.amount).toLocaleString("en-IN")}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Typography variant="caption" fontWeight={700} color="text.primary">
                                  {d.collector_name || "—"}
                                </Typography>
                              </TableCell>
                              <TableCell className="no-print" align="center">
                                <Tooltip title={isHindi ? "रसीद पर्ची देखें" : "View Receipt Slip"}>
                                  <IconButton
                                    size="small"
                                    component={Link}
                                    to={`/donations/${d.donation_id || d.id}`}
                                    target="_blank"
                                    color="primary"
                                  >
                                    <OpenInNewIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>

                {/* ── MOBILE CARD VIEW (< 900px, hidden on print) ── */}
                <Box
                  sx={{
                    display: { xs: "block", md: "none" },
                    "@media print": { display: "none !important" },
                  }}
                >
                  <Stack spacing={1.5}>
                    {filteredDonations.map((d) => {
                      const dt = formatPaymentDateTime(d.payment_date || d.created_at);
                      const isCash = d.payment_method === "cash";

                      return (
                        <Paper
                          key={d.payment_id || d.id}
                          elevation={0}
                          sx={{
                            p: 2,
                            borderRadius: radius.sm,
                            border: "1px solid",
                            borderColor: "divider",
                            backgroundColor: "background.paper",
                          }}
                        >
                          {/* Card Top: Receipt #, Time & Mode */}
                          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                            <Stack direction="row" alignItems="center" spacing={1}>
                              <Typography variant="caption" fontWeight={800} color="primary.main">
                                {d.receipt_number || `#${d.id}`}
                              </Typography>
                              <Chip
                                size="small"
                                label={isCash ? "CASH" : (d.payment_method ? d.payment_method.toUpperCase() : "ONLINE")}
                                sx={{
                                  height: 20,
                                  fontSize: "0.65rem",
                                  fontWeight: 800,
                                  bgcolor: isCash ? "#DCFCE7" : "#E0F2FE",
                                  color: isCash ? "#15803D" : "#0369A1",
                                }}
                              />
                            </Stack>
                            <Stack direction="row" alignItems="center" spacing={0.5}>
                              <AccessTimeIcon sx={{ fontSize: 13, color: "text.secondary" }} />
                              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                {dt.time}
                              </Typography>
                            </Stack>
                          </Stack>

                          {/* Card Middle: Donor Name & Details */}
                          <Box sx={{ my: 1 }}>
                            <Typography variant="subtitle2" fontWeight={800} color="text.primary">
                              {d.donor_name || d.household?.name || "General Donor"}
                            </Typography>
                            {(d.donor_mobile || d.donor_address) && (
                              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.25 }}>
                                {[d.donor_mobile, d.donor_address].filter(Boolean).join(" • ")}
                              </Typography>
                            )}
                            {d.event_name && (
                              <Typography variant="caption" color="text.secondary" display="block">
                                {isHindi ? "आयोजन:" : "Event:"} {d.event_name}
                              </Typography>
                            )}
                            {d.collector_name && (
                              <Typography variant="caption" color="text.secondary" display="block">
                                {isHindi ? "कार्यकर्ता:" : "Collector:"} <strong>{d.collector_name}</strong>
                              </Typography>
                            )}
                          </Box>

                          <Divider sx={{ my: 1 }} />

                          {/* Card Bottom: Amount & View Action */}
                          <Stack direction="row" justifyContent="space-between" alignItems="center">
                            <Box>
                              <Typography variant="caption" color="text.secondary">
                                {isHindi ? "जमा राशि" : "Amount Paid"}
                              </Typography>
                              <Typography variant="h6" fontWeight={900} color="success.main" sx={{ lineHeight: 1.2 }}>
                                ₹{Number(d.amount).toLocaleString("en-IN")}
                              </Typography>
                            </Box>

                            <AppButton
                              size="small"
                              variant="secondary"
                              component={Link}
                              to={`/donations/${d.donation_id || d.id}`}
                              target="_blank"
                              endIcon={<OpenInNewIcon fontSize="small" />}
                            >
                              {isHindi ? "रसीद देखें" : "View Slip"}
                            </AppButton>
                          </Stack>
                        </Paper>
                      );
                    })}
                  </Stack>
                </Box>
              </>
            )}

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
                      {isHindi ? "कोषाध्यक्ष / प्राप्तकर्ता" : "Treasurer / Cashier"}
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
                      {isHindi ? "अध्यक्ष" : "President"}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </Box>
          </AppCard>
        </>
      )}

      {/* ── 1. RECORD CASH HANDOVER MODAL ── */}
      <Dialog
        open={handoverModalOpen}
        onClose={() => !handoverSubmitting && setHandoverModalOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <form onSubmit={handleHandoverSubmit}>
          <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", pb: 1 }}>
            <Box>
              <Typography variant="h6" fontWeight={800} color="text.primary">
                {t("daily_collection.handover_modal_title", "Record Cash Handover to Admin")}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {t("daily_collection.handover_modal_subtitle", "Transfer physical cash from field collector to treasurer/admin")}
              </Typography>
            </Box>
            <IconButton size="small" onClick={() => setHandoverModalOpen(false)} disabled={handoverSubmitting}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </DialogTitle>

          <Divider />

          <DialogContent sx={{ pt: 2.5 }}>
            <Stack spacing={2.5}>
              {/* Collector Details Card */}
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  borderRadius: radius.sm,
                  border: "1.5px solid",
                  borderColor: "primary.main",
                  backgroundColor: (theme) => theme.palette.mode === "dark" ? "rgba(230,81,0,0.1)" : "#FFF7ED",
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography variant="caption" fontWeight={800} color="primary.dark" textTransform="uppercase">
                      {isHindi ? "कार्यकर्ता / संग्राहक" : "Field Collector"}
                    </Typography>
                    <Typography variant="h6" fontWeight={800} color="text.primary">
                      {handoverCollector?.collector_name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {handoverCollector?.collector_mobile}
                    </Typography>
                  </Box>

                  <Box sx={{ textAlign: "right" }}>
                    <Typography variant="caption" color="text.secondary" fontWeight={700}>
                      {isHindi ? "वर्तमान हाथ में रोकड़" : "Available in Hand"}
                    </Typography>
                    <Typography variant="h5" fontWeight={900} color="warning.main">
                      ₹{((handoverCollector?.cash_in_hand !== undefined ? handoverCollector?.cash_in_hand : handoverCollector?.cash_amount) || 0).toLocaleString("en-IN")}
                    </Typography>
                  </Box>
                </Stack>
              </Paper>

              {/* Handover Amount Input */}
              <Box>
                <AppInput
                  label={t("daily_collection.handover_amount", "Handover Amount (₹)")}
                  type="number"
                  required
                  fullWidth
                  value={handoverForm.amount}
                  onChange={(e) => setHandoverForm({ ...handoverForm, amount: e.target.value })}
                  startIcon={<CurrencyRupeeIcon fontSize="small" />}
                  placeholder="e.g. 15000"
                  helperText={
                    <Box component="span" sx={{ display: "flex", justifyContent: "space-between", mt: 0.5 }}>
                      <span>{isHindi ? "राशि आंशिक या पूर्ण हो सकती है" : "Amount can be partial or full"}</span>
                      <Box
                        component="span"
                        onClick={() => {
                          const maxAmount =
                            handoverCollector?.cash_in_hand !== undefined
                              ? handoverCollector?.cash_in_hand
                              : handoverCollector?.cash_amount || 0;
                          setHandoverForm({ ...handoverForm, amount: String(maxAmount) });
                        }}
                        sx={{ color: "primary.main", cursor: "pointer", fontWeight: 700 }}
                      >
                        {isHindi ? "पूरा भरें" : "Fill Full Amount"}
                      </Box>
                    </Box>
                  }
                />
              </Box>

              {/* Received By (Admin / Treasurer) */}
              <AppInput
                select
                label={t("daily_collection.received_by", "Received By (Admin / Treasurer)")}
                value={handoverForm.received_by}
                onChange={(e) => setHandoverForm({ ...handoverForm, received_by: e.target.value })}
                fullWidth
              >
                <MenuItem value="">
                  <em>{isHindi ? "समिति कोषाध्यक्ष / अध्यक्ष चुनें" : "Select Admin / Treasurer"}</em>
                </MenuItem>
                {users.map((u) => {
                  const roleLabel =
                    u.role === "super_admin"
                      ? (isHindi ? "मुख्य व्यवस्थापक (Super Admin)" : "Super Admin")
                      : u.role === "admin"
                      ? (isHindi ? "व्यवस्थापक (Admin)" : "Admin")
                      : u.role === "treasurer"
                      ? (isHindi ? "कोषाध्यक्ष (Treasurer)" : "Treasurer")
                      : (isHindi ? "कार्यकर्ता (Volunteer)" : u.role || "Member");

                  return (
                    <MenuItem key={u.id} value={String(u.id)}>
                      {u.name} — {roleLabel}
                    </MenuItem>
                  );
                })}
              </AppInput>

              {/* Date & Time */}
              <AppInput
                type="datetime-local"
                label={t("daily_collection.handover_date", "Handover Date & Time")}
                value={handoverForm.handover_date}
                onChange={(e) => setHandoverForm({ ...handoverForm, handover_date: e.target.value })}
                fullWidth
                InputLabelProps={{ shrink: true }}
              />

              {/* Notes / Remarks */}
              <AppInput
                label={isHindi ? "विवरण / टिप्पणी (वैकल्पिक)" : "Notes / Remarks (Optional)"}
                multiline
                rows={2}
                value={handoverForm.notes}
                onChange={(e) => setHandoverForm({ ...handoverForm, notes: e.target.value })}
                placeholder={isHindi ? "जैसे: शाम की बैठक में रोकड़ प्राप्त हुई" : "e.g. Received cash at evening committee meeting"}
                fullWidth
              />
            </Stack>
          </DialogContent>

          <DialogActions sx={{ p: 2.5, pt: 1 }}>
            <AppButton variant="secondary" onClick={() => setHandoverModalOpen(false)} disabled={handoverSubmitting}>
              {t("common.cancel", "Cancel")}
            </AppButton>
            <AppButton
              type="submit"
              variant="primary"
              disabled={handoverSubmitting}
              startIcon={handoverSubmitting ? <CircularProgress size={18} color="inherit" /> : <FactCheckIcon />}
            >
              {handoverSubmitting ? (isHindi ? "दर्ज हो रहा है..." : "Saving...") : (isHindi ? "रोकड़ सुपुर्दगी दर्ज करें" : "Record Handover")}
            </AppButton>
          </DialogActions>
        </form>
      </Dialog>

      {/* ── 2. ALL HANDOVERS HISTORY MODAL ── */}
      <Dialog
        open={allHandoversModalOpen}
        onClose={() => setAllHandoversModalOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", pb: 1.5 }}>
          <Box>
            <Typography variant="h6" fontWeight={800} color="text.primary">
              {t("daily_collection.handover_history", "Handover History & Log")}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {isHindi ? "कार्यकर्ताओं द्वारा समिति को की गई सभी रोकड़ सुपुर्दगी की सूची" : "Complete audit ledger of physical cash handovers from collectors to admin"}
            </Typography>
          </Box>
          <IconButton size="small" onClick={() => setAllHandoversModalOpen(false)}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ pt: 2 }}>
          {handoversLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
              <CircularProgress size={36} />
            </Box>
          ) : handoversList.length === 0 ? (
            <Box sx={{ textAlign: "center", py: 6 }}>
              <FactCheckIcon sx={{ fontSize: 48, color: "text.disabled", mb: 1 }} />
              <Typography variant="body1" fontWeight={700} color="text.secondary">
                {isHindi ? "अभी तक कोई रोकड़ सुपुर्दगी दर्ज नहीं हुई है" : "No cash handovers recorded yet"}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {isHindi ? "कार्यकर्ता से रोकड़ लेते समय 'रोकड़ जमा करें' बटन दबाएं।" : "Click 'Handover Cash' on any collector card when collecting physical cash."}
              </Typography>
            </Box>
          ) : (
            <TableContainer component={Paper} elevation={0} sx={{ border: "1px solid", borderColor: "divider", maxHeight: 440 }}>
              <Table stickyHeader size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 800 }}>{isHindi ? "रसीद क्र." : "Voucher #"}</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>{isHindi ? "कार्यकर्ता" : "Collector"}</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>{isHindi ? "प्राप्तकर्ता (समिति)" : "Received By"}</TableCell>
                    <TableCell sx={{ fontWeight: 800 }} align="right">{isHindi ? "जमा राशि" : "Amount"}</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>{isHindi ? "दिनांक व समय" : "Date & Time"}</TableCell>
                    <TableCell sx={{ fontWeight: 800 }} align="center">{isHindi ? "पावती" : "Slip"}</TableCell>
                    {isSuperAdmin && (
                      <TableCell sx={{ fontWeight: 800 }} align="center">{isHindi ? "हटाएं" : "Action"}</TableCell>
                    )}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {handoversList.map((h) => (
                    <TableRow key={h.id} hover>
                      <TableCell sx={{ fontWeight: 800, color: "primary.main" }}>
                        {h.reference_number || `HND-#${h.id}`}
                      </TableCell>

                      <TableCell sx={{ fontWeight: 700 }}>
                        {h.collector?.name || "Volunteer"}
                      </TableCell>

                      <TableCell>
                        <Chip
                          size="small"
                          label={h.receiver?.name || "Treasurer / Admin"}
                          sx={{ height: 22, fontSize: "0.72rem", fontWeight: 700 }}
                        />
                      </TableCell>

                      <TableCell align="right" sx={{ fontWeight: 900, color: "success.main" }}>
                        ₹{Number(h.amount).toLocaleString("en-IN")}
                      </TableCell>

                      <TableCell sx={{ fontSize: "0.78rem", color: "text.secondary" }}>
                        {h.handover_date ? new Date(h.handover_date).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" }) : "—"}
                      </TableCell>

                      <TableCell align="center">
                        <Tooltip title={isHindi ? "WhatsApp पर पावती साझा करें" : "Share WhatsApp Handover Slip"}>
                          <IconButton
                            size="small"
                            onClick={() => shareHandoverSlipWhatsApp(h, h.collector?.name)}
                            sx={{ color: "#25D366" }}
                          >
                            <WhatsAppIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>

                      {isSuperAdmin && (
                        <TableCell align="center">
                          <Tooltip title={isHindi ? "रोकड़ सुपुर्दगी रिकॉर्ड हटाएं" : "Delete Handover Record"}>
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => handleDeleteHandover(h.id)}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <AppButton variant="secondary" onClick={() => setAllHandoversModalOpen(false)}>
            {t("common.close", "Close")}
          </AppButton>
        </DialogActions>
      </Dialog>

      {/* ── 3. COLLECTOR RECEIPTS DRILL-DOWN MODAL ── */}
      <Dialog
        open={Boolean(selectedCollector)}
        onClose={() => setSelectedCollector(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", pb: 1.5 }}>
          <Box>
            <Typography variant="h6" fontWeight={800} color="text.primary">
              {isHindi ? `${selectedCollector?.collector_name} द्वारा काटी गई रसीदें` : `Receipts by ${selectedCollector?.collector_name}`}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Total: ₹{selectedCollector?.total_amount?.toLocaleString("en-IN")} (Cash: ₹
              {selectedCollector?.cash_amount?.toLocaleString("en-IN")} | Online: ₹
              {selectedCollector?.online_amount?.toLocaleString("en-IN")})
            </Typography>
          </Box>
          <IconButton size="small" onClick={() => setSelectedCollector(null)}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ pt: 2 }}>
          {/* Search inside modal */}
          <AppInput
            placeholder={isHindi ? "दानदाता का नाम, मोबाइल या रसीद नंबर से खोजें..." : "Search by Donor Name, Phone, or Receipt No..."}
            value={collectorSearchQuery}
            onChange={(e) => setCollectorSearchQuery(e.target.value)}
            startIcon={<SearchIcon fontSize="small" />}
            size="small"
            sx={{ mb: 2 }}
          />

          {modalDonations.length === 0 ? (
            <Box sx={{ textAlign: "center", py: 4 }}>
              <Typography variant="body2" color="text.secondary">
                {isHindi ? "कोई रसीद नहीं मिली।" : "No matching receipts found."}
              </Typography>
            </Box>
          ) : (
            <TableContainer component={Paper} elevation={0} sx={{ border: "1px solid", borderColor: "divider", maxHeight: 420 }}>
              <Table stickyHeader size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 800 }}>{isHindi ? "रसीद #" : "Receipt #"}</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>{isHindi ? "दानदाता / परिवार" : "Donor / Household"}</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>{isHindi ? "आयोजन" : "Event"}</TableCell>
                    <TableCell sx={{ fontWeight: 800 }} align="right">{isHindi ? "राशि" : "Amount"}</TableCell>
                    <TableCell sx={{ fontWeight: 800 }} align="center">{isHindi ? "माध्यम" : "Mode"}</TableCell>
                    <TableCell sx={{ fontWeight: 800 }} align="center">{isHindi ? "रसीद" : "Action"}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {modalDonations.map((d) => (
                    <TableRow key={d.id} hover>
                      <TableCell sx={{ fontWeight: 700 }}>
                        <Typography variant="body2" fontWeight={800} color="primary.main">
                          {d.receipt_number || `#${d.id}`}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {d.donated_at ? new Date(d.donated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "—"}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" fontWeight={700} color="text.primary">
                          {d.household?.name || d.household?.head_name || d.donor_name || (d.household_id ? `Household #${d.household_id}` : "General Donor")}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                          {[d.household?.mobile || d.donor_phone, d.household?.address || d.household?.city].filter(Boolean).join(" • ") || "—"}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Typography variant="caption" color="text.secondary">
                          {d.event?.name || "—"}
                        </Typography>
                      </TableCell>

                      <TableCell align="right">
                        <Typography variant="body2" fontWeight={800}>
                          ₹{Number(d.amount).toLocaleString("en-IN")}
                        </Typography>
                      </TableCell>

                      <TableCell align="center">
                        <Chip
                          size="small"
                          label={d.payment_method?.toUpperCase()}
                          color={d.payment_method === "cash" ? "success" : "info"}
                          sx={{ height: 20, fontSize: "0.68rem", fontWeight: 700 }}
                        />
                      </TableCell>

                      <TableCell align="center">
                        <Tooltip title={isHindi ? "रसीद पर्ची देखें" : "View Receipt Slip"}>
                          <IconButton
                            size="small"
                            component={Link}
                            to={`/donations/${d.id}`}
                            target="_blank"
                            color="primary"
                          >
                            <OpenInNewIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <AppButton variant="secondary" onClick={() => setSelectedCollector(null)}>
            {t("common.close", "Close")}
          </AppButton>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

