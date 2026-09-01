import api from "../api/axios";

export const getCashHandoversApi = async (params = {}) => {
  const response = await api.get("/cash-handovers", { params });
  return response.data;
};

export const recordCashHandoverApi = async (data) => {
  const response = await api.post("/cash-handovers", data);
  return response.data;
};

export const getCollectorsCashSummaryApi = async () => {
  const response = await api.get("/cash-handovers/collectors-summary");
  return response.data;
};
