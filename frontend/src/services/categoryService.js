import api from "../api/axios";

/**
 * Fetch list of master categories
 * @param {string} type - 'event_type' | 'expense_category' | 'expense_cause'
 * @param {boolean} all - if true, includes inactive items
 */
export const getMasterCategoriesApi = (type = "", all = false) => {
  const params = {};
  if (type) params.type = type;
  if (all) params.all = true;
  return api.get("/master-categories", { params });
};

/**
 * Create a new master category
 * @param {Object} data - { type, name_en, name_hi, key, sort_order }
 */
export const createMasterCategoryApi = (data) => {
  return api.post("/master-categories", data);
};

/**
 * Update an existing master category
 * @param {number} id
 * @param {Object} data - { name_en, name_hi, is_active, sort_order }
 */
export const updateMasterCategoryApi = (id, data) => {
  return api.put(`/master-categories/${id}`, data);
};

/**
 * Delete a master category
 * @param {number} id
 */
export const deleteMasterCategoryApi = (id) => {
  return api.delete(`/master-categories/${id}`);
};

