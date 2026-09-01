import { useState, useEffect, useContext } from "react";
import {
  Box,
  Typography,
  Grid,
  Stack,
  Paper,
  Tabs,
  Tab,
  Avatar,
  Checkbox,
  Button,
  Chip,
  Alert,
  Divider,
  CircularProgress,
  IconButton,
  Tooltip,
  useTheme,
  useMediaQuery,
} from "@mui/material";
import SecurityIcon from "@mui/icons-material/Security";
import PersonIcon from "@mui/icons-material/Person";
import ShieldIcon from "@mui/icons-material/Shield";
import SaveIcon from "@mui/icons-material/Save";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import SearchIcon from "@mui/icons-material/Search";
import GroupIcon from "@mui/icons-material/Group";
import VolunteerActivismIcon from "@mui/icons-material/VolunteerActivism";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import LayersIcon from "@mui/icons-material/Layers";
import TuneIcon from "@mui/icons-material/Tune";
import CheckIcon from "@mui/icons-material/Check";
import toast from "react-hot-toast";

import PageHeader from "../../components/common/PageHeader";
import AppCard from "../../components/common/AppCard";
import AppButton from "../../components/common/AppButton";
import AppInput from "../../components/common/AppInput";
import StatusBadge from "../../components/common/StatusBadge";
import {
  getUsersApi,
  getPermissionsCatalogApi,
  updateUserPermissionsApi,
} from "../../services/userService";
import { useLanguage } from "../../context/LanguageContext";
import { AuthContext } from "../../context/AuthContext";
import { colors, radius, shadows } from "../../design-system";

export default function PermissionsManagement() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const isSmallMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const { t, isHindi } = useLanguage();
  const { user: currentUser } = useContext(AuthContext);

  const [activeTab, setActiveTab] = useState(0); // 0: User Permissions, 1: Roles Matrix
  const [users, setUsers] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [roleDefaults, setRoleDefaults] = useState({});
  const [loading, setLoading] = useState(true);

  // Selected user for editing
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [usersRes, catalogRes] = await Promise.all([
        getUsersApi(),
        getPermissionsCatalogApi(),
      ]);

      const userList = usersRes?.data?.data || usersRes?.data || usersRes || [];
      const safeUsers = Array.isArray(userList) ? userList : [];
      setUsers(safeUsers);

      const catalogData = catalogRes?.data || catalogRes || {};
      setCatalog(catalogData.catalogue || []);
      setRoleDefaults(catalogData.role_defaults || {});

      if (safeUsers.length > 0) {
        const first = safeUsers[0];
        setSelectedUserId(first.id);
        setSelectedPermissions(
          Array.isArray(first.effective_permissions)
            ? [...first.effective_permissions]
            : Array.isArray(first.permissions)
            ? [...first.permissions]
            : []
        );
      }
    } catch (err) {
      console.error("Failed to load permissions data:", err);
      toast.error(isHindi ? "डेटा लोड करने में विफल" : "Failed to load permissions data");
    } finally {
      setLoading(false);
    }
  };

  const selectedUser = users.find((u) => u.id === selectedUserId) || null;
  const isSelectedSuperAdmin =
    selectedUser?.role === "super_admin" || selectedUser?.role === "admin";

  const handleSelectUser = (u) => {
    setSelectedUserId(u.id);
    setSelectedPermissions(
      Array.isArray(u.effective_permissions)
        ? [...u.effective_permissions]
        : Array.isArray(u.permissions)
        ? [...u.permissions]
        : []
    );
  };

  const handleTogglePermission = (permKey) => {
    if (isSelectedSuperAdmin) return;
    setSelectedPermissions((prev) =>
      prev.includes(permKey)
        ? prev.filter((k) => k !== permKey)
        : [...prev, permKey]
    );
  };

  const handleToggleModule = (moduleKey, allModuleKeys) => {
    if (isSelectedSuperAdmin) return;
    const allSelected = allModuleKeys.every((k) => selectedPermissions.includes(k));
    if (allSelected) {
      setSelectedPermissions((prev) => prev.filter((k) => !allModuleKeys.includes(k)));
    } else {
      setSelectedPermissions((prev) => Array.from(new Set([...prev, ...allModuleKeys])));
    }
  };

  const handleResetToRoleDefaults = () => {
    if (!selectedUser) return;
    const role = selectedUser.role || "collector";
    const defaults = roleDefaults[role] || [];
    setSelectedPermissions(defaults);
    toast.success(
      isHindi
        ? `भूमिका '${role}' के लिए डिफ़ॉल्ट अनुमतियां लागू की गईं`
        : `Reset to defaults for ${role}`
    );
  };

  const handleSaveUserPermissions = async () => {
    if (!selectedUser) return;
    setSaving(true);
    try {
      await updateUserPermissionsApi(selectedUser.id, {
        permissions: selectedPermissions,
      });

      toast.success(
        isHindi
          ? `${selectedUser.name} के अधिकार सफलतापूर्वक अपडेट किए गए!`
          : `Permissions updated successfully for ${selectedUser.name}!`
      );

      // Update local state
      setUsers((prev) =>
        prev.map((u) =>
          u.id === selectedUser.id
            ? { ...u, permissions: selectedPermissions, effective_permissions: selectedPermissions }
            : u
        )
      );
    } catch (err) {
      console.error(err);
      toast.error(
        err.response?.data?.message ||
          (isHindi ? "अधिकार अपडेट करने में विफल" : "Failed to update permissions")
      );
    } finally {
      setSaving(false);
    }
  };

  // Filter users by search
  const filteredUsers = users.filter((u) => {
    const q = userSearch.toLowerCase().trim();
    if (!q) return true;
    return (
      (u.name && u.name.toLowerCase().includes(q)) ||
      (u.email && u.email.toLowerCase().includes(q)) ||
      (u.role && u.role.toLowerCase().includes(q))
    );
  });

  // KPI Calculations
  const adminCount = users.filter((u) => u.role === "super_admin" || u.role === "admin").length;
  const collectorCount = users.filter((u) => u.role === "collector").length;
  const treasurerCount = users.filter((u) => u.role === "treasurer").length;

  if (loading) {
    return (
      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 400, gap: 2 }}>
        <CircularProgress color="primary" />
        <Typography variant="body2" color="text.secondary">
          {isHindi ? "भूमिका व अधिकार लोड हो रहे हैं..." : "Loading roles & permissions..."}
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", maxWidth: 1400, mx: "auto", px: { xs: 1, sm: 2, md: 3 } }}>
      <PageHeader
        title={isHindi ? "भूमिका व अधिकार प्रबंधन" : "Roles & Permissions Management"}
        subtitle={
          isHindi
            ? "सिस्टम भूमिकाओं की क्षमताएं तय करें और कार्यकर्ताओं को व्यक्तिगत अधिकार प्रदान करें"
            : "Configure default role templates and assign customized granular permissions per user"
        }
        icon={<SecurityIcon />}
      />

      {/* ── TOP KPI SUMMARY CARDS ── */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
          gap: { xs: 1.2, sm: 2 },
          mb: 3,
        }}
      >
        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.5, sm: 2 },
            borderRadius: radius.md,
            border: "1px solid",
            borderColor: "divider",
            boxShadow: shadows.sm,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase" noWrap display="block">
              {isHindi ? "व्यवस्थापक" : "Administrators"}
            </Typography>
            <Typography variant="h5" fontWeight={900} color="primary.main" sx={{ my: 0.2, fontSize: { xs: "1.25rem", sm: "1.5rem" } }}>
              {adminCount}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap display="block">
              {isHindi ? "पूर्ण अधिकार" : "Full Access"}
            </Typography>
          </Box>
          <Avatar sx={{ bgcolor: colors.brand.subtleBg, color: "primary.main", width: { xs: 34, sm: 40 }, height: { xs: 34, sm: 40 }, ml: 1 }}>
            <ShieldIcon fontSize="small" />
          </Avatar>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.5, sm: 2 },
            borderRadius: radius.md,
            border: "1px solid",
            borderColor: "divider",
            boxShadow: shadows.sm,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase" noWrap display="block">
              {isHindi ? "चंदा संग्राहक" : "Collectors"}
            </Typography>
            <Typography variant="h5" fontWeight={900} color="success.main" sx={{ my: 0.2, fontSize: { xs: "1.25rem", sm: "1.5rem" } }}>
              {collectorCount}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap display="block">
              {isHindi ? "रसीद व संग्रह" : "Field Receipts"}
            </Typography>
          </Box>
          <Avatar sx={{ bgcolor: "rgba(16,185,129,0.12)", color: "success.main", width: { xs: 34, sm: 40 }, height: { xs: 34, sm: 40 }, ml: 1 }}>
            <VolunteerActivismIcon fontSize="small" />
          </Avatar>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.5, sm: 2 },
            borderRadius: radius.md,
            border: "1px solid",
            borderColor: "divider",
            boxShadow: shadows.sm,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase" noWrap display="block">
              {isHindi ? "कोषाध्यक्ष" : "Treasurers"}
            </Typography>
            <Typography variant="h5" fontWeight={900} color="warning.main" sx={{ my: 0.2, fontSize: { xs: "1.25rem", sm: "1.5rem" } }}>
              {treasurerCount}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap display="block">
              {isHindi ? "रोकड़ व खर्च" : "Cash & Expense"}
            </Typography>
          </Box>
          <Avatar sx={{ bgcolor: "rgba(245,158,11,0.12)", color: "warning.main", width: { xs: 34, sm: 40 }, height: { xs: 34, sm: 40 }, ml: 1 }}>
            <AccountBalanceWalletIcon fontSize="small" />
          </Avatar>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.5, sm: 2 },
            borderRadius: radius.md,
            border: "1px solid",
            borderColor: "divider",
            boxShadow: shadows.sm,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase" noWrap display="block">
              {isHindi ? "सुरक्षित मॉड्यूल" : "Modules"}
            </Typography>
            <Typography variant="h5" fontWeight={900} color="info.main" sx={{ my: 0.2, fontSize: { xs: "1.25rem", sm: "1.5rem" } }}>
              {catalog.length}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap display="block">
              {isHindi ? "नियंत्रित अधिकार" : "Protected RBAC"}
            </Typography>
          </Box>
          <Avatar sx={{ bgcolor: "rgba(14,165,233,0.12)", color: "info.main", width: { xs: 34, sm: 40 }, height: { xs: 34, sm: 40 }, ml: 1 }}>
            <LayersIcon fontSize="small" />
          </Avatar>
        </Paper>
      </Box>

      {/* ── TABS NAVIGATION ── */}
      <Paper
        elevation={0}
        sx={{
          borderRadius: radius.md,
          border: "1px solid",
          borderColor: "divider",
          mb: 3,
          backgroundColor: "background.paper",
        }}
      >
        <Tabs
          value={activeTab}
          onChange={(e, val) => setActiveTab(val)}
          indicatorColor="primary"
          textColor="primary"
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          sx={{
            px: { xs: 1, sm: 2 },
            "& .MuiTab-root": {
              minHeight: 48,
              py: 1,
              fontWeight: 700,
              textTransform: "none",
              fontSize: { xs: "0.85rem", sm: "0.95rem" },
            },
          }}
        >
          <Tab
            icon={<PersonIcon fontSize="small" />}
            iconPosition="start"
            label={isHindi ? "कार्यकर्ता अनुसार अधिकार" : "User-Specific Permissions"}
          />
          <Tab
            icon={<ShieldIcon fontSize="small" />}
            iconPosition="start"
            label={isHindi ? "डिफ़ॉल्ट भूमिका मैट्रिक्स" : "Role Capability Matrix"}
          />
        </Tabs>
      </Paper>

      {/* ────────────────────────────────────────────────────────── */}
      {/* TAB 0: USER-SPECIFIC PERMISSIONS ASSIGNMENT                */}
      {/* ────────────────────────────────────────────────────────── */}
      {activeTab === 0 && (
        <Box>
          {/* Mobile: Search & Slidable Horizontal User Picker */}
          {isMobile && (
            <Paper
              elevation={0}
              sx={{
                p: 1.5,
                mb: 2.5,
                borderRadius: radius.md,
                border: "1px solid",
                borderColor: "divider",
                backgroundColor: "background.paper",
              }}
            >
              <Box sx={{ mb: 1.5 }}>
                <AppInput
                  placeholder={isHindi ? "कार्यकर्ता खोजें..." : "Search member..."}
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  startIcon={<SearchIcon fontSize="small" />}
                  size="small"
                />
              </Box>

              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
                <Typography variant="caption" fontWeight={800} color="text.secondary" textTransform="uppercase">
                  {isHindi ? "कार्यकर्ता चुनें (स्लाइड करें)" : "Select Member (Swipe)"}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {filteredUsers.length} {isHindi ? "सदस्य" : "members"}
                </Typography>
              </Stack>

              {/* Horizontal Scrollable Strip */}
              <Box
                sx={{
                  display: "flex",
                  gap: 1.2,
                  overflowX: "auto",
                  pb: 1,
                  pt: 0.5,
                  WebkitOverflowScrolling: "touch",
                  scrollSnapType: "x mandatory",
                  "&::-webkit-scrollbar": { height: 5 },
                  "&::-webkit-scrollbar-thumb": {
                    backgroundColor: "divider",
                    borderRadius: 2,
                  },
                }}
              >
                {filteredUsers.map((u) => {
                  const isSelected = u.id === selectedUserId;
                  return (
                    <Box
                      key={u.id}
                      onClick={() => handleSelectUser(u)}
                      sx={{
                        flexShrink: 0,
                        scrollSnapAlign: "start",
                        p: 1.2,
                        px: 1.5,
                        borderRadius: radius.md,
                        cursor: "pointer",
                        border: "1.5px solid",
                        borderColor: isSelected ? "primary.main" : "divider",
                        bgcolor: isSelected ? colors.brand.subtleBg : "action.hover",
                        transition: "all 0.15s ease",
                        display: "flex",
                        alignItems: "center",
                        gap: 1.2,
                        minWidth: 160,
                        boxShadow: isSelected ? shadows.sm : "none",
                      }}
                    >
                      <Avatar
                        sx={{
                          width: 34,
                          height: 34,
                          fontSize: "0.85rem",
                          fontWeight: 800,
                          background: isSelected ? colors.brand.gradient : "action.selected",
                          color: isSelected ? "#FFFFFF" : "text.primary",
                        }}
                      >
                        {u.name?.charAt(0) || "U"}
                      </Avatar>
                      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                        <Typography variant="body2" fontWeight={800} noWrap sx={{ maxWidth: 105 }}>
                          {u.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" noWrap display="block" sx={{ maxWidth: 105 }}>
                          {u.role}
                        </Typography>
                      </Box>
                      {isSelected && (
                        <CheckIcon color="primary" sx={{ fontSize: 18 }} />
                      )}
                    </Box>
                  );
                })}
              </Box>
            </Paper>
          )}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "340px 1fr" },
              gap: 3,
              alignItems: "start",
              width: "100%",
            }}
          >
            {/* Desktop Left Column: Users Selector List */}
            {!isMobile && (
              <Box sx={{ width: "100%" }}>
                <AppCard
                  title={isHindi ? "कार्यकर्ता सूची" : "Team Members"}
                  subtitle={isHindi ? `कुल ${users.length} सदस्य` : `Total ${users.length} registered members`}
                  icon={<GroupIcon />}
                  headerBorder
                >
                  <Box sx={{ mb: 2 }}>
                    <AppInput
                      placeholder={isHindi ? "नाम, ईमेल या पद से खोजें..." : "Search user or role..."}
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      startIcon={<SearchIcon fontSize="small" />}
                      size="small"
                    />
                  </Box>

                  <Stack spacing={1.2} sx={{ maxHeight: 600, overflowY: "auto", pr: 0.5 }}>
                    {filteredUsers.map((u) => {
                      const isSelected = u.id === selectedUserId;
                      const isSuper = u.role === "super_admin" || u.role === "admin";
                      const permCount = Array.isArray(u.effective_permissions)
                        ? u.effective_permissions.length
                        : Array.isArray(u.permissions)
                        ? u.permissions.length
                        : 0;

                      return (
                        <Box
                          key={u.id}
                          onClick={() => handleSelectUser(u)}
                          sx={{
                            p: 1.5,
                            borderRadius: radius.md,
                            cursor: "pointer",
                            border: "1.5px solid",
                            borderColor: isSelected ? "primary.main" : "divider",
                            bgcolor: isSelected ? colors.brand.subtleBg : "background.paper",
                            boxShadow: isSelected ? shadows.sm : "none",
                            transition: "all 0.15s ease",
                            "&:hover": {
                              borderColor: "primary.light",
                              transform: "translateY(-1px)",
                            },
                          }}
                        >
                          <Stack direction="row" spacing={1.5} alignItems="center">
                            <Avatar
                              sx={{
                                width: 38,
                                height: 38,
                                fontWeight: 800,
                                background: isSelected ? colors.brand.gradient : "action.hover",
                                color: isSelected ? "#FFFFFF" : "text.primary",
                              }}
                            >
                              {u.name?.charAt(0) || "U"}
                            </Avatar>
                            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                              <Typography variant="body2" fontWeight={800} noWrap>
                                {u.name}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" noWrap display="block">
                                {u.email}
                              </Typography>
                              <Stack direction="row" spacing={0.8} sx={{ mt: 0.6 }} alignItems="center">
                                <StatusBadge status={u.role || "collector"} />
                                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                  {isSuper ? (isHindi ? "पूर्ण अधिकार" : "Full Access") : `${permCount} ${isHindi ? "अधिकार" : "perms"}`}
                                </Typography>
                              </Stack>
                            </Box>
                          </Stack>
                        </Box>
                      );
                    })}
                  </Stack>
                </AppCard>
              </Box>
            )}

            {/* Right Column: Permission Matrix for Selected User */}
            <Box sx={{ width: "100%", minWidth: 0 }}>
              {selectedUser ? (
                <AppCard
                  title={
                    isHindi
                      ? `अधिकार: ${selectedUser.name}`
                      : `Permissions: ${selectedUser.name}`
                  }
                  subtitle={`${selectedUser.email} • ${selectedUser.role?.toUpperCase()}`}
                  icon={<TuneIcon />}
                  headerBorder
                  action={
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ width: { xs: "100%", sm: "auto" }, mt: { xs: 1, sm: 0 } }}>
                      {!isSelectedSuperAdmin && (
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<RestartAltIcon fontSize="small" />}
                          onClick={handleResetToRoleDefaults}
                          fullWidth={isSmallMobile}
                          sx={{ textTransform: "none", borderRadius: radius.sm, fontSize: "0.8rem" }}
                        >
                          {isHindi ? "डिफ़ॉल्ट रीसेट" : "Reset Defaults"}
                        </Button>
                      )}
                      {!isSelectedSuperAdmin && (
                        <AppButton
                          variant="gradient"
                          size="small"
                          startIcon={<SaveIcon />}
                          loading={saving}
                          fullWidth={isSmallMobile}
                          onClick={handleSaveUserPermissions}
                        >
                          {isHindi ? "सुरक्षित करें" : "Save Changes"}
                        </AppButton>
                      )}
                    </Stack>
                  }
                >
                  {isSelectedSuperAdmin ? (
                    <Alert severity="info" icon={<CheckCircleIcon />} sx={{ borderRadius: radius.md, mb: 2 }}>
                      <Typography variant="subtitle2" fontWeight={800}>
                        {isHindi ? "पूर्ण प्रशासनिक अधिकार (Super Admin)" : "Unrestricted Administrator"}
                      </Typography>
                      <Typography variant="body2" sx={{ mt: 0.5 }}>
                        {isHindi
                          ? "यह कार्यकर्ता मुख्य व्यवस्थापक है। इनके पास सभी मॉड्यूल्स, रसीद, खर्च, परिवार व यूजर सेटिंग्स के पूर्ण अधिकार स्वतः प्राप्त हैं।"
                          : "This user is a Super Administrator and holds unrestricted access across all system features."}
                      </Typography>
                    </Alert>
                  ) : (
                    <Stack spacing={2.2}>
                      {catalog.map((module) => {
                        const permEntries = Object.entries(module.permissions || {});
                        const allKeys = permEntries.map(([k]) => k);
                        const allChecked = allKeys.length > 0 && allKeys.every((k) => selectedPermissions.includes(k));

                        return (
                          <Box
                            key={module.key}
                            sx={{
                              p: { xs: 1.5, sm: 2 },
                              borderRadius: radius.md,
                              border: "1px solid",
                              borderColor: "divider",
                              bgcolor: "background.paper",
                            }}
                          >
                            <Stack
                              direction="row"
                              alignItems="center"
                              justifyContent="space-between"
                              sx={{ pb: 1, mb: 1.5, borderBottom: "1px solid", borderColor: "divider" }}
                            >
                              <Typography variant="subtitle2" fontWeight={800} color="primary.main">
                                {isHindi ? module.title_hi : module.title_en}
                              </Typography>
                              <Button
                                size="small"
                                onClick={() => handleToggleModule(module.key, allKeys)}
                                sx={{ textTransform: "none", fontSize: "0.75rem", p: 0.2 }}
                              >
                                {allChecked
                                  ? isHindi
                                    ? "सभी हटाएं"
                                    : "Deselect All"
                                  : isHindi
                                  ? "सभी चुनें"
                                  : "Select All"}
                              </Button>
                            </Stack>

                            <Box
                              sx={{
                                display: "grid",
                                gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
                                gap: 1.2,
                              }}
                            >
                              {permEntries.map(([permKey, permMeta]) => {
                                const isChecked = selectedPermissions.includes(permKey);
                                const isDangerous = permKey.includes("delete");

                                return (
                                  <Box
                                    key={permKey}
                                    onClick={() => handleTogglePermission(permKey)}
                                    sx={{
                                      p: 1.2,
                                      borderRadius: radius.sm,
                                      border: "1px solid",
                                      borderColor: isChecked
                                        ? isDangerous
                                          ? "error.main"
                                          : "primary.main"
                                        : "divider",
                                      bgcolor: isChecked
                                        ? isDangerous
                                          ? "rgba(239, 68, 68, 0.08)"
                                          : colors.brand.subtleBg
                                        : "transparent",
                                      cursor: "pointer",
                                      transition: "all 0.15s ease",
                                      display: "flex",
                                      alignItems: "flex-start",
                                      gap: 1,
                                    }}
                                  >
                                    <Checkbox
                                      size="small"
                                      checked={isChecked}
                                      color={isDangerous ? "error" : "primary"}
                                      sx={{ p: 0.2, mt: 0.1 }}
                                    />
                                    <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                                      <Typography
                                        variant="body2"
                                        fontWeight={isChecked ? 700 : 500}
                                        color={isDangerous && isChecked ? "error.main" : "text.primary"}
                                        sx={{ lineHeight: 1.35, fontSize: { xs: "0.85rem", sm: "0.875rem" } }}
                                      >
                                        {isHindi ? permMeta.hi : permMeta.en}
                                      </Typography>
                                      <Typography
                                        variant="caption"
                                        color="text.secondary"
                                        sx={{ fontFamily: "monospace", fontSize: "0.72rem", wordBreak: "break-all" }}
                                      >
                                        {permKey}
                                      </Typography>
                                    </Box>
                                  </Box>
                                );
                              })}
                            </Box>
                          </Box>
                        );
                      })}

                      <Box sx={{ pt: 1, display: "flex", justifyContent: { xs: "stretch", sm: "flex-end" } }}>
                        <AppButton
                          variant="gradient"
                          size="medium"
                          startIcon={<SaveIcon />}
                          loading={saving}
                          fullWidth={isSmallMobile}
                          onClick={handleSaveUserPermissions}
                        >
                          {isHindi ? "अधिकार सुरक्षित करें" : "Save User Permissions"}
                        </AppButton>
                      </Box>
                    </Stack>
                  )}
                </AppCard>
              ) : (
                <AppCard>
                  <Box sx={{ textAlign: "center", py: 8 }}>
                    <Typography variant="body1" color="text.secondary">
                      {isHindi ? "कृपया किसी कार्यकर्ता का चयन करें" : "Please select a member to view or edit permissions"}
                    </Typography>
                  </Box>
                </AppCard>
              )}
            </Box>
          </Box>
        </Box>
      )}

      {/* ────────────────────────────────────────────────────────── */}
      {/* TAB 1: DEFAULT ROLES CAPABILITY MATRIX                     */}
      {/* ────────────────────────────────────────────────────────── */}
      {activeTab === 1 && (
        <Stack spacing={3}>
          <Alert severity="info" sx={{ borderRadius: radius.md }}>
            <Typography variant="subtitle2" fontWeight={800}>
              {isHindi ? "भूमिका आधारभूत टेम्पलेट्स (Role Templates)" : "Standard Role Capability Templates"}
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.5 }}>
              {isHindi
                ? "जब भी आप किसी नए कार्यकर्ता को कोई भूमिका सौंपते हैं, उन्हें नीचे दिए गए अधिकार स्वतः प्राप्त होते हैं। मुख्य व्यवस्थापक बाद में किसी भी कार्यकर्ता के लिए इन अधिकारों को कस्टमाइज़ कर सकते हैं।"
                : "When a new member is assigned a role, they automatically inherit the baseline capabilities shown below. Super Admins can customize individual overrides at any time."}
            </Typography>
          </Alert>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
              gap: 2.5,
            }}
          >
            {/* Role 1: Super Admin */}
            <AppCard
              title={isHindi ? "मुख्य व्यवस्थापक" : "Super Admin"}
              subtitle={isHindi ? "संस्था / समिति प्रमुख" : "Chief Organization Administrator"}
              icon={<ShieldIcon />}
              headerBorder
            >
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {isHindi
                  ? "सभी मॉड्यूल्स पर अप्रतिबंधित पूर्ण नियंत्रण। चंदा, खर्च, रसीद, आयोजन व टीम सेटिंग्स का पूर्ण अधिकार।"
                  : "Unrestricted access across all modules. Manages team permissions, financial settings, and deletions."}
              </Typography>
              <Stack spacing={1}>
                <Chip size="small" label={isHindi ? "चंदा व रसीद प्रबंधन" : "All Donations & Deletions"} color="primary" />
                <Chip size="small" label={isHindi ? "परिवार डायरेक्टरी" : "All Households & Families"} color="primary" />
                <Chip size="small" label={isHindi ? "रोकड़ सुपुर्दगी व संग्रह" : "Daily Collection & Cash Handover"} color="primary" />
                <Chip size="small" label={isHindi ? "खर्च व बिल वितरण" : "All Expenses & Disbursements"} color="primary" />
                <Chip size="small" label={isHindi ? "मास्टर श्रेणियां व आयोजन प्रकार" : "Master Categories & Event Types"} color="primary" />
                <Chip size="small" label={isHindi ? "लेखा रिपोर्ट व ऑडिट प्रिंटिंग" : "Financial Audit Reports & Printing"} color="primary" />
                <Chip size="small" label={isHindi ? "कार्यकर्ता व अधिकार प्रबंधन" : "User & Permission Management"} color="primary" />
              </Stack>
            </AppCard>

            {/* Role 2: Collector */}
            <AppCard
              title={isHindi ? "चंदा संग्राहक" : "Donation Collector"}
              subtitle={isHindi ? "फील्ड कार्यकर्ता / स्वयंसेवक" : "Field Worker / Collection Volunteer"}
              icon={<VolunteerActivismIcon />}
              headerBorder
            >
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {isHindi
                  ? "डोर-टू-डोर चंदा रसीदें काटना, परिवार सूची देखना और शाम को रोकड़ सुपुर्दगी (Handover) करना।"
                  : "Door-to-door collection, recording receipts, looking up households, and daily cash handovers."}
              </Typography>
              <Stack spacing={1}>
                <Chip size="small" label={isHindi ? "नयी चंदा रसीदें काटना" : "Record New Donations"} color="success" />
                <Chip size="small" label={isHindi ? "परिवार खोजना व नया जोड़ना" : "View Households & Register Families"} color="success" />
                <Chip size="small" label={isHindi ? "दैनिक संग्रह व रोकड़ हैंडओवर" : "View Daily Collection & Handover Cash"} color="success" />
                <Chip size="small" label={isHindi ? "रसीद हटाना (वैकल्पिक)" : "Delete Receipts (Configurable)"} variant="outlined" />
                <Chip size="small" label={isHindi ? "खर्च दर्ज करना (वैकल्पिक)" : "Manage Expenses (Configurable)"} variant="outlined" />
                <Chip size="small" label={isHindi ? "यूजर अधिकार (अवरुद्ध)" : "User Management (Restricted)"} variant="outlined" />
              </Stack>
            </AppCard>

            {/* Role 3: Treasurer */}
            <AppCard
              title={isHindi ? "कोषाध्यक्ष" : "Treasurer / Cashier"}
              subtitle={isHindi ? "रोकड़ व वित्तीय हिसाब प्रमुख" : "Financial Accounts & Cashier"}
              icon={<AccountBalanceWalletIcon />}
              headerBorder
            >
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {isHindi
                  ? "रोकड़ स्वीकारना, बिल व विक्रेता किश्त वितरण करना, और ऑडिट बैलेंस शीट देखना।"
                  : "Accepting cash handovers, recording expense disbursements, and verifying financial statements."}
              </Typography>
              <Stack spacing={1}>
                <Chip size="small" label={isHindi ? "चंदा रिकॉर्ड व ब्योरा" : "Record & View Donations"} color="warning" />
                <Chip size="small" label={isHindi ? "रोकड़ सुपुर्दगी स्वीकारना" : "Accept Cash Handovers"} color="warning" />
                <Chip size="small" label={isHindi ? "खर्च व बिल भुगतान दर्ज करना" : "Record Expenses & Installments"} color="warning" />
                <Chip size="small" label={isHindi ? "वित्तीय ऑडिट स्टेटमेंट देखना व प्रिंट" : "View & Print Audit Statements"} color="warning" />
                <Chip size="small" label={isHindi ? "मास्टर श्रेणियां (वैकल्पिक)" : "Master Categories (Configurable)"} variant="outlined" />
                <Chip size="small" label={isHindi ? "यूजर अधिकार (अवरुद्ध)" : "User Management (Restricted)"} variant="outlined" />
              </Stack>
            </AppCard>
          </Box>
        </Stack>
      )}
    </Box>
  );
}
