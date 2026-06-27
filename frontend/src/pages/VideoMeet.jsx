import React, { useEffect, useRef, useState } from 'react'
import io from "socket.io-client";
import { Badge, IconButton, TextField } from '@mui/material';
import { Button } from '@mui/material';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff'
import styles from "../styles/videoComponent.module.css";
import CallEndIcon from '@mui/icons-material/CallEnd'
import MicIcon from '@mui/icons-material/Mic'
import MicOffIcon from '@mui/icons-material/MicOff'
import ScreenShareIcon from '@mui/icons-material/ScreenShare';
import StopScreenShareIcon from '@mui/icons-material/StopScreenShare'
import ChatIcon from '@mui/icons-material/Chat'
import server from '../environment';

const server_url = server;

var connections = {};

const iceServers = [
    { urls: "stun:stun.l.google.com:19302" },
];

if (process.env.REACT_APP_TURN_URL) {
    iceServers.push({
        urls: process.env.REACT_APP_TURN_URL,
        username: process.env.REACT_APP_TURN_USERNAME,
        credential: process.env.REACT_APP_TURN_CREDENTIAL,
    });
}

const peerConfigConnections = {
    iceServers,
};

export default function VideoMeetComponent() {

    var socketRef = useRef();
    let socketIdRef = useRef();

    let localVideoref = useRef();

    let [videoAvailable, setVideoAvailable] = useState(true);

    let [audioAvailable, setAudioAvailable] = useState(true);

    let [video, setVideo] = useState(true);

    let [audio, setAudio] = useState(true);

    let [screen, setScreen] = useState();

    let [showModal, setModal] = useState(true);

    const showModalRef = useRef(true);
    useEffect(() => { showModalRef.current = showModal; }, [showModal]);

    let [screenAvailable, setScreenAvailable] = useState();

    let [messages, setMessages] = useState([])

    let [message, setMessage] = useState("");

    let [newMessages, setNewMessages] = useState(0);

    let [askForUsername, setAskForUsername] = useState(true);

    let [username, setUsername] = useState("");

    const videoRef = useRef([])

    let [videos, setVideos] = useState([])

    let [pinned, setPinned] = useState(null)

    const nameChipStyle = {
        position: "absolute", bottom: "10px", left: "10px",
        background: "rgba(12,15,21,0.7)", color: "#e6e9ef",
        fontSize: "12px", fontWeight: 600, padding: "3px 10px",
        borderRadius: "8px", backdropFilter: "blur(4px)", pointerEvents: "none",
    };
    const pinBadgeStyle = {
        position: "absolute", top: "10px", right: "10px",
        background: "rgba(79,140,255,0.9)", color: "#fff",
        fontSize: "11px", fontWeight: 600, padding: "3px 8px",
        borderRadius: "8px", pointerEvents: "none",
    };

    // TODO
    // if(isChrome() === false) {


    // }

    useEffect(() => {
        console.log("HELLO")
        getPermissions();

    }, [])

    let getDislayMedia = () => {
        if (screen) {
            if (navigator.mediaDevices.getDisplayMedia) {
                navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
                    .then(getDislayMediaSuccess)
                    .then((stream) => { })
                    .catch((e) => console.log(e))
            }
        }
    }

    const getPermissions = async () => {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            console.log("getUserMedia unavailable (insecure origin or unsupported browser)");
            return;
        }

        setScreenAvailable(!!navigator.mediaDevices.getDisplayMedia);

        let stream = null;
        try {
            stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            setVideoAvailable(true);
            setAudioAvailable(true);
        } catch (e) {
            console.log("Combined getUserMedia failed, trying fallbacks:", e);
            try {
                stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                setVideoAvailable(false);
                setAudioAvailable(true);
            } catch (e2) {
                try {
                    stream = await navigator.mediaDevices.getUserMedia({ video: true });
                    setVideoAvailable(true);
                    setAudioAvailable(false);
                } catch (e3) {
                    setVideoAvailable(false);
                    setAudioAvailable(false);
                    console.log("No camera or mic available:", e3);
                    return;
                }
            }
        }

        window.localStream = stream;
        if (localVideoref.current) {
            localVideoref.current.srcObject = stream;
            localVideoref.current.play().catch(() => {});
        }
    };

    let getMedia = () => {
        setVideo(videoAvailable);
        setAudio(audioAvailable);
        if (!window.localStream || window.localStream.getTracks().length === 0) {
            getUserMedia();
        }
        connectToSocketServer();

    }




    let replaceTracksForAllPeers = (newStream) => {
        for (let id in connections) {
            if (id === socketIdRef.current) continue

            newStream.getTracks().forEach(track => {
                const sender = connections[id].getSenders().find(s => s.track && s.track.kind === track.kind)
                if (sender) {
                    sender.replaceTrack(track)
                } else {
                    connections[id].addTrack(track, newStream)
                }
            })
        }
    }

    let getUserMediaSuccess = (stream) => {
        try {
            window.localStream.getTracks().forEach(track => track.stop())
        } catch (e) { console.log(e) }

        window.localStream = stream
        localVideoref.current.srcObject = stream

        replaceTracksForAllPeers(stream)

        stream.getTracks().forEach(track => track.onended = () => {
            setVideo(false);
            setAudio(false);

            try {
                let tracks = localVideoref.current.srcObject.getTracks()
                tracks.forEach(track => track.stop())
            } catch (e) { console.log(e) }

            let blackSilence = (...args) => new MediaStream([black(...args), silence()])
            window.localStream = blackSilence()
            localVideoref.current.srcObject = window.localStream

            replaceTracksForAllPeers(window.localStream)
        })
    }

    let getUserMedia = () => {
        if (videoAvailable || audioAvailable) {
            navigator.mediaDevices.getUserMedia({ video: videoAvailable, audio: audioAvailable })
                .then(getUserMediaSuccess)
                .then((stream) => { })
                .catch((e) => console.log(e))
        } else {
            try {
                let tracks = localVideoref.current.srcObject.getTracks()
                tracks.forEach(track => track.stop())
            } catch (e) { }
        }
    }





    let getDislayMediaSuccess = (stream) => {
        console.log("HERE")
        try {
            window.localStream.getTracks().forEach(track => track.stop())
        } catch (e) { console.log(e) }

        window.localStream = stream
        localVideoref.current.srcObject = stream

        replaceTracksForAllPeers(stream)

        stream.getTracks().forEach(track => track.onended = () => {
            setScreen(false)

            try {
                let tracks = localVideoref.current.srcObject.getTracks()
                tracks.forEach(track => track.stop())
            } catch (e) { console.log(e) }

            let blackSilence = (...args) => new MediaStream([black(...args), silence()])
            window.localStream = blackSilence()
            localVideoref.current.srcObject = window.localStream

            getUserMedia()

        })
    }

    let gotMessageFromServer = (fromId, message) => {
        var signal = JSON.parse(message)

        if (fromId !== socketIdRef.current) {
            if (signal.sdp) {
                connections[fromId].setRemoteDescription(new RTCSessionDescription(signal.sdp)).then(() => {
                    if (signal.sdp.type === 'offer') {
                        connections[fromId].createAnswer().then((description) => {
                            connections[fromId].setLocalDescription(description).then(() => {
                                socketRef.current.emit('signal', fromId, JSON.stringify({ 'sdp': connections[fromId].localDescription }))
                            }).catch(e => console.log(e))
                        }).catch(e => console.log(e))
                    }
                }).catch(e => console.log(e))
            }

            if (signal.ice) {
                connections[fromId].addIceCandidate(new RTCIceCandidate(signal.ice)).catch(e => console.log(e))
            }
        }
    }




    let connectToSocketServer = () => {
        socketRef.current = io.connect(server_url, { secure: false })

        socketRef.current.on('signal', gotMessageFromServer)

        socketRef.current.on('connect', () => {
            socketRef.current.emit('join-call', window.location.href, username)
            socketIdRef.current = socketRef.current.id

            socketRef.current.on('chat-message', addMessage)

            socketRef.current.on('system-message', (text) => {
                setMessages((prev) => [...prev, { sender: null, data: text, system: true }])
            })

            socketRef.current.on('user-left', (id) => {
                if (connections[id]) {
                    try { connections[id].close() } catch (e) { }
                    delete connections[id]
                }

                videoRef.current = videoRef.current.filter((video) => video.socketId !== id)
                setVideos((videos) => videos.filter((video) => video.socketId !== id))
                setPinned((p) => (p === id ? null : p))
            })

            socketRef.current.on('user-joined', (id, clients) => {
                clients.forEach((socketListId) => {

                    if (connections[socketListId]) return;

                    connections[socketListId] = new RTCPeerConnection(peerConfigConnections)
                    connections[socketListId].onicecandidate = function (event) {
                        if (event.candidate != null) {
                            socketRef.current.emit('signal', socketListId, JSON.stringify({ 'ice': event.candidate }))
                        }
                    }

                    connections[socketListId].ontrack = (event) => {
                        const remoteStream = event.streams[0];
                        console.log("ONTRACK from: ", socketListId, "kind:", event.track.kind);

                        let videoExists = videoRef.current.find(video => video.socketId === socketListId);

                        if (videoExists) {
                            setVideos(videos => {
                                const updatedVideos = videos.map(video =>
                                    video.socketId === socketListId ? { ...video, stream: remoteStream } : video
                                );
                                videoRef.current = updatedVideos;
                                return updatedVideos;
                            });
                        } else {
                            let newVideo = {
                                socketId: socketListId,
                                stream: remoteStream,
                                autoplay: true,
                                playsinline: true
                            };

                            setVideos(videos => {
                                if (videos.some(v => v.socketId === socketListId)) {
                                    return videos.map(v => v.socketId === socketListId ? { ...v, stream: remoteStream } : v);
                                }
                                const updatedVideos = [...videos, newVideo];
                                videoRef.current = updatedVideos;
                                return updatedVideos;
                            });
                        }
                    };


                    if (window.localStream === undefined || window.localStream === null) {
                        let blackSilence = (...args) => new MediaStream([black(...args), silence()])
                        window.localStream = blackSilence()
                    }
                    window.localStream.getTracks().forEach(track => {
                        connections[socketListId].addTrack(track, window.localStream)
                    })
                })

                if (id === socketIdRef.current) {
                    for (let id2 in connections) {
                        if (id2 === socketIdRef.current) continue

                        connections[id2].createOffer().then((description) => {
                            connections[id2].setLocalDescription(description)
                                .then(() => {
                                    socketRef.current.emit('signal', id2, JSON.stringify({ 'sdp': connections[id2].localDescription }))
                                })
                                .catch(e => console.log(e))
                        })
                    }
                }
            })
        })
    }

    let silence = () => {
        let ctx = new AudioContext()
        let oscillator = ctx.createOscillator()
        let dst = oscillator.connect(ctx.createMediaStreamDestination())
        oscillator.start()
        ctx.resume()
        return Object.assign(dst.stream.getAudioTracks()[0], { enabled: false })
    }
    let black = ({ width = 640, height = 480 } = {}) => {
        let canvas = Object.assign(document.createElement("canvas"), { width, height })
        canvas.getContext('2d').fillRect(0, 0, width, height)
        let stream = canvas.captureStream()
        return Object.assign(stream.getVideoTracks()[0], { enabled: false })
    }

    let handleVideo = () => {
        const next = !video;
        setVideo(next);
        try {
            window.localStream.getVideoTracks().forEach(t => { t.enabled = next; });
        } catch (e) { console.log(e); }
    }
    let handleAudio = () => {
        const next = !audio;
        setAudio(next);
        try {
            window.localStream.getAudioTracks().forEach(t => { t.enabled = next; });
        } catch (e) { console.log(e); }
    }

    useEffect(() => {
        if (screen !== undefined) {
            getDislayMedia();
        }
    }, [screen])
    let handleScreen = () => {
        setScreen(!screen);
    }

    let handleEndCall = () => {
        try {
            let tracks = localVideoref.current.srcObject.getTracks()
            tracks.forEach(track => track.stop())
        } catch (e) { }
        sessionStorage.removeItem("meet-username-" + window.location.pathname);
        window.location.href = "/"
    }

    let toggleChat = () => {
        setModal((open) => {
            const next = !open;
            if (next) setNewMessages(0);
            return next;
        });
    }

    let openChat = () => {
        setModal(true);
        setNewMessages(0);
    }
    let closeChat = () => {
        setModal(false);
    }
    let handleMessage = (e) => {
        setMessage(e.target.value);
    }

    const addMessage = (data, sender, socketIdSender) => {
        setMessages((prevMessages) => [
            ...prevMessages,
            { sender: sender, data: data }
        ]);
        if (socketIdSender !== socketIdRef.current && !showModalRef.current) {
            setNewMessages((prevNewMessages) => prevNewMessages + 1);
        }
    };



    let sendMessage = () => {
        console.log(socketRef.current);
        socketRef.current.emit('chat-message', message, username)
        setMessage("");

        // this.setState({ message: "", sender: username })
    }

    
    let connect = () => {
        if (username) {
            sessionStorage.setItem("meet-username-" + window.location.pathname, username);
        }
        setAskForUsername(false);
        getMedia();
    }

    useEffect(() => {
        const saved = sessionStorage.getItem("meet-username-" + window.location.pathname);
        if (saved) {
            setUsername(saved);
            const t = setTimeout(() => {
                setAskForUsername(false);
                getMedia();
            }, 800);
            return () => clearTimeout(t);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (askForUsername === false) {
            const attach = () => {
                if (localVideoref.current && window.localStream) {
                    if (localVideoref.current.srcObject !== window.localStream) {
                        localVideoref.current.srcObject = window.localStream;
                    }
                    localVideoref.current.play().catch(() => {});
                }
            };
            attach();
            const t = setInterval(attach, 500);
            const stop = setTimeout(() => clearInterval(t), 5000);
            return () => { clearInterval(t); clearTimeout(stop); };
        }
    }, [askForUsername]);


    return (
        <div>

            {askForUsername === true ?

                <div style={{
                    minHeight: "100vh",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "radial-gradient(1200px 600px at 50% -10%, #182032 0%, transparent 60%), #11141b",
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    padding: "24px",
                }}>
                    <div style={{
                        display: "flex",
                        gap: "32px",
                        alignItems: "center",
                        flexWrap: "wrap",
                        justifyContent: "center",
                        background: "#1a1f2b",
                        border: "1px solid #2c3444",
                        borderRadius: "20px",
                        padding: "32px",
                        boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
                        maxWidth: "900px",
                    }}>
                        <div style={{ position: "relative" }}>
                            <video
                                ref={ref => {
                                    localVideoref.current = ref;
                                    if (ref && window.localStream && ref.srcObject !== window.localStream) {
                                        ref.srcObject = window.localStream;
                                        ref.play().catch(() => {});
                                    }
                                }}
                                autoPlay
                                muted
                                playsInline
                                style={{ width: "420px", maxWidth: "100%", aspectRatio: "16/9", objectFit: "cover", background: "#0c0f15", borderRadius: "16px", border: "1px solid #2c3444" }}
                            ></video>
                        </div>

                        <div style={{ minWidth: "260px", color: "#e6e9ef" }}>
                            <h2 style={{ margin: "0 0 6px", fontSize: "24px", fontWeight: 600 }}>Ready to join?</h2>
                            <p style={{ margin: "0 0 22px", color: "#8a93a6", fontSize: "14px" }}>
                                Set your name, then connect to the meeting.
                            </p>

                            <TextField
                                fullWidth
                                id="outlined-basic"
                                label="Your name"
                                value={username}
                                onChange={e => setUsername(e.target.value)}
                                variant="outlined"
                                sx={{
                                    mb: 2,
                                    input: { color: "#e6e9ef" },
                                    label: { color: "#8a93a6" },
                                    "& .MuiOutlinedInput-notchedOutline": { borderColor: "#2c3444" },
                                    "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#4f8cff" },
                                }}
                            />
                            <Button
                                fullWidth
                                variant="contained"
                                onClick={connect}
                                sx={{ background: "#4f8cff", textTransform: "none", fontWeight: 600, py: 1.2, borderRadius: "10px", "&:hover": { background: "#3d78e8" } }}
                            >
                                Join meeting
                            </Button>

                            {videoAvailable === false &&
                                <p style={{ color: "#ef4452", maxWidth: "300px", fontSize: "13px", marginTop: "16px", lineHeight: 1.5 }}>
                                    ⚠️ Camera is blocked. Click the camera icon in the address bar → set
                                    Camera to "Allow" → reload. You can still join with audio only.
                                </p>
                            }
                        </div>
                    </div>
                </div> :


                <div className={styles.meetVideoContainer}>

                    {showModal ? <div className={styles.chatRoom}>

                        <div className={styles.chatContainer}>
                            <h1>Chat</h1>

                            <div className={styles.chattingDisplay}>

                                {messages.length !== 0 ? messages.map((item, index) => {

                                    if (item.system) {
                                        return (
                                            <div style={{ margin: "8px 0", textAlign: "center" }} key={index}>
                                                <span style={{ color: "#8a93a6", fontStyle: "italic", fontSize: "12px", background: "#232a39", padding: "3px 10px", borderRadius: "999px" }}>
                                                    {item.data}
                                                </span>
                                            </div>
                                        )
                                    }

                                    const mine = item.sender === username;
                                    return (
                                        <div style={{ margin: "8px 0", display: "flex", flexDirection: "column", alignItems: mine ? "flex-end" : "flex-start" }} key={index}>
                                            <p style={{ margin: "0 0 3px", fontSize: "11px", fontWeight: 600, color: "#8a93a6", letterSpacing: "0.2px" }}>{mine ? "You" : item.sender}</p>
                                            <p style={{
                                                margin: 0,
                                                maxWidth: "85%",
                                                padding: "8px 12px",
                                                borderRadius: mine ? "12px 12px 2px 12px" : "12px 12px 12px 2px",
                                                background: mine ? "#4f8cff" : "#232a39",
                                                color: mine ? "#fff" : "#e6e9ef",
                                                fontSize: "14px",
                                                lineHeight: 1.4,
                                                wordBreak: "break-word",
                                            }}>{item.data}</p>
                                        </div>
                                    )
                                }) : <p style={{ color: "#8a93a6", fontSize: "14px", textAlign: "center", marginTop: "40px" }}>No messages yet</p>}


                            </div>

                            <div className={styles.chattingArea}>
                                <TextField
                                    fullWidth
                                    size="small"
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    onKeyDown={(e) => { if (e.key === "Enter") sendMessage(); }}
                                    id="outlined-basic"
                                    placeholder="Type a message"
                                    variant="outlined"
                                    sx={{
                                        input: { color: "#e6e9ef" },
                                        "& .MuiOutlinedInput-notchedOutline": { borderColor: "#2c3444" },
                                        "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#4f8cff" },
                                        "& .MuiOutlinedInput-root": { borderRadius: "10px" },
                                    }}
                                />
                                <Button variant='contained' onClick={sendMessage} sx={{ background: "#4f8cff", textTransform: "none", borderRadius: "10px", minWidth: "64px", "&:hover": { background: "#3d78e8" } }}>Send</Button>
                            </div>


                        </div>
                    </div> : <></>}


                    <div className={styles.buttonContainers}>
                        <IconButton onClick={handleVideo} title={video ? "Turn camera off" : "Turn camera on"}
                            sx={{ color: "#fff", bgcolor: video ? "#232a39" : "#ef4452 !important" }}>
                            {(video === true) ? <VideocamIcon /> : <VideocamOffIcon />}
                        </IconButton>

                        <IconButton onClick={handleAudio} title={audio ? "Mute" : "Unmute"}
                            sx={{ color: "#fff", bgcolor: audio ? "#232a39" : "#ef4452 !important" }}>
                            {audio === true ? <MicIcon /> : <MicOffIcon />}
                        </IconButton>

                        {screenAvailable === true ?
                            <IconButton onClick={handleScreen} title={screen ? "Stop sharing" : "Share screen"}
                                sx={{ color: "#fff", bgcolor: screen ? "#4f8cff !important" : "#232a39" }}>
                                {screen === true ? <StopScreenShareIcon /> : <ScreenShareIcon />}
                            </IconButton> : <></>}

                        <Badge badgeContent={newMessages} max={999} color='primary'>
                            <IconButton onClick={toggleChat} title="Chat"
                                sx={{ color: "#fff", bgcolor: showModal ? "#4f8cff !important" : "#232a39" }}>
                                <ChatIcon />
                            </IconButton>
                        </Badge>

                        <span style={{ width: "1px", height: "32px", background: "#2c3444", margin: "0 4px" }}></span>
                        <IconButton onClick={handleEndCall} title="Leave call"
                            sx={{ color: "#fff", bgcolor: "#ef4452 !important", "&:hover": { bgcolor: "#d93a48 !important" } }}>
                            <CallEndIcon />
                        </IconButton>

                    </div>


                    <video
                        title="Click to pin/unpin"
                        className={pinned === "local" ? styles.pinnedVideo : styles.meetUserVideo}
                        onClick={() => setPinned(pinned === "local" ? null : "local")}
                        style={{ cursor: "pointer" }}
                        ref={ref => {
                            localVideoref.current = ref;
                            if (ref && window.localStream && ref.srcObject !== window.localStream) {
                                ref.srcObject = window.localStream;
                                ref.play().catch(() => {});
                            }
                        }}
                        autoPlay
                        muted
                        playsInline
                    ></video>
                    <span style={{ ...nameChipStyle, bottom: pinned === "local" ? "auto" : "140px", top: pinned === "local" ? "34px" : "auto", left: pinned === "local" ? "calc(50% - 130px)" : "36px", zIndex: 8 }}>
                        {username || "You"} (You)
                    </span>

                    <div className={styles.conferenceView} style={showModal ? { right: "min(380px, 90vw)" } : {}}>
                        {videos.map((video) => (
                            <div key={video.socketId}>
                                <video
                                    title="Click to pin/unpin"
                                    className={pinned === video.socketId ? styles.pinnedVideo : ""}
                                    onClick={() => setPinned(pinned === video.socketId ? null : video.socketId)}
                                    style={{ cursor: "pointer" }}
                                    data-socket={video.socketId}
                                    ref={ref => {
                                        if (ref && video.stream && ref.srcObject !== video.stream) {
                                            ref.srcObject = video.stream;
                                            ref.play().catch(() => {});
                                        }
                                    }}
                                    autoPlay
                                    playsInline
                                >
                                </video>
                                <span style={nameChipStyle}>Participant</span>
                                {pinned === video.socketId && <span style={pinBadgeStyle}>📌 Pinned</span>}
                            </div>

                        ))}

                    </div>

                </div>

            }

        </div>
    )
}
