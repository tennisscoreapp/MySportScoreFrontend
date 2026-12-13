import { resolveApiUrl } from '@/service/base.service'
import { ClubLogoMeta, clubService } from '@/service/club.service'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export const CLUB_LOGO_QUERY_KEY = ['clubLogo'] as const

export const useClubLogoQuery = () =>
	useQuery<ClubLogoMeta>({
		queryKey: CLUB_LOGO_QUERY_KEY,
		queryFn: () => clubService.fetchLogoMeta(),
		staleTime: 60_000,
		select: data => ({
			...data,
			logo_url: resolveApiUrl(data.logo_url),
		}),
	})

export const usePublicClubLogoQuery = (token: string) =>
	useQuery<ClubLogoMeta>({
		queryKey: ['publicClubLogo', token],
		queryFn: () => clubService.fetchPublicLogoMeta(token),
		enabled: Boolean(token),
		retry: false,
		staleTime: 60_000,
		select: data => ({
			...data,
			logo_url: resolveApiUrl(data.logo_url),
		}),
	})

export const useUploadClubLogoMutation = () => {
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: (base64Data: string) => clubService.uploadLogo(base64Data),
		onSuccess: meta => {
			queryClient.setQueryData(CLUB_LOGO_QUERY_KEY, meta)
		},
	})
}

export const useDeleteClubLogoMutation = () => {
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: () => clubService.deleteLogo(),
		onSuccess: () => {
			queryClient.setQueryData<ClubLogoMeta>(CLUB_LOGO_QUERY_KEY, {
				has_logo: false,
				updated_at: null,
				logo_url: null,
			})
		},
	})
}
