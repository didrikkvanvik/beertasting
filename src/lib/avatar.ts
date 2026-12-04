import { photoUrl, uploadPhoto } from './photos'

/** Uploads a compressed selfie and returns its file name in the `avatars` bucket. */
export const uploadAvatar = (photo: Blob): Promise<string> => uploadPhoto('avatars', photo)

/** Public URL for an avatar file name. */
export const avatarUrl = (path: string): string => photoUrl('avatars', path)
