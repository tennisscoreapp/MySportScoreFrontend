import { GroupResponse, GroupSettings } from '@/interfaces/groupInterfaces'
import { V2GroupDetail } from '@/lib/api/types'
import { groupService } from '@/service/group.service'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export const useUpdateGroupSettingsMutation = (groupId: string) => {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: (settings: Partial<GroupSettings>) =>
			groupService.updateGroupSettings(groupId, settings),
		onSuccess: (saved: GroupSettings) => {
			queryClient.setQueryData(
				['group', groupId],
				(old: GroupResponse[] | undefined) =>
					old?.map(item => ({
						...item,
						group_data: {
							...item.group_data,
							group: { ...item.group_data.group, ...saved },
						},
					}))
			)
			queryClient.setQueryData(
				['v2', 'group', groupId],
				(old: V2GroupDetail | undefined) =>
					old ? { ...old, settings: { ...old.settings, ...saved } } : old
			)
			// the tournament page shows the public link only when a group is public
			queryClient.invalidateQueries({ queryKey: ['tournamentGroups'] })
			queryClient.invalidateQueries({ queryKey: ['v2', 'tournament'] })
		},
		onError: error => {
			console.error('Error updating group settings:', error)
			queryClient.invalidateQueries({ queryKey: ['group', groupId] })
			queryClient.invalidateQueries({ queryKey: ['v2', 'group', groupId] })
		},
	})
}
