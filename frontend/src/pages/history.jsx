import React, { useContext, useEffect, useState } from 'react'
import { AuthContext } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom';
import Card from '@mui/material/Card';
import Box from '@mui/material/Box';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import HomeIcon from '@mui/icons-material/Home';

import { IconButton } from '@mui/material';
export default function History() {


    const { getHistoryOfUser } = useContext(AuthContext);

    const [meetings, setMeetings] = useState([])


    const routeTo = useNavigate();

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const history = await getHistoryOfUser();
                setMeetings(Array.isArray(history) ? history : []);
            } catch {
                setMeetings([]);
            }
        }

        fetchHistory();
    }, [])

    let formatDate = (dateString) => {

        const date = new Date(dateString);
        const day = date.getDate().toString().padStart(2, "0");
        const month = (date.getMonth() + 1).toString().padStart(2, "0")
        const year = date.getFullYear();

        return `${day}/${month}/${year}`

    }

    return (
        <div style={{
            minHeight: "100vh",
            background: "radial-gradient(900px 500px at 80% 0%, rgba(79,140,255,0.12) 0%, transparent 60%), #11141b",
            color: "#e6e9ef",
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "1rem 2rem", background: "#1a1f2b", borderBottom: "1px solid #2c3444" }}>
                <IconButton onClick={() => routeTo("/home")} sx={{ color: "#8a93a6" }}>
                    <HomeIcon />
                </IconButton>
                <h2 style={{ margin: 0, fontSize: "1.3rem", fontWeight: 700, letterSpacing: "-0.3px" }}>Meeting history</h2>
            </div>

            <div style={{ maxWidth: "720px", margin: "0 auto", padding: "2rem" }}>
                {
                    (meetings.length !== 0) ? meetings.slice().reverse().map((e, i) => {
                        return (
                            <Card key={i} variant="outlined" sx={{ mb: 1.5, background: "#1a1f2b", border: "1px solid #2c3444", borderRadius: "14px", transition: "border-color .15s", "&:hover": { borderColor: "#4f8cff" } }}>
                                <CardContent sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", "&:last-child": { pb: 2 } }}>
                                    <div>
                                        <Typography sx={{ fontSize: 17, fontWeight: 600, color: "#e6e9ef", mb: 0.5 }}>
                                            {e.meetingCode}
                                        </Typography>
                                        <Typography sx={{ fontSize: 13, color: "#8a93a6" }}>
                                            {formatDate(e.date)}
                                        </Typography>
                                    </div>
                                    <Button
                                        onClick={() => routeTo(`/${e.meetingCode}`)}
                                        variant="outlined"
                                        sx={{ textTransform: "none", borderColor: "#2c3444", color: "#4f8cff", borderRadius: "8px", "&:hover": { borderColor: "#4f8cff", background: "#232a39" } }}
                                    >
                                        Rejoin
                                    </Button>
                                </CardContent>
                            </Card>
                        )
                    }) : (
                        <div style={{ textAlign: "center", marginTop: "4rem", color: "#8a93a6" }}>
                            <p style={{ fontSize: "1.05rem" }}>No meetings yet</p>
                            <p style={{ fontSize: "0.9rem" }}>Meetings you join will show up here.</p>
                        </div>
                    )
                }
            </div>

        </div>
    )
}
