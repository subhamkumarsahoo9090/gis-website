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

  private async points(url: string, assetType: string) {
    return (await load(url)).map((row) =>
      withCoords({
        ...row,
        assetType: row?.assetType || assetType,
        name: row?.name || `${assetType}${row?.pointType ? ` ${row.pointType}` : row?.indicatorNumber ? ` ${row.indicatorNumber}` : ""}`.trim(),
      })
    );
  }

  /** Dedicated point collections. These are not stored in /assets. */
  async getSurveyPoints() {
    const settled = await Promise.allSettled([
      this.points(API_ROUTES.FPOIS, "FPOI"),
      this.points(API_ROUTES.CPES, "CPE"),
      this.points(API_ROUTES.SPLITTERS, "Splitter"),
      this.points(API_ROUTES.ROUTE_INDICATORS, "Route Indicator"),
      this.points(API_ROUTES.FDP_POINTS, "FDP"),
    ]);
    return settled.flatMap((result) => (result.status === "fulfilled" ? result.value : []));
  }

  async getLandbases() {
    return (await load(API_ROUTES.LANDBASE)).map(withCoords);
  }
}

export const geoLayerService = new GeoLayerService();
