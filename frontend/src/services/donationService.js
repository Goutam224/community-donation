import api from "../api/axios";

export const getDonationsApi = async (params = {}) => {
  const response = await api.get("/donations", { params });
  return response.data;
};

export const getDonationApi = async (
  id
) => {
  const response =
    await api.get(
      `/donations/${id}`
    );

  return response.data;
};

export const createDonationApi =
  async (data) => {
    const response =
      await api.post(
        "/donations",
        data
      );

    return response.data;
  };

export const updateDonationApi =
  async (id, data) => {
    const response =
      await api.put(
        `/donations/${id}`,
        data
      );

    return response.data;
  };

export const deleteDonationApi = async (id) => {
  const response = await api.delete(`/donations/${id}`);
  return response.data;
};

export const getDonationReceiptApi = async (id) => {
  try {
    const response = await api.get(`/donations/${id}/receipt`);
    return response.data;
  } catch (err) {
    const response = await api.get(`/public/donations/${id}/receipt`);
    return response.data;
  }
};

export const downloadDonationReceiptPdfApi = async (id) => {
  try {
    const response = await api.get(`/donations/${id}/receipt/pdf`, {
      responseType: "blob",
    });
    return response.data;
  } catch (err) {
    const response = await api.get(`/public/donations/${id}/receipt/pdf`, {
      responseType: "blob",
    });
    return response.data;
  }
};

export const addDonationPaymentApi = async (donationId, data) => {
  const response = await api.post(`/donations/${donationId}/payments`, data);
  return response.data;
};

export const deleteDonationPaymentApi = async (donationId, paymentId) => {
  const response = await api.delete(`/donations/${donationId}/payments/${paymentId}`);
  return response.data;
};