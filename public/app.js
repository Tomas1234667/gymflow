const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Configuración de cada módulo: de qué base viene y qué campos tiene
const TABS = {
    socios: {
        titulo: 'Socios',
        db: 'Supabase (PostgreSQL)',
        api: '/api/socios',
        id: 'id',
        campos: [
            { k: 'nombre', l: 'Nombre', req: true },
            { k: 'email', l: 'Email', t: 'email', req: true },
            { k: 'telefono', l: 'Teléfono' }
        ],
        cols: ['id', 'nombre', 'email', 'telefono', 'activo', 'fecha_registro']
    },
    pagos: {
        titulo: 'Pagos',
        db: 'Supabase (PostgreSQL)',
        api: '/api/pagos',
        id: 'id',
        campos: [
            { k: 'socio_id', l: 'ID socio', t: 'number', req: true },
            { k: 'monto', l: 'Monto', t: 'number', req: true },
            { k: 'concepto', l: 'Concepto' },
            { k: 'metodo', l: 'Método' }
        ],
        cols: ['id', 'socio_id', 'monto', 'concepto', 'metodo', 'fecha_pago']
    },
    rutinas: {
        titulo: 'Rutinas',
        db: 'MongoDB Atlas',
        api: '/api/rutinas',
        id: '_id',
        campos: [
            { k: 'socio_id', l: 'ID socio', t: 'number', req: true },
            { k: 'nombre', l: 'Nombre de rutina', req: true },
            { k: 'objetivo', l: 'Objetivo' },
            { k: 'nivel', l: 'Nivel' },
            { k: 'ejercicios', l: 'Ejercicios (uno por línea: nombre,series,reps,descanso_seg)', t: 'ejercicios' }
        ],
        cols: ['_id', 'socio_id', 'nombre', 'objetivo', 'nivel', 'ejercicios']
    },
    entrenamientos: {
        titulo: 'Entrenamientos',
        db: 'MongoDB Atlas',
        api: '/api/entrenamientos',
        id: '_id',
        campos: [
            { k: 'socio_id', l: 'ID socio', t: 'number', req: true },
            { k: 'rutina_id', l: 'ID rutina (opcional)' },
            { k: 'fecha', l: 'Fecha', t: 'date', req: true },
            { k: 'duracion_min', l: 'Duración (min)', t: 'number' },
            { k: 'notas', l: 'Notas' }
        ],
        cols: ['_id', 'socio_id', 'rutina_id', 'fecha', 'duracion_min', 'notas']
    }
};

let actual = 'socios',
    editando = null,
    datos = [];

async function api(url, opt = {}) {
    const r = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...opt });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || r.statusText);
    return j;
}

const aviso = (t, err) => {
    $('#msg').className = err ? 'err' : 'ok';
    $('#msg').textContent = t;
};

function celda(v) {
    if (v === null || v === undefined) return '';
    if (Array.isArray(v)) return v.map((e) => e.nombre || e).join(', ');
    if (typeof v === 'boolean') return v ? 'Sí' : 'No';
    if (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v)) return v.slice(0, 10);
    return String(v);
}

const toLines = (arr) => (arr || []).map((e) => [e.nombre, e.series, e.repeticiones, e.descanso_seg].join(',')).join('\n');
const fromLines = (txt) => txt.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const [nombre, series, repeticiones, descanso_seg] = l.split(',').map((x) => x.trim());
    return { nombre, series: +series || 0, repeticiones: +repeticiones || 0, descanso_seg: +descanso_seg || 0 };
});

function pintarTabs() {
    $('#tabs').innerHTML = [...Object.keys(TABS), 'resumen']
        .map((k) => `<button data-t="${k}" class="${k === actual ? 'on' : ''}">${k === 'resumen' ? 'Resumen integrado' : TABS[k].titulo}</button>`).join('');
    document.querySelectorAll('#tabs button').forEach((b) => (b.onclick = () => mostrar(b.dataset.t)));
}

async function mostrar(t) {
    actual = t;
    editando = null;
    pintarTabs();
    const esRes = t === 'resumen';
    $('#crud').hidden = esRes;
    $('#resumen').hidden = !esRes;
    if (esRes) return;
    const c = TABS[t];
    $('#titulo').textContent = c.titulo;
    $('#badge').innerHTML = `Almacenado en: <b class="${c.db.startsWith('Mongo') ? 'mongo' : 'supa'}">${c.db}</b>`;
    $('#msg').textContent = '';
    pintarForm();
    await cargar();
}

function pintarForm() {
    const c = TABS[actual];
    $('#form').innerHTML = c.campos.map((f) => f.t === 'ejercicios' ?
            `<label>${f.l}<textarea name="${f.k}" rows="3" placeholder="Sentadilla,4,12,60"></textarea></label>` :
            `<label>${f.l}<input name="${f.k}" type="${f.t || 'text'}" step="any" ${f.req ? 'required' : ''}></label>`).join('') +
        `<button type="submit">${editando ? 'Actualizar' : 'Guardar'}</button>` +
        (editando ? '<button type="button" id="cancel">Cancelar</button>' : '');
}

async function cargar() {
    const c = TABS[actual];
    datos = await api(c.api);
    $('#tabla').innerHTML = '<tr>' + c.cols.map((x) => `<th>${x}</th>`).join('') + '<th>Acciones</th></tr>' +
        datos.map((r) => '<tr>' + c.cols.map((x) => `<td>${esc(celda(r[x]))}</td>`).join('') +
            `<td><button onclick="editar('${r[c.id]}')">Editar</button> <button onclick="borrar('${r[c.id]}')">Eliminar</button></td></tr>`).join('');
}

window.editar = (id) => {
    const c = TABS[actual];
    const r = datos.find((x) => String(x[c.id]) === String(id));
    editando = id;
    pintarForm();
    c.campos.forEach((f) => {
        const el = $('#form').elements[f.k];
        let v = r[f.k];
        if (f.t === 'ejercicios') v = toLines(v);
        el.value = v ? v : '';
    });
};

window.borrar = async(id) => {
    if (!confirm('¿Eliminar este registro?')) return;
    try {
        await api(`${TABS[actual].api}/${id}`, { method: 'DELETE' });
        aviso('Registro eliminado');
        await cargar();
    } catch (e) { aviso(e.message, true); }
};

$('#form').onclick = (e) => {
    if (e.target.id === 'cancel') {
        editando = null;
        pintarForm();
    }
};

$('#form').onsubmit = async(e) => {
    e.preventDefault();
    const c = TABS[actual],
        body = {};
    c.campos.forEach((f) => {
        const v = e.target.elements[f.k].value;
        if (f.t === 'ejercicios') body[f.k] = fromLines(v);
        else if (f.t === 'number') body[f.k] = v === '' ? null : Number(v);
        else body[f.k] = v;
    });
    try {
        if (editando) await api(`${c.api}/${editando}`, { method: 'PUT', body: JSON.stringify(body) });
        else await api(c.api, { method: 'POST', body: JSON.stringify(body) });
        aviso(editando ? 'Registro actualizado' : 'Registro creado');
        editando = null;
        pintarForm();
        await cargar();
    } catch (err) { aviso(err.message, true); }
};

// Resumen integrado (usa Supabase + MongoDB)
$('#btnRes').onclick = async() => {
        try {
            const d = await api('/api/resumen/' + $('#resId').value);
            $('#resOut').innerHTML = `
      <div class="card"><span class="tag supa">Supabase · socios</span>
        <h3>${esc(d.socio.nombre)}</h3><p>${esc(d.socio.email)} · ${esc(d.socio.telefono || 'sin teléfono')}</p></div>
      <div class="card"><span class="tag supa">Supabase · pagos</span>
        <p>Total pagado: <b>$${Number(d.total_pagado).toFixed(2)}</b> (${d.pagos.length} pagos)</p>
        <ul>${d.pagos.map((p) => `<li>${esc(p.fecha_pago)} — $${esc(p.monto)} — ${esc(p.concepto || '')}</li>`).join('')}</ul></div>
      <div class="card"><span class="tag mongo">MongoDB · rutinas</span>
        <ul>${d.rutinas.map((r) => `<li><b>${esc(r.nombre)}</b> (${esc(r.objetivo || '')}) — ${(r.ejercicios || []).length} ejercicios</li>`).join('')}</ul></div>
      <div class="card"><span class="tag mongo">MongoDB · entrenamientos</span>
        <p>Sesiones: ${d.entrenamientos.length} · Minutos totales: <b>${d.total_minutos}</b></p></div>`;
  } catch (e) { $('#resOut').innerHTML = `<p class="err">${esc(e.message)}</p>`; }
};

mostrar('socios');
fetch('/api/health').then((r) => r.json()).then((h) => {
  $('#estado').textContent = `Supabase: ${h.supabase} | MongoDB: ${h.mongodb}`;
});