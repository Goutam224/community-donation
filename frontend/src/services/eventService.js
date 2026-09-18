import api from "../api/axios";

export const getEventsApi = async (params = {}) => {
    const response = await api.get("/events", { params });
    return response.data;
};

export const getEventApi = async (id) => {
    const response = await api.get(`/events/${id}`);
    return response.data;
};

export const createEventApi = async (data) => {
    const response = await api.post(
        "/events",
        data
    );

    return response.data;
};

export const updateEventApi = async (
    id,
    data
) => {
    const response = await api.put(
        `/events/${id}`,
        data
    );

    return response.data;
};

export const deleteEventApi = async (
    id
) => {
    const response = await api.delete(
        `/events/${id}`
    );

    return response.data;
};

export const getEventDetailsApi = async (
  id
) => {
  const response =
    await api.get(`/events/${id}`);

  return response.data;
};