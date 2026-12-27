import "./style.css";
import { Infinity2D } from "./infinity-2d";
const canvas=document.querySelector<HTMLCanvasElement>("#game-canvas");
const root=document.querySelector<HTMLDivElement>("#interface");
if(!canvas||!root)throw new Error("INFINITY could not find its canvas or interface root.");
new Infinity2D(canvas,root);
