const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const app = express();

// Fallback URL until the Python script sends the first ping
let activePinggyUrl = "https://pinggy.io"; 

// Change this to a secure, random string!
const SECRET_TOKEN = process.env.SECRET_TOKEN || "my-super-secret-password-123"; 

// 1. The Updater Route (Must be ABOVE the proxy)
app.post('/update-url', express.json(), (req, res) => {
    const { url, token } = req.body;
    
    if (token !== SECRET_TOKEN) {
        return res.status(403).send("Unauthorized!");
    }

    if (url) {
        activePinggyUrl = url;
        console.log("Internal Proxy switched to new Pinggy URL:", activePinggyUrl);
        res.send("Proxy successfully updated!");
    } else {
        res.status(400).send("No URL provided.");
    }
});

// 2. The Invisible Reverse Proxy
app.use('/', (req, res, next) => {
    createProxyMiddleware({
        target: activePinggyUrl,
        changeOrigin: true,
        ws: true, // Supports WebSockets (Django Channels)
        logLevel: 'error',
        router: () => activePinggyUrl // Always route to the latest URL
    })(req, res, next);
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log(`Proxy bot running on port ${PORT}`));
