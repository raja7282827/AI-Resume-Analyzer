import { useState } from "react";
import axios from "axios";
import "./App.css";

function App() {
  const [resume, setResume] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const analyzeResume = async () => {
    if (!resume) {
      alert("Please upload resume PDF");
      return;
    }

    const formData = new FormData();
    formData.append("resume", resume);

    try {
      setLoading(true);
      setResult(null);

      const res = await axios.post("http://127.0.0.1:5000/analyze", formData);

      if (res.data.error) {
        alert(res.data.error);
        return;
      }

      setResult(res.data);
    } catch (error) {
      alert("Backend connection error");
    } finally {
      setLoading(false);
    }
  };

  const List = ({ items, icon }) => {
    return items?.map((item, index) => (
      <p key={index}>
        {icon} {item}
      </p>
    ));
  };

  return (
    <div className="app">
      <div className="container">
        <h1>AI Resume Analyzer</h1>
        <p className="subtitle">
          Upload your resume and get realistic ATS + recruiter feedback
        </p>

        <div className="upload-card">
          <input
            type="file"
            accept=".pdf"
            onChange={(e) => setResume(e.target.files[0])}
          />

          {resume && <p className="file-name">📄 {resume.name}</p>}

          <button onClick={analyzeResume} disabled={loading}>
            {loading ? "Analyzing..." : "Analyze Resume"}
          </button>
        </div>

        {result && (
          <div className="result">
            <div className="score-box">
              <h2>{result.finalScore || result.score}/100</h2>
              <p>Final Resume Score</p>
            </div>

            <div className="score-grid">
              <div>
                <h3>{result.atsScore}/100</h3>
                <p>AI ATS Score</p>
              </div>

              <div>
                <h3>{result.recruiterScore}/100</h3>
                <p>Recruiter Score</p>
              </div>

              <div>
                <h3>{result.ruleBasedATSScore}/100</h3>
                <p>Rule Based ATS</p>
              </div>
            </div>

            <div className="section">
              <h3>Summary</h3>
              <p>{result.summary}</p>
            </div>

            <div className="two-column">
              <div className="section">
                <h3>Strong Points</h3>
                <List items={result.strongPoints || result.strengths} icon="✅" />
              </div>

              <div className="section">
                <h3>Weak Points</h3>
                <List items={result.weakPoints || result.weaknesses} icon="⚠️" />
              </div>
            </div>

            <div className="two-column">
              <div className="section">
                <h3>Missing Skills</h3>
                <List items={result.missingSkills} icon="📌" />
              </div>

              <div className="section">
                <h3>Improvements</h3>
                <List items={result.improvements || result.suggestions} icon="💡" />
              </div>
            </div>

            <div className="section">
              <h3>Best Job Roles</h3>
              <List items={result.bestJobRoles || result.jobRoles} icon="🎯" />
            </div>

            {result.shortlistChance && (
              <div className="section">
                <h3>Shortlist Chance</h3>

                <div className="chance">
                  <p>Startup</p>
                  <span>{result.shortlistChance.startup}</span>
                </div>

                <div className="chance">
                  <p>Service Based</p>
                  <span>{result.shortlistChance.serviceBased}</span>
                </div>

                <div className="chance">
                  <p>Product Based</p>
                  <span>{result.shortlistChance.productBased}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;