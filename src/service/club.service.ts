import { BaseService } from './base.service'

export interface ClubLogoMeta {
	has_logo: boolean
	updated_at: string | null
	logo_url: string | null
}

class ClubService extends BaseService {
	async fetchLogoMeta(): Promise<ClubLogoMeta> {
		return this.get<ClubLogoMeta>('/api/v1/club/logo/meta')
	}

	async fetchPublicLogoMeta(token: string): Promise<ClubLogoMeta> {
		return this.get<ClubLogoMeta>(
			`/api/v1/public/tournaments/${encodeURIComponent(token)}/logo/meta`
		)
	}

	async uploadLogo(base64Data: string): Promise<ClubLogoMeta> {
		return this.put<ClubLogoMeta>('/api/v1/club/logo', { data: base64Data })
	}

	async deleteLogo(): Promise<void> {
		await this.delete('/api/v1/club/logo')
	}
}

export const clubService = new ClubService()
