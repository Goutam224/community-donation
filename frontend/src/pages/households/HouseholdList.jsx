import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Typography, Stack, Avatar } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import HomeIcon from "@mui/icons-material/Home";
import toast from "react-hot-toast";

import PageHeader from "../../components/common/PageHeader";
import SearchToolbar from "../../components/common/SearchToolbar";
import AppTable from "../../components/common/AppTable";
import AppButton from "../../components/common/AppButton";
import StatusBadge from "../../components/common/StatusBadge";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import {
  getHouseholdsApi,
  deleteHouseholdApi,
} from "../../services/householdService";
import useDebounce from "../../hooks/useDebounce";
import { colors } from "../../design-system";
import { useLanguage } from "../../context/LanguageContext";
import { AuthContext } from "../../context/AuthContext";

export default function HouseholdList() {
  const navigate = useNavigate();
  const { t, isHindi } = useLanguage();
  const { can, isAdmin } = useContext(AuthContext);
  const [households, setHouseholds] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Server-side pagination states
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [totalRows, setTotalRows] = useState(0);

  const debouncedSearch = useDebounce(search, 350);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch]);

  useEffect(() => {
    loadHouseholds();
  }, [page, rowsPerPage, debouncedSearch]);

  const loadHouseholds = async () => {
    setLoading(true);
    try {
      const params = {
        page: page + 1,
        per_page: rowsPerPage,
      };
      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }
      const response = await getHouseholdsApi(params);
      const paginator = response?.data;
      const list = paginator?.data || response?.data?.data || response?.data || response || [];
      setHouseholds(Array.isArray(list) ? list : []);
      setTotalRows(paginator?.total ?? (Array.isArray(list) ? list.length : 0));
    } catch (error) {
      console.warn("Could not load households:", error);
      toast.error(isHindi ? "परिवार सूची लोड करने में विफल" : "Failed to load households");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await deleteHouseholdApi(deleteTarget.id);
      toast.success(isHindi ? "परिवार सफलतापूर्वक हटाया गया" : "Household removed successfully");
      setDeleteTarget(null);
      loadHouseholds();
    } catch (err) {
      toast.error(isHindi ? "परिवार हटाने में विफल" : "Failed to delete household");
    } finally {
      setDeleteLoading(false);
    }
  };

  const columns = [
    {
      field: "name",
      headerName: t("households.head_name", "Household / Head"),
      flex: 1,
      minWidth: 180,
      renderCell: (params) => {
        const name = params.row?.name || params.row?.head_name || "Household";
        const initial = (typeof name === "string" && name.trim().length > 0)
          ? name.trim().charAt(0).toUpperCase()
          : "H";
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
              {initial}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" fontWeight={700} sx={{ lineHeight: 1.3 }}>
                {name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {params.row?.mobile || "-"}
              </Typography>
            </Box>
          </Stack>
        );
      },
    },
    {
      field: "house_number",
      headerName: isHindi ? "मकान नंबर" : "House No",
      width: 120,
      renderCell: (params) => (
        <Typography variant="body2" fontWeight={600} color="text.secondary">
          {params.value || params.row?.address || "-"}
        </Typography>
      ),
    },
    {
      field: "area",
      headerName: t("households.area", "Area / Colony"),
      width: 160,
      renderCell: (params) => (
        <Typography variant="body2">
          {params.value || "-"}
        </Typography>
      ),
    },
    {
      field: "city",
      headerName: t("households.city", "City"),
      width: 130,
      renderCell: (params) => (
        <Typography variant="body2">
          {params.value || "-"}
        </Typography>
      ),
    },
    {
      field: "status",
      headerName: t("common.status", "Status"),
      width: 120,
      renderCell: (params) => (
        <StatusBadge status={params.value || "active"} />
      ),
    },
  ];

  const filtered = households;

  return (
    <Box sx={{ width: "100%", maxWidth: 1400, mx: "auto" }}>
      <PageHeader
        title={t("households.title", "Households")}
        subtitle={isHindi ? "सामुदायिक परिवार, मुखिया व संपर्क सूची प्रबंधित करें" : "Manage registered community households, family heads, and contacts"}
        icon={<HomeIcon />}
        action={
          (isAdmin || can("households.create")) ? (
            <AppButton
              variant="gradient"
              size="medium"
              startIcon={<AddIcon />}
              onClick={() => navigate("/households/create")}
            >
              {t("households.add_button", "Add Household")}
            </AppButton>
          ) : null
        }
      />

      <SearchToolbar
        search={search}
        setSearch={setSearch}
        placeholder={isHindi ? "मुखिया का नाम, मोबाइल नंबर, क्षेत्र से खोजें..." : "Search by head name, mobile, area..."}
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
        onView={(row) => navigate(`/households/${row.id}`)}
        onEdit={(isAdmin || can("households.edit")) ? (row) => navigate(`/households/${row.id}/edit`) : null}
        onDelete={can("households.delete") ? (row) => setDeleteTarget(row) : null}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        loading={deleteLoading}
        title={isHindi ? "परिवार हटाएं" : "Delete Household"}
        message={
          isHindi
            ? `क्या आप वाकई "${deleteTarget?.name || deleteTarget?.head_name}" परिवार को हटाना चाहते हैं? इससे जुड़े सभी रिकॉर्ड असंबद्ध हो जाएंगे।`
            : `Are you sure you want to remove ${deleteTarget?.name || deleteTarget?.head_name}? All records under this household will be unlinked.`
        }
      />
    </Box>
  );
}