import { useMemo, useState } from "react";

const STORAGE_KEY = "aurafit_api_key";

const muscleState = [
  { name: "Peito", recovery: 42, overload: 81, color: "#ff6b6b" },
  { name: "Costas", recovery: 78, overload: 49, color: "#40c9ff" },
  { name: "Ombros", recovery: 58, overload: 67, color: "#ffd166" },
  { name: "Quadriceps", recovery: 91, overload: 21, color: "#5cff9d" },
  { name: "Posteriores", recovery: 69, overload: 52, color: "#5eead4" },
  { name: "Core", recovery: 84, overload: 31, color: "#67e8f9" },
];

const health = {
  sleepHours: 7.3,
  energy: 8,
  restingHeartRate: 54,
  steps: 8432,
};

const quickPrompts = [
  "Monte um treino para hipertrofia 3x na semana",
  "Adapte meu treino porque dormi pouco",
  "Explique como melhorar meu agachamento",
  "Crie um treino rapido em casa",
];

function generateWorkout({ energy, sleepHours, muscles }) {
  const fatigue = muscles.reduce((sum, muscle) => sum + (100 - muscle.recovery), 0) / muscles.length;
  const sleepScore = Math.min(1, sleepHours / 8);
  const energyScore = energy / 10;
  const fatigueScore = 1 - fatigue / 100;
  const readiness = Math.round((energyScore * 0.4 + sleepScore * 0.3 + fatigueScore * 0.3) * 100);
  const freshMuscles = [...muscles].sort((a, b) => b.recovery - a.recovery).slice(0, 2);
  const isHigh = readiness >= 75;
  const isLow = readiness < 58;

  return {
    readiness,
    title: isLow ? "Recuperacao ativa inteligente" : `${freshMuscles[0].name} + ${freshMuscles[1].name} tecnico`,
    message: isLow
      ? "Hoje o corpo pede controle. Volume menor, tecnica limpa e descanso sem culpa."
      : "Voce esta pronto para progredir sem atropelar a recuperacao.",
    exercises: [
      {
        name: freshMuscles[0].name === "Quadriceps" ? "Agachamento goblet" : "Remada baixa",
        sets: isHigh ? 4 : 3,
        reps: isLow ? "12-15" : "8-10",
        load: isHigh ? "carga progressiva" : "carga moderada",
      },
      {
        name: freshMuscles[1].name === "Costas" ? "Puxada alta" : "Levantamento romeno",
        sets: 3,
        reps: "10-12",
        load: "tecnica perfeita",
      },
      {
        name: "Core anti-rotacao",
        sets: 3,
        reps: "30s",
        load: "controle total",
      },
    ],
  };
}

function parseWorkoutCommand(text) {
  const normalized = text.trim().toLowerCase();
  const weight = normalized.match(/(\d+(?:[,.]\d+)?)\s*(kg|quilo|quilos)/);
  const reps = normalized.match(/(\d+)\s*(rep|reps|repeticoes|repetições)/);
  const exercise = normalized
    .replace(/(\d+(?:[,.]\d+)?)\s*(kg|quilo|quilos)/g, "")
    .replace(/(\d+)\s*(rep|reps|repeticoes|repetições)/g, "")
    .replace(/[,;]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return {
    exercise: titleCase(exercise || "Exercicio"),
    weightKg: weight ? Number(weight[1].replace(",", ".")) : null,
    reps: reps ? Number(reps[1]) : null,
    createdAt: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
  };
}

function titleCase(value) {
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function App() {
  const [tab, setTab] = useState("home");
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(STORAGE_KEY) || "");
  const [apiInput, setApiInput] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState([
    { role: "assistant", text: "Sou o coach do AuraFit. Posso adaptar seu treino, revisar tecnica ou explicar progresso." },
  ]);
  const [loading, setLoading] = useState(false);
  const [logInput, setLogInput] = useState("Cadeira extensora, 30 quilos, 12 reps");
  const [logs, setLogs] = useState([]);

  const workout = useMemo(
    () => generateWorkout({ energy: health.energy, sleepHours: health.sleepHours, muscles: muscleState }),
    []
  );

  const saveApiKey = () => {
    if (!apiInput.trim()) return;
    localStorage.setItem(STORAGE_KEY, apiInput.trim());
    setApiKey(apiInput.trim());
    setApiInput("");
  };

  const addLog = () => {
    if (!logInput.trim()) return;
    setLogs((current) => [parseWorkoutCommand(logInput), ...current]);
    setLogInput("");
  };

  const sendMessage = async (text = chatInput) => {
    if (!text.trim() || loading) return;
    const userMessage = { role: "user", text };
    setMessages((current) => [...current, userMessage]);
    setChatInput("");

    if (!apiKey) {
      setMessages((current) => [
        ...current,
        { role: "assistant", text: "Para usar IA real, salve sua chave Anthropic na aba Coach. Enquanto isso, o dashboard e o gerador local funcionam normalmente." },
      ]);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 700,
          system:
            "Voce e o AuraFit, um coach fitness direto, seguro e motivador. Responda em portugues do Brasil. Nao prometa diagnostico medico. De treinos claros e adaptativos.",
          messages: [...messages, userMessage].map((message) => ({
            role: message.role === "assistant" ? "assistant" : "user",
            content: message.text,
          })),
        }),
      });

      if (!response.ok) throw new Error(`Erro ${response.status}`);
      const data = await response.json();
      setMessages((current) => [
        ...current,
        { role: "assistant", text: data.content?.[0]?.text || "Nao consegui responder agora." },
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        { role: "assistant", text: "Nao consegui conectar na API. Verifique a chave ou tente novamente." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="app">
      <style>{styles}</style>
      <section className="topbar">
        <div>
          <p className="eyebrow">AI Fitness OS</p>
          <h1>AuraFit</h1>
        </div>
        <div className="score">{workout.readiness}</div>
      </section>

      {tab === "home" && (
        <section className="content">
          <div className="hero card">
            <p className="eyebrow">Insight de hoje</p>
            <h2>{workout.message}</h2>
            <p>Peito e ombros ainda estao carregados. O app priorizou grupos mais recuperados e reduziu risco de excesso.</p>
          </div>

          <div className="card">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Recovery corporal</p>
                <h2>Mapa muscular</h2>
              </div>
              <span className="pill">72% pronto</span>
            </div>
            <div className="muscles">
              {muscleState.map((muscle) => (
                <div className="muscle" key={muscle.name}>
                  <span className="dot" style={{ background: muscle.color }} />
                  <span>{muscle.name}</span>
                  <div className="track">
                    <div className="fill" style={{ width: `${muscle.recovery}%`, background: muscle.color }} />
                  </div>
                  <strong>{muscle.recovery}%</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <p className="eyebrow">Treino recomendado agora</p>
            <h2>{workout.title}</h2>
            <div className="exerciseList">
              {workout.exercises.map((exercise) => (
                <div className="exercise" key={exercise.name}>
                  <strong>{exercise.name}</strong>
                  <span>
                    {exercise.sets} series | {exercise.reps} | {exercise.load}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="metricGrid">
            <Metric title="Sono" value={`${health.sleepHours}h`} />
            <Metric title="Energia" value={`${health.energy}/10`} />
            <Metric title="RHR" value={`${health.restingHeartRate} bpm`} />
            <Metric title="Passos" value={health.steps.toLocaleString("pt-BR")} />
          </div>
        </section>
      )}

      {tab === "log" && (
        <section className="content">
          <div className="card">
            <p className="eyebrow">Registro sem atrito</p>
            <h2>Digite como voce falaria</h2>
            <div className="inputRow">
              <input value={logInput} onChange={(event) => setLogInput(event.target.value)} placeholder="Supino, 30 quilos, 12 reps" />
              <button onClick={addLog}>Salvar</button>
            </div>
            <p className="hint">Exemplo: Cadeira extensora, 30 quilos, 12 reps</p>
          </div>

          <div className="card">
            <p className="eyebrow">Logs recentes</p>
            {logs.length === 0 ? (
              <p className="empty">Nenhum registro ainda.</p>
            ) : (
              logs.map((log, index) => (
                <div className="log" key={`${log.exercise}-${index}`}>
                  <strong>{log.exercise}</strong>
                  <span>{log.weightKg ?? "-"} kg | {log.reps ?? "-"} reps | {log.createdAt}</span>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {tab === "coach" && (
        <section className="content">
          <div className="card">
            <p className="eyebrow">Coach IA opcional</p>
            <h2>{apiKey ? "Chave salva neste aparelho" : "Cole sua chave Anthropic"}</h2>
            {!apiKey ? (
              <div className="inputRow">
                <input type="password" value={apiInput} onChange={(event) => setApiInput(event.target.value)} placeholder="sk-ant-..." />
                <button onClick={saveApiKey}>Salvar</button>
              </div>
            ) : (
              <button className="ghost" onClick={() => { localStorage.removeItem(STORAGE_KEY); setApiKey(""); }}>
                Remover chave
              </button>
            )}
            <p className="hint">Para uso pessoal, funciona. Para publicar para outras pessoas, o ideal e proteger a chave em um servidor.</p>
          </div>

          <div className="chat card">
            {messages.map((message, index) => (
              <div className={`bubble ${message.role}`} key={index}>{message.text}</div>
            ))}
            {loading && <div className="bubble assistant">Pensando...</div>}
          </div>

          <div className="quick">
            {quickPrompts.map((prompt) => (
              <button key={prompt} onClick={() => sendMessage(prompt)}>{prompt}</button>
            ))}
          </div>

          <div className="inputRow docked">
            <input value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder="Pergunte ao coach..." />
            <button onClick={() => sendMessage()}>Enviar</button>
          </div>
        </section>
      )}

      <nav className="nav">
        <button className={tab === "home" ? "active" : ""} onClick={() => setTab("home")}>Home</button>
        <button className={tab === "log" ? "active" : ""} onClick={() => setTab("log")}>Registro</button>
        <button className={tab === "coach" ? "active" : ""} onClick={() => setTab("coach")}>Coach</button>
      </nav>
    </main>
  );
}

function Metric({ title, value }) {
  return (
    <div className="metric">
      <span>{title}</span>
      <strong>{value}</strong>
    </div>
  );
}

const styles = `
  *, *::before, *::after { box-sizing: border-box; }
  html, body, #root { min-height: 100%; }
  body { margin: 0; background: #071014; color: #fff; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  button, input { font: inherit; }
  .app { min-height: 100vh; min-height: -webkit-fill-available; background: radial-gradient(circle at top right, rgba(64,201,255,.16), transparent 34%), #071014; padding: max(18px, env(safe-area-inset-top)) 16px calc(86px + env(safe-area-inset-bottom)); }
  .topbar { display: flex; align-items: center; justify-content: space-between; padding: 8px 2px 18px; }
  h1, h2, p { margin: 0; }
  h1 { font-size: 38px; letter-spacing: -1px; }
  h2 { font-size: 22px; line-height: 1.12; margin-top: 4px; }
  .eyebrow { color: #67e8f9; font-size: 12px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
  .score { width: 54px; height: 54px; display: grid; place-items: center; border-radius: 18px; color: #071014; background: #5cff9d; font-size: 24px; font-weight: 900; box-shadow: 0 14px 38px rgba(92,255,157,.2); }
  .content { display: grid; gap: 14px; }
  .card { background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.14); border-radius: 22px; padding: 18px; box-shadow: 0 18px 50px rgba(0,0,0,.22); }
  .hero p:last-child { color: rgba(255,255,255,.68); line-height: 1.55; margin-top: 10px; }
  .sectionHeader { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
  .pill { background: rgba(92,255,157,.14); border: 1px solid rgba(92,255,157,.32); color: #5cff9d; border-radius: 999px; padding: 8px 12px; font-size: 13px; font-weight: 800; white-space: nowrap; }
  .muscles { display: grid; gap: 12px; }
  .muscle { display: grid; grid-template-columns: 10px 88px 1fr 40px; gap: 10px; align-items: center; font-size: 13px; }
  .dot { width: 10px; height: 10px; border-radius: 50%; }
  .track { height: 8px; background: rgba(255,255,255,.11); border-radius: 999px; overflow: hidden; }
  .fill { height: 100%; border-radius: inherit; }
  .exerciseList { display: grid; gap: 10px; margin-top: 14px; }
  .exercise, .log { display: grid; gap: 4px; background: rgba(255,255,255,.06); border-radius: 16px; padding: 14px; }
  .exercise span, .log span, .hint, .empty { color: rgba(255,255,255,.62); font-size: 13px; line-height: 1.45; }
  .metricGrid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .metric { background: rgba(103,232,249,.10); border: 1px solid rgba(103,232,249,.22); border-radius: 18px; padding: 15px; display: grid; gap: 6px; }
  .metric span { color: rgba(255,255,255,.62); font-size: 13px; }
  .metric strong { font-size: 22px; }
  .inputRow { display: flex; gap: 10px; margin-top: 14px; }
  input { min-width: 0; flex: 1; color: #fff; background: rgba(0,0,0,.28); border: 1px solid rgba(255,255,255,.14); border-radius: 16px; padding: 14px; outline: none; }
  button { border: 0; border-radius: 16px; padding: 0 16px; color: #071014; background: #67e8f9; font-weight: 900; cursor: pointer; }
  .ghost { width: 100%; margin-top: 14px; color: #fff; background: rgba(255,255,255,.08); padding: 14px; }
  .chat { max-height: 42vh; overflow: auto; display: grid; gap: 10px; }
  .bubble { max-width: 86%; padding: 12px 14px; border-radius: 18px; font-size: 14px; line-height: 1.45; }
  .bubble.assistant { justify-self: start; background: rgba(255,255,255,.09); }
  .bubble.user { justify-self: end; color: #071014; background: #5cff9d; font-weight: 700; }
  .quick { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .quick button { color: rgba(255,255,255,.82); background: rgba(255,255,255,.08); text-align: left; min-height: 54px; padding: 12px; font-size: 12px; }
  .nav { position: fixed; left: 14px; right: 14px; bottom: max(12px, env(safe-area-inset-bottom)); display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 8px; border-radius: 24px; background: rgba(5,12,15,.92); border: 1px solid rgba(255,255,255,.12); backdrop-filter: blur(18px); }
  .nav button { min-height: 48px; color: rgba(255,255,255,.58); background: transparent; }
  .nav button.active { color: #071014; background: #67e8f9; }
  @media (min-width: 760px) { .app { max-width: 760px; margin: 0 auto; } }
`;
