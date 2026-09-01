import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { Box, Typography, Stack } from "@mui/material";
import PieChartIcon from "@mui/icons-material/PieChart";
import { useLanguage } from "../../context/LanguageContext";
import AppCard from "../common/AppCard";
import { colors, radius } from "../../design-system";

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const item = payload[0].payload;
    return (
      <Box
        sx={{
          p: 1.5,
          borderRadius: radius.md,
          background: "rgba(15, 23, 42, 0.95)",
          color: "#fff",
          backdropFilter: "blur(8px)",
          border: "1px solid rgba(255, 255, 255, 0.15)",
          boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
        }}
      >
        <Typography variant="caption" sx={{ color: item.color || "#818CF8", fontWeight: 700 }}>
          {item.name}
        </Typography>
        <Typography variant="body2" fontWeight={800} sx={{ color: "#fff", mt: 0.25 }}>
          ₹{Number(item.amount || 0).toLocaleString("en-IN")} ({item.value}%)
        </Typography>
      </Box>
    );
  }
  return null;
};

export default function PaymentChart({ data = [] }) {
  const { t, isHindi } = useLanguage();
  const chartData =
    data && data.length > 0
      ? data
      : [
          { name: isHindi ? "ऑनलाइन / यूपीआई" : "UPI / QR", value: 0, amount: 0, color: colors.brand[500] },
          { name: isHindi ? "नकद" : "Cash", value: 0, amount: 0, color: colors.success.main },
          { name: isHindi ? "बैंक ट्रांसफर" : "Bank Transfer", value: 0, amount: 0, color: colors.warning.main },
        ];

  const totalValue = chartData.reduce((sum, item) => sum + (item.value || 0), 0);

  return (
    <AppCard
      title={t("dashboard.payment_distribution", "Payment Modes")}
      subtitle={isHindi ? "विभिन्न माध्यमों का अनुपात" : "Channels of contribution"}
      icon={<PieChartIcon />}
      headerBorder
    >
      <Box sx={{ width: "100%", height: 160, position: "relative", mt: 0.5 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={totalValue > 0 ? chartData : [{ name: "No data", value: 1, color: "#cbd5e1" }]}
              dataKey="value"
              innerRadius={46}
              outerRadius={66}
              paddingAngle={totalValue > 0 ? 3 : 0}
              cornerRadius={4}
            >
              {(totalValue > 0 ? chartData : [{ color: "#94a3b8" }]).map((entry, index) => (
                <Cell key={index} fill={entry.color || colors.brand[500]} stroke="none" />
              ))}
            </Pie>
            {totalValue > 0 && <Tooltip content={<CustomTooltip />} />}
          </PieChart>
        </ResponsiveContainer>
      </Box>

      {/* Modern Legend Breakdown */}
      <Stack spacing={1} sx={{ mt: 1.5 }}>
        {chartData.map((item, index) => (
          <Box
            key={index}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              py: 0.85,
              px: 1.4,
              borderRadius: radius.sm,
              backgroundColor: (theme) =>
                theme.palette.mode === "dark"
                  ? "rgba(255, 255, 255, 0.03)"
                  : "rgba(241, 245, 249, 0.6)",
              border: "1px solid",
              borderColor: "divider",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  backgroundColor: item.color || colors.brand[500],
                }}
              />
              <Typography variant="body2" fontWeight={600} sx={{ fontSize: "0.82rem" }}>
                {item.name}
              </Typography>
            </Box>

            <Box sx={{ textAlign: "right" }}>
              <Typography variant="body2" fontWeight={700} sx={{ fontSize: "0.82rem" }}>
                ₹{Number(item.amount || 0).toLocaleString("en-IN")}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.72rem" }}>
                {item.value}%
              </Typography>
            </Box>
          </Box>
        ))}
      </Stack>
    </AppCard>
  );
}