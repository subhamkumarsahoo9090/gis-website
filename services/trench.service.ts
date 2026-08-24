import api from "@/lib/axios";
import { API_ROUTES } from "@/lib/apiRoutes";
import { TrenchApiResponse } from "@/types/trench";

class TrenchService {
  /** GET all trenches */
  getAllTrenches() {
    return api.get<TrenchApiResponse>(API_ROUTES.GET_ALL_TRENCH);
  }

  /** UPDATE a trench */
  updateTrench(id: string, data: any) {
    return api.put(API_ROUTES.UPDATE_TRENCH(id), data);
  }
  getTrenchById(id: string) {
    return api.get(API_ROUTES.GET_TRENCH_BY_ID(id));
  }
}

export const trenchService = new TrenchService();
