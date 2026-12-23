import "./style.css";
import { InfinityExperience } from "./infinity-experience";

const canvas = document.querySelector<HTMLCanvasElement>("#game-canvas");
const interfaceRoot = document.querySelector<HTMLDivElement>("#interface");
if (!canvas || !interfaceRoot) throw new Error("INFINITY could not find its canvas or interface root.");
new InfinityExperience(canvas, interfaceRoot);
