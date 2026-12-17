#![cfg_attr(
  all(not(debug_assertions), target_os = "windows"),
  windows_subsystem = "windows"
)]
use tauri::Manager;

fn err(e: impl ToString) -> String {
  e.to_string()
}

// async: a sync command runs on the main thread and freezes the UI while downloading
#[tauri::command]
async fn set_wallpaper(app: tauri::AppHandle, url: String) -> Result<String, String> {
  let dir = app.path().app_cache_dir().map_err(err)?.join("wallpapers");
  std::fs::create_dir_all(&dir).map_err(err)?;

  // unique name per image: GNOME and macOS ignore a re-set of the same path
  let name: String = url
    .rsplit('/')
    .next()
    .unwrap_or_default()
    .chars()
    .filter(|c| c.is_ascii_alphanumeric() || "._-".contains(*c))
    .collect();
  let path = dir.join(name);

  let bytes = reqwest::get(&url)
    .await
    .and_then(|r| r.error_for_status())
    .map_err(err)?
    .bytes()
    .await
    .map_err(err)?;
  std::fs::write(&path, bytes).map_err(err)?;

  let path_str = path.to_str().ok_or("cache path is not utf-8")?;
  wallpaper::set_from_path(path_str).map_err(err)?;

  // the crate only sets picture-uri; GNOME 42+ in dark mode reads picture-uri-dark
  #[cfg(target_os = "linux")]
  if std::env::var("XDG_CURRENT_DESKTOP").is_ok_and(|d| d.contains("GNOME")) {
    let uri = format!("file://{path_str}");
    let _ = std::process::Command::new("gsettings")
      .args(["set", "org.gnome.desktop.background", "picture-uri-dark", &uri])
      .status();
  }

  // drop previously downloaded wallpapers
  for entry in std::fs::read_dir(&dir).map_err(err)?.flatten() {
    if entry.path() != path {
      let _ = std::fs::remove_file(entry.path());
    }
  }
  Ok(format!("wallpaper set {path_str}"))
}

// Pixabay API calls go through Rust: its error responses (bad key, rate limit) carry
// no CORS headers, so a webview fetch only sees an opaque network error.
#[tauri::command]
async fn pixabay(query: String) -> Result<String, String> {
  let res = reqwest::get(format!("https://pixabay.com/api/?{query}"))
    .await
    // without_url: the url holds the api key
    .map_err(|e| format!("Couldn't reach Pixabay ({})", e.without_url()))?;
  let ok = res.status().is_success();
  let body = res.text().await.map_err(err)?;
  if ok {
    Ok(body)
  } else {
    Err(body)
  }
}

fn main() {
  tauri::Builder::default()
    .invoke_handler(tauri::generate_handler![set_wallpaper, pixabay])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
