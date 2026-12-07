require('dotenv').config(); // SIEMPRE primero: carga las variables de entorno

const express = require('express');
const path = require('path');
const { connectMongo, getDb } = require('./config/mongo');
const supabase = require('./config/supabase');
const crudMongo = require('./routes/crudMongo');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/socios', require('./routes/socios'));
app.use('/api/pagos', require('./routes/pagos'));
app.use('/api/rutinas', crudMongo('rutinas'));
app.use('/api/entrenamientos', crudMongo('entrenamientos'));
app.use('/api/resumen', require('./routes/resumen'));

// Endpoint para demostrar que ambas conexiones están vivas
app.get('/api/health', async(req, res) => {
    const estado = {};
    try { await getDb().command({ ping: 1 });
        estado.mongodb = 'ok'; } catch (e) { estado.mongodb = 'error: ' + e.message; }
    const { error } = await supabase.from('socios').select('id', { head: true, count: 'exact' });
    estado.supabase = error ? 'error: ' + error.message : 'ok';
    res.json(estado);
});

app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: err.message });
});

const PORT = process.env.PORT || 3000;
connectMongo()
    .then(() => app.listen(PORT, () => console.log(`✅ Servidor en http://localhost:${PORT}`)))
    .catch((e) => { console.error('❌ Error de conexión:', e.message);
        process.exit(1); });