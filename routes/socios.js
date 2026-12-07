const router = require('express').Router();
const supabase = require('../config/supabase');
const { getDb } = require('../config/mongo');

const fail = (res, error, code = 400) => res.status(code).json({ error: error.message });

// READ
router.get('/', async(req, res) => {
    const { data, error } = await supabase.from('socios').select('*').order('id');
    if (error) return fail(res, error, 500);
    res.json(data);
});

// CREATE
router.post('/', async(req, res) => {
    const { nombre, email, telefono } = req.body;
    if (!nombre || !email) return res.status(400).json({ error: 'nombre y email son obligatorios' });
    const { data, error } = await supabase
        .from('socios').insert({ nombre, email, telefono }).select().single();
    if (error) return fail(res, error);
    res.status(201).json(data);
});

// UPDATE
router.put('/:id', async(req, res) => {
    const { nombre, email, telefono, activo } = req.body;
    const { data, error } = await supabase
        .from('socios').update({ nombre, email, telefono, activo })
        .eq('id', req.params.id).select().single();
    if (error) return fail(res, error);
    res.json(data);
});

// DELETE (borra el socio en Supabase y sus datos huérfanos en MongoDB)
router.delete('/:id', async(req, res) => {
    const id = Number(req.params.id);
    const { error } = await supabase.from('socios').delete().eq('id', id);
    if (error) return fail(res, error);
    const db = getDb();
    await db.collection('rutinas').deleteMany({ socio_id: id });
    await db.collection('entrenamientos').deleteMany({ socio_id: id });
    res.json({ ok: true });
});

module.exports = router;