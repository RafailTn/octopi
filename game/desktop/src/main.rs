use std::{
    env,
    io::{self, BufRead, BufReader},
    path::Path,
    process::{Child, Command, Stdio},
    sync::mpsc,
    thread,
    time::Duration,
};
use tauri::{
    webview::{Color, NewWindowResponse},
    Manager, WebviewUrl, WebviewWindowBuilder,
};

// Keep a stable origin for settings, separate from the browser launcher's 47412.
const PORT: u16 = 47413;

struct Server(Child);

impl Drop for Server {
    fn drop(&mut self) {
        drop(self.0.stdin.take());
        // Give the server time to finish pending saves before forcing an exit.
        for _ in 0..50 {
            if matches!(self.0.try_wait(), Ok(Some(_))) {
                return;
            }
            thread::sleep(Duration::from_millis(20));
        }
        let _ = self.0.kill();
        let _ = self.0.wait();
    }
}

fn start_server(dir: &Path, saves: &Path) -> Result<Server, Box<dyn std::error::Error>> {
    let mut server = Server(
        Command::new(dir.join("runtime/node"))
            .arg(dir.join("resources/game/server.mjs"))
            .args([
                "--port",
                &PORT.to_string(),
                "--ready-file",
                "-",
                "--no-runtime-file",
                "--no-idle-exit",
                "--exit-on-stdin-end",
            ])
            .env("OCTOPI_GAME_STATE_DIR", saves)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .spawn()?,
    );
    let stdout = server.0.stdout.take().unwrap();
    let (tx, rx) = mpsc::channel();
    thread::spawn(move || {
        let mut line = String::new();
        let _ = tx.send(BufReader::new(stdout).read_line(&mut line).map(|_| line));
    });
    let line = rx.recv_timeout(Duration::from_secs(10))??;
    let ready: serde_json::Value = serde_json::from_str(&line)?;
    if ready["port"] != PORT || ready["pid"] != server.0.id() {
        return Err(format!("Octopi needs port {PORT}. Is another copy open?").into());
    }
    Ok(server)
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let exe = env::current_exe()?;
    let dir = exe
        .parent()
        .ok_or_else(|| io::Error::other("Missing game directory"))?;
    let plugins = dir.join("runtime/gstreamer-1.0");
    if plugins.is_dir() {
        // Set this before GTK or WebKit starts any threads.
        env::set_var("GST_PLUGIN_PATH_1_0", plugins);
    }

    let app = tauri::Builder::default().build(tauri::generate_context!())?;
    let saves = app.path().app_local_data_dir()?.join("voyages");
    let server = start_server(dir, &saves)?;
    let url = tauri::Url::parse(&format!("http://127.0.0.1:{PORT}/octopi-game"))?;
    let origin = url.origin();
    let handle = app.handle().clone();
    WebviewWindowBuilder::new(&app, "main", WebviewUrl::External(url))
        .title("Octopi — The Sea of Unwritten Things")
        .inner_size(1280.0, 800.0)
        .min_inner_size(800.0, 540.0)
        .background_color(Color(6, 14, 24, 255))
        .center()
        .on_navigation(move |next| {
            if next.origin() != origin {
                return false;
            }
            if next.path() == "/octopi-game" && next.query() == Some("closed") {
                handle.exit(0);
                return false;
            }
            next.path() == "/octopi-game" || next.scheme() == "blob"
        })
        .on_new_window(|_, _| NewWindowResponse::Deny)
        .build()?;
    let mut child = Some(server);
    app.run(move |_, event| {
        if matches!(event, tauri::RunEvent::Exit) {
            drop(child.take());
        }
    });
    Ok(())
}
