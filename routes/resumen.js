const router = require('express').Router();
const supabase = require('../config/supabase');
const { getDb } = require('../config/mongo');

router.get('/:id', async(req, res) => {
    const id = Number(req.params.id);

    // 1) Datos relacionales desde Supabase
    const { data: socio } = await supabase.from('socios').select('*').eq('id', id).maybeSingle();
    if (!socio) return res.status(404).json({ error: 'Socio no encontrado' });

    const { data: pagos } = await supabase
        .from('pagos').select('*').eq('socio_id', id).order('fecha_pago', { ascending: false });

    // 2) Datos flexibles desde MongoDB
    const db = getDb();
    const [rutinas, entrenamientos] = await Promise.all([
        db.collection('rutinas').find({ socio_id: id }).toArray(),
        db.collection('entrenamientos').find({ socio_id: id }).sort({ fecha: -1 }).toArray()
    ]);

    // 3) Se combinan en una sola respuesta
    const total_pagado = pagos.reduce((s, p) => s + Number(p.monto), 0);
    const total_minutos = entrenamientos.reduce((s, e) => s + (Number(e.duracion_min) || 0), 0);

    res.json({
        origen: { supabase: ['socios', 'pagos'], mongodb: ['rutinas', 'entrenamientos'] },
        socio,
        pagos,
        total_pagado,
        rutinas,
        entrenamientos,
        total_minutos
    });
});

module.exports = router;