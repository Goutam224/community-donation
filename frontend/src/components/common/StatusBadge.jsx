import { Chip, Box, alpha } from "@mui/material";
import { colors } from "../../design-system";
import { useLanguage } from "../../context/LanguageContext";

export default function StatusBadge({
  status = "",
  label,
  size = "small",
  variant = "subtle", // "subtle" | "outlined" | "solid"
  showDot = true,
  sx = {},
}) {
  const { t, isHindi } = useLanguage();
  const norm = String(status || label || "").toLowerCase().trim();

  // Status mapping
  let config = {
    color: colors.brand[500],
    bg: colors.brand.subtleBg,
    border: colors.brand.subtleBorder,
    text: colors.brand[500],
    displayLabel: label || status,
  };

  if (["active", "paid", "success", "approved"].includes(norm)) {
    config = {
      color: colors.success.main,
      bg: colors.success.bg,
      border: colors.success.border,
      text: colors.success.main,
      displayLabel: label || (norm === "paid" ? (isHindi ? "भुगतान किया" : "Paid") : (isHindi ? "सक्रिय" : "Active")),
    };
  } else if (["completed", "ended", "closed"].includes(norm)) {
    config = {
      color: "#64748B",
      bg: "rgba(100, 116, 139, 0.12)",
      border: "rgba(100, 116, 139, 0.28)",
      text: "#334155",
      displayLabel: label || (isHindi ? "समाप्त" : "Ended"),
    };
  } else if (["draft"].includes(norm)) {
    config = {
      color: colors.warning.main,
      bg: colors.warning.bg,
      border: colors.warning.border,
      text: colors.warning.main,
      displayLabel: label || (isHindi ? "प्रारूप" : "Draft"),
    };
  } else if (["upcoming"].includes(norm)) {
    config = {
      color: colors.info.main,
      bg: colors.info.bg,
      border: colors.info.border,
      text: colors.info.main,
      displayLabel: label || (isHindi ? "आगामी" : "Upcoming"),
    };
  } else if (["pending", "processing", "review"].includes(norm)) {
    config = {
      color: colors.warning.main,
      bg: colors.warning.bg,
      border: colors.warning.border,
      text: colors.warning.main,
      displayLabel: label || (isHindi ? "लंबित" : "Pending"),
    };
  } else if (["cancelled", "failed", "rejected", "deleted", "inactive"].includes(norm)) {
    config = {
      color: colors.danger.main,
      bg: colors.danger.bg,
      border: colors.danger.border,
      text: colors.danger.main,
      displayLabel: label || (norm === "inactive" ? (isHindi ? "निष्क्रिय" : "Inactive") : (isHindi ? "रद्द" : "Cancelled")),
    };
  } else if (["cash", "upi", "bank_transfer", "cheque", "other"].includes(norm)) {
    const paymentMap = {
      cash: { label: isHindi ? "नकद" : "Cash", color: colors.success.main, bg: colors.success.bg, border: colors.success.border },
      upi: { label: isHindi ? "यूपीआई" : "UPI", color: colors.brand[500], bg: colors.brand.subtleBg, border: colors.brand.subtleBorder },
      bank_transfer: { label: isHindi ? "बैंक ट्रांसफर" : "Bank Transfer", color: colors.info.main, bg: colors.info.bg, border: colors.info.border },
      cheque: { label: isHindi ? "चेक" : "Cheque", color: colors.warning.main, bg: colors.warning.bg, border: colors.warning.border },
      other: { label: isHindi ? "अन्य" : "Other", color: "#64748B", bg: "rgba(100, 116, 139, 0.1)", border: "rgba(100, 116, 139, 0.25)" },
    };
    const pm = paymentMap[norm] || paymentMap.other;
    config = {
      color: pm.color,
      bg: pm.bg,
      border: pm.border,
      text: pm.color,
      displayLabel: label || pm.label,
    };
  } else if (["admin", "administrator", "super_admin"].includes(norm)) {
    config = {
      color: colors.brand[500],
      bg: colors.brand.subtleBg,
      border: colors.brand.subtleBorder,
      text: colors.brand[500],
      displayLabel: label || (isHindi ? "व्यवस्थापक / एडमिन" : "Administrator"),
    };
  } else if (["collector", "volunteer"].includes(norm)) {
    config = {
      color: colors.info.main,
      bg: colors.info.bg,
      border: colors.info.border,
      text: colors.info.main,
      displayLabel: label || (isHindi ? "कार्यकर्ता / संग्राहक" : (norm === "collector" ? "Collector" : "Volunteer")),
    };
  }

  return (
    <Chip
      size={size}
      icon={
        showDot ? (
          <Box
            sx={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              backgroundColor: config.color,
              ml: "6px !important",
              mr: "-2px !important",
            }}
          />
        ) : undefined
      }
      label={config.displayLabel}
      sx={{
        fontWeight: 600,
        fontSize: size === "small" ? "0.75rem" : "0.85rem",
        height: size === "small" ? 24 : 30,
        backgroundColor: variant === "solid" ? config.color : config.bg,
        color: variant === "solid" ? "#FFFFFF" : config.text,
        border: variant === "outlined" || variant === "subtle" ? `1px solid ${config.border}` : "none",
        borderRadius: "8px",
        letterSpacing: "0.2px",
        ...sx,
      }}
    />
  );
}
