import { NativeModules } from 'react-native'

interface QrScannerModule {
  scan(prompt: string): Promise<string | null>
}

const getModule = (): QrScannerModule | undefined => NativeModules.QrScanner

/** Only implemented on Android so far. */
export const isQrScannerAvailable = (): boolean => Boolean(getModule())

/** Resolves with null if the scan was cancelled. */
export const scanQrCode = async (prompt: string): Promise<string | null> => {
  const scanner = getModule()
  if (!scanner) throw new Error('QR scanner is not available')
  return scanner.scan(prompt)
}

export const isMissingCameraPermission = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && error.code === 'E_PERMISSION'
