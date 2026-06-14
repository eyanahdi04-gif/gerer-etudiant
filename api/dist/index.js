"use strict";
//backend gestion des eleves
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fastify_1 = __importDefault(require("fastify"));
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
//instance de l'application Fastify
const app = (0, fastify_1.default)();
const db = new better_sqlite3_1.default("eleves.db");
//base de données
db.exec(`
  CREATE TABLE IF NOT EXISTS eleves (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL,
    prenom TEXT NOT NULL,
    classe TEXT NOT NULL,
    matiere TEXT NOT NULL,
    note REAL NOT NULL
  )
`);
//ajoute entete http a la reponse
app.addHook("onRequest", async (request, reply) => {
    //j accepte les requetes de partout
    reply.header("Access-Control-Allow-Origin", "*");
    //methodes autorisees
    reply.header("Access-Control-Allow-Methods", "GET, POST, DELETE, PATCH, OPTIONS");
    reply.header("Access-Control-Allow-Headers", "Content-Type");
});
//repond ok a requete de verification
app.options("/*", async (request, reply) => {
    reply.send();
});
//// ROUTES ///////
//point contact
app.get("/ping", async (request, reply) => {
    return { message: "pong" };
});
// GET /eleves — retourne tous les eleves
app.get("/eleves", async (request, reply) => {
    const eleves = db.prepare("SELECT * FROM eleves").all();
    return eleves;
});
// POST /eleves — ajouter un eleve
app.post("/eleves", async (request, reply) => {
    const body = request.body;
    //verification champs non vides
    if (!body.nom || !body.prenom || !body.classe || !body.matiere || body.note === undefined) {
        reply.code(400);
        return { error: "Tous les champs sont obligatoires" };
    }
    //verification note entre 0 et 20
    if (body.note < 0 || body.note > 20) {
        reply.code(400);
        return { error: "La note doit etre entre 0 et 20" };
    }
    const result = db
        .prepare("INSERT INTO eleves (nom, prenom, classe, matiere, note) VALUES (?, ?, ?, ?, ?)")
        .run(body.nom.trim(), body.prenom.trim(), body.classe.trim(), body.matiere.trim(), body.note);
    const newEleve = db
        .prepare("SELECT * FROM eleves WHERE id = ?")
        .get(result.lastInsertRowid);
    reply.code(201);
    return newEleve;
});
// DELETE /eleves/:id — supprimer un eleve
app.delete("/eleves/:id", async (request, reply) => {
    const { id } = request.params;
    const eleve = db
        .prepare("SELECT * FROM eleves WHERE id = ?")
        .get(Number(id));
    if (!eleve) {
        reply.code(404);
        return { error: "Eleve introuvable" };
    }
    db.prepare("DELETE FROM eleves WHERE id = ?").run(Number(id));
    return { message: "Eleve supprimé" };
});
// PATCH /eleves/:id — modifier un eleve
app.patch("/eleves/:id", async (request, reply) => {
    const { id } = request.params;
    const body = request.body;
    const eleve = db
        .prepare("SELECT * FROM eleves WHERE id = ?")
        .get(Number(id));
    if (!eleve) {
        reply.code(404);
        return { error: "Eleve introuvable" };
    }
    //verification note entre 0 et 20
    if (body.note < 0 || body.note > 20) {
        reply.code(400);
        return { error: "La note doit etre entre 0 et 20" };
    }
    db.prepare(`
    UPDATE eleves
    SET nom = ?, prenom = ?, classe = ?, matiere = ?, note = ?
    WHERE id = ?
  `).run(body.nom.trim(), body.prenom.trim(), body.classe.trim(), body.matiere.trim(), body.note, Number(id));
    const updated = db
        .prepare("SELECT * FROM eleves WHERE id = ?")
        .get(Number(id));
    return updated;
});
// DÉMARRAGE — toujours en dernier !
app.listen({ port: 3000 }, (err, address) => {
    if (err) {
        console.error(err);
        process.exit(1);
    }
    console.log(`Serveur démarré sur ${address}`);
});
