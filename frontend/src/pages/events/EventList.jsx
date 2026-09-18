import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EventIcon from "@mui/icons-material/Event";
import toast from "react-hot-toast";

import PageHeader from "../../components/common/PageHeader";
import SearchToolbar from "../../components/common/SearchToolbar";
import AppTable from "../../components/common/AppTable";
import AppButton from "../../components/common/AppButton";
import StatusBadge from "../../components/common/StatusBadge";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import {
  getEventsApi,
  deleteEventApi,
} from "../../services/eventService";
import useDebounce from "../../hooks/useDebounce";
import { colors } from "../../design-system";
import { useLanguage } from "../../context/LanguageContext";
import { AuthContext } from "../../context/AuthContext";

export default function EventList() {
  const navigate = useNavigate();
  const { t, isHindi } = useLanguage();
  const { can, isAdmin } = useContext(AuthContext);
  const [events, setEvents] = useState([]);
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
    loadEvents();
  }, [page, rowsPerPage, debouncedSearch]);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const params = {
        page: page + 1,
        per_page: rowsPerPage,
      };
      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }
      const response = await getEventsApi(params);
      const paginator = response?.data;
      const list = paginator?.data || response?.data?.data || response?.data || response || [];
      setEvents(Array.isArray(list) ? list : []);
      setTotalRows(paginator?.total ?? (Array.isArray(list) ? list.length : 0));
    } catch (error) {
      console.warn("Could not load events:", error);
      toast.error(isHindi ? "आयोजन सूची लोड करने में विफल" : "Failed to load events list");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await deleteEventApi(deleteTarget.id);
      toast.success(isHindi ? "आयोजन सफलतापूर्वक हटाया गया" : "Event deleted successfully");
      setDeleteTarget(null);
      loadEvents();
    } catch (err) {
      toast.error(isHindi ? "आयोजन हटाने में विफल" : "Failed to delete event");
    } finally {
      setDeleteLoading(false);
    }
  };

  const columns = [
    {
      field: "name",
      headerName: t("events.event_name", "Event Name"),
      flex: 1,
      minWidth: 200,
      renderCell: (params) => (
        <Typography variant="body2" fontWeight={700}>
          {params.value || params.row?.name || "Event"}
        </Typography>
      ),
    },
    {
      field: "type",
      headerName: t("events.event_type", "Event Type"),
      width: 150,
      renderCell: (params) => (
        <StatusBadge
          status={params.value || "festival"}
          label={params.value ? String(params.value).toUpperCase() : (isHindi ? "उत्सव" : "COMMUNITY")}
          variant="subtle"
        />
      ),
    },
    {
      field: "target_amount",
      headerName: t("events.target_amount", "Target (₹)"),
      width: 140,
      renderCell: (params) => (
        <Typography variant="body2" fontWeight={700}>
          ₹{Number(params.value || params.row?.target_amount || 0).toLocaleString("en-IN")}
        </Typography>
      ),
    },
    {
      field: "start_date",
      headerName: isHindi ? "आरंभ तिथि" : "Start Date",
      width: 140,
      renderCell: (params) => (
        <Typography variant="body2" color="text.secondary">
          {params.value
            ? new Date(params.value).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "—"}
        </Typography>
      ),
    },
    {
      field: "end_date",
      headerName: isHindi ? "समाप्ति तिथि" : "End Date",
      width: 140,
      renderCell: (params) => (
        <Typography variant="body2" color="text.secondary">
          {params.value
            ? new Date(params.value).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : (isHindi ? "जारी" : "Ongoing")}
        </Typography>
      ),
    },
    {
      field: "status",
      headerName: t("common.status", "Status"),
      width: 130,
      renderCell: (params) => {
        const row = params.row || {};
        let effStatus = row.status || params.value || "active";
        if (effStatus !== "cancelled") {
          const today = new Date().toISOString().slice(0, 10);
          const start = row.start_date ? String(row.start_date).slice(0, 10) : null;
          const end = row.end_date ? String(row.end_date).slice(0, 10) : null;
          if (end && today > end) {
            effStatus = "completed";
          } else if (start && today >= start) {
            effStatus = "active";
          } else if (start && today < start) {
            effStatus = "draft";
          }
        }
        return <StatusBadge status={effStatus} />;
      },
    },
  ];

  const filtered = events;

  return (
    <Box sx={{ width: "100%", maxWidth: 1400, mx: "auto" }}>
      <PageHeader
        title={t("events.title", "Events & Campaigns")}
        subtitle={isHindi ? "सामुदायिक उत्सव, अभियान व वित्तीय लक्ष्य प्रबंधित करें" : "Manage community events, festival drives, and target goals"}
        icon={<EventIcon />}
        action={
          (isAdmin || can("events.manage")) ? (
            <AppButton
              variant="gradient"
              size="medium"
              startIcon={<AddIcon />}
              onClick={() => navigate("/events/create")}
            >
              {t("events.add_button", "Add Event")}
            </AppButton>
          ) : null
        }
      />

      <SearchToolbar
        search={search}
        setSearch={setSearch}
        placeholder={isHindi ? "आयोजन के नाम या प्रकार से खोजें..." : "Search events by name or type..."}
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
        onView={(row) => navigate(`/events/${row.id}`)}
        onEdit={(isAdmin || can("events.manage")) ? (row) => navigate(`/events/${row.id}/edit`) : null}
        onDelete={can("events.delete") ? (row) => setDeleteTarget(row) : null}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        loading={deleteLoading}
        title={isHindi ? "आयोजन हटाएं" : "Delete Community Event"}
        message={
          isHindi
            ? `क्या आप वाकई "${deleteTarget?.name}" आयोजन को हटाना चाहते हैं? इससे जुड़े दान रिकॉर्ड प्रभावित हो सकते हैं।`
            : `Are you sure you want to delete "${deleteTarget?.name}"? All associated donation records might be affected.`
        }
      />
    </Box>
  );
}