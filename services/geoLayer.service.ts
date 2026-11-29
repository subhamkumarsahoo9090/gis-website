import api from "@/lib/axios";
import { API_ROUTES } from "@/lib/apiRoutes";

type Decimal = { $numberDecimal: string } | number | string | null | undefined;

const num = (value: Decimal): number =>
  value && typeof value === "object" ? parseFloat(value.$numberDecimal) : Number(value);

const withCoords = (row: any) =>
  row ? { ...row, latitude: num(row.latitude), longitude: num(row.longitude) } : null;

const load = async (url: string) => {
  const res = await api.get<{ success: boolean; data: any[] }>(url);
  return res.data.data || [];
};

class GeoLayerService {
  async getPoles() {
    return (await load(API_ROUTES.POLES)).map(withCoords);
  }

  async getSpans() {
    return (await load(API_ROUTES.SPANS)).map((span) => ({
      ...span,
      startPole: withCoords(span.startPole),
      endPole: withCoords(span.endPole),
    }));
  }

  async getFdpa() {
    return (await load(API_ROUTES.FDP)).map((fdpa) => ({
      ...fdpa,
      latitude: num(fdpa.pole?.latitude),
      longitude: num(fdpa.pole?.longitude),
    }));
  }

  async getNetworkAssets() {
    return (await load(API_ROUTES.ASSETS)).map(withCoords);
  }

  async getLandbases() {
    return (await load(API_ROUTES.LANDBASE)).map(withCoords);
  }
}

export const geoLayerService = new GeoLayerService();
