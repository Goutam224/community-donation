import { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Stack,
  IconButton,
  Button,
  Divider,
  Paper,
  Chip,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import CategoryIcon from "@mui/icons-material/Category";
import toast from "react-hot-toast";

import AppInput from "./AppInput";
import AppButton from "./AppButton";
import {
  getMasterCategoriesApi,
  createMasterCategoryApi,
  deleteMasterCategoryApi,
} from "../../services/categoryService";
import { useLanguage } from "../../context/LanguageContext";
import { radius, colors } from "../../design-system";

export default function MasterCategoryDialog({
  open,
  onClose,
  type = "event_type", // 'event_type' | 'expense_category' | 'expense_cause'
  onSuccess,
}) {
  const { isHindi } = useLanguage();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  // New category form
  const [nameEn, setNameEn] = useState("");
  const [nameHi, setNameHi] = useState("");

  const getTitle = () => {
    switch (type) {
      case "event_type":
        return isHindi ? "आयोजन प्रकार (Event Types) प्रबंधन" : "Manage Event Types";
      case "expense_category":
        return isHindi ? "खर्चा श्रेणियां (Expense Categories) प्रबंधन" : "Manage Expense Categories";
      case "expense_cause":
        return isHindi ? "खर्चा हेतु / कारण (Expense Causes) प्रबंधन" : "Manage Expense Causes";
      default:
        return isHindi ? "श्रेणी प्रबंधन" : "Manage Categories";
    }
  };

  useEffect(() => {
    if (open) {
      loadCategories();
    }
  }, [open, type]);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const res = await getMasterCategoriesApi(type);
      const list = res?.data?.data || res?.data || [];
      setCategories(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error(err);
      toast.error(isHindi ? "श्रेणियां लोड करने में विफल" : "Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!nameEn.trim()) {
      toast.error(isHindi ? "कृपया अंग्रेजी नाम दर्ज करें" : "Please enter English name");
      return;
    }

    setCreating(true);
    try {
      const res = await createMasterCategoryApi({
        type,
        name_en: nameEn.trim(),
        name_hi: nameHi.trim() || nameEn.trim(),
      });
      toast.success(isHindi ? "नई श्रेणी जोड़ी गई!" : "New category added!");
      setNameEn("");
      setNameHi("");
      loadCategories();
      if (onSuccess) {
        onSuccess(res?.data?.data);
      }
    } catch (err) {
      console.error(err);
      toast.error(
        err.response?.data?.message || (isHindi ? "जोड़ने में विफल" : "Failed to add category")
      );
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (
      !window.confirm(
        isHindi
          ? `क्या आप वाकई "${name}" श्रेणी हटाना चाहते हैं?`
          : `Are you sure you want to delete "${name}"?`
      )
    ) {
      return;
    }

    try {
      await deleteMasterCategoryApi(id);
      toast.success(isHindi ? "श्रेणी हटा दी गई" : "Category deleted");
      loadCategories();
      if (onSuccess) {
        onSuccess();
      }
    } catch (err) {
      console.error(err);
      toast.error(isHindi ? "हटाने में विफल" : "Failed to delete");
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { borderRadius: radius.lg } }}
    >
      <DialogTitle sx={{ pb: 1, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Stack direction="row" spacing={1.2} alignItems="center">
          <CategoryIcon color="primary" />
          <Typography variant="h6" fontWeight={800}>
            {getTitle()}
          </Typography>
        </Stack>
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ pt: 2.5 }}>
        {/* Quick Add Form */}
        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 3,
            borderRadius: radius.md,
            bgcolor: colors.brand.subtleBg,
            border: "1px solid",
            borderColor: "divider",
          }}
        >
          <Typography variant="subtitle2" fontWeight={800} color="primary.main" sx={{ mb: 1.5 }}>
            {isHindi ? "+ नई श्रेणी / विकल्प जोड़ें" : "+ Add New Category / Option"}
          </Typography>

          <Box component="form" onSubmit={handleCreate}>
            <Stack spacing={1.5}>
              <AppInput
                size="small"
                label={isHindi ? "अंग्रेजी नाम (English Name)" : "English Name"}
                placeholder="e.g. Waterproof Tent & Pandal"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                required
              />
              <AppInput
                size="small"
                label={isHindi ? "हिंदी नाम (Hindi Name)" : "Hindi Name"}
                placeholder="जैसे: वाटरप्रूफ टेंट व पांडाल"
                value={nameHi}
                onChange={(e) => setNameHi(e.target.value)}
              />
              <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                <AppButton
                  type="submit"
                  size="small"
                  variant="gradient"
                  startIcon={<AddIcon />}
                  loading={creating}
                >
                  {isHindi ? "जोड़ें (Add)" : "Add Option"}
                </AppButton>
              </Box>
            </Stack>
          </Box>
        </Paper>

        {/* Existing Categories List */}
        <Typography variant="caption" fontWeight={800} color="text.secondary" textTransform="uppercase" sx={{ mb: 1, display: "block" }}>
          {isHindi ? `मौजूदा श्रेणियां (${categories.length})` : `Existing Options (${categories.length})`}
        </Typography>

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
            <CircularProgress size={28} />
          </Box>
        ) : categories.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: "center" }}>
            {isHindi ? "कोई श्रेणी उपलब्ध नहीं है।" : "No categories found."}
          </Typography>
        ) : (
          <List sx={{ p: 0 }}>
            {categories.map((item) => (
              <ListItem
                key={item.id}
                sx={{
                  py: 1,
                  px: 1.5,
                  mb: 1,
                  borderRadius: radius.sm,
                  border: "1px solid",
                  borderColor: "divider",
                  bgcolor: "background.paper",
                }}
              >
                <ListItemText
                  primary={
                    <Typography variant="body2" fontWeight={700}>
                      {isHindi ? item.name_hi : item.name_en}
                    </Typography>
                  }
                  secondary={
                    <Typography variant="caption" color="text.secondary">
                      {isHindi ? item.name_en : item.name_hi} • Key: <code>{item.key}</code>
                    </Typography>
                  }
                />
                <ListItemSecondaryAction>
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => handleDelete(item.id, isHindi ? item.name_hi : item.name_en)}
                    title="Delete option"
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </ListItemSecondaryAction>
              </ListItem>
            ))}
          </List>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 2.5, py: 1.5 }}>
        <Button onClick={onClose} variant="outlined" sx={{ borderRadius: 2 }}>
          {isHindi ? "बंद करें" : "Close"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

