import express from 'express';
import cors from 'cors';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const app = express();
const port = process.env.PORT || 4000;
const dataPath = join(process.cwd(), 'data.json');

app.use(cors());
app.use(express.json());

const loadData = async () => {
  const raw = await readFile(dataPath, 'utf-8');
  return JSON.parse(raw);
};

const saveData = async (data) => {
  await writeFile(dataPath, JSON.stringify(data, null, 2), 'utf-8');
};

app.get('/api/team', async (req, res) => {
  const data = await loadData();
  res.json({ teamName: data.teamName });
});

app.put('/api/team', async (req, res) => {
  const data = await loadData();
  data.teamName = req.body.teamName || data.teamName;
  await saveData(data);
  res.json({ teamName: data.teamName });
});

app.get('/api/matches', async (req, res) => {
  const data = await loadData();
  res.json({ matchHistory: data.matchHistory });
});

app.post('/api/matches', async (req, res) => {
  const data = await loadData();
  const match = {
    id: Date.now(),
    opponent: req.body.opponent || 'Rival Desconocido',
    ourGoals: req.body.ourGoals || [],
    opponentGoals: req.body.opponentGoals || [],
    saves: req.body.saves || 0,
    startTime: req.body.startTime || new Date().toISOString(),
    endTime: req.body.endTime || new Date().toISOString(),
    dateString: req.body.dateString || new Date().toLocaleDateString()
  };
  data.matchHistory.unshift(match);
  await saveData(data);
  res.status(201).json(match);
});

app.get('/api/athletes', async (req, res) => {
  const data = await loadData();
  res.json({ athletes: data.athletes });
});

app.post('/api/athletes', async (req, res) => {
  const data = await loadData();
  const athlete = {
    id: Date.now(),
    jerseyNumber: req.body.jerseyNumber || '',
    rut: req.body.rut || '',
    name: req.body.name || 'Sin nombre',
    apellido: req.body.apellido || '',
    apodo: req.body.apodo || '',
    correo: req.body.correo || '',
    celular: req.body.celular || '',
    birthDate: req.body.birthDate || '',
    phone: req.body.phone || '',
    emergencyName: req.body.emergencyName || '',
    emergencyPhone: req.body.emergencyPhone || '',
    clinic: req.body.clinic || '',
    medications: req.body.medications || '',
    conditions: req.body.conditions || '',
    performance: req.body.performance || 'Evaluando...',
    attendance: req.body.attendance || '100%',
    activationDate: req.body.activationDate || new Date().toISOString().split('T')[0],
    deactivationDate: req.body.deactivationDate || ''
  };
  data.athletes.unshift(athlete);
  await saveData(data);
  res.status(201).json(athlete);
});

app.get('/api/dashboard', async (req, res) => {
  const data = await loadData();
  res.json({ dashboard: data.dashboard });
});

app.get('/api/attendance', async (req, res) => {
  const data = await loadData();
  res.json({ attendanceRecords: data.attendanceRecords || [] });
});

app.post('/api/attendance', async (req, res) => {
  const data = await loadData();
  if (!data.attendanceRecords) data.attendanceRecords = [];
  const record = {
    id: Date.now(),
    date: req.body.date,
    attendance: req.body.attendance
  };
  data.attendanceRecords.push(record);
  await saveData(data);
  res.status(201).json(record);
});

app.listen(port, () => {
  console.log(`Backend escuchando en http://localhost:${port}`);
});
