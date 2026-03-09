const express = require('express');
const app = express();

const PORT = 3000;

app.get('/', (req, res) => {
    res.json({ message: "Microservicio Maestría funcionando" });
});

app.get('/health', (req, res) => {
    res.send("OK");
});

app.listen(PORT, () => {
    console.log(`Running on port ${PORT}`);
});