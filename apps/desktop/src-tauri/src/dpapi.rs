//! Windows DPAPI helper (CurrentUser scope, UI forbidden).
//!
//! The Phase 03 credential concept stores engine secrets user-bound with
//! DPAPI. This module is the native primitive and is verified with synthetic
//! test secrets only. The bearer token of the local IPC interface is never
//! stored here; it lives in the user-scoped engine state file.

// Die DPAPI-Primitive ist die vorbereitete Grundlage für die spätere
// Credential-Ablage (Phase 05) und wird in Phase 03 ausschließlich durch
// synthetische Tests genutzt.
#![allow(dead_code)]

/// Application-specific DPAPI entropy. It is not a secret; it binds ciphertext
/// to this application context.
const ENTROPY: &[u8] = b"FHCC5-credential-v1";

#[cfg(windows)]
pub mod platform {
    use super::ENTROPY;
    use windows_sys::Win32::Foundation::LocalFree;
    use windows_sys::Win32::Security::Cryptography::{
        CryptProtectData, CryptUnprotectData, CRYPTPROTECT_UI_FORBIDDEN, CRYPT_INTEGER_BLOB,
    };

    fn blob(data: &mut [u8]) -> CRYPT_INTEGER_BLOB {
        CRYPT_INTEGER_BLOB {
            cbData: data.len() as u32,
            pbData: data.as_mut_ptr(),
        }
    }

    fn copy_and_free(out: CRYPT_INTEGER_BLOB) -> Result<Vec<u8>, String> {
        if out.pbData.is_null() {
            return Ok(Vec::new());
        }
        let result = unsafe { std::slice::from_raw_parts(out.pbData, out.cbData as usize).to_vec() };
        unsafe {
            LocalFree(out.pbData as _);
        }
        Ok(result)
    }

    /// Encrypts `plaintext` for the current Windows user (DPAPI CurrentUser).
    pub fn protect(plaintext: &[u8]) -> Result<Vec<u8>, String> {
        let mut input = plaintext.to_vec();
        let mut entropy = ENTROPY.to_vec();
        let in_blob = blob(&mut input);
        let entropy_blob = blob(&mut entropy);
        let mut out = CRYPT_INTEGER_BLOB::default();
        let ok = unsafe {
            CryptProtectData(
                &in_blob,
                std::ptr::null(),
                &entropy_blob,
                std::ptr::null(),
                std::ptr::null(),
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut out,
            )
        };
        if ok == 0 {
            return Err(format!("DPAPI protect failed: {}", std::io::Error::last_os_error()));
        }
        copy_and_free(out)
    }

    /// Decrypts DPAPI ciphertext of the current Windows user.
    pub fn unprotect(ciphertext: &[u8]) -> Result<Vec<u8>, String> {
        let mut input = ciphertext.to_vec();
        let mut entropy = ENTROPY.to_vec();
        let in_blob = blob(&mut input);
        let entropy_blob = blob(&mut entropy);
        let mut out = CRYPT_INTEGER_BLOB::default();
        let ok = unsafe {
            CryptUnprotectData(
                &in_blob,
                std::ptr::null_mut(),
                &entropy_blob,
                std::ptr::null(),
                std::ptr::null(),
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut out,
            )
        };
        if ok == 0 {
            return Err(format!("DPAPI unprotect failed: {}", std::io::Error::last_os_error()));
        }
        copy_and_free(out)
    }
}

#[cfg(not(windows))]
pub mod platform {
    pub fn protect(_plaintext: &[u8]) -> Result<Vec<u8>, String> {
        Err("DPAPI ist nur unter Windows verfügbar".to_string())
    }

    pub fn unprotect(_ciphertext: &[u8]) -> Result<Vec<u8>, String> {
        Err("DPAPI ist nur unter Windows verfügbar".to_string())
    }
}

#[cfg(all(test, windows))]
mod tests {
    use super::platform::{protect, unprotect};

    #[test]
    fn roundtrips_synthetic_secret() {
        let secret = b"synthetic-test-secret-phase03-only";
        let cipher = protect(secret).expect("DPAPI protect");
        assert_ne!(cipher.as_slice(), secret.as_slice());
        assert!(!cipher.is_empty());
        let clear = unprotect(&cipher).expect("DPAPI unprotect");
        assert_eq!(clear.as_slice(), secret.as_slice());
    }

    #[test]
    fn rejects_tampered_ciphertext_without_panicking() {
        let mut cipher = protect(b"synthetic-tamper-check").expect("DPAPI protect");
        let len = cipher.len();
        cipher[len / 2] ^= 0x5a;
        let result = unprotect(&cipher);
        assert!(result.is_err());
    }

    #[test]
    fn rejects_foreign_ciphertext() {
        let cipher = protect(b"first-secret").expect("DPAPI protect");
        let clear = unprotect(&cipher).expect("DPAPI unprotect");
        assert_eq!(clear, b"first-secret");
        // Ohne gültigen DPAPI-Blob schlägt der Aufruf sauber fehl.
        assert!(unprotect(b"not-a-dpapi-blob").is_err());
    }
}
