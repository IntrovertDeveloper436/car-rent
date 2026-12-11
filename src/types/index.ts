export interface HealthStatus {
  firebaseClient: boolean;
  firebaseAdmin: boolean;
  imagekit: boolean;
  mongodb: boolean;
  mongoConnected: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  provider: string;
  createdAt: string;
  lastLoginAt: string;
}

export interface MediaItem {
  _id: string;
  uid: string;
  userEmail: string;
  title: string;
  fileId: string;
  name: string;
  url: string;
  thumbnailUrl: string;
  filePath: string;
  width: number;
  height: number;
  size: number;
  createdAt: string;
}
