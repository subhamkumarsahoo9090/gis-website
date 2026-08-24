// services/pit.service.ts

import api from "@/lib/axios";
import { API_ROUTES } from "@/lib/apiRoutes";

export interface Pit {
  _id: string;
  name: string;
  depth: number;
  roadside: "LHS" | "RHS";
  roadoffset: number;
  latitude: number;
  longitude: number;
  blockcode: string;
  chainageNumber: number;
  images: string[];
  videos: string[];
  createdBy: string;
  isManHole: boolean;
  isCoupler: boolean;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

class PitService {
  /** GET all pits */
  getPits() {
    return api.get<Pit[]>(API_ROUTES.PITS);
  }

  /** UPDATE a pit */
  updatePit(id: string, data: FormData) {
    return api.put(`${API_ROUTES.PITS}/${id}`, data);
  }
  /** get Pits Not Manhole Not Coupler */
  getPitsNotManholeNotCoupler(latitude: number, longitude: number) {
    return api.get<any>(API_ROUTES.PIT_NOT_MANHOLE_NOT_COUPLER(latitude, longitude));
  }

  /** get Nearby Manhole */
  getNearbyManhole(latitude: number, longitude: number) {
    return api.get<any>(API_ROUTES.NEARBY_MANHOLE(latitude, longitude));
  }


}

export const pitService = new PitService();
