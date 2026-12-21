
import re
import json
import requests

from difflib import SequenceMatcher
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="PrashnaYantra API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

OLLAMA_URL = "http://127.0.0.1:11434/api/generate"
MODEL_NAME = "llama3.2:1b"


# ---------------- DUPLICATE DETECTION ----------------

def clean_text(text):
    text = text.lower()
    text = re.sub(r"[^a-z0-9\s]", "", text)
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def calculate_similarity(question1, question2):
    q1 = clean_text(question1)
    q2 = clean_text(question2)

    return round(
        SequenceMatcher(None, q1, q2).ratio() * 100, 2
    )


def detect_duplicates(questions, threshold=70):
    duplicates = []

    for i in range(len(questions)):
        for j in range(i + 1, len(questions)):
            score = calculate_similarity(
                questions[i]["question"],
                questions[j]["question"]
            )

            if score >= threshold:
                duplicates.append({
                    "question_1": questions[i]["question"],
                    "question_2": questions[j]["question"],
                    "similarity": score,
                    "status": "Duplicate"
                })

    return duplicates


# ---------------- API ENDPOINTS ----------------

@app.get("/")
def home():
    return {"message": "PrashnaYantra backend is working"}


@app.get("/health")
def health():
    return {"status": "healthy"}


# ---------------- REQUEST MODEL ----------------

class QuestionRequest(BaseModel):
    question: str = Field(min_length=3)
    domain: str
    difficulty: str
    question_type: str
    count: int = Field(ge=1, le=20)


# ---------------- JSON FORMAT ----------------

def create_schema(question_type, count):

    if question_type == "MCQ":
        options_schema = {
            "type": "array",
            "items": {"type": "string"},
            "minItems": 4,
            "maxItems": 4
        }
        answer_schema = {"type": "string"}

    elif question_type == "True-False":
        options_schema = {
            "type": "array",
            "items": {"type": "string"},
            "maxItems": 0
        }
        answer_schema = {
            "type": "string",
            "enum": ["True", "False"]
        }

    else:
        options_schema = {
            "type": "array",
            "items": {"type": "string"},
            "maxItems": 0
        }
        answer_schema = {"type": "string"}

    return {
        "type": "object",
        "properties": {
            "questions": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "question": {"type": "string"},
                        "options": options_schema,
                        "correct_answer": answer_schema,
                        "explanation": {"type": "string"}
                    },
                    "required": [
                        "question",
                        "options",
                        "correct_answer",
                        "explanation"
                    ],
                    "additionalProperties": False
                },
                "minItems": count,
                "maxItems": count
            }
        },
        "required": ["questions"],
        "additionalProperties": False
    }


# ---------------- VALIDATE QUESTIONS ----------------

def validate_questions(generated, data):

    if not isinstance(generated, list):
        return []

    questions = []

    for item in generated:

        if not isinstance(item, dict):
            continue

        question_text = item.get("question", "")
        options = item.get("options", [])
        answer = item.get("correct_answer", "")
        explanation = item.get("explanation", "")

        if not isinstance(question_text, str):
            continue

        if not question_text.strip():
            continue

        if not isinstance(options, list):
            continue

        if not isinstance(answer, str) or not answer.strip():
            continue

        if not isinstance(explanation, str) or not explanation.strip():
            continue

        if data.question_type == "MCQ":

            if len(options) != 4:
                continue

            if not all(
                isinstance(opt, str) and opt.strip()
                for opt in options
            ):
                continue

            if len(set(opt.strip().lower() for opt in options)) != 4:
                continue

        elif data.question_type == "True-False":

            if answer.strip().lower() not in ["true", "false"]:
                continue

            answer = answer.strip().capitalize()
            options = []

        elif data.question_type == "Short Answer":

            options = []

        questions.append({
            "id": len(questions) + 1,
            "question": question_text.strip(),
            "options": options,
            "correct_answer": answer.strip(),
            "explanation": explanation.strip(),
            "difficulty": data.difficulty,
            "type": data.question_type,
            "reliability": None,
            "status": "Not verified"
        })

    return questions


# ---------------- AI QUESTION GENERATION ----------------

@app.post("/generate")
def generate_questions(data: QuestionRequest):

    allowed_types = ["MCQ", "True-False", "Short Answer"]

    if data.question_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Invalid question type"
        )

    schema = create_schema(data.question_type, data.count)

    prompt = f"""
You are an expert educational question generator.

Generate EXACTLY {data.count} different questions.

Seed question: {data.question}
Domain: {data.domain}
Difficulty: {data.difficulty}
Question type: {data.question_type}

IMPORTANT RULES:

1. Generate questions related to the seed question.
2. Make every question genuinely different.
3. Do not repeat the seed question.
4. Maintain the requested difficulty.
5. Do not add introductory or concluding text.

QUESTION TYPE: {data.question_type}

If MCQ:
- Every question must have exactly four options.
- Options must be different.
- Give one correct answer.
- Include a clear explanation.

If True-False:
- Every question must be a statement.
- Answer must be True or False.
- Options must be an empty array.
- Include an explanation.

If Short Answer:
- Every question must require a short written answer.
- Include a correct sample answer.
- Options must be an empty array.
- Include an explanation.

Return exactly {data.count} questions in the required JSON structure.
Do not use Markdown.
"""

    last_valid_count = 0

    # Retry up to three times if the AI response is invalid
    for attempt in range(3):

        try:
            response = requests.post(
                OLLAMA_URL,
                json={
                    "model": MODEL_NAME,
                    "prompt": prompt,
                    "stream": False,
                    "format": schema,
                    "options": {
                        "temperature": 0.2,
                        "num_predict": 3000
                    }
                },
                timeout=240
            )

            response.raise_for_status()

            result = response.json()
            ai_output = json.loads(result["response"])

            generated = ai_output.get("questions", [])

            questions = validate_questions(generated, data)

            last_valid_count = len(questions)

            if len(questions) == data.count:

                duplicates = detect_duplicates(questions)

                return {
                    "questions": questions,
                    "duplicates": duplicates,
                    "message": "AI questions generated successfully"
                }

            print(
                "Attempt", attempt + 1,
                "- Valid questions:", len(questions),
                "- Requested:", data.count
            )

        except requests.exceptions.ConnectionError:
            raise HTTPException(
                status_code=503,
                detail="Ollama is not running. Please start Ollama."
            )

        except requests.exceptions.Timeout:
            raise HTTPException(
                status_code=504,
                detail="AI generation timed out. Please try again."
            )

        except requests.exceptions.RequestException as e:
            raise HTTPException(
                status_code=502,
                detail="Ollama request failed: " + str(e)
            )

        except (ValueError, KeyError, TypeError) as e:
            print("AI response parsing error:", str(e))

    raise HTTPException(
        status_code=502,
        detail=(
            "AI could not generate the required number of valid questions "
            "after 3 attempts. Valid questions: "
            + str(last_valid_count)
            + ". Please try again."
        )
    )
