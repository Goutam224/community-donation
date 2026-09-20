import { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Grid,
  MenuItem,
  Stack,
  Typography,
  Chip,
  Divider,
  Skeleton,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Checkbox,
  alpha,
  useTheme,
  Button,
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemButton,
  ListItemAvatar,
  ListItemText,
  Avatar,
  IconButton,
  CircularProgress,
} from "@mui/material";
import PhoneIcon from "@mui/icons-material/Phone";
import PersonIcon from "@mui/icons-material/Person";
import VolunteerActivismIcon from "@mui/icons-material/VolunteerActivism";
import EventIcon from "@mui/icons-material/Event";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import PaymentsIcon from "@mui/icons-material/Payments";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import NotesIcon from "@mui/icons-material/Notes";
import SaveIcon from "@mui/icons-material/Save";
import CloseIcon from "@mui/icons-material/Close";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import HistoryIcon from "@mui/icons-material/History";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import SearchIcon from "@mui/icons-material/Search";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import CheckIcon from "@mui/icons-material/Check";
import toast from "react-hot-toast";

import api from "../../api/axios";
import { getEventsApi } from "../../services/eventService";
import { createDonationApi } from "../../services/donationService";
import PageHeader from "../../components/common/PageHeader";
import AppCard from "../../components/common/AppCard";
import AppInput from "../../components/common/AppInput";
import AppButton from "../../components/common/AppButton";
import { useLanguage } from "../../context/LanguageContext";

/* ─── small helpers ─────────────────────────────────────────────────────── */
const fmtCurrency = (v) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(v ?? 0);

const fmtDate = (d) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const paymentLabel = (m) =>
  ({ cash: "Cash", upi: "UPI", bank_transfer: "Bank Transfer", other: "Other" }[m] || m || "—");

const paymentColor = (m) =>
  ({ cash: "success", upi: "primary", bank_transfer: "info", other: "default" }[m] || "default");

const nowLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

/* ─── StatPill ─────────────────────────────────────────────────────────── */
function StatPill({ label, value, color = "primary" }) {
  const theme = useTheme();
  const bg = theme.palette[color]?.main ?? theme.palette.primary.main;
  return (
    <Box
      sx={{
        flex: "1 1 auto",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        px: 1.5,
        py: 1.2,
        borderRadius: 3,
        bgcolor: alpha(bg, 0.08),
        border: "1px solid",
        borderColor: alpha(bg, 0.2),
        minWidth: 80,
      }}
    >
      <Typography variant="subtitle2" fontWeight={800} color={`${color}.main`} noWrap>
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary" fontWeight={500} sx={{ whiteSpace: "nowrap" }}>
        {label}
      </Typography>
    </Box>
  );
}

/* ─── DonorCard ─────────────────────────────────────────────────────────── */
function DonorCard({ donor, onReset, isHindi }) {
  const theme = useTheme();
  const household = donor?.household || donor;
  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 3,
        border: "1.5px solid",
        borderColor: "success.main",
        bgcolor: alpha(theme.palette.success.main, 0.04),
      }}
    >
      {/* avatar + name row */}
      <Stack direction="row" spacing={1.5} alignItems="center" mb={1.5}>
        <Box
          sx={{
            width: 42,
            height: 42,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
            fontWeight: 800,
            fontSize: "1.1rem",
            flexShrink: 0,
          }}
        >
          {household?.name?.charAt(0)?.toUpperCase() || "?"}
        </Box>

        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="subtitle2" fontWeight={800} noWrap>
            {household?.name || ""}
          </Typography>

          <Typography variant="caption" color="text.secondary" noWrap>
            {household?.mobile ? `📞 ${household.mobile}` : (isHindi ? "फ़ोन नंबर नहीं" : "No phone number")}
            {household?.address ? ` · 📍 ${household.address}` : ""}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} alignItems="center">
          <Chip
            label={isHindi ? "सत्यापित" : "Found"}
            size="small"
            color="success"
            icon={<CheckCircleIcon />}
            sx={{ fontWeight: 700, flexShrink: 0 }}
          />
          {onReset && (
            <Button
              size="small"
              variant="outlined"
              color="primary"
              onClick={onReset}
              startIcon={<RestartAltIcon fontSize="small" />}
              sx={{
                fontSize: "0.72rem",
                fontWeight: 700,
                py: 0.2,
                px: 1,
                borderRadius: 2,
                textTransform: "none",
              }}
            >
              {isHindi ? "बदलें" : "Change"}
            </Button>
          )}
        </Stack>
      </Stack>

      {/* stats row */}
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
        <StatPill
          label={isHindi ? "कुल दान" : "Total Donated"}
          value={fmtCurrency(donor?.total_donated ?? 0)}
          color="primary"
        />

        <StatPill
          label={isHindi ? "दान संख्या" : "Donations"}
          value={donor?.donation_count ?? 0}
          color="secondary"
        />

        <StatPill
          label={isHindi ? "अंतिम दान" : "Last On"}
          value={fmtDate(donor?.last_donation?.donated_at)}
          color="info"
        />
      </Stack>
    </Box>
  );
}

/* ─── DonorCardSkeleton ─────────────────────────────────────────────────── */
function DonorCardSkeleton() {
  return (
    <Box sx={{ p: 2, borderRadius: 3, border: "1px solid", borderColor: "divider" }}>
      <Stack direction="row" spacing={1.5} alignItems="center" mb={1.5}>
        <Skeleton variant="circular" width={42} height={42} />
        <Box flexGrow={1}>
          <Skeleton width="55%" height={20} />
          <Skeleton width="38%" height={14} />
        </Box>
      </Stack>
      <Stack direction="row" spacing={1}>
        {[1, 2, 3].map((k) => (
          <Skeleton key={k} variant="rounded" sx={{ flex: 1, height: 48, borderRadius: 3 }} />
        ))}
      </Stack>
    </Box>
  );
}

/* ─── NameSearchSkeleton ─────────────────────────────────────────────────── */
function NameSearchSkeleton() {
  return (
    <Stack spacing={1} sx={{ mt: 1 }}>
      {[1, 2].map((k) => (
        <Box
          key={k}
          sx={{
            p: 1.5,
            borderRadius: 2.5,
            border: "1px solid",
            borderColor: "divider",
            bgcolor: "background.paper",
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Skeleton variant="circular" width={38} height={38} />
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Skeleton width="45%" height={18} sx={{ mb: 0.5 }} />
              <Skeleton width="65%" height={14} sx={{ mb: 0.5 }} />
              <Skeleton width="32%" height={14} />
            </Box>
            <Skeleton variant="rounded" width={60} height={28} sx={{ borderRadius: 2 }} />
          </Stack>
        </Box>
      ))}
    </Stack>
  );
}

/* ─── RecentDonationsTable ──────────────────────────────────────────────── */
function RecentDonationsTable({ donations = [] }) {
  if (!donations.length) {
    return (
      <Typography variant="body2" color="text.secondary" textAlign="center" py={3}>
        No previous donations found.
      </Typography>
    );
  }
  return (
    <TableContainer sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider", overflowX: "auto" }}>
      <Table size="small" sx={{ minWidth: 320 }}>
        <TableHead>
          <TableRow sx={{ bgcolor: "action.hover" }}>
            {["Date", "Event", "Amount", "Method"].map((h) => (
              <TableCell key={h} sx={{ fontWeight: 700, fontSize: "0.78rem", py: 1, whiteSpace: "nowrap" }}>
                {h}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {donations.slice(0, 5).map((d, i) => (
            <TableRow key={d.id ?? i} hover>
              <TableCell sx={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}>{fmtDate(d.donated_at)}</TableCell>
              <TableCell sx={{ fontSize: "0.8rem", maxWidth: 100, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {d.event?.name || "—"}
              </TableCell>
              <TableCell sx={{ fontSize: "0.8rem", fontWeight: 700, color: "success.main", whiteSpace: "nowrap" }}>
                {fmtCurrency(d.amount)}
              </TableCell>
              <TableCell>
                <Chip
                  label={paymentLabel(d.payment_method)}
                  size="small"
                  color={paymentColor(d.payment_method)}
                  variant="outlined"
                  sx={{ fontSize: "0.72rem", fontWeight: 600, height: 20 }}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

/* ─── AutoEventBadge ────────────────────────────────────────────────────── */
function AutoEventBadge({ event }) {
  const theme = useTheme();
  return (
    <Box
      sx={{
        p: 1.8,
        borderRadius: 3,
        border: "1.5px solid",
        borderColor: "primary.main",
        bgcolor: alpha(theme.palette.primary.main, 0.05),
        display: "flex",
        alignItems: "center",
        gap: 1.5,
      }}
    >
      <Box
        sx={{
          width: 36,
          height: 36,
          borderRadius: 2,
          bgcolor: alpha(theme.palette.primary.main, 0.12),
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <EventIcon color="primary" fontSize="small" />
      </Box>
      <Box flexGrow={1} minWidth={0}>
        <Typography variant="caption" color="primary.main" fontWeight={700} sx={{ letterSpacing: 0.3 }}>
          EVENT · AUTO-SELECTED
        </Typography>
        <Typography variant="body2" fontWeight={700} noWrap>
          {event.name}
        </Typography>
      </Box>
      <Chip label="Active" color="success" size="small" sx={{ fontWeight: 600 }} />
    </Box>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN PAGE
════════════════════════════════════════════════════════════════════════════ */
export default function DonationCreate() {
  const navigate = useNavigate();
  const { t, isHindi } = useLanguage();

  /* lookup mode: 'mobile' | 'name' */
  const [lookupMode, setLookupMode] = useState("mobile");
  const [mobile, setMobile] = useState("");
  const [noPhone, setNoPhone] = useState(false);
  const [searchState, setSearchState] = useState("idle"); // idle | searching | found | not_found
  const [donor, setDonor] = useState(null);
  const [selectedHouseholdId, setSelectedHouseholdId] = useState(null);
  const [createNewHousehold, setCreateNewHousehold] = useState(false);
  const [nameSearchQuery, setNameSearchQuery] = useState("");
  const [nameSearchResults, setNameSearchResults] = useState([]);
  const [isSearchingName, setIsSearchingName] = useState(false);
  const [recentDonations, setRecentDonations] = useState([]);

  const debounceRef = useRef(null);
  const nameSearchDebounceRef = useRef(null);
  const nameInputRef = useRef(null);

  const handleResetLookup = () => {
    setDonor(null);
    setSelectedHouseholdId(null);
    setCreateNewHousehold(false);
    setMobile("");
    setName("");
    setNameSearchQuery("");
    setNameSearchResults([]);
    setRecentDonations([]);
    setSearchState("idle");
    setNoPhone(false);
    setErrors({});
  };

  const handleToggleNoPhone = (checked) => {
    setNoPhone(checked);
    if (checked) {
      setMobile("");
      if (!selectedHouseholdId) {
        setDonor(null);
        setRecentDonations([]);
        setSearchState("not_found");
      }
      setErrors((prev) => {
        const next = { ...prev };
        delete next.mobile;
        return next;
      });
      setTimeout(() => {
        nameInputRef.current?.focus();
      }, 50);
    } else {
      if (searchState !== "found") {
        setSearchState("idle");
        setName("");
      }
    }
  };

  /* events */
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [singleEvent, setSingleEvent] = useState(null); // set when only 1 (active) event exists

  /* form values */
  const [name, setName] = useState("");
  const [eventId, setEventId] = useState("");
  const [amount, setAmount] = useState(""); // Total Pledged / Committed amount
  const [paymentMode, setPaymentMode] = useState("full"); // full | partial | unpaid
  const [paidNow, setPaidNow] = useState(""); // Amount paid right now
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [donatedAt, setDonatedAt] = useState(nowLocal());
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Auto-sync paidNow when paymentMode changes or amount changes
  useEffect(() => {
    if (paymentMode === "full") {
      setPaidNow(amount);
    } else if (paymentMode === "unpaid") {
      setPaidNow("0");
    }
  }, [amount, paymentMode]);

  /* ── load events ── */
  useEffect(() => {
    (async () => {
      setEventsLoading(true);
      try {
        const res = await getEventsApi();
        const arr = res?.data?.data ?? [];
        setEvents(arr);

        // find active events
        const active = arr.filter((e) => e.status === "active" || e.is_active);
        const pool = active.length > 0 ? active : arr;

        if (pool.length === 1) {
          setSingleEvent(pool[0]);
          setEventId(String(pool[0].id));
        }
      } catch (e) {
        console.error(e);
        toast.error("Could not load events");
      } finally {
        setEventsLoading(false);
      }
    })();
  }, []);

  /* ── mobile lookup ── */
  const lookupMobile = useCallback(async (num) => {
    setSearchState("searching");
    try {
      const res = await api.get("/households/search/mobile", { params: { mobile: num } });
      const payload = res.data?.data ?? res.data;
      const found =
        payload &&
        typeof payload === "object" &&
        !Array.isArray(payload) &&
        res.data?.success !== false;

      if (found) {
        setDonor(payload);
        setSelectedHouseholdId(payload.household?.id ?? payload.id);
        setCreateNewHousehold(false);
        setRecentDonations(payload.recent_donations ?? []);
        setName(payload.household?.name ?? "");
        setSearchState("found");
      } else {
        setDonor(null);
        setSelectedHouseholdId(null);
        setRecentDonations([]);
        setName("");
        setSearchState("not_found");
      }
    } catch (err) {
      if (err.response?.status === 404) {
        setDonor(null);
        setSelectedHouseholdId(null);
        setRecentDonations([]);
        setName("");
        setSearchState("not_found");
      } else {
        setSearchState("idle");
        toast.error("Mobile lookup failed");
      }
    }
  }, []);

  const handleMobileChange = (e) => {
    const raw = e.target.value.replace(/\D/g, "").slice(0, 10);
    setMobile(raw);

    if (raw.length < 10) {
      setSearchState("idle");
      setDonor(null);
      setSelectedHouseholdId(null);
      setRecentDonations([]);
      setName("");
    }

    clearTimeout(debounceRef.current);
    if (raw.length === 10) {
      debounceRef.current = setTimeout(() => lookupMobile(raw), 450);
    }
  };

  /* ── name search lookup ── */
  const handleNameSearchChange = (e) => {
    const val = e.target.value;
    setNameSearchQuery(val);
    clearTimeout(nameSearchDebounceRef.current);
    setCreateNewHousehold(false);

    if (!val.trim()) {
      setNameSearchResults([]);
      setIsSearchingName(false);
      return;
    }

    setIsSearchingName(true);
    nameSearchDebounceRef.current = setTimeout(async () => {
      try {
        const res = await api.get("/households/search/name", {
          params: { name: val.trim() },
        });
        const list = res.data?.data || [];
        setNameSearchResults(Array.isArray(list) ? list : []);
      } catch (err) {
        console.error("Name search failed:", err);
        setNameSearchResults([]);
      } finally {
        setIsSearchingName(false);
      }
    }, 250);
  };

  const handleSelectDonor = (item) => {
    const householdObj = item.household || item;
    setDonor(item);
    setSelectedHouseholdId(item.id || householdObj.id);
    setCreateNewHousehold(false);
    setName(item.name || householdObj.name || "");
    if (item.mobile || householdObj.mobile) {
      setMobile(item.mobile || householdObj.mobile);
      setNoPhone(false);
    } else {
      setMobile("");
      setNoPhone(true);
    }
    setRecentDonations(item.recent_donations || []);
    setSearchState("found");
    setNameSearchResults([]);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.mobile;
      delete next.name;
      return next;
    });
  };

  const handleCreateNewWithName = (enteredName) => {
    const clean = enteredName.trim();
    if (!clean) return;
    setDonor(null);
    setSelectedHouseholdId(null);
    setCreateNewHousehold(true);
    setName(clean);
    setRecentDonations([]);
    setSearchState("not_found");
    setNameSearchResults([]);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.name;
      return next;
    });
  };

  /* ── validation ── */
  const validate = () => {
    const errs = {};
    if (!noPhone && !selectedHouseholdId) {
      if (!mobile || mobile.length !== 10) {
        errs.mobile = isHindi ? "10 अंकों का मान्य मोबाइल नंबर दर्ज करें" : "Enter a valid 10-digit mobile number";
      }
    }
    if (!name.trim()) {
      errs.name = isHindi ? "दानदाता का नाम अनिवार्य है" : "Donor name is required";
    }
    if (!eventId) errs.eventId = isHindi ? "कृपया एक कार्यक्रम चुनें" : "Please select an event";
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      errs.amount = isHindi ? "मान्य कुल राशि दर्ज करें" : "Enter a valid total committed amount";
    }

    if (paymentMode === "partial") {
      const p = Number(paidNow);
      const total = Number(amount);
      if (isNaN(p) || p <= 0) {
        errs.paidNow = isHindi ? "आज दी गई राशि दर्ज करें" : "Enter the amount paid today";
      } else if (p >= total) {
        errs.paidNow = isHindi ? "आंशिक भुगतान कुल राशि से कम होना चाहिए" : "Partial payment must be less than total amount (otherwise select Full Payment)";
      }
    }
    return errs;
  };

  /* ── submit ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const totalPledged = Number(amount);
    let actualPaid = totalPledged;
    let isUnpaid = false;

    if (paymentMode === "unpaid") {
      actualPaid = 0;
      isUnpaid = true;
    } else if (paymentMode === "partial") {
      actualPaid = Number(paidNow);
    }

    const dt = donatedAt ? donatedAt.replace("T", " ") + ":00" : "";
    const payload = {
      household_id: selectedHouseholdId || undefined,
      create_new_household: createNewHousehold || undefined,
      mobile: noPhone ? null : (mobile || null),
      name: name.trim(),
      event_id: Number(eventId),
      amount: totalPledged,
      pledged_amount: totalPledged,
      paid_amount: actualPaid,
      is_unpaid: isUnpaid,
      payment_status: isUnpaid ? "unpaid" : actualPaid < totalPledged ? "partially_paid" : "paid",
      payment_method: paymentMethod,
      donated_at: dt,
      notes: notes.trim(),
    };

    setSubmitting(true);
    try {
      const res = await createDonationApi(payload);
      const newId = res?.data?.id || res?.id;
      toast.success("🎉 Donation recorded successfully!");
      if (newId) {
        navigate(`/donations/${newId}/receipt`);
      } else {
        navigate("/donations");
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to record donation");
    } finally {
      setSubmitting(false);
    }
  };

  /* ── derived flags ── */
  const isFound = searchState === "found";
  const isNew = searchState === "not_found";
  const isSearching = searchState === "searching" || isSearchingName;
  const canSave = Boolean(
    name.trim().length > 0 &&
    (selectedHouseholdId || isNew || noPhone || mobile.length === 10)
  );

  /* ── render ── */
  return (
    <Box sx={{ width: "100%", maxWidth: 1100, mx: "auto" }}>
      <PageHeader
        title={t("donations.add_button", "Add Donation / Pledge")}
        subtitle={isHindi ? "दानदाता को खोजने या नया परिवार पंजीकृत करने हेतु मोबाइल नंबर दर्ज करें" : "Search by mobile number to find or register a donor"}
        backUrl="/donations"
        icon={<VolunteerActivismIcon />}
      />

      <Box component="form" onSubmit={handleSubmit} noValidate sx={{ width: "100%" }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "5fr 7fr" },
            gap: { xs: 2.5, sm: 3 },
            alignItems: "start",
            width: "100%",
          }}
        >
          {/* ══ LEFT: lookup + history ══ */}
          <Stack spacing={3} sx={{ width: "100%" }}>
            {/* Lookup card */}
            <AppCard
              title={isHindi ? "दानदाता खोजें" : "Donor Lookup"}
              subtitle={
                isFound
                  ? (isHindi ? "दानदाता का प्रोफाइल सत्यापित किया गया" : "Verified donor profile")
                  : lookupMode === "mobile"
                  ? (noPhone
                      ? (isHindi ? "फ़ोन नंबर छोड़ दिया गया है" : "Phone number bypassed")
                      : (isHindi ? "मोबाइल नंबर दर्ज करके खोजें" : "Enter mobile number to search"))
                  : (isHindi ? "दानदाता के नाम से खोजें या नया बनाएं" : "Search by name or register new")
              }
              icon={lookupMode === "mobile" && !isFound ? <PhoneIcon /> : <PersonIcon />}
              headerBorder
            >
              <Stack spacing={2}>
                {isFound && donor ? (
                  <DonorCard donor={donor} onReset={handleResetLookup} isHindi={isHindi} />
                ) : (
                  <>
                    {/* Search Mode Toggle Tabs */}
                    <Tabs
                      value={lookupMode}
                      onChange={(_, val) => {
                        setLookupMode(val);
                        if (searchState !== "found") {
                          setSearchState("idle");
                          setNameSearchResults([]);
                        }
                      }}
                      variant="fullWidth"
                      sx={{
                        mb: 1,
                        borderBottom: 1,
                        borderColor: "divider",
                        "& .MuiTab-root": {
                          fontWeight: 700,
                          minHeight: 42,
                          textTransform: "none",
                          fontSize: "0.85rem",
                        },
                      }}
                    >
                      <Tab
                        value="mobile"
                        icon={<PhoneIcon fontSize="small" />}
                        iconPosition="start"
                        label={isHindi ? "मोबाइल से" : "By Mobile"}
                      />
                      <Tab
                        value="name"
                        icon={<PersonIcon fontSize="small" />}
                        iconPosition="start"
                        label={isHindi ? "नाम से" : "By Name"}
                      />
                    </Tabs>

                    {lookupMode === "mobile" ? (
                      <>
                        {/* Mobile field */}
                        <AppInput
                          label={t("households.mobile", "Mobile Number")}
                          placeholder={
                            noPhone
                              ? (isHindi ? "फ़ोन नंबर छोड़ दिया गया" : "Phone number skipped")
                              : (isHindi ? "10 अंकों का मोबाइल नंबर" : "10-digit mobile number")
                          }
                          value={mobile}
                          onChange={handleMobileChange}
                          disabled={noPhone}
                          required={!noPhone}
                          error={!noPhone && !!errors.mobile}
                          helperText={!noPhone ? errors.mobile : undefined}
                          startIcon={<PhoneIcon fontSize="small" />}
                          inputProps={{ maxLength: 10, inputMode: "numeric" }}
                          InputProps={
                            !noPhone && isSearching
                              ? {
                                  endAdornment: (
                                    <Box sx={{ pr: 1, display: "flex", alignItems: "center" }}>
                                      <Box
                                        sx={{
                                          width: 16,
                                          height: 16,
                                          border: "2.5px solid",
                                          borderColor: "primary.main",
                                          borderTopColor: "transparent",
                                          borderRadius: "50%",
                                          animation: "spin 0.7s linear infinite",
                                          "@keyframes spin": { to: { transform: "rotate(360deg)" } },
                                        }}
                                      />
                                    </Box>
                                  ),
                                }
                              : {}
                          }
                        />

                        {/* Checkbox for no phone number */}
                        <Box
                          onClick={() => handleToggleNoPhone(!noPhone)}
                          sx={{
                            p: 1.25,
                            borderRadius: 2,
                            border: "1px solid",
                            borderColor: noPhone ? "primary.main" : "divider",
                            bgcolor: (theme) =>
                              noPhone ? alpha(theme.palette.primary.main, 0.08) : "background.paper",
                            transition: "all 0.2s ease",
                            display: "flex",
                            alignItems: "center",
                            cursor: "pointer",
                            "&:hover": { borderColor: "primary.main" },
                          }}
                        >
                          <Checkbox
                            checked={noPhone}
                            onChange={(e) => handleToggleNoPhone(e.target.checked)}
                            size="small"
                            sx={{ p: 0.5, mr: 1 }}
                            color="primary"
                            onClick={(e) => e.stopPropagation()}
                          />
                          <Box sx={{ flex: 1 }}>
                            <Typography
                              variant="body2"
                              fontWeight={700}
                              color={noPhone ? "primary.main" : "text.primary"}
                            >
                              {isHindi ? "फ़ोन नंबर नहीं है" : "Donor doesn't have a phone number"}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" display="block">
                              {isHindi
                                ? "नाम से खोजें या सीधे नाम से रसीद बनाएं"
                                : "Search by name or record directly under donor name"}
                            </Typography>
                          </Box>
                        </Box>

                        {noPhone ? (
                          <Alert severity="warning" icon={<PersonIcon />} sx={{ borderRadius: 3 }}>
                            <Typography variant="body2" fontWeight={700}>
                              {isHindi ? "बिना फ़ोन नंबर का दान" : "Donation without Phone Number"}
                            </Typography>
                            <Typography variant="caption">
                              {isHindi
                                ? "आप ऊपर 'नाम से' टैब का उपयोग करके मौजूदा प्रोफाइल खोज सकते हैं, या दाईं ओर दानदाता का नाम दर्ज कर सकते हैं।"
                                : "You can switch to the 'By Name' tab above to find existing profiles, or enter the donor's name on the right."}
                            </Typography>
                          </Alert>
                        ) : (
                          <>
                            {searchState === "idle" && (
                              <Box
                                sx={{
                                  py: 3,
                                  borderRadius: 3,
                                  border: "1px dashed",
                                  borderColor: "divider",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  color: "text.disabled",
                                  textAlign: "center",
                                  px: 2,
                                  fontSize: "0.875rem",
                                }}
                              >
                                {isHindi
                                  ? "दानदाता विवरण खोजने के लिए 10 अंकों का मोबाइल नंबर दर्ज करें"
                                  : "Enter a 10-digit mobile number to search donor details"}
                              </Box>
                            )}

                            {isSearching && <DonorCardSkeleton />}

                            {isNew && (
                              <Alert severity="info" icon={<PersonAddIcon />} sx={{ borderRadius: 3 }}>
                                <Typography variant="body2" fontWeight={700}>
                                  {isHindi ? "नया दानदाता" : "New Donor Profile"}
                                </Typography>
                                <Typography variant="caption">
                                  {isHindi
                                    ? "यह नंबर पहले से पंजीकृत नहीं है। दाईं ओर नाम दर्ज करें, सुरक्षित करने पर नया परिवार स्वतः बन जाएगा।"
                                    : "No household found with this number. Enter name on the right, profile will be created automatically on save."}
                                </Typography>
                              </Alert>
                            )}
                          </>
                        )}
                      </>
                    ) : (
                      /* Name Search Mode */
                      <>
                        <AppInput
                          label={isHindi ? "दानदाता का नाम खोजें" : "Search Donor by Name"}
                          placeholder={isHindi ? "उदा. विकास पटेल (छोटा या बड़ा अक्षर)..." : "e.g. Vikas Patel (case-insensitive)..."}
                          value={nameSearchQuery}
                          onChange={handleNameSearchChange}
                          startIcon={<SearchIcon fontSize="small" />}
                          InputProps={
                            isSearchingName
                              ? {
                                  endAdornment: (
                                    <Box sx={{ pr: 1, display: "flex", alignItems: "center" }}>
                                      <CircularProgress size={18} thickness={5} />
                                    </Box>
                                  ),
                                }
                              : {}
                          }
                        />

                        {/* If user selected to create brand new profile */}
                        {createNewHousehold && name && (
                          <Alert severity="success" icon={<PersonAddIcon />} sx={{ borderRadius: 2.5, mt: 1.5 }}>
                            <Typography variant="body2" fontWeight={700}>
                              {isHindi ? `नया दानदाता प्रोफाइल: "${name}"` : `New Donor Profile: "${name}"`}
                            </Typography>
                            <Typography variant="caption">
                              {isHindi
                                ? "यह प्रोफाइल नए परिवार के रूप में दर्ज होगी। दाईं ओर बाकी विवरण भरें।"
                                : "Will be registered as a new donor profile. Fill in donation details on the right."}
                            </Typography>
                          </Alert>
                        )}

                        {/* 1. Loading Skeleton while searching */}
                        {isSearchingName && (
                          <Box sx={{ mt: 1 }}>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ display: "flex", alignItems: "center", gap: 0.5, mb: 0.5, fontWeight: 600 }}
                            >
                              {isHindi ? "खोजा जा रहा है..." : "Searching donors..."}
                            </Typography>
                            <NameSearchSkeleton />
                          </Box>
                        )}

                        {/* 2. Results found: instantly display donor cards */}
                        {!isSearchingName && nameSearchResults.length > 0 && (
                          <Box sx={{ mt: 1 }}>
                            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ mb: 1, display: "block" }}>
                              {isHindi
                                ? `मिले हुए दानदाता (${nameSearchResults.length}) - चुनने के लिए क्लिक करें:`
                                : `Matching Donors (${nameSearchResults.length}) - click to select:`}
                            </Typography>

                            <Stack spacing={1} sx={{ maxHeight: 280, overflowY: "auto", pr: 0.5 }}>
                              {nameSearchResults.map((item) => (
                                <Box
                                  key={item.id}
                                  onClick={() => handleSelectDonor(item)}
                                  sx={{
                                    p: 1.5,
                                    borderRadius: 2.5,
                                    border: "1px solid",
                                    borderColor: "divider",
                                    bgcolor: "background.paper",
                                    cursor: "pointer",
                                    transition: "all 0.2s ease",
                                    "&:hover": {
                                      borderColor: "primary.main",
                                      bgcolor: (theme) => alpha(theme.palette.primary.main, 0.04),
                                      transform: "translateY(-1px)",
                                    },
                                  }}
                                >
                                  <Stack direction="row" spacing={1.5} alignItems="center">
                                    <Avatar
                                      sx={{
                                        width: 38,
                                        height: 38,
                                        background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
                                        fontSize: "0.95rem",
                                        fontWeight: 700,
                                      }}
                                    >
                                      {item.name?.charAt(0)?.toUpperCase() || "?"}
                                    </Avatar>
                                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                      <Typography variant="subtitle2" fontWeight={800} noWrap>
                                        {item.name}
                                      </Typography>
                                      <Typography variant="caption" color="text.secondary" noWrap display="block">
                                        {item.mobile ? `📞 ${item.mobile}` : (isHindi ? "फ़ोन नहीं" : "No phone")}
                                        {item.address ? ` · 📍 ${item.address}` : ""}
                                      </Typography>
                                      <Typography variant="caption" color="primary.main" fontWeight={700}>
                                        {fmtCurrency(item.total_donated)} · {item.donation_count} {isHindi ? "दान" : "donations"}
                                      </Typography>
                                    </Box>
                                    <Button
                                      size="small"
                                      variant="contained"
                                      color="primary"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleSelectDonor(item);
                                      }}
                                      sx={{ minWidth: "auto", px: 1.5, py: 0.5, fontSize: "0.75rem", textTransform: "none", borderRadius: 2 }}
                                    >
                                      {isHindi ? "चुनें" : "Select"}
                                    </Button>
                                  </Stack>
                                </Box>
                              ))}
                            </Stack>

                            {/* Option to create new even if matches exist */}
                            {nameSearchQuery.trim().length >= 2 && (
                              <Box sx={{ pt: 1.5 }}>
                                <Button
                                  variant="text"
                                  color="primary"
                                  size="small"
                                  fullWidth
                                  startIcon={<PersonAddIcon fontSize="small" />}
                                  onClick={() => handleCreateNewWithName(nameSearchQuery)}
                                  sx={{
                                    borderRadius: 2,
                                    fontWeight: 600,
                                    textTransform: "none",
                                    fontSize: "0.8rem",
                                    color: "text.secondary",
                                    "&:hover": { color: "primary.main", bgcolor: "action.hover" },
                                  }}
                                >
                                  {isHindi
                                    ? `इनमें से कोई नहीं? नया प्रोफाइल बनाएं: "${nameSearchQuery.trim()}"`
                                    : `None of these? Create as New Donor: "${nameSearchQuery.trim()}"`}
                                </Button>
                              </Box>
                            )}
                          </Box>
                        )}

                        {/* 3. Not found: show alert AND create button */}
                        {!isSearchingName && nameSearchQuery.trim().length >= 1 && nameSearchResults.length === 0 && (
                          <Box sx={{ mt: 1.5, display: "flex", flexDirection: "column", gap: 1.5 }}>
                            <Alert severity="info" sx={{ borderRadius: 2.5 }}>
                              <Typography variant="body2" fontWeight={700}>
                                {isHindi ? "कोई पुराना रिकॉर्ड नहीं मिला" : "No existing donor found"}
                              </Typography>
                              <Typography variant="caption">
                                {isHindi
                                  ? `"${nameSearchQuery.trim()}" नाम से कोई पुराना दानदाता पंजीकृत नहीं है। नया प्रोफाइल बनाने के लिए नीचे दिए गए बटन पर क्लिक करें।`
                                  : `No profile matches "${nameSearchQuery.trim()}". Click the button below to register as a new donor.`}
                              </Typography>
                            </Alert>

                            <Button
                              variant="contained"
                              color="primary"
                              fullWidth
                              size="medium"
                              startIcon={<PersonAddIcon />}
                              onClick={() => handleCreateNewWithName(nameSearchQuery)}
                              sx={{
                                borderRadius: 2.5,
                                py: 1.2,
                                fontWeight: 700,
                                textTransform: "none",
                                boxShadow: 2,
                              }}
                            >
                              {isHindi
                                ? `+ नया दानदाता बनाएं: "${nameSearchQuery.trim()}"`
                                : `+ Create as New Donor: "${nameSearchQuery.trim()}"`}
                            </Button>
                          </Box>
                        )}

                        {/* 4. Empty state prompt for name search */}
                        {!nameSearchQuery.trim() && !isSearchingName && !createNewHousehold && (
                          <Box
                            sx={{
                              py: 3,
                              borderRadius: 3,
                              border: "1px dashed",
                              borderColor: "divider",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "text.disabled",
                              textAlign: "center",
                              px: 2,
                              fontSize: "0.875rem",
                            }}
                          >
                            {isHindi
                              ? "दानदाता का नाम टाइप करें (जैसे 'विकास पटेल')"
                              : "Type donor name to search existing records (e.g. 'Vikas Patel')"}
                          </Box>
                        )}
                      </>
                    )}
                  </>
                )}
              </Stack>
            </AppCard>

            {/* Donation history — only when donor exists */}
            {isFound && (
              <AppCard
                title={isHindi ? "दान इतिहास" : "Donation History"}
                subtitle={isHindi ? "हालिया 5 योगदान" : "Last 5 contributions"}
                icon={<HistoryIcon />}
                headerBorder
              >
                <RecentDonationsTable donations={recentDonations} />
              </AppCard>
            )}
          </Stack>

          {/* ══ RIGHT: donation form ══ */}
          <Box
            sx={{
              position: { md: "sticky" },
              top: { md: 80 },
              width: "100%",
            }}
          >
            <AppCard
              title={isHindi ? "दान व संकल्प विवरण" : "Donation Details"}
              subtitle={isHindi ? "चंदा व भुगतान की जानकारी भरें" : "Fill in the contribution information"}
              icon={<AccountBalanceWalletIcon />}
              headerBorder
            >
              <Stack spacing={2.5}>
                {/* ── Donor Name ── */}
                <AppInput
                  ref={nameInputRef}
                  label={t("households.head_name", "Donor Name")}
                  placeholder={
                    noPhone
                      ? (isHindi ? "दानदाता का पूरा नाम दर्ज करें" : "Enter donor full name")
                      : isNew
                      ? (isHindi ? "दानदाता / मुखिया का नाम" : "Enter donor full name")
                      : searchState === "idle"
                      ? (isHindi ? "पहले मोबाइल नंबर या नाम से खोजें" : "Search by mobile or name first")
                      : isSearching
                      ? (isHindi ? "खोजा जा रहा है…" : "Searching…")
                      : ""
                  }
                  value={name}
                  onChange={(e) => !isFound && setName(e.target.value)}
                  required
                  disabled={!isFound && !isNew && !noPhone && searchState === "idle" && !selectedHouseholdId}
                  error={!!errors.name}
                  helperText={errors.name}
                  startIcon={<PersonIcon fontSize="small" />}
                  InputProps={
                    isFound
                      ? {
                          readOnly: true,
                          sx: {
                            bgcolor: "action.hover",
                            "& fieldset": { borderStyle: "dashed !important" },
                          },
                          endAdornment: (
                            <Chip
                              size="small"
                              color="success"
                              icon={<CheckCircleIcon />}
                              label={isHindi ? "सत्यापित प्रोफाइल" : "Linked Profile"}
                              sx={{ mr: 1, fontWeight: 700 }}
                            />
                          ),
                        }
                      : isNew
                      ? {
                          endAdornment: (
                            <Chip
                              size="small"
                              color="info"
                              icon={<PersonAddIcon />}
                              label={isHindi ? "नया प्रोफाइल" : "New Profile"}
                              sx={{ mr: 1, fontWeight: 700 }}
                            />
                          ),
                        }
                      : {}
                  }
                />

                {/* ── Event ── */}
                {singleEvent ? (
                  <AutoEventBadge event={singleEvent} />
                ) : (
                  <AppInput
                    select
                    label={t("events.event_name", "Event / Purpose")}
                    value={eventId}
                    onChange={(e) => setEventId(e.target.value)}
                    required
                    error={!!errors.eventId}
                    helperText={errors.eventId || (eventsLoading ? (isHindi ? "लोड हो रहा है…" : "Loading events…") : "")}
                    startIcon={<EventIcon fontSize="small" />}
                    disabled={eventsLoading}
                  >
                    <MenuItem value="" disabled>
                      <em>{isHindi ? "आयोजन चुनें" : "Select an Event"}</em>
                    </MenuItem>
                    {events.map((ev) => (
                      <MenuItem key={ev.id} value={String(ev.id)}>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <span>{ev.name}</span>
                          {(ev.status === "active" || ev.is_active) && (
                            <Chip
                              label={isHindi ? "सक्रिय" : "Active"}
                              size="small"
                              color="success"
                              sx={{ fontSize: "0.68rem", height: 18, fontWeight: 600 }}
                            />
                          )}
                        </Stack>
                      </MenuItem>
                    ))}
                  </AppInput>
                )}

                <Divider />

                {/* ── Total Committed / Pledged Amount ── */}
                <Box sx={{ width: "100%" }}>
                  <AppInput
                    type="number"
                    label={t("donations.pledged_amount", "Total Donation Amount (₹)")}
                    placeholder="e.g. 1100"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    error={!!errors.amount}
                    helperText={errors.amount || (isHindi ? "दानदाता द्वारा तय या संकल्पित कुल चंदा राशि" : "Total amount pledged or committed by devotee")}
                    startIcon={<CurrencyRupeeIcon fontSize="small" />}
                    inputProps={{ min: 1, step: 1 }}
                  />
                </Box>

                {/* ── Payment / Collection Mode ── */}
                <Box sx={{ width: "100%" }}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: "block", mb: 1, textTransform: "uppercase", letterSpacing: 0.5 }}>
                    {isHindi ? "वसूली का प्रकार" : "Collection Mode"}
                  </Typography>
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: { xs: "repeat(3, minmax(130px, 1fr))", sm: "repeat(3, 1fr)" },
                      gap: 1.5,
                      overflowX: { xs: "auto", sm: "visible" },
                      pb: { xs: 1, sm: 0 },
                      WebkitOverflowScrolling: "touch",
                      scrollbarWidth: "none",
                      "&::-webkit-scrollbar": { display: "none" },
                    }}
                  >
                    {/* Mode 1: Full Payment */}
                    <Box
                      onClick={() => setPaymentMode("full")}
                      sx={{
                        p: 1.5,
                        borderRadius: 2.5,
                        border: "2px solid",
                        borderColor: paymentMode === "full" ? "success.main" : "divider",
                        bgcolor: paymentMode === "full" ? alpha("#10B981", 0.08) : "background.paper",
                        cursor: "pointer",
                        transition: "all 0.2s ease",
                        textAlign: "center",
                        "&:hover": { borderColor: "success.main" },
                      }}
                    >
                      <Typography variant="body2" fontWeight={800} color={paymentMode === "full" ? "success.main" : "text.primary"}>
                        🟢 {isHindi ? "पूरा भुगतान" : "Full Payment"}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        {isHindi ? "100% अभी प्राप्त" : "100% collected now"}
                      </Typography>
                    </Box>

                    {/* Mode 2: Partial Payment */}
                    <Box
                      onClick={() => setPaymentMode("partial")}
                      sx={{
                        p: 1.5,
                        borderRadius: 2.5,
                        border: "2px solid",
                        borderColor: paymentMode === "partial" ? "warning.main" : "divider",
                        bgcolor: paymentMode === "partial" ? alpha("#F59E0B", 0.08) : "background.paper",
                        cursor: "pointer",
                        transition: "all 0.2s ease",
                        textAlign: "center",
                        "&:hover": { borderColor: "warning.main" },
                      }}
                    >
                      <Typography variant="body2" fontWeight={800} color={paymentMode === "partial" ? "warning.main" : "text.primary"}>
                        🟡 {isHindi ? "आंशिक किश्त" : "Partial Payment"}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        {isHindi ? "कुछ अभी + बाकी बाद में" : "Pay part now, rest later"}
                      </Typography>
                    </Box>

                    {/* Mode 3: Unpaid Pledge */}
                    <Box
                      onClick={() => setPaymentMode("unpaid")}
                      sx={{
                        p: 1.5,
                        borderRadius: 2.5,
                        border: "2px solid",
                        borderColor: paymentMode === "unpaid" ? "primary.main" : "divider",
                        bgcolor: paymentMode === "unpaid" ? alpha("#6366F1", 0.08) : "background.paper",
                        cursor: "pointer",
                        transition: "all 0.2s ease",
                        textAlign: "center",
                        "&:hover": { borderColor: "primary.main" },
                      }}
                    >
                      <Typography variant="body2" fontWeight={800} color={paymentMode === "unpaid" ? "primary.main" : "text.primary"}>
                        ⚪ {isHindi ? "बाकी संकल्प" : "Pay Later / Pledge"}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        {isHindi ? "₹0 अभी (बाद में वसूली)" : "₹0 now, collect later"}
                      </Typography>
                    </Box>
                  </Box>
                </Box>

                {/* ── Conditional Fields: Partial Mode ── */}
                {paymentMode === "partial" && (
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 2.5,
                      border: "1px solid",
                      borderColor: "warning.main",
                      bgcolor: (theme) => alpha(theme.palette.warning.main, 0.05),
                    }}
                  >
                    <Typography variant="subtitle2" fontWeight={800} color="warning.dark" sx={{ mb: 1.5 }}>
                      {isHindi ? "आंशिक किश्त विवरण" : "Partial Installment Split"}
                    </Typography>
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
                        gap: 2,
                      }}
                    >
                      <AppInput
                        type="number"
                        label={isHindi ? "आज प्राप्त किश्त राशि (₹)" : "Paid Today (₹)"}
                        placeholder="e.g. 500"
                        value={paidNow}
                        onChange={(e) => setPaidNow(e.target.value)}
                        required
                        error={!!errors.paidNow}
                        helperText={errors.paidNow || (isHindi ? "आज हाथ में ली गई नकद/ऑनलाइन राशि" : "Amount collected in hand today")}
                        startIcon={<CurrencyRupeeIcon fontSize="small" />}
                        inputProps={{ min: 1, max: Number(amount) || undefined }}
                      />
                      <Box
                        sx={{
                          p: 1.5,
                          borderRadius: 2,
                          bgcolor: "background.paper",
                          border: "1px solid",
                          borderColor: "divider",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "center",
                        }}
                      >
                        <Typography variant="caption" color="text.secondary" fontWeight={700}>
                          {isHindi ? "भविष्य में शेष बाकी" : "REMAINING BALANCE DUE"}
                        </Typography>
                        <Typography variant="h6" fontWeight={900} color="warning.main">
                          ₹{Math.max(0, (Number(amount) || 0) - (Number(paidNow) || 0)).toLocaleString("en-IN")}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                )}

                {/* ── Conditional Fields: Payment Mode (Full or Partial) ── */}
                {paymentMode !== "unpaid" && (
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
                      gap: 2,
                    }}
                  >
                    <Box sx={{ width: "100%" }}>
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
                    </Box>

                    <Box sx={{ width: "100%" }}>
                      <AppInput
                        type="datetime-local"
                        label={isHindi ? "भुगतान की तारीख व समय" : "Payment Date & Time"}
                        value={donatedAt}
                        onChange={(e) => setDonatedAt(e.target.value)}
                        startIcon={<CalendarTodayIcon fontSize="small" />}
                      />
                    </Box>
                  </Box>
                )}

                {paymentMode === "unpaid" && (
                  <Alert severity="info" sx={{ borderRadius: 2.5 }}>
                    <Typography variant="body2" fontWeight={700}>
                      {isHindi ? "बाकी संकल्प फॉलो-अप" : "Unpaid Pledge Follow-up"}
                    </Typography>
                    <Typography variant="caption">
                      {isHindi ? "यह रसीद 'बाकी' के रूप में दर्ज होगी। जब भी दानदाता राशि देगा, आप बाद में किश्त जमा कर सकेंगे।" : "This donation will be marked as Due. You can record payments later when the devotee contributes."}
                    </Typography>
                  </Alert>
                )}

                {/* ── Notes ── */}
                <AppInput
                  multiline
                  rows={3}
                  label={t("common.notes", "Notes / Remarks")}
                  placeholder={isHindi ? "ट्रांजेक्शन आईडी, संदर्भ नंबर या संकल्प विवरण…" : "Transaction ID, reference number, or any dedication…"}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  startIcon={<NotesIcon fontSize="small" />}
                />

                <Divider />

                {/* ── Actions ── */}
                <Stack direction={{ xs: "column-reverse", sm: "row" }} spacing={2} justifyContent="flex-end">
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
                    loading={submitting}
                    loadingText={isHindi ? "सुरक्षित हो रहा है…" : "Saving…"}
                    startIcon={<SaveIcon />}
                    disabled={!canSave}
                  >
                    {t("common.save", "Save Donation")}
                  </AppButton>
                </Stack>
              </Stack>
            </AppCard>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
