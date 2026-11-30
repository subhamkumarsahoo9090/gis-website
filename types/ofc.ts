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
  accuracy?: number | string;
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
  _id?: string;
  startManholePit?: Pit;
  endManholePit?: Pit;
  makeAndSize?: string;
  typeOfOFC?: string;
  drumId?: string;
  startReading?: number;
  endReading?: number;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
  readingUsed?: number;
  lengthOfOfcUsed?: number;
  accuracy?: number | string;
  lengthRemaining?: number;
  status?: string;
  depthOfInstallation?: number;
  tubeSize?: string;
  colorOfTube?: string;
  typeOfTube?: string;
  __v?: number;
}

export interface OFCApiResponse {
  success: boolean;
  count: number;
  data: OFC[];
}
