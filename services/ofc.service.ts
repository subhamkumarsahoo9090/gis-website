// services/ofc.service.ts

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

export interface OFC {
  _id: string;
  startManholePit: Pit;
  endManholePit: Pit;
  makeAndSize: string;
  typeOfOFC: string;
  drumId: string;
  startReading: number;
  endReading: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  readingUsed: number;
  lengthOfOfcUsed: number;
  __v: number;
}

export interface OFCApiResponse {
  success: boolean;
  count: number;
  data: OFC[];
}

class OFCService {
  /** GET all OFCs */
  getAllOFCs() {
    return api.get<OFCApiResponse>(API_ROUTES.OFC);
  }

  /** UPDATE an OFC */
  updateOFC(id: string, data: any) {
    return api.put(API_ROUTES.UPDATE_OFC(id), data);
  }
}

export const ofcService = new OFCService();
