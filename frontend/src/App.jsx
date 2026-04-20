import React, { useState, useEffect, useRef } from 'react';

const API_BASE = 'http://localhost:4000/api';

const fetchJson = async (url, config) => {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...config
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
};

const App = () => {
  const [currentView, setCurrentView] = useState('home');
  const [teamName, setTeamName] = useState('Valkirias HC');
  const [matchHistory, setMatchHistory] = useState([]);
  const [athletes, setAthletes] = useState([]);
  const [athleteSearchQuery, setAthleteSearchQuery] = useState('');
  const [showAddAthleteModal, setShowAddAthleteModal] = useState(false);
  const [newAthleteForm, setNewAthleteForm] = useState({
    jerseyNumber: '', rut: '', name: '', apellido: '', apodo: '', correo: '', celular: '', birthDate: '', phone: '', emergencyName: '', emergencyPhone: '', clinic: '', medications: '', conditions: '', performance: 'Evaluando...', attendance: '100%', activationDate: '', deactivationDate: ''
  });
  const [pulse, setPulse] = useState(115);
  const [syncLevel, setSyncLevel] = useState(96.8);
  const [energy, setEnergy] = useState(89.2);
  const [aiResponse, setAiResponse] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [activeMatch, setActiveMatch] = useState(null);
  const [opponentInput, setOpponentInput] = useState('');
  const [actionModal, setActionModal] = useState({ show: false, type: '' });
  const [playerNameInput, setPlayerNameInput] = useState('');
  const [matchElapsedSeconds, setMatchElapsedSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [drawTool, setDrawTool] = useState('pen');
  const [penColor, setPenColor] = useState('red');
  const [lineWidth, setLineWidth] = useState(2);
  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef({ x: 0, y: 0 });
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [selectedAttendance, setSelectedAttendance] = useState({});


  useEffect(() => {
    const loadData = async () => {
      try {
        const [teamData, matches, athletesData, dashboard] = await Promise.all([
          fetchJson(`${API_BASE}/team`),
          fetchJson(`${API_BASE}/matches`),
          fetchJson(`${API_BASE}/athletes`),
          fetchJson(`${API_BASE}/dashboard`)
        ]);
        setTeamName(teamData.teamName);
        setMatchHistory(matches.matchHistory);
        setAthletes(athletesData.athletes);
        setPulse(dashboard.dashboard.pulse);
        setSyncLevel(dashboard.dashboard.syncLevel);
        setEnergy(dashboard.dashboard.energy);
        try {
          const attendanceData = await fetchJson(`${API_BASE}/attendance`);
          setAttendanceRecords(attendanceData.attendanceRecords || []);
        } catch (e) {
          console.log('Attendance not available');
        }
      } catch (error) {
        console.error('Carga inicial fallida', error);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    let interval;
    if (currentView === 'dashboard') {
      interval = setInterval(() => {
        setPulse(prev => Math.max(85, Math.min(130, prev + Math.round(Math.random() * 5 - 2))));
        setSyncLevel(prev => Math.min(100, Math.max(90, prev + (Math.random() * 0.2 - 0.1))));
      }, 2200);
    }
    return () => clearInterval(interval);
  }, [currentView]);

  useEffect(() => {
    let timer;
    if (activeMatch && timerRunning) {
      timer = setInterval(() => {
        setMatchElapsedSeconds(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [activeMatch, timerRunning]);

  useEffect(() => {
    if (currentView === 'pizarron') {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const resizeCanvas = () => {
        const rect = canvas.getBoundingClientRect();
        const ratio = window.devicePixelRatio || 1;
        canvas.width = rect.width * ratio;
        canvas.height = rect.height * ratio;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, rect.width, rect.height);
        // Draw predefined rink
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.globalCompositeOperation = 'source-over';
        // Half field line
        ctx.beginPath();
        ctx.moveTo(rect.width / 2, 0);
        ctx.lineTo(rect.width / 2, rect.height);
        ctx.stroke();
        // Left goal (simple rectangle)
        ctx.strokeRect(10, rect.height / 2 - 50, 40, 100);
        // Right goal
        ctx.strokeRect(rect.width - 50, rect.height / 2 - 50, 40, 100);
      };
      resizeCanvas();
      window.addEventListener('resize', resizeCanvas);
      return () => window.removeEventListener('resize', resizeCanvas);
    }
  }, [currentView]);

  const saveTeamName = async () => {
    try {
      await fetchJson(`${API_BASE}/team`, {
        method: 'PUT',
        body: JSON.stringify({ teamName })
      });
      setCurrentView('home');
    } catch (error) {
      console.error('Error guardando nombre de equipo', error);
    }
  };

  const askCoach = async () => {
    setIsThinking(true);
    setShowAiModal(true);
    setAiResponse('');
    try {
      const result = await fetchJson(`${API_BASE}/dashboard/coach`, {
        method: 'POST',
        body: JSON.stringify({ teamName, pulse, syncLevel })
      });
      setAiResponse(result.advice);
    } catch (error) {
      setAiResponse('No se pudo conectar con la entrenadora I.A. local.');
    } finally {
      setIsThinking(false);
    }
  };

  const deactivateAthlete = async (id) => {
    try {
      await fetchJson(`${API_BASE}/athletes/${id}/deactivate`, {
        method: 'PUT',
        body: JSON.stringify({ deactivationDate: new Date().toISOString().split('T')[0] })
      });
      setAthletes(athletes.map(a => a.id === id ? { ...a, deactivationDate: new Date().toISOString().split('T')[0] } : a));
    } catch (error) {
      console.error('Error desactivando atleta', error);
    }
  };

  const calculateAge = (birthDate) => {
    if (!birthDate) return '';
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const startMatch = () => {
    if (!opponentInput.trim()) return;
    setActiveMatch({
      opponent: opponentInput,
      ourGoals: [],
      opponentGoals: [],
      saves: 0,
      startTime: new Date().toISOString(),
      dateString: new Date().toLocaleDateString(),
      timerStartedAt: new Date().toISOString()
    });
    setMatchElapsedSeconds(0);
    setTimerRunning(true);
  };

  const endMatch = async () => {
    if (!activeMatch) return;
    const finishedMatch = {
      ...activeMatch,
      endTime: new Date().toISOString(),
      dateString: activeMatch.dateString || new Date().toLocaleDateString(),
      elapsedSeconds: matchElapsedSeconds
    };
    try {
      await fetchJson(`${API_BASE}/matches`, {
        method: 'POST',
        body: JSON.stringify(finishedMatch)
      });
      setMatchHistory([finishedMatch, ...matchHistory]);
      setActiveMatch(null);
      setOpponentInput('');
      setTimerRunning(false);
      setMatchElapsedSeconds(0);
      setCurrentView('archivo');
    } catch (error) {
      console.error('Error guardando partido', error);
    }
  };

  const handleActionSubmit = () => {
    const jersey = playerNameInput.trim() || 'Desconocida';
    if (!activeMatch) return;
    if (actionModal.type === 'ourGoal') {
      setActiveMatch(prev => ({ ...prev, ourGoals: [...prev.ourGoals, `#${jersey}`] }));
    } else {
      setActiveMatch(prev => ({ ...prev, opponentGoals: [...prev.opponentGoals, `#${jersey}`] }));
    }
    setActionModal({ show: false, type: '' });
    setPlayerNameInput('');
  };

  const handleSave = () => {
    setActiveMatch(prev => ({ ...prev, saves: prev.saves + 1 }));
  };

  const saveAttendance = async () => {
    const record = { date: attendanceDate, attendance: selectedAttendance };
    try {
      await fetchJson(`${API_BASE}/attendance`, {
        method: 'POST',
        body: JSON.stringify(record)
      });
      setAttendanceRecords([...attendanceRecords, record]);
      setSelectedAttendance({});
      alert('Asistencias guardadas');
    } catch (error) {
      console.error('Error guardando asistencias', error);
    }
  };

  const startTimer = () => {
    setTimerRunning(true);
  };

  const stopTimer = () => {
    setTimerRunning(false);
  };

  const clearPizarro = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, rect.width, rect.height);
    // Redraw rink
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rect.width / 2, 0);
    ctx.lineTo(rect.width / 2, rect.height);
    ctx.stroke();
    ctx.strokeRect(10, rect.height / 2 - 50, 40, 100);
    ctx.strokeRect(rect.width - 50, rect.height / 2 - 50, 40, 100);
  };

  const getCanvasContext = () => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const currentLineWidth = drawTool === 'eraser' ? lineWidth * 3 : lineWidth;
    ctx.lineWidth = currentLineWidth;
    if (drawTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      if (penColor === 'red') ctx.strokeStyle = '#f43f5e';
      else if (penColor === 'black') ctx.strokeStyle = '#000000';
      else if (penColor === 'white') ctx.strokeStyle = '#ffffff';
      else if (penColor === 'yellow') ctx.strokeStyle = '#ffff00';
    }
    return ctx;
  };

  const handleCanvasPointerDown = (event) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    isDrawingRef.current = true;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    lastPointRef.current = { x, y };
    const ctx = getCanvasContext();
    if (!ctx) return;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handleCanvasPointerMove = (event) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const ctx = getCanvasContext();
    if (!ctx) return;
    ctx.lineTo(x, y);
    ctx.stroke();
    lastPointRef.current = { x, y };
  };

  const handleCanvasPointerUp = () => {
    if (!isDrawingRef.current) return;
    const ctx = getCanvasContext();
    if (ctx) ctx.closePath();
    isDrawingRef.current = false;
  };

  const totalSaves = matchHistory.reduce((sum, item) => sum + item.saves, 0);
  const totalOpponentGoals = matchHistory.reduce((sum, item) => sum + item.opponentGoals.length, 0);
  const totalShotsAgainst = totalSaves + totalOpponentGoals;
  const globalSavePercentage = totalShotsAgainst > 0 ? ((totalSaves / totalShotsAgainst) * 100).toFixed(1) : '0.0';
  const totalGoalsScored = matchHistory.reduce((sum, item) => sum + item.ourGoals.length, 0);
  const filteredAthletes = athletes.filter(a => a.name.toLowerCase().includes(athleteSearchQuery.toLowerCase()));

  return (
    <div className="app-shell">
      <div className="page-shell">
        {currentView === 'home' && (
          <div>
            <section className="hero-header">
              <h1 className="text-rosegold glow-rosegold">SportChi</h1>
              <p>Tu plataforma fullstack para gestión de partidos, atletas y análisis de rendimiento.</p>
            </section>
            <div className="cards-grid">
              {[
                { label: 'Módulo de Partido', view: 'partido', icon: '🏒', description: 'Registra goles, atajadas y controla el partido en tiempo real.' },
                { label: 'Archivo Táctico', view: 'archivo', icon: '📊', description: 'Visualiza resultados anteriores y estadísticas del equipo.' },
                { label: 'Ficha de la Jugadora', view: 'deportistas', icon: '👩‍🎤', description: 'Gestiona jugadoras, datos médicos y asistencia.' },
                { label: 'Asistencias', view: 'asistencias', icon: '📈', description: 'Registra asistencias de jugadoras activas y ranking de compromiso.' },
                { label: 'Pizarrón', view: 'pizarron', icon: '🧠', description: 'Dibuja jugadas tácticas y explica el partido con trazos interactivos.' },
                { label: 'Sistema', view: 'sistema', icon: '⚙️', description: 'Configura nombre del equipo y parámetros globales.' }
              ].map(card => (
                <button key={card.view} onClick={() => setCurrentView(card.view)} className="glass-card card-button">
                  <div className="tag">{card.icon}</div>
                  <h2>{card.label}</h2>
                  <p>{card.description}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {currentView === 'sistema' && (
          <div>
            <div className="top-bar">
              <button className="nav-button" onClick={() => setCurrentView('home')}>← Volver al Home</button>
              <span className="tag">Sistema</span>
            </div>
            <div className="glass-panel">
              <h2 className="section-title">Parámetros del Sistema</h2>
              <div className="flex-row">
                <input className="input-field" value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="Nombre del equipo" />
              </div>
              <div style={{ marginTop: '1rem' }}>
                <button className="field-button" onClick={saveTeamName}>Guardar y salir</button>
              </div>
            </div>
          </div>
        )}

        {currentView === 'archivo' && (
          <div>
            <div className="top-bar">
              <button className="nav-button" onClick={() => setCurrentView('home')}>← Volver al Home</button>
              <span className="tag">Archivo Táctico</span>
            </div>
            <div className="stats-grid" style={{ marginBottom: '1rem' }}>
              <div className="glass-panel info-card">
                <div className="small-label">Partidos</div>
                <div>{matchHistory.length}</div>
              </div>
              <div className="glass-panel info-card">
                <div className="small-label">Goles a favor</div>
                <div>{totalGoalsScored}</div>
              </div>
              <div className="glass-panel info-card">
                <div className="small-label">Atajadas</div>
                <div>{totalSaves}</div>
              </div>
              <div className="glass-panel info-card">
                <div className="small-label">Eficacia</div>
                <div>{globalSavePercentage}%</div>
              </div>
            </div>
            <div className="app-grid">
              {matchHistory.length === 0 ? (
                <div className="glass-panel info-card">No hay registros de partidos aún.</div>
              ) : matchHistory.map(match => {
                const isVictory = match.ourGoals.length > match.opponentGoals.length;
                const status = isVictory ? 'Victoria' : match.ourGoals.length === match.opponentGoals.length ? 'Empate' : 'Derrota';
                const matchSavePercentage = (match.saves + match.opponentGoals.length) > 0 ? ((match.saves / (match.saves + match.opponentGoals.length)) * 100).toFixed(0) : '0';
                return (
                  <div key={match.id} className="glass-panel match-card">
                    <div className="small-label">{match.dateString} · {status}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                      <div>
                        <strong>{teamName}</strong>
                        <div>{match.ourGoals.length} goles</div>
                      </div>
                      <div>
                        <strong>{match.opponent}</strong>
                        <div>{match.opponentGoals.length} goles</div>
                      </div>
                    </div>
                    <div className="tag">Atajadas: {match.saves} · Eficacia: {matchSavePercentage}%</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {currentView === 'deportistas' && (
          <div>
            <div className="top-bar">
              <button className="nav-button" onClick={() => setCurrentView('home')}>← Volver al Home</button>
              <button className="field-button" onClick={() => setShowAddAthleteModal(true)}>➕ Agregar jugadora</button>
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <input className="input-field" placeholder="Buscar jugadora..." value={athleteSearchQuery} onChange={(e) => setAthleteSearchQuery(e.target.value)} />
            </div>
            <div className="app-grid">
              {filteredAthletes.map(athlete => (
                <div key={athlete.id} className="glass-panel athlete-card">
                  <div className="small-label">#{athlete.jerseyNumber} · {athlete.rut}</div>
                  <h3>{athlete.apodo || athlete.name} "{athlete.name} {athlete.apellido}"</h3>
                  <div className="tag">{athlete.performance}</div>
                  <div style={{ marginTop: '0.75rem', fontSize: '0.9rem', color: '#d8b4fe' }}>
                    <div>RUT: {athlete.rut}</div>
                    <div>Correo: {athlete.correo}</div>
                    <div>Celular: {athlete.celular}</div>
                    <div>Fecha de nacimiento: {athlete.birthDate} ({calculateAge(athlete.birthDate)} años)</div>
                    <div>Teléfono: {athlete.phone}</div>
                    <div>Emergencia: {athlete.emergencyName} · {athlete.emergencyPhone}</div>
                    <div>Clínica: {athlete.clinic}</div>
                    <div>Medicamentos: {athlete.medications}</div>
                    <div>Condiciones: {athlete.conditions}</div>
                    <div>Activación: {athlete.activationDate}</div>
                    {athlete.deactivationDate && <div>Desactivación: {athlete.deactivationDate}</div>}
                  </div>
                  {!athlete.deactivationDate && (
                    <button className="cancel-button" style={{ marginTop: '0.5rem' }} onClick={() => deactivateAthlete(athlete.id)}>Desactivar Jugadora</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {currentView === 'partido' && (
          <div>
            <div className="top-bar">
              <button className="nav-button" onClick={() => setCurrentView('home')}>← Volver al Home</button>
              <span className="tag">Módulo Táctico Activo</span>
            </div>
            {!activeMatch ? (
              <div className="glass-panel match-init-card">
                <div className="section-title">Iniciar partido rápido</div>
                <p style={{ color: 'rgba(248, 113, 255, 0.75)', marginBottom: '1rem' }}>Escoge rival y empieza a registrar goles y atajadas al instante.</p>
                <div className="flex-row" style={{ alignItems: 'center' }}>
                  <input className="input-field" placeholder="Equipo rival" value={opponentInput} onChange={(e) => setOpponentInput(e.target.value)} />
                  <button className="action-button" style={{ whiteSpace: 'nowrap' }} onClick={startMatch} disabled={!opponentInput.trim()}>Iniciar partido</button>
                </div>
              </div>
            ) : (
              <div className="match-stage">
                <div className="match-board glass-panel">
                  <div className="match-board__header">
                    <span className="small-label">Partido en curso</span>
                    <span className="pill-badge">{new Date(activeMatch.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div className="scoreboard">
                    <div className="score-cell team-cell">
                      <span className="score-label">{teamName}</span>
                      <span className="score-value">{activeMatch.ourGoals.length}</span>
                    </div>
                    <div className="score-center">
                      <span className="score-vs">VS</span>
                    </div>
                    <div className="score-cell team-cell team-cell--opp">
                      <span className="score-label">{activeMatch.opponent}</span>
                      <span className="score-value">{activeMatch.opponentGoals.length}</span>
                    </div>
                  </div>
                  <div className="match-board__footer">
                    <div className="score-pill">Atajadas {activeMatch.saves}</div>
                    <div className="score-pill">Tiempo {formatTime(matchElapsedSeconds)}</div>
                    <div className="score-pill">Total eventos {activeMatch.ourGoals.length + activeMatch.opponentGoals.length}</div>
                  </div>
                  <div className="match-board__timer-controls" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1rem' }}>
                    <button className="field-button" onClick={startTimer} disabled={timerRunning}>Iniciar cronómetro</button>
                    <button className="field-button" onClick={stopTimer} disabled={!timerRunning}>Pausar cronómetro</button>
                  </div>
                </div>

                <div className="action-grid">
                  <button className="goal-action-button goal-action-button--score" onClick={() => setActionModal({ show: true, type: 'ourGoal' })}>
                    <span>🏒</span>
                    <strong>Gol a favor</strong>
                    <small>Registra quien anota</small>
                  </button>
                  <button className="goal-action-button goal-action-button--block" onClick={handleSave}>
                    <span>🥅</span>
                    <strong>Atajada</strong>
                    <small>Incrementa el contador</small>
                  </button>
                  <button className="goal-action-button goal-action-button--danger" onClick={() => setActionModal({ show: true, type: 'opponentGoal' })}>
                    <span>🚨</span>
                    <strong>Gol en contra</strong>
                    <small>Registra al rival</small>
                  </button>
                </div>

                <div className="match-breakdown">
                  <div className="glass-panel info-card">
                    <div className="small-label">Registro {teamName}</div>
                    {activeMatch.ourGoals.length === 0 ? (
                      <p style={{ color: 'rgba(248, 113, 255, 0.7)' }}>Sin goles registrados.</p>
                    ) : activeMatch.ourGoals.map((player, idx) => (
                      <div key={idx} className="match-event">+ {player}</div>
                    ))}
                  </div>
                  <div className="glass-panel info-card">
                    <div className="small-label">Registro {activeMatch.opponent}</div>
                    {activeMatch.opponentGoals.length === 0 ? (
                      <p style={{ color: 'rgba(248, 113, 255, 0.7)' }}>Sin goles rivales registrados.</p>
                    ) : activeMatch.opponentGoals.map((player, idx) => (
                      <div key={idx} className="match-event">- {player}</div>
                    ))}
                  </div>
                </div>

                <div className="match-footer">
                  <button className="save-button" onClick={endMatch}>Finalizar y guardar archivo</button>
                </div>
              </div>
            )}
          </div>
        )}

        {currentView === 'pizarron' && (
          <div>
            <div className="top-bar">
              <button className="nav-button" onClick={() => setCurrentView('home')}>← Volver al Home</button>
              <span className="tag">Pizarrón Táctico</span>
            </div>
            <div className="glass-panel">
              <div className="section-title">Dibuja tu táctica</div>
              <div className="flex-row" style={{ gap: '0.75rem', alignItems: 'center', marginBottom: '1rem' }}>
                <button className="field-button" onClick={() => setDrawTool('pen')} style={{ opacity: drawTool === 'pen' ? 1 : 0.75 }}>Lápiz</button>
                <button className="field-button" onClick={() => setDrawTool('eraser')} style={{ opacity: drawTool === 'eraser' ? 1 : 0.75 }}>Borrador</button>
                <button className="field-button" onClick={() => setPenColor('red')} style={{ opacity: penColor === 'red' ? 1 : 0.75 }}>Rojo</button>
                <button className="field-button" onClick={() => setPenColor('black')} style={{ opacity: penColor === 'black' ? 1 : 0.75 }}>Negro</button>
                <button className="field-button" onClick={() => setPenColor('white')} style={{ opacity: penColor === 'white' ? 1 : 0.75 }}>Blanco</button>
                <button className="field-button" onClick={() => setPenColor('yellow')} style={{ opacity: penColor === 'yellow' ? 1 : 0.75 }}>Amarillo</button>
                <button className="field-button" onClick={clearPizarro}>Limpiar</button>
              </div>
              <div className="pizarron-board">
                <canvas
                  ref={canvasRef}
                  className="pizarron-canvas"
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerLeave={handleCanvasPointerUp}
                />
              </div>
            </div>
          </div>
        )}

        {currentView === 'asistencias' && (
          <div>
            <div className="top-bar">
              <button className="nav-button" onClick={() => setCurrentView('home')}>← Volver al Home</button>
              <span className="tag">Asistencias</span>
            </div>
            <div className="glass-panel">
              <div className="section-title">Seleccionar Fecha</div>
              <input
                type="date"
                className="input-field"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
              />
              <div className="section-title" style={{ marginTop: '1rem' }}>Jugadoras Activas</div>
              <div className="app-grid">
                {athletes.filter(a => !a.deactivationDate).map(athlete => (
                  <div key={athlete.id} className="glass-panel athlete-card">
                    <div className="small-label">#{athlete.jerseyNumber} · {athlete.name}</div>
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                      <button
                        className={`field-button ${selectedAttendance[athlete.id] === 'present' ? 'active' : ''}`}
                        onClick={() => setSelectedAttendance({ ...selectedAttendance, [athlete.id]: 'present' })}
                      >
                        Presente
                      </button>
                      <button
                        className={`field-button ${selectedAttendance[athlete.id] === 'absent' ? 'active' : ''}`}
                        onClick={() => setSelectedAttendance({ ...selectedAttendance, [athlete.id]: 'absent' })}
                      >
                        Ausente
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <button className="save-button" style={{ marginTop: '1rem' }} onClick={saveAttendance}>Guardar Asistencias</button>
            </div>
            <div className="glass-panel" style={{ marginTop: '1rem' }}>
              <div className="section-title">Ranking de Compromiso (100% Asistencia)</div>
              <div className="app-grid">
                {athletes.filter(a => a.attendance === '100%').map(athlete => (
                  <div key={athlete.id} className="glass-panel athlete-card">
                    <div className="small-label">#{athlete.jerseyNumber}</div>
                    <h3>{athlete.name}</h3>
                    <div className="tag">100% Asistencia</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {actionModal.show && (
        <div className="modal-overlay">
          <div className="modal-panel">
            <button className="cancel-button" style={{ float: 'right' }} onClick={() => setActionModal({ show: false, type: '' })}>✕</button>
            <h3 className="section-title">{actionModal.type === 'ourGoal' ? 'Gol a favor' : 'Gol en contra'}</h3>
            <p>Ingresa el número de camiseta del jugador. Si no está disponible, usa "Desconocida".</p>
            <input
              className="input-field"
              placeholder="N° de camiseta"
              value={playerNameInput}
              onChange={(e) => setPlayerNameInput(e.target.value)}
            />
            <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <button className="cancel-button" onClick={() => setActionModal({ show: false, type: '' })}>Cancelar</button>
              <button className="save-button" onClick={handleActionSubmit}>Confirmar</button>
            </div>
          </div>
        </div>
      )}

      {showAddAthleteModal && (
        <div className="modal-overlay">
          <div className="modal-panel">
            <button className="cancel-button" style={{ float: 'right' }} onClick={() => setShowAddAthleteModal(false)}>✕</button>
            <h3 className="section-title">Agregar nueva jugadora</h3>
            <div className="app-grid" style={{ marginTop: '1rem' }}>
              {[
                { key: 'apodo', label: 'Apodo' },
                { key: 'name', label: 'Nombre' },
                { key: 'apellido', label: 'Apellido' },
                { key: 'rut', label: 'RUT' },
                { key: 'correo', label: 'Correo' },
                { key: 'celular', label: 'Celular' },
                { key: 'birthDate', label: 'Fecha de Nacimiento', type: 'date' },
                { key: 'phone', label: 'Teléfono' },
                { key: 'emergencyName', label: 'Nombre Emergencia' },
                { key: 'emergencyPhone', label: 'Teléfono Emergencia' },
                { key: 'clinic', label: 'Clínica' },
                { key: 'medications', label: 'Medicamentos' },
                { key: 'conditions', label: 'Condiciones' },
                { key: 'jerseyNumber', label: 'Número de Camiseta' }
              ].map(({ key, label, type = 'text' }) => (
                <input
                  key={key}
                  className="input-field"
                  placeholder={label}
                  type={type}
                  value={newAthleteForm[key]}
                  onChange={(e) => setNewAthleteForm({ ...newAthleteForm, [key]: e.target.value })}
                />
              ))}
            </div>
            <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <button className="cancel-button" onClick={() => setShowAddAthleteModal(false)}>Cancelar</button>
              <button className="save-button" onClick={handleAthleteAdd}>Confirmar registro</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default App;
