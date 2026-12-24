import User from "../Models/user.model.js";
import { genToken } from "../Configs/token.js";
import { sanitizeUser } from "../Configs/crypto.js";

const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production" || process.env.VERCEL === "1",
  sameSite: "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

export const googleAuth = async (req, res) => {
  try {
    const { name, email } = req.body;
    if (!name || !email) {
      return res.status(400).json({ message: "Name and Email are required" });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const trimmedName = String(name).trim();

    let user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      user = await User.create({ name: trimmedName, email: normalizedEmail });
    } else if (trimmedName && user.name !== trimmedName) {
      user.name = trimmedName;
      await user.save();
    }

    const token = await genToken(user._id);
    res.cookie("token", token, getCookieOptions());
    return res.status(200).json({
      message: "Authenticated",
      user: sanitizeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: `Google auth error: ${error.message}` });
  }
};

export const logOut = async (req, res) => {
  try {
    const { maxAge: _maxAge, ...clearOpts } = getCookieOptions();
    res.clearCookie("token", clearOpts);
    return res.status(200).json({ message: "LogOut successfully" });
  } catch (error) {
    return res.status(500).json({ message: `LogOut Failed: ${error.message}` });
  }
};
