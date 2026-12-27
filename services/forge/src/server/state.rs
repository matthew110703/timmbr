use crate::workloads::WorkerContext;

#[derive(Clone)]
pub struct AppState {
    pub ctx: WorkerContext,
}

impl AppState {
    pub fn new(ctx: WorkerContext) -> Self {
        Self { ctx }
    }
}
