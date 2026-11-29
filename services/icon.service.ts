import api from '@/lib/axios';
import { API_ROUTES } from '@/lib/apiRoutes';

export interface MapIcon {
  key: string;
  label: string;
  group: string;
  imagePath: string;
}

interface ListIconsResponse {
  success: boolean;
  data: MapIcon[];
}

interface UploadIconResponse {
  success: boolean;
  message: string;
  imagePath: string;
}

/** Icon images are served from the backend root, not from under `/api`. */
const BACKEND_ORIGIN = (api.defaults.baseURL || '').replace(/\/api\/?$/, '');

export const iconImageUrl = (imagePath: string) =>
  /^https?:\/\//.test(imagePath) ? imagePath : `${BACKEND_ORIGIN}${imagePath}`;

class IconService {
  listIcons() {
    return api.get<ListIconsResponse>(API_ROUTES.ICONS);
  }

  uploadIcon(key: string, file: File) {
    const formData = new FormData();
    formData.append('icon', file);
    return api.post<UploadIconResponse>(API_ROUTES.UPLOAD_ICON(key), formData);
  }
}

export const iconService = new IconService();

export type IconUrlMap = Record<string, string>;

let iconUrlCache: IconUrlMap | null = null;
let iconUrlRequest: Promise<IconUrlMap> | null = null;
const iconUrlListeners = new Set<(urls: IconUrlMap) => void>();

/** Loads every backend icon once per page and shares the key → URL map. */
export function loadIconUrls(): Promise<IconUrlMap> {
  if (iconUrlCache) return Promise.resolve(iconUrlCache);
  if (!iconUrlRequest) {
    iconUrlRequest = iconService
      .listIcons()
      .then((res) => {
        const urls: IconUrlMap = {};
        (res.data.data || []).forEach((icon) => {
          urls[icon.key] = iconImageUrl(icon.imagePath);
        });
        iconUrlCache = urls;
        return urls;
      })
      .catch((error) => {
        iconUrlRequest = null;
        throw error;
      });
  }
  return iconUrlRequest;
}

/** Records a newly uploaded icon so every component using the map picks it up. */
export function setCachedIconUrl(key: string, url: string) {
  iconUrlCache = { ...(iconUrlCache || {}), [key]: url };
  iconUrlListeners.forEach((listener) => listener(iconUrlCache!));
}

export function subscribeIconUrls(listener: (urls: IconUrlMap) => void) {
  iconUrlListeners.add(listener);
  return () => {
    iconUrlListeners.delete(listener);
  };
}
