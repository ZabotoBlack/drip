import notifee, {
  AndroidImportance,
  AuthorizationStatus,
  RepeatFrequency,
  TriggerType,
} from 'react-native-notify-kit'
import { Linking, Platform } from 'react-native'
import { ReminderId } from './types'
import { Colors } from '@/styles'

export interface ReminderContent {
  title: string
  body: string
  /** defaults to the reminder id */
  channelId?: string
  channelName: string
  importance: AndroidImportance
}

export const isAuthorized = async (): Promise<boolean> => {
  const { authorizationStatus } = await notifee.getNotificationSettings()
  return authorizationStatus >= AuthorizationStatus.AUTHORIZED
}

export const requestPermission = async (): Promise<boolean> => {
  if (await isAuthorized()) return true

  const { authorizationStatus } = await notifee.requestPermission()
  return authorizationStatus >= AuthorizationStatus.AUTHORIZED
}

export const scheduleReminder = async (
  id: ReminderId,
  { title, body, channelId = id, channelName, importance }: ReminderContent,
  timestamp: number,
  repeatFrequency?: RepeatFrequency
): Promise<void> => {
  if (!(await isAuthorized())) return

  await notifee.createChannel({
    id: channelId,
    name: channelName,
    importance,
  })

  await notifee.createTriggerNotification(
    {
      id,
      title,
      body,
      android: {
        channelId,
        pressAction: { id: 'default', launchActivity: 'default' },
        smallIcon: 'ic_notification',
        color: Colors.purple,
        lightUpScreen: true,
      },
    },
    {
      type: TriggerType.TIMESTAMP,
      timestamp,
      ...(repeatFrequency && { repeatFrequency }),
    }
  )
}

export const cancelReminder = (id: ReminderId): Promise<void> =>
  notifee.cancelNotification(id)

export const openNotificationSettings = (): Promise<void> =>
  Platform.OS === 'android'
    ? notifee.openNotificationSettings()
    : Linking.openSettings()
