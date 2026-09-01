import {
  Paper,
  Typography,
} from "@mui/material";

export default function StatCard({
  title,
  value,
}) {
  return (
    <Paper
      sx={{
        p: 3,
      }}
    >
      <Typography
        color="text.secondary"
      >
        {title}
      </Typography>

      <Typography
        variant="h4"
        mt={1}
      >
        {value}
      </Typography>
    </Paper>
  );
}