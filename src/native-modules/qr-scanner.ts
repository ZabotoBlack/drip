import { NativeModules, PermissionsAndroid } from 'react-native'

interface QrScannerModule {
  scan(prompt: string): Promise<string | null>
}

export class MissingCameraPermissionError extends Error {}

const getModule = (): QrScannerModule | undefined => NativeModules.QrScanner

/** Only implemented on Android so far. */
export const isQrScannerAvailable = (): boolean => Boolean(getModule())

/** Resolves with null if the scan was cancelled. */
export const scanQrCode = async (prompt: string): Promise<string | null> => {
  const scanner = getModule()
  if (!scanner) throw new Error('QR scanner is not available')

  const { PERMISSIONS, RESULTS } = PermissionsAndroid
  const permission = await PermissionsAndroid.request(PERMISSIONS.CAMERA)
  if (permission !== RESULTS.GRANTED) throw new MissingCameraPermissionError()

  return scanner.scan(prompt)
}
