pub mod routes;
pub mod state;

use crate::error::{ForgeError, ForgeResult};
use crate::server::routes::{
    download_csv_template, download_xlsx_template, health_live, health_ready,
};
use crate::server::state::AppState;
use axum::routing::get;
use axum::Router;
use std::net::SocketAddr;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use tokio::net::TcpListener;
use tower_http::trace::TraceLayer;
use tracing::info;

pub async fn start_http_server(state: AppState, shutdown: Arc<AtomicBool>) -> ForgeResult<()> {
    let host = state.ctx.config.server.host.clone();
    let port = state.ctx.config.server.port;
    let addr_str = format!("{host}:{port}");
    let addr: SocketAddr = addr_str
        .parse()
        .map_err(|e| ForgeError::Config(format!("Invalid server address '{addr_str}': {e}")))?;

    let app = Router::new()
        .route("/health/live", get(health_live))
        .route("/health/ready", get(health_ready))
        .route("/templates/csv", get(download_csv_template))
        .route("/templates/xlsx", get(download_xlsx_template))
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let listener = TcpListener::bind(addr).await.map_err(ForgeError::Io)?;

    info!(addr = %addr, "Internal HTTP server listening");

    axum::serve(listener, app)
        .with_graceful_shutdown(async move {
            while !shutdown.load(Ordering::Relaxed) {
                tokio::time::sleep(tokio::time::Duration::from_millis(200)).await;
            }
            info!("Internal HTTP server shutting down");
        })
        .await
        .map_err(|e| ForgeError::Internal(format!("Axum server error: {e}")))?;

    Ok(())
}
