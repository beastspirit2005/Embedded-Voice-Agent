import ConnectDB from "../Configs/ConnectDB.js";

export const ensureDb = async (req, res, next) => {
  try {
    await ConnectDB();
    next();
  } catch (error) {
    res.status(503).json({ message: `Database unavailable: ${error.message}` });
  }
};
