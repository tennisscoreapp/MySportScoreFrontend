import axios from 'axios'

export const API_BASE_URL =
	process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'

export function resolveApiUrl(path: string | null | undefined): string | null {
	if (!path) return null
	if (/^https?:\/\//i.test(path)) return path
	return `${API_BASE_URL}${path}`
}

export class BaseService {
	private client = axios.create({
		// empty means same origin (production proxy)
		baseURL: API_BASE_URL,
		withCredentials: true,
	})

	protected async get<T>(url: string): Promise<T> {
		const response = await this.client.get<T>(url)
		return response.data
	}

	protected async getBlob(url: string): Promise<Blob> {
		const response = await this.client.get<Blob>(url, {
			responseType: 'blob',
		})
		return response.data
	}

	protected async post<T>(url: string, data: unknown): Promise<T> {
		const response = await this.client.post<T>(url, data)
		return response.data
	}

	protected async put<T>(url: string, data: unknown): Promise<T> {
		const response = await this.client.put<T>(url, data)
		return response.data
	}

	protected async delete<T>(url: string): Promise<T> {
		const response = await this.client.delete<T>(url)
		return response.data
	}
}
