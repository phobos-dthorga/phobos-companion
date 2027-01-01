//! A picture of the window as it shows on screen (0.194.2; the owner's screen note of 17 Dec 2026, where a plugin's page came out
//! blank). The window draws its own pages into a picture itself (`src/lib/pictures/capture.ts`), but a plugin's page sits in a
//! locked frame it cannot read, so it asks for this, cuts the frame's place out of it and lays it over its own drawing.
//!
//! The engine draws it (WebView2's `CapturePreview`; WebKitGTK's snapshot on Linux, 0.255.0), so it holds only what the person can see in the window at that moment: no
//! page is asked for anything, and a plugin's page cannot draw something else in its place. It writes nothing.

use companion_core::failure::{Failure, FailureCode};

/// The PNG bytes of the window's visible area, in the screen's own pixels.
pub async fn take(webview: &tauri::Webview) -> Result<Vec<u8>, Failure> {
    imp::take(webview).await
}

#[cfg(windows)]
mod imp {
    use super::*;
    use webview2_com::CapturePreviewCompletedHandler;
    use webview2_com::Microsoft::Web::WebView2::Win32::COREWEBVIEW2_CAPTURE_PREVIEW_IMAGE_FORMAT_PNG;
    use windows::Win32::System::Com::StructuredStorage::CreateStreamOnHGlobal;
    use windows::Win32::System::Com::{IStream, STREAM_SEEK_SET};

    /// The most a picture of the window may be: far past any screen's, so a fault cannot fill memory.
    const MOST_BYTES: usize = 256 * 1024 * 1024;

    fn failed(problem: impl std::fmt::Display) -> Failure {
        Failure::new(FailureCode::ToolFailed, format!("the window could not be pictured: {problem}"))
    }

    pub async fn take(webview: &tauri::Webview) -> Result<Vec<u8>, Failure> {
        let (send, hear) = tauri::async_runtime::channel::<Result<Vec<u8>, String>>(1);
        webview
            .with_webview(move |view| {
                if let Err(problem) = begin(&view, send.clone()) {
                    let _ = send.try_send(Err(problem.message()));
                }
            })
            .map_err(failed)?;
        let mut hear = hear;
        hear.recv().await.ok_or_else(|| failed("the engine gave no answer"))?.map_err(failed)
    }

    /// Asks the engine for the picture, on the window's own thread; the answer comes back through `send` once it is drawn.
    fn begin(
        view: &tauri::webview::PlatformWebview,
        send: tauri::async_runtime::Sender<Result<Vec<u8>, String>>,
    ) -> windows_core::Result<()> {
        // SAFETY: called on the window's own thread with the view it was just given. The stream is owned by the handler until the
        // engine has written it, and the handler holds nothing borrowed.
        unsafe {
            let core = view.controller().CoreWebView2()?;
            let stream: IStream = CreateStreamOnHGlobal(Default::default(), true)?;
            let held = stream.clone();
            let handler = CapturePreviewCompletedHandler::create(Box::new(move |result| {
                let answer = result.and_then(|()| read_all(&held)).map_err(|problem| problem.message());
                let _ = send.try_send(answer);
                Ok(())
            }));
            core.CapturePreview(COREWEBVIEW2_CAPTURE_PREVIEW_IMAGE_FORMAT_PNG, &stream, &handler)
        }
    }

    /// Everything the engine wrote into the stream, from its start.
    fn read_all(stream: &IStream) -> windows_core::Result<Vec<u8>> {
        // SAFETY: the stream is ours and whole; each read writes only into the buffer it is given.
        unsafe {
            stream.Seek(0, STREAM_SEEK_SET, None)?;
            let mut bytes = Vec::new();
            let mut chunk = vec![0u8; 1 << 20];
            loop {
                let mut read = 0u32;
                stream.Read(chunk.as_mut_ptr().cast(), chunk.len() as u32, Some(&raw mut read)).ok()?;
                if read == 0 {
                    break;
                }
                bytes.extend_from_slice(&chunk[..read as usize]);
                if bytes.len() > MOST_BYTES {
                    return Err(windows_core::Error::from_hresult(windows_core::HRESULT(0x8007_000E_u32 as i32)));
                }
            }
            Ok(bytes)
        }
    }
}

#[cfg(target_os = "linux")]
mod imp {
    use super::*;
    use webkit2gtk::{SnapshotOptions, SnapshotRegion, WebViewExt};

    fn failed(problem: impl std::fmt::Display) -> Failure {
        Failure::new(FailureCode::ToolFailed, format!("the window could not be pictured: {problem}"))
    }

    pub async fn take(webview: &tauri::Webview) -> Result<Vec<u8>, Failure> {
        let (send, mut hear) = tauri::async_runtime::channel::<Result<Vec<u8>, String>>(1);
        webview
            .with_webview(move |view| {
                let options = SnapshotOptions::empty();
                view.inner().snapshot(SnapshotRegion::Visible, options, gio::Cancellable::NONE, move |drawn| {
                    let bytes = drawn.map_err(|problem| problem.to_string()).and_then(|picture| {
                        let mut bytes = Vec::new();
                        picture.write_to_png(&mut bytes).map_err(|problem| problem.to_string())?;
                        Ok(bytes)
                    });
                    let _ = send.try_send(bytes);
                });
            })
            .map_err(failed)?;
        hear.recv().await.ok_or_else(|| failed("the engine gave no answer"))?.map_err(failed)
    }
}

#[cfg(not(any(windows, target_os = "linux")))]
mod imp {
    use super::*;

    pub async fn take(_webview: &tauri::Webview) -> Result<Vec<u8>, Failure> {
        Err(Failure::new(FailureCode::Refused, "a picture of the window is drawn only on Windows and Linux so far"))
    }
}
