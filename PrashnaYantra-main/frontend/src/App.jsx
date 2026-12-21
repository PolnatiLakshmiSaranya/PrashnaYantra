
import { useState } from "react";
import "./App.css";

function App() {
  const [question, setQuestion] = useState("");
  const [domain, setDomain] = useState("Computer Science");
  const [difficulty, setDifficulty] = useState("Medium");
  const [questionType, setQuestionType] = useState("MCQ");
  const [count, setCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [duplicates, setDuplicates] = useState([]);

  // Generate questions using FastAPI and Ollama
  const generateQuestions = async () => {
    if (!question.trim()) {
      alert("Please enter a question.");
      return;
    }

    setLoading(true);
    setQuestions([]);
    setDuplicates([]);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/generate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            question: question,
            domain: domain,
            difficulty: difficulty,
            question_type: questionType,
            count: count
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Question generation failed.");
      }

      setQuestions(data.questions || []);
      setDuplicates(data.duplicates || []);

    } catch (error) {
      alert(error.message || "Backend error. Please check FastAPI.");
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  // Download JSON
  const downloadJSON = () => {
    const exportData = {
      questions: questions,
      duplicates: duplicates
    };

    const blob = new Blob(
      [JSON.stringify(exportData, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "prashnayantra_questions.json";
    link.click();

    URL.revokeObjectURL(url);
  };

  // Download CSV
  const downloadCSV = () => {
    if (!questions.length) return;

    const escapeCSV = (value) => {
      const text = String(value ?? "");
      return `"${text.replaceAll('"', '""')}"`;
    };

    const header = [
      "ID",
      "Question",
      "Options",
      "Correct Answer",
      "Explanation",
      "Difficulty",
      "Type",
      "Reliability",
      "Status"
    ];

    const rows = questions.map((q) => [
      q.id,
      q.question,
      (q.options || []).join(" | "),
      q.correct_answer,
      q.explanation,
      q.difficulty,
      q.type,
      q.reliability,
      q.status
    ]);

    const csv = [
      header.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(","))
    ].join("\n");

    const blob = new Blob(
      [csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "prashnayantra_questions.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="app">

      {/* HEADER */}
      <header className="header">
        <div>
          <h1>PrashnaYantra</h1>
          <p>AI-Powered Question Generation & Reliability Checking</p>
        </div>

        <div className="status">
          <span className="status-dot"></span>
          System Ready
        </div>
      </header>

      <main className="container">

        {/* HERO */}
        <section className="hero">
          <div>
            <span className="tag">SMART QUESTION GENERATION</span>

            <h2>
              Generate smarter questions.
              <br />
              <span>Check their reliability.</span>
            </h2>

            <p>
              Generate equivalent question variations,
              detect duplicates and evaluate question reliability.
            </p>
          </div>

          <div className="hero-icon">✦</div>
        </section>

        {/* GENERATOR */}
        <section className="card">

          <div className="section-title">
            <div className="number">01</div>

            <div>
              <h3>Seed Question</h3>
              <p>Enter the original question you want to vary.</p>
            </div>
          </div>

          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Example: What is the time complexity of binary search?"
          />

          <div className="settings">

            <div className="field">
              <label>Domain</label>
              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
              >
                <option>Computer Science</option>
                <option>Mathematics</option>
                <option>Physics</option>
                <option>Chemistry</option>
                <option>Biology</option>
                <option>General Knowledge</option>
              </select>
            </div>

            <div className="field">
              <label>Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
            </div>

            <div className="field">
              <label>Question Type</label>
              <select
                value={questionType}
                onChange={(e) => setQuestionType(e.target.value)}
              >
                <option value="MCQ">MCQ</option>
                <option value="True-False">True / False</option>
                <option value="Short Answer">Short Answer</option>
              </select>
            </div>

            <div className="field">
              <label>Variations</label>
              <select
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
              >
                <option value={3}>3 Questions</option>
                <option value={5}>5 Questions</option>
                <option value={10}>10 Questions</option>
                <option value={20}>20 Questions</option>
              </select>
            </div>

          </div>

          <button
            className="generate-button"
            onClick={generateQuestions}
            disabled={loading}
          >
            {loading ? "Generating..." : "✦ Generate Questions"}
          </button>

        </section>

        {/* PROCESSING */}
        {loading && (
          <section className="processing card">
            <div className="loader"></div>

            <h3>Processing Questions</h3>

            <p>
              AI is generating questions and checking for duplicates...
            </p>

            <div className="steps">
              <div className="step active">
                <span>✓</span>
                Question generation
              </div>

              <div className="step active">
                <span>✓</span>
                Duplicate detection
              </div>
            </div>
          </section>
        )}

        {/* RESULTS */}
        {questions.length > 0 && !loading && (
          <section className="results">

            <div className="results-header">
              <div>
                <span className="tag">02 · GENERATED OUTPUT</span>
                <h2>Generated Questions</h2>

                <p>{questions.length} questions generated.</p>
              </div>

              <div className="export-buttons">
                <button onClick={downloadCSV}>
                  ↓ CSV
                </button>

                <button onClick={downloadJSON}>
                  ↓ JSON
                </button>
              </div>
            </div>

            {/* QUESTION LIST */}
            <div className="question-list">

              {questions.map((q) => (
                <div className="question-card" key={q.id}>

                  <div className="question-top">
                    <span className="question-number">
                      Q{q.id}
                    </span>

                    <span className="verified">
                      {q.status || "Not verified"}
                    </span>
                  </div>

                  <h3>{q.question}</h3>

                  {/* MCQ OPTIONS */}
                  {q.type === "MCQ" && (
                    <div style={{ marginTop: "18px" }}>
                      <h4>Options</h4>

                      <div style={{
                        display: "grid",
                        gap: "10px",
                        marginTop: "12px"
                      }}>
                        {(q.options || []).map((option, index) => (
                          <div
                            key={index}
                            style={{
                              padding: "12px",
                              border: "1px solid #dce3ed",
                              borderRadius: "8px",
                              background: "#f8fafc"
                            }}
                          >
                            <b>{String.fromCharCode(65 + index)}.</b>
                            {" "}{option}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* TRUE FALSE */}
                  {q.type === "True-False" && (
                    <div style={{ marginTop: "15px" }}>
                      <span className="tag">TRUE / FALSE QUESTION</span>
                    </div>
                  )}

                  {/* SHORT ANSWER */}
                  {q.type === "Short Answer" && (
                    <div style={{ marginTop: "15px" }}>
                      <span className="tag">SHORT ANSWER QUESTION</span>
                    </div>
                  )}

                  {/* CORRECT ANSWER */}
                  <div style={{
                    marginTop: "18px",
                    padding: "14px",
                    background: "#eef8f1",
                    borderRadius: "8px"
                  }}>
                    <b>Correct Answer:</b>
                    <p style={{ marginTop: "6px" }}>
                      {q.correct_answer || "Not provided"}
                    </p>
                  </div>

                  {/* EXPLANATION */}
                  <div style={{ marginTop: "14px" }}>
                    <b>Explanation:</b>
                    <p style={{ marginTop: "6px" }}>
                      {q.explanation || "No explanation provided."}
                    </p>
                  </div>

                  {/* QUESTION DETAILS */}
                  <div className="question-meta" style={{ marginTop: "18px" }}>
                    <span>
                      Difficulty: <b>{q.difficulty}</b>
                    </span>

                    <span>
                      Type: <b>{q.type}</b>
                    </span>

                    <span className="reliability">
                      Reliability:{" "}
                      <b>
                        {q.reliability == null
                          ? "Not calculated"
                          : `${q.reliability}/100`}
                      </b>
                    </span>
                  </div>

                </div>
              ))}

            </div>

            {/* DUPLICATE DETECTION */}
            <section className="card" style={{ marginTop: "25px" }}>

              <div className="section-title">
                <div className="number">03</div>

                <div>
                  <h3>Duplicate Detection Report</h3>
                  <p>
                    Text similarity analysis between generated questions.
                  </p>
                </div>
              </div>

              {duplicates.length === 0 ? (
                <p>No similar question pairs detected.</p>
              ) : (
                <>
                  <h3>
                    {duplicates.length} similar pairs detected
                  </h3>

                  {duplicates.map((item, index) => (
                    <div
                      key={index}
                      className="question-card"
                      style={{ marginTop: "15px" }}
                    >
                      <div className="question-top">
                        <span className="question-number">
                          Pair {index + 1}
                        </span>

                        <span className="verified">
                          {item.status}
                        </span>
                      </div>

                      <p>
                        <b>Question 1:</b> {item.question_1}
                      </p>

                      <p>
                        <b>Question 2:</b> {item.question_2}
                      </p>

                      <p className="reliability">
                        Similarity: <b>{item.similarity}%</b>
                      </p>
                    </div>
                  ))}
                </>
              )}

            </section>

          </section>
        )}

      </main>

      {/* FOOTER */}
      <footer>
        <span>PrashnaYantra</span>
        <span>AI Question Generation & Reliability Checking</span>
      </footer>

    </div>
  );
}

export default App;
