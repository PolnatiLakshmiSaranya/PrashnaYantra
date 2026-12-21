# PrashnaYantra
AI-based question generation and reliability checking system.

AI-powered question generation tool. Enter one seed question and PrashnaYantra generates multiple new questions around it using a locally hosted LLM, validates them, and flags duplicates.

## Features

- Generate question variations from a single seed question
- Supports **MCQ**, **True/False** and **Short Answer** questions
- Choose domain, difficulty (Easy / Medium / Hard) and number of questions (3, 5, 10 or 20)
- Structured JSON output enforced with a schema
- Automatic validation of every generated question, with up to 3 retries if the AI output is invalid
- Duplicate detection using text similarity (70% threshold)
- Each question includes the correct answer and an explanation
- Export results as **CSV** or **JSON**
- Runs fully locally, no external API key needed

## Tech Stack

| Layer    | Technology                       |
|----------|----------------------------------|
| Frontend | React, Vite                      |
| Backend  | Python, FastAPI, Pydantic        |
| AI Model | Llama 3.2 (1B) served by Ollama  |

## Project Structure

```
PrashnaYantra/
├── backend/
│   └── main.py          # FastAPI server, AI generation, validation, duplicate detection
└── frontend/
    └── src/
        ├── App.jsx      # Main UI
        └── App.css      # Styling
```

## How It Works

1. The user enters a seed question and selects domain, difficulty, question type and count.
2. The React frontend sends the request to the FastAPI `/generate` endpoint.
3. The backend builds a prompt and asks the Llama 3.2 model (through Ollama) to return questions in a fixed JSON schema.
4. Each question is validated (valid options, answer and explanation). If the output is invalid, the request is retried up to 3 times.
5. Duplicate questions are detected using text similarity.
6. The questions are shown in the UI and can be downloaded as CSV or JSON.

## Getting Started

### Prerequisites

- [Python 3.9+](https://www.python.org/)
- [Node.js 18+](https://nodejs.org/)
- [Ollama](https://ollama.com/)

### 1. Set up the AI model

```bash
ollama pull llama3.2:1b
```

Make sure Ollama is running (it listens on `http://127.0.0.1:11434`).

### 2. Run the backend

```bash
cd backend
pip install fastapi uvicorn requests pydantic
uvicorn main:app --reload
```

The API runs at `http://127.0.0.1:8000`.

### 3. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## API

### `POST /generate`

Request body:

```json
{
  "question": "What is the time complexity of binary search?",
  "domain": "Computer Science",
  "difficulty": "Medium",
  "question_type": "MCQ",
  "count": 5
}
```

Response: a list of generated `questions` and a list of detected `duplicates`.

### Other endpoints

- `GET /` : check that the backend is running
- `GET /health` : health check

## Future Work

- Question reliability scoring and verification
- Support for larger or additional AI models
- Saving generated question sets

## Author

**Polnati Lakshmi Saranya**
[GitHub](https://github.com/PolnatiLakshmiSaranya)
