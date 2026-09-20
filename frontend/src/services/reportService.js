import api from "../api/axios";

/**
 * Get daily collection & collector settlement report.
 */
export const getDailyCollectionReportApi = (params = {}) => {
  return api.get("/reports/daily-collection", { params });
};

/**
 * Get organization-wide summary report.
 */
export const getOrganizationReportApi = () => {
  return api.get("/reports/organization");
};

/**
 * Get event donation summary report.
 */
export const getEventReportApi = (eventId) => {
  return api.get(`/reports/events/${eventId}`);
};

/**
 * Get annual donation report.
 */
export const getAnnualReportApi = (year) => {
  return api.get(`/reports/annual/${year}`);
};

/**
 * Get comprehensive event-wise financial statement & balance sheet report.
 */
export const getEventFinancialReportApi = (params = {}) => {
  return api.get("/reports/event-financials", { params });
};

/**
 * Download daily collection statement PDF.
 */
export const downloadDailyCollectionPdfApi = async (params = {}) => {
  const response = await api.get("/reports/daily-collection/pdf", {
    params,
    responseType: "blob",
  });
  return response;
};

