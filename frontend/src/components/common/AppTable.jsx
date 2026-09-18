import { useState, useEffect } from "react";
import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  IconButton,
  Stack,
  Box,
  Typography,
  CircularProgress,
  Tooltip,
} from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import InboxOutlinedIcon from "@mui/icons-material/InboxOutlined";
import { colors, shadows, radius, transitions } from "../../design-system";
import { useLanguage } from "../../context/LanguageContext";

export default function AppTable({
  columns = [],
  rows = [],
  loading = false,
  onView,
  onEdit,
  onDelete,
  customActions,
  emptyMessage,
  // Pagination Props
  pagination = true,
  page: controlledPage,
  rowsPerPage: controlledRowsPerPage,
  totalRows: controlledTotalRows,
  onPageChange,
  onRowsPerPageChange,
  rowsPerPageOptions = [10, 20, 50, 100],
}) {
  const { t, isHindi } = useLanguage();
  const hasActions = Boolean(onView || onEdit || onDelete || customActions);
  const resolvedEmptyMsg = emptyMessage || t("common.no_records", "No records found");

  const isServerPagination = typeof onPageChange === "function";

  // Client-side pagination state fallback
  const [clientPage, setClientPage] = useState(0);
  const [clientRowsPerPage, setClientRowsPerPage] = useState(controlledRowsPerPage || 20);

  // Reset client page if filtered rows shrink
  useEffect(() => {
    if (!isServerPagination && clientPage > 0 && clientPage * clientRowsPerPage >= rows.length) {
      setClientPage(0);
    }
  }, [rows.length, isServerPagination, clientPage, clientRowsPerPage]);

  const activePage = isServerPagination ? (controlledPage ?? 0) : clientPage;
  const activeRowsPerPage = isServerPagination ? (controlledRowsPerPage ?? 20) : clientRowsPerPage;
  const totalCount = isServerPagination ? (controlledTotalRows ?? rows.length) : rows.length;

  const safePage = totalCount > 0
    ? Math.min(activePage, Math.max(0, Math.ceil(totalCount / activeRowsPerPage) - 1))
    : 0;

  const displayedRows = isServerPagination
    ? rows
    : pagination
    ? rows.slice(safePage * activeRowsPerPage, safePage * activeRowsPerPage + activeRowsPerPage)
    : rows;

  const handlePageChange = (event, newPage) => {
    if (isServerPagination) {
      onPageChange(event, newPage);
    } else {
      setClientPage(newPage);
    }
  };

  const handleRowsPerPageChange = (event) => {
    if (isServerPagination) {
      if (onRowsPerPageChange) {
        onRowsPerPageChange(event);
      }
    } else {
      setClientRowsPerPage(parseInt(event.target.value, 10));
      setClientPage(0);
    }
  };

  return (
    <Paper
      elevation={0}
      sx={{
        borderRadius: radius.lg,
        border: "1px solid",
        borderColor: "divider",
        backgroundColor: "background.paper",
        boxShadow: (theme) =>
          theme.palette.mode === "dark" ? shadows.card.dark : shadows.card.light,
        overflow: "hidden",
        transition: transitions.normal,
      }}
    >
      <TableContainer sx={{ overflowX: "auto" }}>
        <Table sx={{ minWidth: 650 }}>
          <TableHead>
            <TableRow
              sx={{
                backgroundColor: (theme) =>
                  theme.palette.mode === "dark"
                    ? "rgba(255, 255, 255, 0.03)"
                    : "rgba(248, 250, 252, 0.9)",
              }}
            >
              {columns.map((column) => (
                <TableCell
                  key={column.field}
                  align={column.align || "left"}
                  sx={{
                    fontWeight: 700,
                    fontSize: "0.75rem",
                    color: "text.secondary",
                    textTransform: "uppercase",
                    letterSpacing: "0.6px",
                    py: 1.6,
                    px: 2.2,
                    width: column.width,
                    minWidth: column.minWidth,
                    borderColor: "divider",
                    whiteSpace: "nowrap",
                  }}
                >
                  {column.headerName}
                </TableCell>
              ))}

              {hasActions && (
                <TableCell
                  align="right"
                  sx={{
                    fontWeight: 700,
                    fontSize: "0.75rem",
                    color: "text.secondary",
                    textTransform: "uppercase",
                    letterSpacing: "0.6px",
                    py: 1.6,
                    pr: 2.5,
                    borderColor: "divider",
                    whiteSpace: "nowrap",
                  }}
                >
                  {t("common.actions", "Actions")}
                </TableCell>
              )}
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (hasActions ? 1 : 0)}
                  align="center"
                  sx={{ py: 8 }}
                >
                  <CircularProgress size={32} color="primary" />
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 1.5, fontWeight: 600 }}
                  >
                    {t("common.loading", "Loading...")}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : displayedRows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (hasActions ? 1 : 0)}
                  align="center"
                  sx={{ py: 8 }}
                >
                  <InboxOutlinedIcon
                    sx={{ fontSize: 44, color: "text.disabled", mb: 1 }}
                  />
                  <Typography
                    variant="body2"
                    fontWeight={600}
                    color="text.secondary"
                  >
                    {resolvedEmptyMsg}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              displayedRows.map((row, index) => (
                <TableRow
                  key={row.id || index}
                  hover
                  sx={{
                    transition: "background-color 0.15s ease",
                    "&:last-child td, &:last-child th": { border: 0 },
                  }}
                >
                  {columns.map((column) => (
                    <TableCell
                      key={column.field}
                      align={column.align || "left"}
                      sx={{ py: 1.6, px: 2.2, borderColor: "divider" }}
                    >
                      {column.renderCell
                        ? column.renderCell({ value: row[column.field], row })
                        : row[column.field] !== undefined &&
                          row[column.field] !== null
                        ? String(row[column.field])
                        : "—"}
                    </TableCell>
                  ))}

                  {hasActions && (
                    <TableCell
                      align="right"
                      sx={{ py: 1.6, pr: 2, borderColor: "divider" }}
                    >
                      <Stack
                        direction="row"
                        spacing={0.5}
                        justifyContent="flex-end"
                        alignItems="center"
                      >
                        {customActions && customActions(row)}

                        {onView && (
                          <Tooltip title={isHindi ? "विवरण देखें" : "View Details"}>
                            <IconButton
                              size="small"
                              color="info"
                              onClick={() => onView(row)}
                              sx={{
                                p: 0.8,
                                borderRadius: radius.sm,
                                "&:hover": {
                                  background: "rgba(14, 165, 233, 0.1)",
                                },
                              }}
                            >
                              <VisibilityOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}

                        {onEdit && (
                          <Tooltip title={isHindi ? "संपादित करें" : "Edit Record"}>
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => onEdit(row)}
                              sx={{
                                p: 0.8,
                                borderRadius: radius.sm,
                                "&:hover": {
                                  background: "rgba(99, 102, 241, 0.1)",
                                },
                              }}
                            >
                              <EditOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}

                        {onDelete && (
                          <Tooltip title={isHindi ? "हटाएं" : "Delete Record"}>
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => onDelete(row)}
                              sx={{
                                p: 0.8,
                                borderRadius: radius.sm,
                                "&:hover": {
                                  background: "rgba(239, 68, 68, 0.1)",
                                },
                              }}
                            >
                              <DeleteOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {pagination && (
        <TablePagination
          rowsPerPageOptions={rowsPerPageOptions}
          component="div"
          count={totalCount}
          rowsPerPage={activeRowsPerPage}
          page={safePage}
          onPageChange={handlePageChange}
          onRowsPerPageChange={handleRowsPerPageChange}
          labelRowsPerPage={isHindi ? "प्रति पृष्ठ:" : "Rows per page:"}
          labelDisplayedRows={({ from, to, count }) =>
            isHindi
              ? `${count !== -1 ? count : `से अधिक ${to}`} में से ${from}–${to}`
              : `${from}–${to} of ${count !== -1 ? count : `more than ${to}`}`
          }
          sx={{
            borderTop: "1px solid",
            borderColor: "divider",
            backgroundColor: (theme) =>
              theme.palette.mode === "dark"
                ? "rgba(255, 255, 255, 0.02)"
                : "rgba(248, 250, 252, 0.6)",
            px: 2,
            py: 0.5,
            ".MuiTablePagination-selectLabel, .MuiTablePagination-displayedRows": {
              fontSize: "0.85rem",
              fontWeight: 600,
              color: "text.secondary",
            },
            ".MuiTablePagination-select": {
              fontSize: "0.85rem",
              fontWeight: 700,
            },
          }}
        />
      )}
    </Paper>
  );
}