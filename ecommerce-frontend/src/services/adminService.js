import api from './api';
import { ADMIN_ENDPOINTS } from '../config';

export const getAdminDashboard = async () => (await api.get(ADMIN_ENDPOINTS.dashboard)).data;
