import httpStatus from "http-status";
import bcrypt from "bcrypt";

import { User } from "../models/user.model.js";
import { Meeting } from "../models/meeting.model.js";
import {
    signAccessToken,
    signRefreshToken,
    verifyToken,
    refreshCookieOptions,
} from "../utils/jwt.js";

const login = async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(httpStatus.BAD_REQUEST).json({ message: "Username and password are required" });
    }

    try {
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid username or password" });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (!isPasswordCorrect) {
            return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid username or password" });
        }

        const accessToken = signAccessToken(user);
        const refreshToken = signRefreshToken(user);
        user.refreshToken = refreshToken;
        await user.save();

        res.cookie("refreshToken", refreshToken, refreshCookieOptions());
        return res.status(httpStatus.OK).json({
            token: accessToken,
            user: { name: user.name, username: user.username },
        });
    } catch (e) {
        console.error("login error:", e);
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Something went wrong" });
    }
};

const register = async (req, res) => {
    const { name, username, password } = req.body;

    if (!name || !username || !password) {
        return res.status(httpStatus.BAD_REQUEST).json({ message: "Name, username and password are required" });
    }
    if (password.length < 6) {
        return res.status(httpStatus.BAD_REQUEST).json({ message: "Password must be at least 6 characters" });
    }

    try {
        const existingUser = await User.findOne({ username });
        if (existingUser) {
            return res.status(httpStatus.CONFLICT).json({ message: "Username already taken" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await new User({ name, username, password: hashedPassword }).save();

        return res.status(httpStatus.CREATED).json({ message: "User registered" });
    } catch (e) {
        console.error("register error:", e);
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Something went wrong" });
    }
};

const refresh = async (req, res) => {
    const token = req.cookies?.refreshToken;
    if (!token) {
        return res.status(httpStatus.UNAUTHORIZED).json({ message: "No refresh token" });
    }

    try {
        const payload = verifyToken(token);
        const user = await User.findById(payload.sub);
        if (!user || user.refreshToken !== token) {
            return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid refresh token" });
        }

        const accessToken = signAccessToken(user);
        return res.status(httpStatus.OK).json({
            token: accessToken,
            user: { name: user.name, username: user.username },
        });
    } catch (e) {
        return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid or expired refresh token" });
    }
};

const logout = async (req, res) => {
    const token = req.cookies?.refreshToken;
    try {
        if (token) {
            const payload = verifyToken(token);
            await User.findByIdAndUpdate(payload.sub, { refreshToken: null });
        }
    } catch (e) {
    }
    res.clearCookie("refreshToken", { ...refreshCookieOptions(), maxAge: undefined });
    return res.status(httpStatus.OK).json({ message: "Logged out" });
};

const getUserHistory = async (req, res) => {
    try {
        const meetings = await Meeting.find({ user_id: req.user.username });
        return res.status(httpStatus.OK).json(meetings);
    } catch (e) {
        console.error("getUserHistory error:", e);
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Something went wrong" });
    }
};

const addToHistory = async (req, res) => {
    const { meeting_code } = req.body;
    if (!meeting_code) {
        return res.status(httpStatus.BAD_REQUEST).json({ message: "meeting_code is required" });
    }

    try {
        await new Meeting({
            user_id: req.user.username,
            meetingCode: meeting_code,
        }).save();

        return res.status(httpStatus.CREATED).json({ message: "Added code to history" });
    } catch (e) {
        console.error("addToHistory error:", e);
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Something went wrong" });
    }
};

export { login, register, refresh, logout, getUserHistory, addToHistory };
