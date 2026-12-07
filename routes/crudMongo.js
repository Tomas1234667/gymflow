const express = require('express');
const { ObjectId } = require('mongodb');
const { getDb } = require('../config/mongo');
const supabase = require('../config/supabase');

module.exports = function crudMongo(nombreColeccion) {
    const router = express.Router();
    const col = () => getDb().collection(nombreColeccion);

    // READ
    router.get('/', async(req, res) => {
        const filtro = req.query.socio_id ? { socio_id: Number(req.query.socio_id) } : {};
        res.json(await col().find(filtro).sort({ creado: -1 }).toArray());
    });

    // CREATE
    router.post('/', async(req, res) => {
        const socio_id = Number(req.body.socio_id);
        if (!socio_id) return res.status(400).json({ error: 'socio_id es obligatorio' });

        const { data } = await supabase.from('socios').select('id').eq('id', socio_id).maybeSingle();
        if (!data) return res.status(404).json({ error: 'El socio no existe en Supabase' });

        const doc = {...req.body, socio_id, creado: new Date() };
        delete doc._id;
        const r = await col().insertOne(doc);
        res.status(201).json({...doc, _id: r.insertedId });
    });

    // UPDATE
    router.put('/:id', async(req, res) => {
        const cambios = {...req.body };
        delete cambios._id;
        const actualizado = await col().findOneAndUpdate({ _id: new ObjectId(req.params.id) }, { $set: cambios }, { returnDocument: 'after' });
        if (!actualizado) return res.status(404).json({ error: 'No encontrado' });
        res.json(actualizado);
    });

    // DELETE
    router.delete('/:id', async(req, res) => {
        const r = await col().deleteOne({ _id: new ObjectId(req.params.id) });
        if (r.deletedCount === 0) return res.status(404).json({ error: 'No encontrado' });
        res.json({ ok: true });
    });

    return router;
};