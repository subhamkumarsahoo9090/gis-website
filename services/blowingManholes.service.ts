import { API_ROUTES } from "@/lib/apiRoutes";
import api from "@/lib/axios";

class BlowingManholesService {
    getAllBlowingManholes() {
        return api.get<any>(API_ROUTES.GET_ALL_BLOWING_MANHOLES);
    }

    updateBlowingManhole(id: string, data: FormData) {
        return api.put<any>(`${API_ROUTES.GET_ALL_BLOWING_MANHOLES}/${id}`, data);
    }
}

export const blowingManholesService = new BlowingManholesService();