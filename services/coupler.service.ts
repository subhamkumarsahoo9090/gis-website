import { API_ROUTES } from "@/lib/apiRoutes";
import api from "@/lib/axios";

class CouplerService {
    getAllCouplers() {
        return api.get<any>(API_ROUTES.GET_ALL_COUPLER);
    }
    updateCoupler(id: string, data: FormData) {
        return api.put<any>(API_ROUTES.UPDATE_COUPLER(id), data);
    }
}
export const couplerService=new CouplerService();