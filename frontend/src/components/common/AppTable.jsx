import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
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
}) {
  const { t, isHindi } = useLanguage();
  const hasActions = Boolean(onView || onEdit || onDelete || customActions);
  const resolvedEmptyMsg = emptyMessage || t("common.no_records", "No records found");

  return (
    <TableContainer
      component={Paper}
      elevation={0}
      sx={{
        borderRadius: radius.lg,
        border: "1px solid",
        borderColor: "divider",
        backgroundColor: "background.paper",
        boxShadow: (theme) =>
          theme.palette.mode === "dark" ? shadows.card.dark : shadows.card.light,
        overflowX: "auto",
        transition: transitions.normal,
      }}
    >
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
          ) : rows.length === 0 ? (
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
            rows.map((row, index) => (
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
  );
}