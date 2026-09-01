import { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Stack,
  Avatar,
  Checkbox,
  FormControlLabel,
  FormGroup,
  Divider,
  Chip,
  Alert,
  IconButton,
  Button,
  Grid,
  useTheme,
  useMediaQuery,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import SecurityIcon from "@mui/icons-material/Security";
import SaveIcon from "@mui/icons-material/Save";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import toast from "react-hot-toast";

import AppButton from "../common/AppButton";
import StatusBadge from "../common/StatusBadge";
import {
  getPermissionsCatalogApi,
  updateUserPermissionsApi,
} from "../../services/userService";
import { useLanguage } from "../../context/LanguageContext";
import { colors, radius } from "../../design-system";

export default function UserPermissionsDialog({ open, onClose, user, onSaved }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const { t, isHindi } = useLanguage();
  const [catalog, setCatalog] = useState([]);
  const [roleDefaults, setRoleDefaults] = useState({});
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      loadCatalog();
      if (user) {
        setSelectedPermissions(
          Array.isArray(user.effective_permissions)
            ? [...user.effective_permissions]
            : Array.isArray(user.permissions)
            ? [...user.permissions]
            : []
        );
      }
    }
  }, [open, user]);

  const loadCatalog = async () => {
    try {
      setLoading(true);
      const res = await getPermissionsCatalogApi();
      const data = res.data || res;
      setCatalog(data.catalogue || []);
      setRoleDefaults(data.role_defaults || {});
    } catch (err) {
      console.error("Failed to load permission catalog:", err);
    } finally {
      setLoading(false);
    }
  };

  const isSuperAdmin = user?.role === "super_admin" || user?.role === "admin";

  const handleToggle = (permKey) => {
    if (isSuperAdmin) return;
    setSelectedPermissions((prev) =>
      prev.includes(permKey)
        ? prev.filter((k) => k !== permKey)
        : [...prev, permKey]
    );
  };

  const handleToggleModule = (moduleKey, allModuleKeys) => {
    if (isSuperAdmin) return;
    const allSelected = allModuleKeys.every((k) => selectedPermissions.includes(k));
    if (allSelected) {
      setSelectedPermissions((prev) => prev.filter((k) => !allModuleKeys.includes(k)));
    } else {
      setSelectedPermissions((prev) => Array.from(new Set([...prev, ...allModuleKeys])));
    }
  };

  const handleResetDefaults = () => {
    const role = user?.role || "collector";
    const defaults = roleDefaults[role] || [];
    setSelectedPermissions(defaults);
    toast.success(
      isHindi
        ? `भूमिका '${role}' के लिए डिफ़ॉल्ट अनुमतियां सेट कर दी गईं`
        : `Reset to standard defaults for role: ${role}`
    );
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await updateUserPermissionsApi(user.id, {
        permissions: selectedPermissions,
      });
      toast.success(
        isHindi
          ? "अनुमतियां सफलतापूर्वक अपडेट कर दी गईं!"
          : "User permissions updated successfully!"
      );
      if (onSaved) onSaved();
      onClose();
    } catch (err) {
      console.error("Error saving permissions:", err);
      toast.error(
        err.response?.data?.message ||
          (isHindi ? "अनुमतियां सहेजने में विफल" : "Failed to update permissions")
      );
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      fullScreen={isMobile}
      PaperProps={{
        sx: {
          borderRadius: isMobile ? 0 : 3,
          maxHeight: isMobile ? "100vh" : "90vh",
        },
      }}
    >
      {/* Dialog Header */}
      <DialogTitle sx={{ pb: 1.5, px: { xs: 2, sm: 3 } }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
            <Box
              sx={{
                width: { xs: 36, sm: 42 },
                height: { xs: 36, sm: 42 },
                borderRadius: 2.5,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
                color: "#FFFFFF",
                flexShrink: 0,
              }}
            >
              <SecurityIcon fontSize={isMobile ? "small" : "medium"} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h6" fontWeight={800} noWrap sx={{ fontSize: { xs: "1rem", sm: "1.25rem" } }}>
                {isHindi ? "अधिकार व अनुमतियां प्रबंधन" : "Manage User Permissions"}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap display="block">
                {user.name} ({user.email})
              </Typography>
            </Box>
          </Stack>
          <IconButton size="small" onClick={onClose} sx={{ ml: 1 }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ py: 2, px: { xs: 2, sm: 3 } }}>
        {/* User Summary Card */}
        <Box
          sx={{
            p: 1.8,
            mb: 2.5,
            borderRadius: 2.5,
            bgcolor: "action.hover",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
            <Avatar
              sx={{
                width: 38,
                height: 38,
                fontWeight: 800,
                background: colors.brand.gradient,
                color: "#FFFFFF",
                flexShrink: 0,
              }}
            >
              {user.name?.charAt(0) || "U"}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle2" fontWeight={800} noWrap>
                {user.name}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap display="block">
                {user.mobile || user.email}
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            <StatusBadge status={user.role || "collector"} />
            {!isSuperAdmin && (
              <Button
                size="small"
                variant="outlined"
                startIcon={<RestartAltIcon fontSize="small" />}
                onClick={handleResetDefaults}
                sx={{ textTransform: "none", borderRadius: 2, fontSize: "0.75rem", py: 0.4 }}
              >
                {isHindi ? "डिफ़ॉल्ट सेट करें" : "Reset Defaults"}
              </Button>
            )}
          </Stack>
        </Box>

        {isSuperAdmin && (
          <Alert severity="info" icon={<CheckCircleIcon />} sx={{ borderRadius: 2.5, mb: 2 }}>
            <Typography variant="subtitle2" fontWeight={800}>
              {isHindi ? "पूर्ण प्रशासनिक अधिकार (Super Admin)" : "Full Administrator Rights"}
            </Typography>
            <Typography variant="body2">
              {isHindi
                ? "यह कार्यकर्ता मुख्य व्यवस्थापक है और इसके पास सभी सिस्टम फीचर्स के पूर्ण अधिकार स्वतः हैं।"
                : "This user is an administrator and automatically has full access across all operations."}
            </Typography>
          </Alert>
        )}

        {/* Modules & Granular Checkboxes */}
        {!isSuperAdmin && (
          <Stack spacing={2}>
            {catalog.map((module) => {
              const permEntries = Object.entries(module.permissions || {});
              const allKeys = permEntries.map(([k]) => k);
              const allChecked = allKeys.length > 0 && allKeys.every((k) => selectedPermissions.includes(k));

              return (
                <Box
                  key={module.key}
                  sx={{
                    p: { xs: 1.5, sm: 2 },
                    borderRadius: 2.5,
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
                          onClick={() => handleToggle(permKey)}
                          sx={{
                            p: 1.2,
                            borderRadius: 2,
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
          </Stack>
        )}
      </DialogContent>

      <Divider />

      <DialogActions sx={{ p: { xs: 1.5, sm: 2 }, justifyContent: "space-between", flexWrap: "wrap", gap: 1 }}>
        <Typography variant="caption" color="text.secondary">
          {isSuperAdmin
            ? isHindi
              ? "पूर्ण अधिकार सक्रिय"
              : "Full permissions active"
            : `${selectedPermissions.length} ${isHindi ? "अधिकार सक्रिय" : "permissions granted"}`}
        </Typography>

        <Stack direction="row" spacing={1.5}>
          <AppButton variant="secondary" size="small" onClick={onClose}>
            {t("common.cancel", "Cancel")}
          </AppButton>
          {!isSuperAdmin && (
            <AppButton
              variant="gradient"
              size="small"
              startIcon={<SaveIcon />}
              loading={saving}
              onClick={handleSave}
            >
              {isHindi ? "अधिकार सुरक्षित करें" : "Save Permissions"}
            </AppButton>
          )}
        </Stack>
      </DialogActions>
    </Dialog>
  );
}
