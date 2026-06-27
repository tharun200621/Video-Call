import axios from "axios";
import httpStatus from "http-status";
import { createContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import server from "../environment";


export const AuthContext = createContext({});

const client = axios.create({
    baseURL: `${server}/api/v1/users`,
    withCredentials: true,
});

const setAuthHeader = (token) => {
    if (token) {
        client.defaults.headers.common["Authorization"] = `Bearer ${token}`;
        localStorage.setItem("token", token);
    } else {
        delete client.defaults.headers.common["Authorization"];
        localStorage.removeItem("token");
    }
};


export const AuthProvider = ({ children }) => {

    const [userData, setUserData] = useState(null);

    const router = useNavigate();

    useEffect(() => {
        const restore = async () => {
            try {
                const res = await client.post("/refresh");
                if (res.status === httpStatus.OK) {
                    setAuthHeader(res.data.token);
                    setUserData(res.data.user);
                }
            } catch (e) {
                setAuthHeader(null);
            }
        };
        restore();
    }, []);

    const handleRegister = async (name, username, password) => {
        try {
            const request = await client.post("/register", { name, username, password });
            if (request.status === httpStatus.CREATED) {
                return request.data.message;
            }
        } catch (err) {
            throw err;
        }
    };

    const handleLogin = async (username, password) => {
        try {
            const request = await client.post("/login", { username, password });
            if (request.status === httpStatus.OK) {
                setAuthHeader(request.data.token);
                setUserData(request.data.user);
                router("/home");
            }
        } catch (err) {
            throw err;
        }
    };

    const handleLogout = async () => {
        try {
            await client.post("/logout");
        } catch (e) {
        }
        setAuthHeader(null);
        setUserData(null);
        router("/auth");
    };

    const getHistoryOfUser = async () => {
        try {
            const request = await client.get("/get_all_activity");
            return request.data;
        } catch (err) {
            throw err;
        }
    };

    const addToUserHistory = async (meetingCode) => {
        try {
            const request = await client.post("/add_to_activity", { meeting_code: meetingCode });
            return request;
        } catch (e) {
            throw e;
        }
    };


    const data = {
        userData, setUserData, addToUserHistory, getHistoryOfUser,
        handleRegister, handleLogin, handleLogout,
    };

    return (
        <AuthContext.Provider value={data}>
            {children}
        </AuthContext.Provider>
    );
};
