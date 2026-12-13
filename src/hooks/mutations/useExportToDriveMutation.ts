import { groupService } from '@/service/group.service'
import { useMutation } from '@tanstack/react-query'

export const useExportToDriveMutation = (groupId: string) =>
	useMutation({
		mutationFn: (locale: string) => groupService.exportToDrive(groupId, locale),
	})
