import { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Box, Typography, ButtonGroup, Button } from "@mui/material";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import { useLanguage } from "../../context/LanguageContext";
import AppCard from "../common/AppCard";
import { colors, radius } from "../../design-system";

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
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
        <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.7)", fontWeight: 600 }}>
          {label}
        </Typography>
        <Typography variant="body2" fontWeight={800} sx={{ color: "#818CF8", mt: 0.25 }}>
          ₹{Number(payload[0].value || 0).toLocaleString("en-IN")}
        </Typography>
        {payload[0].payload.donations !== undefined && (
          <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.8)", display: "block", mt: 0.25 }}>
            {payload[0].payload.donations} Receipts
          </Typography>
        )}
      </Box>
    );
  }
  return null;
};

export default function DonationChart({ data = [] }) {
  const { t, isHindi } = useLanguage();
  const [filter, setFilter] = useState("year");

  const chartData =
    data && data.length > 0
      ? data
      : [
          { month: "Jan", amount: 0, donations: 0 },
          { month: "Feb", amount: 0, donations: 0 },
          { month: "Mar", amount: 0, donations: 0 },
          { month: "Apr", amount: 0, donations: 0 },
          { month: "May", amount: 0, donations: 0 },
          { month: "Jun", amount: 0, donations: 0 },
          { month: "Jul", amount: 0, donations: 0 },
          { month: "Aug", amount: 0, donations: 0 },
        ];

  return (
    <AppCard
      title={t("dashboard.collection_trend", "Donation Growth Trends")}
      subtitle={isHindi ? "मासिक चंदा वसूली एवं प्रगति का ग्राफ" : "Monthly community collections overview"}
      icon={<ShowChartIcon />}
      headerBorder
      action={
        <ButtonGroup size="small" variant="outlined" sx={{ borderRadius: radius.sm }}>
          <Button
            onClick={() => setFilter("month")}
            variant={filter === "month" ? "contained" : "outlined"}
            sx={{
              textTransform: "none",
              fontSize: "0.75rem",
              fontWeight: 600,
              py: 0.3,
              px: 1.2,
              borderRadius: radius.sm,
            }}
          >
            30D
          </Button>
          <Button
            onClick={() => setFilter("year")}
            variant={filter === "year" ? "contained" : "outlined"}
            sx={{
              textTransform: "none",
              fontSize: "0.75rem",
              fontWeight: 600,
              py: 0.3,
              px: 1.2,
              borderRadius: radius.sm,
            }}
          >
            12M
          </Button>
        </ButtonGroup>
      }
    >
      <Box sx={{ width: "100%", height: 275, mt: 0.5 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="donationGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366F1" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.15)" vertical={false} />

            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={{ stroke: "rgba(148, 163, 184, 0.2)" }}
              tick={{ fill: "#94a3b8", fontSize: 11, fontWeight: 500 }}
            />

            <YAxis
              tickLine={false}
              axisLine={{ stroke: "rgba(148, 163, 184, 0.2)" }}
              tick={{ fill: "#94a3b8", fontSize: 11, fontWeight: 500 }}
              tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
            />

            <Tooltip content={<CustomTooltip />} />

            <Area
              type="monotone"
              dataKey="amount"
              stroke="#6366F1"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#donationGradient)"
              activeDot={{ r: 5, stroke: "#6366F1", strokeWidth: 2, fill: "#fff" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </Box>
    </AppCard>
  );
}