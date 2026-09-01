import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableContainer,
  CircularProgress,
  Stack,
  IconButton,
  Tooltip,
  Chip,
  Avatar,
} from "@mui/material";
import HomeIcon from "@mui/icons-material/Home";
import PhoneIcon from "@mui/icons-material/Phone";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import EditIcon from "@mui/icons-material/Edit";
import AddIcon from "@mui/icons-material/Add";
import VolunteerActivismIcon from "@mui/icons-material/VolunteerActivism";
import EventIcon from "@mui/icons-material/Event";
import PaidIcon from "@mui/icons-material/Paid";

import { getHouseholdApi } from "../../services/householdService";
import { useLanguage } from "../../context/LanguageContext";
import PageHeader from "../../components/common/PageHeader";
import AppCard from "../../components/common/AppCard";
import AppButton from "../../components/common/AppButton";
import StatusBadge from "../../components/common/StatusBadge";
import { colors, radius } from "../../design-system";

export default function HouseholdView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, isHindi } = useLanguage();

  const [household, setHousehold] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHousehold();
  }, [id]);

  const loadHousehold = async () => {
    try {
      setLoading(true);
      const response = await getHouseholdApi(id);
      setHousehold(response.data?.data || response.data || response);
    } catch (error) {
      console.error("Failed to load household details:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", py: 8 }}>
        <CircularProgress color="primary" />
      </Box>
    );
  }

  if (!household) {
    return (
      <Box sx={{ textAlign: "center", py: 6 }}>
        <Typography variant="h6" color="text.secondary">
          {t("common.no_records", "Household not found")}
        </Typography>
        <AppButton variant="gradient" sx={{ mt: 2 }} onClick={() => navigate("/households")}>
          {t("common.back_to_list", "Back to Households")}
        </AppButton>
      </Box>
    );
  }

  const donations = Array.isArray(household.donations) ? household.donations : [];
  const totalDonated = donations.reduce(
    (sum, d) => sum + Number(d.paid_amount > 0 ? d.paid_amount : (d.amount || 0)),
    0
  );
  const totalPledged = donations.reduce(
    (sum, d) => sum + Number(d.pledged_amount > 0 ? d.pledged_amount : (d.amount || 0)),
    0
  );

  return (
    <Box sx={{ width: "100%", maxWidth: 1300, mx: "auto" }}>
      <PageHeader
        title={household.name}
        subtitle={isHindi ? `मकान नंबर: ${household.house_number || "-"} • परिवार प्रोफाइल व संपूर्ण सहयोग इतिहास` : `House No: ${household.house_number || "-"} • Household Profile & Contribution History`}
        backUrl="/households"
        action={
          <Stack direction="row" spacing={1.5}>
            <AppButton
              variant="outlined"
              size="small"
              startIcon={<EditIcon />}
              onClick={() => navigate(`/households/${id}/edit`)}
            >
              {t("common.edit", "Edit Profile")}
            </AppButton>
            <AppButton
              variant="gradient"
              size="small"
              startIcon={<AddIcon />}
              onClick={() => navigate(`/donations/create?household_id=${id}`)}
            >
              {isHindi ? "नया चंदा दर्ज करें" : "Record Donation"}
            </AppButton>
          </Stack>
        }
      />

      {/* ── 4 SUMMARY & PROFILE CARDS ── */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" },
          gap: 2.2,
          mb: 3,
        }}
      >
        <AppCard title={t("households.head_name", "Head of Household")} icon={<HomeIcon />}>
          <Typography variant="h6" fontWeight={800} color="primary.main">
            {household.name}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {household.house_number ? `[${household.house_number}] ` : ""}{household.area || (isHindi ? "क्षेत्र अनिर्दिष्ट" : "Area unspecified")}
          </Typography>
        </AppCard>

        <AppCard title={t("households.mobile", "Mobile Contact")} icon={<PhoneIcon />}>
          <Typography variant="h6" fontWeight={800} color="text.primary">
            {household.mobile || "-"}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {household.alternate_mobile ? `${isHindi ? "अन्य: " : "Alt: "}${household.alternate_mobile}` : (isHindi ? "सत्यापित संपर्क नंबर" : "Primary Phone")}
          </Typography>
        </AppCard>

        <AppCard title={t("households.city", "Address / Location")} icon={<LocationOnIcon />}>
          <Typography variant="body1" fontWeight={700} color="text.primary" noWrap>
            {household.address || `${household.area || ""}, ${household.city || ""}`.trim() || "-"}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {household.city || ""}{household.city && household.state ? ", " : ""}{household.state || "Madhya Pradesh"} {household.pincode ? `- ${household.pincode}` : ""}
          </Typography>
        </AppCard>

        <AppCard title={isHindi ? "कुल दिया गया चंदा" : "Total Contributions"} icon={<VolunteerActivismIcon />}>
          <Typography variant="h5" fontWeight={900} color="success.main">
            ₹{totalDonated.toLocaleString("en-IN")}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>
            {donations.length} {isHindi ? "सहयोग रसीदें दर्ज" : "receipts logged"}
          </Typography>
        </AppCard>
      </Box>

      {/* ── DONATION HISTORY TABLE ── */}
      <AppCard
        title={t("households.donation_history", "Contribution History")}
        subtitle={isHindi ? `इस परिवार द्वारा कुल ${donations.length} सहयोग रसीदें दर्ज हैं (कुल प्राप्त: ₹${totalDonated.toLocaleString("en-IN")})` : `All ${donations.length} receipts recorded for this family (Total Contributed: ₹${totalDonated.toLocaleString("en-IN")})`}
        icon={<ReceiptLongIcon />}
        headerBorder
        action={
          donations.length > 0 && (
            <Chip
              label={`${donations.length} ${isHindi ? "रसीदें" : "Receipts"}`}
              color="primary"
              size="small"
              sx={{ fontWeight: 800 }}
            />
          )
        }
      >
        {donations.length === 0 ? (
          <Box sx={{ textAlign: "center", py: 6 }}>
            <VolunteerActivismIcon sx={{ fontSize: 48, color: "text.disabled", mb: 1 }} />
            <Typography variant="h6" fontWeight={700} color="text.secondary">
              {t("common.no_records", "No donations recorded yet.")}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
              {isHindi ? "इस परिवार के लिए पहली चंदा रसीद अभी दर्ज करें।" : "Record the first donation receipt for this family."}
            </Typography>
            <AppButton
              variant="gradient"
              size="medium"
              startIcon={<AddIcon />}
              onClick={() => navigate(`/donations/create?household_id=${id}`)}
            >
              {isHindi ? "चंदा रसीद दर्ज करें" : "Record Donation"}
            </AppButton>
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: "action.hover" }}>
                  <TableCell sx={{ fontWeight: 800, textTransform: "uppercase", fontSize: "0.75rem" }}>
                    {t("donations.receipt_no", "Receipt #")}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 800, textTransform: "uppercase", fontSize: "0.75rem" }}>
                    {t("donations.event_cause", "Event / Cause")}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 800, textTransform: "uppercase", fontSize: "0.75rem" }}>
                    {t("payment.method", "Payment Mode")}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 800, textTransform: "uppercase", fontSize: "0.75rem" }}>
                    {t("common.date", "Date")}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 800, textTransform: "uppercase", fontSize: "0.75rem" }} align="right">
                    {isHindi ? "जमा राशि" : "Paid Amount (₹)"}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 800, textTransform: "uppercase", fontSize: "0.75rem" }} align="center">
                    {t("common.status", "Status")}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 800, textTransform: "uppercase", fontSize: "0.75rem" }} align="center">
                    {t("common.actions", "Actions")}
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {donations.map((donation) => {
                  const receiptNo = donation.receipt_number || `#${donation.id}`;
                  const eventName = donation.event?.name || donation.event_name || (isHindi ? "सामान्य दान" : "General");
                  const paidAmt = Number(donation.paid_amount > 0 ? donation.paid_amount : (donation.amount || 0));
                  const pledgedAmt = Number(donation.pledged_amount > 0 ? donation.pledged_amount : (donation.amount || 0));
                  const isSettled = donation.payment_status === "paid" || paidAmt >= pledgedAmt;

                  const dateFormatted = donation.donated_at
                    ? new Date(donation.donated_at).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })
                    : "-";

                  return (
                    <TableRow key={donation.id} hover>
                      <TableCell>
                        <Typography
                          variant="body2"
                          fontWeight={700}
                          color="primary.main"
                          sx={{ cursor: "pointer", "&:hover": { textDecoration: "underline" } }}
                          onClick={() => navigate(`/donations/${donation.id}/receipt`)}
                        >
                          {receiptNo}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <EventIcon fontSize="small" color="action" />
                          <Typography variant="body2" fontWeight={600}>
                            {eventName}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={donation.payment_method || "cash"} />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {dateFormatted}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" fontWeight={800} color="success.main">
                          ₹{paidAmt.toLocaleString("en-IN")}
                        </Typography>
                        {pledgedAmt > paidAmt && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            {isHindi ? "संकल्प: " : "Pledged: "}₹{pledgedAmt.toLocaleString("en-IN")}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          size="small"
                          label={isSettled ? (isHindi ? "🟢 पूर्ण जमा" : "🟢 Paid") : (isHindi ? "🟡 आंशिक" : "🟡 Partial")}
                          color={isSettled ? "success" : "warning"}
                          sx={{ height: 22, fontSize: "0.72rem", fontWeight: 700 }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Tooltip title={isHindi ? "रसीद देखें" : "View Receipt"}>
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => navigate(`/donations/${donation.id}/receipt`)}
                            sx={{
                              p: 0.8,
                              borderRadius: radius.sm,
                              "&:hover": { background: colors.brand.subtleBg },
                            }}
                          >
                            <VisibilityOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </AppCard>
    </Box>
  );
}