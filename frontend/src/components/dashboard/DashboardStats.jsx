import { Grid } from "@mui/material";
import StatCard from "../common/StatCard";
import { useLanguage } from "../../context/LanguageContext";

export default function DashboardStats() {
  const { t } = useLanguage();

  return (
    <Grid
      container
      spacing={3}
    >
      <Grid item xs={12} md={3}>
        <StatCard
          title={t("dashboard.total_collections", "Total Donations")}
          value="₹1,25,000"
        />
      </Grid>

      <Grid item xs={12} md={3}>
        <StatCard
          title={t("dashboard.total_expenses", "Total Expenses")}
          value="₹45,000"
        />
      </Grid>

      <Grid item xs={12} md={3}>
        <StatCard
          title={t("dashboard.net_treasury", "Balance")}
          value="₹80,000"
        />
      </Grid>

      <Grid item xs={12} md={3}>
        <StatCard
          title={t("dashboard.households_count", "Households")}
          value="120"
        />
      </Grid>
    </Grid>
  );
}