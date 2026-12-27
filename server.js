// 주섬주섬 청년부 중보기도 — 서버
// 간단한 JSON 파일 저장소 + REST API. 여러 기기(제출 화면/디스플레이 화면)가
// 같은 서버를 바라보므로 폰에서 제출하면 폴링으로 프로젝션 화면에도 반영됩니다.

const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// 관리자(삭제) 비밀번호. Railway 환경변수 ADMIN_PASSWORD로 지정하세요.
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'jusum-admin';

function requireAdmin(req, res, next) {
  const pw = req.get('x-admin-password') || '';
  if (pw !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: '비밀번호가 올바르지 않아요.' });
  }
  next();
}

// Railway에 볼륨을 붙이면 DATA_DIR을 그 마운트 경로(예: /data)로 지정해서
// 재배포 후에도 데이터가 남도록 합니다. 지정 안 하면 ./data (휘발성).
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'prayers.json');

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]', 'utf8');
}
ensureStore();

function loadAll() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function saveAll(list) {
  // 매번 통째로 다시 쓰지만, 사용 규모(교회 청년부 한 주 기도제목)가 작아 충분합니다.
  fs.writeFileSync(DATA_FILE, JSON.stringify(list, null, 2), 'utf8');
}

app.use(express.json({ limit: '200kb' }));

// --- API ---

// 특정 주(weekStart = 그 주 일요일 00:00 로컬 기준 epoch ms)의 기도제목 목록
// 저장된 weekStart가 아니라 작성 시각(createdAt)으로 걸러서, 예전(월요일 시작) 데이터도 그대로 보입니다.
app.get('/api/prayers', (req, res) => {
  const weekStart = Number(req.query.weekStart);
  const list = loadAll();
  if (!weekStart) {
    return res.json(list.sort((a, b) => a.createdAt - b.createdAt));
  }
  const filtered = list
    .filter((p) => p.createdAt >= weekStart && p.createdAt < weekStart + 7 * 24 * 60 * 60 * 1000)
    .sort((a, b) => a.createdAt - b.createdAt);
  res.json(filtered);
});

// 기도제목 등록
app.post('/api/prayers', (req, res) => {
  const { name, text, weekStart } = req.body || {};
  const trimmedText = typeof text === 'string' ? text.trim().slice(0, 300) : '';
  if (!trimmedText) {
    return res.status(400).json({ error: '기도제목 내용이 비어 있어요.' });
  }
  if (!weekStart || typeof weekStart !== 'number') {
    return res.status(400).json({ error: 'weekStart가 필요해요.' });
  }
  const entry = {
    id: crypto.randomUUID(),
    name: typeof name === 'string' ? name.trim().slice(0, 40) : '',
    text: trimmedText,
    weekStart,
    createdAt: Date.now(),
  };
  const list = loadAll();
  list.push(entry);
  saveAll(list);
  res.status(201).json(entry);
});

// 기도제목 삭제 — 관리자 비밀번호 필요 (장난/스팸 게시물 정리용)
app.delete('/api/prayers/:id', requireAdmin, (req, res) => {
  const list = loadAll();
  const next = list.filter((p) => p.id !== req.params.id);
  if (next.length === list.length) {
    return res.status(404).json({ error: '해당 기도제목을 찾을 수 없어요.' });
  }
  saveAll(next);
  res.status(204).end();
});

// 관리자: 전체 주차 통합 목록 (최신순) — 비밀번호 확인도 겸함
app.get('/api/admin/prayers', requireAdmin, (req, res) => {
  const list = loadAll().sort((a, b) => b.createdAt - a.createdAt);
  res.json(list);
});

// 정적 파일 (프론트엔드)
app.use(express.static(path.join(__dirname, 'public')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Prayer Box server listening on port ${PORT} (data: ${DATA_FILE})`);
});
