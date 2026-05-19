import {httpClient, API_ORIGIN} from '../http'
import type { UserProfilePhotoResponse } from './types'

class UserService {
    async getProfilePhoto(): Promise<UserProfilePhotoResponse> {
        const response = await httpClient.get<UserProfilePhotoResponse>('/user/profile-photo')
        const photoUrl = response.data.profile_photo_url
        if (photoUrl && !/^https?:\/\//i.test(photoUrl)) {
            response.data.profile_photo_url = new URL(photoUrl, API_ORIGIN).toString()
        }
        return response
    }
}

export const userService = new UserService()
export * from './types'