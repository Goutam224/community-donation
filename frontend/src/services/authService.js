import api from "../api/axios";

export const loginApi = async (data) => {
  const response = await api.post("/auth/login", data);
  return response.data;
};

export const registerApi = async (data) => {
  const response = await api.post("/auth/register", data);
  return response.data;
};

export const getAuthConfigApi = async () => {
  const response = await api.get("/auth/config");
  return response.data;
};

export const meApi = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};