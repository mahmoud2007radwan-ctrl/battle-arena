import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "data");
const dataFile = path.join(dataDir, "matches.json");
const app = express();
const PORT = 3001;
const MAX_STORED = 100;

app.use(express.json());
fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(dataFile)) fs.writeFileSync(dataFile, "[]", "utf8");

const readMatches = () => JSON.parse(fs.readFileSync(dataFile, "utf8"));

// Names come from a text field, so cap them before they are stored.
const cleanName = (value) => value.trim().slice(0, 30);

// Round wins only ever run 0..2 in a best-of-three match.
const isScore = (value) => Number.isInteger(value) && value >= 0 && value <= 2;

app.get("/api/matches", (_req, res) => {
  try {
    res.json(readMatches());
  } catch {
    res.status(500).json({ message: "Could not read match history." });
  }
});

app.post("/api/matches", (req, res) => {
  const { player1, player2, score1, score2, winner } = req.body ?? {};

  if (![player1, player2, winner].every((v) => typeof v === "string" && v.trim())) {
    return res.status(400).json({ message: "Match details are incomplete." });
  }

  if (!isScore(score1) || !isScore(score2)) {
    return res.status(400).json({ message: "Round scores must be whole numbers from 0 to 2." });
  }

  const match = {
    id: Date.now().toString(),
    player1: cleanName(player1),
    player2: cleanName(player2),
    score1,
    score2,
    winner: cleanName(winner),
    playedAt: new Date().toISOString(),
  };

  try {
    const matches = readMatches();
    matches.unshift(match);
    fs.writeFileSync(dataFile, JSON.stringify(matches.slice(0, MAX_STORED), null, 2), "utf8");
    res.status(201).json(match);
  } catch {
    res.status(500).json({ message: "Could not save match." });
  }
});

app.listen(PORT, () =>
  console.log(`Battle Arena match history API running at http://localhost:${PORT}`)
);
