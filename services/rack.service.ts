import api from "@/lib/axios";
import { API_ROUTES } from "@/lib/apiRoutes";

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
}

const toNumber = (value: Decimal) =>
  typeof value === "object" && value !== null ? parseFloat(value.$numberDecimal) : Number(value);

class RackService {
  async getRacks(): Promise<Rack[]> {
    const res = await api.get<{ success: boolean; data: RackRecord[] }>(API_ROUTES.RACKS);
    return (res.data.data || []).map((rack) => ({
      ...rack,
      latitude: toNumber(rack.latitude),
      longitude: toNumber(rack.longitude),
    }));
  }
}

export const rackService = new RackService();
