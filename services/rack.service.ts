import api from "@/lib/axios";
import { API_ROUTES } from "@/lib/apiRoutes";
import { coordNumber, exactDecimal, withExactCoords } from "@/lib/coord";

type Decimal = { $numberDecimal: string } | number | string;

export interface RackRecord {
  _id: string;
  rackType: "Block" | "GP";
  latitude: Decimal;
  longitude: Decimal;
  accuracy?: number;
  images: string[];
  videos: string[];
  createdBy?: { _id: string; name?: string; email?: string; role?: string } | string;
  createdAt: string;
  updatedAt: string;
}

/** Rack with coordinates converted to plain numbers for the map. */
export interface Rack extends Omit<RackRecord, "latitude" | "longitude"> {
  latitude: number;
  longitude: number;
  latitudeExact?: string;
  longitudeExact?: string;
}

class RackService {
  async getRacks(): Promise<Rack[]> {
    const res = await api.get<{ success: boolean; data: RackRecord[] }>(API_ROUTES.RACKS);
    return (res.data.data || []).map((rack) => {
      const latitudeExact = exactDecimal(rack.latitude);
      const longitudeExact = exactDecimal(rack.longitude);
      return {
        ...withExactCoords(rack),
        latitude: coordNumber(latitudeExact),
        longitude: coordNumber(longitudeExact),
        ...(latitudeExact ? { latitudeExact } : {}),
        ...(longitudeExact ? { longitudeExact } : {}),
      };
    });
  }
}

export const rackService = new RackService();
