import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext";

const withAuth = (WrappedComponent) => {
    const AuthComponent = (props) => {
        const router = useNavigate();
        const { userData } = useContext(AuthContext);

        const [checked, setChecked] = useState(false);

        useEffect(() => {
            const t = setTimeout(() => setChecked(true), 1200);
            return () => clearTimeout(t);
        }, []);

        useEffect(() => {
            const hasToken = !!localStorage.getItem("token") || !!userData;
            if (checked && !hasToken) {
                router("/auth");
            }
        }, [checked, userData, router]);

        return <WrappedComponent {...props} />;
    };

    return AuthComponent;
};

export default withAuth;
