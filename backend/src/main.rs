mod models;

use std::{
    env,
    net::SocketAddr,
    sync::Arc,
};

use axum::{
    extract::{Path, State},
    http::StatusCode,
    response::IntoResponse,
    routing::{delete, get, patch, post},
    Json, Router,
};
use models::{
    AvatarGenerateRequest, AvatarGenerateResponse, ChatRequest, ChatResponse, CreateNoteRequest,
    CreateTaskRequest, Note, OutfitAnalyzeRequest, OutfitAnalyzeResponse, Task, UpdateTaskRequest,
};
use serde_json::json;
use tokio::sync::RwLock;
use tower_http::{
    cors::{Any, CorsLayer},
    services::ServeDir,
};
use uuid::Uuid;

#[derive(Default)]
struct AppStore {
    tasks: Vec<Task>,
    notes: Vec<Note>,
}

#[derive(Clone)]
struct AppState {
    store: Arc<RwLock<AppStore>>,
    http: reqwest::Client,
}

#[tokio::main]
async fn main() {
    let _ = dotenvy::dotenv();

    let state = AppState {
        store: Arc::new(RwLock::new(AppStore {
            tasks: vec![Task {
                id: "t1".to_string(),
                title: "Connect GEMINI_API_KEY & AVATAR_API_KEY".to_string(),
                done: false,
            }],
            notes: vec![Note {
                id: "n1".to_string(),
                title: "Mini-Me 3D Backend".to_string(),
                content: "Powered by Rust (Axum + Tokio)!".to_string(),
            }],
        })),
        http: reqwest::Client::new(),
    };

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let app = Router::new()
        .route("/api/health", get(health))
        .route("/api/tasks", get(list_tasks).post(create_task))
        .route("/api/tasks/{id}", patch(update_task).delete(delete_task))
        .route("/api/notes", get(list_notes).post(create_note))
        .route("/api/notes/{id}", delete(delete_note))
        .route("/api/chat", post(chat))
        .route("/api/outfit/analyze", post(analyze_outfit))
        .route("/api/avatar/generate", post(generate_avatar))
        .fallback_service(ServeDir::new("../web"))
        .layer(cors)
        .with_state(state);

    let port: u16 = env::var("PORT")
        .ok()
        .and_then(|p| p.parse().ok())
        .unwrap_or(3000);
    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    println!("Mini-Me 3D Rust backend running on http://{addr}");

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("Failed to bind TCP listener");
    axum::serve(listener, app).await.expect("Server error");
}

async fn health() -> impl IntoResponse {
    Json(json!({
        "status": "ok",
        "service": "minime-3d-backend",
        "gemini_configured": env::var("GEMINI_API_KEY").map(|v| !v.is_empty()).unwrap_or(false),
        "avatar_api_configured": env::var("AVATAR_API_KEY").map(|v| !v.is_empty()).unwrap_or(false)
    }))
}

async fn list_tasks(State(state): State<AppState>) -> impl IntoResponse {
    let store = state.store.read().await;
    Json(store.tasks.clone())
}

async fn create_task(
    State(state): State<AppState>,
    Json(req): Json<CreateTaskRequest>,
) -> impl IntoResponse {
    let task = Task {
        id: Uuid::new_v4().to_string(),
        title: req.title.trim().to_string(),
        done: false,
    };
    let mut store = state.store.write().await;
    store.tasks.insert(0, task.clone());
    (StatusCode::CREATED, Json(task))
}

async fn update_task(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Json(req): Json<UpdateTaskRequest>,
) -> impl IntoResponse {
    let mut store = state.store.write().await;
    if let Some(task) = store.tasks.iter_mut().find(|t| t.id == id) {
        task.done = req.done;
        return (StatusCode::OK, Json(json!(task.clone())));
    }
    (StatusCode::NOT_FOUND, Json(json!({ "error": "Task not found" })))
}

async fn delete_task(State(state): State<AppState>, Path(id): Path<String>) -> impl IntoResponse {
    let mut store = state.store.write().await;
    store.tasks.retain(|t| t.id != id);
    StatusCode::NO_CONTENT
}

async fn list_notes(State(state): State<AppState>) -> impl IntoResponse {
    let store = state.store.read().await;
    Json(store.notes.clone())
}

async fn create_note(
    State(state): State<AppState>,
    Json(req): Json<CreateNoteRequest>,
) -> impl IntoResponse {
    let note = Note {
        id: Uuid::new_v4().to_string(),
        title: req
            .title
            .unwrap_or_else(|| "Quick Note".to_string())
            .trim()
            .to_string(),
        content: req.content.trim().to_string(),
    };
    let mut store = state.store.write().await;
    store.notes.insert(0, note.clone());
    (StatusCode::CREATED, Json(note))
}

async fn delete_note(State(state): State<AppState>, Path(id): Path<String>) -> impl IntoResponse {
    let mut store = state.store.write().await;
    store.notes.retain(|n| n.id != id);
    StatusCode::NO_CONTENT
}

async fn chat(State(state): State<AppState>, Json(req): Json<ChatRequest>) -> impl IntoResponse {
    let msg = req.message.trim();
    let lower = msg.to_lowercase();

    // Local command handling for instant task/note creation
    if let Some(title) = lower
        .strip_prefix("add task:")
        .or_else(|| lower.strip_prefix("add task "))
    {
        let clean = title.trim().to_string();
        if !clean.is_empty() {
            let mut store = state.store.write().await;
            store.tasks.insert(
                0,
                Task {
                    id: Uuid::new_v4().to_string(),
                    title: clean.clone(),
                    done: false,
                },
            );
            let reply = match req.lang.as_str() {
                "ta" => format!("சரி! டாஸ்க் சேர்க்கப்பட்டது: \"{clean}\"."),
                "en" => format!("Done! Added task: \"{clean}\"."),
                _ => format!("Super! Task add panniyachu: \"{clean}\"."),
            };
            return Json(ChatResponse {
                reply,
                mode: "local_tool".to_string(),
                action: Some("task_added".to_string()),
            });
        }
    }

    // Optional live Gemini call if GEMINI_API_KEY is configured
    if let Ok(api_key) = env::var("GEMINI_API_KEY") {
        if !api_key.is_empty() {
            let lang_hint = match req.lang.as_str() {
                "ta" => "Reply warmly in Tamil.",
                "en" => "Reply warmly in English.",
                _ => "Reply warmly in Tanglish (Tamil written in English letters).",
            };
            let url = format!(
                "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}"
            );
            let body = json!({
                "contents": [{
                    "parts": [{
                        "text": format!("You are Mini-Me 3D, the user's cute personal 3D self-assistant. {lang_hint} User says: {msg}")
                    }]
                }]
            });

            if let Ok(resp) = state.http.post(&url).json(&body).send().await {
                if let Ok(val) = resp.json::<serde_json::Value>().await {
                    if let Some(text) = val["candidates"][0]["content"]["parts"][0]["text"].as_str()
                    {
                        return Json(ChatResponse {
                            reply: text.to_string(),
                            mode: "gemini".to_string(),
                            action: None,
                        });
                    }
                }
            }
        }
    }

    let reply = match req.lang.as_str() {
        "ta" => "புரிந்தது! Real AI பதிலுக்கு `GEMINI_API_KEY` சேர்க்கவும்.".to_string(),
        "en" => "Got it! Set `GEMINI_API_KEY` in backend/.env to enable live AI replies.".to_string(),
        _ => "Purinjidhu! Live AI reply-ku backend/.env-la `GEMINI_API_KEY` add pannunga.".to_string(),
    };
    Json(ChatResponse {
        reply,
        mode: "fallback".to_string(),
        action: None,
    })
}

async fn analyze_outfit(Json(_req): Json<OutfitAnalyzeRequest>) -> impl IntoResponse {
    // Ready to plug in Gemini Vision for real dress photo style/pattern detection
    Json(OutfitAnalyzeResponse {
        style: "hoodie".to_string(),
        primary_color: "#6366f1".to_string(),
        secondary_color: "#e0e7ff".to_string(),
        pattern: "plain".to_string(),
        mode: "mock_ready_for_gemini_vision".to_string(),
    })
}

async fn generate_avatar(Json(req): Json<AvatarGenerateRequest>) -> impl IntoResponse {
    let provider = env::var("AVATAR_API_PROVIDER").unwrap_or_else(|_| "metaperson".to_string());
    let has_key = env::var("AVATAR_API_KEY")
        .map(|v| !v.is_empty())
        .unwrap_or(false);
    let style = req.style.unwrap_or_else(|| "stylized_human".to_string());

    if !has_key {
        return Json(AvatarGenerateResponse {
            status: "needs_api_key".to_string(),
            provider,
            glb_url: None,
            message: format!(
                "Set AVATAR_API_KEY in backend/.env to generate real 3D human (.glb) avatars (style: {style}) directly inside the app."
            ),
        });
    }

    Json(AvatarGenerateResponse {
        status: "queued".to_string(),
        provider,
        glb_url: None,
        message: format!("Avatar generation queued ({style}). Wire provider REST call here."),
    })
}
