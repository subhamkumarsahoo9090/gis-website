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

export interface ManHole {
  _id: string;
  pit: Pit;
  typeOfPit: string;
  sizeOfPit: string;
  nearestLandmark: string;
  centreLineDistance: number;
  depth: number;
  roadside: "LHS" | "RHS";
  images: string[];
  videos: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface ManHoleApiResponse {
  success: boolean;
  count: number;
  data: ManHole[];
}
