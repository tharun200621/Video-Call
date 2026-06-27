import httpStatus from "http-status";
import { verifyToken } from "../utils/jwt.js";

export const requireAuth = (req, res, next) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) {
        return res.status(httpStatus.UNAUTHORIZED).json({ message: "Authentication required" });
    }

    try {
        const payload = verifyToken(token);
        req.user = { id: payload.sub, username: payload.username };
        next();
    } catch (e) {
        return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid or expired token" });
    }
};
