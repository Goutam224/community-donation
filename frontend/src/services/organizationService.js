import api from "../api/axios";

/**
 * Fetch list of all organizations with summary counts.
 */
export const getOrganizationsApi = () => {
  return api.get("/organizations");
};

/**
 * Fetch single organization details.
 */
export const getOrganizationApi = (id) => {
  return api.get(`/organizations/${id}`);
};

/**
 * Create a new organization.
 */
export const createOrganizationApi = (data) => {
  return api.post("/organizations", data);
};

/**
 * Update an existing organization.
 */
export const updateOrganizationApi = (id, data) => {
  return api.put(`/organizations/${id}`, data);
};

/**
 * Delete an organization.
 */
export const deleteOrganizationApi = (id) => {
  return api.delete(`/organizations/${id}`);
};

/**
 * Switch the current user's active organization.
 */
export const switchOrganizationApi = (id) => {
  return api.post(`/organizations/switch/${id}`);
};

