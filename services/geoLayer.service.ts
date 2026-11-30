import api from "@/lib/axios";
import { API_ROUTES } from "@/lib/apiRoutes";
import { withExactCoords } from "@/lib/coord";

const withCoords = (row: any) => (row ? withExactCoords(row) : null);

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
      ...withExactCoords({ latitude: fdpa.pole?.latitude, longitude: fdpa.pole?.longitude }),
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
