//! What Linux needs and the other systems already do by themselves.
use webkit2gtk::glib::object::Cast;
use webkit2gtk::{PermissionRequestExt, SettingsExt, UserMediaPermissionRequest, UserMediaPermissionRequestExt, WebView, WebViewExt};

/// Dictating and recording voice notes. WebKitGTK comes with the microphone off, and once it is on it says no to whoever
/// does not answer. Only our own page is ever in this window; the camera stays off.
pub fn microphone(view: &WebView) {
    if let Some(s) = WebViewExt::settings(view) {
        s.set_enable_media_stream(true);
        s.set_enable_mediasource(true);
    }
    view.connect_permission_request(|_, r| match r.downcast_ref::<UserMediaPermissionRequest>() {
        Some(m) if m.is_for_audio_device() && !m.is_for_video_device() => {
            r.allow();
            true
        }
        Some(_) => {
            r.deny();
            true
        }
        None => false,
    });
}
