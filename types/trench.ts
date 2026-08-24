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
  createdAt: string;
  updatedAt: string;
  __v: number;
  isCoupler: boolean;
}

export interface Block {
  _id: string;
  code: string;
  province: string;
  __v: number;
}

export interface CreatedBy {
  _id: string;
  name: string;
  email: string;
  password: string;
  role: string;
  blockCodes: string[];
  createdAt: string;
  __v: number;
}

export interface Trench {
  _id: string;
  name: string;
  region: string;
  province: string;
  block: Block;
  trenchType: string;
  trenchServiceType: string;
  startPit: Pit;
  endPit: Pit;
  locationA: string;
  locationB: string;
  pincode: string;
  trenchHeight: number;
  trenchWidth: number;
  trenchLength: number;
  numberOfDucts: number;
  strataType: string;
  mcgmWard: string;
  ownershipType: string;
  isAcquire: boolean;
  acquireFrom: string;
  remarks: string;
  createdBy: CreatedBy;
  isOFC: boolean;
  ofcId: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface TrenchApiResponse {
  success: boolean;
  count: number;
  data: Trench[];
}
