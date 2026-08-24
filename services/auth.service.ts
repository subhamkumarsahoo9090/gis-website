import api from '@/lib/axios';
import { API_ROUTES } from '@/lib/apiRoutes';
import { LoginPayload, LoginResponse } from '@/types/auth.types';

class AuthService {
  login(payload: LoginPayload) {
    console.log("AuthService.login called with payload:", payload);
    return api.post<LoginResponse>(API_ROUTES.LOGIN, payload);
  }

  logout() {
    return api.post(API_ROUTES.LOGOUT);
  }
  updateUserProfile(id:string, payload:any){
    return api.put(API_ROUTES.UPDATE_PROFILE(id),payload);
  }
  createUser(payload:any){
    return api.post(API_ROUTES.REGISTER, payload);
  }
  getAllUsers(){
    return api.get(API_ROUTES.GET_ALL_USERS);
  }
}

export const authService = new AuthService();
