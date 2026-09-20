import api from "../api/axios";

export const getExpensesApi = async (params = {}) => {
  const response = await api.get("/expenses", { params });
  return response.data;
};

export const createExpenseApi = async (data) => {
  if (data instanceof FormData) {
    const response = await api.post("/expenses", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  }
  const response = await api.post("/expenses", data);
  return response.data;
};

export const getExpenseApi = async (id) => {
  const response = await api.get(`/expenses/${id}`);
  return response.data;
};

export const updateExpenseApi = async (id, data) => {
  if (data instanceof FormData) {
    data.append("_method", "PUT");
    const response = await api.post(`/expenses/${id}`, data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  }
  const response = await api.put(`/expenses/${id}`, data);
  return response.data;
};

export const deleteExpenseApi = async (id) => {
  const response = await api.delete(`/expenses/${id}`);
  return response.data;
};

export const addExpensePaymentApi = async (expenseId, data) => {
  if (data instanceof FormData) {
    const response = await api.post(`/expenses/${expenseId}/payments`, data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  }
  const response = await api.post(`/expenses/${expenseId}/payments`, data);
  return response.data;
};

export const deleteExpensePaymentApi = async (expenseId, paymentId) => {
  const response = await api.delete(`/expenses/${expenseId}/payments/${paymentId}`);
  return response.data;
};

/**
 * Download expense & vendor disbursement statement PDF.
 */
export const downloadExpenseStatementPdfApi = async (params = {}) => {
  const response = await api.get("/expenses/pdf", {
    params,
    responseType: "blob",
  });
  return response;
};
