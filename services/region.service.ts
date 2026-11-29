import api from '@/lib/axios';
import { API_ROUTES } from '@/lib/apiRoutes';

interface Region {
  _id: string;
  name: string;
  __v: number;
}

interface CreateRegionPayload {
  name: string;
}

interface Province {
  _id: string;
  name: string;
  region: string;
  __v: number;
}

interface ProvinceWithRegion {
  _id: string;
  name: string;
  region: {
    _id: string;
    name: string;
  };
  __v: number;
}

interface CreateProvincePayload {
  name: string;
  regionId: string;
}

interface CreateProvincesPayload {
  names: string[];
  regionId: string;
}

interface CreateProvincesResponse {
  success: boolean;
  count: number;
  data: Province[];
  skipped: string[];
}

interface CreateBlockPayload {
  code: string;
  provinceId: string;
}

interface Block {
  _id: string;
  code: string;
  province: string;
  __v: number;
}

interface CreateLocationPayload {
  name: string;
  latitude: string;
  longitude: string;
  blockId: string;
}

export interface Ring {
  _id: string;
  name: string;
  block: string;
  gpNames: string[];
  details: string[];
}

interface CreateRingPayload {
  name: string;
  blockId: string;
  gpNames?: string[];
}

interface RingResponse {
  success: boolean;
  data: Ring;
}

interface RingsResponse {
  success: boolean;
  data: Ring[];
}

interface GetRegionsResponse {
  success: boolean;
  count: number;
  data: Region[];
}

interface GetProvincesResponse {
  success: boolean;
  count: number;
  data: Province[];
}

interface AllInfoByBlockcodeResponse {
  block: {
    id: string;
    name: string;
  };
  province: {
    id: string;
    name: string;
  };
  region: {
    id: string;
    name: string;
  };
}

class RegionService {
  createRegion(payload: CreateRegionPayload) {
    console.log("RegionService.createRegion called with payload:", payload);
    return api.post<Region>(API_ROUTES.REGION, payload);
  }

  getRegions() {
    console.log("RegionService.getRegions called");
    return api.get<GetRegionsResponse>(API_ROUTES.REGION);
  }

  createProvince(payload: CreateProvincePayload) {
    console.log("RegionService.createProvince called with payload:", payload);
    return api.post<Province>(API_ROUTES.PROVINCE, payload);
  }

  createProvinces(payload: CreateProvincesPayload) {
    return api.post<CreateProvincesResponse>(API_ROUTES.PROVINCES, payload);
  }

  getProvincesByRegion(regionId: string) {
    console.log("RegionService.getProvincesByRegion called with regionId:", regionId);
    return api.get<GetProvincesResponse>(API_ROUTES.GETPROVINCE(regionId));
  }

  getAllProvinces() {
    console.log("RegionService.getAllProvinces called");
    return api.get<GetProvincesResponse>(API_ROUTES.PROVINCE);
  }

  createBlock(payload: CreateBlockPayload) {
    console.log("RegionService.createBlock called with payload:", payload);
    return api.post(API_ROUTES.BLOCK, payload);
  }

  getBlocksByProvince(provinceId: string) {
    console.log("RegionService.getBlocksByProvince called with provinceId:", provinceId);
    return api.get(API_ROUTES.GETBLOCKSBYPROVINCE(provinceId));
  }

  getAllBlocks() {
    console.log("RegionService.getAllBlocks called");
    return api.get(API_ROUTES.BLOCK);
  }

  createLocation(payload: CreateLocationPayload) {
    console.log("RegionService.createLocation called with payload:", payload);
    return api.post(API_ROUTES.LOCATION, payload);
  }

  getAllInfoByBlockcode(blockcode: string) {
    console.log("RegionService.getAllInfoByBlockcode called with blockcode:", blockcode);
    return api.get<AllInfoByBlockcodeResponse>(API_ROUTES.ALL_INFO_BY_BLOCKCODE(blockcode));
  }

  getRingsByBlock(blockId: string) {
    return api.get<RingsResponse>(API_ROUTES.RINGS_BY_BLOCK(blockId));
  }

  createRing(payload: CreateRingPayload) {
    return api.post<RingResponse>(API_ROUTES.RINGS, payload);
  }

  addGpToRing(ringId: string, name: string) {
    return api.post<RingResponse>(API_ROUTES.RING_GPS(ringId), { name });
  }

}

export const regionService = new RegionService();
