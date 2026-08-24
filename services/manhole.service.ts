import api from "@/lib/axios";
import { API_ROUTES } from "@/lib/apiRoutes";
import { ManHoleApiResponse } from "@/types/manhole";

class ManHoleService {
  /** GET all manholes */
  getAllManHoles(){

    return api.get<ManHoleApiResponse>(API_ROUTES.ALL_MANHOLES);
  }

  /** PUT update manhole */
  updateManhole(id: string, formData: FormData) {
    return api.put(API_ROUTES.UPDATE_MANHOLE(id), formData);
  }
}

export const manholeService = new ManHoleService();
