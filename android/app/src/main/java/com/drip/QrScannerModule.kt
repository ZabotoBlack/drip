package com.drip

import android.app.Activity
import android.content.Intent
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.google.zxing.client.android.Intents
import com.journeyapps.barcodescanner.ScanIntentResult
import com.journeyapps.barcodescanner.ScanOptions

/**
 * Scans a QR code with ZXing, which works offline and without Google services. The camera
 * permission is requested by the scanner once it is opened.
 */
class QrScannerModule(private val context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context) {

  private var pendingScan: Promise? = null

  private val scanResultListener = object : BaseActivityEventListener() {
    override fun onActivityResult(
      activity: Activity,
      requestCode: Int,
      resultCode: Int,
      data: Intent?
    ) {
      if (requestCode == SCAN_REQUEST_CODE) finishScan(resultCode, data)
    }
  }

  init {
    context.addActivityEventListener(scanResultListener)
  }

  override fun getName(): String = "QrScanner"

  override fun invalidate() {
    context.removeActivityEventListener(scanResultListener)
    super.invalidate()
  }

  /** Resolves with the scanned text or with null if the scan was cancelled. */
  @ReactMethod
  fun scan(prompt: String, promise: Promise) {
    val activity = context.currentActivity
    if (activity == null || pendingScan != null) {
      promise.reject(ERROR_UNAVAILABLE, "The scanner cannot be opened right now")
      return
    }

    val intent = ScanOptions()
      .setDesiredBarcodeFormats(ScanOptions.QR_CODE)
      .setPrompt(prompt)
      .setBeepEnabled(false)
      .setOrientationLocked(false)
      .createScanIntent(activity)

    pendingScan = promise
    activity.startActivityForResult(intent, SCAN_REQUEST_CODE)
  }

  private fun finishScan(resultCode: Int, data: Intent?) {
    val promise = pendingScan ?: return
    pendingScan = null

    if (data?.getBooleanExtra(Intents.Scan.MISSING_CAMERA_PERMISSION, false) == true) {
      promise.reject(ERROR_PERMISSION, "The camera permission was denied")
    } else {
      promise.resolve(ScanIntentResult.parseActivityResult(resultCode, data).contents)
    }
  }

  private companion object {
    const val SCAN_REQUEST_CODE = 7341
    const val ERROR_UNAVAILABLE = "E_UNAVAILABLE"
    const val ERROR_PERMISSION = "E_PERMISSION"
  }
}
