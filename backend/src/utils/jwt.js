import jwt from "jsonwebtoken";

const ACCESS_EXPIRES = process.env.JWT_ACCESS_EXPIRES || "15m";
const REFRESH_EXPIRES_DAYS = parseInt(process.env.JWT_REFRESH_EXPIRES_DAYS || "30", 10);

const secret = () => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not set");
    }
    return process.env.JWT_SECRET;
};

export const signAccessToken = (user) =>
    jwt.sign({ sub: user._id.toString(), username: user.username }, secret(), {
        expiresIn: ACCESS_EXPIRES,
    });

export const signRefreshToken = (user) =>
    jwt.sign({ sub: user._id.toString(), type: "refresh" }, secret(), {
        expiresIn: `${REFRESH_EXPIRES_DAYS}d`,
    });

export const verifyToken = (token) => jwt.verify(token, secret());

export const refreshCookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
    path: "/api/v1/users",
});
