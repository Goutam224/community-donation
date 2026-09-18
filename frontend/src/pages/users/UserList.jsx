import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Typography, Avatar, Stack, IconButton, Tooltip, Chip } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import PeopleIcon from "@mui/icons-material/People";
import SecurityIcon from "@mui/icons-material/Security";
import VerifiedIcon from "@mui/icons-material/Verified";
import UnpublishedIcon from "@mui/icons-material/Unpublished";
import toast from "react-hot-toast";

import PageHeader from "../../components/common/PageHeader";
import SearchToolbar from "../../components/common/SearchToolbar";
import AppTable from "../../components/common/AppTable";
import AppButton from "../../components/common/AppButton";
import StatusBadge from "../../components/common/StatusBadge";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import UserPermissionsDialog from "../../components/users/UserPermissionsDialog";
import {
  getUsersApi,
  deleteUserApi,
  toggleUserVerificationApi,
  updateUserPermissionsApi,
  updateUserApi,
} from "../../services/userService";
import useDebounce from "../../hooks/useDebounce";
import { colors, radius, shadows } from "../../design-system";
import { useLanguage } from "../../context/LanguageContext";
import { AuthContext } from "../../context/AuthContext";

export default function UserList() {
  const navigate = useNavigate();
  const { t, isHindi } = useLanguage();
  const { isSuperAdmin, isAdmin } = useContext(AuthContext);

  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [permissionsTarget, setPermissionsTarget] = useState(null);

  // Server-side pagination states
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [totalRows, setTotalRows] = useState(0);

  const debouncedSearch = useDebounce(search, 350);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch]);

  useEffect(() => {
    loadUsers();
  }, [page, rowsPerPage, debouncedSearch]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const params = {
        page: page + 1,
        per_page: rowsPerPage,
      };
      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }
      const response = await getUsersApi(params);
      const paginator = response?.data;
      const list = paginator?.data || response?.data?.data || response?.data || response || [];
      setUsers(Array.isArray(list) ? list : []);
      setTotalRows(paginator?.total ?? (Array.isArray(list) ? list.length : 0));
    } catch (err) {
      console.warn("Could not load users list", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await deleteUserApi(deleteTarget.id);
      toast.success(isHindi ? "उपयोगकर्ता को हटा दिया गया" : "User removed successfully");
      setDeleteTarget(null);
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHindi ? "उपयोगकर्ता को हटाने में विफल" : "Failed to delete user"));
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleToggleVerification = async (user) => {
    try {
      const res = await toggleUserVerificationApi(user.id);
      toast.success(res.message || (isHindi ? "सत्यापन स्थिति अपडेट हो गई" : "Verification updated"));
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || (isHindi ? "सत्यापन विफल रहा" : "Failed to toggle verification"));
    }
  };

  const columns = [
    {
      field: "name",
      headerName: isHindi ? "कार्यकर्ता / सदस्य" : "User / Member",
      flex: 1,
      minWidth: 180,
      renderCell: (params) => (
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar
            sx={{
              width: 36,
              height: 36,
              fontSize: "0.85rem",
              fontWeight: 700,
              background: colors.brand.gradient,
              color: "#FFFFFF",
            }}
          >
            {params.value?.charAt(0) || "U"}
          </Avatar>
          <Box>
            <Typography variant="body2" fontWeight={700} sx={{ lineHeight: 1.3 }}>
              {params.value}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              ID #{params.row.id}
            </Typography>
          </Box>
        </Stack>
      ),
    },
    {
      field: "email",
      headerName: isHindi ? "ईमेल पता" : "Email Address",
      flex: 1,
      minWidth: 170,
    },
    {
      field: "mobile",
      headerName: isHindi ? "मोबाइल" : "Mobile",
      width: 130,
      renderCell: (params) => params.value || "—",
    },
    {
      field: "role",
      headerName: isHindi ? "भूमिका / पद" : "Role",
      width: 140,
      renderCell: (params) => <StatusBadge status={params.value || "volunteer"} />,
    },
    {
      field: "email_verified_at",
      headerName: isHindi ? "सत्यापन स्थिति" : "Verification Status",
      width: 170,
      renderCell: (params) => {
        const isVerified = Boolean(params.value);
        return isVerified ? (
          <Chip
            size="small"
            label={isHindi ? "✅ सत्यापित" : "✅ Verified"}
            color="success"
            variant="filled"
            sx={{ fontWeight: 700, height: 24, fontSize: "0.75rem" }}
          />
        ) : (
          <Chip
            size="small"
            label={isHindi ? "⏳ सत्यापन लंबित" : "⏳ Pending Approval"}
            color="warning"
            variant="filled"
            sx={{ fontWeight: 700, height: 24, fontSize: "0.75rem" }}
          />
        );
      },
    },
    {
      field: "permissions_summary",
      headerName: isHindi ? "अधिकार स्थिति" : "Permissions",
      width: 160,
      renderCell: (params) => {
        const isSuper = params.row.role === "super_admin" || params.row.role === "admin";
        const count = Array.isArray(params.row.effective_permissions)
          ? params.row.effective_permissions.length
          : Array.isArray(params.row.permissions)
          ? params.row.permissions.length
          : 0;

        return isSuper ? (
          <Chip
            size="small"
            label={isHindi ? "👑 पूर्ण अधिकार" : "👑 Full Access"}
            color="primary"
            variant="filled"
            sx={{ fontWeight: 700, height: 24, fontSize: "0.75rem" }}
          />
        ) : (
          <Chip
            size="small"
            label={`${count} ${isHindi ? "अनुमतियां" : "Permissions"}`}
            variant="outlined"
            color="default"
            sx={{ fontWeight: 600, height: 24, fontSize: "0.75rem" }}
          />
        );
      },
    },
  ];

  const filtered = users;

  return (
    <Box sx={{ width: "100%", maxWidth: 1400, mx: "auto" }}>
      <PageHeader
        title={isHindi ? "कार्यकर्ता व टीम अधिकार प्रबंधन" : "Users & Team Permissions"}
        subtitle={isHindi ? "प्रशासक, संग्राहक और कार्यकर्ताओं के अधिकार व अनुमतियों का प्रबंधन" : "Manage volunteers, collectors, and configure granular access permissions"}
        icon={<PeopleIcon />}
        action={
          <AppButton
            variant="gradient"
            startIcon={<AddIcon />}
            onClick={() => navigate("/users/create")}
          >
            {isHindi ? "नया कार्यकर्ता जोड़ें" : "Register User"}
          </AppButton>
        }
      />

      <SearchToolbar
        search={search}
        setSearch={setSearch}
        placeholder={isHindi ? "नाम, ईमेल या भूमिका से खोजें..." : "Search users by name, email, or role..."}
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
        customActions={(row) => (
          <Stack direction="row" spacing={0.5}>
            <Tooltip
              title={
                row.email_verified_at
                  ? (isHindi ? "सत्यापन रद्द करें (Revoke)" : "Revoke Verification")
                  : (isHindi ? "खाता सत्यापित करें (Verify & Approve)" : "Verify & Approve Account")
              }
            >
              <IconButton
                size="small"
                color={row.email_verified_at ? "success" : "warning"}
                onClick={() => handleToggleVerification(row)}
                sx={{
                  p: 0.8,
                  borderRadius: radius.sm,
                  "&:hover": {
                    background: row.email_verified_at
                      ? "rgba(34, 197, 94, 0.12)"
                      : "rgba(245, 158, 11, 0.12)",
                  },
                }}
              >
                {row.email_verified_at ? (
                  <VerifiedIcon fontSize="small" />
                ) : (
                  <UnpublishedIcon fontSize="small" />
                )}
              </IconButton>
            </Tooltip>

            <Tooltip title={isHindi ? "अधिकार व अनुमतियां प्रबंधित करें" : "Manage Permissions"}>
              <IconButton
                size="small"
                color="primary"
                onClick={() => setPermissionsTarget(row)}
                sx={{
                  p: 0.8,
                  borderRadius: radius.sm,
                  "&:hover": {
                    background: colors.brand.subtleBg,
                  },
                }}
              >
                <SecurityIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        )}
        onDelete={isSuperAdmin ? (row) => setDeleteTarget(row) : null}
      />

      {/* Permissions Management Modal */}
      <UserPermissionsDialog
        open={Boolean(permissionsTarget)}
        onClose={() => setPermissionsTarget(null)}
        user={permissionsTarget}
        onSaved={loadUsers}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        loading={deleteLoading}
        title={isHindi ? "कार्यकर्ता को हटाएं" : "Remove Team Member"}
        message={
          isHindi
            ? `क्या आप वाकई "${deleteTarget?.name}" को हटाना चाहते हैं? उनकी सिस्टम पहुंच समाप्त हो जाएगी।`
            : `Are you sure you want to remove ${deleteTarget?.name}? They will lose access to the system.`
        }
      />
    </Box>
  );
}
