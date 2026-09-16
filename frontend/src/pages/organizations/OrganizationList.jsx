import { useState, useEffect, useContext } from "react";
import {
  Box,
  Typography,
  Grid,
  Stack,
  Paper,
  Button,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
  CircularProgress,
  Chip,
  Alert,
  Divider,
  Avatar,
  Tooltip,
  useTheme,
  useMediaQuery,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CorporateFareIcon from "@mui/icons-material/CorporateFare";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import PhoneIcon from "@mui/icons-material/Phone";
import EmailIcon from "@mui/icons-material/Email";
import EventIcon from "@mui/icons-material/Event";
import PeopleIcon from "@mui/icons-material/People";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import toast from "react-hot-toast";

import PageHeader from "../../components/common/PageHeader";
import AppCard from "../../components/common/AppCard";
import AppButton from "../../components/common/AppButton";
import AppInput from "../../components/common/AppInput";
import StatusBadge from "../../components/common/StatusBadge";
import {
  getOrganizationsApi,
  createOrganizationApi,
  updateOrganizationApi,
  deleteOrganizationApi,
  switchOrganizationApi,
} from "../../services/organizationService";
import { useLanguage } from "../../context/LanguageContext";
import { AuthContext } from "../../context/AuthContext";
import { colors, radius, shadows } from "../../design-system";

const ORG_TYPES = [
  { value: "festival", label_en: "Festival & Cultural Committee", label_hi: "उत्सव व सांस्कृतिक समिति", icon: "🎪" },
  { value: "dharmshala", label_en: "Dharmshala & Community Hall", label_hi: "धर्मशाला व सामुदायिक भवन", icon: "🏛️" },
  { value: "sports_gym", label_en: "Gym, Sports & Youth Club", label_hi: "व्यायामशाला, खेल व युवा मंडल", icon: "🏋️" },
  { value: "temple_trust", label_en: "Temple / Religious Trust", label_hi: "मंदिर व धार्मिक ट्रस्ट", icon: "🛕" },
  { value: "gaushala", label_en: "Gaushala & Animal Welfare", label_hi: "गौशाला व जीवदया ट्रस्ट", icon: "🐄" },
  { value: "welfare_society", label_en: "Village Welfare Society", label_hi: "ग्राम विकास व जनकल्याण समिति", icon: "🤝" },
  { value: "custom", label_en: "Other Organization", label_hi: "अन्य संस्थान", icon: "🏢" },
];

export default function OrganizationList() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const { t, isHindi } = useLanguage();
  const { user, isSuperAdmin, isAdmin } = useContext(AuthContext);

  const [organizations, setOrganizations] = useState([]);
  const [currentOrgId, setCurrentOrgId] = useState(user?.organization_id || 1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  // Form Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    type: "festival",
    phone: "",
    email: "",
    address: "",
    city: "",
    state: "Madhya Pradesh",
    pincode: "",
    status: "active",
    switch_to_new: true,
  });

  // Delete Dialog state
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [orgToDelete, setOrgToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadOrganizations();
  }, []);

  const loadOrganizations = async () => {
    try {
      setLoading(true);
      const res = await getOrganizationsApi();
      const orgList = res.data?.data || res.data || [];
      setOrganizations(Array.isArray(orgList) ? orgList : []);
      if (res.data?.current_organization_id) {
        setCurrentOrgId(res.data.current_organization_id);
      }
    } catch (err) {
      console.error("Failed to load organizations:", err);
      toast.error(isHindi ? "संस्थान सूची लोड करने में विफल" : "Failed to load organizations");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingOrg(null);
    setFormData({
      name: "",
      type: "festival",
      phone: "",
      email: "",
      address: "",
      city: "",
      state: "Madhya Pradesh",
      pincode: "",
      status: "active",
      switch_to_new: true,
    });
    setDialogOpen(true);
  };

  const handleOpenEdit = (org) => {
    setEditingOrg(org);
    setFormData({
      name: org.name || "",
      type: org.type || "custom",
      phone: org.phone || "",
      email: org.email || "",
      address: org.address || "",
      city: org.city || "",
      state: org.state || "Madhya Pradesh",
      pincode: org.pincode || "",
      status: org.status || "active",
      switch_to_new: false,
    });
    setDialogOpen(true);
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error(isHindi ? "संस्थान का नाम आवश्यक है" : "Organization name is required");
      return;
    }

    setSubmitting(true);
    try {
      if (editingOrg) {
        await updateOrganizationApi(editingOrg.id, formData);
        toast.success(isHindi ? "संस्थान विवरण अपडेट किया गया!" : "Organization updated successfully!");
        window.dispatchEvent(new Event("organizationUpdated"));
      } else {
        const res = await createOrganizationApi(formData);
        toast.success(isHindi ? "नया संस्थान व श्रेणियां सफलतापूर्वक बनाई गईं!" : "Organization created successfully!");
        if (formData.switch_to_new && res.data?.data?.id) {
          setCurrentOrgId(res.data.data.id);
          window.location.reload();
        }
      }
      setDialogOpen(false);
      loadOrganizations();
    } catch (err) {
      console.error("Failed to save organization:", err);
      toast.error(
        err.response?.data?.message ||
          (isHindi ? "संस्थान सहेजने में विफल" : "Failed to save organization")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwitchOrg = async (org) => {
    if (org.id === currentOrgId) return;
    try {
      await switchOrganizationApi(org.id);
      setCurrentOrgId(org.id);
      toast.success(
        isHindi
          ? `सक्रिय संस्थान बदलकर '${org.name}' कर दिया गया`
          : `Switched active organization to '${org.name}'`
      );
      setTimeout(() => {
        window.location.reload();
      }, 400);
    } catch (err) {
      console.error("Failed to switch organization:", err);
      toast.error(
        err.response?.data?.message ||
          (isHindi ? "संस्थान बदलने में विफल" : "Failed to switch organization")
      );
    }
  };

  const handleDeleteConfirm = async () => {
    if (!orgToDelete) return;
    setDeleting(true);
    try {
      const res = await deleteOrganizationApi(orgToDelete.id);
      toast.success(isHindi ? "संस्थान हटा दिया गया" : "Organization deleted successfully");
      if (res.data?.new_active_organization_id) {
        setCurrentOrgId(res.data.new_active_organization_id);
      }
      setDeleteConfirmOpen(false);
      setOrgToDelete(null);
      loadOrganizations();
    } catch (err) {
      console.error("Failed to delete organization:", err);
      toast.error(
        err.response?.data?.message ||
          (isHindi ? "संस्थान हटाने में विफल" : "Failed to delete organization")
      );
    } finally {
      setDeleting(false);
    }
  };

  const filteredOrgs = organizations.filter((org) => {
    const q = search.toLowerCase().trim();
    const matchesSearch =
      !q ||
      org.name?.toLowerCase().includes(q) ||
      org.city?.toLowerCase().includes(q) ||
      org.phone?.includes(q);
    const matchesType = typeFilter === "all" || org.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const getTypeMeta = (typeKey) => {
    return (
      ORG_TYPES.find((t) => t.value === typeKey) || {
        label_en: "Organization",
        label_hi: "संस्थान",
        icon: "🏢",
      }
    );
  };

  // Adaptive Grid calculation based on count
  const orgCount = filteredOrgs.length;
  const gridColumns =
    orgCount === 1
      ? "1fr"
      : orgCount === 2
      ? { xs: "1fr", md: "repeat(2, 1fr)" }
      : { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" };

  if (loading) {
    return (
      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 400, gap: 2 }}>
        <CircularProgress color="primary" />
        <Typography variant="body2" color="text.secondary">
          {isHindi ? "संस्थान सूची लोड हो रही है..." : "Loading organizations..."}
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", maxWidth: 1400, mx: "auto", boxSizing: "border-box" }}>
      <PageHeader
        title={isHindi ? "संस्थान व समिति प्रबंधन" : "Organizations & Committees"}
        subtitle={
          isHindi
            ? "गांव की विभिन्न समितियों (उत्सव, धर्मशाला, जिम, मंदिर) का प्रबंधन व स्विच करें"
            : "Create, manage, and switch between multiple village organizations, trusts, and committees"
        }
        icon={<CorporateFareIcon />}
        action={
          isSuperAdmin ? (
            <AppButton
              variant="gradient"
              startIcon={<AddIcon />}
              onClick={handleOpenCreate}
              fullWidth={isMobile}
            >
              {isHindi ? "नया संस्थान जोड़ें" : "Add Organization"}
            </AppButton>
          ) : null
        }
      />

      {/* ── TOP KPI SUMMARY CARDS ── */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(2, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))" },
          gap: { xs: 1.2, sm: 2 },
          mb: 3,
          width: "100%",
          boxSizing: "border-box",
        }}
      >
        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.2, sm: 2 },
            borderRadius: radius.md,
            border: "1px solid",
            borderColor: "divider",
            boxShadow: shadows.sm,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            minWidth: 0,
            boxSizing: "border-box",
            overflow: "hidden",
          }}
        >
          <Box sx={{ minWidth: 0, flexGrow: 1, overflow: "hidden" }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase" noWrap display="block" sx={{ fontSize: { xs: "0.68rem", sm: "0.75rem" } }}>
              {isHindi ? "कुल संस्थान" : "Total Organizations"}
            </Typography>
            <Typography variant="h5" fontWeight={900} color="primary.main" sx={{ my: 0.2, fontSize: { xs: "1.15rem", sm: "1.5rem" } }}>
              {organizations.length}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap display="block" sx={{ fontSize: { xs: "0.68rem", sm: "0.75rem" } }}>
              {isHindi ? "सक्रिय संस्थाएं" : "Village Committees"}
            </Typography>
          </Box>
          <Avatar sx={{ bgcolor: colors.brand.subtleBg, color: "primary.main", width: { xs: 30, sm: 40 }, height: { xs: 30, sm: 40 }, ml: 0.5, flexShrink: 0 }}>
            <CorporateFareIcon fontSize="small" sx={{ fontSize: { xs: "1rem", sm: "1.25rem" } }} />
          </Avatar>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.2, sm: 2 },
            borderRadius: radius.md,
            border: "1px solid",
            borderColor: "divider",
            boxShadow: shadows.sm,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            minWidth: 0,
            boxSizing: "border-box",
            overflow: "hidden",
          }}
        >
          <Box sx={{ minWidth: 0, flexGrow: 1, overflow: "hidden" }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase" noWrap display="block" sx={{ fontSize: { xs: "0.68rem", sm: "0.75rem" } }}>
              {isHindi ? "सक्रिय संस्थान" : "Active Selection"}
            </Typography>
            <Typography
              variant="subtitle2"
              fontWeight={800}
              color="success.main"
              noWrap
              sx={{
                my: 0.2,
                fontSize: { xs: "0.82rem", sm: "1.05rem" },
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                display: "block",
                maxWidth: "100%",
              }}
            >
              {organizations.find((o) => o.id === currentOrgId)?.name || "Current"}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap display="block" sx={{ fontSize: { xs: "0.68rem", sm: "0.75rem" } }}>
              {isHindi ? "वर्तमान कार्यक्षेत्र" : "Working Context"}
            </Typography>
          </Box>
          <Avatar sx={{ bgcolor: "rgba(16,185,129,0.12)", color: "success.main", width: { xs: 30, sm: 40 }, height: { xs: 30, sm: 40 }, ml: 0.5, flexShrink: 0 }}>
            <CheckCircleIcon fontSize="small" sx={{ fontSize: { xs: "1rem", sm: "1.25rem" } }} />
          </Avatar>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.2, sm: 2 },
            borderRadius: radius.md,
            border: "1px solid",
            borderColor: "divider",
            boxShadow: shadows.sm,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            minWidth: 0,
            boxSizing: "border-box",
            overflow: "hidden",
          }}
        >
          <Box sx={{ minWidth: 0, flexGrow: 1, overflow: "hidden" }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase" noWrap display="block" sx={{ fontSize: { xs: "0.68rem", sm: "0.75rem" } }}>
              {isHindi ? "कुल आयोजन" : "Total Events"}
            </Typography>
            <Typography variant="h5" fontWeight={900} color="warning.main" sx={{ my: 0.2, fontSize: { xs: "1.15rem", sm: "1.5rem" } }}>
              {organizations.reduce((acc, o) => acc + (parseInt(o.events_count) || 0), 0)}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap display="block" sx={{ fontSize: { xs: "0.68rem", sm: "0.75rem" } }}>
              {isHindi ? "सभी संस्थाओं में" : "Across All Orgs"}
            </Typography>
          </Box>
          <Avatar sx={{ bgcolor: "rgba(245,158,11,0.12)", color: "warning.main", width: { xs: 30, sm: 40 }, height: { xs: 30, sm: 40 }, ml: 0.5, flexShrink: 0 }}>
            <EventIcon fontSize="small" sx={{ fontSize: { xs: "1rem", sm: "1.25rem" } }} />
          </Avatar>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.2, sm: 2 },
            borderRadius: radius.md,
            border: "1px solid",
            borderColor: "divider",
            boxShadow: shadows.sm,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            minWidth: 0,
            boxSizing: "border-box",
            overflow: "hidden",
          }}
        >
          <Box sx={{ minWidth: 0, flexGrow: 1, overflow: "hidden" }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase" noWrap display="block" sx={{ fontSize: { xs: "0.68rem", sm: "0.75rem" } }}>
              {isHindi ? "कुल परिवार" : "Total Households"}
            </Typography>
            <Typography variant="h5" fontWeight={900} color="info.main" sx={{ my: 0.2, fontSize: { xs: "1.15rem", sm: "1.5rem" } }}>
              {organizations.reduce((acc, o) => acc + (parseInt(o.households_count) || 0), 0)}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap display="block" sx={{ fontSize: { xs: "0.68rem", sm: "0.75rem" } }}>
              {isHindi ? "पंजीकृत परिवार" : "Registered Families"}
            </Typography>
          </Box>
          <Avatar sx={{ bgcolor: "rgba(14,165,233,0.12)", color: "info.main", width: { xs: 30, sm: 40 }, height: { xs: 30, sm: 40 }, ml: 0.5, flexShrink: 0 }}>
            <PeopleIcon fontSize="small" sx={{ fontSize: { xs: "1rem", sm: "1.25rem" } }} />
          </Avatar>
        </Paper>
      </Box>

      {/* ── SEARCH & FILTER BAR ── */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 3,
          borderRadius: radius.md,
          border: "1px solid",
          borderColor: "divider",
          backgroundColor: "background.paper",
        }}
      >
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={8} md={9}>
            <AppInput
              placeholder={isHindi ? "संस्थान का नाम, शहर या मोबाइल से खोजें..." : "Search organization by name, city, or phone..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              startIcon={<SearchIcon fontSize="small" />}
              size="small"
            />
          </Grid>
          <Grid item xs={12} sm={4} md={3}>
            <AppInput
              select
              size="small"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <MenuItem value="all">{isHindi ? "सभी प्रकार" : "All Types"}</MenuItem>
              {ORG_TYPES.map((t) => (
                <MenuItem key={t.value} value={t.value}>
                  {t.icon} {isHindi ? t.label_hi : t.label_en}
                </MenuItem>
              ))}
            </AppInput>
          </Grid>
        </Grid>
      </Paper>

      {/* ── ORGANIZATIONS ADAPTIVE GRID ── */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: gridColumns,
          gap: 3,
          width: "100%",
        }}
      >
        {filteredOrgs.map((org) => {
          const isCurrent = org.id === currentOrgId;
          const typeMeta = getTypeMeta(org.type);
          const totalDonations = parseFloat(org.donations_sum_amount || 0);
          const totalExpenses = parseFloat(org.expenses_sum_total_amount || 0);

          return (
            <Paper
              key={org.id}
              elevation={0}
              sx={{
                p: { xs: 2, sm: 2.5 },
                borderRadius: radius.lg,
                border: "2px solid",
                borderColor: isCurrent ? "primary.main" : "divider",
                bgcolor: "background.paper",
                boxShadow: isCurrent ? shadows.md : shadows.sm,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                transition: "all 0.2s ease",
                width: "100%",
                "&:hover": {
                  borderColor: isCurrent ? "primary.main" : "primary.light",
                  transform: "translateY(-2px)",
                  boxShadow: shadows.md,
                },
              }}
            >
              <Box>
                {/* Header Row */}
                <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={1.5} sx={{ mb: 1.5 }}>
                  <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                    <Box
                      sx={{
                        width: { xs: 42, sm: 48 },
                        height: { xs: 42, sm: 48 },
                        borderRadius: radius.md,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: { xs: "1.35rem", sm: "1.6rem" },
                        background: isCurrent ? colors.brand.gradient : "action.hover",
                        flexShrink: 0,
                      }}
                    >
                      {typeMeta.icon}
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="subtitle1" fontWeight={800} noWrap sx={{ fontSize: { xs: "1rem", sm: "1.15rem" } }}>
                        {org.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block" noWrap>
                        {isHindi ? typeMeta.label_hi : typeMeta.label_en}
                      </Typography>
                    </Box>
                  </Stack>

                  <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
                    {(isSuperAdmin || (isAdmin && Number(org.id) === Number(user?.organization_id))) && (
                      <IconButton
                        size="small"
                        onClick={() => handleOpenEdit(org)}
                        color="primary"
                        title={isHindi ? "संपादित करें" : "Edit"}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    )}
                    {isSuperAdmin && (
                      <IconButton
                        size="small"
                        onClick={() => {
                          setOrgToDelete(org);
                          setDeleteConfirmOpen(true);
                        }}
                        color="error"
                        disabled={organizations.length <= 1}
                        title={isHindi ? "हटाएं" : "Delete"}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    )}
                  </Stack>
                </Stack>

                {/* Badges / Status */}
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }} flexWrap="wrap">
                  {isCurrent && (
                    <Chip
                      size="small"
                      icon={<CheckCircleIcon fontSize="small" />}
                      label={isHindi ? "सक्रिय संस्थान (Active)" : "Active Organization"}
                      color="primary"
                      sx={{ fontWeight: 700 }}
                    />
                  )}
                  <StatusBadge status={org.status || "active"} />
                </Stack>

                {/* Details */}
                <Stack spacing={0.8} sx={{ mb: 2 }}>
                  {(org.city || org.state) && (
                    <Stack direction="row" spacing={1} alignItems="center">
                      <LocationOnIcon fontSize="inherit" color="action" />
                      <Typography variant="caption" color="text.secondary" noWrap>
                        {[org.city, org.state, org.pincode].filter(Boolean).join(", ")}
                      </Typography>
                    </Stack>
                  )}
                  {org.phone && (
                    <Stack direction="row" spacing={1} alignItems="center">
                      <PhoneIcon fontSize="inherit" color="action" />
                      <Typography variant="caption" color="text.secondary">
                        {org.phone}
                      </Typography>
                    </Stack>
                  )}
                </Stack>

                <Divider sx={{ my: 1.5 }} />

                {/* Metrics Box (Dynamic columns if single card) */}
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: orgCount === 1 ? { xs: "repeat(2, 1fr)", sm: "repeat(4, 1fr)" } : "repeat(2, 1fr)",
                    gap: 1.2,
                    mb: 2,
                  }}
                >
                  <Box sx={{ p: 1.2, borderRadius: radius.sm, bgcolor: "action.hover" }}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      {isHindi ? "आयोजन / इवेंट्स" : "Events"}
                    </Typography>
                    <Typography variant="body2" fontWeight={800} color="primary.main">
                      {org.events_count || 0} {isHindi ? "अभियान" : "Drives"}
                    </Typography>
                  </Box>

                  <Box sx={{ p: 1.2, borderRadius: radius.sm, bgcolor: "action.hover" }}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      {isHindi ? "परिवार डायरेक्टरी" : "Households"}
                    </Typography>
                    <Typography variant="body2" fontWeight={800} color="text.primary">
                      {org.households_count || 0} {isHindi ? "परिवार" : "Families"}
                    </Typography>
                  </Box>

                  <Box sx={{ p: 1.2, borderRadius: radius.sm, bgcolor: "rgba(16,185,129,0.08)" }}>
                    <Typography variant="caption" color="success.main" display="block" fontWeight={700}>
                      {isHindi ? "कुल चंदा संग्रह" : "Total Collected"}
                    </Typography>
                    <Typography variant="body2" fontWeight={900} color="success.main">
                      ₹{totalDonations.toLocaleString("en-IN")}
                    </Typography>
                  </Box>

                  <Box sx={{ p: 1.2, borderRadius: radius.sm, bgcolor: "rgba(239,68,68,0.08)" }}>
                    <Typography variant="caption" color="error.main" display="block" fontWeight={700}>
                      {isHindi ? "कुल खर्च" : "Total Expenses"}
                    </Typography>
                    <Typography variant="body2" fontWeight={900} color="error.main">
                      ₹{totalExpenses.toLocaleString("en-IN")}
                    </Typography>
                  </Box>
                </Box>
              </Box>

              {/* Bottom Switch Action Button */}
              <Box sx={{ pt: 1 }}>
                {isCurrent ? (
                  <Button
                    fullWidth
                    variant="contained"
                    disabled
                    size="small"
                    sx={{ textTransform: "none", borderRadius: radius.md, py: 0.8 }}
                  >
                    {isHindi ? "वर्तमान में सक्रिय" : "Currently Selected"}
                  </Button>
                ) : (
                  <AppButton
                    fullWidth
                    variant="secondary"
                    size="small"
                    startIcon={<SwapHorizIcon />}
                    onClick={() => handleSwitchOrg(org)}
                    sx={{ py: 0.8 }}
                  >
                    {isHindi ? "इस संस्थान में स्विच करें" : "Switch to This Org"}
                  </AppButton>
                )}
              </Box>
            </Paper>
          );
        })}
      </Box>

      {/* ── CREATE / EDIT DIALOG ── */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        fullScreen={isMobile}
        PaperProps={{ sx: { borderRadius: isMobile ? 0 : radius.lg } }}
      >
        <DialogTitle sx={{ pb: 1, px: { xs: 2, sm: 3 } }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="h6" fontWeight={800}>
              {editingOrg
                ? isHindi
                  ? "संस्थान विवरण संपादित करें"
                  : "Edit Organization"
                : isHindi
                ? "नया संस्थान जोड़ें"
                : "Add New Organization"}
            </Typography>
            <IconButton size="small" onClick={() => setDialogOpen(false)}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>
        </DialogTitle>

        <Divider />

        <form onSubmit={handleSubmitForm}>
          <DialogContent sx={{ py: 2.5, px: { xs: 2, sm: 3 } }}>
            <Stack spacing={2}>
              <AppInput
                label={isHindi ? "संस्थान का नाम" : "Organization Name"}
                placeholder={isHindi ? "उदा. श्री गणेश उत्सव समिति 2026, धर्मशाला ट्रस्ट..." : "e.g. Shri Ganesh Utsav Samiti..."}
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                startIcon={<CorporateFareIcon fontSize="small" />}
              />

              <AppInput
                select
                label={isHindi ? "संस्थान का प्रकार" : "Organization Type"}
                required
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              >
                {ORG_TYPES.map((t) => (
                  <MenuItem key={t.value} value={t.value}>
                    {t.icon} {isHindi ? t.label_hi : t.label_en}
                  </MenuItem>
                ))}
              </AppInput>

              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                <AppInput
                  label={isHindi ? "संपर्क फोन / मोबाइल" : "Contact Phone"}
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  startIcon={<PhoneIcon fontSize="small" />}
                />
                <AppInput
                  label={isHindi ? "ईमेल आईडी" : "Official Email"}
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  startIcon={<EmailIcon fontSize="small" />}
                />
              </Box>

              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                <AppInput
                  label={isHindi ? "ग्राम / शहर" : "City / Village"}
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  startIcon={<LocationOnIcon fontSize="small" />}
                />
                <AppInput
                  label={isHindi ? "पिनकोड" : "Pincode"}
                  value={formData.pincode}
                  onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                />
              </Box>

              <AppInput
                label={isHindi ? "पता / स्थान विवरण" : "Complete Address"}
                multiline
                rows={2}
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />

              {!editingOrg && (
                <Alert severity="info" sx={{ borderRadius: radius.sm }}>
                  <Typography variant="caption">
                    {isHindi
                      ? "💡 नया संस्थान बनते ही उसके लिए डिफ़ॉल्ट आयोजन प्रकार व खर्च श्रेणियां स्वतः तैयार हो जाएंगी।"
                      : "💡 Creating an organization will automatically seed default Event Types & Expense Categories for it."}
                  </Typography>
                </Alert>
              )}
            </Stack>
          </DialogContent>

          <Divider />

          <DialogActions sx={{ p: 2, px: { xs: 2, sm: 3 }, justifyContent: "space-between" }}>
            <AppButton variant="secondary" size="small" onClick={() => setDialogOpen(false)}>
              {t("common.cancel", "Cancel")}
            </AppButton>
            <AppButton
              variant="gradient"
              size="small"
              type="submit"
              loading={submitting}
            >
              {editingOrg
                ? isHindi
                  ? "अपडेट करें"
                  : "Update Organization"
                : isHindi
                ? "संस्थान बनाएं"
                : "Create Organization"}
            </AppButton>
          </DialogActions>
        </form>
      </Dialog>

      {/* ── DELETE CONFIRMATION DIALOG ── */}
      <Dialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: radius.lg } }}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Typography variant="h6" fontWeight={800} color="error.main">
            {isHindi ? "संस्थान हटाएं?" : "Delete Organization?"}
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ py: 2 }}>
          <Typography variant="body2" color="text.secondary">
            {isHindi
              ? `क्या आप वाकई '${orgToDelete?.name}' को हटाना चाहते हैं?`
              : `Are you sure you want to delete '${orgToDelete?.name}'?`}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, justifyContent: "space-between" }}>
          <AppButton variant="secondary" size="small" onClick={() => setDeleteConfirmOpen(false)}>
            {t("common.cancel", "Cancel")}
          </AppButton>
          <Button
            variant="contained"
            color="error"
            size="small"
            onClick={handleDeleteConfirm}
            disabled={deleting}
            sx={{ textTransform: "none", borderRadius: radius.md }}
          >
            {deleting ? (isHindi ? "हटा रहे हैं..." : "Deleting...") : (isHindi ? "हटाएं" : "Delete")}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
