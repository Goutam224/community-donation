import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
} from "@mui/material";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import AppButton from "./AppButton";
import { colors, radius, shadows } from "../../design-system";
import { useLanguage } from "../../context/LanguageContext";

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmText,
  cancelText,
  confirmVariant = "danger",
  loading = false,
}) {
  const { t, isHindi } = useLanguage();
  const resolvedTitle = title || (isHindi ? "पुष्टि करें" : "Confirm Action");
  const resolvedMessage = message || (isHindi ? "क्या आप वाकई आगे बढ़ना चाहते हैं? यह क्रिया पूर्ववत नहीं की जा सकती।" : "Are you sure you want to proceed? This action cannot be undone.");
  const resolvedConfirm = confirmText || t("common.delete", "Delete");
  const resolvedCancel = cancelText || t("common.cancel", "Cancel");
  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      PaperProps={{
        sx: {
          borderRadius: radius.lg,
          p: 1.5,
          maxWidth: 440,
          width: "100%",
          boxShadow: shadows.xl,
          border: "1px solid",
          borderColor: "divider",
          backgroundColor: "background.paper",
        },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "flex-start", gap: 2, p: 2 }}>
        <Box
          sx={{
            width: 44,
            height: 44,
            borderRadius: radius.md,
            backgroundColor: colors.danger.bg,
            color: colors.danger.main,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <WarningAmberRoundedIcon sx={{ fontSize: 26 }} />
        </Box>

        <Box sx={{ flex: 1 }}>
          <DialogTitle sx={{ p: 0, fontWeight: 700, fontSize: "1.15rem", lineHeight: 1.3 }}>
            {resolvedTitle}
          </DialogTitle>

          <DialogContent sx={{ p: 0, mt: 1 }}>
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
              {resolvedMessage}
            </Typography>
          </DialogContent>
        </Box>
      </Box>

      <DialogActions sx={{ px: 2, pb: 1.5, pt: 1, gap: 1 }}>
        <AppButton
          variant="secondary"
          size="medium"
          onClick={onClose}
          disabled={loading}
        >
          {resolvedCancel}
        </AppButton>

        <AppButton
          variant={confirmVariant}
          size="medium"
          onClick={onConfirm}
          loading={loading}
          loadingText={isHindi ? "हटाया जा रहा है..." : "Deleting..."}
        >
          {resolvedConfirm}
        </AppButton>
      </DialogActions>
    </Dialog>
  );
}