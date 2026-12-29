use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Task {
    pub id: String,
    pub title: String,
    pub done: bool,
}

#[derive(Debug, Clone, Deserialize)]
pub struct CreateTaskRequest {
    pub title: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct UpdateTaskRequest {
    pub done: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Note {
    pub id: String,
    pub title: String,
    pub content: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct CreateNoteRequest {
    pub title: Option<String>,
    pub content: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct ChatRequest {
    pub message: String,
    #[serde(default = "default_lang")]
    pub lang: String,
}

fn default_lang() -> String {
    "tanglish".to_string()
}

#[derive(Debug, Clone, Serialize)]
pub struct ChatResponse {
    pub reply: String,
    pub mode: String,
    pub action: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct OutfitAnalyzeRequest {
    #[allow(dead_code)]
    pub image_base64: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct OutfitAnalyzeResponse {
    pub style: String,
    pub primary_color: String,
    pub secondary_color: String,
    pub pattern: String,
    pub mode: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct AvatarGenerateRequest {
    #[allow(dead_code)]
    pub image_base64: Option<String>,
    pub style: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct AvatarGenerateResponse {
    pub status: String,
    pub provider: String,
    pub glb_url: Option<String>,
    pub message: String,
}
