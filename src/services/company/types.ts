

export interface Company {
  id: number
  name: string
  address: string
  branch: Branch | null
  created_at: string
  updated_at: string
}

export interface Branch {
  id: number
  company_id: number
  name: string
  address: string | null
  latitude: string
  longitude: string
  radius: number
  work_start_time: string
  work_end_time: string,
  require_liveness: boolean
  require_geolocation: boolean
  require_face_recognition: boolean
  created_at: string
  updated_at: string
}

export interface CompanyResponse {
    success: boolean
    message: string
    data: Company
}