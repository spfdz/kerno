package app.kerno

import android.app.Activity
import android.content.Context
import android.content.pm.PackageManager
import android.hardware.biometrics.BiometricManager
import android.hardware.biometrics.BiometricPrompt
import android.os.Build
import android.os.CancellationSignal
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * Opening Kerno with the fingerprint or the face. The password is kept encrypted with a key that lives in the secure part
 * of the phone and only works after the person has been recognised; without them, what is stored is useless. If somebody
 * adds another fingerprint, the key stops working and Kerno asks for the password again.
 */
class Fingerprint(private val a: Activity) {
  private val prefs = a.getSharedPreferences("lock", Context.MODE_PRIVATE)
  private val name = "kerno-lock"

  fun can(): Boolean = when {
    Build.VERSION.SDK_INT >= Build.VERSION_CODES.R ->
      a.getSystemService(BiometricManager::class.java).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) == BiometricManager.BIOMETRIC_SUCCESS
    Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q ->
      @Suppress("DEPRECATION")
      (a.getSystemService(BiometricManager::class.java).canAuthenticate() == BiometricManager.BIOMETRIC_SUCCESS)
    else -> a.packageManager.hasSystemFeature(PackageManager.FEATURE_FINGERPRINT)
  }

  fun has(): Boolean = prefs.contains("ct")

  fun clear() {
    prefs.edit().clear().apply()
    try { KeyStore.getInstance("AndroidKeyStore").apply { load(null) }.deleteEntry(name) } catch (e: Exception) {}
  }

  private fun newKey(): SecretKey {
    val spec = KeyGenParameterSpec.Builder(name, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
      .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
      .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
      .setKeySize(256)
      .setUserAuthenticationRequired(true)
      .setInvalidatedByBiometricEnrollment(true)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      spec.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG)
    }
    return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").apply { init(spec.build()) }.generateKey()
  }

  private fun oldKey(): SecretKey? =
    KeyStore.getInstance("AndroidKeyStore").apply { load(null) }.getKey(name, null) as? SecretKey

  fun save(secret: String, title: String, cancel: String, end: (Boolean) -> Unit) {
    clear()
    val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, newKey()) }
    ask(c, title, cancel) { ok ->
      if (ok != null) {
        val ct = ok.doFinal(secret.toByteArray(Charsets.UTF_8))
        prefs.edit().putString("iv", Base64.encodeToString(ok.iv, Base64.NO_WRAP)).putString("ct", Base64.encodeToString(ct, Base64.NO_WRAP)).apply()
      }
      end(ok != null)
    }
  }

  /** The password, or null: not recognised, cancelled, or the key no longer works. */
  fun open(title: String, cancel: String, end: (String?) -> Unit) {
    val c = Cipher.getInstance("AES/GCM/NoPadding")
    try {
      val iv = Base64.decode(prefs.getString("iv", ""), Base64.NO_WRAP)
      c.init(Cipher.DECRYPT_MODE, oldKey() ?: throw IllegalStateException(), GCMParameterSpec(128, iv))
    } catch (e: Exception) {
      clear()
      return end(null)
    }
    ask(c, title, cancel) { ok ->
      end(try { ok?.doFinal(Base64.decode(prefs.getString("ct", ""), Base64.NO_WRAP))?.toString(Charsets.UTF_8) } catch (e: Exception) { null })
    }
  }

  private fun ask(c: Cipher, title: String, cancel: String, end: (Cipher?) -> Unit) {
    val run = a.mainExecutor
    val b = BiometricPrompt.Builder(a).setTitle(title).setNegativeButton(cancel, run) { _, _ -> end(null) }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) b.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) b.setConfirmationRequired(false)
    b.build().authenticate(BiometricPrompt.CryptoObject(c), CancellationSignal(), run, object : BiometricPrompt.AuthenticationCallback() {
      override fun onAuthenticationSucceeded(r: BiometricPrompt.AuthenticationResult) = end(r.cryptoObject?.cipher)
      override fun onAuthenticationError(code: Int, why: CharSequence?) = end(null)
    })
  }
}
