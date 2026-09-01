import { Box, IconButton, InputAdornment } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import AppInput from "./AppInput";
import { radius, shadows } from "../../design-system";
import { useLanguage } from "../../context/LanguageContext";

export default function SearchToolbar({
  search,
  setSearch,
  placeholder,
  actions,
  sx = {},
}) {
  const { t, isHindi } = useLanguage();
  const resolvedPlaceholder = placeholder || (isHindi ? "खोजें..." : "Search records...");
  return (
    <Box
      sx={{
        mb: 3,
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        alignItems: { xs: "stretch", sm: "center" },
        justifyContent: "space-between",
        gap: 2,
        ...sx,
      }}
    >
      <Box sx={{ flex: 1, maxWidth: { sm: 420 } }}>
        <AppInput
          placeholder={resolvedPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          startIcon={<SearchIcon fontSize="small" />}
          endAdornment={
            search ? (
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  onClick={() => setSearch("")}
                  edge="end"
                  sx={{ p: 0.5 }}
                >
                  <ClearIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : null
          }
        />
      </Box>

      {actions && (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
          {actions}
        </Box>
      )}
    </Box>
  );
}