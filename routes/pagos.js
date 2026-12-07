const router = require('express').Router();
const supabase = require('../config/supabase');

const fail = (res, error, code = 400) => res.status(code).json({ error: error.message });

router.get('/', async(req, res) => {
    let q = supabase.from('pagos').select('*').order('id');
    if (req.query.socio_id) q = q.eq('socio_id', req.query.socio_id);
    const { data, error } = await q;
    if (error) return fail(res, error, 500);
    res.json(data);
});

router.post('/', async(req, res) => {
    const { socio_id, monto, concepto, metodo } = req.body;
    if (!socio_id || !monto) return res.status(400).json({ error: 'socio_id y monto son obligatorios' });
    const { data, error } = await supabase
        .from('pagos').insert({ socio_id, monto, concepto, metodo }).select().single();
    if (error) return fail(res, error);
    res.status(201).json(data);
});

router.put('/:id', async(req, res) => {
    const { socio_id, monto, concepto, metodo } = req.body;
    const { data, error } = await supabase
        .from('pagos').update({ socio_id, monto, concepto, metodo })
        .eq('id', req.params.id).select().single();
    if (error) return fail(res, error);
    res.json(data);
});

router.delete('/:id', async(req, res) => {
    const { error } = await supabase.from('pagos').delete().eq('id', req.params.id);
    if (error) return fail(res, error);
    res.json({ ok: true });
});

module.exports = router;