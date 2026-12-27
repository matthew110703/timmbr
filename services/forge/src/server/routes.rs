use crate::importer::TemplateGenerator;
use crate::server::state::AppState;
use axum::extract::State;
use axum::http::{header, HeaderMap, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Json, Response};
use serde_json::json;

pub async fn health_live() -> impl IntoResponse {
    Json(json!({
        "status": "UP",
        "service": "timmbr-forge",
        "version": env!("CARGO_PKG_VERSION")
    }))
}

pub async fn health_ready(State(state): State<AppState>) -> Response {
    let mut is_ready = true;
    let mut db_status = "UP";
    let mut redis_status = "UP";

    // 1. Check PostgreSQL connectivity
    if let Err(e) = sqlx::query("SELECT 1")
        .execute(state.ctx.catalog_repo.pool())
        .await
    {
        tracing::warn!(error = %e, "PostgreSQL readiness check failed");
        db_status = "DOWN";
        is_ready = false;
    }

    // 2. Check Redis connectivity
    match state.ctx.queue.ping().await {
        Ok(true) => {}
        _ => {
            tracing::warn!("Redis readiness check failed");
            redis_status = "DOWN";
            is_ready = false;
        }
    }

    let status_code = if is_ready {
        StatusCode::OK
    } else {
        StatusCode::SERVICE_UNAVAILABLE
    };

    let body = Json(json!({
        "status": if is_ready { "READY" } else { "NOT_READY" },
        "service": "timmbr-forge",
        "database": db_status,
        "redis": redis_status,
        "timestamp": chrono::Utc::now().to_rfc3339()
    }));

    (status_code, body).into_response()
}

pub async fn download_csv_template() -> Response {
    match TemplateGenerator::generate_csv_template() {
        Ok(bytes) => {
            let mut headers = HeaderMap::new();
            headers.insert(header::CONTENT_TYPE, HeaderValue::from_static("text/csv"));
            headers.insert(
                header::CONTENT_DISPOSITION,
                HeaderValue::from_static("attachment; filename=\"product-import-template.csv\""),
            );
            (StatusCode::OK, headers, bytes).into_response()
        }
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "error": format!("Failed to generate CSV template: {e}") })),
        )
            .into_response(),
    }
}

pub async fn download_xlsx_template() -> Response {
    match TemplateGenerator::generate_xlsx_template() {
        Ok(bytes) => {
            let mut headers = HeaderMap::new();
            headers.insert(
                header::CONTENT_TYPE,
                HeaderValue::from_static(
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                ),
            );
            headers.insert(
                header::CONTENT_DISPOSITION,
                HeaderValue::from_static("attachment; filename=\"product-import-template.xlsx\""),
            );
            (StatusCode::OK, headers, bytes).into_response()
        }
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "error": format!("Failed to generate XLSX template: {e}") })),
        )
            .into_response(),
    }
}
