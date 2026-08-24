import api from '@/lib/axios';
import { API_ROUTES } from '@/lib/apiRoutes';

class PitCoordinatesService {
  getAllPitCoordinate() {
    console.log("PitCoordinatesService.getAllPitCoordinate called");
    return api.get(API_ROUTES.GET_ALL_PIT_COORDINATES);
  }
  updatePitCoordinate(id:any,formdata:any) {
    console.log("PitCoordinatesService.pitCoordinateService called");
    return api.put(API_ROUTES.UPDATE_PIT_COORDINATE(id), formdata);
  }
  getPitCoordinateByTrenchId(trenchId: string) {
    console.log("PitCoordinatesService.pitCoordinateService called");
    return api.get(API_ROUTES.GET_ALL_PIT_COORDINATES_By_TRENCH_ID(trenchId));
  }

  
}

export const pitCoordinatesService = new PitCoordinatesService();
