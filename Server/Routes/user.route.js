import express from "express";
import { isAuth } from "../Middleware/isAuth.js";
import { ensureDb } from "../Middleware/ensureDb.js";
import {
  getCurrentUser,
  testChat,
  togglePlan,
  updateAssistant,
  updateGeminiKey,
} from "../Controllers/user.controller.js";

const userRouter = express.Router();

userRouter.use(isAuth, ensureDb);

userRouter.get("/current-user", getCurrentUser);
userRouter.put("/assistant", updateAssistant);
userRouter.put("/gemini-key", updateGeminiKey);
userRouter.put("/plan", togglePlan);
userRouter.post("/chat", testChat);

export default userRouter;
