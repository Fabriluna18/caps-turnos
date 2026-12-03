import { useState } from 'react';
import { Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { apiFetch } from '../api/client';
import { mensajeDeError } from '../api/errores';
import VentanaFlotante from './VentanaFlotante';

// Lista de especialidades como chips. Tocando un chip se abre una ventana
// flotante para corregir el nombre, desactivarla/reactivarla o borrarla.
// "Nueva especialidad" abre la misma ventana vacía.
export default function Especialidades({ lista, onCambio }) {
  // editando: null (ventana cerrada), 'nueva' o la especialidad que se está editando
  const [editando, setEditando] = useState(null);
  const [nombre, setNombre] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const esNueva = editando === 'nueva';

  const abrir = (esp) => {
    setError('');
    setOk('');
    setEditando(esp);
    setNombre(esp === 'nueva' ? '' : esp.nombre);
  };
  const cerrar = () => {
    setEditando(null);
    setError('');
  };

  // Corre una acción con la API; si sale bien cierra la ventana y avisa, si no muestra el error adentro
  const hacer = async (accion, mensaje) => {
    setError('');
    setGuardando(true);
    try {
      await accion();
      setEditando(null);
      setOk(mensaje);
      onCambio();
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setGuardando(false);
    }
  };

  const guardar = (e) => {
    e.preventDefault();
    if (esNueva) {
      hacer(() => apiFetch('/especialidades', { method: 'POST', body: JSON.stringify({ nombre }) }), `Especialidad «${nombre.trim()}» agregada`);
    } else {
      hacer(() => apiFetch(`/especialidades/${editando.id}`, { method: 'PUT', body: JSON.stringify({ nombre }) }), 'Nombre actualizado');
    }
  };

  const cambiarEstado = () =>
    hacer(
      () => apiFetch(`/especialidades/${editando.id}/estado`, { method: 'PUT', body: JSON.stringify({ activa: !editando.activa }) }),
      editando.activa ? `«${editando.nombre}» quedó desactivada` : `«${editando.nombre}» fue reactivada`
    );

  const borrar = () => {
    if (!window.confirm(`¿Borrar la especialidad "${editando.nombre}"? Solo se puede si ningún médico la usó nunca.`)) return;
    hacer(() => apiFetch(`/especialidades/${editando.id}`, { method: 'DELETE' }), `«${editando.nombre}» fue borrada`);
  };

  // Primero las activas y al final las desactivadas (en gris)
  const ordenadas = [...lista].sort((a, b) => Number(b.activa) - Number(a.activa));

  return (
    <div className="panel">
      <h2>Especialidades</h2>
      <p className="panel-subtitulo">
        Tocá una para corregir el nombre, desactivarla o borrarla. El número indica cuántos médicos activos la tienen.
      </p>
      <div className="acciones">
        <button className="boton secundario" type="button" onClick={() => abrir('nueva')}><Plus size={18} /> Nueva especialidad</button>
      </div>
      {ok && <p className="exito" role="status">{ok}</p>}

      {ordenadas.length === 0 ? (
        <p className="suave">Todavía no hay especialidades. Tocá "Nueva especialidad" para cargar la primera.</p>
      ) : (
        <ul className="chips">
          {ordenadas.map((esp) => (
            <li key={esp.id} className={`tocable ${esp.activa ? '' : 'inactiva'}`}>
              <button type="button" onClick={() => abrir(esp)} title={`Editar ${esp.nombre}`}>
                {esp.nombre} <small>({esp.medicos})</small> <Pencil size={13} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {editando && (
        <VentanaFlotante titulo={esNueva ? 'Nueva especialidad' : `Editar «${editando.nombre}»`} onCerrar={cerrar}>
          {error && <p className="error" role="alert">{error}</p>}
          {!esNueva && (
            <p className="suave">
              {editando.activa ? 'Activa' : 'Desactivada'} · {editando.medicos === 1 ? '1 médico activo la tiene' : `${editando.medicos} médicos activos la tienen`}
            </p>
          )}
          <form onSubmit={guardar}>
            <label className="campo">
              Nombre
              <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} required autoFocus />
            </label>
            <div className="acciones">
              <button className="boton" type="submit" disabled={guardando}>
                {guardando ? 'Guardando...' : esNueva ? 'Agregar especialidad' : 'Guardar nombre'}
              </button>
              <button className="boton secundario" type="button" onClick={cerrar}>Cancelar</button>
            </div>
          </form>
          {!esNueva && (
            <>
              <h3>Otras acciones</h3>
              <div className="acciones">
                <button type="button" className="boton-chico" onClick={cambiarEstado} disabled={guardando}>
                  <Power size={14} /> {editando.activa ? 'Desactivar' : 'Reactivar'}
                </button>
                <button type="button" className="boton-chico peligro" onClick={borrar} disabled={guardando}>
                  <Trash2 size={14} /> Borrar
                </button>
              </div>
              <p className="leyenda">Borrar solo se puede si ningún médico la usó nunca. Si no, desactivala.</p>
            </>
          )}
        </VentanaFlotante>
      )}
    </div>
  );
}
