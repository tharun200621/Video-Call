import React, { useContext, useState } from 'react'
import withAuth from '../utils/withAuth'
import { useNavigate } from 'react-router-dom'
import "../App.css";
import { Button, IconButton, TextField } from '@mui/material';
import RestoreIcon from '@mui/icons-material/Restore';
import { AuthContext } from '../contexts/AuthContext';

function HomeComponent() {


    let navigate = useNavigate();
    const [meetingCode, setMeetingCode] = useState("");


    const {addToUserHistory, handleLogout} = useContext(AuthContext);

    let generateMeetingCode = () => {
        const code = Math.random().toString(36).substring(2, 10);
        setMeetingCode(code);
    }

    let handleJoinVideoCall = async () => {
        const code = meetingCode.trim();
        if (!code) {
            alert("Please enter or generate a meeting code");
            return;
        }
        try {
            await addToUserHistory(code)
        } catch (e) {
            console.log("Could not save to history:", e);
        }
        navigate(`/${code}`)
    }

    return (
        <>

            <div className="navBar">

                <div style={{ display: "flex", alignItems: "center" }}>

                    <h2>Meet<span>Sync</span></h2>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <IconButton onClick={() => navigate("/history")} sx={{ color: "#8a93a6" }}>
                        <RestoreIcon />
                    </IconButton>
                    <p>History</p>

                    <Button
                        onClick={handleLogout}
                        sx={{ color: "#e6e9ef", textTransform: "none", ml: 1, border: "1px solid #2c3444", borderRadius: "8px", px: 2, "&:hover": { background: "#232a39" } }}
                    >
                        Logout
                    </Button>
                </div>


            </div>


            <div className="meetContainer">
                <div className="leftPanel">
                    <div>
                        <h2>Start or join a meeting in seconds</h2>
                        <p style={{ color: "#8a93a6", fontSize: "1.05rem", lineHeight: 1.6, marginTop: "-1rem", marginBottom: "1.8rem", maxWidth: "440px" }}>
                            Generate a fresh meeting code or enter one you were given, then join the call.
                        </p>

                        <div style={{ display: 'flex', gap: "10px", alignItems: "center", flexWrap: "wrap" }}>

                            <TextField
                                value={meetingCode}
                                onChange={e => setMeetingCode(e.target.value)}
                                id="outlined-basic"
                                label="Meeting Code"
                                variant="outlined"
                                sx={{
                                    input: { color: "#e6e9ef" },
                                    label: { color: "#8a93a6" },
                                    "& .MuiOutlinedInput-notchedOutline": { borderColor: "#2c3444" },
                                    "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#4f8cff" },
                                    "& .MuiOutlinedInput-root": { borderRadius: "10px" },
                                }}
                            />
                            <Button onClick={generateMeetingCode} variant='outlined' sx={{ textTransform: "none", borderColor: "#2c3444", color: "#e6e9ef", borderRadius: "10px", py: 1.6, "&:hover": { borderColor: "#4f8cff", background: "#232a39" } }}>New Meeting</Button>
                            <Button onClick={handleJoinVideoCall} variant='contained' sx={{ textTransform: "none", fontWeight: 600, background: "#4f8cff", borderRadius: "10px", py: 1.6, px: 3, "&:hover": { background: "#3d78e8" } }}>Join</Button>

                        </div>
                    </div>
                </div>
                <div className='rightPanel'>
                    <img srcSet='/logo3.png' alt="MeetSync" />
                </div>
            </div>
        </>
    )
}


export default withAuth(HomeComponent)