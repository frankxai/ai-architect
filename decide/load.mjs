// Node-only: reads the three data files and runs the engine. The engine itself imports nothing from node:.
import { readFileSync } from 'node:fs';
import { decide } from './engine.mjs';

const json = (rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
export const data = () => ({ schema: json('./intake.schema.json'), evidence: json('./evidence.json'), prices: json('../prices/prices.json') });
export const decideFromRepo = (intake, options = {}) => decide(intake, { ...data(), ...options });
