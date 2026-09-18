import api from "../api/axios";

export const getUsersApi = async (params = {}) => {
  const response = await api.get("/users", { params });
  return response.data;
};

export const createUserApi = async (data) => {
  const response = await api.post("/users", data);
  return response.data;
};

export const getUserApi = async (id) => {
  const response = await api.get(`/users/${id}`);
  return response.data;
};

export const updateUserApi = async (id, data) => {
  const response = await api.put(`/users/${id}`, data);
  return response.data;
};

export const deleteUserApi = async (id) => {
  const response = await api.delete(`/users/${id}`);
  return response.data;
};

export const getPermissionsCatalogApi = async () => {
  const response = await api.get("/permissions/catalog");
  return response.data;
};

export const updateUserPermissionsApi = async (id, permissions) => {
  const permArray = Array.isArray(permissions)
    ? permissions
    : Array.isArray(permissions?.permissions)
    ? permissions.permissions
    : [];
  const response = await api.put(`/users/${id}/permissions`, { permissions: permArray });
  return response.data;
};

export const toggleUserVerificationApi = async (id) => {
  const response = await api.patch(`/users/${id}/verify`);
  return response.data;
};
