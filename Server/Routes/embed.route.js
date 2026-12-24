import express from "express";
import { embedChat, getEmbedConfig } from "../Controllers/embed.controller.js";

const embedRouter = express.Router();

embedRouter.get("/config/:assistantId", getEmbedConfig);
embedRouter.post("/chat/:assistantId", embedChat);

export default embedRouter;
