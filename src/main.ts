import "./style.css";
import { InfinityGame } from "./game";

const canvas = document.querySelector<HTMLCanvasElement>("#game-canvas");
const interfaceRoot = document.querySelector<HTMLDivElement>("#interface");

if (!canvas || !interfaceRoot) {
  throw new Error("INFINITY could not find its canvas or interface root.");
}

new InfinityGame(canvas, interfaceRoot);
