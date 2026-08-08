console.log("🔥 SERVER ACTUAL CARGADO");

const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: "FabryGameplay@gmail.com",
        pass: "fabrizio0"
    }
});

const bcrypt = require("bcrypt");

const crypto = require("crypto");

const db = require("./db");

const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));
const express = require("express");

const app = express();
app.use(express.json());
app.use(express.static("public"));

app.get("/api/test", (req, res) => {
    res.json({ message: "Server running" });
});

app.get("/api/search", async (req, res) => {
    try {
        const q = req.query.q?.trim();
        if (!q) return res.json([]);

        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=5`;

        const response = await fetch(url, {
            headers: {
                "User-Agent": "PetWatchApp/1.0"
            }
        });

        const data = await response.json();

        if (!Array.isArray(data)) return res.json([]);

        res.json(data);

    } catch (err) {
        console.error(err);
        res.json([]);
    }
});

app.get("/api/real-places", async (req, res) => {
    try {
        const { lat, lng } = req.query;

        // fallback si no se manda ubicación
        const latitude = lat || -7.1617;
        const longitude = lng || -78.5128;

        const query = `
        [out:json];
        (
          node["amenity"="veterinary"](around:5000,${latitude},${longitude});
          node["amenity"="animal_shelter"](around:5000,${latitude},${longitude});
          node["amenity"="police"](around:5000,${latitude},${longitude});
          node["amenity"="fire_station"](around:5000,${latitude},${longitude});
          node["amenity"="hospital"](around:5000,${latitude},${longitude});
        );
        out;
        `;

        const response = await fetch("https://overpass-api.de/api/interpreter", {
            method: "POST",
            body: query
        });

        const text = await response.text();

        console.log("OVERPASS RESPONSE:");
        console.log(text);

        try {

            const json = JSON.parse(text);

            const places = json.elements.map(el => ({
                name: el.tags?.name || "Sin nombre",
                lat: el.lat,
                lng: el.lon,
                type: el.tags?.amenity
            }));

            res.json(places);

        } catch (err) {

            console.error("No vino JSON");
            res.status(500).json({
                error: text
            });

        }

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Error getting real places" });
    }
});

app.post("/api/report", (req, res) => {
    const { lat, lng, description } = req.body;

    console.log("New Pet:", lat, lng, description);

    res.json({ status: "ok" });
});

app.get("/api/news", async (req, res) => {
    try {
        const response = await fetch("https://gnews.io/api/v4/search?q=animales&lang=es&token=TU_API_KEY");
        const text = await response.text();

        let data;
        try {
            data = JSON.parse(text);
        } catch {
            console.log("NOT JSON RESPONSE:", text);
            return res.json([]);
        }

        res.json(data.articles);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "News fetch failed" });
    }
});

app.post("/api/register", async (req, res) => {
    const { name, email, password } = req.body;

    const upnRegex = /^[a-z0-9._%+-]+@upn\.pe$/i;

    if (!upnRegex.test(email)) {
        return res.status(400).json({
            ok: false,
            message: "Solo correos UPN"
        });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        const sql = "INSERT INTO users (name, email, password) VALUES (?, ?, ?)";

        db.query(sql, [name, email, hashedPassword], (err) => {
            if (err) {
                if (err.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({
                        ok: false,
                        message: "Ese correo ya está registrado"
                    });
                }

                return res.status(500).json({
                    ok: false,
                    message: "Error en base de datos"
                });
            }

            res.json({ ok: true, name });
        });

    } catch (e) {
        return res.status(500).json({ ok: false });
    }
});

app.post("/api/login", (req, res) => {
    const { email, password } = req.body;

    const sql = "SELECT * FROM users WHERE email = ?";

    db.query(sql, [email], async (err, results) => {

        if (err) return res.status(500).json({ ok: false });

        if (results.length === 0) {
            return res.status(400).json({
                ok: false,
                message: "User not found"
            });
        }

        const user = results[0];

        const match = await bcrypt.compare(password, user.password);

        if (!match) {
            return res.status(400).json({
                ok: false,
                message: "Wrong password"
            });
        }

        res.json({
            ok: true,
            name: user.name,
            email: user.email
        });
    });
});

app.listen(4000, () => {
    console.log("http://localhost:4000");
});

app.get("/api/zone", (req, res) => {
    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);

    res.json({
        lat,
        lng,
        radius: 800,
        routes: [
            [[lat, lng], [lat + 0.003, lng + 0.002]],
            [[lat, lng], [lat - 0.003, lng + 0.003]],
            [[lat, lng], [lat + 0.002, lng - 0.003]]
        ]
    });
});

app.delete("/api/delete-account", (req, res) => {
    const { email } = req.body;

    const sql = "DELETE FROM users WHERE email = ?";

    db.query(sql, [email], (err, result) => {
        if (err) {
            return res.status(500).json({ ok: false, message: "DB error" });
        }

        res.json({
            ok: true,
            deleted: result.affectedRows > 0
        });
    });
});

app.post("/api/request-reset", (req, res) => {
    const { email } = req.body;

    const sql = "SELECT * FROM users WHERE email = ?";

    db.query(sql, [email], (err, results) => {
        if (err) return res.status(500).json({ ok: false });

        if (results.length === 0) {
            return res.json({ ok: true });
        }

        const token = crypto.randomBytes(32).toString("hex");
        const expiresAt = new Date(Date.now() + 1000 * 60 * 30);

        const insert = `
            INSERT INTO password_resets (email, token, expires_at)
            VALUES (?, ?, ?)
        `;

        db.query(insert, [email, token, expiresAt], (err2) => {
            if (err2) return res.status(500).json({ ok: false });

            const link = `http://localhost:4000/reset-password.html?token=${token}`;

            transporter.sendMail({
                from: "tu_correo@gmail.com",
                to: email,
                subject: "Reset Password",
                html: `<a href="${link}">Reset password</a>`
            });

            res.json({ ok: true });
        });
    });
});

app.get("/api/validate-token", (req, res) => {
    const { token } = req.query;

    const sql = `
        SELECT * FROM password_resets
        WHERE token = ? AND expires_at > NOW()
    `;

    db.query(sql, [token], (err, results) => {
        if (err) return res.status(500).json({ ok: false });

        if (results.length === 0) {
            return res.status(400).json({ ok: false, message: "Token inválido o expirado" });
        }

        res.json({ ok: true, email: results[0].email });
    });
});

app.post("/api/reset-password", async (req, res) => {
    const { token, password } = req.body;

    const sql = `
        SELECT * FROM password_resets
        WHERE token = ? AND expires_at > NOW()
    `;

    db.query(sql, [token], async (err, results) => {
        if (err) return res.status(500).json({ ok: false });

        if (results.length === 0) {
            return res.status(400).json({ ok: false, message: "Token inválido" });
        }

        const email = results[0].email;
        const hashed = await bcrypt.hash(password, 10);

        const update = "UPDATE users SET password = ? WHERE email = ?";
        db.query(update, [hashed, email]);

        const deleteToken = "DELETE FROM password_resets WHERE token = ?";
        db.query(deleteToken, [token]);

        res.json({ ok: true });
    });
});

app.get("/api/map-media", (req, res) => {
    const { lat, lng } = req.query;

    const sql = `
        SELECT * FROM map_media
        WHERE (ABS(lat - ?) < 0.01 AND ABS(lng - ?) < 0.01)
    `;

    db.query(sql, [lat, lng], (err, results) => {
        if (err) return res.status(500).json([]);
        res.json(results);
    });
});

const multer = require("multer");

const storage = multer.diskStorage({
    destination: "public/uploads",
    filename: (req, file, cb) => {
        cb(null, Date.now() + "-" + file.originalname);
    }
});

const upload = multer({ storage });

app.post("/api/map-media",(req,res)=>{

    const {lat,lng,file_url,type}=req.body;

    const sql=`
        INSERT INTO map_media
        (lat,lng,file_url,type)
        VALUES (?,?,?,?)
    `;

    db.query(sql, [lat, lng, file_url, type], (err, result) => {

        if (err) {
            console.error("MYSQL ERROR:");
            console.error(err);
            return res.status(500).json(err);
        }

        console.log("INSERT OK");
        console.log(result);

        res.json({ ok: true });

    });

});

app.post("/api/upload-file", upload.single("file"), (req, res)=> {
    res.json({
        url:`/uploads/${req.file.filename}`
    });
});

app.post("/api/conversation", (req, res) => {

    const { me, other } = req.body;

    const sql = `
        SELECT *
        FROM conversations
        WHERE
        (user1_email = ? AND user2_email = ?)
        OR
        (user1_email = ? AND user2_email = ?)
    `;

    db.query(
        sql,
        [me, other, other, me],
        (err, results) => {

            if (err)
                return res.status(500).json({ ok:false });

            if (results.length > 0) {
                return res.json({
                    ok:true,
                    conversationId:results[0].id
                });
            }

            const insert = `
                INSERT INTO conversations
                (user1_email,user2_email)
                VALUES(?,?)
            `;

            db.query(insert,[me,other],(err2,result)=>{

                if(err2)
                    return res.status(500).json({ok:false});

                res.json({
                    ok:true,
                    conversationId:result.insertId
                });

            });

        }
    );

});

app.post("/api/messages",(req,res)=>{

    const {
        conversationId,
        sender,
        message
    } = req.body;

    const sql = `
        INSERT INTO messages
        (conversation_id,sender_email,message)
        VALUES(?,?,?)
    `;

    db.query(
        sql,
        [conversationId,sender,message],
        err=>{

            if(err)
                return res.status(500).json({ok:false});

            res.json({ok:true});

        });

});

app.get("/api/messages/:id",(req,res)=>{

    const sql=`
        SELECT *
        FROM messages
        WHERE conversation_id=?
        ORDER BY created_at
    `;

    db.query(
        sql,
        [req.params.id],
        (err,results)=>{

            if(err)
                return res.status(500).json([]);

            res.json(results);

        });

});