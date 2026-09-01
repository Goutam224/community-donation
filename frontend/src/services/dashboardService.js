import api from "../api/axios";

export const getDashboardApi = async () => {
  const response = await api.get("/dashboard");
  return response.data;
};