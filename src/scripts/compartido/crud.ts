import { filterByRole, getPerms } from './auth';
import { getStore, saveStore } from './data';
import { toast } from './ui';
import type { SessionUser, StoreName } from './types';

/* =========================================================
   ALFA — CRUD genérico para los módulos del dashboard.
   Renderiza tabla con búsqueda, modal de creación/edición y
   eliminación. Respeta permisos del rol activo.
   ========================================================= */

export interface CrudColumn<T> {
  key: keyof T & string;
  label: string;
  render?: (row: T) => string;
}

export interface CrudField<T> {
  key: keyof T & string;
  label: string;
  type?: string;
  options?: string[];
  full?: boolean;
}

export interface CrudOptions<K extends StoreName, T extends { id: number }> {
  storeKey: K;
  moduleKey: string;
  user: SessionUser;
  title: string;
  cols: CrudColumn<T>[];
  fields: CrudField<T>[];
  makeNew: () => T;
  emptyMsg?: string;
  extraFilter?: (rows: T[]) => T[];
}

export function renderCrud<K extends StoreName, T extends { id: number }>(
  container: HTMLElement,
  opts: CrudOptions<K, T>
): void {
  const getScopedRows = (): T[] => {
    let list = filterByRole(getStore(opts.storeKey) as unknown as T[], opts.user, opts.moduleKey);
    if (opts.extraFilter) list = opts.extraFilter(list);
    return list;
  };

  const state: {
    q: string;
    rows: T[];
    editing: T | null;
    isNew: boolean;
    open: boolean;
  } = {
    q: '',
    rows: getScopedRows(),
    editing: null,
    isNew: false,
    open: false,
  };

  const perms = getPerms(opts.user, opts.moduleKey);

  function getFilteredRows(): T[] {
    const query = state.q.trim().toLowerCase();
    if (!query) return state.rows;
    return state.rows.filter((r) =>
      Object.values(r as Record<string, unknown>).some((v) =>
        String(v ?? '').toLowerCase().includes(query)
      )
    );
  }

  function buildRowsHtml(filtered: T[]): string {
    if (!filtered.length) {
      return `<tr><td colspan="${opts.cols.length + 1}" style="text-align:center;color:var(--muted);padding:1.5rem">${opts.emptyMsg || 'Sin resultados'}</td></tr>`;
    }

    return filtered
      .map((r) => {
        const cells = opts.cols
          .map((c) => {
            const val = c.render ? c.render(r) : r[c.key] != null ? String(r[c.key]) : '';
            return `<td>${val}</td>`;
          })
          .join('');

        return `<tr>
          ${cells}
          <td class="actions-cell">
            <button class="icon-btn" data-edit="${r.id}" ${perms.edit ? '' : 'disabled'} title="${perms.edit ? 'Editar' : 'Sin permisos'}">✏️</button>
            <button class="icon-btn danger" data-del="${r.id}" ${perms.delete ? '' : 'disabled'} title="${perms.delete ? 'Eliminar' : 'Sin permisos'}">🗑️</button>
          </td>
        </tr>`;
      })
      .join('');
  }

  function bindRowActions(): void {
    container.querySelectorAll<HTMLButtonElement>('[data-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        if (!perms.edit) return;
        const id = b.getAttribute('data-edit');
        const row = state.rows.find((r) => String(r.id) === id);
        if (row) {
          state.editing = { ...row };
          state.isNew = false;
          state.open = true;
          paintModal();
        }
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-del');
        const row = state.rows.find((r) => String(r.id) === id);
        if (row) remove(row);
      });
    });
  }

  function paintRows(): void {
    const filtered = getFilteredRows();
    const tbody = container.querySelector('tbody');
    const counter = container.querySelector<HTMLElement>('[data-crud-count]');

    if (tbody) {
      tbody.innerHTML = buildRowsHtml(filtered);
      bindRowActions();
    }
    if (counter) {
      counter.textContent = `Mostrando ${filtered.length} de ${state.rows.length}`;
    }
  }

  function persist(nextScopedRows: T[]): void {
    const full = getStore(opts.storeKey) as unknown as T[];
    const currentScopedIds = new Set(state.rows.map((r) => r.id));
    const nextScopedIds = new Set(nextScopedRows.map((r) => r.id));

    const untouched = full.filter((r) => !currentScopedIds.has(r.id) && !nextScopedIds.has(r.id));
    saveStore(opts.storeKey, untouched.concat(nextScopedRows) as never);
  }

  function refresh(): void {
    state.rows = getScopedRows();
    paint();
  }

  function save(): void {
    const e = state.editing;
    if (!e) return;

    const rows = state.rows.slice();
    const ix = rows.findIndex((r) => r.id === e.id);

    if (!state.isNew && ix >= 0) {
      rows[ix] = e;
      toast('Registro actualizado');
    } else {
      if (ix >= 0) {
        rows[ix] = e;
      } else {
        rows.push(e);
      }
      toast('Registro creado');
    }

    persist(rows);
    state.open = false;
    state.editing = null;
    state.isNew = false;
    paintModal();
    refresh();
  }

  function remove(row: T): void {
    if (!perms.delete) return;
    if (!confirm('¿Eliminar registro?')) return;

    const rows = state.rows.filter((r) => r.id !== row.id);
    const full = getStore(opts.storeKey) as unknown as T[];
    const updatedStore = full.filter((r) => r.id !== row.id);
    saveStore(opts.storeKey, updatedStore as never);

    state.rows = rows;
    toast('Registro eliminado');
    paintRows();
  }

  function paintModal(): void {
    const old = document.getElementById('crud-modal');
    if (old) old.remove();
    if (!state.open || !state.editing) return;

    const e = state.editing as Record<string, unknown>;
    const fieldsHtml = opts.fields
      .map((f) => {
        const val = e[f.key] != null ? e[f.key] : '';
        let input: string;

        if (f.options) {
          input = `<select class="input" data-k="${f.key}">${f.options
            .map((o) => `<option value="${String(o).replace(/"/g, '&quot;')}" ${String(val) === String(o) ? 'selected' : ''}>${o}</option>`)
            .join('')}</select>`;
        } else {
          input = `<input class="input" type="${f.type || 'text'}" data-k="${f.key}" value="${String(val).replace(/"/g, '&quot;')}">`;
        }

        return `<div class="${f.full ? 'full' : ''}">
          <label style="font-size:.75rem;color:var(--gold);text-transform:uppercase;letter-spacing:1px">${f.label}</label>
          ${input}
        </div>`;
      })
      .join('');

    const wrap = document.createElement('div');
    wrap.id = 'crud-modal';
    wrap.className = 'modal-back';
    wrap.innerHTML = `<div class="modal">
      <h3>${state.isNew ? 'Nuevo registro' : 'Editar registro'}</h3>
      <div class="modal-grid">${fieldsHtml}</div>
      <div class="modal-actions">
        <button class="btn btn-outline" id="m-cancel">Cancelar</button>
        <button class="btn btn-gold" id="m-save">Guardar</button>
      </div>
    </div>`;

    document.body.appendChild(wrap);

    const closeModal = (): void => {
      state.open = false;
      state.editing = null;
      state.isNew = false;
      paintModal();
    };

    wrap.addEventListener('click', (ev) => {
      if (ev.target === wrap) closeModal();
    });
    wrap.querySelector('#m-cancel')?.addEventListener('click', closeModal);

    wrap.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-k]').forEach((inp) => {
      const handler = (ev: Event) => {
        const target = ev.target as HTMLInputElement | HTMLSelectElement;
        const k = target.getAttribute('data-k');
        if (!k || !state.editing) return;
        let v: unknown = target.value;
        const f = opts.fields.find((x) => x.key === k);
        if (f && f.type === 'number') v = Number(v);
        (state.editing as Record<string, unknown>)[k] = v;
      };
      inp.addEventListener('input', handler);
      inp.addEventListener('change', handler);
    });

    wrap.querySelector('#m-save')?.addEventListener('click', save);
  }

  function paint(): void {
    const filtered = getFilteredRows();

    container.innerHTML = `
      <section class="panel metal-panel">
        <div class="panel-head">
          <h3>${opts.title}</h3>
          <div class="tools">
            <input class="input" id="crud-q" placeholder="Buscar..." style="width:240px" value="${state.q.replace(/"/g, '&quot;')}">
            <button class="btn btn-gold" id="crud-new" ${perms.create ? '' : 'disabled'}
                    title="${perms.create ? '' : 'Sin permisos para crear'}">+ Nuevo</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data">
            <thead><tr>
              ${opts.cols.map((c) => `<th>${c.label}</th>`).join('')}
              <th style="text-align:right">Acciones</th>
            </tr></thead>
            <tbody>
              ${buildRowsHtml(filtered)}
            </tbody>
          </table>
        </div>
        <p class="text-muted" data-crud-count style="font-size:.8rem;margin-top:.75rem">Mostrando ${filtered.length} de ${state.rows.length}</p>
      </section>`;

    container.querySelector('#crud-q')?.addEventListener('input', (e) => {
      state.q = (e.target as HTMLInputElement).value;
      paintRows();
    });

    const nu = container.querySelector('#crud-new');
    if (nu && perms.create) {
      nu.addEventListener('click', () => {
        state.editing = opts.makeNew();
        state.isNew = true;
        state.open = true;
        paintModal();
      });
    }

    bindRowActions();
  }

  paint();
}
