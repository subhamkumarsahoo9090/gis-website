export interface LoginPayload {
    
  email: string;
  password: string;
}

export interface LoginResponse {
message: string;
  token: string;
  user?: any;
}
