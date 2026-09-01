import api from "../api/axios";

export const getHouseholdsApi = async (params = {}) => {
    const response = await api.get(
        "/households",
        {
            params,
        }
    );

    return response.data;
};

export const getHouseholdApi = async (id) => {
    const response = await api.get(
        `/households/${id}`
    );

    return response.data;
};

export const createHouseholdApi = async (data) => {
    const response = await api.post(
        "/households",
        data
    );

    return response.data;
};

export const updateHouseholdApi = async (
    id,
    data
) => {
    const response = await api.put(
        `/households/${id}`,
        data
    );

    return response.data;
};

export const deleteHouseholdApi = async (
    id
) => {
    const response = await api.delete(
        `/households/${id}`
    );

    return response.data;
};

